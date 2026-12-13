// Finding #29 of code-audit.md: the creature's stuck handler (game.js:973-977) does nothing in zones while it hunts,
// because it only replaces C.tgt and a hunt steers by C.last. The audit could not say whether the creature ever
// gets stuck in a zone in practice. This probe looks for it in the crypt and the station.
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-29-stuck
// Step 1 (search): every spot the player can stand on and walk to (quarter-metre lattice, the game's own collide()),
//   a hunt started 5 m of walking away, the player making walking noise on the spot, 12 s of the game's own
//   cUpdate(). A spot where the player is still alive is a candidate.
// Step 2 (proof): each candidate is replayed through the real frame loop: huntNow() from the zone spawn, the
//   player standing still, then the player holding W against the wall (footstep noise keeps the hunt alive).
// Step 3: the audit's other cases: the hunted player leaves the crypt by the root shaft; the player behind the shut
//   crypt gate (not reachable in play, teleported there only to exercise the handler).
// Thresholds:
//   SWEEP_SECS  seconds a hunt gets to reach a spot in step 1
//   PIN_SECS    a hunting creature may not stand still for longer than this in total during one hunt
//   WATCH       seconds each step 2 replay runs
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
// A hunt that starts now (wake('hunt') is the chapter 7 opening once T2 unit D lands).
const huntNow=()=>{wake('stalk');C.hold=0;C.grace=0;C.state='hunt';C.aware=1;C.lost=0;C.last.copy(P.pos)};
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
 const SWEEP_SECS=12,PIN_SECS=5,WATCH=90;
 const tmp=new THREE.Vector3();
 const standable=(x,z)=>{tmp.set(x,0,z);collide(tmp,.35);return Math.abs(tmp.x-x)<1e-9&&Math.abs(tmp.z-z)<1e-9};
 const ld=new Float32Array(navCount).fill(1e9);
 function startCell(wc,reach,x,z){ // a cell the creature can stand on about 5 m of walking from the player
  let best=-1,bd=1e9;
  if(reach[wc]){const touched=[wc],q=[wc];ld[wc]=0;
   for(let h=0;h<q.length;h++){const n=q[h],d=ld[n];for(let k=0;k<8;k++){const m=n+nb8[k];if(m<0||m>=navCount||walls[m])continue;
    if(k>3&&(walls[n+(k<6?navSize:-navSize)]||walls[n+(k%2?-1:1)]))continue;
    const nd=d+(k>3?.7071:.5);if(nd<=6&&nd<ld[m]-1e-6){if(ld[m]>=1e9)touched.push(m);ld[m]=nd;q.push(m)}}}
   for(const m of touched){const e=Math.abs(ld[m]-5);if(e<bd){bd=e;best=m}ld[m]=1e9}
   return best}
  for(let dz=-14;dz<=14;dz++)for(let dx=-14;dx<=14;dx++){const m=wc+dz*navSize+dx;if(m<0||m>=navCount||!reach[m])continue;const c=cellPoint(m),e=Math.abs(Math.hypot(c.x-x,c.z-z)-5);if(e<bd){bd=e;best=m}}
  return best}
 function sweep(chapterId,goalId,startKey){
  playTo(chapterId,goalId);const b=Z.bounds,sp=Z.spawns[startKey];
  flood(Z.creature.spawn);const reach=new Uint8Array(navCount);for(let i=0;i<navCount;i++)reach[i]=isFinite(gridDist[i])?1:0;
  const W=Math.round((b.x1-b.x0)*4)+1,H=Math.round((b.z1-b.z0)*4)+1,ok=new Uint8Array(W*H),seen=new Uint8Array(W*H);
  const X=i=>b.x0+(i%W)*.25,Zc=i=>b.z0+Math.floor(i/W)*.25;
  for(let i=0;i<W*H;i++)ok[i]=standable(X(i),Zc(i))?1:0;
  const s0=Math.round((sp.z-b.z0)*4)*W+Math.round((sp.x-b.x0)*4);if(!ok[s0])throw Error('setup: start spot not standable');
  const q=[s0];seen[s0]=1;
  for(let h=0;h<q.length;h++){const n=q[h];for(const d of [1,-1,W,-W]){const m=n+d;if(m<0||m>=W*H||seen[m]||!ok[m])continue;seen[m]=1;q.push(m)}}
  const pins=[];let noStart=0;
  for(const n of q){
   const x=X(n),z=Zc(n);P.pos.set(x,0,z);P.hidden=null;P.dead=false;P.crouch=false;P.moving=true;P.sprint=false;
   const wc=walkableCell(P.pos),start=startCell(wc,reach,x,z);if(start<0){noStart++;continue}
   const from=cellPoint(start);
   Object.assign(C,{state:'hunt',y:0,fly:false,lost:0,aware:1,stuck:0,sawHide:false,check:null,approach:null});C.g.visible=true;C.pos.copy(from);C.last.copy(P.pos);C.pp.copy(P.pos);C.yaw=Math.atan2(x-from.x,z-from.z);
   let fired=0,prev=0;
   for(let i=0;i<SWEEP_SECS*30&&!P.dead;i++){cUpdate(DT);if(C.state==='hunt'&&prev>1.2&&C.stuck===0)fired++;prev=C.stuck}
   if(!P.dead){const c=cellPoint(wc);pins.push({x,z,fired,state:C.state,gap:flat(C.pos,P.pos),cell:c,cellWall:blocked(x,z,c.x,c.z),wall:blocked(x,z,C.pos.x,C.pos.z),low:blocked(x,z,C.pos.x,C.pos.z,true)})}
   P.dead=false}
  P.moving=false;
  return {tested:q.length-noStart,pins}
 }
 function watch(secs,drive){
  let fired=0,prev=0,huntT=0,pinned=0,far=0,last=C.pos.clone(),changes=0,st=C.state,t=0;
  for(;t<secs&&!P.dead;t+=DT){drive&&drive(t);tick();
   const moved=flat(C.pos,last);last.copy(C.pos);
   if(C.state==='hunt'){huntT+=DT;if(moved<.02)pinned+=DT;if(prev>1.2&&C.stuck===0)fired++}
   prev=C.stuck;if(C.state!==st){changes++;st=C.state}}
  stopKeys();return {dead:P.dead,t,huntT,pinned,fired,changes,gap:flat(C.pos,P.pos),state:C.state,wall:blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z),low:blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z,true)}
 }
 const watchText=r=>(r.dead?'KILLED at '+n1(r.t)+' s':'alive after '+n1(r.t)+' s')+'; in hunt for '+n1(r.huntT)+' s, of which standing still '+n1(r.pinned)+' s; stuck handler fired '+r.fired+' times during the hunt; '+r.changes+' state changes; ends '+r.state+' '+n1(r.gap)+' m from the player'+(r.wall?' with a wall between':r.low?' with low furniture between':'');
 function intoWall(){let best=0,bd=1e9;for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){const p0=P.pos.clone();P.yaw=yaw;P.pitch=0;hold('KeyW',true);tick(4);const d=flat(P.pos,p0);stopKeys();P.pos.copy(p0);if(d<bd){bd=d;best=yaw}}return {yaw:best,slip:bd}}
 // ---- step 1 ----
 const found={};
 for(const [chapterId,goalId,startKey] of [['drain','lamp','start'],['station','linterna','arrival']]){
  srand(1);const r=sweep(chapterId,goalId,startKey);found[chapterId]=r;
  log('INFO '+Z.id+': '+r.tested+' standable spots the player can walk to; a hunt from 5 m fails to kill a player making walking noise within '+SWEEP_SECS+' s at '+r.pins.length+' of them');
  for(const p of r.pins)log('INFO    '+pt(p)+' x '+n2(p.x)+' z '+n2(p.z)+': the creature heads for nav cell '+pt(p.cell)+(p.cellWall?' on the other side of a wall':'')+', ends in '+p.state+' '+n1(p.gap)+' m away with '+(p.wall?'a wall':p.low?'low furniture':'nothing')+' between, stuck handler fired '+p.fired+' times');
  A(r.pins.length===0,'stuck.'+Z.id+'.a_hunt_reaches_the_player_on_every_spot_they_can_stand_on',r.pins.length+' of '+r.tested+' spots are out of its reach');
 }
 // ---- step 2 ----
 const clusters=[];for(const p of found.station.pins)if(!clusters.some(c=>flat(c,p)<3))clusters.push(p);
 let worst={pinned:0,fired:0,huntT:0};
 for(const c of clusters){
  srand(1);playTo('station','linterna');P.pos.set(c.x,0,c.z);tick();huntNow();
  const still=watch(WATCH);
  log('INFO station '+pt(c)+', player stands still, hunt started from the spawn: '+watchText(still));
  srand(1);playTo('station','linterna');P.pos.set(c.x,0,c.z);tick();const w=intoWall();huntNow();
  const noisy=watch(WATCH,()=>{P.yaw=w.yaw;P.pitch=0;hold('KeyW',true);hold('ShiftLeft',false)});
  log('INFO station '+pt(c)+', player holds W against the wall (slips '+n2(w.slip)+' m, ends at '+pt(P.pos)+'): '+watchText(noisy));
  if(!noisy.dead&&noisy.pinned>worst.pinned)worst=noisy;
  A(still.dead&&noisy.dead,'stuck.station.spot'+pt(c)+'.is_not_a_safe_spot','standing still: '+(still.dead?'killed at '+n1(still.t)+' s':'alive '+n1(still.t)+' s')+'; making noise: '+(noisy.dead?'killed at '+n1(noisy.t)+' s':'alive '+n1(noisy.t)+' s'));
 }
 A(worst.pinned<=PIN_SECS,'stuck.a_hunting_creature_does_not_stand_still_for_more_than_'+PIN_SECS+'s',clusters.length?'stood still for '+n1(worst.pinned)+' s of a '+n1(worst.huntT)+' s hunt':'no pinned hunt found');
 A(worst.fired===0||worst.pinned<=PIN_SECS,'stuck.the_stuck_handler_frees_a_hunting_creature',worst.fired?'fired '+worst.fired+' times in '+n1(worst.huntT)+' s of hunting and the creature stayed where it was':'never needed');
 // ordinary chase through a doorway for comparison: the player waits inside the generator shed
 srand(1);playTo('station','linterna');P.pos.set(0,0,-33.3);tick();huntNow();C.pos.set(Z.creature.spawn.x,0,Z.creature.spawn.z);const door=watch(30);
 log('INFO station, player inside the generator shed, hunt through its doorway: '+watchText(door));
 A(door.dead&&door.fired===0,'stuck.station.a_hunt_through_a_doorway_is_not_held_up',door.dead?'killed at '+n1(door.t)+' s, handler fired '+door.fired+' times':'not killed in 30 s');
 // ---- step 3 ----
 function shaft(){playTo('drain','shaft');const o=inter.find(o=>o.kind==='exit'&&o.id==='shaft');if(!standAtItem(o))throw Error('setup: shaft not in reach');
  huntNow();C.pos.set(43,0,-30);C.last.copy(P.pos);tick(3);if(P.dead)throw Error('setup: killed before the exit');press('KeyE');
  if(current().id!=='upstairs')throw Error('setup: shaft exit did not fire: '+current().id)}
 srand(1);shaft();log('INFO crypt: hunted player took the root shaft; player now at '+pt(P.pos)+' in the cellar, creature at '+pt(C.pos)+', walking path between them: '+(isFinite(pathLen(C.pos,P.pos))?n1(pathLen(C.pos,P.pos))+' m':'none'));
 const quiet=watch(60);log('INFO crypt cellar, player stands still: '+watchText(quiet));
 srand(1);shaft();const a={x:57.6,z:-22.8},b2={x:59.8,z:-21.0};
 const loud=watch(60,t=>{const g=(Math.floor(t/1.2)%2)?a:b2;P.yaw=Math.atan2(P.pos.x-g.x,P.pos.z-g.z);hold('KeyW',true);hold('ShiftLeft',true)});log('INFO crypt cellar, player keeps sprinting about: '+watchText(loud));
 A(!quiet.dead&&!loud.dead&&quiet.huntT<PIN_SECS&&loud.huntT<PIN_SECS,'stuck.crypt.the_hunt_ends_when_the_player_leaves_by_the_shaft','hunt lasted '+n1(quiet.huntT)+' s (player quiet) and '+n1(loud.huntT)+' s (player sprinting in the cellar)');
 srand(1);playTo('drain','gate');P.pos.set(23.25,0,-56);tick();huntNow();C.pos.set(23.25,0,-48);C.last.copy(P.pos);const g1=watch(30);
 log('INFO crypt, player teleported behind the shut gate (NOT reachable in play), standing still: '+watchText(g1));
 srand(1);playTo('drain','gate');P.pos.set(23.25,0,-56);tick();const gw=intoWall();huntNow();C.pos.set(23.25,0,-48);C.last.copy(P.pos);
 const g2=watch(60,()=>{P.yaw=gw.yaw;P.pitch=0;hold('KeyW',true);hold('ShiftLeft',false)});
 log('INFO crypt, player teleported behind the shut gate (NOT reachable in play), making walking noise: '+watchText(g2));
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
