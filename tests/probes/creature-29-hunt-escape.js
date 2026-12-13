// Extra measurement asked for with finding #29: in each zone, can a player who sprints in a straight line (or along
// the longest route) and walks when tired ever escape a hunt, and how does a hunt end?
// This is a measurement, not a defect list: the ESCAPE lines are the answer. The two PASS/FAIL lines guard the two
// ways a hunt is meant to end (hide unseen; lose it for 4.5 s), so they should stay PASS after any creature change.
// Run: tests/probe.sh creature-29-hunt-escape
// Each run: the creature is put d0 metres behind the player in state hunt (wake('stalk') then hunt, as huntNow), the player holds
// W+Shift on real key input; stamina, tiredness and walking are the game's own. CAP seconds per run.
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
 const CAP=90;
 function chase(cap,drive){
  let t=0,huntEnd=null,maxGap=0,st=C.state,rehunt=0;const states=[C.state];
  while(t<cap&&!P.dead){drive(t);tick();t+=DT;
   maxGap=Math.max(maxGap,flat(P.pos,C.pos));
   if(C.state!==st){if(st==='hunt'&&huntEnd==null)huntEnd=t;if(C.state==='hunt')rehunt++;st=C.state;if(states.length<8)states.push(n1(t)+' s '+st)}}
  stopKeys();return {dead:P.dead,t,huntEnd,maxGap,rehunt,states}}
 const row=(zone,route,d0,r)=>log('ESCAPE '+zone+' | '+route+' | creature starts '+n1(d0)+' m behind | '+(r.dead?'KILLED at '+n1(r.t)+' s':'ALIVE at '+n1(r.t)+' s')+' | largest lead '+n1(r.maxGap)+' m | '+(r.huntEnd==null?'the hunt never broke off':'hunt broke off at '+n1(r.huntEnd)+' s'+(r.rehunt?', it found the player again '+r.rehunt+'x':''))+' | '+r.states.join(' > '));
 const straight=yaw=>()=>{P.yaw=yaw;P.pitch=0;hold('KeyW',true);hold('ShiftLeft',true)};
 const route=p=>()=>walkTo(p,true);
 function zoneHunt(px,pz,cx,cz){P.pos.set(px,0,pz);P.yaw=0;tick();wake('stalk');Object.assign(C,{hold:0,grace:0,state:'hunt',aware:1,lost:0});C.pos.set(cx,0,cz);C.last.copy(P.pos);C.yaw=Math.atan2(px-cx,pz-cz)}
 function farmHunt(px,pz,cx,cz){playTo('harvest','parts');P.pos.set(px,0,pz);P.yaw=0;tick();Object.assign(C,{state:'hunt',y:0,fly:false,lost:0,aware:1,stuck:0,approach:null,timer:0});C.g.visible=true;C.pos.set(cx,0,cz);C.last.copy(P.pos);C.yaw=Math.atan2(px-cx,pz-cz)}
 const results={};const keep=(k,r)=>{(results[k]=results[k]||[]).push(r);return r};
 // station: east along the street, and the longest loop (alley, passage, street, front door, hall, back door)
 for(const d0 of [6,11.5]){srand(1);playTo('station','linterna');zoneHunt(-20,0,-20-d0,0);row('station','straight east along the street',flat(P.pos,C.pos),keep('station',chase(CAP,straight(-Math.PI/2))))}
 {srand(1);playTo('station','linterna');zoneHunt(0,-29,-11.5,-29);const stops=[{x:14,z:-12},{x:-4,z:-7},{x:-2.2,z:-16.5},{x:10,z:-27.5}];let k=0;
  row('station','laps: alley, passage, street, front door, hall, back door',11.5,keep('station',chase(CAP,()=>{if(flat(P.pos,stops[k%4])<1.2)k++;walkTo(stops[k%4],true)})))}
 // crypt: east along the main tunnel, and the long routes
 for(const d0 of [5,9.25]){srand(1);playTo('drain','lamp');zoneHunt(23.25,-46.25,23.25-d0,-46.25);row('crypt','straight east from the junction',d0,keep('crypt',chase(CAP,straight(-Math.PI/2))))}
 for(const d0 of [5,9.25]){srand(1);playTo('drain','lamp');zoneHunt(23.25,-46.25,23.25-d0,-46.25);row('crypt','route from the junction back to the start room',d0,keep('crypt',chase(CAP,route({x:0,z:.4}))))}
 {srand(1);playTo('drain','lamp');zoneHunt(0,-8,0,-3);row('crypt','route from the start room to the root shaft',5,keep('crypt',chase(CAP,route({x:44,z:-23.4}))))}
 // farm: north along the road from the truck, and east into the corn
 for(const d0 of [8,12,20,28,33]){srand(1);farmHunt(.4,40,.4,40+d0);row('farm','straight north along the road',d0,keep('road',chase(CAP,straight(0))))}
 for(const d0 of [8,12,20]){srand(1);farmHunt(10,70,10-d0,70);row('farm','straight east through the corn',d0,keep('corn',chase(CAP,straight(-Math.PI/2))))}
 const sum=k=>results[k].filter(r=>!r.dead).length+' of '+results[k].length+' runs alive after '+CAP+' s';
 log('ANSWER station: '+sum('station')+'; crypt: '+sum('crypt')+'; farm road: '+sum('road')+'; farm corn: '+sum('corn'));
 // ---- how a hunt ends ----
 // 1. hide unseen in a hiding place not used before (chapter 7: hunted from the first frame, sprint to the nearest one)
 srand(1);startChapter(chapterIndex('bell'));skipScenes();hideFor=null;forgetPaths();
 {let t=0,hidAt=null,searchAt_=null,roamAt=null;while(t<60&&!P.dead){goHide();tick();t+=DT;if(hidAt==null&&P.hidden)hidAt=t;if(hidAt!=null&&searchAt_==null&&C.state==='search')searchAt_=t;if(searchAt_!=null&&roamAt==null&&C.state==='roam')roamAt=t}stopKeys();
  log('INFO chapter 7, sprint from the generator into the nearest hiding place: hidden at '+n1(hidAt)+' s, creature '+(searchAt_==null?'never left hunt':'dropped to search at '+n1(searchAt_)+' s'+(roamAt==null?'':' and to roam at '+n1(roamAt)+' s'))+'; player '+(P.dead?'KILLED at '+n1(t)+' s':'alive at '+n1(t)+' s'));
  A(!P.dead&&searchAt_!=null,'escape.hiding_unseen_in_an_unused_hiding_place_ends_a_hunt',P.dead?'killed at '+n1(t)+' s':'hunt ended '+n1(searchAt_-hidAt)+' s after hiding')}
 // 2. out of sight and silent for 4.5 s (farm corn, 20 m lead)
 {const r=results.corn[2];A(r.huntEnd!=null,'escape.out_of_sight_and_earshot_ends_a_hunt',r.huntEnd==null?'the hunt never broke off':'hunt broke off at '+n1(r.huntEnd)+' s');
  // Accepted (lead 2026-12-13): a roaming creature that later finds a player standing in the open is the stealth rule working.
  log('INFO escape.after_the_hunt_ends_a_player_standing_in_the_open_may_be_found_again '+(r.dead?'killed at '+n1(r.t)+' s':'alive at '+n1(r.t)+' s'))}
 // 3. stop out of sight without hiding (chapter 7: sprint to the side passage, then stand still)
 srand(1);startChapter(chapterIndex('bell'));skipScenes();forgetPaths();
 {let t=0;const p=Z.points.passage;while(t<60&&!P.dead){if(flat(P.pos,p)>1.5&&current()?.id==='flee')walkTo(p,true);else stopKeys();tick();t+=DT}stopKeys();
  log('INFO chapter 7, sprint to the side passage and stand still there: '+(P.dead?'KILLED at '+n1(t)+' s':'alive at '+n1(t)+' s')+', creature '+C.state)}
 log('INFO other ways a hunt ends, measured in the other creature probes: a goal with a `creature` field starts (wake() teleports it and cancels the hunt, creature-2-noise-teleport.js); the player takes the crypt root shaft (hunt ends 1.0 s later, creature-29-stuck.js); the player stands in the station bench gap (the hunt never ends and never kills, creature-NEW-1-station-safe-spot.js)');
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
