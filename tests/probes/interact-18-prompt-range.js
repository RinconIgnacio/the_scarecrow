// Finding 18: pickups at your feet need a steep look down; clustered interactables fight for the prompt.
// The probe stands the player around every interactable of every chapter (teleport + the game's collide()),
// sets the view, runs one real frame() and reads the game's own `focus` (what the [E] prompt shows).
//   Part A  per item, alone (every other item switched off, as if already taken): from how far, at which
//           look angles and from which stance the prompt appears. Standing eye 1.62 m, crouched 1.0 m.
//           Look pitch is limited to the real ±1.4 rad (80°).
//   Part B  per pair of interactables (and each farm door against nearby items), all items live as at the
//           start of the chapter: every pose where both are eligible, and which one the game picks.
// The campaign is frozen (chapterOver=true) so teleporting cannot finish "reach" goals; nothing else is changed.
// Assertions state what the game SHOULD do, so they FAIL while the defect exists.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const f=(n,d=1)=>Number(n).toFixed(d),deg=r=>Math.round(r*180/Math.PI);
let frames=0;
// One real frame with the view at (yaw,pitch); returns what the game focused. frame() computes focus before
// it copies P.yaw/P.pitch to the camera, so the camera is turned here first (same result as ticking twice).
function see(yaw,pitch){P.yaw=yaw;P.pitch=pitch;camera.rotation.set(pitch,yaw,0);frame();frames++;return focus}
function stand(x,z){P.pos.set(x,0,z);collide(P.pos,.35);return Math.hypot(P.pos.x-x,P.pos.z-z)<1e-3}
function crouch(want){
 if(P.crouch!==want){P.pos.set(0,0,0);if(!Z.farm)P.pos.copy(Object.values(Z.spawns)[0]).setY(0),P.pos.set(P.pos.x,0,P.pos.z);key('keydown','KeyC');key('keyup','KeyC')}
 tick(45);if(P.crouch!==want||Math.abs(P.eye-(want?1:1.62))>.01)throw Error('stance did not settle: crouch='+P.crouch+' eye='+P.eye)
}
const aim=o=>{const h=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);return [h<1e-6?0:Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z),clamp(Math.atan2(o.pos.y-P.eye,h),-1.4,1.4)]};
// Largest t in [lo,hi] direction for which ok(t) still holds, knowing ok(lo) is true.
function edge(lo,hi,ok){if(ok(hi))return hi;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m}return lo}
const keyOf=o=>[o.zone||'farm',o.kind,o.id,f(o.pos.x,2),f(o.pos.z,2)].join('|');
const nameOf=o=>o.kind==='door'?`door(${o.name})`:`${o.kind}:${o.id}(${f(o.pos.x)},${f(o.pos.z)})`;
const HS=[0,.2,.4,.6,.8,1,1.2,1.4,1.6,1.8,2,2.2,2.4,2.6,2.8];
function start(i){P.tapes=[];startChapter(i);skipScenes();calm();chapterOver=true;tick(2)}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 // Sanity: the one-frame shortcut gives the same focus as two plain ticks.
 {start(chapterIndex('harvest'));const o=inter.find(o=>o.kind==='bat'&&o.pos.x===35);let same=0,n=0;
  for(const h of [.5,1.5,2.5])for(const p of [-1.2,-.6,0]){stand(o.pos.x,o.pos.z+h);const a=see(0,p);P.yaw=0;P.pitch=p;tick(2);n++;if(a===focus)same++}
  log(`sanity: single-frame view matches two ticks in ${same}/${n} samples`);if(same!==n)throw Error('view shortcut differs from the game loop')}

 // ================= Part A: each item on its own =================
 const doorsFocus=doors.focus;doors.focus=()=>null;   // alone means no door either
 log('PART A. One row per interactable. reach = furthest horizontal distance with a prompt when aimed straight at it;');
 log('  level = distances where the prompt shows with the camera level (pitch 0) facing it; near = at the closest standable');
 log('  distance, the least look-down that gives a prompt; bubble = distance inside which it prompts whatever you look at; yaw = half-width of the prompt cone at 1 m.');
 const done=new Map();let floorFail=0,floorN=0;
 for(let i=0;i<CAMPAIGN.length;i++){
  start(i);
  const todo=inter.filter(o=>!done.has(keyOf(o)));
  for(const o of todo){
   // Board spots are live only in the board goal (T4 change 6, boardStep sets them each frame): measure each there,
   // with the other five counted as boarded so it stays alone.
   // Every use spot answers only its current goal (play test 2 item 6), so each is measured in its goal too.
   const gb=(boards[o.id]||o.kind==='use')&&goalAt(o.id),skipped=gb?chap().goals.slice(0,chap().goals.indexOf(gb)).filter(g=>!P.done[g.id]):[],boarded=gb&&boards[o.id]?Object.keys(boards).filter(id=>id!==o.id&&!P.got[id]):[];
   for(const g of skipped)P.done[g.id]=1;for(const id of boarded)P.got[id]=1;
   const others=inter.filter(x=>x!==o&&x.on);for(const x of others)x.on=false;
   const wasOn=o.on;o.on=true;   // measured alone, as if its goal were current (items wait for their goal, T1 change 9)
   const res={};
   for(const st of ['stand','crouch']){
    crouch(st==='crouch');
    const r=res[st]={reach:null,level:[],bubble:null,near:null,yaw1:null,standable:[],tried:[],blockedDirs:0,dirs:0};
    for(const h of HS){
     let measured=false,any=false;
     for(let k=0;k<(h?8:1);k++){
      const a=k*Math.PI/4;if(!stand(o.pos.x+Math.sin(a)*h,o.pos.z+Math.cos(a)*h))continue;
      any=true;r.dirs++;
      if(blocked(P.pos.x,P.pos.z,o.pos.x,o.pos.z)){r.blockedDirs++;continue}
      if(measured)continue;measured=true;r.tried.push(h);
      const [yaw,pd]=aim(o);
      const D=see(yaw,pd)===o,L=see(yaw,0)===o,A=see(yaw+Math.PI,0)===o;
      if(D)r.reach=h;if(L)r.level.push(h);if(A)r.bubble=h;
      if(D&&(r.near===null||h===1)){
       const up=edge(pd,1.4,p=>see(yaw,p)===o),dn=edge(pd,-1.4,p=>see(yaw,p)===o);
       const half=edge(0,Math.PI,d=>see(yaw+d,pd)===o);
       if(r.near===null)r.near={h,up,dn};
       if(h===1)r.yaw1=half;
      }
     }
     if(any)r.standable.push(h);
    }
   }
   for(const x of others)x.on=true;o.on=wasOn;
   for(const g of skipped)delete P.done[g.id];for(const id of boarded)delete P.got[id];
   const row=r=>{
    if(r.reach===null)return 'NO PROMPT from any sampled spot'+(r.blockedDirs?` (${r.blockedDirs}/${r.dirs} spots blocked by a wall)`:'');
    const lv=r.level.length?`${f(r.level[0])}–${f(r.level.at(-1))} m`:'never';
    const need=r.near.up>=0?'level ok':`≥${deg(-r.near.up)}° down`;
    return `reach ${f(r.reach)} m; level ${lv}; near(${f(r.near.h)} m) ${need} [${deg(r.near.dn)}°…${deg(r.near.up)}°]; bubble ${r.bubble===null?'none':'≤'+f(r.bubble)+' m'}; yaw ${r.yaw1===null?'n/a':'±'+deg(r.yaw1)+'°'}`
   };
   const s=res.stand,c=res.crouch,label=`${CAMPAIGN[i].id}/${Z.id} ${o.kind}:${o.id} at (${f(o.pos.x)}, ${f(o.pos.y,2)}, ${f(o.pos.z)})`;
   log(`  ${label}\n      STAND  ${row(s)}\n      CROUCH ${row(c)}`);
   // SHOULD: from every standable distance up to 1 m (or the closest one, if none is that near) a level look at it shows the prompt.
   // only distances with a clear line to the item count (a spot behind a pew is not a look-angle problem)
   const closeH=s.tried.filter(h=>h<=Math.max(1,s.tried[0]??9)),miss=closeH.filter(h=>!s.level.includes(h));
   const ok=s.reach!==null&&closeH.length>0&&!miss.length;
   T(ok,`${label}: standing within 1 m and facing it, camera level, shows the prompt`,
    s.reach===null?'no prompt at all':`no prompt at ${miss.map(h=>f(h)).join(', ')||'-'} m; level look works only at ${s.level.length?f(s.level[0])+'–'+f(s.level.at(-1)):'no'} m; closest spot needs ${s.near.up>=0?'no tilt':deg(-s.near.up)+'° down'}; crouched: level ${c.level.length?f(c.level[0])+'–'+f(c.level.at(-1))+' m':'never'}, bubble ${c.bubble===null?'none':'≤'+f(c.bubble)+' m'}`);
   if(o.pos.y<.2&&['bat','tape','bottle','obj','padkey'].includes(o.kind)){floorN++;if(!ok)floorFail++}
   done.set(keyOf(o),res);
  }
 }
 log(`PART A SUMMARY: ${done.size} interactables measured; floor pickups (y < 0.2 m) failing the 1 m level-look test: ${floorFail}/${floorN}`);

 doors.focus=doorsFocus;
 // ================= Part B: pairs =================
 log('PART B. Pairs that can be eligible in the same pose (all items live as at chapter start). "between" = looking midway');
 log('  between the two; "at X" = crosshair exactly on X. A steal is counted only when X really was eligible: with the winner switched off the game picks X.');
 const pairs=new Map();
 for(let i=0;i<CAMPAIGN.length;i++){
  start(i);
  // The board spots are live only in the board goal (T4 change 6): pair them as they are then.
  if(CAMPAIGN[i].id==='house'){for(const g of chap().goals){if(g.id==='board')break;P.done[g.id]=1}tick(1)}
  const things=[...inter];
  if(Z.farm)for(const d of doors.entries)things.push(Object.assign(d,{name:(bAt(new THREE.Vector3(d.x,0,d.z+(d.low?1:-1)))?.name||'?')+(d.low?' hatch':' front'),isDoor:true}));
  for(let a=0;a<things.length;a++)for(let b=a+1;b<things.length;b++){
   const A=things[a],B=things[b];if(A.isDoor&&B.isDoor)continue;
   if(A.pos.distanceTo(B.pos)>=5.6)continue;
   const id=[A,B].map(o=>o.isDoor?'door|'+o.name:keyOf(o)).join(' <> ');
   if(pairs.has(id)){pairs.get(id).chapters.push(CAMPAIGN[i].id);continue}
   const rec={A,B,chapters:[CAMPAIGN[i].id],sep:A.pos.distanceTo(B.pos),poses:0,co:0,winA:0,winB:0,stealAB:0,stealBA:0,okA:0,okB:0,angAB:0,angBA:0,exAB:null,exBA:null};
   pairs.set(id,rec);
   const x0=Math.min(A.pos.x,B.pos.x)-2.8,x1=Math.max(A.pos.x,B.pos.x)+2.8,z0=Math.min(A.pos.z,B.pos.z)-2.8,z1=Math.max(A.pos.z,B.pos.z)+2.8;
   for(const st of [false,true]){
    crouch(st);
    for(let x=x0;x<=x1;x+=.3)for(let z=z0;z<=z1;z+=.3){
     if(Math.hypot(x-A.pos.x,z-A.pos.z)>2.8||Math.hypot(x-B.pos.x,z-B.pos.z)>2.8||!stand(x,z))continue;
     rec.poses++;
     const dir=o=>new THREE.Vector3(o.pos.x-P.pos.x,o.pos.y-P.eye,o.pos.z-P.pos.z).normalize();
     const ang=dir(A).angleTo(dir(B));
     // looking between them
     {const m=dir(A).add(dir(B)).normalize(),yaw=Math.atan2(-m.x,-m.z),pitch=clamp(Math.asin(clamp(m.y,-1,1)),-1.4,1.4);
      const f1=see(yaw,pitch);
      if((f1===A||f1===B)&&!f1.isDoor){const o=f1===A?B:A;f1.on=false;const f2=see(yaw,pitch);f1.on=true;if(f2===o){rec.co++;f1===A?rec.winA++:rec.winB++}}}
     // crosshair exactly on one of them
     for(const [t,u,ok,steal,angK,exK] of [[A,B,'okA','stealAB','angAB','exAB'],[B,A,'okB','stealBA','angBA','exBA']]){
      const [yaw,pitch]=aim(t);const f1=see(yaw,pitch);
      if(t.isDoor&&doors.focus()!==t)continue;                 // the door itself is not offering at this pose
      if(f1===t){rec[ok]++;continue}
      if(f1!==u||u.isDoor)continue;
      u.on=false;const f2=see(yaw,pitch);u.on=true;
      if(f2===t){rec[steal]++;if(ang>=rec[angK]){rec[angK]=ang;rec[exK]=`${st?'crouched':'standing'} at (${f(x,2)}, ${f(z,2)})`}}
     }
    }
   }
  }
 }
 let contested=0,stealing=0;
 for(const r of pairs.values()){
  if(!r.co&&!r.stealAB&&!r.stealBA)continue;contested++;
  const a=nameOf(r.A),b=nameOf(r.B),steals=r.stealAB+r.stealBA;if(steals)stealing++;
  log(`  [${[...new Set(r.chapters)].join(',')}] ${a} <> ${b}, ${f(r.sep,2)} m apart, ${r.poses} poses: between -> ${r.A.kind}:${r.A.id||''} wins ${r.winA}, ${r.B.kind}:${r.B.id||''} wins ${r.winB}`
   +` | at ${r.A.kind}:${r.A.id||''} -> other takes it ${r.stealAB}/${r.stealAB+r.okA}${r.stealAB?` (up to ${deg(r.angAB)}° off the crosshair, e.g. ${r.exAB})`:''}`
   +` | at ${r.B.kind}:${r.B.id||''} -> other takes it ${r.stealBA}/${r.stealBA+r.okB}${r.stealBA?` (up to ${deg(r.angBA)}° off, e.g. ${r.exBA})`:''}`);
  T(!steals,`${a} <> ${b}: the one under the crosshair gets the prompt`,`${steals} of ${steals+r.okA+r.okB} dead-centre poses went to the other one; worst ${deg(Math.max(r.angAB,r.angBA))}° off the crosshair`);
 }
 log(`PART B SUMMARY: ${pairs.size} pairs closer than 5.6 m checked; ${contested} can be eligible in the same pose; in ${stealing} the nearer one takes the prompt from the one under the crosshair. Frames run: ${frames}`);
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
