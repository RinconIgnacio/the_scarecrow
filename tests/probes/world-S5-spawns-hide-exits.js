// world S5: spawn points, hide exits and creature start points: clear of colliders, facing something sensible
// Run: tests/probe.sh world-S5-spawns-hide-exits   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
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
// ===== S5: spawns, hide exits and creature start points: clear of colliders? facing what? =====
const fwd=yaw=>[-Math.sin(yaw),-Math.cos(yaw)];
function ray(x,z,yaw,low){const [fx,fz]=fwd(yaw);for(let d=.25;d<=60;d+=.25)if(blocked(x,z,x+fx*d,z+fz*d,low))return d;return Infinity}
function shove(x,z,r,asPlayer){const v=asPlayer?P.pos:new THREE.Vector3();const keep=P.pos.clone();v.set(x,0,z);collide(v,r);const d=Math.hypot(v.x-x,v.z-z);P.pos.copy(keep);return d}
const deg=a=>Math.round(a*180/Math.PI);
function bearing(x,z,yaw,tx,tz){const [fx,fz]=fwd(yaw),dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);return {off:deg(Math.acos(clamp((fx*dx+fz*dz)/d,-1,1))),d}}
function firstTarget(c){for(const g of c.goals){if(g.kind==='reach'){const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];return {name:g.id,x:p.x,z:p.z}}
  const o=inter.find(o=>g.kind==='exit'?o.kind==='exit':g.ids?o.id===g.ids[0]:o.id===(g.item||g.id));if(o)return {name:g.id,x:o.pos.x,z:o.pos.z}}return null}
