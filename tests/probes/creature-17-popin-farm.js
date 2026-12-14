// Finding #17 of code-audit.md, part 2 (the farm, chapters 3, 4 and 5): every place the creature is put by
// wake()/appear()/alarm()/afterFinale(). On the farm wake() starts a flyby from 85 m (or the 45 m crossing at the
// chapter 4 timer); alarm() drops it on the ground 14 m south of the front door of the building the player is in.
// For each placement: distance, the game's own blocked() line-of-sight test from the player, whether it is inside
// the camera's view cone, how much of it the fog lets through, then the time to the first kill if the player does
// nothing (5 seeds) and if the player sprints for the next goal (3 seeds).
// Every PASS/FAIL line states what the game SHOULD do, so a FAIL is the defect and the line turns to PASS when it is fixed.
// Run: tests/probe.sh creature-17-popin-farm
// The "sprints for the next goal" player is a simple bot: it runs the nav-grid route through front doors (it does
// not use the crawl gaps) and hides in the nearest unused wardrobe on a survive goal.
// Thresholds, change them here if the design settles on other numbers:
//   FOG_HIDES  a creature of which the fog lets through less than this share does not count as seen
//   NEAR       no placement with a clear line to the player inside this many metres
//   DOOR_NEAR  no placement on the ground with a clear line to the door the player must leave by inside this many metres
//   IDLE_GRACE a player who does nothing must not be killable sooner than this after a placement (25 m at hunt speed 5.1 m/s)
//   ROUTE      a player who sprints for the next goal must still be alive this many seconds after a placement
//   JUMP_MAX   a creature already walking the farm may not move more than this many metres in one frame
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
 const FOG_HIDES=.25,NEAR=20,DOOR_NEAR=25,IDLE_GRACE=5,ROUTE=20,JUMP_MAX=2;
 const timeText=a=>{const k=a.filter(isFinite);return k.length+' of '+a.length+' killed'+(k.length?', first at '+n1(Math.min(...k))+' s, median '+n1(median(k))+' s':'')};
 function botStuck(extra){let at=P.pos.clone(),since=0;return t=>{if(extra&&extra())return true;const g=current();
  if(P.hidden||P.busy||!g||g.kind==='survive'||g.kind==='wait'||flat(P.pos,at)>.5){at.copy(P.pos);since=t;return false}
  if(t-since>12){botNote='stuck at '+pt(P.pos)+' (bot limit, not a game result)';return true}return false}}
 function site(name,setup,{stop,idleCap=60,goalCap=60,routeInfo=false}={}){
  srand(1);setup();const s=sight(),seen=s.inView&&s.fog>=FOG_HIDES,flying=C.y>4;
  log('SITE '+name+': creature '+C.state+(flying?' (flying)':'')+' put at '+pt(C.pos)+', player at '+pt(P.pos)+' in '+(bAt(P.pos)?.name||'the open')+'; '+sightText(s));
  A(!seen,name+'.not_put_in_the_players_view',seen?'in view at '+n1(s.d)+' m, fog lets '+Math.round(s.fog*100)+'% through':s.los?(s.cone?'in the cone but the fog hides it ('+Math.round(s.fog*100)+'%)':'clear line but '+n1(s.off)+' deg off the view axis'):'line of sight blocked');
  A(!(s.los&&s.d<NEAR),name+'.no_clear_line_within_'+NEAR+'m',(s.los?'clear line at ':'blocked at ')+n1(s.d)+' m');
  const idle=[];for(const seed of [1,2,3,4,5]){srand(seed);setup();const r=run('idle',idleCap);idle.push(r.dead?r.t:Infinity)}
  log('INFO '+name+' player does nothing for '+idleCap+' s: '+timeText(idle));
  A(Math.min(...idle)>=IDLE_GRACE,name+'.idle_player_not_killed_before_'+IDLE_GRACE+'s',isFinite(Math.min(...idle))?'killed at '+n2(Math.min(...idle))+' s':'never killed');
  const out=[],txt=[];let stuck=0;
  for(const seed of [1,2,3]){srand(seed);setup();const r=run('goals',goalCap,botStuck(stop));if(r.note)stuck++;out.push(r.dead?r.t:Infinity);txt.push((r.dead?'killed at '+n1(r.t)+' s':'alive at '+n1(r.t)+' s')+' in `'+r.goal+'`'+(r.goals.length?' after '+r.goals.join(' '):'')+(r.note?' BOT '+r.note:''))}
  log('INFO '+name+' player sprints for the next goal: '+txt.join(' | '));
  if(stuck===3)log('INFO '+name+'.sprinting_for_the_next_goal: not judged, the bot could not walk this route');
  else if(routeInfo)log('INFO '+name+'.sprinting_for_the_next_goal (front-door sprint, an earned risk; the crawl-gap lines judge this beat): '+(isFinite(Math.min(...out))?'killed at '+n1(Math.min(...out))+' s':'alive'));
  else A(Math.min(...out)>=ROUTE,name+'.sprinting_for_the_next_goal_alive_after_'+ROUTE+'s',isFinite(Math.min(...out))?'killed at '+n1(Math.min(...out))+' s':'alive');
 }
 // ---- chapter 4: the 9 s timer (crossing flight over the truck) ----
 site('farm.ch4_timer.at_the_truck',()=>{startChapter(chapterIndex('harvest'));skipScenes();P.pos.z-=PASS_RADIUS+1;/* v18: it wakes once you set off from the truck */let n=0;while(C.state==='wait'&&n<600){tick();n++}if(C.state==='wait')throw Error('setup: creature never woke')},{stop:()=>chap().id!=='harvest'});
 // ---- chapter 4: alarm() on a part pickup ----
 function frontDoor(b){return doors.entries.find(d=>!d.low&&Math.abs(d.x-b.cx)<1.5&&Math.abs(d.z-(b.cz+b.d/2))<1.5)}
 const priorText={far:'roaming 70 m away',near:'roaming 30 m away',flyby:'in a flyby'};
 let moved=0,was=null,door=null;
 function pickup(id,prior='far',open=false){return()=>{
  playTo('harvest','parts');
  if(id==='correa'){if(!useItem(idItem('candado')))throw Error('setup: padlock key');skipScenes();calm()}
  const o=idItem(id);if(!standAtItem(o))throw Error('setup: '+id+' not in reach');const b=bAt(P.pos);if(!b)throw Error('setup: not inside a building');
  door=frontDoor(b);if(open){if(!door)throw Error('setup: no front door found');if(!door.open)doors.toggle(door,P);tick(45);if(!door.open)throw Error('setup: front door did not open');standAtItem(o)}
  if(prior==='flyby')wake('stalk');
  else{Object.assign(C,{state:'roam',y:0,fly:false,flyT:999,wait:0,timer:0});C.g.visible=true;const far=prior==='far';C.pos.set(clamp(P.pos.x+(P.pos.x>0?-1:1)*(far?70:0),-105,105),0,P.pos.z+(far?0:30));C.tgt=C.pos.clone()}
  was=C.pos.clone();press('KeyE');moved=flat(was,C.pos);skipScenes();
  if(!P.got[id])throw Error('setup: '+id+' was not picked up')}}
 for(const id of ['llaves','gasolina','correa']){
  srand(1);pickup(id)();const b=bAt(P.pos),fromDoor=flat(b.dOut,C.pos),doorClear=!blocked(b.dOut.x,b.dOut.z,C.pos.x,C.pos.z);
  log('INFO alarm on `'+id+'` in '+b.name+': creature was roaming at '+pt(was)+', put at '+pt(C.pos)+' (moved '+n1(moved)+' m in one frame), state '+C.state+', aware '+C.aware+', its target is '+n2(flat(C.tgt,P.pos))+' m from the player; the spot is '+n1(fromDoor)+' m from the front doorstep '+pt(b.dOut)+' with '+(doorClear?'a CLEAR line':'the line blocked'));
  A(!(doorClear&&fromDoor<DOOR_NEAR),'farm.ch4_alarm.'+id+'.not_put_in_front_of_the_door_the_player_leaves_by',n1(fromDoor)+' m from the doorstep, '+(doorClear?'clear line':'blocked'));
  srand(1);pickup(id,'far',true)();const so=sight();
  log('INFO alarm on `'+id+'` with the front door left open: '+sightText(so));
  site('farm.ch4_alarm.'+id,pickup(id),{stop:()=>parts()===3||chap().id!=='harvest',routeInfo:true});
 }
 // the way out the game intends: crouch through the crawl gap in the back wall (the creature cannot follow), then sprint on
 for(const id of ['llaves','gasolina','correa']){const out=[];
  for(const seed of [1,2,3]){srand(seed);pickup(id)();const b=bAt(P.pos),gx=b.cx+2.35,back=b.cz-b.d/2;let t=0,phase=0,outAt=null;forgetPaths();
   while(t<40&&!P.dead&&parts()<3){
    if(phase===0){if(!P.crouch)press('KeyC');if(flat(P.pos,{x:gx,z:back+.9})<.35)phase=1;else walkTo({x:gx,z:back+.9},false)}
    else if(phase===1){P.yaw=0;P.pitch=0;hold('KeyW',true);hold('ShiftLeft',false);if(P.pos.z<back-1.5){phase=2;outAt=t}}
    else{if(P.crouch)press('KeyC');bot('goals')}
    skipScenes();tick();t+=DT}
   stopKeys();if(P.crouch)press('KeyC');out.push({dead:P.dead,t,outAt})}
  log('INFO farm.ch4_alarm.'+id+' player crouches out through the crawl gap, then sprints for the next part: '+out.map(o=>(o.dead?'killed at '+n1(o.t)+' s':'alive at '+n1(o.t)+' s')+(o.outAt==null?' (never got out)':' (outside at '+n1(o.outAt)+' s)')).join(' | '));
  const first=Math.min(...out.map(o=>o.dead?o.t:Infinity));
  A(first>=ROUTE,'farm.ch4_alarm.'+id+'.leaving_by_the_crawl_gap_alive_after_'+ROUTE+'s',isFinite(first)?'killed at '+n1(first)+' s':'alive')}
 const jumps=[];for(const prior of ['far','flyby','near']){srand(1);pickup('llaves',prior)();jumps.push(moved);
  log('INFO alarm on `llaves`, creature '+priorText[prior]+' at '+pt(was)+': moved '+n1(moved)+' m in one frame to '+pt(C.pos))}
 A(jumps[0]<=JUMP_MAX,'farm.ch4_alarm.creature_walking_the_farm_keeps_its_position','roaming 70 m away: moved '+n1(jumps[0])+' m; in a flyby: '+n1(jumps[1])+' m; roaming 30 m away: '+n1(jumps[2])+' m');
 // ---- chapter 4: afterFinale() after the third part ----
 function finale(last){return()=>{
  playTo('harvest','parts');
  for(const id of ['candado','llaves','gasolina','correa'].filter(i=>i!==last).concat(last)){const o=idItem(id);if(!standAtItem(o))throw Error('setup: '+id+' not in reach');
   if(id===last){Object.assign(C,{state:'roam',y:0,fly:false,flyT:999,wait:0,timer:0});C.g.visible=true;C.pos.set(clamp(P.pos.x+(P.pos.x>0?-70:70),-105,105),0,P.pos.z);C.tgt=C.pos.clone()}else calm();
   press('KeyE');if(id!==last){skipScenes();calm()}}
  skipScenes();if(current()?.id!=='lie')throw Error('setup: expected goal lie, got '+current()?.id)}}
 for(const last of ['llaves','gasolina','correa'])site('farm.ch4_finale.last_part_'+last,finale(last),{stop:()=>chap().id!=='harvest'});
 // ---- chapter 3: goal `board` (creature:'stalk') starts when the radio call is made ----
 site('farm.ch3_goal_board.at_the_radio',()=>{playTo('house','call');if(!standAtItem(idItem('radio')))throw Error('setup: radio not in reach');calm();press('KeyE');for(let n=0;P.busy&&n<300;n++)tick();skipScenes();if(current()?.id!=='board')throw Error('setup: expected goal board, got '+current()?.id)},{stop:()=>chap().id!=='house',idleCap:120});
 // ---- chapter 5: the chapter starts with creature:'stalk' ----
 site('farm.ch5_start.at_the_truck',()=>{startChapter(chapterIndex('wings'));skipScenes();if(C.state==='wait')throw Error('setup: creature asleep')},{stop:()=>chap().id!=='wings'});
}catch(e){log("PROBE ERROR (no verdict can be drawn from this run): "+e.stack)}
log('probe ran '+((performance.now()-__probeStart)/1000).toFixed(1)+' s of wall time');
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
