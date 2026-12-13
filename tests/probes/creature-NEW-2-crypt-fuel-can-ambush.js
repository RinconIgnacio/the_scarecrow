// NEW-2 (found while testing #17): chapter 2, picking up the fuel can starts goal `lamp` (creature:'stalk'). appear()
// puts the creature at the crypt's fixed spawn (14,-46.25), a dead-end tunnel whose only way out is the junction room
// that the player must cross to get from the fuel can to the lamp. A player who simply goes on to the lamp dies.
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-NEW-2-crypt-fuel-can-ambush
// The chapter is played for real up to the fuel can; the can is taken with a real E press. Each way of going on
// is tried with 6 random seeds: the player lights the lamp (2 s hold), then hides in the nearest hiding place.
// Thresholds:
//   CLEAR     the route to the next goal must not pass closer than this to the spot the creature is put on, in clear view
//   SEEDS     runs per strategy; a strategy "works" when every run is still alive ALIVE_FOR seconds after the pickup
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
 const CLEAR=20,ALIVE_FOR=30,SEEDS=[1,2,3,4,5,6];
 function bidon(){playTo('drain','bidon');if(!standAtItem(idItem('bidon')))throw Error('setup: fuel can not in reach');calm();press('KeyE');if(current().id!=='lamp')throw Error('setup: lamp goal did not start')}
 // geometry of the placement
 srand(1);bidon();const s=sight(),lamp=idItem('lamp'),spawn=C.pos.clone();
 A(C.state==='wait'&&!C.g.visible,'drain.no_creature_is_placed_before_the_hide_goal','after the fuel can (goal lamp): state '+C.state+', visible '+C.g.visible);
 flood(lamp.pos);let c=walkableCell(P.pos),near=Infinity,nearAt=null,nearLos=false,walked=0,walkedAtNear=0;
 for(let i=0;i<400&&gridDist[c]>0;i++){let nx=c;for(let k=0;k<8;k++){const m=c+nb8[k];if(walls[m])continue;if(k>3&&(walls[c+(k<6?navSize:-navSize)]||walls[c+(k%2?-1:1)]))continue;if(gridDist[m]<gridDist[nx])nx=m}if(nx===c)break;
  walked+=flat(cellPoint(c),cellPoint(nx));c=nx;const p=cellPoint(c),d=flat(p,spawn),los=!blocked(p.x,p.z,spawn.x,spawn.z);if(los&&d<near){near=d;nearAt=p;nearLos=los;walkedAtNear=walked}}
 forgetPaths();const toLamp=pathLen(P.pos,lamp.pos);forgetPaths();
 log('INFO fuel can taken at '+pt(P.pos)+': creature put at '+pt(spawn)+' in state '+C.state+'; '+sightText(s)+'; it walks '+n1(pathLen(spawn,P.pos))+' m to reach the player');
 log('INFO the player\'s shortest route to the lamp is '+n1(toLamp)+' m; after '+n1(walkedAtNear)+' m it passes '+pt(nearAt||{x:0,z:0})+', '+n1(near)+' m from the creature\'s spot with a clear line to it');
 A(!(near<CLEAR),'crypt.fuel_can.creature_is_not_put_beside_the_route_to_the_next_goal',isFinite(near)?'the route passes '+n1(near)+' m from it in clear view (limit '+CLEAR+' m)':'the route never has a clear line to it');
 // ways of going on
 const lampGoal=sprint=>()=>{const g=current();if(P.busy){stopKeys();aimAt(P.busy.o);return}if(g.kind==='survive')return goHide();if(P.hidden){press('KeyE');return}const o=goalItem(g);if(!o){stopKeys();return}
  if(flat(P.pos,o.pos)<1.9&&!blocked(P.pos.x,P.pos.z,o.pos.x,o.pos.z)){stopKeys();aimAt(o);if(focus===o)press('KeyE');return}walkTo(o.pos,sprint)};
 function strategy(name,drive,cap=150){const out=[];
  for(const seed of SEEDS){srand(seed);bidon();hideFor=null;forgetPaths();let t=0,seen=null,hunt=null;
   while(t<cap&&!P.dead&&chap().id==='drain'&&current()?.id!=='shaft'){drive(t);tick();t+=DT;if(seen==null&&C.g.visible&&sees())seen=t;if(hunt==null&&C.state==='hunt')hunt=t}
   stopKeys();if(P.crouch)press('KeyC');out.push({dead:P.dead,t,goal:current()?.id,seen,hunt,at:P.pos.clone()})}
  const dead=out.filter(o=>o.dead);
  log('INFO '+name+': '+dead.length+' of '+out.length+' killed'+(dead.length?' (at '+dead.map(o=>n1(o.t)+' s in `'+o.goal+'` at '+pt(o.at)).join(', ')+'; first seen at '+n1(Math.min(...dead.map(o=>o.seen??Infinity)))+' s, hunted from '+n1(Math.min(...dead.map(o=>o.hunt??Infinity)))+' s)':'')+(dead.length<out.length?'; the others got through the 90 s hide':''));
  return {early:out.filter(o=>o.dead&&o.t<ALIVE_FOR).length,dead:dead.length,n:out.length,first:dead.length?Math.min(...dead.map(o=>o.t)):null}}
 const run1=strategy('sprint to the lamp, light it, hide',lampGoal(true));
 A(run1.early===0,'crypt.fuel_can.sprinting_on_to_the_lamp_is_survivable',run1.early+' of '+run1.n+' killed within '+ALIVE_FOR+' s'+(run1.first!=null?', first at '+n1(run1.first)+' s':''));
 const run2=strategy('walk to the lamp, light it, hide',lampGoal(false));
 A(run2.early===0,'crypt.fuel_can.walking_on_to_the_lamp_is_survivable',run2.early+' of '+run2.n+' killed within '+ALIVE_FOR+' s'+(run2.first!=null?', first at '+n1(run2.first)+' s':''));
 const run3=strategy('crouch-walk to the lamp, light it, hide',t=>{if(!P.crouch&&!P.hidden&&!P.busy)press('KeyC');lampGoal(false)()},400);
 A(run3.dead===0,'crypt.fuel_can.sneaking_on_to_the_lamp_is_survivable',run3.dead+' of '+run3.n+' killed'+(run3.first!=null?', first at '+n1(run3.first)+' s':''));
 for(const w of [5,10,20,40])strategy('wait '+w+' s at the fuel can, then sprint to the lamp',t=>t<w?stopKeys():lampGoal(true)(),w+150);
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
