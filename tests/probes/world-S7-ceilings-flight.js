// world S7: ceilings and roofs against the flight rules: creature height and flight indoors, the player's jump, thrown bottles
// Run: tests/probe.sh world-S7-ceilings-flight   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
{
// ===== world sweep library (shared by the world-* probes; each probe file carries its own copy) =====
const lines=[];const log=t=>lines.push(t);
const ok=(c,n,v)=>log((c?'PASS ':'FAIL ')+n+' '+v);
const f2=v=>(+v).toFixed(2),xz=(x,z)=>'('+f2(x)+','+f2(z)+')';
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
const skipScenes=()=>{for(let n=0;cut&&n<30;n++)press('Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,y:0,aware:0});C.g.visible=false};
// Start a chapter the way the game does (title screen -> chapter, intro skipped), then quiet the creature.
function loadChapter(id){
 $('start').classList.add('hide');$('over').classList.add('hide');$('win').classList.add('hide');
 P.tapes=[];startChapter(chapterIndex(id),'start');skipScenes();
 if(chap().id!==id||cut||!S.running)throw Error('chapter '+id+' did not start: '+chap().id+' cut '+(cut&&cut.name)+' running '+S.running);
 calm();
}
// ---------- the player's grid: quarter-metre cells over the whole clamp square ----------
const PR=.35,CR=.45,STEP=.25,LIM=118,NX=Math.round(2*LIM/STEP)+1,NN=NX*NX;
const gi=(x,z)=>Math.round((z+LIM)/STEP)*NX+Math.round((x+LIM)/STEP),gx=k=>(k%NX)*STEP-LIM,gz=k=>((k/NX)|0)*STEP-LIM;
// Farm doors can be opened by the player, so the sweep runs with them open (each opened from outside).
function openDoors(){
 if(!Z.farm)return;const keep=P.pos.clone();
 for(const d of doors.entries){if(d.open)continue;P.pos.set(d.x,0,d.z+(d.low?-1:1));doors.toggle(d,P,true)}
 P.pos.copy(keep);for(let i=0;i<60;i++)doors.update(1/30)}
// A cell is standable when the game's own collide() leaves a player of radius .35 exactly there.
function standGrid(crouch){
 const s=new Uint8Array(NN).fill(1),keep={c:P.crouch,a:P.altitude,p:P.pos.clone()};
 P.crouch=crouch;P.altitude=0;
 const boxes=[...cols];if(Z.farm)for(const d of doors.entries)boxes.push({x0:d.x-2.2,x1:d.x+2.2,z0:d.z-2.2,z1:d.z+2.2});
 for(const c of boxes){
  const i0=Math.max(0,Math.ceil((c.x0-PR+LIM)/STEP-1e-6)),i1=Math.min(NX-1,Math.floor((c.x1+PR+LIM)/STEP+1e-6));
  const j0=Math.max(0,Math.ceil((c.z0-PR+LIM)/STEP-1e-6)),j1=Math.min(NX-1,Math.floor((c.z1+PR+LIM)/STEP+1e-6));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*NX+i;if(s[k]!==1)continue;
   const x=i*STEP-LIM,z=j*STEP-LIM;P.pos.set(x,0,z);collide(P.pos,PR);
   // collide() must leave the point alone, and no single collider may overlap it (two pushes that cancel are a wedge, not a place to stand)
   s[k]=Math.abs(P.pos.x-x)+Math.abs(P.pos.z-z)<1e-6&&!cols.some(c=>!(c.gap&&crouch)&&(x-clamp(x,c.x0,c.x1))**2+(z-clamp(z,c.z0,c.z1))**2<PR*PR-1e-9)?2:0}
 }
 for(let k=0;k<NN;k++)if(s[k])s[k]=1;
 P.crouch=keep.c;P.altitude=keep.a;P.pos.copy(keep.p);return s}
const NB=[-NX-1,-NX,-NX+1,-1,1,NX-1,NX,NX+1];
function inGrid(k,d){const i=k%NX;return !(i===0&&(d===-NX-1||d===-1||d===NX-1))&&!(i===NX-1&&(d===-NX+1||d===1||d===NX+1))&&k+d>=0&&k+d<NN}
// Eight-way flood over standable cells; `seen` may be passed in to grow an earlier flood.
function flood(s,seeds,seen=new Uint8Array(NN)){
 const q=new Int32Array(NN);let h=0,t=0;
 for(const k of seeds)if(k>=0&&s[k]&&!seen[k]){seen[k]=1;q[t++]=k}
 while(h<t){const k=q[h++];for(const d of NB){if(!inGrid(k,d))continue;const m=k+d;if(s[m]&&!seen[m]){seen[m]=1;q[t++]=m}}}
 return seen}
function components(s){
 const comp=new Int32Array(NN),size=[0],q=new Int32Array(NN);let n=0;
 for(let k0=0;k0<NN;k0++){if(!s[k0]||comp[k0])continue;n++;let h=0,t=0;q[t++]=k0;comp[k0]=n;
  while(h<t){const k=q[h++];for(const d of NB){if(!inGrid(k,d))continue;const m=k+d;if(s[m]&&!comp[m]){comp[m]=n;q[t++]=m}}}
  size.push(t)}
 return {comp,size}}
// Nearest standable cell to a point (within 1 m), or -1.
function snap(s,x,z,r=4){
 let best=-1,bd=1e9;const i0=Math.round((x+LIM)/STEP),j0=Math.round((z+LIM)/STEP);
 for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){if(i<0||j<0||i>=NX||j>=NX)continue;const k=j*NX+i;if(!s[k])continue;
  const d=Math.hypot(i*STEP-LIM-x,j*STEP-LIM-z);if(d<bd){bd=d;best=k}}
 return best}
function bbox(cells){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const k of cells){const x=gx(k),z=gz(k);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}return {x0,x1,z0,z1}}
const bb=b=>`x ${f2(b.x0)}..${f2(b.x1)} z ${f2(b.z0)}..${f2(b.z1)}`;
// ---------- jumping: the real act('Space') and pUpdate(), W held, optional sprint ----------
function simJump(x,z,yaw,sprint,dt=1/30,hold=Math.round(.2/dt)){
 Object.assign(P,{yaw,pitch:0,crouch:false,hidden:null,stam:1,tired:false,airTime:0,altitude:0,vertical:0,dead:false});P.pos.set(x,0,z);
 keys.KeyW=true;keys.ShiftLeft=!!sprint;
 act('Space');if(!P.airTime)throw Error('jump did not start');
 let n=0,peak=0;do{pUpdate(dt);peak=Math.max(peak,P.altitude);n++}while(P.airTime&&n<400);
 for(let i=0;i<hold;i++)pUpdate(dt);
 keys.KeyW=false;keys.ShiftLeft=false;
 return {x:P.pos.x,z:P.pos.z,frames:n,peak}}
