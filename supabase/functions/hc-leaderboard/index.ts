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

const encode=s=>new TextEncoder().encode(s);
async function networkBucket(request){
  // Supabase gateway forwarding headers are best-effort; not proof of identity.
  const ip=(request.headers.get('x-real-ip')||request.headers.get('x-forwarded-for')||'').split(',')[0].trim();
  if(!ip||ip.length>80||!/^[0-9a-f:.]+$/i.test(ip))return null;
  const key=await crypto.subtle.importKey('raw',encode(Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')), {name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,encode('human-captcha|'+new Date().toISOString().slice(0,10)+'|'+ip)));
}
async function rpc(name,args){
  const secret=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const base=Deno.env.get('SUPABASE_URL');
  if(!secret||!base)throw new Error('Backend configuration missing');
  const res=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:secret,authorization:'Bearer '+secret,'content-type':'application/json'},body:JSON.stringify(args)});
  if(!res.ok)throw new Error('Database unavailable');
  return await res.json();
}
Deno.serve(async request=>{
  const origin=request.headers.get('origin');
  const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','vary':'Origin','x-content-type-options':'nosniff'};
  if(origins.has(origin)){
    headers['access-control-allow-origin']=origin;
    headers['access-control-allow-methods']='GET, POST, OPTIONS';
    headers['access-control-allow-headers']='Content-Type';
    headers['access-control-max-age']='600';
  }
  const respond=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(origin&&!origins.has(origin))return respond({error:'Forbidden'},403);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  const path=new URL(request.url).pathname.replace(/^.*\/hc-leaderboard(?=\/|$)/,'').replace(/\/$/,'');
  try{
    if(request.method==='GET'&&path==='/board')return respond(await rpc('hc_board',{p_key:null}));
    if(request.method==='GET'&&path==='')return respond({service:'Human CAPTCHA leaderboard',status:'ok'});
    if(request.method!=='POST'||!['/score','/board'].includes(path))return respond({error:'Not found'},404);
    if(Number(request.headers.get('content-length')||0)>4096)return respond({error:'Request too large'},413);
    const reader=request.body?.getReader(); if(!reader)return respond({error:'Invalid JSON'},400);
    let size=0,raw='';const decoder=new TextDecoder();
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4096){await reader.cancel();return respond({error:'Request too large'},413)}raw+=decoder.decode(value,{stream:true})}
    raw+=decoder.decode();
    let input;try{input=JSON.parse(raw)}catch{return respond({error:'Invalid JSON'},400)}
    if(!input||!tokenValid(input.token))return respond({error:'Invalid player identity'},400);
    const key=await hash(input.token);
    if(path==='/board')return respond(await rpc('hc_board',{p_key:key}));
    const result=validateRun(input.run),name=validName(input.name);
    if(!result||!name)return respond({error:'Use a name of 2–24 characters and finish all eight checks first.'},400);
    const reply=await rpc('hc_submit',{p_key:key,p_name:name,p_name_key:name.toLocaleLowerCase('en-US'),p_best:result.best,p_answered:result.answered,p_network:await networkBucket(request)});
    return respond(reply.body,reply.status);
  }catch(e){return respond({error:'Leaderboard temporarily unavailable. Please try again.'},503)}
});
