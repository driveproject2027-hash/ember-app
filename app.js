'use strict';
// Ember (shareable web app). Everything is stored on this device only.
const VER='1.1.0';
const store={get(k){try{return JSON.parse(localStorage.getItem('em_'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('em_'+k,JSON.stringify(v))}catch(e){toast('Phone storage is full. Some data was not saved.')}}};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const icon=(id,sz)=>sz?`<svg width="${sz}" height="${sz}"><use href="#${id}"/></svg>`:`<svg><use href="#${id}"/></svg>`;
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const mean=a=>{const f=a.filter(v=>v!=null);return f.length?f.reduce((s,v)=>s+v,0)/f.length:null};
const sdev=a=>{const f=a.filter(v=>v!=null);if(f.length<2)return null;const m=mean(f);return Math.sqrt(f.reduce((s,v)=>s+(v-m)**2,0)/(f.length-1))};
const todayKey=()=>iso(new Date());
const keyAdd=(k,n)=>{const d=new Date(k+'T00:00');d.setDate(d.getDate()+n);return iso(d)};
const dLbl=k=>{const d=new Date(k+'T00:00');return DOW[d.getDay()]+' '+d.getDate()};
const num=(v,d=null)=>{const n=parseFloat(v);return isFinite(n)?n:d};
const fmtL=ml=>(ml/1000).toFixed(ml%100?2:1).replace(/0$/,'').replace(/\.$/,'')+' L';
const fmtHrs=h=>h==null?'–':`${Math.floor(h)}h${h%1?' '+Math.round(h%1*60)+'m':''}`;
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const STANDALONE=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

// ---------- workout templates (general programmes, edit freely) ----------
const X=(name,sets,reps,tip)=>({name,sets,reps,...(tip?{tip}:{})});
const TEMPLATES={
  full:{t:'Full body',d:'3 days a week. The best start for most people.',n:3,days:[
    {name:'Full body A',exercises:[X('Squat (barbell or goblet)',3,'6-10','Main leg lift. Sit between your heels, chest up.'),X('Bench press (or push-up)',3,'6-10'),X('Bent-over row',3,'8-12','Flat back, pull to your belly button.'),X('Overhead press',2,'8-12'),X('Plank',3,'30-60 s')]},
    {name:'Full body B',exercises:[X('Romanian deadlift',3,'8-10','Hips back, flat back, feel the stretch in your hamstrings.'),X('Incline dumbbell press',3,'8-12'),X('Lat pulldown (or pull-up)',3,'8-12'),X('Lateral raise',3,'12-15'),X('Hanging knee raise',3,'10-15')]},
    {name:'Full body C',exercises:[X('Leg press',3,'10-12'),X('Dumbbell bench press',3,'8-12'),X('Seated cable row',3,'10-12'),X('Biceps curl',2,'10-15'),X('Triceps pushdown',2,'10-15'),X('Calf raise',2,'10-15')]}]},
  ul:{t:'Upper / lower',d:'4 days. More sets per muscle each week.',n:4,days:[
    {name:'Upper A',exercises:[X('Bench press',3,'6-10'),X('Barbell row',3,'6-10'),X('Overhead press',2,'8-12'),X('Lat pulldown',2,'8-12'),X('Biceps curl',2,'10-15'),X('Triceps pushdown',2,'10-15')]},
    {name:'Lower A',exercises:[X('Squat',3,'6-10'),X('Romanian deadlift',3,'8-10'),X('Leg curl',2,'10-12'),X('Calf raise',3,'10-15'),X('Plank',2,'30-60 s')]},
    {name:'Upper B',exercises:[X('Incline dumbbell press',3,'8-12'),X('Pull-up (or lat pulldown)',3,'8-12'),X('Seated cable row',2,'10-12'),X('Lateral raise',3,'12-15'),X('Hammer curl',2,'10-12'),X('Overhead triceps extension',2,'10-12')]},
    {name:'Lower B',exercises:[X('Leg press',3,'10-12'),X('Hip thrust',3,'8-12'),X('Walking lunge',2,'10-12 / leg'),X('Leg extension',2,'12-15'),X('Hanging knee raise',2,'10-15')]}]},
  ppl:{t:'Push / pull / legs',d:'3 days, or run it twice for 6.',n:3,days:[
    {name:'Push',exercises:[X('Bench press',3,'6-10'),X('Overhead press',3,'8-10'),X('Incline dumbbell press',2,'8-12'),X('Lateral raise',3,'12-15'),X('Triceps pushdown',3,'10-15')]},
    {name:'Pull',exercises:[X('Lat pulldown (or pull-up)',3,'8-12'),X('Barbell row',3,'8-10'),X('Face pull',2,'12-15'),X('Biceps curl',3,'10-12'),X('Hammer curl',2,'10-12')]},
    {name:'Legs',exercises:[X('Squat',3,'6-10'),X('Romanian deadlift',3,'8-10'),X('Leg press',2,'10-12'),X('Leg curl',2,'10-12'),X('Calf raise',3,'10-15')]}]},
  home:{t:'Home, no equipment',d:'3 days. Bodyweight only, anywhere.',n:3,days:[
    {name:'Home A',exercises:[X('Push-up',3,'8-20','Knees down if needed. Stop 2 reps before you fail.'),X('Bodyweight squat',3,'15-25'),X('Glute bridge',3,'12-20'),X('Plank',3,'30-60 s'),X('Superman hold',2,'20-30 s')]},
    {name:'Home B',exercises:[X('Pike push-up',3,'6-12'),X('Reverse lunge',3,'10-15 / leg'),X('Table or towel row',3,'8-15'),X('Side plank',2,'20-40 s'),X('Mountain climber',2,'20-30')]},
    {name:'Home C',exercises:[X('Close-grip push-up',3,'6-15'),X('Bulgarian split squat',3,'8-12 / leg'),X('Single-leg glute bridge',2,'10-15'),X('Hollow hold',3,'20-40 s'),X('Calf raise',3,'15-25')]}]},
  own:{t:'My own plan',d:'Start empty and type in your exercises.',n:3,days:[{name:'Day 1',exercises:[]},{name:'Day 2',exercises:[]},{name:'Day 3',exercises:[]}]}
};
const DEFAULT_DAYS={1:[3],2:[2,5],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5],6:[1,2,3,4,5,6]};

// ---------- state ----------
const PDEF={name:'',sex:'m',age:25,cm:170,kg:70,goalKg:null,goal:'lean',diet:'veg',days:[1,3,5],gymT:'18:00',sleepH:8,
  kcal:null,prot:null,water:null,gymWater:true,rem:{check:'08:00',gym:true,water:['10:30','13:30','16:30','19:30'],bed:'23:00',weigh:true},src:'none',setup:false};
let P=Object.assign({},PDEF,store.get('prof')||{});P.rem=Object.assign({},PDEF.rem,P.rem||{});
let plan=store.get('plan')||JSON.parse(JSON.stringify(TEMPLATES.full));
let checks=store.get('check')||{};   // date -> {h,sq,en,so,st,rhr}
let sets=store.get('sets')||{};      // date -> {exercise:[[kg,reps],...]}
let wlog=store.get('log')||{};       // date -> {done: dayIndex | 'rest'}
let water=store.get('water')||{};    // date -> [ml,...]
let food=store.get('food')||{};      // date -> [{name,kcal,pr,c,f,t}]
let wts=store.get('wt')||{};         // date -> kg
let pick=store.get('pick')||{};      // date -> plan day picked off-schedule
let myFoods=store.get('myfoods')||[];
const saveP=()=>store.set('prof',P),savePlan=()=>store.set('plan',plan);

// ---------- targets (Mifflin-St Jeor, ISSN protein, EFSA water) ----------
const GOALS={lean:{adj:.10,prot:1.8,t:'Build lean muscle',s:'Slow gain, little fat'},cut:{adj:-.20,prot:2.2,t:'Lose fat',s:'Keep muscle while losing'},bulk:{adj:.15,prot:1.8,t:'Bulk up',s:'Gain size faster'},fit:{adj:0,prot:1.4,t:'Stay fit',s:'Keep weight steady'}};
const goalOf=()=>GOALS[P.goal]||GOALS.lean;
const pal=()=>{const n=(P.days||[]).length;return n<=2?1.375:n<=5?1.55:1.725};
const bmr=()=>10*P.kg+6.25*P.cm-5*P.age+(P.sex==='f'?-161:5);
const kcalAuto=()=>Math.round(bmr()*pal()*(1+goalOf().adj)/50)*50;
const protAuto=()=>Math.round(P.kg*goalOf().prot/5)*5;
const waterAuto=()=>P.sex==='f'?1600:2000;
const kcalT=()=>P.kcal||kcalAuto();
const protT=()=>P.prot||protAuto();
const waterBase=()=>P.water||waterAuto();
const waterT=gym=>waterBase()+(gym&&P.gymWater?500:0);
const col=s=>s==null?'var(--dim)':s>=75?'var(--hi)':s>=55?'var(--mid)':'var(--lo)';

// ---------- readiness from a morning check-in ----------
// Wellness questionnaire in the style of the Hooper index (sleep, fatigue, soreness, stress),
// plus sleep length against your own goal and, if you add it, resting heart rate vs your own normal.
const Q=[
  {k:'sq',t:'Sleep quality',l:['Awful','Poor','OK','Good','Great'],w:.15},
  {k:'en',t:'Energy',l:['Drained','Low','OK','Good','Fresh'],w:.25},
  {k:'so',t:'Muscle soreness',l:['Very sore','Sore','A bit','Slight','None'],w:.20},
  {k:'st',t:'Stress',l:['Very high','High','Some','Low','Calm'],w:.15}];
function sleepLenScore(h){const g=P.sleepH||8;return h>=g?100:clamp(100-(g-h)*20)}
function baseOf(k,f,tf=x=>x){const v=[];for(let i=1;i<=28;i++){const c=checks[keyAdd(k,-i)];const x=c&&f(c);if(x>0)v.push(tf(x))}return v.length<5?{n:v.length}:{n:v.length,m:mean(v),sd:sdev(v)}}
function readiness(k){
  const c=checks[k];if(!c)return null;
  const parts=[];let flag=null,building=null;
  if(c.h!=null)parts.push({k:'Sleep length',s:sleepLenScore(c.h),w:.25,d:`${fmtHrs(c.h)} of your ${P.sleepH||8} h goal`});
  Q.forEach(q=>{if(c[q.k])parts.push({k:q.t,s:(c[q.k]-1)*25,w:q.w,d:q.l[c[q.k]-1]})});
  // Heart signals count against your own last 28 days once there are 5 readings.
  if(c.hrv>0){const b=baseOf(k,x=>x.hrv,Math.log);if(b.m!=null){const z=(Math.log(c.hrv)-b.m)/Math.max(b.sd||0,0.05);parts.push({k:'Heart rate variability',s:clamp(75+25*z),w:.25,d:`${Math.round(c.hrv)} ms, usual ${Math.round(Math.exp(b.m))}`,z});if(z<=-2)flag='HRV'}else building=b.n}
  if(c.rhr>0){const b=baseOf(k,x=>x.rhr);if(b.m!=null){const z=(c.rhr-b.m)/Math.max(b.sd||0,1.5);parts.push({k:'Resting heart rate',s:clamp(75-25*z),w:.20,d:`${c.rhr} bpm, usual ${Math.round(b.m)}`,z});if(z>=2)flag=flag||'RHR'}else building=Math.max(building||0,b.n)}
  if(!parts.length)return null;
  const W=parts.reduce((a,p)=>a+p.w,0);
  let score=Math.round(parts.reduce((a,p)=>a+p.s*p.w,0)/W);
  if(flag)score=Math.min(score,54);
  return {score,parts,flag,building};
}
// ---------- health numbers from any app ----------
// Accepts text like "ember sleep=7.4 rhr=58 hrv=42 steps=9123" (Apple Shortcut, automation apps, or pasted).
function parseHealth(t){
  t=String(t||'').toLowerCase();const o={};
  const g=k=>{const m=t.match(new RegExp(k+'\\s*[=:]\\s*([0-9][0-9.,]*)'));if(!m)return null;let v=m[1];
    v=/^\d{1,3}(,\d{3})+$/.test(v)?v.replace(/,/g,''):v.replace(',','.');const n=parseFloat(v);return isFinite(n)?n:null};
  let sl=g('sleep');if(sl!=null){if(sl>1440)sl/=3600;else if(sl>24)sl/=60;if(sl>0&&sl<=16)o.h=Math.round(sl*4)/4}
  const r=g('rhr');if(r>=30&&r<=120)o.rhr=Math.round(r);
  const h=g('hrv');if(h>=5&&h<=250)o.hrv=Math.round(h);
  const st=g('steps');if(st>=0&&st<=100000)o.steps=Math.round(st);
  const d=t.match(/date\s*[=:]\s*(20\d\d-\d\d-\d\d)/);if(d)o.date=d[1];
  return o;
}
function importHealth(o,src){
  const k=o.date&&o.date<=todayKey()?o.date:todayKey();delete o.date;
  if(o.h==null&&!o.rhr&&!o.hrv&&o.steps==null)return false;
  checks[k]=Object.assign({},checks[k]||{},o,{src});store.set('check',checks);return true;
}
async function pasteHealth(){
  let t='';try{t=await navigator.clipboard.readText()}catch(e){toast('Paste was blocked. Tap Allow Paste when your phone asks.');return}
  const o=parseHealth(t);
  if(!importHealth(o,'apple')){toast('No Ember numbers on the clipboard. Run your Ember shortcut first.');return}
  buzz([15,50,25]);render();const s=scoreOf(todayKey());toast(s!=null?`Synced. Readiness ${s}`:'Synced. Add a heart reading to get a score.');
}
(function urlImport(){
  const q=new URLSearchParams(location.search||location.hash.replace(/^#\??/,''));
  if(!['sleep','rhr','hrv','steps'].some(k=>q.has(k)))return;
  const o=parseHealth([...q].map(([a,b])=>`${a}=${b}`).join(' '));
  if(importHealth(o,q.get('src')==='apple'?'apple':'link'))setTimeout(()=>toast('Health numbers synced'),600);
  history.replaceState(null,'',location.pathname);
})();
const scoreOf=k=>{const r=readiness(k);return r?r.score:null};
function verdictOf(s){return s==null?['Check in',P.src==='apple'?'Sync from Apple Health, or answer five quick questions.':'Five quick taps to see how ready you are today.']:s>=75?['Primed','Recovered well. A good day to push.']:s>=55?['Steady','Train, but keep a rep or two in the tank.']:['Recover','Your body is under strain. Go light or rest.']}

// ---------- which workout today ----------
let trainAnyway=false;
const isPlanned=k=>(P.days||[]).includes(new Date(k+'T00:00').getDay());
function nextPlanIdx(){
  if(!plan.days.length)return null;
  const ks=Object.keys(wlog).filter(k=>k<todayKey()&&typeof wlog[k].done==='number').sort();
  return ks.length?(wlog[ks[ks.length-1]].done+1)%plan.days.length:0;
}
function workoutFor(k){
  const e=wlog[k];
  if(e&&typeof e.done==='number'&&plan.days[e.done])return {pi:e.done,done:true};
  if(e&&e.done==='rest')return {rest:true};
  if(pick[k]!=null&&plan.days[pick[k]])return {pi:pick[k],picked:true};
  const n=nextPlanIdx();if(n==null)return {noPlan:true};
  return {pi:n,restDay:!isPlanned(k)&&!trainAnyway};
}
function trainContext(){const k=todayKey(),w=workoutFor(k),pd=w.pi!=null&&!w.restDay?plan.days[w.pi]:null;return {s:scoreOf(k),w,planDay:pd,isGym:!!pd}}
function adjusted(ex,s){
  if(s==null)return ex.map(e=>({...e}));
  if(s>=75)return ex.map((e,i)=>({...e,chg:i<2?'add weight or a rep':''}));
  if(s>=55)return ex.map((e,i)=>i>=2&&e.sets>2?{...e,sets:e.sets-1,chg:'−1 set'}:{...e,chg:i<2?'2–3 reps in reserve':''});
  const keep=Math.min(3,ex.length);
  return ex.map((e,i)=>i<keep?{...e,sets:Math.min(2,e.sets),chg:'light weight'}:{...e,skip:true});
}

// ---------- gauge ----------
const GR=98,GCX=125,GCY=122,GLEN=2*Math.PI*GR*0.75;
function gaugeSVG(s){
  const off=s==null?GLEN:GLEN*(1-s/100);
  const tick=v=>{const a=(135+270*v/100)*Math.PI/180,r1=GR-8,r2=GR+8;return `<line x1="${(GCX+r1*Math.cos(a)).toFixed(1)}" y1="${(GCY+r1*Math.sin(a)).toFixed(1)}" x2="${(GCX+r2*Math.cos(a)).toFixed(1)}" y2="${(GCY+r2*Math.sin(a)).toFixed(1)}" stroke="var(--bg)" stroke-width="3"/>`};
  return `<circle cx="${GCX}" cy="${GCY}" r="${GR}" fill="none" stroke="var(--s2)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${GLEN.toFixed(1)} 999" transform="rotate(135 ${GCX} ${GCY})"/>`+
    `<circle id="gArc" cx="${GCX}" cy="${GCY}" r="${GR}" fill="none" stroke="${col(s)}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${GLEN.toFixed(1)} 999" stroke-dashoffset="${GLEN.toFixed(1)}" transform="rotate(135 ${GCX} ${GCY})" style="transition:stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)" data-off="${off.toFixed(1)}"/>`+tick(55)+tick(75);
}
let lastGauge=null;
function countUp(el,to,from){
  if(to==null){el.textContent='–';return}
  const a=from==null?0:from,t0=performance.now(),dur=800;
  const step=t=>{const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=Math.round(a+(to-a)*e);if(p<1)requestAnimationFrame(step)};
  requestAnimationFrame(step);
}
function spark(vals,color,w=140,h=34){
  const f=vals.filter(v=>v!=null);if(f.length<2)return '';
  const mn=Math.min(...f),mx=Math.max(...f),r=mx-mn||1,n=vals.length;
  const Pt=vals.map((v,i)=>v==null?null:[i/(n-1)*w,(h-3)-(v-mn)/r*(h-6)]).filter(Boolean),last=Pt[Pt.length-1];
  return `<polyline points="${Pt.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.2" fill="${color}"/>`;
}
const weekKeys=()=>{const t=new Date(),mon=new Date(t);mon.setDate(t.getDate()-((t.getDay()+6)%7));return Array.from({length:7},(_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);return iso(d)})};

// ---------- render: today ----------
function renderToday(){
  const k=todayKey(),R=readiness(k),s=R?R.score:null,h=new Date().getHours();
  $('hello').textContent=`Good ${h<12?'morning':h<17?'afternoon':'evening'}${P.name?', '+P.name:''}`;
  $('gaugeSvg').innerHTML=gaugeSVG(s);
  const arc=$('gArc'),from=lastGauge==null?GLEN:GLEN*(1-lastGauge/100);
  arc.style.transition='none';arc.style.strokeDashoffset=from;arc.getBoundingClientRect();arc.style.transition='';arc.style.strokeDashoffset=arc.dataset.off;
  countUp($('score'),s,lastGauge);lastGauge=s;
  const [vt,vx]=verdictOf(s);$('verdict').textContent=vt;$('verdict').style.color=s==null?'var(--acc)':col(s);$('verdictLine').textContent=vx;
  $('ckBtn').classList.toggle('hide',!!R);$('pasteBtn').classList.toggle('hide',!!R||P.src!=='apple');

  const c=checks[k],last7=Array.from({length:7},(_,i)=>keyAdd(k,i-6));
  $('slpV').innerHTML=c&&c.h!=null?`${Math.floor(c.h)}<small>h</small>${c.h%1?` ${Math.round(c.h%1*60)}<small>m</small>`:''}`:'–';
  $('slpS').textContent=c&&c.h!=null?`${c.sq?Q[0].l[c.sq-1]+' · ':''}goal ${P.sleepH} h`:'Log it in your check-in';
  $('slpSp').innerHTML=spark(last7.map(x=>checks[x]?checks[x].h:null),'var(--rem)');
  const wk=weekKeys(),done=wk.filter(x=>wlog[x]&&typeof wlog[x].done==='number').length,planned=(P.days||[]).length;
  $('wkV').innerHTML=`${done}<small>/${planned}</small>`;
  $('wkS').textContent=done>=planned&&planned?'Week done':'workouts';
  $('wkSp').innerHTML=wk.map((x,i)=>{const bw=140/7,dn=wlog[x]&&typeof wlog[x].done==='number',pl=isPlanned(x);return `<rect x="${(i*bw+3).toFixed(1)}" y="${dn?6:pl?22:28}" width="${(bw-6).toFixed(1)}" height="${dn?28:pl?12:6}" rx="2" fill="${dn?'var(--acc)':pl?'var(--s3)':'var(--s2)'}"/>`}).join('');
  renderCall();

  const tc=trainContext(),ml=waterToday(),wt=waterT(tc.isGym);
  $('wtrV').innerHTML=`${(ml/1000).toFixed(ml%100?2:1)}<small>L</small>`;
  $('wtrS').textContent=ml>=wt?'Target hit':`of ${fmtL(wt)} · tap to add`;
  $('waterFill').style.height=Math.min(100,ml/wt*100)+'%';
  const pr=Math.round(foodToday().reduce((a,f)=>a+(+f.pr||0),0)),pt=protT();
  $('prV').innerHTML=`${pr}<small>g</small>`;$('prS').textContent=pr>=pt?'Target hit':`of ${pt} g`;
  $('prRing').style.strokeDashoffset=100.53*(1-Math.min(1,pr/pt));
  goalCheck('water',ml>=wt,$('waterTile'),'Water goal done');goalCheck('protein',pr>=pt,$('protTile'),'Protein goal done');

  const wl=latestWeight(),start=startWeight();
  $('wtNow').textContent=wl?wl.kg:'–';
  if(P.goalKg&&wl){const left=+(wl.kg-P.goalKg).toFixed(1),tot=Math.abs(start-P.goalKg)||1,prog=clamp(Math.abs(start-wl.kg)/tot*100*(Math.sign(start-P.goalKg)===Math.sign(start-wl.kg)?1:0));
    $('wtGoal').innerHTML=Math.abs(left)<0.2?'<span class="up">Goal reached</span>':`Goal ${P.goalKg} kg<br>${Math.abs(left)} kg to ${left>0?'lose':'gain'}`;$('wtBar').style.width=prog+'%';$('wtBarWrap').classList.remove('hide')}
  else{$('wtGoal').textContent=wl?`Logged ${dLbl(wl.k)}`:'Tap to weigh in';$('wtBarWrap').classList.add('hide')}
  renderInstall();
}
let closedToday=(()=>{const c=store.get('closed');return c&&c.day===todayKey()?c:{day:todayKey(),g:{}}})();
function goalCheck(k,hit,el,msg){
  if(closedToday.day!==todayKey())closedToday={day:todayKey(),g:{}};
  if(!hit||closedToday.g[k])return;
  closedToday.g[k]=1;store.set('closed',closedToday);
  if(el){el.classList.remove('closed');void el.offsetWidth;el.classList.add('closed')}
  buzz([14,70,14,70,28]);setTimeout(()=>toast(msg),250);
}
function renderCall(){
  const {s,w,planDay,isGym}=trainContext();let ico='i-train',t,p;
  if(w.noPlan){ico='i-train';t='Add your workout plan';p='Tap to set up the exercises you do.'}
  else if(w.done){ico='i-chk';t=`${plan.days[w.pi].name} done`;p='Now eat your protein and drink water.'}
  else if(w.rest){ico='i-moon';t='Rest day';p='Walk, sleep well, hit protein and water.'}
  else if(w.restDay){ico='i-moon';t='Rest day';p=`Next up: ${plan.days[w.pi].name}. A walk helps recovery.`}
  else if(isGym){t=planDay.name;const n=planDay.exercises.length;
    p=!n?'No exercises yet. Tap to add them.':s==null?`${n} exercises. Check in first to tune today's sets.`:s>=75?`${n} exercises · go for a rep or more weight.`:s>=55?`${n} exercises · keep 1–2 reps in reserve.`:'Better to rest. If you go: first 3 exercises, light.';
    ico=s!=null&&s<55?'i-moon':'i-bolt'}
  $('callCap').textContent='Today';$('callT').textContent=t;$('callP').textContent=p;$('callIco').innerHTML=icon(ico);
}

// ---------- sheets ----------
function openSheet(id){
  const el=$(id);document.querySelectorAll('.sheet.on').forEach(x=>x!==el&&x.classList.remove('on'));
  el.classList.add('on');$('scrim').classList.add('on');el.scrollTop=0;
  if(!history.state||!history.state.sheet)history.pushState({sheet:1},'');
}
function closeSheets(fromPop){
  const any=document.querySelector('.sheet.on');
  document.querySelectorAll('.sheet.on').forEach(x=>x.classList.remove('on'));$('scrim').classList.remove('on');
  if(any&&!fromPop&&history.state&&history.state.sheet)history.back();
}
window.addEventListener('popstate',()=>{if(document.querySelector('.sheet.on'))closeSheets(true)});
$('scrim').onclick=()=>closeSheets();
document.querySelectorAll('.sheet').forEach(sh=>{
  let y0=null,dy=0;
  sh.addEventListener('touchstart',e=>{if(sh.scrollTop>0||e.target.closest('.chart,input,textarea,select')){y0=null;return}y0=e.touches[0].clientY;dy=0},{passive:true});
  sh.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0){sh.style.transition='none';sh.style.transform=`translateY(${dy}px)`}},{passive:true});
  sh.addEventListener('touchend',()=>{if(y0==null)return;sh.style.transition='';sh.style.transform='';if(dy>90)closeSheets();y0=null});
});
const head=(t,sub)=>`<div class="sh-t"><div><h3>${t}</h3>${sub?`<div class="mute" style="font-size:13px">${sub}</div>`:''}</div><button class="ib" data-close aria-label="Close">${icon('i-x')}</button></div>`;
document.addEventListener('click',e=>{
  if(e.target.closest('[data-close]')){closeSheets();return}
  if(e.target.closest('[data-open]')){openSettings();buzz(6);return}
  const h=e.target.closest('[data-hist]');if(h){buzz(8);openHistory(h.dataset.hist);return}
});

