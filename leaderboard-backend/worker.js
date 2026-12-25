const origins=new Set(['https://human-captcha-pip.vercel.app','https://sushan5140.github.io','https://human-captcha.susan5140s.chatgpt.site']);
const deltas={
  'main quest':[-4,8], 'phone lore':[7,9], '37 tabs':[9], 'chair lore':[7],
  'touch grass lite':[10], 'look away':[10], 'wrong day':[10], 'human traits':[8,9,10,11,12],
  'green button':[9], "don't click":[9], 'one more reel':[5,9], 'rizz':[8], 'final boss':[10]
};
const mandatory=['wrong day','37 tabs',"don't click",'final boss'];
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
const tokenValid=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
function validName(value){
  if(typeof value!=='string')return null;
  const name=value.normalize('NFKC').trim().replace(/\s+/g,' ');
  if(name.length<2||name.length>24||!/^\p{L}[\p{L}\p{N}_. -]*$/u.test(name))return null;
  return name;
}
function validateRun(run){
  if(!Array.isArray(run)||run.length!==8)return null;
  const seen=new Set();let best=50,answered=0;
  for(const r of run){
    if(!r||typeof r.cat!=='string'||!Object.hasOwn(deltas,r.cat)||seen.has(r.cat)||typeof r.skip!=='boolean'||!Number.isInteger(r.delta))return null;
    seen.add(r.cat);
    if(r.skip ? r.delta!==5 : !deltas[r.cat].includes(r.delta))return null;
    if(!r.skip)answered++;
    best=Math.max(0,Math.min(103,best+r.delta));
  }
  if(run.at(-1).cat!=='final boss'||!mandatory.every(q=>seen.has(q)))return null;
  return {best,answered};
}
async function rank(db,key){
  const player=key?await db.prepare('SELECT name,best,answered,achieved_at,name_key FROM hc_players WHERE player_key=?').bind(key).first():null;
  if(!player)return null;
  const row=await db.prepare('SELECT count(*)+1 AS rank FROM hc_players WHERE best>? OR (best=? AND answered>?) OR (best=? AND answered=? AND achieved_at<?) OR (best=? AND answered=? AND achieved_at=? AND name_key<?)').bind(player.best,player.best,player.answered,player.best,player.answered,player.achieved_at,player.best,player.answered,player.achieved_at,player.name_key).first();
  return {name:player.name,best:player.best,answered:player.answered,rank:row.rank};
}
async function board(db,key){
  const rows=await db.prepare('SELECT name,best,answered FROM hc_players ORDER BY best DESC,answered DESC,achieved_at ASC,name_key ASC LIMIT 100').all();
  const count=await db.prepare('SELECT count(*) AS total FROM hc_players').first();
  return {entries:rows.results.map((x,i)=>({...x,rank:i+1})),total:count.total,you:await rank(db,key)};
}
async function bucket(request,db,day){
  const ip=request.headers.get('cf-connecting-ip');
  if(!ip)return null;
  await db.prepare("INSERT OR IGNORE INTO hc_config(id,value) VALUES('rate_salt',lower(hex(randomblob(32))))").run();
  const salt=(await db.prepare("SELECT value FROM hc_config WHERE id='rate_salt'").first()).value;
  return hash(salt+'|'+day+'|'+ip);
}
export default {async fetch(request,env){
  const origin=request.headers.get('origin');
  const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','vary':'Origin','x-content-type-options':'nosniff'};
  if(origins.has(origin)){
    headers['access-control-allow-origin']=origin;
    headers['access-control-allow-methods']='GET, POST, OPTIONS';
    headers['access-control-allow-headers']='Content-Type';
    headers['access-control-max-age']='600';
  }
  if(origin&&!origins.has(origin))return new Response('Forbidden',{status:403,headers});
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  const path=new URL(request.url).pathname;
  try{
    if(request.method==='GET'&&path==='/v1/board')return respond(await board(env.DB,null));
    if(request.method==='GET'&&path==='/')return respond({service:'Human CAPTCHA leaderboard',status:'ok'});
    if(request.method!=='POST'||!['/v1/score','/v1/board'].includes(path))return respond({error:'Not found'},404);
    if(Number(request.headers.get('content-length')||0)>4096)return respond({error:'Request too large'},413);
    const raw=await request.text();if(raw.length>4096)return respond({error:'Request too large'},413);
    let input;try{input=JSON.parse(raw)}catch{return respond({error:'Invalid JSON'},400)}
    if(!input||!tokenValid(input.token))return respond({error:'Invalid player identity'},400);
    const key=await hash(input.token);
    if(path==='/v1/board')return respond(await board(env.DB,key));
    const result=validateRun(input.run),name=validName(input.name);
    if(!result||!name)return respond({error:'Use a name of 2–24 characters and finish all eight checks first.'},400);
    const nameKey=name.toLocaleLowerCase('en-US'),now=Date.now(),day=new Date(now).toISOString().slice(0,10);
    const old=await env.DB.prepare('SELECT name,name_key,best,answered,updated_at FROM hc_players WHERE player_key=?').bind(key).first();
    if(old){
      if(old.name_key!==nameKey)return respond({error:'This browser already has a leaderboard name.',you:await rank(env.DB,key)},409);
      const improves=result.best>old.best||(result.best===old.best&&result.answered>old.answered);
      if(improves&&now-old.updated_at<10000)return respond({error:'Please wait a moment before updating your best.',retry:true},429);
      if(improves) await env.DB.prepare('UPDATE hc_players SET best=?,answered=?,achieved_at=?,updated_at=? WHERE player_key=? AND (best<? OR (best=? AND answered<?))').bind(result.best,result.answered,now,now,key,result.best,result.best,result.answered).run();
    }else{
      const other=await env.DB.prepare('SELECT 1 FROM hc_players WHERE name_key=?').bind(nameKey).first();
      if(other)return respond({error:'That name is taken. Try a different nickname.'},409);
      const network=await bucket(request,env.DB,day);
      // Retain only recent keyed network buckets, never raw addresses.
      await env.DB.prepare('UPDATE hc_players SET network_bucket=NULL WHERE created_day<? AND network_bucket IS NOT NULL').bind(day).run();
      const inserted=await env.DB.prepare('INSERT OR IGNORE INTO hc_players(player_key,name,name_key,best,answered,achieved_at,updated_at,created_day,network_bucket) SELECT ?,?,?,?,?,?,?,?,? WHERE ? IS NULL OR (SELECT count(*) FROM hc_players WHERE created_day=? AND network_bucket=?)<12').bind(key,name,nameKey,result.best,result.answered,now,now,day,network,network,day,network).run();
      if(!inserted.meta.changes){
        const existing=await rank(env.DB,key);
        if(existing)return respond({you:existing});
        const conflict=await env.DB.prepare('SELECT 1 FROM hc_players WHERE name_key=?').bind(nameKey).first();
        return respond({error:conflict?'That name is taken. Try a different nickname.':'Too many new players on this network today. Try again tomorrow.'},conflict?409:429);
      }
    }
    return respond({you:await rank(env.DB,key)});
  }catch(e){return respond({error:'Leaderboard temporarily unavailable. Please try again.'},503)}
}};