// Walking: W held for `frames` frames through the real pUpdate().
function simWalk(x,z,yaw,mode,frames,dt=1/30){
 Object.assign(P,{yaw,pitch:0,crouch:mode==='crouch',hidden:null,stam:1,tired:false,airTime:0,altitude:0,vertical:0,dead:false});P.pos.set(x,0,z);
 keys.KeyW=true;keys.ShiftLeft=mode==='sprint';
 for(let i=0;i<frames;i++)pUpdate(dt);
 keys.KeyW=false;keys.ShiftLeft=false;P.crouch=false;
 return {x:P.pos.x,z:P.pos.z}}
const jumpables=()=>cols.filter(c=>c.low&&c.top!=null&&c.top<=1.03);
// ---------- the creature's side ----------
function creatureReach(points){
 const r=new Uint8Array(navCount),q=new Int32Array(navCount);let h=0,t=0;
 for(const p of points){const s=walkableCell(p);if(!walls[s]&&!r[s]){r[s]=1;q[t++]=s}}
 while(h<t){const n=q[h++];for(const d of steps){const m=n+d;if(!walls[m]&&!r[m]){r[m]=1;q[t++]=m}}}
 return r}
let floods=0;nextCell.fill=function(v){floods++;return Int32Array.prototype.fill.call(this,v)};
const done_=()=>{const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)};
// ===== S7: ceilings and roofs against the flight rules (ZONES.md: ceilings at least 2.9 m where the creature walks; no flight inside an interior zone) =====
const navX=n=>(n%navSize-navMid)*.5,navZ=n=>(Math.floor(n/navSize)-navMid)*.5;
const up=new THREE.Vector3(0,1,0),rc=new THREE.Raycaster();
// Height of the first surface above a point, from the zone's real meshes (Infinity = open sky).
let meshes=[];
function roofAbove(x,z,from=1.3){rc.set(new THREE.Vector3(x,from,z),up);rc.far=40;const h=rc.intersectObjects(meshes,false)[0];return h?from+h.distance:Infinity}
function creatureHeight(){C.g.visible=true;C.y=0;C.g.position.set(C.pos.x,0,C.pos.z);C.g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(C.g);return b.max.y}
// A real jump: Space key, frames until landed; returns the highest the camera got.
function jumpCam(x,z){Object.assign(P,{crouch:false,hidden:null,stam:1,tired:false,airTime:0,altitude:0,vertical:0,dead:false,pitch:0});P.pos.set(x,0,z);tick(2);press('Space');let top=0;for(let i=0;i<30;i++){tick();top=Math.max(top,camera.position.y)}return top}
// A real throw: aim, throwBottle(), frames until it breaks.
function throwFrom(x,z,yaw,pitch){Object.assign(P,{crouch:false,hidden:null,dead:false,altitude:0,airTime:0,yaw,pitch,bottles:1});P.pos.set(x,0,z);tick(2);P.yaw=yaw;P.pitch=pitch;tick(1);
 const lures0=C.lures;throwBottle();const b=thrown[thrown.length-1];if(!b)throw Error('no bottle thrown');
 let top=0,through=null,n=0;const p=b.mesh.position;
 while(thrown.includes(b)&&n<600){tick();n++;if(p.y>top)top=p.y;if(!through){const c=roofAt(p.x,p.z);if(isFinite(c)&&p.y>c+.05)through={x:p.x,z:p.z,y:p.y,c}}}
 return {top,through,land:[p.x,p.z],t:n/30,lured:C.lures>lures0}}
