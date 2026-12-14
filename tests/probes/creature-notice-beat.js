// A search that spots you gives you a beat before the strike (play test 4: noticed at 12 m after the chapter 4 gas
// can and dead 2 s later; a search walking onto a crouched player killed with no hunt phase). 10 seeds each:
// - chapter 4 after the gas can, upright with the light on in the open and its search 12 m away walking at you: the
//   hunt roars and the creature holds still for its first 0.8 s; standing there once spotted is still lethal;
// - crouched on open ground with a search walking at you from 8 m: it spots you from beyond 2.5 m (then kills a player
//   who stays); a player who stands and sprints away when the hunt starts lives at least 2 s more;
// - a search 1.3 m from a crouched player still strikes within 4 s.
// Run: tests/probe.sh creature-notice-beat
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
 const RUNS=10,STILL=.8,NEAR=2.5;
 const corn=(x,z)=>inCorn({x,z});
 // Watch one encounter: when the hunt starts, how far the creature is, how far it moves in its first STILL s, and death.
 function watch(cap,botStep){let t=0,huntAt=null,huntD=null,huntPos=null,moved=null,roar=false;
  while(t<cap&&!P.dead){skipScenes();botStep?.(huntAt==null?null:t-huntAt);tick();t+=DT;
   if(huntAt==null&&C.state==='hunt'){huntAt=t;huntD=flat(C.pos,P.pos);huntPos=C.pos.clone();roar=C.hold>0}   // the notice: a held roar
   if(huntAt!=null&&moved==null&&t-huntAt>=STILL)moved=flat(C.pos,huntPos)}
  stopKeys();return {dead:P.dead,t,huntAt,huntD,moved,roar,toDeath:P.dead&&huntAt!=null?t-huntAt:null}}
 const wtxt=r=>(r.dead?'killed at '+n1(r.t)+' s':'alive at '+n1(r.t)+' s')+(r.huntAt!=null?', hunt from '+n1(r.huntAt)+' s at '+n1(r.huntD)+' m, moved '+n2(r.moved)+' m in its first '+STILL+' s'+(r.toDeath!=null?', dead '+n1(r.toDeath)+' s later':''):', no hunt');
 // B: crouched on open ground (no corn, no building), a search walking at you from 8 m.
 function openSpot(){for(let k=0;k<400;k++){const x=rnd(-90,90),z=rnd(-90,90);let ok=true;for(let a=0;ok&&a<16;a++){const d=a<8?3:9,px=x+Math.cos(a*.785)*d,pz=z+Math.sin(a*.785)*d;ok=!corn(px,pz)&&!bAt({x:px,z:pz})&&!walls[cellIndex(px,pz)]&&reached[walkableCell(V3([px,0,pz]))]}
  if(ok&&!blocked(x,z,x+8,z))return {x,z}}throw Error('setup: no open ground')}
 function searchFrom(d,up,seed=1){srand(seed*977);const s=openSpot();P.hidden=null;P.pos.set(s.x,0,s.z);if(!P.crouch!==!!up)press('KeyC');if(up&&!P.raised)press('KeyQ');P.yaw=-Math.PI/2;tick();
  Object.assign(C,{state:'search',search:30,y:0,fly:false,aware:0,lost:0,grace:0,hold:0,stuck:0,approach:null,check:null,sawHide:false,wait:0,flyT:1e9});C.g.visible=true;
  C.pos.set(s.x+d,0,s.z);C.yaw=Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z);C.tgt.copy(P.pos);C.last.copy(P.pos)}
 // A: chapter 4 after the gas can (its alarm leaves the search at awareness .35): upright with the light on in the open,
 // the search 12 m away walking at you. When the hunt starts A1 walks away, A2 stands there.
 const A1=[],A2=[];
 for(let seed=1;seed<=RUNS;seed++)for(const [out,away] of [[A1,true],[A2,false]]){
  srand(seed*31);playTo('harvest','parts');if(!useItem(idItem('gasolina')))throw Error('setup: cannot take the gas can');skipScenes();
  searchFrom(12,true,seed);C.aware=.35;
  out.push(watch(20,since=>{if(since==null||!away)return stopKeys();P.yaw=Math.atan2(C.pos.x-P.pos.x,C.pos.z-P.pos.z);P.pitch=0;hold('KeyW',true)}))}
 const far=A1.filter(r=>r.huntAt!=null&&r.huntD>NEAR);
 A(far.length>0&&far.every(r=>r.moved<.5&&r.roar),'notice.ch4-gas-can.a-search-that-spots-you-from-afar-roars-and-holds-'+STILL+'-s',far.length+' hunts from beyond '+NEAR+' m: '+A1.map(wtxt).join(' | '));
 A(A2.filter(r=>r.dead).length>=RUNS-2,'notice.ch4-gas-can.standing-there-once-spotted-is-still-lethal(>= '+(RUNS-2)+'/'+RUNS+')',A2.filter(r=>r.dead).length+'/'+RUNS+' killed: '+A2.map(wtxt).join(' | '));
 const B1=[],B2=[],B3=[];
 for(let seed=1;seed<=RUNS;seed++){
  srand(seed*57);playTo('harvest','parts');searchFrom(8,false,seed);B1.push(watch(20));if(P.crouch)press('KeyC');
  srand(seed*57);playTo('harvest','parts');searchFrom(8,false,seed);
  B2.push(watch(20,since=>{if(since==null)return;if(P.crouch)press('KeyC');P.yaw=Math.PI/2;P.pitch=0;hold('KeyW',true);hold('ShiftLeft',true)}));if(P.crouch)press('KeyC');
  srand(seed*57);playTo('harvest','parts');searchFrom(1.3,false,seed);B3.push(watch(10));if(P.crouch)press('KeyC');
 }
 A(B1.every(r=>r.huntAt!=null&&r.huntD>NEAR&&r.dead),'notice.crouched.a-search-from-8-m-spots-you-first-and-still-kills-a-player-who-stays',B1.map(wtxt).join(' | '));
 A(B2.every(r=>!r.dead||r.toDeath>=2),'notice.crouched.a-player-who-runs-when-spotted-gets-at-least-2-s',B2.map(wtxt).join(' | '));
 A(B3.every(r=>r.dead&&r.t<4),'notice.crouched.at-contact-range-it-still-strikes(within 4 s)',B3.map(wtxt).join(' | '));
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
