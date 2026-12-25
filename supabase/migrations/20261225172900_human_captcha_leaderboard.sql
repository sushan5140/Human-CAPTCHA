
create schema human_captcha_private;
revoke all on schema human_captcha_private from public, anon, authenticated;
create table human_captcha_private.players (
  player_key text primary key check (player_key ~ '^[0-9a-f]{64}$'),
  name text not null check (char_length(name) between 2 and 24),
  name_key text not null unique,
  best integer not null check (best between 0 and 103),
  answered integer not null check (answered between 0 and 8),
  achieved_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  created_day date not null default (now() at time zone 'UTC')::date,
  network_bucket text check (network_bucket is null or network_bucket ~ '^[0-9a-f]{64}$')
);
alter table human_captcha_private.players enable row level security;
revoke all on human_captcha_private.players from public, anon, authenticated;
create index hc_rank_order on human_captcha_private.players (best desc,answered desc,achieved_at,name_key);
create index hc_network_day on human_captcha_private.players (created_day,network_bucket) where network_bucket is not null;

create function public.hc_board(p_key text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with ranked as (
    select player_key,name,best,answered,row_number() over(order by best desc,answered desc,achieved_at,name_key) as rank
    from human_captcha_private.players
  )
  select jsonb_build_object(
    'entries',coalesce((select jsonb_agg(to_jsonb(t) order by t.rank) from (select name,best,answered,rank from ranked order by rank limit 100) t),'[]'::jsonb),
    'total',(select count(*) from ranked),
    'you',(select jsonb_build_object('name',name,'best',best,'answered',answered,'rank',rank) from ranked where player_key=p_key)
  );
$$;
revoke all on function public.hc_board(text) from public, anon, authenticated;
grant execute on function public.hc_board(text) to service_role;

create function public.hc_submit(p_key text,p_name text,p_name_key text,p_best integer,p_answered integer,p_network text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  old human_captcha_private.players%rowtype;
  n timestamptz := clock_timestamp();
  d date := (n at time zone 'UTC')::date;
  improves boolean;
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' or p_name is null or char_length(p_name) not between 2 and 24 or p_name_key is null or char_length(p_name_key) not between 2 and 72 or p_best is null or p_best not between 0 and 103 or p_answered is null or p_answered not between 0 and 8 or (p_network is not null and p_network !~ '^[0-9a-f]{64}$') then
    return jsonb_build_object('status',400,'body',jsonb_build_object('error','Invalid score or player identity.'));
  end if;
  -- Serialize short write transactions so duplicate names and daily quotas are atomic.
  perform pg_advisory_xact_lock(831914026,442771);
  n := clock_timestamp();
  d := (n at time zone 'UTC')::date;
  select * into old from human_captcha_private.players where player_key=p_key;
  if found then
    if old.name_key <> p_name_key then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','This browser already has a leaderboard name.','you',public.hc_board(p_key)->'you'));
    end if;
    improves := p_best>old.best or (p_best=old.best and p_answered>old.answered);
    if improves and n-old.updated_at<interval '10 seconds' then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','Please wait a moment before updating your best.','retry',true));
    end if;
    if improves then
      update human_captcha_private.players set best=p_best,answered=p_answered,achieved_at=n,updated_at=n where player_key=p_key;
    end if;
  else
    if exists(select 1 from human_captcha_private.players where name_key=p_name_key) then
      return jsonb_build_object('status',409,'body',jsonb_build_object('error','That name is taken. Try a different nickname.'));
    end if;
    update human_captcha_private.players set network_bucket=null where created_day<d and network_bucket is not null;
    if p_network is not null and (select count(*) from human_captcha_private.players where created_day=d and network_bucket=p_network)>=12 then
      return jsonb_build_object('status',429,'body',jsonb_build_object('error','Too many new players on this network today. Try again tomorrow.'));
    end if;
    insert into human_captcha_private.players(player_key,name,name_key,best,answered,achieved_at,updated_at,created_day,network_bucket)
    values(p_key,p_name,p_name_key,p_best,p_answered,n,n,d,p_network);
  end if;
  return jsonb_build_object('status',200,'body',jsonb_build_object('you',public.hc_board(p_key)->'you'));
end;
$$;
revoke all on function public.hc_submit(text,text,text,integer,integer,text) from public, anon, authenticated;
grant execute on function public.hc_submit(text,text,text,integer,integer,text) to service_role;
