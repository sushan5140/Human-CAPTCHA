// Compatibility gateway: all leaderboard writes now go to Sweetie Supabase.
const base='https://svaesfskzoqihcjisast.supabase.co/functions/v1/hc-leaderboard';
const origins=new Set(['https://human-captcha-pip.vercel.app','https://sushan5140.github.io','https://human-captcha.susan5140s.chatgpt.site']);
export default {async fetch(request){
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
  const path=new URL(request.url).pathname;
  if(request.method==='GET'&&path==='/')return new Response(null,{status:302,headers:{Location:'https://human-captcha-pip.vercel.app/?leaderboard=1','Cache-Control':'no-store'}});
  if(request.method==='GET'&&path==='/health')return respond({service:'Human CAPTCHA leaderboard',status:'ok',backend:'supabase'});
  if(!(request.method==='GET'&&path==='/v1/board')&&!(request.method==='POST'&&['/v1/board','/v1/score'].includes(path)))return respond({error:'Not found'},404);
  try{
    const outgoing={};if(origin)outgoing.Origin=origin;
    let body;
    if(request.method==='POST'){
      if(Number(request.headers.get('content-length')||0)>4096)return respond({error:'Request too large'},413);
      body=await request.text();if(body.length>4096)return respond({error:'Request too large'},413);
      outgoing['Content-Type']='application/json';
    }
    const result=await fetch(base+path.slice(3),{method:request.method,headers:outgoing,body});
    return new Response(await result.text(),{status:result.status,headers});
  }catch{return respond({error:'Leaderboard temporarily unavailable. Please refresh and try again.'},503)}
}};
