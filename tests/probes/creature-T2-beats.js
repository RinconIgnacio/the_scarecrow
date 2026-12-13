// T2 unit D (chapter 7) and the survive beats of units B and C, played by bots on real key input over 8 seeds.
// Each seed waits a seeded 0 to 1.5 s before it moves, so the seeds differ.
// ch7: the roar hold, the three chase legs (a band behind you), the break-off into `street` once it is off screen;
// it searches where it lands, so a careful (crouched) walk back makes it and a careless one may be caught.
// ch6 `noise` and ch2 `hide`: the survive search starts SURV_OFF short of you; hiding in time survives.
// Every placement (hooks on placeFair and appear) is checked: unseen when placed, no hunt and awareness at most
// GRACE_AWARE while its grace runs.
// Every PASS/FAIL line states what the game SHOULD do. Run: tests/probe.sh creature-T2-beats (RUN.tsv: desktop, touch 375x812)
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
 const SEEDS=[1,2,3,4,5,6,7,8];
 const clearHides=()=>{for(const k in zones)for(const w of zones[k].wards)w.used=0};
 // ---- placement watch ----
 const places=[],graceBad=[];let watching=false,breaks=[],streetStarts=0;
 const _pf=placeFair;placeFair=function(force){
  const fire=chap().id==='bell'&&current()?.kind==='survive'&&C.state==='roam'&&!C.breakOff&&force===true;
  const pre=C.pos.clone(),seen=fire?inView(pre):null;const r=_pf.apply(this,arguments);
  places.push({unseen:unseen(C.pos),where:chap().id+'/'+current()?.id});watching=true;
  if(fire){forgetPaths();breaks.push({inView:seen,walk:pathLen(C.pos,P.pos),street:streetStarts,after:null});forgetPaths()}return r};
 const _ap=appear;appear=function(mode){const r=_ap.apply(this,arguments);if(!Z.farm||mode==='hunt'&&!Z.farm){places.push({unseen:unseen(C.pos),where:chap().id+'/'+current()?.id+' appear '+mode});watching=!Z.farm}return r};
 function watchTick(){const b=breaks[breaks.length-1];if(b&&b.after===null)b.after=C.state;   // the frame the break-off ran
  if(!watching)return;if(C.grace<=0&&C.hold<=0){watching=false;return}
  if(C.state==='hunt'||C.aware>GRACE_AWARE+1e-6)graceBad.push(chap().id+'/'+current()?.id+' state '+C.state+' aware '+n2(C.aware)+' grace '+n1(C.grace))}
 const rate=(rs)=>rs.filter(r=>r.fin).length;
 // ---- chapter 7 ----
 const goalP=()=>Z.points[current().point];
 const legs={
  sprint:()=>{if(P.crouch)press('KeyC');walkTo(goalP(),!P.tired)},
  walk:()=>{if(P.crouch)press('KeyC');walkTo(goalP(),false)},
  stop3:(t,g0)=>{if(current().id==='church'&&t-g0>2&&t-g0<5){stopKeys();return}if(P.crouch)press('KeyC');walkTo(goalP(),!P.tired)},
  idle:()=>stopKeys()};
 const streets={
  crouchBack:()=>{if(!P.crouch)press('KeyC');if(flat(P.pos,Z.points.office)>1.5)walkTo(Z.points.office,false);else stopKeys()},
  awayBack:()=>{if(C.state==='hunt'){if(P.crouch)press('KeyC');P.yaw=Math.atan2(C.pos.x-P.pos.x,C.pos.z-P.pos.z);P.pitch=0;hold('KeyW',true);hold('ShiftLeft',!P.tired)}else streets.crouchBack()},
  hide:()=>goHide(),
  sprintBack:()=>{if(P.crouch)press('KeyC');if(flat(P.pos,Z.points.office)>1.5)walkTo(Z.points.office,!P.tired);else stopKeys()},
  walkBack:()=>{if(P.crouch)press('KeyC');if(flat(P.pos,Z.points.office)>1.5)walkTo(Z.points.office,false);else stopKeys()},
  idle:()=>stopKeys()};
 function ch7(seed,leg,street,cap=240){
  clearHides();srand(seed);const delay=Math.random()*1.5;startChapter(chapterIndex('bell'));skipScenes();hideFor=null;hideChoice=null;forgetPaths();
  let t=0,g0=0,last=current(),fin=false,inStreet=false;const done=[];const b0=breaks.length;
  while(t<cap&&!P.dead){if(cut||chap().id!=='bell'||!S.running||!current()){fin=true;break}
   const g=current();if(g.kind==='survive'&&!inStreet){inStreet=true;streetStarts++}
   if(t<delay||leg==='idle')stopKeys();
   else if(P.busy)stopKeys();
   else if(g.chase)legs[leg](t,g0);
   else if(g.kind==='survive')streets[street]();
   else{if(P.hidden){press('KeyE');release('KeyE')}else{if(P.crouch)press('KeyC');walkTo(goalP(),!P.tired&&P.stam>.4)}}
   tick();watchTick();t+=DT;
   if(current()!==last){done.push(last.id+'@'+n1(t));last=current();g0=t}}
  stopKeys();if(P.crouch)press('KeyC');
  const bk=breaks.slice(b0);
  return {fin,dead:P.dead,t,goal:current()?.id,breaks:bk,txt:(fin?'FINISHED ':P.dead?'killed ':'alive ')+n1(t)+' s'+(fin?'':' in `'+current()?.id+'`')+' (wait '+n1(delay)+' s; '+done.join(' ')+')'}}
 const show=(name,rs)=>log('INFO '+name+': '+rate(rs)+'/'+rs.length+' finished | '+rs.map(r=>r.txt).join(' | '));
 const ch7Cases=[['sprint','crouchBack','sprint every chase leg, crouch-walk back to `office` in `street`',8],
  ['walk','crouchBack','walk every leg, then the same',7],
  ['stop3','crouchBack','stop 3 s in the middle of `church`, then sprint',7],
  ['walk','awayBack','walk legs, then walk away from it while it hunts, crouch back once it searches',7],
  ['sprint','hide','sprint legs, then the nearest unused hide in `street`',7]];
 const breakRuns=[];
 for(const [leg,street,name,need] of ch7Cases){const rs=SEEDS.map(s=>{const r=ch7(s,leg,street);
   // after a break-off: it is not hunting and is at least SPAWN_MIN of walking away, measured on the frame after
   return r});breakRuns.push(...rs);show(name,rs);
  A(rate(rs)>=need,'ch7.'+leg+'_legs.'+street+'.finishes(>= '+need+'/8)',rate(rs)+' of 8')}
 // Careless players may be caught (lead's decision): no bar, shown for the record.
 for(const [street,name] of [['sprintBack','sprint legs, then sprint back to `office` in the open'],['walkBack','sprint legs, then walk back upright and wait at `office`']])show(name,SEEDS.map(s=>ch7(s,'sprint',street)));
 {const rs=SEEDS.map(s=>ch7(s,'idle','idle',60));show('idle',rs);
  A(rs.every(r=>r.dead),'ch7.an_idle_player_is_caught(0/8 alive)',rs.filter(r=>!r.dead).length+' of 8 alive');
  A(rs.every(r=>!r.dead||r.t>=8),'ch7.an_idle_player_is_not_caught_before_8s','deaths at '+rs.filter(r=>r.dead).map(r=>n1(r.t)).join(', ')+' s')}
 {const all=breakRuns.flatMap(r=>r.breaks),per={};for(const b of all)per[b.street]=(per[b.street]||0)+1;
  A(all.every(b=>!b.inView),'ch7.break_off_never_fires_while_it_is_on_screen',all.length+' break-offs, '+all.filter(b=>b.inView).length+' on screen');
  A(Object.values(per).every(n=>n<=1),'ch7.break_off_fires_at_most_once_per_street_start','most in one `street`: '+Math.max(0,...Object.values(per)));
  A(all.length>0&&all.every(b=>b.after!=='hunt'&&b.walk>=SPAWN_MIN),'ch7.after_the_break_off_it_is_not_hunting_and_at_least_SPAWN_MIN_of_walking_away',all.filter(b=>b.after==='hunt').length+' hunting after; walks '+n1(Math.min(...all.map(b=>b.walk)))+' to '+n1(Math.max(...all.map(b=>b.walk)))+' m (SPAWN_MIN '+SPAWN_MIN+')')}
 // ---- ch6 noise ----
 function noise(seed,mode){clearHides();srand(seed);const delay=2+Math.random()*1.5;playTo('station','pull');wake('stalk');calm();
  if(!useItem(idItem('generator')))throw Error('setup: generator');for(let n=0;current()?.id==='pull'&&n<200;n++){tick();watchTick()}
  if(current()?.id!=='noise')throw Error('setup: noise did not start');hideFor=null;hideChoice=null;forgetPaths();let t=0;
  while(t<70&&!P.dead&&current()?.id==='noise'){if(mode==='hide'&&t>delay){goHide();hold('ShiftLeft',false)}else stopKeys();tick();watchTick();t+=DT}
  stopKeys();return {dead:P.dead,t,end:flat(C.pos,P.pos),ended:current()?.id!=='noise',txt:(P.dead?'killed ':'alive ')+n1(t)+' s, goal '+(current()?.id!=='noise'?'done':'running')+', creature '+n1(flat(C.pos,P.pos))+' m away '+C.state}}
 {const rs=SEEDS.map(s=>noise(s,'hide'));log('INFO ch6 noise, walk to the nearest unused hide after 2-3.5 s: '+rs.map(r=>r.txt).join(' | '));
  A(rs.every(r=>!r.dead&&r.ended),'ch6.noise.walking_to_the_nearest_hide_survives(8/8)',rs.filter(r=>!r.dead&&r.ended).length+' of 8');
  A(rs.every(r=>r.dead||r.end>=20),'ch6.noise.the_creature_is_at_least_20m_away_at_the_end','closest '+n1(Math.min(...rs.map(r=>r.end)))+' m')}
 {const rs=SEEDS.slice(0,4).map(s=>noise(s,'idle'));log('INFO ch6 noise, idle at the generator: '+rs.map(r=>r.txt).join(' | '));
  log('INFO ch6.noise.idle_at_the_generator_is_caught '+rs.filter(r=>r.dead).length+' of '+rs.length+' (accepted, lead 2026-12-13: the clock waits for you to hide, so idling never finishes the goal)');
  A(rs.every(r=>!r.dead||r.t>=10),'ch6.noise.idle_is_not_caught_before_10s','deaths at '+rs.filter(r=>r.dead).map(r=>n1(r.t)).join(', ')+' s')}
 // ---- ch2 hide ----
 {const rs=SEEDS.map(s=>{clearHides();srand(s);const delay=2+Math.random()*1.5;playTo('drain','lamp');calm();if(!useItem(idItem('lamp')))throw Error('setup: lamp');
   for(let n=0;P.busy&&n<300;n++)tick();if(current()?.id!=='hide')throw Error('setup: hide did not start, at '+current()?.id);hideFor=null;hideChoice=null;forgetPaths();let t=0;
   while(t<90&&!P.dead){if(t>delay&&current()?.id==='hide'){goHide();hold('ShiftLeft',false)}else stopKeys();tick();watchTick();t+=DT}
   stopKeys();return {dead:P.dead,t,txt:(P.dead?'killed ':'alive ')+n1(t)+' s, goal '+current()?.id}});
  log('INFO ch2 hide, walk to the hide after 2-3.5 s: '+rs.map(r=>r.txt).join(' | '));
  A(rs.every(r=>!r.dead),'ch2.hide.walking_to_the_hide_survives_90s(8/8)',rs.filter(r=>!r.dead).length+' of 8')}
 // ---- placements ----
 A(places.length>0&&places.every(p=>p.unseen),'every_placement_is_unseen_on_its_frame',places.filter(p=>!p.unseen).length+' of '+places.length+' seen'+(places.some(p=>!p.unseen)?': '+places.filter(p=>!p.unseen).slice(0,4).map(p=>p.where).join(', '):''));
 A(!graceBad.length,'no_hunt_and_awareness_at_most_GRACE_AWARE_while_a_grace_runs',graceBad.length+' frames'+(graceBad.length?': '+graceBad.slice(0,3).join('; '):''));
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
