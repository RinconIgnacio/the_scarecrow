// NEW-4 (found while testing #3): chapter 7 tells the player to run ("Huye por el pasillo lateral", "Cruza la calle",
// "Corre calle abajo", "Piérdelo en la calle") while the creature hunts on foot from the first frame. A player who
// does exactly that, sprinting from the first frame with no hesitation, reaches `west` tired with the creature about
// 15 m behind and is caught during `street` (survive 50 s). None of the six strategies tried here finishes the chapter.
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-NEW-4-bell-flight-unsurvivable
// The players are bots on real key input (W, Shift, C, E through the keydown handler). They are simple: a FAIL of
// `some_tried_strategy_finishes_the_chapter` says these six did not, not that no human can.
// SEEDS: random seeds per strategy.
(async()=>{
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
 const SEEDS=[1,2,3,4,5,6,7,8];
 const goalPoint=g=>g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];
 function play(name,step,cap){const out=[];
  for(const seed of SEEDS){srand(seed);startChapter(chapterIndex('bell'));skipScenes();hideFor=null;hideChoice=null;forgetPaths();let t=0;const st={},done=[];let last=current(),finished=false;
   while(t<cap&&!P.dead){if(cut||chap().id!=='bell'||!S.running||!current()){finished=true;break}step(t,st);tick();t+=DT;
    if(current()!==last){done.push('`'+(last?.id||'?')+'` at '+n1(t)+' s (creature '+n1(flat(C.pos,P.pos))+' m behind, stamina '+n2(P.stam)+')');last=current()}}
   stopKeys();if(P.crouch)press('KeyC');out.push({dead:P.dead,finished,t,goal:current()?.id,done,nDone:done.length,used:wards.reduce((n,w)=>n+(w.used||0),0)})}
  log('INFO '+name+': '+out.map(o=>(o.finished?'FINISHED at ':o.dead?'killed at ':'still alive at ')+n1(o.t)+' s'+(o.finished?'':' in `'+o.goal+'`')+' ('+o.nDone+' goals done, '+o.used+' hides used)').join(' | '));
  log('INFO    first run: '+(out[0].done.join(', ')||'no goal reached'));
  return out}
 // creature and player speeds, measured
 srand(1);startChapter(chapterIndex('bell'));skipScenes();{const c0=C.pos.clone();let d=0,prev=C.pos.clone();for(let i=0;i<45;i++){tick();d+=flat(C.pos,prev);prev.copy(C.pos)}
  log('INFO measured: the creature covers '+n1(d/1.5)+' m/s while hunting (first 1.5 s); the player sprints 6.4 m/s for 6 s, then walks 3.2 m/s until stamina is back above 0.3 (2.7 s)')}
 const all=[];
 // Keep each run synchronous, but let the runner poll between strategies.
 const yieldToBrowser=()=>new Promise(resolve=>setTimeout(resolve,0));
 const a=play('A sprint for every goal; in `street` run for the nearest unused hiding place',()=>bot('goals'),300);all.push(...a);
 await yieldToBrowser();
 const b=play('B sprint for every goal; in `street` keep running up and down the street',(t,st)=>{const g=current();if(g?.kind==='survive'){const tgt=(st.dir=st.dir||1)>0?{x:30,z:0}:{x:-30,z:0};if(flat(P.pos,tgt)<2)st.dir=-st.dir;walkTo(tgt,true)}else bot('goals')},300);all.push(...b);
 await yieldToBrowser();
 const c=play('C sprint for every goal; in `street` run laps through the passage, the alley and the station',(t,st)=>{const g=current();if(g?.kind==='survive'){const stops=[{x:14,z:-12},{x:10,z:-27.5},{x:-2.2,z:-16.5},{x:-4,z:-6}];st.k=st.k||0;if(flat(P.pos,stops[st.k%4])<1.3)st.k++;walkTo(stops[st.k%4],true)}else bot('goals')},300);all.push(...c);
 // F: in `street` always head for the walkable spot the player reaches soonest relative to the creature (re-picked twice a second)
 const fieldC=new Float64Array(navCount);
 function evade(t,st){
  if(!st.cands){st.cands=[];forgetPaths();flood(P.pos);for(let i=0;i<navCount;i++)if(isFinite(gridDist[i])&&i%navSize%6===0&&Math.floor(i/navSize)%6===0)st.cands.push(i)}
  if(st.target==null||t-st.at>.5||flat(P.pos,st.target)<1.5){
   forgetPaths();flood(C.pos);fieldC.set(gridDist);forgetPaths();flood(P.pos);let bv=-Infinity;st.target=null;
   for(const i of st.cands){const v=fieldC[i]-1.6*gridDist[i];if(isFinite(v)&&v>bv){bv=v;st.target=cellPoint(i)}}
   st.at=t;forgetPaths()}
  if(st.target)walkTo(st.target,true);else stopKeys()}
 await yieldToBrowser();
 const f=play('F sprint for every goal; in `street` keep away from it: always head for the spot it will take longest to reach',(t,st)=>{const g=current();if(g?.kind==='survive')evade(t,st);else bot('goals')},300);all.push(...f);
 const flight=[...a,...b,...c,...f],past=flight.filter(o=>o.finished||o.nDone>=4);
 // T2 unit D: bot A is the intended route; B, C, F (running in the open at a hunting creature) and D, E are intended deaths (rule 8), so INFO
 A(a.filter(o=>o.finished).length>=7,'bell.bot_A_sprinting_the_goals_and_hiding_in_street_finishes(>= 7/8)',a.filter(o=>o.finished).length+' of '+a.length+' finished; deaths at '+a.filter(o=>o.dead).map(o=>n1(o.t)+' s in `'+o.goal+'`').join(', '));
 log('INFO bots B, C, F: '+past.length+' of '+flight.length+' runs (with A) got past `street`; deaths at '+[...new Set(flight.filter(o=>o.dead).map(o=>n1(o.t)))].join(', ')+' s');
 function careful(sprintGoals){return (t,st)=>{
  const far=flat(C.pos,P.pos);
  if(P.hidden){stopKeys();st.h=(st.h||0)+DT;if(C.state!=='hunt'&&far>18&&st.h>6){press('KeyE');st.h=0}return}
  const g=current();if(!g){stopKeys();return}
  if(C.state==='hunt'||(C.state==='search'&&far<12)||!st.started){st.started=1;
   let best=null,bd=Infinity;for(const w of wards){if(w.used)continue;const d=pathLen(P.pos,w.front);if(d<bd){bd=d;best=w}}
   if(best){if(P.crouch)press('KeyC');useAt(best,best.front);return}}
  if(g.kind==='survive'){stopKeys();if(!P.crouch)press('KeyC');return}
  if(P.crouch)press('KeyC');
  walkTo(goalPoint(g),sprintGoals)}}
 await yieldToBrowser();
 all.push(...play('D hide first, leave when it is 18 m away and not hunting, sprint between goals, hide again when hunted, crouch still in `street`',careful(true),600));
 await yieldToBrowser();
 all.push(...play('E the same, walking between goals',careful(false),600));
 const fin=all.filter(o=>o.finished);
 A(fin.length>0,'bell.some_tried_strategy_finishes_the_chapter',fin.length+' of '+all.length+' runs finished; furthest goal reached: '+Math.max(...all.map(o=>o.nDone))+' of 6 done; longest survival '+n1(Math.max(...all.map(o=>o.t)))+' s');
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
})();