// ---------- check-in ----------
let ck=null;
function openCheckin(){
  const k=todayKey(),prev=Object.keys(checks).filter(x=>x<k).sort().pop();
  ck=Object.assign({h:prev?checks[prev].h:P.sleepH||8},checks[k]||{});
  renderCheckin();openSheet('sheet');
}
function renderCheckin(){
  let h=head('Morning check-in','Takes 15 seconds. Be honest, nobody else sees it.');
  h+=`<div class="ci"><div class="q"><b>Hours slept</b><span>goal ${P.sleepH} h</span></div><div class="stepper"><button data-hs="-0.5" aria-label="Less">−</button><div class="sv">${fmtHrs(ck.h).replace(/h/,'<small>h</small>').replace(/m$/,'<small>m</small>')}</div><button data-hs="0.5" aria-label="More">+</button></div></div>`;
  Q.forEach(q=>{h+=`<div class="ci"><div class="q"><b>${q.t}</b><span>${ck[q.k]?q.l[ck[q.k]-1]:''}</span></div><div class="seg c5">${q.l.map((l,i)=>`<button class="opt ${ck[q.k]===i+1?'on':''}" data-q="${q.k}" data-v="${i+1}"><b>${i+1}</b><span>${l}</span></button>`).join('')}</div></div>`});
  const dev=P.src!=='none';
  h+=dev?`<div class="ci"><div class="q"><b>From your band or watch app</b><span>optional</span></div><div class="foodf" style="grid-template-columns:1fr 1fr 1fr"><input type="number" inputmode="numeric" id="ckRhr" placeholder="Resting HR" value="${ck.rhr||''}"><input type="number" inputmode="numeric" id="ckHrv" placeholder="HRV ms" value="${ck.hrv||''}"><input type="number" inputmode="numeric" id="ckSteps" placeholder="Steps" value="${ck.steps??''}"></div>${P.src==='apple'?'<button class="addl" id="ckPaste">Paste from Apple Health</button>':''}</div>`
    :`<div class="ci"><div class="q"><b>Resting heart rate</b><span>optional</span></div><input type="number" inputmode="numeric" id="ckRhr" placeholder="bpm, from a watch or a 30 s pulse count × 2" value="${ck.rhr||''}" style="margin-top:8px"></div>`;
  const all=Q.every(q=>ck[q.k]),ok=all||(dev&&(ck.rhr||ck.hrv));
  h+=`<div class="btns" style="margin-top:20px"><button class="btn pri full" id="ckSave" ${ok?'':'disabled style="opacity:.45"'}>${ok?'See my readiness':dev?'Answer the four, or add a heart reading':'Answer all four to continue'}</button></div>`;
  $('sheetBody').innerHTML=h;
  $('sheetBody').onclick=e=>{
    const s=e.target.closest('[data-hs]');if(s){ck.h=clamp(ck.h+ +s.dataset.hs,0,14);buzz(6);keepRhr();renderCheckin();return}
    const o=e.target.closest('[data-q]');if(o){ck[o.dataset.q]=+o.dataset.v;buzz(8);keepRhr();renderCheckin();return}
    if(e.target.closest('#ckPaste')){closeSheets();pasteHealth();return}
    if(e.target.closest('#ckSave')&&(Q.every(q=>ck[q.k])||(P.src!=='none'&&(ck.rhr||ck.hrv)))){keepRhr();checks[todayKey()]=ck;store.set('check',checks);buzz([15,50,25]);closeSheets();render();setTimeout(()=>toast(`Readiness ${scoreOf(todayKey())}`),400)}
  };
}
function keepRhr(){const r=$('ckRhr'),h=$('ckHrv'),st=$('ckSteps');if(r){const v=parseInt(r.value);ck.rhr=v>=30&&v<=120?v:null}if(h){const v=parseInt(h.value);ck.hrv=v>=5&&v<=250?v:null}if(st){const v=parseInt(st.value);ck.steps=v>=0&&v<=100000?v:null}}
$('ckBtn').onclick=e=>{e.stopPropagation();buzz(8);openCheckin()};
$('pasteBtn').onclick=e=>{e.stopPropagation();buzz(8);pasteHealth()};
$('sheetBody').addEventListener('change',e=>{if(ck&&/^ck(Rhr|Hrv|Steps)$/.test(e.target.id)&&$('ckSave')){keepRhr();const ok=Q.every(q=>ck[q.k])||(P.src!=='none'&&(ck.rhr||ck.hrv));const b=$('ckSave');b.disabled=!ok;b.style.opacity=ok?'':'.45';b.textContent=ok?'See my readiness':b.textContent}});
$('hero').onclick=()=>{buzz(8);checks[todayKey()]?openReadiness():openCheckin()};
$('sleepMini').onclick=()=>{buzz(8);checks[todayKey()]?openReadiness():openCheckin()};
$('weekMini').onclick=()=>setTab('train');
$('callCard').onclick=()=>setTab('train');
$('protTile').onclick=()=>setTab('food');
$('wtCard').onclick=()=>{setTab('prog');setTimeout(()=>$('wtIn').focus(),350)};

