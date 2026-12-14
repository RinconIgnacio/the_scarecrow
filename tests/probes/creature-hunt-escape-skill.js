// A started hunt can be escaped by skill. From a hunt started 15 m away, in plain sight, three players:
// - breaks line of sight and hides: sprints for the nearest cover away from it (deep corn on the farm, the nearest
//   hiding place it is not standing between you and, in the station and the crypt), then on the farm sprints on
//   through the corn while the sprint lasts, and crouches with the camera lowered (or stays in the hiding place). In
//   the station and the crypt every start has a hiding place within 40 m that it is not standing between you and;
// - stands in the open where the hunt started;
// - sprints straight on in the open (farm road), as a measurement.
// Chapter 6's street is its own zone here: player and creature both on the street (z -4..7, |x| < 30), with no
// requirement on where the hiding places are (play test 4: every locker was inside, past the creature).
// 10 seeds per zone, each at a different start. A player who hides must escape in most runs (7 of 10); one who
// stands in the open must still die (9 of 10).
// Run: tests/probe.sh creature-hunt-escape-skill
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
 const RUNS=10,CAP=60;
 const nearestW=p=>wards.filter(w=>!w.used).sort((a,b)=>pathLen(p,a.front)-pathLen(p,b.front))[0];
 const corn=(x,z)=>inCorn({x,z});
 const deepCorn=(x,z,r)=>{if(!corn(x,z))return false;for(let k=0;k<8;k++)if(!corn(x+Math.cos(k*.785)*r,z+Math.sin(k*.785)*r))return false;return true};
 // Cover for a player at p fleeing a creature at c: the nearest point 4 m deep in corn, within 60 degrees of straight away.
 function cornCover(p,c){let best=null,bd=Infinity;const ax=p.x-c.x,az=p.z-c.z;
  for(let x=-100;x<=100;x+=.5)for(let z=-100;z<=100;z+=.5){const d=Math.hypot(x-p.x,z-p.z);if(d>=bd||d>40)continue;if((x-p.x)*ax+(z-p.z)*az<.5*d*Math.hypot(ax,az))continue;if(deepCorn(x,z,4)){bd=d;best={x,z}}}
  return best}
 // A start: a cell the player stands on, and one 14-16 m away the creature can walk to and see it from.
 function start(farmOnly,street){
  for(let k=0;k<40000;k++){
   const p=farmOnly?V3([rnd(-3,3),0,rnd(-85,60)]):street?V3([rnd(-30,30),0,rnd(-4,7)]):cellPoint(Math.random()*navCount|0);
   if(!reached[walkableCell(p)]||walls[cellIndex(p.x,p.z)]||bAt(p)&&Z.farm)continue;
   const a=rnd(0,6.28),c=V3([p.x+Math.cos(a)*15,0,p.z+Math.sin(a)*15]);
   if(Math.abs(c.x)>EDGE||Math.abs(c.z)>EDGE||!reached[cellIndex(c.x,c.z)]||walls[cellIndex(c.x,c.z)]||blocked(p.x,p.z,c.x,c.z)||Z.farm&&bAt(c))continue;
   if(Z.farm&&(corn(p.x,p.z)||corn(c.x,c.z)))continue;
   if(street){if(c.z<-4||c.z>8||Math.abs(c.x)>30)continue;return {p,c}}
   if(!Z.farm&&!wards.some(w=>!w.used&&pathLen(p,w.front)<=40&&pathLen(c,w.front)>=pathLen(p,w.front)+4))continue;   // somewhere to hide on its side of you
   return {p,c}}
  throw Error('setup: no start found')}
 function huntFrom(s){P.hidden=null;P.pos.copy(s.p);P.yaw=Math.atan2(s.c.x-s.p.x,s.c.z-s.p.z);P.pitch=0;if(P.crouch)press('KeyC');if(!P.raised)press('KeyQ');P.stam=1;P.tired=false;
  Object.assign(C,{state:'hunt',y:0,fly:false,lost:0,aware:1,stuck:0,approach:null,timer:0,grace:0,hold:0,check:null,sawHide:false,wait:0,search:0});C.g.visible=true;C.pos.copy(s.c);C.last.copy(P.pos);C.yaw=Math.atan2(s.p.x-s.c.x,s.p.z-s.c.z);tick()}
 // One run: drive(t) each frame for CAP s. Escaped = alive and not hunted at the end.
 function play(drive){let t=0,maxGap=0,hunt=0;const st=[C.state];let last=C.state;
  while(t<CAP&&!P.dead){drive(t);tick();t+=DT;maxGap=Math.max(maxGap,flat(P.pos,C.pos));if(C.state!==last){last=C.state;if(st.length<6)st.push(n1(t)+'s '+last)}}
  stopKeys();return {dead:P.dead,t,maxGap,esc:!P.dead&&C.state!=='hunt',st}}
 const say=r=>(r.dead?'killed '+n1(r.t)+'s':r.esc?'escaped':'alive, hunted')+' lead '+n1(r.maxGap)+'m ['+r.st.join('>')+']';
 const zones=[
  {name:'farm',setup:()=>playTo('wings','find'),farm:true},
  {name:'station',setup:()=>playTo('station','linterna')},
  {name:'station-street',setup:()=>playTo('station','parts'),street:true},
  {name:'crypt',setup:()=>playTo('drain','lamp')}];
 for(const zn of zones){
  const hideR=[],standR=[],runR=[];
  for(let seed=1;seed<=RUNS;seed++){
   srand(seed*104729);zn.setup();const s=start(zn.farm,zn.street);
   // hides
   huntFrom(s);forgetPaths();hideFor=null;hideChoice=null;let cover=null,phase=0,side=null;
   if(zn.farm)cover=cornCover(s.p,s.c);
   hideR.push(play(()=>{
    if(!zn.farm){if(P.hidden){stopKeys();return}if(!hideChoice){let best=Infinity;for(const w of wards){if(w.used)continue;const d=pathLen(P.pos,w.front);if(pathLen(s.c,w.front)<d+4)continue;if(d<best){best=d;hideChoice=w}}hideChoice=hideChoice||nearestW(P.pos)}useAt(hideChoice,hideChoice.front);return}
    if(phase===0){if(cover&&flat(P.pos,cover)>1)walkTo(cover,true);else{phase=1;const ax=P.pos.x-s.p.x,az=P.pos.z-s.p.z,L=Math.hypot(ax,az)||1;side={x:P.pos.x+ax/L*30,z:P.pos.z+az/L*30}}}
    if(phase===1){if(P.stam>.35&&corn(P.pos.x,P.pos.z))walkTo(side,true);else{phase=2;stopKeys();press('KeyC');if(P.raised)press('KeyQ')}}}));   // on through the corn while the sprint lasts
   // stands
   srand(seed*104729);zn.setup();huntFrom(start(zn.farm,zn.street));
   standR.push(play(()=>stopKeys()));
   // sprints straight on (farm road only)
   if(zn.farm){srand(seed*104729);zn.setup();const s2=start(true);huntFrom(s2);runR.push(play(()=>{hold('KeyW',true);hold('ShiftLeft',true)}))}
  }
  const n=a=>a.filter(r=>r.esc).length,k=a=>a.filter(r=>r.dead).length;
  A(n(hideR)>=7,'hunt-escape.'+zn.name+'.breaking-sight-and-hiding-escapes-7-of-10',n(hideR)+'/10 escaped: '+hideR.map(say).join('; '));
  A(k(standR)>=9,'hunt-escape.'+zn.name+'.standing-in-the-open-still-dies-9-of-10',k(standR)+'/10 killed: '+standR.map(say).join('; '));
  if(runR.length)log('INFO hunt-escape.'+zn.name+'.sprinting-straight-on-in-the-open '+n(runR)+'/10 escaped, '+k(runR)+'/10 killed: '+runR.map(say).join('; '));
 }
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
