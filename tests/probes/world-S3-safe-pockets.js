// world S3: safe pockets the creature cannot touch, per zone, and whether they trigger finding 27's nav re-flood
// Run: tests/probe.sh world-S3-safe-pockets   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
// Flaky: "farm: random wall-side spots ... are all caught" depends on the game's unseeded Math.random (creature
// search and roam), so a spot near the edge survives in some runs: 4 PASS / 11 FAIL in every full suite run, 3 / 12 in
// 3 of 4 runs alone. Judge a fix by the other lines, or by several runs of this one.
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
// ===== safe pockets: places the player can stand where the creature, following its own nav rules, cannot touch them =====
const navX=n=>(n%navSize-navMid)*.5,navZ=n=>(Math.floor(n/navSize)-navMid)*.5;
// The creature's last step, as nav() plays it: it paths to walkableCell(player), then walks straight at the player
// with its own collision (radius .45, nothing skipped). A cell is a candidate when that approach never gets a touch
// (closer than 1.4 m with nothing solid between, low furniture included), or when the target cell is one it cannot reach.
const probeV=new THREE.Vector3();
function approachTouches(px,pz,crR){
 const e=walkableCell(probeV.set(px,0,pz));if(!crR[e])return {touch:false,unreachable:true,e};
 const c=new THREE.Vector3(navX(e),0,navZ(e));
 for(let i=0;i<60;i++){
  const dx=px-c.x,dz=pz-c.z,d=Math.hypot(dx,dz);
  if(d<1.4&&!blocked(px,pz,c.x,c.z,true))return {touch:true,e};
  if(d<.05)break;const st=Math.min(d,.17);c.x+=dx/d*st;c.z+=dz/d*st;collide(c,CR)}
 return {touch:false,e,stop:[c.x,c.z]}}
function pocketCandidates(reach,crR,st){
 const cand=new Uint8Array(NN),keep={c:P.crouch};
 for(let k=0;k<NN;k++){if(!reach[k])continue;const x=gx(k),z=gz(k),n=cellIndex(x,z);
  if(crR[n]&&!walls[n])continue;                 // the creature can stand on the player's own cell
  P.crouch=!st[k];                                // cells only a crouched player fits (crawl gaps)
  if(!approachTouches(x,z,crR).touch)cand[k]=1}
 P.crouch=keep.c;
 const seen=new Uint8Array(NN),clusters=[];
 for(let k0=0;k0<NN;k0++){if(!cand[k0]||seen[k0])continue;const cells=[k0];seen[k0]=1;
  for(let h=0;h<cells.length;h++){const k=cells[h];for(const d of NB){if(!inGrid(k,d))continue;const m=k+d;if(cand[m]&&!seen[m]){seen[m]=1;cells.push(m)}}}
  clusters.push(cells)}
 return clusters}
function navGap(x,z,crR){let best=9;const ci=Math.round(x*2),cj=Math.round(z*2);
 for(let b=-12;b<=12;b++)for(let a=-12;a<=12;a++){const m=(cj+b+navMid)*navSize+ci+a+navMid;if(m>=0&&m<navCount&&crR[m])best=Math.min(best,Math.hypot((ci+a)*.5-x,(cj+b)*.5-z))}return best}