const SRC=[['Hooper & Mackinnon 1995, Sports Medicine (wellness questionnaire)','https://doi.org/10.2165/00007256-199520050-00003'],['Saw et al. 2016, Br J Sports Med (self-reports track training stress better than many lab markers)','https://doi.org/10.1136/bjsports-2015-094758'],['Hirshkowitz et al. 2015, Sleep Health (7–9 h for adults)','https://doi.org/10.1016/j.sleh.2014.12.010'],['Buchheit 2014, Front Physiol (resting heart rate and HRV in athletes)','https://doi.org/10.3389/fphys.2014.00073'],['Plews et al. 2013, Sports Medicine (HRV against your own baseline, log scale)','https://doi.org/10.1007/s40279-013-0071-8']];
function openReadiness(){
  const k=todayKey(),R=readiness(k),s=R.score,[vt,vx]=verdictOf(s);
  let h=head('Readiness',new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'short'}));
  h+=`<div class="row" style="align-items:flex-end"><div class="bigv" style="color:${col(s)}">${s}</div><div style="text-align:right;padding-bottom:8px"><div style="font-family:BC;font-weight:700;font-size:20px;letter-spacing:.06em;text-transform:uppercase;color:${col(s)}">${vt}</div><div class="mute" style="font-size:13px;max-width:190px">${vx}</div></div></div>`;
  h+=`<div class="sgroup"><span class="cap">What drove it</span>`+R.parts.map(p=>`<div class="factor"><span class="fn">${p.k}</span><span class="fs" style="color:${col(p.s)}">${Math.round(p.s)}</span><div class="fb"><i style="width:${p.s}%;background:${col(p.s)}"></i></div><span class="fd">${esc(p.d)}</span></div>`).join('');
  if(R.flag)h+=`<div class="note"><span class="down">Capped at 54: your ${R.flag==='HRV'?'heart rate variability is far below':'resting heart rate is far above'} your normal.</span> Rest, and see a doctor if you feel unwell.</div>`;
  if(R.building!=null)h+=`<div class="note">Heart readings count once you've logged them on 5 days (${R.building} so far).</div>`;
  const cc=checks[k];if(cc.src||cc.steps!=null)h+=`<div class="note">${cc.src==='apple'?'Synced from Apple Health. ':cc.src==='link'?'Synced from your app. ':''}${cc.steps!=null?`Steps: ${cc.steps.toLocaleString()}.`:''}</div>`;
  h+=`</div><div class="btns"><button class="btn" id="ckEdit">Edit today's check-in</button></div>`;
  h+=`<details class="how"><summary>How it's calculated</summary><p>Each answer becomes 0–100 (1 = 0, 5 = 100). Sleep length scores 100 at your goal and loses 20 points per hour short. Weights: sleep length 25%, energy 25%, soreness 20%, sleep quality 15%, stress 15%. Heart rate variability (25%) and resting heart rate (20%) from a band or watch join once you have 5 days of them, scored against your own last 28 days (HRV on a log scale). Every part is optional; the score uses whatever you give it.</p><p>75+ is Primed, 55–74 Steady, under 55 Recover. Your workout adjusts to the score. A training guide, not a medical reading.</p><div class="srcs">${SRC.map(x=>`<a href="${x[1]}" target="_blank" rel="noopener">${x[0]}</a>`).join('')}</div></details>`;
  $('sheetBody').innerHTML=h;$('sheetBody').onclick=e=>{if(e.target.closest('#ckEdit'))openCheckin()};openSheet('sheet');
}

// ---------- charts ----------
const CW=340;
function axisLabels(pts,H){const n=pts.length;if(!n)return '';const js=n<=7?pts.map((_,i)=>i):[0,Math.floor((n-1)/2),n-1];return js.map(i=>`<text x="${pts[i].x.toFixed(1)}" y="${H-4}" fill="var(--dim)" font-size="11" text-anchor="${n>7&&i===0?'start':n>7&&i===n-1?'end':'middle'}" font-family="B">${pts[i].l}</text>`).join('')}
function scrub(el,pts,label){
  const tt=document.createElement('div');tt.className='tt';el.appendChild(tt);
  const svg=el.querySelector('svg'),cur=svg.querySelector('.cursor');
  const at=e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*CW;let bi=0,bd=1e9;pts.forEach((p,i)=>{const dd=Math.abs(p.x-x);if(dd<bd){bd=dd;bi=i}});return bi};
  let hideT=null,last=-1;
  const show=i=>{const p=pts[i];tt.textContent=label(p);tt.style.left=Math.max(12,Math.min(88,p.x/CW*100))+'%';tt.classList.add('on');if(cur){cur.setAttribute('x1',p.x);cur.setAttribute('x2',p.x);cur.style.opacity=1}clearTimeout(hideT)};
  const hide=()=>{hideT=setTimeout(()=>{tt.classList.remove('on');if(cur)cur.style.opacity=0},1600)};
  el.onpointerdown=e=>{last=at(e);show(last);buzz(5)};
  el.onpointermove=e=>{if(e.buttons||e.pointerType==='touch'){const i=at(e);if(i!==last){last=i;show(i)}}};
  el.onpointerup=hide;el.onpointercancel=hide;
}
function lineChart(el,data,{color='var(--text)',avg=null,fmt=v=>v,goal=null,H=170}={}){
  const Pd=14,T=26,B=24,f=data.map(d=>d.v).filter(v=>v!=null);
  if(f.length<2){el.innerHTML='<div class="empty">Log a few days to see a chart.</div>';return}
  let mn=Math.min(...f,goal??Infinity),mx=Math.max(...f,goal??-Infinity);const pad=(mx-mn)*.15||1;mn-=pad;mx+=pad;
  const y=v=>T+(1-(v-mn)/(mx-mn))*(H-T-B),n=data.length;
  const pts=data.map((d,i)=>({x:Pd+i*(CW-2*Pd)/Math.max(1,n-1),y:d.v==null?null:y(d.v),...d}));
  const vp=pts.filter(p=>p.y!=null),xy=p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`,gid='g'+Math.random().toString(36).slice(2,7);
  const area=`M${vp[0].x.toFixed(1)},${H-B} L${vp.map(xy).join(' L')} L${vp[vp.length-1].x.toFixed(1)},${H-B} Z`;
  el.innerHTML=`<svg viewBox="0 0 ${CW} ${H}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`+
    (avg!=null?`<line x1="${Pd}" x2="${CW-Pd}" y1="${y(avg).toFixed(1)}" y2="${y(avg).toFixed(1)}" stroke="var(--s3)" stroke-dasharray="4 5"/>`:'')+
    (goal!=null?`<line x1="${Pd}" x2="${CW-Pd}" y1="${y(goal).toFixed(1)}" y2="${y(goal).toFixed(1)}" stroke="var(--acc)" stroke-opacity=".5" stroke-dasharray="2 4"/><text x="${Pd}" y="${(y(goal)-6).toFixed(1)}" fill="var(--acc)" font-size="10.5" font-family="B">goal</text>`:'')+
    `<path d="${area}" fill="url(#${gid})"/><polyline points="${vp.map(xy).join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="animation:draw .9s ease forwards"/>`+
    vp.map(p=>`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.cur?5:2.5}" fill="${p.cur?color:'var(--s1)'}" stroke="${color}" stroke-width="1.6"/>`).join('')+
    `<line class="cursor" x1="0" x2="0" y1="${T-6}" y2="${H-B}" stroke="var(--mute)" stroke-width="1" style="opacity:0"/>`+axisLabels(pts,H)+`</svg>`;
  scrub(el,pts,p=>p.v==null?`${p.l} · no data`:`${p.l} · ${fmt(p.v)}`);
}
function barChart(el,data,{max=100,fmt=v=>v,H=150}={}){
  const Pd=6,T=26,B=24,n=data.length,bw=(CW-2*Pd)/n;
  if(!data.some(d=>d.v!=null)){el.innerHTML='<div class="empty">Check in each morning to see your trend.</div>';return}
  const pts=data.map((d,i)=>({x:Pd+i*bw+bw/2,...d}));
  el.innerHTML=`<svg viewBox="0 0 ${CW} ${H}">`+[55,75].map(v=>{const yy=(T+(1-v/max)*(H-T-B)).toFixed(1);return `<line x1="${Pd}" x2="${CW-Pd}" y1="${yy}" y2="${yy}" stroke="var(--s3)" stroke-dasharray="3 5"/>`}).join('')+
    pts.map((p,i)=>{if(p.v==null)return '';const h=Math.max(2,p.v/max*(H-T-B));return `<rect x="${(p.x-bw*.32).toFixed(1)}" y="${(H-B-h).toFixed(1)}" width="${(bw*.64).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4,bw*.2).toFixed(1)}" fill="${p.c}" opacity="${p.cur?1:.5}" style="transform-origin:${p.x.toFixed(1)}px ${H-B}px;animation:grow .6s ${i*20}ms cubic-bezier(.2,.8,.2,1) both"/>`}).join('')+
    `<line class="cursor" x1="0" x2="0" y1="${T-6}" y2="${H-B}" stroke="var(--mute)" stroke-width="1" style="opacity:0"/>`+axisLabels(pts,H)+`</svg>`;
  scrub(el,pts,p=>p.v==null?`${p.l} · no check-in`:`${p.l} · ${fmt(p.v)}`);
}

// ---------- tabs ----------
let tab='today';
function setTab(t){
  if(t===tab)return;tab=t;buzz(6);
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('on',v.id==='v-'+t));
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  window.scrollTo(0,0);if(t==='prog')renderProgress();
}
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab)};

