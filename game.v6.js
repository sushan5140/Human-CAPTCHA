(() => {
"use strict";
const $ = s => document.querySelector(s);
const SCORING_VERSION=2;
// All eight checks have equal weight. The bonus is reserved for a perfect run.
const calculateScore=points=>25+Math.round(points*75/96)+(points===96?3:0);
const icons = {
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.5Q12 12 12 14m0 3h.01"/>',
  send:'<path d="m21 3-7 18-4-7-7-4zM10 14 21 3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
  shuffle:'<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 12l2.5 2.5 5-5"/>',
  history:'<path d="M3 4v6h6M3 10a9 9 0 1 1 1 7m8-10v5l3 2"/>',
  back:'<path d="m15 5-7 7 7 7"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  share:'<path d="M12 15V2M7 7l5-5 5 5M5 11H3v10h18V11h-2"/>',
  github:'<path d="M9 21v-3q0-1 .5-1.6C6 16 3 15 3 10q0-2 1.5-3.7A5 5 0 0 1 4.7 3 7 7 0 0 1 8.6 4a13 13 0 0 1 6.8 0 7 7 0 0 1 3.9-1 5 5 0 0 1 .2 3.3Q21 8 21 10c0 5-3 6-6.5 6.4q.5.6.5 1.6v3M9 19c-5 1-4-3-7-3"/>',
  off:'<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
  on:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const ui=$("#ui"), next=$("#next"), skip=$("#skip"), feedback=$("#feedback"), panel=$("#panel"), content=$("#content");
let mode,run=[],step=0,seed=1,answered=false,score=25,records=[],runId=0,screen='intro';
let timerId,toastId,patId,patCount=0,audio;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const dare = new URLSearchParams(location.search).has('dare');
const memory = new Map();
function storeGet(key,fallback=''){
  if(memory.has(key)) return memory.get(key);
  try{return localStorage.getItem(key)??fallback}catch{return fallback}
}
function storeSet(key,value){
  try{localStorage.setItem(key,value);memory.delete(key)}catch{memory.set(key,value)}
}
function showToast(text){
  const toast=$("#toast");
  toast.textContent=text;
  clearTimeout(toastId);
  toastId=setTimeout(()=>toast.textContent='',2200);
}
let sound=storeGet('hc_audio')==='yes';
function soundState(){
  $("#sound").innerHTML='<i>'+icon(sound?'on':'off')+'</i>';
  $("#sound").setAttribute('aria-pressed',sound);
  $("#sound").title=sound?'Mute sound effects':'Enable sound effects';
}
function pop(high=false){
  if(!sound)return;
  try{
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume();
    const t=audio.currentTime,osc=audio.createOscillator(),gain=audio.createGain();
    osc.frequency.setValueAtTime(high?540:350,t);
    osc.frequency.exponentialRampToValueAtTime(high?840:180,t+.08);
    gain.gain.setValueAtTime(.055,t);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.145);
    osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.15);
  }catch{sound=false;soundState();showToast('Sound is unavailable in this browser.')}
}
soundState();
$("#sound").onclick=()=>{sound=!sound;soundState();pop(true);storeSet('hc_audio',sound?'yes':'no')};
const pet=$("#pet");
$(".stage").onpointermove=e=>{
  if(motion.matches||e.pointerType==='touch')return;
  const box=$(".stage").getBoundingClientRect();
  pet.style.setProperty('--turn',((e.clientX-box.left)/box.width-.5)*10+'deg');
};
$(".stage").onpointerleave=()=>pet.style.removeProperty('--turn');
pet.onclick=()=>{
  clearTimeout(patId);
  pop(true);
  pet.classList.add('pat');
  $('.reaction').textContent=['Quack!','You looked up!','One more pat?','Phone? What phone?'][patCount++%4];
  if(!motion.matches)for(let i=0;i<3;i++){
    const heart=document.createElement('span');
    heart.className='heart';heart.textContent='♥';heart.ariaHidden='true';
    heart.style.left=(22+i*21+Math.random()*9)+'%';
    heart.style.animationDelay=i*.08+'s';pet.append(heart);
    setTimeout(()=>heart.remove(),1300);
  }
  patId=setTimeout(()=>{pet.classList.remove('pat');$('.reaction').textContent=''},1900);
};

const rizz=[
 "you look like the type of notification i'd actually open.",
 "are you dark mode? bc somehow this got easier on the eyes.",
 "if you were a tab i'd still refuse to close you.",
 "ngl your aura has better uptime than my code.",
 "are you wifi or am i just delusional again."
];
const outcomes=[
 {min:94,name:"Certified Menace",copy:"you beat the test but at what cost. aura +12. screen time still concerning."},
 {min:84,name:"Main Quest Survivor",copy:"plot recovered. somehow. absolute cinema."},
 {min:72,name:"Chronically Online But Funny",copy:"the algorithm has custody but you still get weekend visitation."},
 {min:58,name:"Side Quest Consumed Main Quest",copy:"you opened one thing and came back with 14 tabs, lore, and no progress. generational talent."},
 {min:0,name:"Chair Lore Activated",copy:"that chair knows too much about you atp."}
];

function dateKey(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function seededShuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}

function randomShuffle(a){
  const copy=[...a];
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function choices(items,cb){
  const group=document.createElement("div");
  group.className="choices";
  items.forEach((x,i)=>{
    const b=document.createElement("button");
    b.className="choice";b.textContent=x;b.onclick=()=>cb(i);group.append(b);
  });
  ui.append(group);
}
function textBox(ph,yes,no){
  ui.innerHTML='<form class="input-row"><input id="answer" aria-label="What were you doing?" autocomplete="off" maxlength="180"><button class="btn">Send it</button></form>';
  $("#answer").placeholder=ph;
  ui.querySelector("form").onsubmit=e=>{
    e.preventDefault();
    const ok=$("#answer").value.trim().length>1;
    done(ok,ok?yes:no,ok?12:2);
  };
}
function timer(seconds,msg){
  ui.innerHTML='<div class="resetbox"><div class="timer">'+seconds+'s</div><button class="btn">Start timer</button></div>';
  const b=ui.querySelector("button"),t=ui.querySelector(".timer");
  b.onclick=()=>{
    const end=Date.now()+seconds*1000;
    b.disabled=true;b.textContent=seconds===15?'Take a stretch…':'Look away…';
    timerId=setInterval(()=>{
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      t.textContent=left+'s';
      if(!left){
        clearInterval(timerId);pop(true);t.textContent='Done';
        b.disabled=false;b.textContent="I’m back";b.onclick=()=>done(true,msg,12);
      }
    },200);
  };
}
const pool=[
 {phase:"warm",cat:"main quest",title:"wait what were you doing before this?",desc:"be so fr. what was the original mission before 9 side quests spawned?",render(){textBox("coding? studying? stalking a package?", "oh you remembered. rare W.","yeah the plot is cooked 😭")}},
 {phase:"warm",cat:"phone lore",title:"why did you unlock your phone?",desc:"pick the one that hurts.",render(){choices(["reply to someone","check one thing","muscle memory","don't attack me"],i=>done(true,["productive? sus.","famous last words.","there it is.","valid unfortunately."][i],[12,9,5,7][i]))}},
 {phase:"personal",cat:"37 tabs",title:"you have 37 tabs open. which one can go?",desc:"choose wisely. this is fake stakes.",render(){choices(["none","one I don’t need","they’re all important","don’t touch my tabs"],i=>done(true,["browser landlord behavior confirmed.","a tab was actually sacrificed. rare W.","the browser has custody.","the tabs have you in a chokehold."][i],[5,12,7,4][i]))}},
 {phase:"personal",cat:"chair lore",title:"how long have you been sitting like that?",desc:"no cap. the chair already knows the answer.",render(){choices(["like 10 mins","maybe 40","2 business hours","time is a social construct"],i=>done(true,["not furniture yet.","a little chair lore.","bro and the chair are locked in.","the chair is now your legal guardian."][i],[12,10,7,4][i]))}},
 {phase:"physical",cat:"touch grass lite",title:"stand up for 15 secs.",desc:"not a wellness lecture. your spine just sent a support ticket.",render(){timer(15,"okay cool. don't make this wholesome.")}},
 {phase:"physical",cat:"look away",title:"look at something that isn't glowing.",desc:"ten seconds. yes the ceiling counts.",render(){timer(10,"congrats on discovering objects.")}},
 {phase:"weird",cat:"wrong day",title:"what day is it?",desc:"easy one btw.",render(){
   const days=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],today=runDay;
   let wrong=days.map((d,i)=>({d,i})).filter(x=>x.i!==today);
   wrong=seededShuffle(wrong);
   const opts=[wrong[0].d,wrong[1].d,"2019","payday"];
   choices(opts,i=>done(true,["the calendar disagrees.","wrong universe, bestie.","time travel allegations.","practical answer. respect."][i],[6,6,9,12][i]));
 }},
 {phase:"weird",cat:"human traits",title:"select all that prove you're human.",desc:"scientifically sourced from absolutely nowhere.",render(){
   ui.innerHTML='<div class="human-traits">'+[
     "opened the fridge with no plan",
     "typed a message then deleted it",
     "said 'one more reel' and lied",
     "rehearsed an argument that never happened"
   ].map((x,i)=>'<label class="trait"><input type="checkbox" data-i="'+i+'"> '+x+'</label>').join("")+'</div><button class="btn" id="traitDone" style="margin-top:12px">Submit evidence</button>';
   $("#traitDone").onclick=()=>{const n=ui.querySelectorAll("input:checked").length;done(true,n===4?"bro collected the whole set 😭":n===0?"lying on a CAPTCHA is insane":"human enough tbh",4+2*n)};
 }},
 {phase:"weird",cat:"green button",title:"click the green button.",desc:"should be pretty obvious.",render(){
   ui.innerHTML='<div class="fake-grid"><button class="fake-btn red">red</button><button class="fake-btn blue">blue</button><button class="fake-btn yellow">yellow</button><button class="fake-btn purple">purple</button></div><button class="pill" id="noGreen" style="margin-top:12px">There is no green button</button>';
   ui.querySelectorAll(".fake-btn").forEach(b=>b.onclick=()=>done(true,"why were you still looking for green 😭",4));
   $("#noGreen").onclick=()=>done(true,"you caught the trap. suspiciously alert.",12);
 }},
 {phase:"chaos",cat:"don't click",title:"do NOT click this button.",desc:"seriously. don't.",render(){
   ui.innerHTML='<div class="actions"><button class="btn danger" id="dont">obviously click me</button><button class="pill" id="resist">I resisted</button></div>';
   $("#dont").onclick=()=>done(true,"predictable species.",4);
   $("#resist").onclick=()=>done(true,"free will unlocked. for now.",12);
 }},
 {phase:"chaos",cat:"one more reel",title:"what happens after ‘one more reel’?",desc:"don't perform morality for a website.",render(){choices(["i stop actually","7 more spawn","switch apps = break","it becomes tomorrow"],i=>done(true,["be so fr 😭","human behavior detected.","elite loophole.","oh you're GONE gone."][i],[4,12,8,10][i]))}},
 {phase:"chaos",cat:"rizz",title:"emergency dopamine drop.",desc:"this is going to be terrible.",render(){
   const line=rizz[Math.floor((rng())*rizz.length)];
   ui.innerHTML='<div class="resetbox"><strong>rizz packet</strong><div class="rizz">'+line+'</div><div class="actions" style="margin-top:14px"><button class="btn" id="rizzBtn">jail.</button><button class="pill" id="rizzMore">send another</button></div></div>';
   $("#rizzBtn").onclick=()=>done(true,"you smiled. don’t lie.",12);
   $("#rizzMore").onclick=()=>done(true,"the dopamine loop has you.",5);
 }},
 {phase:"final",cat:"final boss",title:"final boss: close this tab.",desc:"go on then. prove free will exists.",render(){
   choices(["absolutely not","you close it","i have attachment issues","one more check"],i=>done(true,["yeah that’s what i thought.","delegating free will?","self-awareness unlocked.","the loop continues."][i],[6,8,12,4][i]));
 }}
];

function makeRun(){
 const must=["wrong day","37 tabs","don't click","final boss"];
 const chosen=[];
 let picker;
 if(mode==="daily"){
   seed=hash(dateKey());
   picker=seededShuffle(pool);
 }else{
   picker=randomShuffle(pool);
 }
 must.forEach(cat=>{const q=picker.find(x=>x.cat===cat);if(q)chosen.push(q)});
 const rest=picker.filter(x=>!chosen.includes(x)&&x.cat!=="final boss").slice(0,4);
 const final=chosen.find(x=>x.cat==="final boss");
 const body=[...chosen.filter(x=>x.cat!=="final boss"),...rest].slice(0,7);
 return [...(mode==="daily"?seededShuffle(body):randomShuffle(body)),final];
}

let runDay,firstSeed,finished=false,summary;
const modeLabel=()=>mode==='daily'?'Daily check':'Chaos mode';
function dayLabel(n){return n+(n===1?' day':' days')}
function yesterday(){
  const d=new Date();d.setDate(d.getDate()-1);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function streak(){
  return [dateKey(),yesterday()].includes(storeGet('hc_last')) ? Number(storeGet('hc_streak'))||0 : 0;
}
function readStats(){
  try{
    const s=JSON.parse(storeGet('hc_activity'));
    if(Number.isSafeInteger(s?.count)&&Array.isArray(s.recent))return s.bestVersion===SCORING_VERSION?s:{...s,legacyBest:s.legacyBest??s.best,best:null,bestVersion:SCORING_VERSION};
  }catch{}
  return {count:0,best:null,bestVersion:SCORING_VERSION,recent:[]};
}
function updateStats(){
  const s=readStats();
  $("#streak").textContent=dayLabel(streak());
  $("#best").textContent=s.best==null?'—':s.best+'%';
  $("#total").textContent=s.count;
  $("#dailyNote").textContent=storeGet('hc_last')===dateKey()?'Daily complete · play again':'New daily check at midnight';
}
function saveResult(){
  const today=dateKey(),s=readStats();
  if(mode==='daily'&&storeGet('hc_last')!==today){
    storeSet('hc_streak',String(streak()+1));storeSet('hc_last',today);
  }
  s.count++;s.best=Math.max(score,s.best||0);
  s.recent.unshift({date:today,mode:modeLabel(),score,version:SCORING_VERSION});
  s.recent=s.recent.slice(0,12);
  storeSet('hc_activity',JSON.stringify(s));
  summary={score,form:$("#form").textContent,days:streak()};
  finished=true;
  queueLeaderboard();
}
function updateScore(){
  let points=0,combo=0;
  for(const r of records.slice(0,step+1)){
    if(!r)continue;
    points+=r.delta;
    combo=r.ok&&!r.skip?combo+1:0;
  }
  score=calculateScore(points);
  $("#score").textContent=score+'%';
  $("#bar").style.width=Math.min(score,100)+'%';
  const form=score>=90?'aura farming':score>=72?'sentient-ish':score>=55?'cooked':score>=40?'questionable':'deep fried';
  $("#form").textContent=form;
  
  $("#combo").textContent=combo+' in a row';
}
function displayAnswer(r){
  clearInterval(timerId);
  ui.querySelectorAll('input,button').forEach(b=>b.disabled=true);
  if(r.index>=0)ui.querySelectorAll('button')[r.index]?.classList.add('selected');
  if($('.timer')){
    $('.timer').textContent=r.skip?'Skipped':'Done';
    ui.querySelector('button').hidden=true;
  }
  feedback.textContent=r.msg+' · '+r.delta+'/12 check points';
  $("#buddy").src=r.ok&&!r.skip?'assets/happy.webp':'assets/pip.webp';
  skip.hidden=finished;
  skip.textContent='Change answer';
  next.hidden=false;
  next.textContent=step===run.length-1?'See my score':'Next check';
  updateScore();
}
function done(ok,msg,delta=8,skipped=false){
  if(answered)return;
  answered=true;
  const r={
    ok,msg,delta:skipped?0:delta,skip:skipped,
    index:skipped?-1:[...ui.querySelectorAll('button')].indexOf(clicked),
    checks:[...ui.querySelectorAll('input[type=checkbox]')].map(c=>c.checked),
    answer:$("#answer")?.value
  };
  records[step]=r;
  displayAnswer(r);
  pop(ok&&!skipped);
  next.focus({preventScroll:true});
  if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'center'});
}
let clicked;
ui.addEventListener('click',e=>clicked=e.target.closest('button'),true);
function reveal(target,heading,back=false){
  clearInterval(timerId);
  screen=target;
  for(const key of ['intro','game','result'])$('#'+key).hidden=key!==target;
  const block=$(target==='game'?'.question':'#'+target);
  block.style.setProperty('--offset',back?'-15px':'15px');
  block.style.animation='none';
  void block.offsetWidth;
  block.style.animation='enter .32s var(--spring)';
  window.scrollTo(0,0);
  $(heading).focus({preventScroll:true});
}
function render(back=false){
  const c=run[step],r=records[step];
  answered=!!r;clicked=null;
  ui.replaceChildren();feedback.textContent='';next.hidden=true;skip.hidden=false;
  skip.textContent='Skip this check';
  $('#mode').textContent=modeLabel();
  $('#stepLabel').textContent='Check '+(step+1)+' of '+run.length+'   /   '+c.cat;
  $('#title').textContent=c.title;
  $('#desc').textContent=c.desc;
  $('#buddy').src='assets/pip.webp';
  $('.progress').innerHTML=run.map((_,i)=>'<span class="'+(i<=step?'filled':'')+'"></span>').join('');
  seed=(firstSeed+step)>>>0;
  c.render();
  if(r){
    if($('#answer'))$('#answer').value=r.answer||'';
    ui.querySelectorAll('input[type=checkbox]').forEach((x,i)=>x.checked=r.checks[i]);
    displayAnswer(r);
  }else updateScore();
  reveal('game','#title',back);
}
function navigate(index){
  history.pushState({runId,index},'');
  step=index;
  if(step===run.length)receipt();
  else render();
}
function begin(which){
  runId++;mode=which;runDay=new Date().getDay();
  records=[];finished=false;run=makeRun();
  firstSeed=mode==='daily'?seed:Math.floor(Math.random()*4294967296);
  pop(true);navigate(0);
}
function receipt(){
  if(!finished)saveResult();
  const out=outcomes.find(x=>summary.score>=x.min);
  $("#finalScore").textContent=summary.score+'%';
  $("#archetype").textContent=out.name;
  $("#resultCopy").textContent=out.copy;
  $("#finalForm").textContent=summary.form;
  $("#dailyStreak").textContent='Daily streak · '+dayLabel(summary.days);
  $("#secret").hidden=summary.score<94;
  reveal('result','#archetype');
  showRankClaim();
}
function home(){
  updateStats();
  reveal('intro','h1',true);
}
function leave(){
  if(screen==='intro')return;
  if(!finished&&records.length){
    openPanel('Leave this run?','<p>Your unfinished answers will be cleared. Your streak and past scores are safe.</p><div class="actions"><button class="pill primary" id="stay">Keep playing</button><button class="pill" id="quit">Leave run</button></div>');
    $('#stay').onclick=()=>panel.close();
    $('#quit').onclick=()=>{panel.close();records=[];runId++;history.go(-step-1)};
  }else history.go(-step-1);
}
let replay=false;
history.replaceState({home:true},'');
window.addEventListener('popstate',({state})=>{
  panel.close();
  if(replay){replay=false;begin('chaos');return}
  if(state?.runId!==runId||!run.length||state.index>records.length){home();return}
  const pending=records.slice(0,state.index).findIndex(r=>!r);
  if(pending!==-1){history.go(pending-state.index);return}
  const back=state.index<step;step=state.index;
  if(step===run.length)receipt();else render(back);
});
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>history.back());
$('#home').onclick=$('#exit').onclick=$('#return').onclick=leave;
$('#startDaily').onclick=()=>begin('daily');
$('#startChaos').onclick=()=>begin('chaos');
// Return to the original home entry first so repeated runs don't stack stale questions.
$('#again').onclick=()=>{replay=true;history.go(-step-1)};
skip.onclick=()=>{
  if(answered&&!finished){records[step]=null;render(true)}
  else done(true,'skipped. honestly very on brand.',0,true);
};
next.onclick=()=>{if(answered)navigate(step+1)};
if(dare){
  $('#lead').textContent='Someone dared you to prove you’re human. Eight reality checks. One very judgmental duck.';
  $('#startDaily span').textContent='Accept the dare';
}
function openPanel(title,html){
  panel.classList.toggle('leaderboard-panel',title==='Global leaderboard');
  $('#panelTitle').textContent=title;content.innerHTML=html;if(!panel.open)panel.showModal();
}
$('#close').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target!==panel)return;
  const rect=panel.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)panel.close()};