// A hunt through the real frame(). mode 'persistent': the creature never loses the player (C.last refreshed while it hunts, and it
// re-hunts whenever it drops back to roaming); mode 'natural': it starts hunting with the player's position and is left alone.
function hunt(px,pz,from,secs,opt={}){
 const dt=1/30;Object.assign(P,{crouch:!!opt.crouch,hidden:null,dead:false,moving:false,sprint:false,raised:true,airTime:0,altitude:0,vertical:0});P.pos.set(px,0,pz);
 // Doors start shut; a crouched player in a crawl hatch has opened it by crawling in (collide() does that), then sits still.
 if(Z.farm){doors.reset();if(opt.crouch){for(let i=0;i<40;i++){P.pos.set(px,0,pz);collide(P.pos,PR);doors.update(dt)}P.pos.set(px,0,pz);collide(P.pos,PR)}}
 const moved=Math.hypot(P.pos.x-px,P.pos.z-pz);
 Object.assign(C,{state:'hunt',y:0,fly:false,approach:null,aware:1,lost:0,stuck:0,sawHide:false,check:null,wait:0,flyT:1e9,search:0,yaw:Math.atan2(px-from.x,pz-from.z)});
 C.pos.set(from.x,0,from.z);C.last.copy(P.pos);C.tgt.copy(P.pos);C.pp.copy(P.pos);C.pv.set(0,0,0);C.g.visible=true;
 let minD=1e9,saw=0,flew=0,f0=floods,frames=0,ms=0,worst=0,gaveUp=0,still=0;const mark=C.pos.clone();
 for(;frames<secs/dt&&!P.dead;frames++){
  if(opt.mode!=='natural'){if(C.state==='roam'||C.state==='wait'){C.state='hunt';C.aware=1}if(C.state==='hunt'){C.last.copy(P.pos);C.lost=0}}
  else if(!gaveUp&&C.state==='roam')gaveUp=frames*dt;
  if(sees())saw++;const t=performance.now();frame();const e=performance.now()-t;ms+=e;worst=Math.max(worst,e);
  if(C.fly)flew++;if(C.y<1.2)minD=Math.min(minD,Math.hypot(C.pos.x-P.pos.x,C.pos.z-P.pos.z));
  if(frames===Math.round(secs/dt)-300)mark.copy(C.pos)}
 const res={moved,dead:P.dead,t:frames*dt,minD,saw,flew,frames,floods:floods-f0,ms:ms/frames,worst,end:[C.pos.x,C.pos.z],state:C.state,gaveUp,drift:mark.distanceTo(C.pos)};
 P.dead=false;P.crouch=false;P.hidden=null;$('hud').hidden=false;$('over').classList.add('hide');S.running=true;calm();if(Z.farm)doors.reset();return res}
// Creature start points: the nearest reachable nav cell 6-9 m away in each of four quadrants.
function startsAround(x,z,crR){const out=[];
 for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1]]){let best=null,bd=1e9;
  for(let b=-20;b<=20;b++)for(let a=-20;a<=20;a++){const cx=Math.round(x*2+a)*.5,cz=Math.round(z*2+b)*.5,n=cellIndex(cx,cz);if(n<0||n>=navCount||!crR[n])continue;
   const dx=cx-x,dz=cz-z,d=Math.hypot(dx,dz);if(d<6||d>9||(dx*sx+dz*sz)/d<.7)continue;if(d<bd){bd=d;best={x:cx,z:cz}}}
  if(best)out.push(best)}
 return out}