// ---------- train ----------
let rotSel=null,autoOpenKey=null,openEx=null,exList=[];
function renderTrain(){
  const k=todayKey(),wk=weekKeys(),done=wk.filter(x=>wlog[x]&&typeof wlog[x].done==='number').length;
  $('wkCount').textContent=`${done} of ${(P.days||[]).length} done`;
  $('weekDots').innerHTML=wk.map((x,i)=>{const e=wlog[x],cls=e&&typeof e.done==='number'?'done':e&&e.done==='rest'?'rest':'';return `<div>${'MTWTFSS'[i]}<i class="${cls} ${x===k?'today':''} ${!cls&&isPlanned(x)?'plan':''}">${cls==='done'?icon('i-chk',14):new Date(x+'T00:00').getDate()}</i></div>`}).join('');
  const {s,w,planDay,isGym}=trainContext(),n=plan.days.length;
  $('trTip').textContent=s==null?'Check in on the Today tab and your sets adjust to how recovered you are.':s>=75?'Recovered well: try one more rep or a little more weight on your first lifts.':s>=55?'Train as planned, but stop 1–2 reps before failure.':'Low readiness: a light session or a walk is the better choice today.';
  let cap='Today',t,meta='',adj='';
  if(w.noPlan){t='No plan yet';meta='Tap Edit plan below to add your workout days.'}
  else if(w.restDay){t='Rest day';meta=`Next up: ${plan.days[w.pi].name}. Training anyway? Pick it below.`}
  else if(w.rest){t='Rest day';meta='Logged. Back at it next time.'}
  else if(isGym){t=planDay.name;cap=`Today · day ${w.pi+1} of ${n}`;const ex=planDay.exercises;meta=ex.length?`${ex.length} exercises · ${ex.reduce((a,e)=>a+(+e.sets||0),0)} sets`:'No exercises yet. Tap Edit plan to add some.';
    if(w.done)adj=`<span class="adj" style="background:var(--acc2);color:var(--acc)">${icon('i-chk',14)} Done · tap an exercise to fix a set</span>`;
    else if(w.picked)adj=`<span class="adj" style="background:var(--acc2);color:var(--acc)">Logging today · <u data-unpick>change day</u></span>`;
    else if(s!=null)adj=s>=75?`<span class="adj" style="background:rgba(163,224,122,.12);color:var(--hi)">Readiness ${s} · push it</span>`:s>=55?`<span class="adj" style="background:rgba(240,194,75,.12);color:var(--mid)">Readiness ${s} · a bit lighter</span>`:`<span class="adj" style="background:rgba(240,114,92,.12);color:var(--lo)">Readiness ${s} · rest is better</span>`}
  $('sesCap').textContent=cap;$('sesT').textContent=t;$('sesMeta').textContent=meta;$('sesAdj').innerHTML=adj;
  const exl=isGym?(w.done||w.picked?planDay.exercises.map(e=>({...e})):adjusted(planDay.exercises,s)):[];
  const aok=k+':'+w.pi;if(isGym&&!w.done&&openEx==null&&autoOpenKey!==aok){autoOpenKey=aok;const f=exl.findIndex(e=>!e.skip&&((sets[k]||{})[e.name]||[]).filter(x=>x&&x[1]).length<e.sets);openEx=f<0?null:f}
  renderExercises(exl,isGym);
  $('exHint').classList.toggle('hide',!isGym||!exl.length);
  const cur=w.pi!=null?w.pi:nextPlanIdx();
  $('logPick').classList.toggle('hide',isGym||!!w.rest||!n);
  if(!isGym&&!w.rest&&n)$('logPick').innerHTML=`<span class="cap" style="display:block;margin:12px 0 8px">Log a workout today</span><div class="chips" style="flex-wrap:wrap">${plan.days.map((d,j)=>`<button class="chip ${j===cur?'on':''}" data-pick="${j}">${esc(d.name)}</button>`).join('')}</div>`;
  $('wkBtns').classList.toggle('hide',!!w.noPlan||(!isGym&&!w.rest&&!w.restDay));
  $('wkDone').textContent=w.done?'Undo finish':'Finish workout';$('wkDone').className='btn '+(w.done?'':'pri');
  $('wkDone').classList.toggle('hide',!!w.restDay||!!w.rest);
  $('wkRest').textContent=w.rest?'Undo rest':w.restDay?'Log rest':'Rest today';$('wkRest').classList.toggle('hide',!!w.done||!!w.picked);
  $('timerBtn').classList.toggle('hide',!isGym||!!w.done);if(!timerInt)$('timerBtn').textContent=`Start ${fmtRest()} rest timer`;
  if(rotSel==null||rotSel>=n)rotSel=cur||0;
  $('rot').innerHTML=n?plan.days.map((d,j)=>`<div class="rotc ${j===rotSel?'sel':''}" data-j="${j}"><div class="k">DAY ${j+1}</div><b>${esc(d.name)}</b><div class="st">${j===cur?(w.done?'Done today':'Up next'):'&nbsp;'}</div></div>`).join(''):'<div class="empty">No workout days yet.</div>';
  $('plist').innerHTML=n?(plan.days[rotSel].exercises.length?plan.days[rotSel].exercises.map(e=>`<div data-hist="${esc(e.name)}" style="cursor:pointer"><span style="color:var(--text);font-family:B;white-space:normal;font-size:14px">${esc(e.name)}</span><span>${e.sets} × ${esc(e.reps)}</span></div>`).join(''):'<div class="empty">No exercises on this day yet.</div>'):'';
  renderStrength();
}
$('rot').onclick=e=>{const c=e.target.closest('.rotc');if(!c)return;rotSel=+c.dataset.j;buzz(6);renderTrain()};
$('logPick').onclick=e=>{const b=e.target.closest('[data-pick]');if(!b)return;pick[todayKey()]=+b.dataset.pick;store.set('pick',pick);openEx=null;buzz(10);render()};
$('sesAdj').onclick=e=>{if(!e.target.closest('[data-unpick]'))return;delete pick[todayKey()];store.set('pick',pick);openEx=null;buzz(6);render()};
$('planEdit').onclick=()=>{buzz(8);openPlanEditor()};

function lastSets(name){const ks=Object.keys(sets).filter(k=>k<todayKey()&&sets[k][name]&&sets[k][name].some(x=>x&&(x[0]||x[1]))).sort();return ks.length?sets[ks[ks.length-1]][name]:null}
const topOf=a=>{const d=(a||[]).filter(x=>x&&x[1]);if(!d.length)return null;return d.reduce((b,x)=>(x[0]||0)>(b[0]||0)||((x[0]||0)===(b[0]||0)&&x[1]>b[1])?x:b)};
function renderExercises(list,editable){
  exList=list;if(!list.length){$('exList').innerHTML='';return}
  const k=todayKey();
  $('exList').innerHTML=list.map((e,i)=>{
    const today=(sets[k]||{})[e.name]||[],doneN=today.filter(x=>x&&x[1]).length;
    const dots=Array.from({length:e.sets},(_,j)=>`<i class="${today[j]&&today[j][1]?'on':''}"></i>`).join('');
    const t=topOf(lastSets(e.name));
    let h=`<div class="exc ${e.skip?'skip':''} ${doneN>=e.sets?'full':''}" data-i="${i}"><div class="exh"><span class="idx">${String(i+1).padStart(2,'0')}</span><div class="nm"><b>${esc(e.name)}</b><span>${e.sets} × ${esc(e.reps)}${t?` · last <b style="display:inline;font-size:inherit;color:var(--text)">${t[0]?t[0]+' kg':'bw'} × ${t[1]}</b>`:''}${e.chg&&!e.skip?` · <span class="tagx">${esc(e.chg)}</span>`:''}${e.skip?' · skip today':''}</span></div><div class="setdots">${dots}</div></div>`;
    if(editable&&openEx===i&&!e.skip){
      const last=lastSets(e.name),b=bestBefore(e.name);
      h+=`<div class="exb">${e.tip?`<div class="tip">${esc(e.tip)}</div>`:''}${last?`<div class="last">Last time: ${last.filter(x=>x&&(x[0]||x[1])).map(x=>`${x[0]||'–'} kg × ${x[1]||'–'}`).join(' · ')}</div>`+overloadHint(e,last):''}${b?`<div class="last">Best: ${b.kg} kg × ${b.r}</div>`:''}<div class="sethd"><span></span><span>kg</span><span>reps</span><span></span></div>`+
        Array.from({length:e.sets},(_,j)=>{const v=today[j]||[],l=(last||[])[j]||[];return `<div class="setrow ${v[1]?'done':''}" data-j="${j}"><span class="sn">${j+1}</span><input type="number" inputmode="decimal" placeholder="${l[0]?l[0]+' kg':'kg'}" value="${v[0]??''}" data-ex="${esc(e.name)}" data-j="${j}" data-f="0"><input type="number" inputmode="numeric" placeholder="${l[1]?l[1]+' reps':'reps'}" value="${v[1]??''}" data-ex="${esc(e.name)}" data-j="${j}" data-f="1"><button class="chk" data-ex="${esc(e.name)}" data-j="${j}" aria-label="Log set">${icon('i-chk')}</button></div>`}).join('')+`<button class="histl" data-hist="${esc(e.name)}">${icon('i-prog',14)} History and trend</button></div>`;
    }
    return h+'</div>';
  }).join('');
}
// Progressive overload: double progression. Best set = highest estimated 1RM (Epley).
const e1rm=(kg,r)=>kg&&r?kg*(1+r/30):0;
function repRange(e){const m=String(e.reps).match(/(\d+)\s*-\s*(\d+)/);if(m)return [+m[1],+m[2]];const n=String(e.reps).match(/\d+/);return n?[+n[0],+n[0]]:null}
function bestBefore(name){let b=null;Object.keys(sets).filter(k=>k<todayKey()).forEach(k=>((sets[k]||{})[name]||[]).forEach(x=>{if(x&&x[0]&&x[1]){const v=e1rm(x[0],x[1]);if(!b||v>b.v)b={v,kg:x[0],r:x[1],date:k}}}));return b}
function overloadHint(e,last){
  const done=(last||[]).filter(x=>x&&x[1]);if(!done.length)return '';
  const rr=repRange(e),kg=Math.max(...done.map(x=>x[0]||0));
  if(/\bs\b|sec/i.test(e.reps))return `<div class="ovl">Beat it: hold a few seconds longer than last time.</div>`;
  if(!rr||!kg||/fail/i.test(e.reps))return `<div class="ovl">Beat it: one more rep than last time.</div>`;
  const step=kg>=40?2.5:kg>=10?2:1;
  if(done.length>=e.sets&&done.every(x=>x[1]>=rr[1]))return `<div class="ovl up">All sets hit ${rr[1]}. Go up: try <b>${+(kg+step).toFixed(1)} kg</b>.</div>`;
  if(done.some(x=>x[1]<rr[0]))return `<div class="ovl">Stay at ${kg} kg and build reps toward ${rr[0]}–${rr[1]}.</div>`;
  return `<div class="ovl">Same ${kg} kg, aim for one more rep per set.</div>`;
}
function exHistory(name){return Object.keys(sets).sort().map(k=>{const a=((sets[k]||{})[name]||[]).filter(x=>x&&x[1]);if(!a.length)return null;const t=topOf(a);return {k,a,kg:t[0]||0,r:t[1],e:Math.max(...a.map(x=>e1rm(x[0],x[1])||0)),vol:a.reduce((v,x)=>v+(x[0]||0)*x[1],0)}}).filter(Boolean)}
function trendOf(h){
  if(!h.length)return null;const L=h[h.length-1];
  if(h.length===1)return {c:'flat',t:'First session logged. Beat it next time.'};
  const Pv=h[h.length-2],w=h.slice(-3);
  if(L.kg>Pv.kg)return {c:'up',t:`Going up: ${Pv.kg} → ${L.kg} kg`};
  if(L.kg<Pv.kg)return {c:'down',t:`Down from ${Pv.kg} kg last time. Fine on a light day.`};
  if(L.r>Pv.r||L.vol>Pv.vol)return {c:'up',t:`Same ${L.kg} kg, more reps. Still progressing.`};
  if(w.length===3&&w.every(x=>x.kg===L.kg&&x.r<=w[0].r))return {c:'stuck',t:`Stuck at ${L.kg} kg × ${L.r} for 3 sessions. Try one more rep, or a little more weight for fewer reps.`};
  return {c:'flat',t:`Same as last time: ${L.kg} kg × ${L.r}. Aim for one more rep.`};
}
const TRC={up:'var(--hi)',down:'var(--lo)',stuck:'var(--mid)',flat:'var(--mute)'};
const fmtSet=x=>`${x[0]?x[0]:'bw'}×${x[1]}`;
function openHistory(name){
  const h=exHistory(name),tr=trendOf(h);
  let b=head(esc(name.split(' (')[0]),`${h.length} session${h.length===1?'':'s'} logged`);
  if(!h.length){b+='<div class="empty">No sets logged yet. Open the exercise in today\'s workout and enter kg and reps for each set.</div>';$('sheetBody').innerHTML=b;$('sheetBody').onclick=null;openSheet('sheet');return}
  b+=`<div class="note" style="color:${TRC[tr.c]};font-weight:600">${esc(tr.t)}</div><div class="sgroup"><span class="cap">Estimated max each session (kg)</span><div class="chart" id="shChart"></div></div>`;
  b+=`<div class="sgroup"><span class="cap">Every session</span>${h.slice().reverse().map(x=>`<div class="hrow"><span>${dLbl(x.k)}</span><span>${x.a.map(fmtSet).join(' · ')}</span></div>`).join('')}</div>`;
  b+=`<details class="how"><summary>How it's judged</summary><p>Progressive overload means doing a little more over time: more weight, or more reps at the same weight. Work inside the rep range; once every set reaches the top, add the smallest weight step. The chart shows your estimated one-rep max (Epley formula) so heavier-fewer and lighter-more sets compare fairly.</p></details>`;
  $('sheetBody').innerHTML=b;$('sheetBody').onclick=null;openSheet('sheet');
  lineChart($('shChart'),h.slice(-20).map(x=>({v:+x.e.toFixed(1),l:dLbl(x.k)})),{color:'var(--acc)',fmt:v=>v+' kg'});
}
function renderStrength(){
  const names=new Set();Object.values(sets).forEach(d=>Object.keys(d||{}).forEach(n=>{if((d[n]||[]).some(x=>x&&x[1]))names.add(n)}));
  if(!names.size){$('progWrap').classList.add('hide');return}
  $('progWrap').classList.remove('hide');
  const rows=[...names].map(n=>{const h=exHistory(n);return {n,t:trendOf(h),L:h[h.length-1]}}).sort((a,b)=>b.L.k.localeCompare(a.L.k)).slice(0,12);
  $('progList').innerHTML=rows.map(r=>`<div class="prow" data-hist="${esc(r.n)}"><div class="nm"><b>${esc(r.n.split(' (')[0])}</b><span>${r.L.kg?r.L.kg+' kg':'bw'} × ${r.L.r} · ${dLbl(r.L.k)}</span></div><span class="ptag" style="color:${TRC[r.t.c]}">${{up:'↑ Up',down:'↓ Down',stuck:'Stuck',flat:'Same'}[r.t.c]}</span></div>`).join('');
}
function checkPB(name,j){const x=((sets[todayKey()]||{})[name]||[])[j];if(!x||!x[0]||!x[1])return;const b=bestBefore(name);if(b&&e1rm(x[0],x[1])>b.v+0.01){buzz([30,60,30,60,60]);toast(`New best: ${x[0]} kg × ${x[1]}`)}}
function saveSet(name,j,f,val){const k=todayKey();sets[k]=sets[k]||{};const a=sets[k][name]=sets[k][name]||[];a[j]=a[j]||[null,null];a[j][f]=val;store.set('sets',sets)}
function refreshExRow(exEl){
  const e=exList[+exEl.dataset.i],today=(sets[todayKey()]||{})[e.name]||[];
  exEl.querySelectorAll('.setdots i').forEach((d,j)=>d.classList.toggle('on',!!(today[j]&&today[j][1])));
  exEl.querySelectorAll('.setrow').forEach(r=>r.classList.toggle('done',!!(today[+r.dataset.j]&&today[+r.dataset.j][1])));
  exEl.classList.toggle('full',today.filter(x=>x&&x[1]).length>=e.sets);
}
$('exList').addEventListener('click',e=>{
  const chk=e.target.closest('.chk');
  if(chk){const row=chk.closest('.setrow'),exEl=chk.closest('.exc'),j=+chk.dataset.j,name=chk.dataset.ex;
    const ins=row.querySelectorAll('input'),cur=((sets[todayKey()]||{})[name]||[])[j]||[];
    if(cur[1]){chk.classList.remove('pop');void chk.offsetWidth;chk.classList.add('pop');return}
    let kg=ins[0].value||parseFloat(ins[0].placeholder)||'',reps=ins[1].value||parseFloat(ins[1].placeholder)||'';
    if(!reps){const m=String(exList[+exEl.dataset.i].reps).match(/\d+/);reps=m?m[0]:''}
    if(!reps){ins[1].focus();return}
    ins[0].value=kg;ins[1].value=reps;saveSet(name,j,0,kg===''?null:+kg);saveSet(name,j,1,+reps);
    refreshExRow(exEl);chk.classList.remove('pop');void chk.offsetWidth;chk.classList.add('pop');buzz(25);startTimer(restLen());checkPB(name,j);renderStrength();return}
  if(e.target.closest('input')||e.target.closest('[data-hist]'))return;
  const r=e.target.closest('.exh');if(!r)return;const i=+r.closest('.exc').dataset.i;
  if(!trainContext().isGym||exList[i]?.skip)return;
  openEx=openEx===i?null:i;buzz(6);renderExercises(exList,true);
});
$('exList').addEventListener('change',e=>{const t=e.target;if(!t.dataset.ex)return;
  const was=(((sets[todayKey()]||{})[t.dataset.ex]||[])[+t.dataset.j]||[])[1];
  saveSet(t.dataset.ex,+t.dataset.j,+t.dataset.f,t.value===''?null:+t.value);
  refreshExRow(t.closest('.exc'));renderStrength();
  if(t.dataset.f==='1'&&t.value&&!was){buzz(25);startTimer(restLen());checkPB(t.dataset.ex,+t.dataset.j)}
});

