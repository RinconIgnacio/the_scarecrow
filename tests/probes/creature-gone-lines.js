// "Se alejó" (it moved away), the next goal's "Ahora" line and "Salir · A salvo" are true. Every non-siege survive goal is
// played at its suggested spot (as stealth-hide-spots: crouched, camera lowered, the creature live), 10 seeds each:
// - while hidden, "A salvo" shows only with the creature at least GONE_FAR (24) m away and not closing (the gap shrank
//   under 1.5 m over the last second, which allows for one that just turned away: walking at you it closes 2.3 m/s);
// - when the goal ends with "Se alejó", the creature is gone from the world or at least 24 m away and not closing;
// - after it, a player who walks (no sprint) to the next goal is not hunted within 10 s;
// - once the bar is full, the goal ends within FULL_MAX (10) s of the time the creature is no threat (not hunting, not
//   aware of you, not flying). Chapter 7's street is also played hidden in the locker at (-10.9,-13), 30 seeds (play test 4 waited
//   160 s there with the creature idle 25 m away);
// - while hidden, the prompt's "Está cerca" / "Sigue rondando" never flips back within 2 s of its last change (play
//   test 4 saw it flicker at 34-39 m).
// Run: tests/probe.sh creature-gone-lines
{
const __probeStart=performance.now();
// ---------- shared harness of the creature-* probes (same text in each probe, so every probe stands alone) ----------
// Frames are ticked by hand at 1/30 s with the GPU call stubbed, like tests/checks.js. Math.random is
// replaced by a seeded generator so every run prints the same numbers.
const lines=[];const log=t=>lines.push(t);
const A=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' '+val);
const n1=v=>v==null?'-':isFinite(v)?(+v).toFixed(1):String(v),n2=v=>v==null?'-':isFinite(v)?(+v).toFixed(2):String(v);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const DT=1/30,tick=(n=1)=>{while(n--)frame()};
const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
let rngState=1;const srand=s=>{rngState=s>>>0};
Math.random=()=>{rngState=(rngState+0x6D2B79F5)>>>0;let t=rngState;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
$('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:null};
const pt=p=>'('+n1(p.x)+','+n1(p.z)+')';
// ---- real interactions: stand next to an item (teleport, as tests/checks.js does), aim, press E through the keydown handler ----
function aimAt(o){const d=flat(P.pos,o.pos);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d)}
function standAtItem(o){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);aimAt(o);tick(2);if(focus===o)return true}
 return false}