$('#help').onclick=()=>{
  openPanel('How it works','<p>Forgot why you opened your phone? Pip has eight small reality checks for you. Some are trick questions. Some ask you to look away.</p><h3>Daily check</h3><p>Everyone gets the same set for the day. Finish once a day to build a streak. It resets at local midnight if you miss a day.</p><h3>Chaos mode</h3><p>Get a fresh shuffle every time. This one won’t change your daily streak.</p><h3>Your humanity score</h3><p>You start at 25%. Choices earn up to 12 points per check; skips earn none. Eight max-point answers unlock the 103% bonus. Old scores remain in history, but your new personal best uses this scale. Pip’s math has absolutely no scientific backing.</p><h3>Global leaderboard</h3><p>Choose a public nickname once. Your browser remembers your identity and updates one best score. No account or email is needed. Only your nickname, score and number of checks answered appear publicly. A temporary keyed network identifier may be used to prevent spam. Your typed answers are never sent.</p><button class="pill primary" id="got">Got it</button>');
  $('#got').onclick=()=>panel.close();
};
$('#historyButton').onclick=()=>{
  const s=readStats();
  openPanel('Run history',s.count?'<p>'+(s.count===1?'One run on this device.':'Showing '+s.recent.length+' of '+s.count+' runs on this device.')+'</p>':'<p>Nothing here yet. Finish a daily check or a chaos run to get your first humanity receipt.</p>');
  for(const r of s.recent){
    const row=document.createElement('div');row.className='row';
    for(const field of [r.date,r.mode+(r.version===SCORING_VERSION?'':' · original scoring'),r.score+'%']){
      const span=document.createElement('span');span.textContent=field;row.append(span);
    }
    content.append(row);
  }
};
async function share(dare){
  const url=new URL('https://human-captcha-pip.vercel.app/');
  url.search=dare?'?dare=1':'';url.hash='';
  const message=dare?'Prove you’re still human before you open another reel.':'I got '+summary.score+' human on Human CAPTCHA. '+$('#archetype').textContent+'!';
  if(navigator.share){
    try{await navigator.share({title:'Human CAPTCHA',text:message,url:url.href});return}
    catch(e){if(e.name==='AbortError')return}
  }
  const text=message+' '+url.href;
  try{await navigator.clipboard.writeText(text);showToast(dare?'Dare link copied':'Score copied')}
  catch{
    openPanel('Copy to share','<input aria-label="Share text" readonly>');
    const input=content.querySelector('input');input.value=text;input.select();
  }
}
$('.dare').onclick=()=>share(true);
$('#share').onclick=()=>share(false);
// Leaderboard identity lives in this browser. Joining is optional and only happens with consent.
const rankAPI='https://svaesfskzoqihcjisast.supabase.co/functions/v1/hc-leaderboard/';
const getJSON=(key)=>{try{return JSON.parse(storeGet(key))}catch{return null}};
function permanent(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return localStorage.getItem(key)===JSON.stringify(value)}catch{return false}
}
function player(){const p=getJSON('hc_rank_player');return p&&p.scoreVersion!==SCORING_VERSION?{...p,best:null,answered:null,scoreVersion:SCORING_VERSION}:p}
function pending(){const p=getJSON('hc_rank_pending');return p?.version===SCORING_VERSION?p:null}
let rankBusy=false;
let boardGeneration=0;
function rankStatus(message='',state='info'){
  const el=$('#rankStatus');el.textContent=message;el.dataset.state=state==='invalid'?'error':state;el.dataset.invalid=String(state==='invalid');
  const input=$('#board-name')||$('#rankName');if(input)input.setAttribute('aria-invalid',state==='invalid'?'true':'false');
}
$('#rankName').addEventListener('input',()=>{if($('#rankStatus').dataset.invalid==='true')rankStatus()});
async function rankFetch(path,body){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const res=await fetch(rankAPI+path,{method:body?'POST':'GET',credentials:'omit',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:controller.signal});
    const data=await res.json();
    if(!res.ok){
      if(data.you)return data;
      throw Error(data.error||'Leaderboard is temporarily unavailable.');
    }
    return data;
  }catch(e){if(e.name==='AbortError'||e instanceof TypeError||e instanceof SyntaxError)throw Error('Leaderboard is offline. Your result is saved here. Try again later.');throw e}
  finally{clearTimeout(timeout)}
}
function queueLeaderboard(){
  const candidate={version:SCORING_VERSION,score:summary.score,answered:records.filter(r=>r&&!r.skip).length,run:run.map((q,i)=>({cat:q.cat,delta:records[i].delta,skip:records[i].skip}))};
  const saved=pending(),p=player();
  if(p?.joined&&(candidate.score<p.best||(candidate.score===p.best&&candidate.answered<=(p.answered??-1))))return;
  if(!saved||candidate.score>saved.score||(candidate.score===saved.score&&candidate.answered>saved.answered)){
    permanent('hc_rank_pending',candidate);
  }
}
function showRankClaim(){
  const p=player(),claimed=p?.joined;
  $('#rankTitle').textContent=claimed?'Your leaderboard spot':'Claim your spot';
  $('#rankHint').textContent=claimed?'Welcome back, '+p.name+'. Your best score keeps the same spot on the board.':'Choose a nickname to publish your score. You can keep playing without joining.';
  $('#rankForm').hidden=!!claimed;
  if(!claimed&&p?.name)$('#rankName').value=p.name;
  rankStatus(claimed&&p.best!=null?'Personal best · '+p.best+'%':'');
  if(claimed&&pending())void sendRank(p);
  if(!pending()&&!claimed){$('#rankForm').hidden=true;rankStatus('Browser storage is required to claim a persistent leaderboard spot.','error')}
}
async function sendRank(p){
  const saved=pending();
  if(!saved||rankBusy)return;
  rankBusy=true;
  $('#rankSubmit').disabled=true;
  rankStatus('Updating leaderboard…');
  try{
    const data=await rankFetch('score',{token:p.token,name:p.name,version:SCORING_VERSION,run:saved.run});
    if(!data.you)throw Error('Could not confirm your entry. Try again.');
    const updated={...p,name:data.you.name,joined:true,best:data.you.best,answered:data.you.answered};
    if(!permanent('hc_rank_player',updated))throw Error('Storage is blocked in this browser. Your nickname cannot be remembered.');
    const current=pending();
    if(current&&JSON.stringify(current)===JSON.stringify(saved))localStorage.removeItem('hc_rank_pending');
    $('#rankTitle').textContent='You’re on the leaderboard!';
    $('#rankHint').textContent='Welcome back, '+updated.name+'. Only your best score is listed.';
    $('#rankForm').hidden=true;
    rankStatus('Rank #'+data.you.rank+' · '+data.you.best+'% human');
    return true;
  }catch(e){
    rankStatus(e.message,'error');
    return false;
  }finally{rankBusy=false;$('#rankSubmit').disabled=false}
}
async function joinRank(value){
  const existing=player(),name=value.normalize('NFKC').trim().replace(/\s+/g,' ');
  if(name.length<2||name.length>24||!/^\p{L}[\p{L}\p{N}_. -]*$/u.test(name)){
    rankStatus('Use 2–24 characters. Start with a letter, and use letters, numbers, spaces, dots, underscores or dashes.','invalid');return;
  }
  if(rankBusy)return;
  if(!window.crypto?.getRandomValues||!pending()){
    rankStatus('A completed run and browser storage are needed to join.','error');return;
  }
  const token=existing?.token||Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const p={token,name,joined:false,scoreVersion:SCORING_VERSION};
  if(!permanent('hc_rank_player',p)){
    rankStatus('Enable browser storage to save one persistent leaderboard spot.','error');return;
  }
  return sendRank(p);
}
$('#rankForm').onsubmit=e=>{e.preventDefault();void joinRank($('#rankName').value)};
function boardRow(entry,isYou=false){
  const row=document.createElement('div');row.className='board-row'+(entry.rank<=3?' top':'')+(isYou?' you':'');
  const place=document.createElement('span');place.className='place';place.textContent='#'+entry.rank;
  const name=document.createElement('span');name.className='board-name';
  const nickname=document.createElement('span');nickname.className='board-nickname';nickname.textContent=entry.name;name.append(nickname);
  if(isYou){const badge=document.createElement('span');badge.className='board-you';badge.textContent='You';name.append(badge)}
  const score=document.createElement('span');score.className='board-score';score.textContent=entry.best+'%';
  row.append(place,name,score);return row;
}
async function openBoard(){
  const generation=++boardGeneration;
  openPanel('Global leaderboard','<div class="board-header"><p id="board-status" role="status">Loading global scores…</p></div><div class="board-list" id="board-list"></div><p class="board-note">One best score per browser. Ties favor more answered checks, then the earliest achievement.</p><div class="board-actions"><button class="pill" id="board-refresh">Refresh</button></div>');
  const box=$('#board-list'),status=$('#board-status');
  $('#board-refresh').onclick=openBoard;
  const p=player();
  try{
    const result=await rankFetch('board',p?.joined?{token:p.token}:null);
    if(generation!==boardGeneration||!box.isConnected)return;
    status.textContent=result.total?result.total+' ranked '+(result.total===1?'human':'humans')+'. '+(result.you?'You’re #'+result.you.rank+'.':'Top 100.'): 'No humans ranked yet. Be the first!';
    for(const entry of result.entries)box.append(boardRow(entry,result.you?.name===entry.name));
    if(result.you&&result.you.rank>100)box.after(boardRow(result.you,true));
    if(!result.total&&screen==='intro'&&!pending()){
      const play=document.createElement('button');play.className='pill primary';play.textContent='Play daily check';
      play.onclick=()=>{panel.close();begin('daily')};
      $('.board-actions').prepend(play);
    }
  }catch(e){if(box.isConnected)status.textContent=e.message}
  if(generation!==boardGeneration||!box.isConnected)return;
  if(p?.joined&&pending()){
    const sync=document.createElement('button');sync.className='pill primary';sync.textContent='Sync my best';
    sync.onclick=async()=>{sync.disabled=true;const ok=await sendRank(p);if(ok)openBoard();else{status.textContent=$('#rankStatus').textContent;sync.disabled=false}};
    $('.board-actions').append(sync);
  }else if(!p?.joined&&pending()){
    const join=document.createElement('button');join.className='pill primary';join.textContent='Claim my saved score';
    join.onclick=()=>{
      openPanel('Claim your spot','<p>Choose a public nickname once. We’ll remember it on this browser.</p><form id="board-join"><label for="board-name">Nickname</label><input id="board-name" minlength="2" maxlength="24" required autocomplete="nickname" inputmode="text" enterkeyhint="done" spellcheck="false" aria-describedby="board-error"><button class="pill primary" type="submit">Join leaderboard</button></form><p id="board-error" role="status"></p>');
      $('#board-name').value=player()?.name||'';
      $('#board-name').addEventListener('input',()=>{$('#board-name').removeAttribute('aria-invalid');$('#board-error').textContent=''});
      $('#board-join').onsubmit=async e=>{e.preventDefault();const button=e.currentTarget.querySelector('button');if(rankBusy)return;button.disabled=true;$('#board-error').dataset.state='info';$('#board-error').textContent='Saving your score…';try{const ok=await joinRank($('#board-name').value);if(ok)openBoard();else{$('#board-error').dataset.state='error';$('#board-error').textContent=$('#rankStatus').textContent}}finally{button.disabled=false}};
    };
    $('.board-actions').append(join);
  }
}
for(const id of ['#leaderboardButton','#leaderboardMobile','#rankBoard']){const btn=$(id);if(btn)btn.onclick=openBoard}
// A shared leaderboard link opens the same in-game board on the canonical origin.
if(new URLSearchParams(location.search).has('leaderboard')){
  void openBoard();
  panel.addEventListener('close',()=>{
    const url=new URL(location.href);url.searchParams.delete('leaderboard');
    history.replaceState(history.state,'',url.href);
  },{once:true});
}
if(player()?.joined&&pending())void sendRank(player());
window.addEventListener('online',()=>{if(player()?.joined&&pending())void sendRank(player())});

updateStats();
window.addEventListener('pageshow',updateStats);
window.addEventListener('storage',updateStats);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateStats()});
})();