// rest timer: sound + vibration (Android) while Ember is open
let timerEnd=0,timerInt=null,timerLen=120,actx=null;
const restLen=()=>P.rest||120;
const fmtRest=()=>{const s=restLen();return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
function unlockAudio(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
function beep(){if(!actx)return;try{[0,.28,.56].forEach(t=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;o.connect(g);g.connect(actx.destination);const s=actx.currentTime+t;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.4,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.2);o.start(s);o.stop(s+.22)})}catch(e){}}
function startTimer(sec){unlockAudio();timerLen=sec;timerEnd=Date.now()+sec*1000;clearInterval(timerInt);timerInt=setInterval(tick,200);$('tpill').classList.remove('go');$('tpL').textContent='rest';$('tpill').classList.add('on');tick()}
function stopTimer(){clearInterval(timerInt);timerInt=null;$('tpill').classList.remove('on','go');$('timerBtn').textContent=`Start ${fmtRest()} rest timer`}
function tick(){const ms=Math.max(0,timerEnd-Date.now()),left=Math.ceil(ms/1000);
  $('tpT').textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;$('tpArc').style.strokeDashoffset=94.25*(1-ms/(timerLen*1000));
  $('timerBtn').textContent=timerInt?'Stop rest timer':`Start ${fmtRest()} rest timer`;
  if(!ms){clearInterval(timerInt);timerInt=null;$('tpill').classList.add('go');$('tpT').textContent='Go';$('tpL').textContent='next set';$('timerBtn').textContent=`Start ${fmtRest()} rest timer`;buzz([300,150,300]);beep();notify('Rest is over','Time for your next set.');
    setTimeout(()=>{if(!timerInt)$('tpill').classList.remove('on','go')},4000)}}
$('timerBtn').onclick=()=>{timerInt?stopTimer():startTimer(restLen())};
$('tpX').onclick=stopTimer;
$('tpAdd').onclick=()=>{if(!timerInt)return;timerEnd+=30000;timerLen+=30;buzz(8);tick()};
async function notify(title,body){try{if(!document.hidden||!('Notification' in window)||Notification.permission!=='granted')return;const r=await navigator.serviceWorker?.getRegistration();r&&r.showNotification(title,{body,icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:'ember-rest',vibrate:[300,150,300]})}catch(e){}}

function setLog(v){const k=todayKey();if(v===undefined)delete wlog[k];else wlog[k]={done:v};store.set('log',wlog);render()}
$('wkDone').onclick=()=>{const w=workoutFor(todayKey());if(w.done){setLog(undefined);return}openEx=null;stopTimer();setLog(w.pi);buzz([20,60,20,60,40]);toast('Workout logged. Nice work.',()=>setLog(undefined))};
$('wkRest').onclick=()=>{const w=workoutFor(todayKey());if(w.rest){setLog(undefined);return}setLog('rest');buzz(10);toast('Rest day logged',()=>setLog(undefined))};

// ---------- plan editor ----------
let edTmpl=false;
function openPlanEditor(){edTmpl=false;renderPlanEditor();openSheet('sheet')}
function renderPlanEditor(){
  let h=head('Your plan','Rename days, add or remove exercises. Saves as you type.');
  if(edTmpl){
    h+=`<div class="sgroup"><span class="cap">Start from a template</span><div class="seg">${Object.entries(TEMPLATES).map(([k,t])=>`<button class="opt" data-tmpl="${k}"><b>${t.t}</b><span>${t.d}</span></button>`).join('')}</div><div class="note">This replaces your current days and exercises. Your logged sets stay.</div><div class="btns"><button class="btn ghost" data-tback>Back</button></div></div>`;
  }else{
    h+=plan.days.map((d,i)=>`<div class="ed-day" data-d="${i}"><div class="dh"><input value="${esc(d.name)}" data-dn="${i}" aria-label="Day name"><button class="x" data-deld="${i}" aria-label="Delete day">${icon('i-x')}</button></div>`+
      (d.exercises.length?`<div class="ed-hd"><span>Exercise</span><span style="text-align:center">Sets</span><span style="text-align:center">Reps</span><span></span></div>`:'')+
      d.exercises.map((e,j)=>`<div class="ed-ex"><input value="${esc(e.name)}" data-en="${i}:${j}" placeholder="Exercise"><input class="c" type="number" inputmode="numeric" value="${e.sets}" data-es="${i}:${j}"><input class="c" value="${esc(e.reps)}" data-er="${i}:${j}" placeholder="8-12"><button class="x" data-dele="${i}:${j}" aria-label="Remove">${icon('i-x')}</button></div>`).join('')+
      `<button class="addl" data-adde="${i}">+ Add exercise</button></div>`).join('');
    h+=`<div class="btns"><button class="btn" data-addd>+ Add a day</button><button class="btn" data-tmplopen>Use a template</button></div><div class="note">Reps can be a range like 8-12 or a time like 30-60 s. Ember suggests more weight once you hit the top of the range on every set.</div>`;
  }
  $('sheetBody').innerHTML=h;
  const sb=$('sheetBody');
  sb.onclick=e=>{
    const t=e.target.closest('[data-tmpl]');if(t){if(!confirmReplace())return;plan=JSON.parse(JSON.stringify(TEMPLATES[t.dataset.tmpl]));delete plan.t;delete plan.d;savePlan();edTmpl=false;rotSel=null;buzz(10);renderPlanEditor();render();toast('Plan updated');return}
    if(e.target.closest('[data-tback]')){edTmpl=false;renderPlanEditor();return}
    if(e.target.closest('[data-tmplopen]')){edTmpl=true;renderPlanEditor();return}
    if(e.target.closest('[data-addd]')){plan.days.push({name:`Day ${plan.days.length+1}`,exercises:[]});savePlan();renderPlanEditor();render();return}
    const ad=e.target.closest('[data-adde]');if(ad){plan.days[+ad.dataset.adde].exercises.push({name:'',sets:3,reps:'8-12'});savePlan();renderPlanEditor();const ins=sb.querySelectorAll(`[data-en^="${ad.dataset.adde}:"]`);ins[ins.length-1]?.focus();return}
    const de=e.target.closest('[data-dele]');if(de){const [i,j]=de.dataset.dele.split(':').map(Number);plan.days[i].exercises.splice(j,1);savePlan();renderPlanEditor();render();return}
    const dd=e.target.closest('[data-deld]');if(dd){const i=+dd.dataset.deld;if(plan.days[i].exercises.length&&!confirm(`Delete ${plan.days[i].name}?`))return;plan.days.splice(i,1);savePlan();rotSel=null;renderPlanEditor();render();return}
  };
  sb.oninput=e=>{const t=e.target;
    if(t.dataset.dn!=null)plan.days[+t.dataset.dn].name=t.value||'Day';
    else if(t.dataset.en){const [i,j]=t.dataset.en.split(':').map(Number);const old=plan.days[i].exercises[j].name;plan.days[i].exercises[j].name=t.value;renameSets(old,t.value)}
    else if(t.dataset.es){const [i,j]=t.dataset.es.split(':').map(Number);plan.days[i].exercises[j].sets=clamp(parseInt(t.value)||1,1,10)}
    else if(t.dataset.er){const [i,j]=t.dataset.er.split(':').map(Number);plan.days[i].exercises[j].reps=t.value}
    else return;
    savePlan();clearTimeout(renderPlanEditor.t);renderPlanEditor.t=setTimeout(render,400);
  };
}
function confirmReplace(){return !plan.days.some(d=>d.exercises.length)||confirm('Replace your current plan with this template?')}
function renameSets(oldN,newN){if(!oldN||!newN||oldN===newN)return;const k=todayKey();if(sets[k]&&sets[k][oldN]&&!sets[k][newN]){sets[k][newN]=sets[k][oldN];delete sets[k][oldN];store.set('sets',sets)}}

// ---------- food ----------
const FOODS={
  veg:[['Paneer','100 g',265,18,1,21],['Soya chunks','50 g dry',172,26,16,0.5],['Dal','1 bowl',170,9,26,3],['Curd','200 g',120,7,9,6],['Milk','1 glass',150,8,12,8],['Chana','1 cup cooked',270,14,45,4],['Rajma','1 cup cooked',225,15,40,1],['Tofu','100 g',120,12,3,7],['Peanut butter','2 tbsp',190,8,6,16],['Greek yogurt','150 g',130,15,6,4],['Whey','1 scoop',120,24,3,1.5],['Roti','1',105,3,18,3],['Rice','1 cup cooked',205,4,45,0.5]],
  egg:[['Eggs','2 whole',140,12,1,10],['Egg whites','4',68,14,1,0]],
  nonveg:[['Chicken breast','100 g cooked',165,31,0,4],['Fish','100 g cooked',130,24,0,3],['Tuna','1 can',120,26,0,1]]};
const quickList=()=>{const base=FOODS.veg.slice(),d=P.diet;let l=d==='nonveg'?[...FOODS.nonveg,...FOODS.egg,...base]:d==='egg'?[...FOODS.egg,...base]:base;
  return [...myFoods.map(f=>({...f,mine:true})),...l.map(x=>({n:x[0],p:x[1],kcal:x[2],pr:x[3],c:x[4],f:x[5]}))]};
function foodToday(){return food[todayKey()]||[]}
function addFood(entry){const l=foodToday();l.push(entry);food[todayKey()]=l;store.set('food',food);buzz(12);render();
  toast(`${entry.name.split(' (')[0]} +${entry.pr} g protein`,()=>{const l2=foodToday(),k=l2.lastIndexOf(entry);if(k>=0){l2.splice(k,1);food[todayKey()]=l2;store.set('food',food);render()}})}
$('quick').onclick=e=>{const b=e.target.closest('[data-q]');if(!b)return;const q=quickList()[+b.dataset.q];addFood({name:q.p?`${q.n} (${q.p})`:q.n,kcal:q.kcal||0,pr:q.pr||0,c:q.c||0,f:q.f||0,t:Date.now()})};
let qPress=null;$('quick').addEventListener('contextmenu',e=>{const b=e.target.closest('[data-q]');if(!b)return;const q=quickList()[+b.dataset.q];if(!q.mine)return;e.preventDefault();if(confirm(`Remove ${q.n} from quick add?`)){myFoods=myFoods.filter(f=>f.n!==q.n);store.set('myfoods',myFoods);renderFood()}});
$('fAdd').onclick=()=>{const n=$('fName').value.trim(),kc=num($('fKcal').value,0),pr=num($('fPr').value,0),cb=num($('fCarb').value,0);
  if(!n){$('fName').focus();return}
  addFood({name:n,kcal:kc,pr,c:cb,f:0,t:Date.now()});
  if($('fSave').checked&&!myFoods.some(f=>f.n===n)){myFoods.unshift({n,p:'',kcal:kc,pr,c:cb,f:0});store.set('myfoods',myFoods)}
  ['fName','fKcal','fPr','fCarb'].forEach(i=>$(i).value='');$('fSave').checked=false;$('addFood').open=false;renderFood()};
function renderFood(){
  const l=foodToday(),S=k=>Math.round(l.reduce((a,f)=>a+(+f[k]||0),0)),kc=S('kcal'),pr=S('pr'),kt=kcalT(),pt=protT();
  $('kcalEaten').textContent=kc.toLocaleString();$('kcalLeft').textContent=kc>kt?`${(kc-kt).toLocaleString()} over`:`${(kt-kc).toLocaleString()} left`;
  $('kcalArc').style.strokeDashoffset=364.4*(1-Math.min(1,kc/kt));
  $('protTxt').textContent=`${pr} / ${pt} g`;$('protBar').style.width=Math.min(100,pr/pt*100)+'%';
  $('carbTxt').textContent=S('c')+' g';$('fatTxt').textContent=S('f')+' g';
  const q=quickList();$('quick').innerHTML=q.map((x,i)=>`<button class="chip" data-q="${i}">${esc(x.n)} <span class="dim">+${x.pr}g</span></button>`).join('');
  $('dietTag').textContent={veg:'Vegetarian',egg:'Eggetarian',nonveg:'Non-veg'}[P.diet]||'';
  $('foodList').innerHTML=l.length?l.map((f,i)=>`<div class="meal"><div class="vd" style="background:var(--acc)"></div><div class="bd"><b>${esc(f.name)}</b><div class="mm">${Math.round(f.kcal||0)} kcal · ${Math.round(f.pr||0)} g protein${f.c?` · ${Math.round(f.c)} g carbs`:''}</div></div><button class="x" data-fdel="${i}" aria-label="Remove">${icon('i-x')}</button></div>`).join(''):'<div class="empty">Nothing logged yet. Tap a quick-add button above.</div>';
  const left=pt-pr;$('foodMsg').innerHTML=left>0&&new Date().getHours()>=17?`<span class="mute">${left} g protein to go. ${P.diet==='veg'?'Paneer, soya or curd':'Eggs, chicken or paneer'} closes it fastest.</span>`:'';
}
$('foodList').onclick=e=>{const b=e.target.closest('[data-fdel]');if(!b)return;const l=foodToday(),i=+b.dataset.fdel,it=l[i];l.splice(i,1);food[todayKey()]=l;store.set('food',food);buzz(8);render();toast('Removed',()=>{const l2=foodToday();l2.splice(i,0,it);food[todayKey()]=l2;store.set('food',food);render()})};

