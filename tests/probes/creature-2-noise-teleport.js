// Finding #2 of code-audit.md: Chapter 6 goal `noise` ("Escóndete: viene a ver qué fue ese ruido") teleports the
// creature to the fixed zone spawn beside the generator shed and sends it to the player's exact spot.
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-2-noise-teleport
// The chapter is played for real up to `pull` (E presses through the keydown handler); the creature is then awake and
// walking the station, as it has been since goal `interview`; `pull` is finished with a real E press and its 2 s hold.
// Thresholds, change them here if the design settles on other numbers:
//   JUMP_MAX   an awake creature may not move more than this many metres in the frame a goal starts
//   MIN_PATH   a placement must be at least this many metres of walking away from the player
//   IDLE_GRACE a player who does nothing must not be killable sooner than this after the goal starts (25 m at hunt speed 5.1 m/s)
//   REACTION   a player who starts running for a hiding place this late must still make it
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
 const JUMP_MAX=2,MIN_PATH=25,IDLE_GRACE=5,REACTION=2;
 function pull(at,{hunting=false,usedIdx=null}={}){
  playTo('station','pull');
  if(usedIdx!=null){const w=wards[usedIdx];if(!standAtItem(w))throw Error('setup: cannot reach hiding place');press('KeyE');tick(30);if(P.hidden!==w)throw Error('setup: not hidden');press('KeyE');tick(2);calm()}
  if(!standAtItem(idItem('generator')))throw Error('setup: generator not in reach');
  wake('stalk');C.pos.set(at.x,0,at.z);if(hunting)Object.assign(C,{hold:0,grace:0,state:'hunt',aware:1,lost:0}),C.last.copy(P.pos);   // huntNow() without its wake, which may move it
  const before=C.pos.clone();let stateBefore=C.state,n=0;
  press('KeyE');for(;current().id==='pull'&&!P.dead&&n<200;n++){before.copy(C.pos);stateBefore=C.state;tick()}
  if(current().id!=='noise')throw Error('setup: pull did not finish (goal '+current().id+', dead '+P.dead+')');
  const wasUnseen=unseen(before),pathBefore=pathLen(before,P.pos);
  return {before,stateBefore,wasUnseen,pathBefore,jump:flat(before,C.pos),s:sight(),path:pathLen(C.pos,P.pos),state:C.state,target:flat(C.tgt,P.pos)}
 }
 // 1. where it was -> where it is put, for five places the creature can be when the generator coughs
 let worst=null,jumps=[],fair=[];
 for(const [name,at,hunting] of [['west end of the street',{x:-30,z:1}],['church side of the street',{x:-7.9,z:6.6}],['records room',{x:8,z:-12.8}],['side passage',{x:14,z:-12}],['hunting the player from the side passage',{x:14,z:-12},true]]){
  srand(1);const m=pull(at,{hunting});jumps.push(m.jump);fair.push(m.jump<=JUMP_MAX||m.wasUnseen&&m.path>=m.pathBefore);if(!worst)worst=m;
  log('INFO creature was '+m.stateBefore+' at '+pt(m.before)+' ('+name+') -> now '+m.state+' at '+pt(C.pos)+', moved '+n1(m.jump)+' m in one frame; its target is '+n2(m.target)+' m from the player');
  if(hunting)A(m.state==='hunt'||m.jump<=JUMP_MAX,'noise.a_hunt_is_not_cancelled_by_a_teleport','was '+m.stateBefore+' '+n1(flat(m.before,P.pos))+' m away, now '+m.state+' at the spawn');
 }
 A(fair.every(Boolean),'noise.awake_creature_keeps_its_position_or_is_moved_away_unseen','moved '+jumps.map(n1).join(' / ')+' m (limit '+JUMP_MAX+' unless it was unseen and is now no closer to walk); fair '+fair.join(' / '));
 // 2. the placement itself (same every time: the fixed spawn)
 srand(1);const m=pull({x:-30,z:1});
 log('INFO player at '+pt(P.pos)+' facing the generator; creature put at '+pt(C.pos)+': '+sightText(m.s)+'; walking path creature -> player '+n1(m.path)+' m');
 A(!m.s.los,'noise.placed_out_of_the_players_line_of_sight',m.s.los?'clear line':'blocked by the shed wall ('+n1(m.s.off)+' deg off the view axis)');
 const hideWalk=Math.min(...wards.filter(w=>!w.used).map(w=>pathLen(P.pos,w.front))),needWalk=(hideWalk/3.2+REACTION)*3.3;
 A(m.path>=needWalk,'noise.placed_far_enough_to_react_and_walk_to_the_nearest_unused_hide',n1(m.path)+' m of walking (need '+n1(needWalk)+' m: hide '+n1(hideWalk)+' m away), '+n1(m.s.d)+' m in a straight line');
 A(!(m.state==='search'&&m.target<1),'noise.does_not_walk_to_the_players_exact_spot_from_the_first_frame','state '+m.state+', target '+n2(m.target)+' m from the player at t=0');
 // 3. player does nothing
 const idle=run('idle',60);
 log('INFO idle player: '+runText(idle));
 A(!idle.dead||idle.t>=IDLE_GRACE,'noise.idle_player_not_killed_before_'+IDLE_GRACE+'s',idle.dead?'killed at '+n1(idle.t)+' s (first seen at '+n1(idle.seenAt)+' s)':'alive at '+n1(idle.t)+' s');
 // 4. player sprints for the nearest hiding place they have not used (no hiding place used before)
 srand(1);pull({x:-30,z:1});for(const w of wards)log('INFO hiding place at '+pt(w.pos)+': '+n1(pathLen(P.pos,w.front))+' m of walking from the generator');
 const now=run('goals',50,()=>current()?.id!=='noise');
 log('INFO sprint at once to the nearest unused hiding place: '+runText(now)+'; creature ends '+n1(flat(C.pos,{x:0,z:-33.3}))+' m from the generator');
 A(!now.dead,'noise.sprinting_at_once_to_the_nearest_unused_hiding_place_survives',now.dead?'killed at '+n1(now.t)+' s':'alive, goal done at '+n1(now.t)+' s');
 const late=[];
 for(const delay of [1,REACTION,3]){srand(1);pull({x:-30,z:1});let r=run('idle',delay);if(!r.dead){const r2=run('goals',50-delay,()=>current()?.id!=='noise');r={...r2,t:r2.t+delay}}late.push({delay,r});
  log('INFO wait '+delay+' s, then sprint to the nearest unused hiding place: '+(r.dead?'KILLED at '+n1(r.t)+' s (goal '+r.goal+')':'alive at '+n1(r.t)+' s'))}
 const lr=late.find(l=>l.delay===REACTION).r;
 A(!lr.dead,'noise.a_player_who_reacts_after_'+REACTION+'s_can_still_reach_a_hiding_place',lr.dead?'killed at '+n1(lr.t)+' s':'alive at '+n1(lr.t)+' s');
 // 5. the audit's scenario: the locker was used during `dark`, the player hides in it again
 srand(1);pull({x:-30,z:1},{usedIdx:0});
 log('INFO locker used once before: the creature\'s first stop is '+(C.check?'the used hiding place at '+pt(C.check.pos):'the player\'s spot'));
 {const w=wards[0];let t=0;while(t<50&&!P.dead&&current()?.id==='noise'){if(P.hidden)stopKeys();else useAt(w,w.front);tick();t+=DT}stopKeys();
  log('INFO hiding again in the locker used during `dark`: '+(P.dead?'KILLED at '+n1(t)+' s inside it (used '+w.used+' times)':'alive after '+n1(t)+' s'))}
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