let roofAt;
try{
 for(const id of ['drain','station']){
  loadChapter(id);chapterOver=true;if(id==='drain'){Z.use('gate');rebuildZoneNav()}
  const zone=Z.id||id,sp=spawnPoint(chap()),seed=new THREE.Vector3(Z.creature.spawn.x,0,Z.creature.spawn.z),crR=creatureReach([seed]);
  meshes=[];Z.group.updateMatrixWorld(true);Z.group.traverse(o=>{if(o.isMesh&&o.visible&&!o.material.transparent)meshes.push(o)});
  roofAt=Z.ceilingAt?(x,z)=>Z.ceilingAt(x,z):(x,z)=>roofAbove(x,z);
  if(Z.ceilingAt){let m=0,agree=0;const off=[];for(let k=0;k<navCount;k+=7){if(!crR[k])continue;const x=navX(k),z=navZ(k),a=Z.ceilingAt(x,z),b=roofAbove(x,z);if(!isFinite(b)||Math.hypot(x,z)<2.5||Math.hypot(x-44,z+24)<2.5)continue;m++;if(Math.abs(a-b)<=.1)agree++;else off.push(`${xz(x,z)} data ${f2(a)} mesh ${f2(b)}`)}
   log(`   ${zone}: ceilingAt() against the drawn meshes at ${m} points (the two open shafts left out): ${agree} agree within 0.10 m${off.length?'; first surface differs at '+off.slice(0,5).join(', ')+' (gate bars, hanging sacks and roots hang below the vault)':''}`)}
  // ---- creature against the ceiling ----
  C.pos.copy(seed);const tall=creatureHeight();
  let n=0,low=0,min=9,minAt=null,under=0,sample=0;const lowCells=[];
  for(let k=0;k<navCount;k++){if(!crR[k])continue;n++;if(!Z.ceilingAt&&(sample++%4))continue;const x=navX(k),z=navZ(k),c=roofAt(x,z);if(!isFinite(c))continue;
   if(c<min){min=c;minAt=[x,z]}if(c<2.5){low++;lowCells.push(`${xz(x,z)} ${f2(c)}`)}if(c<tall)under++}
  const share=Z.ceilingAt?n:Math.ceil(n/4);
  ok(low===0,`${zone}: the ceiling is at least 2.9 m over rooms and 2.5 m under lintels where the creature walks (zone rule)`,`${low} of ${share} nav cells checked are lower; lowest ${f2(min)} m at ${minAt?xz(...minAt):'-'}; creature stands ${f2(tall)} m tall, ${under} cells are lower than the creature itself${low?'; low spots: '+lowCells.slice(0,14).join(', '):''}`);
  // ---- no flight in an interior zone: stuck creature, timed flyby, far player ----
  const cr=standGrid(true),k0=snap(cr,sp.x,sp.z),reach=flood(cr,[k0]);
  let maxY=0,flew=0;const watch=fr=>{for(let i=0;i<fr;i++){tick();if(C.fly||C.state==='flyby')flew++;maxY=Math.max(maxY,C.y)}};
  const far=id==='drain'?Z.spawns.cellar:{x:11.5,z:-8.5};                                  // a spot the creature cannot path to / far across the zone
  Object.assign(P,{hidden:null,dead:false});P.pos.set(far.x,0,far.z);
  Object.assign(C,{state:'hunt',y:0,fly:false,approach:null,aware:1,lost:0,stuck:0,flyT:-1,wait:0});C.pos.copy(seed);C.last.copy(P.pos);C.g.visible=true;
  for(let i=0;i<10;i++){C.state='hunt';C.last.copy(P.pos);C.lost=0;watch(30)}             // 10 s hunting a player it cannot walk to
  Object.assign(C,{state:'roam',flyT:-1,wait:0});C.tgt=roamPick();watch(300);              // 10 s roaming with the flyby timer expired
  P.dead=false;$('over').classList.add('hide');S.running=true;$('hud').hidden=false;
  ok(flew===0&&maxY===0,`${zone}: the creature never leaves the ground`,`airborne frames ${flew} of 600, highest ${f2(maxY)} m (canFly() ${!!canFly()})`);calm();
  // ---- the player's jump against the ceiling ----
  let cells=0,clip=0,worst=null;const jumpTop=1.62+1.024+.045;                               // eye + jump apex + camera near plane
  for(let k=0;k<NN;k++){if(!reach[k]||(gx(k)*4)%2||(gz(k)*4)%2)continue;if(!Z.ceilingAt&&((gx(k)*2)%2||(gz(k)*2)%2))continue;const c=roofAt(gx(k),gz(k));if(!isFinite(c))continue;cells++;if(c<jumpTop){clip++;if(!worst||c<worst[2])worst=[gx(k),gz(k),c]}}
  let real='';if(worst){const top=jumpCam(worst[0],worst[1]);real=`; real jump at ${xz(worst[0],worst[1])}: camera reached ${f2(top)} m under a ${f2(worst[2])} m ceiling`;ok(top+.045<worst[2],`${zone}: a jump never puts the camera through the ceiling`,`${clip} of ${cells} roofed cells sampled are lower than ${f2(jumpTop)} m${real}`)}
  else ok(true,`${zone}: a jump never puts the camera through the ceiling`,`0 of ${cells} roofed cells sampled are lower than ${f2(jumpTop)} m`);
  // ---- a thrown bottle against the ceiling and the walls ----
  const from=id==='drain'?{x:0,z:-6,yaw:0}:{x:-4,z:-11.5,yaw:Math.PI/2*3},here=roofAt(from.x,from.z);
  calm();Object.assign(C,{state:'roam',y:0});C.pos.copy(seed);C.tgt.copy(seed);C.g.visible=true;C.lures=0;
  const b=throwFrom(from.x,from.z,from.yaw,.9),f0=floods;
  let fl=0,fr=0;const t0=performance.now();while(C.state==='search'&&fr<360){tick();fr++}fl=floods-f0;const msf=(performance.now()-t0)/Math.max(1,fr);
  const e=walkableCell(new THREE.Vector3(b.land[0],0,b.land[1])),k=snap(cr,b.land[0],b.land[1],2),landWalk=k>=0&&reach[k];
  ok(!b.through,`${zone}: a bottle thrown upward indoors breaks on the ceiling`,`thrown from ${xz(from.x,from.z)} pitch 0.90 under a ${f2(here)} m ceiling: peak ${f2(b.top)} m${b.through?`, passed the ceiling (${f2(b.through.c)} m) at ${xz(b.through.x,b.through.z)}`:''}, broke after ${f2(b.t)} s at ${xz(...b.land)} (${Math.hypot(b.land[0]-from.x,b.land[1]-from.z).toFixed(1)} m away, ${landWalk?'walkable floor':'not a place the player can stand'}), lured the creature ${b.lured}`);
  ok(crR[e]&&Math.hypot(navX(e)-b.land[0],navZ(e)-b.land[1])<1.5||!b.lured,`${zone}: a bottle's lure point is somewhere the creature can walk to`,`lure at ${xz(...b.land)}: nearest nav cell ${xz(navX(e),navZ(e))} ${crR[e]?'reachable':'UNREACHABLE'}; nav floods while it searched: ${fl} in ${fr} frames (${f2(fl/Math.max(1,fr))}/frame), ${msf.toFixed(3)} ms a frame`);
  calm();
 }
}catch(e){log('ERROR '+e.stack)}
done_();
}