// ---------- water ----------
function waterToday(){return (water[todayKey()]||[]).reduce((a,b)=>a+b,0)}
function addWater(v){const k=todayKey(),l=water[k]||[];if(v==='undo'){if(!l.length)return;l.pop()}else l.push(v);water[k]=l;store.set('water',water);buzz(v==='undo'?6:[10,40,10]);render()}
document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{const v=b.dataset.w==='undo'?'undo':+b.dataset.w;addWater(v);if(v!=='undo')toast(`+${v>=1000?v/1000+' L':v+' ml'} water`,()=>addWater('undo'))});
$('waterTile').onclick=e=>{
  const t=$('waterTile'),r=t.getBoundingClientRect(),s=document.createElement('span'),sz=Math.max(r.width,r.height)*.6;
  s.className='ripple';s.style.width=s.style.height=sz+'px';s.style.left=(e.clientX-r.left-sz/2)+'px';s.style.top=(e.clientY-r.top-sz/2)+'px';t.appendChild(s);setTimeout(()=>s.remove(),650);
  addWater(250);toast('+250 ml water',()=>addWater('undo'));
};
function renderWater(){
  const {isGym}=trainContext(),ml=waterToday(),wt=waterT(isGym);
  $('waterNow').textContent=fmtL(ml);$('waterOf').textContent=`of ${fmtL(wt)}${isGym&&P.gymWater?' · training day':''}`;
  $('waterLeft').textContent=ml>=wt?'Target hit':`${fmtL(wt-ml)} to go`;
  const g=Math.max(6,Math.min(14,Math.round(wt/250))),per=wt/g;
  $('glasses').style.gridTemplateColumns=`repeat(${g},1fr)`;
  $('glasses').innerHTML=Array.from({length:g},(_,i)=>`<i class="${ml>=(i+1)*per-1?'on':''}"></i>`).join('');
}

// ---------- weight ----------
const latestWeight=()=>{const ks=Object.keys(wts).sort();const k=ks.pop();return k?{k,kg:wts[k]}:(P.kg?{k:null,kg:P.kg}:null)};
const startWeight=()=>{const ks=Object.keys(wts).sort();return P.startKg||(ks.length?wts[ks[0]]:P.kg)};
$('wtSave').onclick=()=>{const v=num($('wtIn').value);if(!v||v<25||v>350){$('wtMsg').innerHTML='<span class="down">Enter your weight in kg.</span>';return}
  wts[todayKey()]=+v.toFixed(1);store.set('wt',wts);P.kg=+v.toFixed(1);saveP();$('wtIn').value='';$('wtMsg').innerHTML='<span class="up">Saved.</span> <span class="mute">Weigh at the same time each week, before breakfast.</span>';buzz(12);render();renderProgress()};

