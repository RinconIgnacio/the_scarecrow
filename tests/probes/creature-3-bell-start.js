// Finding #3 of code-audit.md: Chapter 7 ("La campana") begins, and every Retry begins, with the creature already
// hunting from the fixed zone spawn beside the generator shed, while the player faces away from the way out.
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-3-bell-start
// Three real ways into the chapter are measured: finishing chapter 6's last goal (E on the generator), the Retry
// button after a death, and the chapter menu's startChapter().
// Thresholds, change them here if the design settles on other numbers:
//   GRACE      seconds the creature must wait before it may hunt
//   FACE_MAX   the first leg of the route to the first goal may be at most this many degrees off the spawn's view axis
//   OPEN_HOLD  the roar hold (game.js); hold + its walk to the player at hunt speed 5.1 m/s must be at least CALM
//   CALM       no hunt in the first seconds of a start
//   IDLE_GRACE a player who does nothing must not be killable sooner than this
//   REACTION   a player who starts sprinting this late must still reach the first goal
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
 const GRACE=2,FACE_MAX=60,IDLE_GRACE=8,REACTION=2,OPEN_HOLD=3,HUNT_SPEED=5.1,CALM=5;
 function facts(){
  const s=sight(),g=current(),p=Z.points[g.point];
  flood(p);let c=walkableCell(P.pos);for(let i=0;i<6;i++){let nx=c;for(let k=0;k<8;k++){const m=c+nb8[k];if(!walls[m]&&gridDist[m]<gridDist[nx])nx=m}c=nx}
  const leg=cellPoint(c),dx=leg.x-P.pos.x,dz=leg.z-P.pos.z;
  const turn=Math.acos(clamp((-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz)/Math.hypot(dx,dz),-1,1))*180/Math.PI;
  return {s,state:C.state,t:S.t,turn,path:pathLen(C.pos,P.pos),toGoal:pathLen(P.pos,p),goal:g.id}
 }
 const show=(name,f)=>log('INFO '+name+': at '+n2(f.t)+' s the creature is in state '+f.state+' at '+pt(C.pos)+', player at '+pt(P.pos)+' yaw '+n2(P.yaw)+'; '+sightText(f.s)+'; creature walks '+n1(f.path)+' m to the player; player walks '+n1(f.toGoal)+' m to goal `'+f.goal+'`; that route starts '+n1(f.turn)+' deg from where the player faces');
 // 1. the real hand-over from chapter 6
 srand(1);playTo('station','generator');if(!useItem(idItem('generator')))throw Error('setup: generator');skipScenes();
 if(chap().id!=='bell')throw Error('setup: chapter 7 did not start');
 const first=facts();show('first start (after chapter 6)',first);
 A(first.state!=='hunt','bell.first_start.creature_waits_'+GRACE+'s_before_hunting','state '+first.state+' at '+n2(first.t)+' s');
 A(first.turn<=FACE_MAX,'bell.spawn_faces_the_way_out','route to `'+first.goal+'` starts '+n1(first.turn)+' deg off the view axis (limit '+FACE_MAX+')');
 A(OPEN_HOLD+first.path/HUNT_SPEED>=CALM,'bell.the_roar_hold_plus_its_walk_is_at_least_'+CALM+'s',OPEN_HOLD+' s hold + '+n1(first.path)+' m / '+HUNT_SPEED+' m/s = '+n1(OPEN_HOLD+first.path/HUNT_SPEED)+' s ('+n1(first.s.d)+' m in a straight line)');
 A(!first.s.inView,'bell.creature_not_in_view_at_the_start',first.s.los?'clear line':'line blocked by the shed wall, '+n1(first.s.off)+' deg off the view axis');
 const calm=run('idle',CALM,()=>C.state==='hunt');A(calm.t>=CALM-.05,'bell.first_start.no_hunt_in_the_first_'+CALM+'s',calm.t>=CALM-.05?'state '+C.state+' at '+n1(calm.t)+' s':'hunt at '+n1(calm.t)+' s');
 const idle=run('idle',30-calm.t);idle.t+=calm.t;log('INFO idle player: '+runText(idle));
 A(!idle.dead||idle.t>=IDLE_GRACE,'bell.idle_player_not_killed_before_'+IDLE_GRACE+'s',idle.dead?'killed at '+n1(idle.t)+' s (first seen at '+n1(idle.seenAt)+' s)':'alive');
 // 2. Retry after that death: let the death play out, press the real button
 if(!P.dead)die();   // Retry needs a death; since T2 unit B an idle player may outlive the 30 s run
 tick(220);if($('over').classList.contains('hide'))throw Error('setup: game-over screen did not come up');
 $('retry').onclick();
 const again=facts();show('Retry',again);
 A(again.state!=='hunt','bell.retry.creature_waits_'+GRACE+'s_before_hunting','state '+again.state+' at '+n2(again.t)+' s');
 const idle2=run('idle',30);
 A(!idle2.dead||idle2.t>=IDLE_GRACE,'bell.retry.idle_player_not_killed_before_'+IDLE_GRACE+'s',idle2.dead?'killed at '+n1(idle2.t)+' s':'alive');
 // 3. chapter menu
 srand(1);startChapter(chapterIndex('bell'));skipScenes();const menu=facts();show('chapter menu',menu);
 A(menu.state!=='hunt','bell.chapter_menu.creature_waits_'+GRACE+'s_before_hunting','state '+menu.state+' at '+n2(menu.t)+' s');
 // 4. how late may the player start sprinting for the first goal?
 const reach={};
 for(const delay of [0,.5,1,1.5,2,2.5,3]){srand(1);startChapter(chapterIndex('bell'));skipScenes();
  let r=run('idle',delay);if(!r.dead){const r2=run('goals',60,()=>current()?.id!=='flee');r={...r2,t:r2.t+delay}}
  reach[delay]=r;log('INFO stand '+delay+' s, then sprint for `flee`: '+(r.dead?'KILLED at '+n1(r.t)+' s at '+pt(P.pos):'reached the passage at '+n1(r.t)+' s, creature '+n1(flat(P.pos,C.pos))+' m behind, stamina '+n2(P.stam)))}
 A(!reach[0].dead,'bell.sprinting_at_once_reaches_the_first_goal',reach[0].dead?'killed at '+n1(reach[0].t)+' s':'reached at '+n1(reach[0].t)+' s');
 A(!reach[REACTION].dead,'bell.a_player_who_reacts_after_'+REACTION+'s_reaches_the_first_goal',reach[REACTION].dead?'killed at '+n1(reach[REACTION].t)+' s':'reached at '+n1(reach[REACTION].t)+' s');
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