function useItem(o){if(!standAtItem(o))return false;press('KeyE');for(let n=0;P.busy&&n<600;n++)tick();return true}
const goalItem=g=>g.kind==='exit'?inter.find(o=>o.kind==='exit'&&(!g.item||o.id===g.item)):g.kind==='collect'?null:inter.find(o=>o.id===(g.item||g.id));
const idItem=id=>inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);
// Finish one goal the way a player would have to (real E presses, real goal checks), with the creature held asleep.
function doGoal(g){
 if(g.kind==='reach'){const t=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];P.pos.set(t.x,0,t.z);tick(2)}
 else if(g.kind==='wait'||g.kind==='survive'){const c=g.hide&&!P.crouch;if(c)press('KeyC');for(let n=Math.ceil(g.seconds*30)+3;n--&&current()===g;){calm();tick()}if(c&&P.crouch)press('KeyC')}
 else if(g.kind==='collect'){for(const id of g.ids)if(!gotId(id)){const o=idItem(id);if(!o||!useItem(o))throw Error('setup: cannot take '+id);skipScenes();calm()}}
 else{const o=goalItem(g);if(!o||!useItem(o))throw Error('setup: cannot use '+g.id)}
}
// Start a chapter for real and play it up to (not including) goal `goalId`. The creature sleeps during this setup only.
function playTo(chapterId,goalId){
 startChapter(chapterIndex(chapterId));skipScenes();
 for(let step=0;step<80;step++){skipScenes();const g=current();if(!g||g.id===goalId)break;calm();doGoal(g);tick();skipScenes()}
 if(chap().id!==chapterId||current()?.id!==goalId)throw Error('setup: wanted '+chapterId+'/'+goalId+' but at '+chap().id+'/'+current()?.id);
 calm();
}
// ---- what the player could see of the creature right now, with the game's own blocked() test ----
function sight(){
 const dx=C.pos.x-P.pos.x,dz=C.pos.z-P.pos.z,d=Math.hypot(dx,dz);
 const off=d>1e-6?Math.acos(clamp((-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz)/d,-1,1))*180/Math.PI:0;
 const half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)*180/Math.PI;
 const los=C.y>4||!blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z);
 const fog=Math.exp(-Math.pow(scene.fog.density*Math.hypot(d,C.y),2));
 return {d,los,off,half,cone:off<=half,fog,shown:C.g.visible,y:C.y,inView:C.g.visible&&los&&off<=half}
}
const sightText=s=>'dist '+n1(s.d)+' m, line of sight '+(s.los?'CLEAR':'blocked')+', '+n1(s.off)+' deg off the view axis (half fov '+n1(s.half)+', '+(s.cone?'IN':'out of')+' the view cone), fog lets '+Math.round(s.fog*100)+'% through, height '+n1(s.y)+' m';
// ---- shortest walking distance on the game's own nav grid (8-connected Dijkstra, like tests/pacing.js) ----
const gridDist=new Float64Array(navCount);let gridGoal=-1;
const nb8=[1,-1,navSize,-navSize,navSize+1,navSize-1,-navSize+1,-navSize-1];
function flood(target){
 const s=walkableCell(target);if(s===gridGoal)return;gridGoal=s;gridDist.fill(Infinity);
 const hd=[],hn=[];const push=(d,n)=>{let i=hd.length;hd.push(d);hn.push(n);while(i){const p=(i-1)>>1;if(hd[p]<=d)break;hd[i]=hd[p];hn[i]=hn[p];i=p}hd[i]=d;hn[i]=n};
 gridDist[s]=0;push(0,s);
 while(hd.length){const d=hd[0],n=hn[0],ld=hd.pop(),ln=hn.pop();if(hd.length){let i=0;for(;;){let c=2*i+1;if(c>=hd.length)break;if(c+1<hd.length&&hd[c+1]<hd[c])c++;if(hd[c]>=ld)break;hd[i]=hd[c];hn[i]=hn[c];i=c}hd[i]=ld;hn[i]=ln}
  if(d>gridDist[n])continue;
  for(let k=0;k<8;k++){const m=n+nb8[k];if(m<0||m>=navCount||walls[m])continue;
   if(k>3&&(walls[n+(k<6?navSize:-navSize)]||walls[n+(k%2?-1:1)]))continue;
   const nd=d+(k>3?.7071:.5);if(nd<gridDist[m]){gridDist[m]=nd;push(nd,m)}}}
}
const forgetPaths=()=>{gridGoal=-1};
const pathLen=(a,b)=>{flood(b);return gridDist[walkableCell(a)]};
// ---- player bot: real key state through keydown/keyup, yaw set like a mouse would ----
function hold(code,on){if(!!keys[code]!==on)(on?press:release)(code)}
const stopKeys=()=>{hold('KeyW',false);hold('ShiftLeft',false)};
function waypoint(target){
 flood(target);let c=walkableCell(P.pos);if(!isFinite(gridDist[c]))return null;
 if(gridDist[c]<=.75)return target;
 let best=null;
 for(let i=0;i<14&&gridDist[c]>0;i++){
  let nx=c;for(let k=0;k<8;k++){const m=c+nb8[k];if(walls[m])continue;if(k>3&&(walls[c+(k<6?navSize:-navSize)]||walls[c+(k%2?-1:1)]))continue;if(gridDist[m]<gridDist[nx])nx=m}
  if(nx===c)break;c=nx;const p=cellPoint(c),dx=p.x-P.pos.x,dz=p.z-P.pos.z;let clear=true;
  for(let k=1;k<=24;k++)if(walls[cellIndex(P.pos.x+dx*k/24,P.pos.z+dz*k/24)]){clear=false;break}
  if(clear||!best)best=p;if(!clear)break}
 return best||target}