// ---------- progress ----------
let rdN=14;
$('rdRange').onclick=e=>{const c=e.target.closest('[data-n]');if(!c)return;rdN=+c.dataset.n;document.querySelectorAll('#rdRange .chip').forEach(x=>x.classList.toggle('on',x===c));buzz(6);renderProgress()};
function renderProgress(){
  const k=todayKey(),ks=Array.from({length:rdN},(_,i)=>keyAdd(k,i-rdN+1)),sc=ks.map(scoreOf),f=sc.filter(v=>v!=null);
  $('rdAvg').textContent=f.length?`avg ${Math.round(mean(f))}`:'';
  barChart($('rdChart'),ks.map((x,i)=>({v:sc[i],l:dLbl(x),c:col(sc[i]),cur:x===k})));
  const wk=Object.keys(wts).sort().slice(-20);
  $('wtLatest').textContent=wk.length?`${wts[wk[wk.length-1]]} kg${P.goalKg?` · goal ${P.goalKg}`:''}`:'';
  lineChart($('wtChart'),wk.map(x=>({v:wts[x],l:dLbl(x),cur:x===wk[wk.length-1]})),{color:'var(--acc)',fmt:v=>v+' kg',goal:P.goalKg||null});
  renderRecap();renderGrid7();renderPhotos();
  $('kcalTarget').textContent=kcalT().toLocaleString();$('protTarget').textContent=protT()+'g';$('waterTarget').textContent=(waterBase()/1000).toFixed(1)+'L';$('sleepTarget').textContent=P.sleepH+'h';
}
function renderRecap(){
  const t=new Date(),wk=weekKeys().filter(x=>x<=todayKey());
  const done=wk.filter(x=>wlog[x]&&typeof wlog[x].done==='number').length;
  const sc=wk.map(scoreOf).filter(v=>v!=null),pr=wk.map(x=>(food[x]||[]).reduce((a,f)=>a+(+f.pr||0),0)).filter(v=>v>0);
  const wDays=wk.filter(x=>(water[x]||[]).reduce((a,b)=>a+b,0)>=waterT(!!(wlog[x]&&typeof wlog[x].done==='number'))).length;
  $('recap').innerHTML=`<div><div class="v">${done}/${(P.days||[]).length}</div><div class="k">workouts</div></div><div><div class="v">${sc.length?Math.round(mean(sc)):'–'}</div><div class="k">readiness</div></div><div><div class="v">${pr.length?Math.round(mean(pr)):'–'}</div><div class="k">protein g/day</div></div><div><div class="v">${wDays}/${wk.length}</div><div class="k">water days</div></div>`;
}
function renderGrid7(){
  const k=todayKey(),ks=Array.from({length:7},(_,i)=>keyAdd(k,i-6));
  const rows=[['Check-in',x=>checks[x]?'on':'off'],['Workout',x=>wlog[x]&&typeof wlog[x].done==='number'?'on':wlog[x]&&wlog[x].done==='rest'?'part':isPlanned(x)&&x<k?'off':'na'],
    ['Water',x=>{const m=(water[x]||[]).reduce((a,b)=>a+b,0),t=waterT(!!(wlog[x]&&typeof wlog[x].done==='number'));return m>=t?'on':m>=t/2?'part':'off'}],
    ['Protein',x=>{const p=(food[x]||[]).reduce((a,f)=>a+(+f.pr||0),0),t=protT();return p>=t?'on':p>=t/2?'part':'off'}],
    ['Sleep',x=>!checks[x]?'off':checks[x].h>=P.sleepH?'on':checks[x].h>=P.sleepH-1?'part':'off']];
  $('grid7').innerHTML='<span></span>'+ks.map(x=>`<span class="h">${DOW[new Date(x+'T00:00').getDay()][0]}</span>`).join('')+rows.map(([l,fn])=>`<span class="l">${l}</span>`+ks.map(x=>`<span class="c"><i class="${fn(x)}"></i></span>`).join('')).join('');
}
// progress photos: IndexedDB, never uploaded
const PDB=new Promise(res=>{try{const r=indexedDB.open('ember-share',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});
const pget=async k=>{const db=await PDB;if(!db)return null;return new Promise(r=>{const q=db.transaction('photos').objectStore('photos').get(k);q.onsuccess=()=>r(q.result||null);q.onerror=()=>r(null)})};
const pput=async(k,v)=>{const db=await PDB;if(!db)return false;return new Promise(r=>{const t=db.transaction('photos','readwrite');t.objectStore('photos').put(v,k);t.oncomplete=()=>r(true);t.onerror=()=>r(false)})};
const pkeys=async()=>{const db=await PDB;if(!db)return [];return new Promise(r=>{const q=db.transaction('photos').objectStore('photos').getAllKeys();q.onsuccess=()=>r(q.result||[]);q.onerror=()=>r([])})};
const pclear=async()=>{const db=await PDB;if(!db)return;return new Promise(r=>{const t=db.transaction('photos','readwrite');t.objectStore('photos').clear();t.oncomplete=()=>r()})};
const mondayKey=()=>weekKeys()[0];
async function shrink(file){
  const url=URL.createObjectURL(file);try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
  const sc=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',0.78)}finally{URL.revokeObjectURL(url)}}
async function renderPhotos(){
  const ks=(await pkeys()).sort(),first=ks[0],last=ks[ks.length-1];
  const cell=async(k,lbl)=>{const v=k?await pget(k):null;return `<div class="ph">${v?`<img src="${v.img}" alt="">`:'<div class="phx">No photo yet</div>'}<span>${lbl}</span></div>`};
  const wl=k=>k?new Date(k+'T00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'}):'';
  $('phPair').innerHTML=(await cell(first,first?'First · '+wl(first):'First'))+(await cell(last&&last!==first?last:null,last&&last!==first?'Latest · '+wl(last):'Latest'));
  $('phNote').textContent=ks.length?`${ks.length} week${ks.length>1?'s':''} saved. Same spot, light and pose each week.`:'One photo a week: same spot, light and pose. Saved only on this phone.';
}
$('phFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const img=await shrink(f);if(await pput(mondayKey(),{img,date:todayKey()})){toast('Progress photo saved');renderPhotos()}else toast('Could not save the photo')}catch(err){toast('Could not read that photo')}};
$('tgtCard').onclick=()=>{buzz(8);openTargets()};

const TSRC={mifflin:['Mifflin et al. 1990, Am J Clin Nutr','https://doi.org/10.1093/ajcn/51.2.241'],morton:['Morton et al. 2018, Br J Sports Med','https://doi.org/10.1136/bjsports-2017-097608'],issn:['Jäger et al. 2017, ISSN position stand on protein','https://doi.org/10.1186/s12970-017-0177-8'],efsa:['EFSA 2010, dietary reference values for water','https://doi.org/10.2903/j.efsa.2010.1459'],sleep:['Hirshkowitz et al. 2015, Sleep Health','https://doi.org/10.1016/j.sleh.2014.12.010']};
function openTargets(){
  const g=goalOf(),S=k=>`<a href="${TSRC[k][1]}" target="_blank" rel="noopener">${TSRC[k][0]}</a>`;
  const T=(name,val,auto,lines,src)=>`<div class="sgroup"><div class="row"><span class="cap">${name}</span><b style="font-family:BC;font-size:20px">${val}</b></div>${lines.map(x=>`<p class="tp">${x}</p>`).join('')}${auto?'':'<p class="ev"><b>You set this yourself.</b> Change it in Settings.</p>'}<div class="srcs">${src.map(S).join('')}</div></div>`;
  let h=head('Daily targets',`${g.t} · ${P.kg} kg · ${P.cm} cm · ${P.age} y`);
  h+=T('Calories',kcalT().toLocaleString()+' kcal',!P.kcal,[`Resting energy (Mifflin-St Jeor) is ${Math.round(bmr()).toLocaleString()} kcal. × ${pal()} for ${(P.days||[]).length} training days a week, then ${g.adj>0?'+':g.adj<0?'−':'±'}${Math.abs(g.adj*100)}% for "${g.t.toLowerCase()}".`,'The formula is within about 10% for most people, so let your weight trend decide: if it moves the wrong way for 2 weeks, change by about 150 kcal a day.'],['mifflin']);
  h+=T('Protein',protT()+' g',!P.prot,[`${g.prot} g per kg of body weight. Muscle gain levels off around 1.6 g/kg on average; 2.2 g/kg covers nearly everyone and protects muscle when eating less.`],['morton','issn']);
  h+=T('Water',fmtL(waterBase()),!P.water,[`About ${P.sex==='f'?'1.6':'2.0'} L from drinks a day (EFSA sets ${P.sex==='f'?'2.0':'2.5'} L total, about 20% comes from food).${P.gymWater?' Ember adds 0.5 L on training days.':''} Drink more in hot weather.`],['efsa']);
  h+=T('Sleep',P.sleepH+' h',true,['Adults need 7–9 hours. Readiness scores sleep against this goal.'],['sleep']);
  h+=`<div class="btns"><button class="btn" data-open>Change targets</button></div>`;
  $('sheetBody').innerHTML=h;$('sheetBody').onclick=null;openSheet('sheet');
}

// ---------- settings ----------
const DAYS_ORDER=[1,2,3,4,5,6,0];
function dayChips(sel,attr){return `<div class="daychips">${DAYS_ORDER.map(d=>`<button class="${sel.includes(d)?'on':''}" ${attr}="${d}">${DOW[d][0]}</button>`).join('')}</div>`}
function seg(name,cur,opts,cls='c2'){return `<div class="seg ${cls}">${opts.map(([v,t,s])=>`<button class="opt ${cur===v?'on':''}" data-set="${name}" data-val="${v}"><b>${t}</b>${s?`<span>${s}</span>`:''}</button>`).join('')}</div>`}
const GOALOPTS=Object.entries(GOALS).map(([k,g])=>[k,g.t,g.s]);
const DIETOPTS=[['veg','Vegetarian',''],['egg','Eggetarian',''],['nonveg','Non-veg','']];
function openSettings(){renderSettings();openSheet('settings')}
function renderSettings(){
  let h=head('Settings');
  h+=`<div class="sgroup"><span class="cap">You</span><div class="form2">
    <label class="lab">Name<input id="sName" value="${esc(P.name)}" placeholder="Optional" autocomplete="given-name"></label>
    <label class="lab">Body (for formulas)<select id="sSex"><option value="m" ${P.sex==='m'?'selected':''}>Male</option><option value="f" ${P.sex==='f'?'selected':''}>Female</option></select></label>
    <label class="lab">Age<input id="sAge" type="number" inputmode="numeric" value="${P.age}"></label>
    <label class="lab">Height (cm)<input id="sCm" type="number" inputmode="numeric" value="${P.cm}"></label>
    <label class="lab">Weight (kg)<input id="sKg" type="number" inputmode="decimal" value="${P.kg}"></label>
    <label class="lab">Goal weight (kg)<input id="sGoalKg" type="number" inputmode="decimal" value="${P.goalKg??''}" placeholder="Optional"></label></div>
    <span class="lab">Goal</span>${seg('goal',P.goal,GOALOPTS)}
    <span class="lab">Food</span>${seg('diet',P.diet,DIETOPTS,'c3')}</div>`;
  h+=`<div class="sgroup"><span class="cap">Daily targets</span>${targetRows()}<div class="swrow"><span>+0.5 L water on training days</span><button class="sw ${P.gymWater?'on':''}" data-sw="gymWater" aria-label="Extra water on training days"></button></div><button class="btn ghost" id="sAuto" style="height:36px;padding:0">Use suggested targets</button></div>`;
  h+=`<div class="sgroup"><span class="cap">Training</span><span class="lab">Training days</span>${dayChips(P.days,'data-sday')}
    <div class="form2"><label class="lab">Usual gym time<input id="sGymT" type="time" value="${P.gymT}"></label><label class="lab">Rest timer<select id="sRest">${[60,90,120,150,180,240].map(s=>`<option value="${s}" ${restLen()===s?'selected':''}>${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</option>`).join('')}</select></label></div>
    <div class="btns"><button class="btn" id="sPlan">Edit workout plan</button></div></div>`;
  h+=`<div class="sgroup"><span class="cap">Data source</span>${seg('src',P.src,SRCOPTS,'')}${srcHelp()}</div>`;
  h+=`<div class="sgroup"><span class="cap">Reminders</span>${reminderHTML()}</div>`;
  h+=`<div class="sgroup"><span class="cap">App</span>
    <div class="btns"><button class="btn" id="sShare">${icon('i-share',18)} Share Ember</button><button class="btn" id="sInstall">How to install</button></div>
    <div class="btns"><button class="btn" id="sExport">Back up my data</button><label class="btn">Restore<input type="file" id="sImport" accept=".json,application/json" hidden></label></div>
    <button class="btn ghost" id="sErase" style="height:36px;padding:0;color:var(--lo)">Erase everything on this phone</button>
    <div class="note">${icon('i-lock',13)} Your data stays on this phone. Ember has no accounts and sends nothing to a server. Back up before you change phones or clear your browser. Version ${VER}. A training guide, not medical advice.</div></div>`;
  $('setBody').innerHTML=h;
}
function targetRows(){
  const row=(id,t,s,val,auto,u)=>`<div class="tgt"><div class="k"><b>${t}</b><span>${s}</span></div><input id="${id}" type="number" inputmode="decimal" value="${val}" placeholder="${auto}">${u?`<div class="u">${u}</div>`:''}</div>`;
  return row('tKcal','Calories','kcal a day',P.kcal??'',kcalAuto(),P.kcal?'your own':'suggested '+kcalAuto())+
    row('tProt','Protein','grams a day',P.prot??'',protAuto(),P.prot?'your own':'suggested '+protAuto())+
    row('tWater','Water','litres a day',P.water?P.water/1000:'',(waterAuto()/1000).toFixed(1),P.water?'your own':'suggested '+(waterAuto()/1000).toFixed(1))+
    row('tSleep','Sleep','hours a night',P.sleepH,8,'');
}
const setBody=$('setBody');
setBody.addEventListener('click',e=>{
  const o=e.target.closest('[data-set]');if(o){P[o.dataset.set]=o.dataset.val;saveP();buzz(8);renderSettings();render();return}
  const d=e.target.closest('[data-sday]');if(d){const v=+d.dataset.sday;P.days=P.days.includes(v)?P.days.filter(x=>x!==v):[...P.days,v].sort();saveP();buzz(6);renderSettings();render();return}
  const sw=e.target.closest('[data-sw]');if(sw){const k=sw.dataset.sw;if(k==='weigh')P.rem.weigh=!P.rem.weigh;else if(k==='gymR')P.rem.gym=!P.rem.gym;else P[k]=!P[k];saveP();buzz(6);renderSettings();render();return}
  const id=e.target.closest('button,label')?.id;
  if(id==='sAuto'){P.kcal=P.prot=P.water=null;saveP();renderSettings();render();toast('Using suggested targets');return}
  if(id==='sPlan'){openPlanEditor();return}
  if(id==='sShortcut'){openShortcutGuide();return}
  if(id==='sLink'){copyText(syncLinkExample(),'Example link copied');return}
  if(id==='sShare'){shareApp();return}
  if(id==='sInstall'){showInstallHelp();return}
  if(id==='sExport'){exportData();return}
  if(id==='sErase'){eraseAll();return}
  if(id==='calIcs'){downloadIcs();return}
  if(id==='calAddW'){P.rem.water=[...(P.rem.water||[]),'12:00'].sort();saveP();renderSettings();return}
  const wx=e.target.closest('[data-wdel]');if(wx){P.rem.water.splice(+wx.dataset.wdel,1);saveP();renderSettings();return}
});
setBody.addEventListener('change',e=>{
  const t=e.target,v=t.value;
  const map={sName:()=>P.name=v.trim().slice(0,30),sSex:()=>P.sex=v,sAge:()=>P.age=clamp(num(v,P.age),12,100),sCm:()=>P.cm=clamp(num(v,P.cm),120,230),
    sKg:()=>P.kg=clamp(num(v,P.kg),30,300),sGoalKg:()=>P.goalKg=v===''?null:clamp(num(v,P.kg),30,300),sGymT:()=>P.gymT=v||'18:00',sRest:()=>P.rest=+v,
    tKcal:()=>P.kcal=v===''?null:clamp(Math.round(num(v)),800,6000),tProt:()=>P.prot=v===''?null:clamp(Math.round(num(v)),20,400),
    tWater:()=>P.water=v===''?null:clamp(Math.round(num(v)*1000),500,8000),tSleep:()=>P.sleepH=clamp(num(v,8),4,12),
    rCheck:()=>P.rem.check=v,rBed:()=>P.rem.bed=v};
  if(t.dataset.wt!=null){P.rem.water[+t.dataset.wt]=v;P.rem.water.sort();saveP();renderSettings();return}
  if(t.id==='sImport'){importData(t.files[0]);t.value='';return}
  if(!map[t.id])return;map[t.id]();saveP();
  if(/^(t|sAge|sCm|sKg|sSex)/.test(t.id))renderSettings();
  render();
});

// ---------- reminders (calendar, works with the app closed) ----------
function reminderHTML(){
  const R=P.rem,wl=(R.water||[]);
  return `<p class="tp" style="margin-top:0">A web app can't ring by itself when it's closed, so Ember puts your reminders in your phone's calendar. They then alert you like any calendar event.</p>
  <div class="swrow"><span>Morning check-in</span><input type="time" id="rCheck" value="${R.check}"></div>
  <div class="swrow"><span>Gym reminder at ${P.gymT} on training days</span><button class="sw ${R.gym?'on':''}" data-sw="gymR" aria-label="Gym reminder"></button></div>
  ${wl.map((t,i)=>`<div class="swrow"><span>Water</span><span style="display:flex;gap:6px;align-items:center"><input type="time" data-wt="${i}" value="${t}"><button class="x ib" data-wdel="${i}" style="width:34px;height:34px" aria-label="Remove">${icon('i-x')}</button></span></div>`).join('')}
  <button class="addl" id="calAddW">+ Add a water reminder</button>
  <div class="swrow"><span>Wind down for bed</span><input type="time" id="rBed" value="${R.bed}"></div>
  <div class="swrow"><span>Weekly weigh-in, Sunday</span><button class="sw ${R.weigh?'on':''}" data-sw="weigh" aria-label="Weekly weigh-in"></button></div>
  <div class="btns"><button class="btn pri" id="calIcs">${icon('i-bell',18)} Add reminders to my calendar</button></div>
  <div class="note">${IOS?'On iPhone, tap Add All when the calendar opens.':'Opens in Samsung Calendar, Outlook and most calendar apps. Google Calendar on Android can\'t open the file, so use the links below.'} Changed a time? Delete the old Ember events and add them again.</div>
  ${IOS?'':`<details class="more"><summary>Using Google Calendar</summary>${gcalLinks()}</details>`}`;
}
function remEvents(){
  const R=P.rem,ev=[],BY=['SU','MO','TU','WE','TH','FR','SA'];
  ev.push({t:R.check,s:'Ember: morning check-in',d:'Five quick taps to see how ready you are today.'});
  if(R.gym&&P.days.length)ev.push({t:P.gymT,s:'Ember: training today',d:'Open Ember to see today\'s workout.',by:P.days.map(d=>BY[d])});
  (R.water||[]).forEach(t=>ev.push({t,s:'Ember: drink water',d:`Have a glass. Today's target: ${fmtL(waterBase())}.`}));
  if(R.bed)ev.push({t:R.bed,s:'Ember: wind down for bed',d:`Screens off soon. Your goal is ${P.sleepH} h of sleep.`});
  if(R.weigh)ev.push({t:'08:00',s:'Ember: weekly weigh-in',d:'Before breakfast, then log it in Ember.',by:['SU']});
  return ev;
}
function startStamp(t){const [h,m]=t.split(':').map(Number);return iso(new Date()).replace(/-/g,'')+'T'+String(h).padStart(2,'0')+String(m).padStart(2,'0')+'00'}
function icsText(){
  const now=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),url=location.origin+location.pathname;
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ember//Reminders//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Ember'];
  remEvents().forEach((e,i)=>{L.push('BEGIN:VEVENT',`UID:ember-${i}-${now}@ember`,`DTSTAMP:${now}`,`DTSTART:${startStamp(e.t)}`,'DURATION:PT5M',e.by?`RRULE:FREQ=WEEKLY;BYDAY=${e.by.join(',')}`:'RRULE:FREQ=DAILY',`SUMMARY:${e.s}`,`DESCRIPTION:${e.d.replace(/[,;]/g,m=>'\\'+m)}`,`URL:${url}`,'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${e.s}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT')});
  L.push('END:VCALENDAR');return L.join('\r\n')+'\r\n';
}
function downloadIcs(){
  const ics=icsText();
  if(IOS){location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='ember-reminders.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  toast('Calendar file saved. Open it to add the reminders.');
}
function gcalLinks(){
  const BY=['SU','MO','TU','WE','TH','FR','SA'];
  return remEvents().map(e=>{const s=startStamp(e.t),[hh,mm]=e.t.split(':').map(Number),end=new Date();end.setHours(hh,mm+5,0,0);const en=iso(end).replace(/-/g,'')+'T'+String(end.getHours()).padStart(2,'0')+String(end.getMinutes()).padStart(2,'0')+'00';
    const q=new URLSearchParams({action:'TEMPLATE',text:e.s,details:e.d,dates:`${s}/${en}`,recur:e.by?`RRULE:FREQ=WEEKLY;BYDAY=${e.by.join(',')}`:'RRULE:FREQ=DAILY'});
    return `<div class="calrow"><span>${esc(e.s.replace('Ember: ',''))} · ${e.t}</span><a href="https://calendar.google.com/calendar/render?${q}" target="_blank" rel="noopener">Add</a></div>`}).join('');
}

// ---------- data source ----------
const SRCOPTS=[['none','No band or watch','Readiness from a 15-second morning check-in'],['apple','Apple Health (iPhone)','Apple Watch, or any band app that syncs to Apple Health'],['band','Another band or watch app','Type sleep, resting heart rate and HRV from your app']];
function srcHelp(){
  if(P.src==='apple')return `<p class="tp">A free Apple Shortcut copies last night's sleep, resting heart rate and HRV from Apple Health. Then tap <b>Paste from Apple Health</b> on the Today tab. Many band apps can write to Apple Health too: look for Apple Health or Health in your band app's settings.</p><div class="btns"><button class="btn pri" id="sShortcut">Set up the shortcut</button></div>`;
  if(P.src==='band')return `<p class="tp">Each morning, open your band's app and type its numbers into the check-in: hours slept, resting heart rate and HRV if it shows one. Readiness uses whatever you add, and compares heart readings with your own normal after 5 days.</p><p class="tp">Android doesn't let web apps read Health Connect directly. An automation app that can open a link can send numbers in for you:</p><div class="btns"><button class="btn" id="sLink">Copy an example sync link</button></div>`;
  return `<p class="tp">Got a band or watch later? Pick it here and Ember will use its sleep and heart numbers too.</p>`;
}
const appUrl=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const syncLinkExample=()=>`${appUrl()}?sleep=7.5&rhr=58&hrv=45&steps=8000`;
async function copyText(t,msg){try{await navigator.clipboard.writeText(t);toast(msg)}catch(e){prompt('Copy this',t)}}
const SC_TEXT='ember sleep=[Statistics] rhr=[Resting HR] hrv=[HRV] steps=[Steps]';
function openShortcutGuide(){
  const st=(n,t)=>`<div class="hrow" style="justify-content:flex-start;gap:12px"><span class="n" style="color:var(--acc);font-weight:700;font-size:17px;width:18px">${n}</span><span style="text-align:left;font-family:B;font-weight:400;font-size:14px;line-height:1.45">${t}</span></div>`;
  let h=head('Apple Health shortcut','Build it once in the Shortcuts app, about 5 minutes.');
  h+=`<div class="sgroup"><span class="cap">Build it</span>`+[
    'Open <b>Shortcuts</b>, tap <b>+</b> and name it <b>Ember sync</b>.',
    'Add <b>Find Health Samples</b>. Set Type to <b>Sleep Analysis</b> (may show as Sleep). Add filters: Start Date <b>is in the last 1 day</b>, Value <b>is not In Bed</b>, Value <b>is not Awake</b>.',
    'Add <b>Get Details of Health Samples</b> and pick <b>Duration</b>. Then add <b>Calculate Statistics</b> and pick <b>Sum</b>.',
    'Add <b>Find Health Samples</b>: Type <b>Resting Heart Rate</b>, Sort by <b>End Date</b>, Order <b>Latest First</b>, Limit <b>1</b>. Rename its result to <b>Resting HR</b>.',
    'Do the same for <b>Heart Rate Variability</b> and rename it <b>HRV</b>. Skip this if you have no watch that measures it.',
    'Optional: add <b>Find Health Samples</b> for <b>Steps</b> in the last 1 day, then <b>Calculate Statistics</b> Sum, renamed <b>Steps</b>.',
    `Add <b>Text</b> and type the line below. Swap each [name] for the matching result from the bar above the keyboard.`,
    'Add <b>Copy to Clipboard</b>, then <b>Show Notification</b> with "Open Ember and tap Paste".'].map((t,i)=>st(i+1,t)).join('')+
    `<div class="card" style="background:var(--s2);margin-top:10px;font-family:monospace;font-size:13px;word-break:break-all">${esc(SC_TEXT)}</div><div class="btns"><button class="btn" id="scCopy">Copy this line</button></div></div>`;
  h+=`<div class="sgroup"><span class="cap">Run it every morning</span>`+[
    'In Shortcuts, open <b>Automation</b> and tap <b>+</b>.',
    'Pick <b>Time of Day</b>, choose your wake-up time and <b>Daily</b>, then <b>Run Immediately</b>.',
    'Choose <b>Ember sync</b>. Each morning you get the notification; open Ember and tap <b>Paste from Apple Health</b>.'].map((t,i)=>st(i+1,t)).join('')+`</div>`;
  h+=`<div class="sgroup"><span class="cap">Good to know</span><p class="tp">The first time, iPhone asks to let the shortcut read Health data and asks Ember to allow paste: tap Allow. Ember works out whether sleep came in hours, minutes or seconds. A missing number is fine; the score uses what it gets, and you can still answer the four check-in questions for a fuller score.</p></div>`;
  $('sheetBody').innerHTML=h;$('sheetBody').onclick=e=>{if(e.target.closest('#scCopy'))copyText(SC_TEXT,'Line copied')};openSheet('sheet');
}

// ---------- data ----------
const KEYS=['prof','plan','check','sets','log','water','food','wt','pick','myfoods'];
function exportData(){
  const o={app:'ember',v:1,at:new Date().toISOString()};KEYS.forEach(k=>o[k]=store.get(k));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=`ember-backup-${todayKey()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  toast('Backup saved to your downloads');
}
async function importData(f){
  if(!f)return;try{const o=JSON.parse(await f.text());if(o.app!=='ember')throw 0;
    if(!confirm('Replace everything in Ember with this backup?'))return;
    KEYS.forEach(k=>{if(o[k]!=null)store.set(k,o[k])});location.reload()}catch(e){toast('That file is not an Ember backup')}
}
async function eraseAll(){
  if(!confirm('Erase all your Ember data on this phone? This cannot be undone.'))return;
  KEYS.concat(['closed','dis_install']).forEach(k=>localStorage.removeItem('em_'+k));await pclear();location.reload();
}
async function shareApp(){
  const url=appUrl(),text='Ember: a free gym and recovery tracker. Works on iPhone and Android, no sign-up, your data stays on your phone.';
  try{if(navigator.share){await navigator.share({title:'Ember',text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);toast('Link copied')}catch(e){prompt('Copy this link',url)}
}

// ---------- install ----------
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;renderInstall()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;store.set('dis_install',todayKey());renderInstall()});
function renderInstall(){
  const el=$('installBanner');if(STANDALONE||store.get('dis_install')){el.innerHTML='';return}
  if(IOS)el.innerHTML=`<div class="banner"><div style="flex:1"><b>Add Ember to your Home Screen</b>In Safari, tap ${icon('i-share',14)} Share, then Add to Home Screen.</div><button class="x" id="insX" aria-label="Dismiss">${icon('i-x')}</button></div>`;
  else if(deferredInstall)el.innerHTML=`<div class="banner"><div style="flex:1"><b>Install Ember</b>It opens like an app and works offline.</div><button class="btn pri" id="insGo">Install</button><button class="x" id="insX" aria-label="Dismiss">${icon('i-x')}</button></div>`;
  else el.innerHTML=`<div class="banner"><div style="flex:1"><b>Install Ember</b>In Chrome, tap ⋮ then Add to Home screen.</div><button class="x" id="insX" aria-label="Dismiss">${icon('i-x')}</button></div>`;
}
$('installBanner').onclick=async e=>{
  if(e.target.closest('#insX')){store.set('dis_install',todayKey());renderInstall();return}
  if(e.target.closest('#insGo')&&deferredInstall){deferredInstall.prompt();const r=await deferredInstall.userChoice;deferredInstall=null;if(r.outcome==='accepted')store.set('dis_install',todayKey());renderInstall()}
};
function showInstallHelp(){
  $('sheetBody').innerHTML=head('Install Ember')+`<div class="sgroup"><span class="cap">iPhone</span><p class="tp">Open the link in Safari, tap ${icon('i-share',14)} Share, then Add to Home Screen. Open Ember from the new icon.</p></div><div class="sgroup"><span class="cap">Android</span><p class="tp">Open the link in Chrome, tap ⋮ then Install app (or Add to Home screen).</p></div><div class="sgroup"><span class="cap">Good to know</span><p class="tp">Your data lives in this browser on this phone. If you use Ember from the Home Screen icon, keep using that icon, since the Safari tab keeps a separate copy.</p></div>`;
  $('sheetBody').onclick=null;openSheet('sheet');
}

// ---------- toast ----------
let toastTm=null;
function toast(t,undo){$('toastT').textContent=t;const u=$('toastU');u.classList.toggle('hide',!undo);u.onclick=()=>{undo&&undo();$('toast').classList.remove('on')};$('toast').classList.toggle('up',$('tpill').classList.contains('on'));$('toast').classList.add('on');clearTimeout(toastTm);toastTm=setTimeout(()=>$('toast').classList.remove('on'),undo?4000:2200)}

// ---------- first-run setup ----------
let st=0;const SN=5;const draft={tmpl:'full'};
function showSetup(){$('setup').classList.add('on');renderSetup()}
function renderSetup(){
  $('sbar').innerHTML=st?Array.from({length:SN},(_,i)=>`<i class="${i<st?'on':''}"></i>`).join(''):'';
  const nav=(next='Continue',dis=false)=>`<div class="snav">${st?'<button class="btn ghost" data-back>Back</button>':''}<button class="btn pri" data-next ${dis?'disabled style="opacity:.45"':''}>${next}</button></div>`;
  let h='';
  if(st===0)h=`<div class="stp on"><div class="logo"><img src="icons/icon-192.png" alt=""><b>Ember</b></div><h2>Train smarter,<br>recover better</h2><p class="sub">A gym and recovery tracker that fits your plan and your body. Setup takes about a minute.</p>
    <div class="feat"><div><i>${icon('i-today')}</i><span><b>Daily readiness.</b> A 15-second check-in tells you when to push and when to rest.</span></div><div><i>${icon('i-train')}</i><span><b>Your workout plan.</b> Log sets and get told when to add weight.</span></div><div><i>${icon('i-drop')}</i><span><b>Water and protein.</b> Targets worked out for you, or set your own.</span></div><div><i>${icon('i-lock')}</i><span><b>Private.</b> No sign-up. Your data stays on your phone.</span></div></div><div class="grow"></div>${nav('Get started')}</div>`;
  else if(st===1)h=`<div class="stp on"><h2>About you</h2><p class="sub">Used to work out your calories, protein and water.</p>
    <label class="lab">Your first name<input id="uName" value="${esc(P.name)}" placeholder="Optional" autocomplete="given-name"></label>
    <span class="lab">Body (for the formulas)</span>${seg('sex',P.sex,[['m','Male',''],['f','Female','']])}
    <div class="form2"><label class="lab">Age<input id="uAge" type="number" inputmode="numeric" value="${P.setup?P.age:''}" placeholder="25"></label><label class="lab">Height (cm)<input id="uCm" type="number" inputmode="numeric" value="${P.setup?P.cm:''}" placeholder="170"></label><label class="lab">Weight (kg)<input id="uKg" type="number" inputmode="decimal" value="${P.setup?P.kg:''}" placeholder="70"></label><label class="lab">Goal weight (kg)<input id="uGoalKg" type="number" inputmode="decimal" value="${P.goalKg??''}" placeholder="Optional"></label></div>
    <div class="msg" id="uMsg"></div><div class="grow"></div>${nav()}</div>`;
  else if(st===2)h=`<div class="stp on"><h2>Your goal</h2><p class="sub">You can change any of this later in Settings.</p>${seg('goal',P.goal,GOALOPTS,'')}
    <span class="lab" style="margin-top:18px">What do you eat?</span>${seg('diet',P.diet,DIETOPTS,'c3')}<div class="grow"></div>${nav()}</div>`;
  else if(st===3)h=`<div class="stp on"><h2>How you train</h2><p class="sub">Pick a starting plan. Every exercise can be renamed, added or removed.</p>
    <div class="seg">${Object.entries(TEMPLATES).map(([k,t])=>`<button class="opt ${draft.tmpl===k?'on':''}" data-tmplp="${k}"><b>${t.t}</b><span>${t.d}</span></button>`).join('')}</div>
    <span class="lab" style="margin-top:18px">Training days</span>${dayChips(P.days,'data-uday')}
    <label class="lab">Usual gym time<input id="uGymT" type="time" value="${P.gymT}"></label><div class="grow"></div>${nav()}</div>`;
  else if(st===4)h=`<div class="stp on"><h2>Daily targets</h2><p class="sub">Worked out from your details. Leave them, or type your own.</p><div class="card" style="padding-top:4px;padding-bottom:4px">${targetRows()}</div>
    <div class="note">Calories: Mifflin-St Jeor formula. Protein: ${goalOf().prot} g per kg. Water: EFSA guidance, plus 0.5 L on training days.</div><div class="grow"></div>${nav()}</div>`;
  else if(st===5)h=`<div class="stp on"><h2>You're set${P.name?', '+esc(P.name):''}</h2><p class="sub">Each morning, do the check-in on the Today tab. Your workout adjusts to how recovered you are.</p>
    <span class="lab">Do you wear a band or watch?</span>${seg('src',P.src,SRCOPTS,'')}${P.src==='apple'?'<p class="note">Set up the Apple Health shortcut any time in Settings, Data source.</p>':''}
    <div class="card"><span class="cap">Reminders</span>${reminderHTML()}</div>
    ${STANDALONE?'':`<div class="banner"><div><b>Install Ember</b>${IOS?`In Safari tap ${icon('i-share',14)} Share, then Add to Home Screen.`:'In Chrome tap ⋮, then Install app.'}</div></div>`}
    <div class="grow"></div>${nav('Start using Ember')}</div>`;
  $('steps').innerHTML=h;
}
function readStep(){
  if(st===1){const a=num($('uAge').value),c=num($('uCm').value),k=num($('uKg').value),g=$('uGoalKg').value;
    if(!a||a<12||a>100||!c||c<120||c>230||!k||k<30||k>300){$('uMsg').innerHTML='<span class="down">Add your age, height in cm and weight in kg.</span>';return false}
    P.name=$('uName').value.trim().slice(0,30);P.age=a;P.cm=c;P.kg=k;P.startKg=k;P.goalKg=g===''?null:clamp(num(g,k),30,300);wts[todayKey()]=k;store.set('wt',wts)}
  if(st===3){P.gymT=$('uGymT').value||'18:00';if(!P.days.length){toast('Pick at least one training day');return false}
    plan=JSON.parse(JSON.stringify(TEMPLATES[draft.tmpl]));delete plan.t;delete plan.d;savePlan()}
  if(st===4){const v=id=>$(id).value;P.kcal=v('tKcal')===''?null:clamp(Math.round(num(v('tKcal'))),800,6000);P.prot=v('tProt')===''?null:clamp(Math.round(num(v('tProt'))),20,400);P.water=v('tWater')===''?null:clamp(Math.round(num(v('tWater'))*1000),500,8000);P.sleepH=clamp(num(v('tSleep'),8),4,12)}
  saveP();return true;
}
$('steps').addEventListener('click',e=>{
  const o=e.target.closest('[data-set]');if(o){P[o.dataset.set]=o.dataset.val;buzz(6);saveP();keepInputs(()=>renderSetup());return}
  const t=e.target.closest('[data-tmplp]');if(t){draft.tmpl=t.dataset.tmplp;P.days=DEFAULT_DAYS[TEMPLATES[draft.tmpl].n]||[1,3,5];buzz(6);keepInputs(()=>renderSetup());return}
  const d=e.target.closest('[data-uday]');if(d){const v=+d.dataset.uday;P.days=P.days.includes(v)?P.days.filter(x=>x!==v):[...P.days,v].sort();buzz(6);keepInputs(()=>renderSetup());return}
  const sw=e.target.closest('[data-sw]');if(sw){const k=sw.dataset.sw;if(k==='weigh')P.rem.weigh=!P.rem.weigh;else if(k==='gymR')P.rem.gym=!P.rem.gym;else P[k]=!P[k];saveP();renderSetup();return}
  if(e.target.closest('#calIcs')){downloadIcs();return}
  if(e.target.closest('#calAddW')){P.rem.water=[...(P.rem.water||[]),'12:00'].sort();saveP();renderSetup();return}
  const wx=e.target.closest('[data-wdel]');if(wx){P.rem.water.splice(+wx.dataset.wdel,1);saveP();renderSetup();return}
  if(e.target.closest('[data-back]')){st=Math.max(0,st-1);renderSetup();window.scrollTo(0,0);$('setup').scrollTop=0;return}
  if(e.target.closest('[data-next]')){if(!readStep())return;buzz(8);
    if(st===SN){P.setup=true;saveP();$('setup').classList.remove('on');render();if('Notification' in window&&Notification.permission==='default'&&STANDALONE)try{Notification.requestPermission()}catch(_){};toast('Welcome to Ember');return}
    st++;renderSetup();$('setup').scrollTop=0}
});
$('steps').addEventListener('change',e=>{const t=e.target;if(t.dataset.wt!=null){P.rem.water[+t.dataset.wt]=t.value;P.rem.water.sort();saveP()}else if(t.id==='rCheck'){P.rem.check=t.value;saveP()}else if(t.id==='rBed'){P.rem.bed=t.value;saveP()}else if(t.id==='uGymT'){P.gymT=t.value||'18:00';saveP()}});
function keepInputs(fn){const vals={};$('steps').querySelectorAll('input[id]').forEach(i=>vals[i.id]=i.value);fn();Object.entries(vals).forEach(([k,v])=>{const i=$(k);if(i)i.value=v})}

// ---------- render all ----------
const safe=(name,f)=>{try{f()}catch(e){console.error('Ember '+name,e)}};
function render(){safe('today',renderToday);safe('train',renderTrain);safe('food',renderFood);safe('water',renderWater);if(tab==='prog')safe('prog',renderProgress)}
let lastDay=todayKey();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&todayKey()!==lastDay){lastDay=todayKey();trainAnyway=false;openEx=null;render()}});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
render();
if(!P.setup)showSetup();
