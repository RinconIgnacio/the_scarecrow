// NEW-3 (found while testing #17): chapter 6 goal `dark` ("No dejes que te vea", survive 70 s). onGoal() calls
// searchAt(P.pos, 70): the creature searches around the player's last known spot for exactly as long as the goal
// lasts, so when the goal completes and the game sends the player on to the fuse box, the creature is still a few
// metres from the hiding place. Leaving the hiding place on that cue gets the player killed.
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-NEW-3-hide-goal-ends-creature-near
// Real play from the third talk with the prisoner (E press): goal `interview` wakes the creature, the player sprints
// to the interview room, takes Reyes's torch, hides in the nearest hiding place for the whole goal, then goes on.
// Thresholds:
//   FAR        when a hide goal completes the creature should be at least this far from the player
//   AFTER      a player who leaves the hiding place when the goal completes should still be alive this many seconds later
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
 const FAR=15,AFTER=15,LEAVE_FAR=20,SEEDS=[1,2,3,4,5,6,7,8];
 function station(seed,extraWait){
  srand(seed);playTo('station','story3');if(!standAtItem(idItem('prisoner')))throw Error('setup: prisoner not in reach');calm();press('KeyE');for(let n=0;P.busy&&n<300;n++)tick();skipScenes();
  if(current().id!=='interview')throw Error('setup: expected goal interview, got '+current().id);
  hideFor=null;forgetPaths();let t=0,endAt=null,rec=null,hunted=false,leftAt=null;
  while(t<220&&!P.dead&&chap().id==='station'){skipScenes();const g=current();
   if(endAt==null&&!['interview','linterna','dark'].includes(g.id)){endAt=t;rec={gap:flat(C.pos,P.pos),state:C.state,los:!blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z),hidden:!!P.hidden,next:g.id}}
   if(endAt!=null&&t-endAt<extraWait)stopKeys();else{if(endAt!=null&&leftAt==null)leftAt=t;bot('goals')}
   tick();t+=DT;if(leftAt!=null&&C.state==='hunt')hunted=true;
   if(leftAt!=null&&t-leftAt>AFTER+5)break}
  stopKeys();return {dead:P.dead,rec,endAt,after:leftAt==null?null:t-leftAt,hunted,goal:current()?.id,killer:C.state,duringGoal:P.dead&&endAt==null,t}
 }
 const runs=SEEDS.map(s=>station(s,0));
 const ended=runs.filter(r=>r.rec);
 for(const r of runs)log('INFO seed run: '+(r.duringGoal?'KILLED at '+n1(r.t)+' s before `dark` completed (goal '+r.goal+')':'`dark` completed at '+n1(r.endAt)+' s with the player '+(r.rec.hidden?'hidden':'NOT hidden')+', creature '+n1(r.rec.gap)+' m away in state '+r.rec.state+(r.rec.los?', clear line':', no line of sight')+'; next goal `'+r.rec.next+'`; player leaves at once: '+(r.dead?'KILLED '+n1(r.after)+' s later in `'+r.goal+'` by a creature in '+r.killer+(r.hunted?'':' that never entered hunt (no "¡CORRE!" warning)'):'alive '+n1(r.after)+' s later')));
 if(!ended.length)throw Error('setup: `dark` never completed in any run');
 const gaps=ended.map(r=>r.rec.gap);
 A(Math.min(...gaps)>=FAR,'station.dark.creature_is_at_least_'+FAR+'m_away_when_the_hide_goal_completes','closest '+n1(Math.min(...gaps))+' m, median '+n1(median(gaps))+' m over '+ended.length+' runs ('+gaps.map(n1).join(', ')+')');
 A(Math.min(...gaps)>=LEAVE_FAR,'station.dark.creature_is_at_least_LEAVE_FAR_'+LEAVE_FAR+'m_away_when_the_goal_ends','closest '+n1(Math.min(...gaps))+' m');
 const killed=ended.filter(r=>r.dead&&r.after<AFTER);
 A(killed.length===0,'station.dark.leaving_the_hiding_place_when_the_goal_completes_is_survivable',killed.length+' of '+ended.length+' killed within '+AFTER+' s'+(killed.length?', first '+n1(Math.min(...killed.map(r=>r.after)))+' s after leaving; '+killed.filter(r=>!r.hunted).length+' of them by a creature that never entered hunt':''));
 for(const w of [10,20,40]){const rs=SEEDS.map(s=>station(s,w)).filter(r=>r.rec),k=rs.filter(r=>r.dead&&r.after!=null&&r.after<AFTER);
  log('INFO player stays hidden '+w+' s after `dark` completes, then goes on: '+k.length+' of '+rs.length+' killed within '+AFTER+' s of leaving'+(k.length?' (first '+n1(Math.min(...k.map(r=>r.after)))+' s after leaving)':''))}
 // the same measure for the crypt's 90 s hide goal, for contrast
 const crypt=[];
 for(const seed of SEEDS){srand(seed);playTo('drain','lamp');wake('stalk');C.pos.set(0,0,-22);const o=idItem('lamp');if(!standAtItem(o))throw Error('setup: lamp not in reach');press('KeyE');for(let n=0;P.busy&&n<300;n++)tick();
  const g=current();if(g.id!=='hide')throw Error('setup: expected crypt goal hide, got '+g.id);
  const r=run('goals',g.seconds+5,()=>current()!==g);crypt.push(r.dead?null:flat(C.pos,P.pos))}
 const cg=crypt.filter(v=>v!=null);
 log('INFO crypt `hide` (90 s) for contrast: creature '+cg.map(n1).join(', ')+' m from the hidden player when the goal completes'+(cg.length<crypt.length?'; '+(crypt.length-cg.length)+' runs killed during the goal':''));
 A(cg.length&&Math.min(...cg)>=FAR,'crypt.hide.creature_is_at_least_'+FAR+'m_away_when_the_hide_goal_completes',cg.length?'closest '+n1(Math.min(...cg))+' m':'no run completed');
 A(cg.length&&Math.min(...cg)>=LEAVE_FAR,'crypt.hide.creature_is_at_least_LEAVE_FAR_'+LEAVE_FAR+'m_away_when_the_goal_ends',cg.length?'closest '+n1(Math.min(...cg))+' m':'no run completed');
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