let botNote='';
function walkTo(p,sprint=true){const w=waypoint(p);if(!w){stopKeys();botNote='no path';return}if(focus?.kind==='door'&&!focus.open&&!focus.speed)press('KeyE');P.yaw=Math.atan2(P.pos.x-w.x,P.pos.z-w.z);P.pitch=0;hold('KeyW',true);hold('ShiftLeft',sprint)}
function useAt(o,spot){
 if(flat(P.pos,o.pos)<1.9&&!blocked(P.pos.x,P.pos.z,o.pos.x,o.pos.z)){stopKeys();aimAt(o);if(focus===o)press('KeyE');return}
 walkTo(spot||o.pos)}
let hideChoice=null,hideFor=null;
function goHide(){
 if(P.hidden){stopKeys();return}
 if(hideFor!==current()){hideFor=current();hideChoice=null;let best=Infinity;
  for(const w of wards){const d=pathLen(P.pos,w.front)+(w.used?1000:0);if(d<best){best=d;hideChoice=w}}}
 if(!hideChoice){stopKeys();return}
 useAt(hideChoice,hideChoice.front)}
// mode 'idle': do nothing. mode 'goals': sprint for the current goal; a survive goal means the nearest unused hiding place.
function bot(mode){
 if(mode==='idle'||P.dead||cut||!S.running){stopKeys();return}
 const g=current();if(!g){stopKeys();return}
 if(P.busy){stopKeys();aimAt(P.busy.o);return}
 if(g.kind==='survive')return goHide();
 if(P.hidden){press('KeyE');return}
 if(g.kind==='wait'){stopKeys();return}
 if(g.kind==='reach'){const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];return walkTo(p)}
 const o=g.kind==='collect'?g.ids.filter(id=>!gotId(id)&&!(id==='correa'&&!P.unlocked)).map(idItem).filter(Boolean).sort((a,b)=>flat(P.pos,a.pos)-flat(P.pos,b.pos))[0]:goalItem(g);
 if(!o){stopKeys();return}
 useAt(o)}
// Run until death, the time cap or `stop`; records the hunt start, the closest approach and where it ended.
function run(mode,cap,stop){
 let t=0,minGap=Infinity,huntAt=null,seenAt=null;const goals=[];let last=current();botNote='';hideFor=null;forgetPaths();
 while(t<cap&&!P.dead){if(stop&&stop(t))break;skipScenes();bot(mode);tick();t+=DT;
  if(C.g.visible&&C.state!=='wait'){const gap=flat(P.pos,C.pos);if(gap<minGap)minGap=gap;if(seenAt==null&&sees())seenAt=t}
  if(huntAt==null&&C.state==='hunt')huntAt=t;
  if(current()!==last){goals.push((last?.id||'?')+'@'+n1(t));last=current()}}
 stopKeys();return {dead:P.dead,t,minGap,huntAt,seenAt,goals,goal:current()?.id,chapter:chap().id,state:C.state,hidden:!!P.hidden,note:botNote}}
