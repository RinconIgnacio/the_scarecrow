// world NEW-3: beyond +-105 m on the farm the hunting creature freezes when a tree breaks its sight line (predict() clamp)
// Run: tests/probe.sh world-NEW-3-edge-ring-creature-freeze   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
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
// NEW-3: the farm's outer ring. Fixed by the edge fence (the player stops at +-105 m). Before it the player could walk to +-118 m but the creature's predicted position is clamped to +-105 m (predict()),
// so when a tree trunk breaks its line of sight for one frame it turns back toward the clamp line, sees the player again, turns again... and freezes.
// Real frame() hunts, creature left alone after being told where the player is (natural mode). Tree positions are random per page load, so the probe samples the ring.
try{loadChapter('harvest');chapterOver=true;const sp=spawnPoint(chap());
 const st=standGrid(false),k0=snap(st,sp.x,sp.z),reach=flood(st,[k0]),crR=creatureReach([V3([.4,0,46])]);
 const navXY=e=>({x:(e%navSize-navMid)*.5,z:(Math.floor(e/navSize)-navMid)*.5});
 for(const [a,b] of [[90,105],[105,118.1]]){let n=0;const safe=[],frozen=[];
  for(let k=0;k<NN;k++){if(!reach[k])continue;const x=gx(k),z=gz(k),m=Math.max(Math.abs(x),Math.abs(z));if(m<a||m>=b)continue;
   if((Math.round(x*4)%12)||(Math.round(z*4)%12))continue;                                  // every 3 m
   const d=Math.hypot(x,z),e=walkableCell(V3([x-x/d*9,0,z-z/d*9]));if(!crR[e])continue;const s=navXY(e);   // creature starts 9 m further in, facing the player
   const r=hunt(x,z,s,40,{mode:'natural'});n++;
   if(!r.dead){safe.push(`${xz(x,z)} closest ${f2(r.minD)} m, in sight ${Math.round(100*r.saw/r.frames)}% of frames, ended ${xz(...r.end)} still '${r.state}', moved ${f2(r.drift)} m in the last 10 s, nav floods ${f2(r.floods/r.frames)}/frame`);if(r.state==='hunt'&&r.drift<.5)frozen.push(k)}}
  ok(!safe.length,`farm: a player standing ${a}-${Math.floor(b)} m out is caught by a creature that starts 9 m away knowing where they are`,
   `${n} spots hunted 40 s each, ${safe.length} survived, ${frozen.length} with the creature frozen in 'hunt'${safe.length?': '+safe.slice(0,5).join('; '):''}`)}
 // predict() itself: last known position of a player at the edge (the farthest a player stands, world-S4)
 Object.assign(P,{hidden:null,dead:false});P.pos.set(40,0,105);C.last.copy(P.pos);C.pv.set(0,0,0);predict();
 ok(C.last.distanceTo(P.pos)<.01,'farm: predict() keeps the last known position of a standing player where the player is',`player ${xz(P.pos.x,P.pos.z)}, predicted ${xz(C.last.x,C.last.z)} (${f2(C.last.distanceTo(P.pos))} m off)`);
 calm();
}catch(e){log('ERROR '+e.stack)}
done_();
}