try{
 for(const id of CAMPAIGN.map(c=>c.id)){
  loadChapter(id);const c=chap(),s=spawnPoint(c),yaw=s.yaw??0,t=firstTarget(c);
  const wall=ray(s.x,s.z,yaw,false),low=ray(s.x,s.z,yaw,true),push=shove(s.x,s.z,PR,true),b=t&&bearing(s.x,s.z,yaw,t.x,t.z);
  // what the player is looking at: nearest live item within 30 degrees of the view
  let seen=null;for(const o of inter){const q=bearing(s.x,s.z,yaw,o.pos.x,o.pos.z);if(q.off<=30&&q.d<wall&&(!seen||q.d<seen.d))seen={d:q.d,o}}
  ok(push<.005,`${id}: the chapter spawn is clear of colliders`,`${xz(s.x,s.z)} collide() moves a player placed there ${f2(push)} m`);
  ok(s.yaw!=null,`${id}: the chapter spawn names the way the player faces`,s.yaw==null?`spawn '${c.spawn}' has no yaw (it is the goal point Z.points.${c.spawn}, not a spawn), so the player faces yaw 0`:`yaw ${f2(yaw)}`);
  ok(low>=1.5,`${id}: nothing solid within 1.5 m in front of the spawn`,`first thing ahead at ${isFinite(low)?f2(low)+' m':'over 60 m'}${isFinite(wall)?', wall at '+f2(wall)+' m':''}`);
  log(`   ${id}: spawn ${xz(s.x,s.z)} yaw ${f2(yaw)}${s.yaw==null?' (none given: default 0)':''} collide push ${f2(push)} m; ahead: wall at ${isFinite(wall)?f2(wall)+' m':'none in 60 m'}, first low thing at ${isFinite(low)?f2(low)+' m':'none'}; `+
   `first goal '${t?.name}' is ${b?f2(b.d)+' m away, '+b.off+' deg off the view':'n/a'}; in view: ${seen?seen.o.kind+' '+seen.o.id+' at '+f2(seen.d)+' m':'no item'}`);
 }
 for(const [zid,z] of Object.entries(zones)){
  enterZone(zid);if(zid==='farm')doors.reset();
  for(const [name,s] of Object.entries(z.spawns||{})){const yaw=s.yaw??0;ok(shove(s.x,s.z,PR,true)<.005&&ray(s.x,s.z,yaw,true)>=1.2,`${zid}: spawn '${name}' is clear and not nose-to-wall`,`${xz(s.x,s.z)} yaw ${f2(yaw)} pushed ${f2(shove(s.x,s.z,PR,true))} m, first thing ahead ${f2(ray(s.x,s.z,yaw,true))} m`);log('   '+`${zid} spawn '${name}' ${xz(s.x,s.z)} yaw ${f2(yaw)}: push ${f2(shove(s.x,s.z,PR,true))} m, wall ahead ${f2(ray(s.x,s.z,yaw,false))} m, low ahead ${f2(ray(s.x,s.z,yaw,true))} m`)}
  for(const w of z.wards){const push=shove(w.front.x,w.front.z,PR,true),wall=ray(w.front.x,w.front.z,w.camYaw,false),low=ray(w.front.x,w.front.z,w.camYaw,true);
   // leaving sets P.pos=front and P.yaw=camYaw: is that looking out of the hide, away from it?
   const out=bearing(w.pos.x,w.pos.z,w.camYaw,w.front.x,w.front.z).off;
   ok(push<.005&&!walls[cellIndex(w.front.x,w.front.z)]&&out<1,`${zid}: leaving the hide at ${xz(w.pos.x,w.pos.z)} puts the player on clear floor, facing away from it`,`exit ${xz(w.front.x,w.front.z)} pushed ${f2(push)} m, nav cell ${walls[cellIndex(w.front.x,w.front.z)]?'wall':'free'}, facing ${out} deg off straight out, first thing ahead ${f2(low)} m`);
   log(`   ${zid} hide ${xz(w.pos.x,w.pos.z)} exit ${xz(w.front.x,w.front.z)} yaw ${f2(w.camYaw)}: push ${f2(push)} m, exit is ${out} deg off the hide's outward view, wall ahead ${f2(wall)} m, low ahead ${f2(low)} m, nav cell ${walls[cellIndex(w.front.x,w.front.z)]?'WALL':'free'}`)}
  if(z.creature){const s=z.creature.spawn;ok(shove(s.x,s.z,CR,false)<.005&&!walls[cellIndex(s.x,s.z)],`${zid}: the creature's spawn is clear of colliders and on its nav grid`,`${xz(s.x,s.z)} pushed ${f2(shove(s.x,s.z,CR,false))} m, nav cell ${walls[cellIndex(s.x,s.z)]?'wall':'free'}`);log('   '+`${zid} creature spawn ${xz(s.x,s.z)}: push at r .45 ${f2(shove(s.x,s.z,CR,false))} m, nav cell ${walls[cellIndex(s.x,s.z)]?'WALL':'free'}; roam points kept ${z.roam.length} of ${Object.keys(z.points).length+Object.keys(z.spawns).length}: dropped `+
   [...Object.entries(z.points),...Object.entries(z.spawns)].filter(([n,p])=>!z.roam.some(r=>r.x===p.x&&r.z===p.z)).map(([n])=>n).join(',' ))}
  if(zid==='farm')for(const b of blds){const x=b.dOut.x,zz=b.dOut.z+14;ok(shove(x,zz,CR,false)<.005&&!walls[cellIndex(x,zz)],`farm: the alarm() start outside ${b.name} is clear`,`${xz(x,zz)} pushed ${f2(shove(x,zz,CR,false))} m, nav ${walls[cellIndex(x,zz)]?'wall':'free'}`);log('   '+`farm alarm() start outside ${b.name} ${xz(x,zz)}: push at r .45 ${f2(shove(x,zz,CR,false))} m, nav ${walls[cellIndex(x,zz)]?'WALL':'free'}, corn ${cornAt(x,zz)}; dIn ${xz(b.dIn.x,b.dIn.z)} push ${f2(shove(b.dIn.x,b.dIn.z,CR,false))}, dOut ${xz(b.dOut.x,b.dOut.z)} push ${f2(shove(b.dOut.x,b.dOut.z,CR,false))}`)}
 }
}catch(e){log('ERROR '+e.stack)}
done_();
}