const runText=r=>(r.dead?'KILLED at '+n1(r.t)+' s':'alive after '+n1(r.t)+' s')+' (goal '+r.chapter+'/'+r.goal+', creature first sees the player at '+n1(r.seenAt)+' s, hunt from '+n1(r.huntAt)+' s, closest '+n1(r.minGap)+' m, creature '+r.state+(r.hidden?', player hidden':'')+(r.goals.length?', goals done '+r.goals.join(' '):'')+(r.note?', BOT '+r.note:'')+')';
try{
 const RUNS=10,FAR=24,AFTER=10,FULL_MAX=10;
 const corn=(x,z)=>inCorn({x,z});
 // The nearest point at least `deep` metres inside the corn (every point of a disc of that radius is corn).
 function cornSpot(from,deep=2.5){let best=null,bd=Infinity;
  for(let x=-104;x<=104;x+=.5)for(let z=-104;z<=104;z+=.5){const d=Math.hypot(x-from.x,z-from.z);if(d>=bd)continue;
   let ok=corn(x,z);for(let k=0;ok&&k<8;k++)ok=corn(x+Math.cos(k*.785)*deep,z+Math.sin(k*.785)*deep);if(ok){bd=d;best={x,z}}}
  return best}
 const nearestWard=p=>wards.filter(w=>!w.used).sort((a,b)=>flat(a.front,p)-flat(b.front,p))[0];
 function hideIn(w){for(const r of [0,.15,.3])for(let k=0;k<8;k++){P.pos.set(w.front.x+Math.sin(k*.785)*r,0,w.front.z+Math.cos(k*.785)*r);aimAt(w);tick(2);if(focus===w){press('KeyE');release('KeyE');tick();if(P.hidden===w)return true}}return false}
 // Chapter 5: walk (no sprint) from the blink2 point to Nico's flashlight until the find goal ends; that is his spot.
 function nicoSpot(){srand(1);playTo('wings','find');forgetPaths();const g=current();let n=0;
  while(current()===g&&n++<30*120){calm();walkTo({x:g.at[0],z:g.at[1]},false);tick()}stopKeys();
  if(current()===g)throw Error('setup: never reached Nico');return {x:P.pos.x,z:P.pos.z}}
 // Each case: chapter, survive goal, where to be and how (crouch there, or hide in a hiding place).
 const cases=[
  {ch:'drain',goal:'hide',where:'the nearest hiding place to the generator lamp',spot:()=>({ward:nearestWard(itemFor('lamp').pos)})},
  {ch:'harvest',goal:'lie',where:'"crouched in the corn": the corn nearest the chapel',spot:()=>cornSpot({x:-14,y:0,z:-66})},
  {ch:'wings',goal:'hide',where:'Nico\'s spot: where walking to his flashlight stops you',spot:nicoSpot},
  {ch:'station',goal:'dark',where:'the nearest hiding place to Reyes\' flashlight',spot:()=>({ward:nearestWard(itemFor('linterna').pos)})},
  {ch:'station',goal:'noise',where:'the nearest hiding place to the generator',spot:()=>({ward:nearestWard(Z.points.generator)})},
  {ch:'bell',goal:'street',where:'where the chase leaves you (the west point), with it hunting 12 m behind',chase:true,spot:()=>({x:Z.points.west.x,z:Z.points.west.z})},
  {ch:'bell',goal:'street',tag:'locker',runs:30,where:'the locker at (-10.9,-13)',spot:()=>({ward:[...wards].sort((a,b)=>flat(a.pos,{x:-10.9,z:-13})-flat(b.pos,{x:-10.9,z:-13}))[0]})}];
 const gaps=[];const gapAgo=()=>gaps.length>=30?gaps[gaps.length-30]:gaps[0];
 for(const cs of cases){
  let spot=null;const safeBad=[],endBad=[],huntBad=[],waits=[],flips=[];let ends=0,safeFrames=0;
  for(let seed=1;seed<=(cs.runs||RUNS);seed++){
   if(cs.ch==='wings'&&!spot)spot=cs.spot();
   srand(seed*7919);playTo(cs.ch,cs.goal);const g=current();
   if(!spot||spot.ward)spot=cs.spot();
   if(spot.ward){if(!hideIn(spot.ward))throw Error('setup: cannot hide at '+cs.where)}
   else{P.hidden=null;P.pos.set(spot.x,0,spot.z);if(!P.crouch)press('KeyC')}
   if(P.raised)press('KeyQ');tick();
   let cpos=null;for(let k=0;k<200&&!cpos;k++){const a=Math.random()*6.28,d=25+Math.random()*35,v=V3([clamp(P.pos.x+Math.cos(a)*d,-EDGE,EDGE),0,clamp(P.pos.z+Math.sin(a)*d,-EDGE,EDGE)]);if(reached[walkableCell(v)]&&walls[cellIndex(v.x,v.z)]===0&&!bAt(v))cpos=v}
   Object.assign(C,{state:'roam',y:0,fly:false,aware:0,lost:0,grace:0,hold:0,stuck:0,approach:null,check:null,sawHide:false,wait:0,flyT:60});C.g.visible=true;C.pos.copy(cpos||P.pos.clone().add(V3([40,0,0])));C.tgt=roamPick();
   if(cs.chase){P.yaw=Math.PI/2;Object.assign(C,{state:'hunt',aware:1});C.pos.set(P.pos.x+12,0,P.pos.z);collide(C.pos,.45);C.last.copy(P.pos)}
   goalT=0;onGoal(g);gaps.length=0;
   let t=0,calmFull=0,tagNow='',tagAt=-9;
   while(current()===g&&!P.dead&&t<g.seconds*4){if(goalT>=g.seconds&&C.state!=='hunt'&&!C.aware&&!C.fly)calmFull+=DT;tick();t+=DT;const gap=C.g.visible&&C.state!=='wait'?flat(C.pos,P.pos):Infinity;gaps.push(gap);
    {const p=$('prompt').textContent,tag=!P.hidden?'':p.includes(tr('Está cerca'))?'cerca':p.includes(tr('Sigue rondando'))?'rondando':'other';
     if(tag!==tagNow){if(tagNow&&tag&&tagNow!=='other'&&tag!=='other'&&t-tagAt<2-DT/2)flips.push('seed '+seed+' at '+n1(t)+' s ('+n1(gap)+' m) back to '+tag+' after '+n2(t-tagAt)+' s');tagNow=tag;tagAt=t}}
    if(P.hidden&&$('prompt').textContent.includes(tr('A salvo'))){safeFrames++;if(gap<FAR||gapAgo()-gap>1.5)safeBad.push('seed '+seed+' at '+n1(t)+' s: '+n1(gap)+' m, closing '+n2(gapAgo()-gap)+' m/s')}}
   waits.push({seed,w:calmFull,end:current()!==g});
   if(P.dead||current()===g){if(P.crouch)press('KeyC');if(!P.raised)press('KeyQ');continue}
   ends++;const gap=gaps[gaps.length-1],cl=gapAgo()-gap;
   if(gap<FAR||cl>1.5)endBad.push('seed '+seed+': '+n1(gap)+' m, closing '+n2(cl)+' m/s, '+C.state);
   // then walk to the next goal
   if(P.hidden){press('KeyE');release('KeyE');tick()}if(P.crouch)press('KeyC');
   forgetPaths();let u=0,hunted=false;
   while(u<AFTER&&!P.dead){const n=current();const sp=n?goalSpots(n)[0]:null;if(sp)walkTo(sp,false);else stopKeys();tick();u+=DT;if(C.state==='hunt'){hunted=true;break}}
   stopKeys();if(hunted||P.dead)huntBad.push('seed '+seed+' at '+n1(u)+' s'+(P.dead?' (killed)':''));
   if(!P.raised)press('KeyQ');
  }
  const tag='lines.'+cs.ch+'.'+cs.goal+(cs.tag?'-'+cs.tag:''),late=waits.filter(x=>x.w>FULL_MAX||!x.end&&!P.dead);
  A(!late.length,tag+'.ends-within-'+FULL_MAX+'-s-of-a-full-bar-with-no-threat','max '+n1(Math.max(0,...waits.map(x=>x.w)))+' s over '+waits.length+' runs'+(late.length?', late: '+late.slice(0,5).map(x=>'seed '+x.seed+' '+n1(x.w)+' s'+(x.end?'':' (never ended)')).join('; '):''));
  if(cases.indexOf(cs)>=0)A(safeBad.length===0,tag+'.a-salvo-only-when-far-and-not-closing',safeFrames+' frames shown'+(safeBad.length?', '+safeBad.length+' wrong: '+safeBad.slice(0,4).join('; '):''));
  A(!flips.length,tag+'.hiding-prompt-holds-2-s-between-changes',flips.length+' quick flips'+(flips.length?': '+flips.slice(0,4).join('; '):''));
  A(ends>0&&endBad.length===0,tag+'.se-alejo-only-when-far-and-not-closing',ends+' ends'+(endBad.length?', wrong: '+endBad.join('; '):''));
  A(huntBad.length===0,tag+'.not-hunted-within-'+AFTER+'-s-of-the-line',(ends-huntBad.length)+'/'+ends+' walked on unhunted'+(huntBad.length?': '+huntBad.join('; '):''));
 }
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