// ===== S3: safe pockets. Sweep each zone for places a player can stand where a creature that knows where they are never gets a touch. =====
try{for(const id of ['harvest','drain','station']){
 loadChapter(id);chapterOver=true;const c=chap(),sp=spawnPoint(c),zone=Z.farm?'farm':id==='drain'?'crypt':'station';
 if(id==='drain'){Z.use('gate');rebuildZoneNav()}
 openDoors();const st=standGrid(false),cr=standGrid(true),k0=snap(cr,sp.x,sp.z),reach=flood(cr,[k0]);
 if(id==='drain'){const s=Z.spawns.cellar;flood(cr,[snap(cr,s.x,s.z)],reach)}
 const seeds=Z.farm?[V3([.4,0,46])]:[V3([Z.creature.spawn.x,0,Z.creature.spawn.z])],crR=creatureReach(seeds);
 const cl=pocketCandidates(reach,crR,st);cl.sort((a,b)=>b.length-a.length);
 const isCand=new Uint8Array(NN);for(const cells of cl)for(const k of cells)isCand[k]=1;
 if(Z.farm)doors.reset();
 // the open-ground baseline: how fast it kills when nothing is in the way
 {const s=startsAround(sp.x,sp.z,crR)[0]||seeds[0],r=hunt(sp.x,sp.z,s,30);log(`${zone}: baseline, player in the open at ${xz(sp.x,sp.z)}: ${r.dead?'caught after '+f2(r.t)+' s':'NOT caught'}; nav floods ${f2(r.floods/r.frames)}/frame, frame ${r.ms.toFixed(3)} ms`)}
 let safeN=0;
 for(const cells of cl){let rep=cells[0],bg=-1;for(const k of cells){const g=navGap(gx(k),gz(k),crR);if(g>bg){bg=g;rep=k}}
  const x=gx(rep),z=gz(rep),crouch=!st[rep];let starts=startsAround(x,z,crR);const b=Z.farm&&blds.find(b=>Math.abs(x-b.cx)<=b.w/2+.2&&Math.abs(z-b.cz)<=b.d/2+.2);
  if(b)starts=[{x:b.dIn.x,z:b.dIn.z},{x:b.dOut.x,z:b.dOut.z+3},...starts.slice(0,2)];if(!starts.length)starts=[seeds[0]];
  P.crouch=crouch;const a=approachTouches(x,z,crR);P.crouch=false;
  const tx=navX(a.e),tz=navZ(a.e),kind=a.unreachable?'no nav cell it can reach within 2.5 m':crouch?'crawl hatch':blocked(x,z,tx,tz)?'its nav target is on the far side of a wall':'behind low furniture, nook not on its nav grid';
  let safe=0,minD=9,seen=0,fl=0,ms=0,ends=[];
  for(const s of starts){const r=hunt(x,z,s,60,{crouch});if(!r.dead){safe++;minD=Math.min(minD,r.minD);seen=Math.max(seen,r.saw/r.frames);fl=Math.max(fl,r.floods/r.frames);ms=Math.max(ms,r.ms);ends.push(xz(...r.end))}}
  const nat=hunt(x,z,starts[0],90,{crouch,mode:'natural'});
  const where=`${cells.length} cells ${bb(bbox(cells))}, player at ${xz(x,z)}${crouch?' crouched':''}`;
  const sealed=id==='drain'&&a.unreachable;
  if(sealed){log(`${zone}: ${where}: the sealed cellar (by design the creature cannot follow); closest ${f2(minD)} m`);
   ok(fl<.5,`${zone}: hunting a player it cannot path to does not re-flood the nav grid every frame (finding 27)`,`${f2(fl)} floods/frame, frame ${ms.toFixed(3)} ms`);continue}
  if(safe===starts.length)safeN++;
  ok(safe===0,`${zone}: a player at ${xz(x,z)}${crouch?' crouched':''} is caught by a creature that knows where they are`,
   `${where}; ${kind} (nav target ${xz(tx,tz)}); survived ${safe} of ${starts.length} 60 s hunts${safe?`, closest ${f2(minD)} m, in its sight up to ${Math.round(seen*100)}% of frames, it ended at ${ends.join(' ')}, nav floods ${f2(fl)}/frame`:''}; left alone it ${nat.dead?'catches them after '+f2(nat.t)+' s':nat.gaveUp?'gives up after '+f2(nat.gaveUp)+' s':'stays hunting for 90 s without a touch'}`)}
 if(!cl.length)ok(true,`${zone}: no safe spot found by the sweep`,'0 candidate cells');
 // false-negative check: random reachable cells beside something solid that the sweep did NOT flag must all be caught
 // (inside +-105 only: the ring beyond it is world-NEW-3's subject)
 let seed=12345;const rand=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
 const near=[];for(let k=0;k<NN;k++){if(!reach[k]||!st[k]||isCand[k]||Math.abs(gx(k))>104||Math.abs(gz(k))>104)continue;let solid=false;for(const d of NB){const m=k+d;if(inGrid(k,d)&&!cr[m]){solid=true;break}}if(solid)near.push(k)}
 let tried=0;const survived=[];
 for(let n=0;n<200&&near.length;n++){const k=near[Math.floor(rand()*near.length)],x=gx(k),z=gz(k);const starts=startsAround(x,z,crR);if(!starts.length)continue;
  const s=starts[Math.floor(rand()*starts.length)],r=hunt(x,z,s,45);tried++;if(!r.dead)survived.push(`${xz(x,z)} from ${xz(s.x,s.z)} closest ${f2(r.minD)}`)}
 ok(!survived.length,`${zone}: random wall-side spots the sweep did not flag are all caught`,`${tried} spots hunted 45 s each, ${survived.length} survived${survived.length?': '+survived.slice(0,8).join('; '):''}`);
}}catch(e){log('ERROR '+e.stack)}
done_();
}
