// world S2: stuck spots, and walks or jumps that cross walls or leave the map (regression test for collide())
// Run: tests/probe.sh world-S2-stuck-spots-wall-clips   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
{
// ===== world sweep library (shared by the world-* probes; each probe file carries its own copy) =====
const lines=[];const log=t=>lines.push(t);
const ok=(c,n,v)=>log((c?'PASS ':'FAIL ')+n+' '+v);
const f2=v=>(+v).toFixed(2),xz=(x,z)=>'('+f2(x)+','+f2(z)+')';
// The collision sweep runs over 400,000 walks and jumps in one turn.
// Keep real movement and collisions without queuing all those sounds for one frame.
initAudio=()=>{};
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
// ===== explorer: real walks and real jumps from every reachable cell that touches something solid =====
// Finds (a) ways into another walk-component (squeezes, jumps, wall clips), (b) places the solver leaves the
// player overlapping colliders ("wedges"), and tests each wedge and each small pocket for a way back.
// Shortest walk between two cells in steps of a quarter metre, searched no further than `R` cells out (Infinity if not found).
const stamp=new Uint32Array(NN),dq=new Int32Array(NN),dd=new Float32Array(NN);let gen=0;
function walkDist(cr,a,b,R){
 gen++;let h=0,t=0;dq[t++]=a;stamp[a]=gen;dd[a]=0;const ai=a%NX,aj=(a/NX)|0;
 while(h<t){const k=dq[h++];if(k===b)return dd[k];
  for(const d of NB){if(!inGrid(k,d))continue;const m=k+d;if(!cr[m]||stamp[m]===gen)continue;
   if(Math.abs(m%NX-ai)>R||Math.abs(((m/NX)|0)-aj)>R)continue;stamp[m]=gen;dd[m]=dd[k]+(d===1||d===-1||d===NX||d===-NX?STEP:STEP*1.4142);dq[t++]=m}}
 return Infinity}
const DIRS=16,yawOf=a=>a*2*Math.PI/DIRS;
function explore(st,cr,comp,size,reach,opt={}){
 const dt=opt.dt||1/30,edges=new Map(),wedges=new Map(),tested=new Uint8Array(NN),keep=P.pos.clone(),stuckCells=[];let sims=0,again=true,cellsTried=0;
 const J=jumpables(),nearJ=(x,z)=>J.some(c=>x>c.x0-1.7&&x<c.x1+1.7&&z>c.z0-1.7&&z<c.z1+1.7);
 const land=(k,r,how,yaw)=>{
  const e=gi(r.x,r.z),b=cr[e]?e:snap(cr,r.x,r.z,2);
  if(b<0){const key=Math.round(r.x*10)+','+Math.round(r.z*10);if(!wedges.has(key))wedges.set(key,{x:r.x,z:r.z,from:[gx(k),gz(k)],yaw,how});return}
  if(comp[b]===comp[k]){
   // same component: still a clip if a full-height collider lies between start and end and the walk round is far longer
   const x=gx(k),z=gz(k),d=Math.hypot(r.x-x,r.z-z);if(d<.5||!blocked(x,z,r.x,r.z))return;
   const w=walkDist(cr,k,b,48);if(w<3*d+2)return;
   const key='clip '+Math.round(r.x)+','+Math.round(r.z);if(!edges.has(key))edges.set(key,{from:[x,z],yaw,how:how+' CLIP',to:[r.x,r.z],a:comp[k],b:comp[b],n:0,walk:w,straight:d});edges.get(key).n++;return}
  const key=comp[k]+'>'+comp[b]+' '+how;if(!edges.has(key))edges.set(key,{from:[gx(k),gz(k)],yaw,how,to:[r.x,r.z],a:comp[k],b:comp[b],n:0});edges.get(key).n++;
  if(!reach[b]){flood(cr,[b],reach);again=true}};
 while(again){again=false;
  for(let j=0;j<NX;j+=2)for(let i=0;i<NX;i+=2){const k=j*NX+i;if(!reach[k]||!st[k]||tested[k])continue;
   // only cells within half a metre of something solid can behave differently from open ground
   let solid=false;for(let b=-2;b<=2&&!solid;b++)for(let a=-2;a<=2;a++){const m=k+b*NX+a;if(m>=0&&m<NN&&!cr[m]){solid=true;break}}
   const x=gx(k),z=gz(k),jmp=nearJ(x,z);if(!(solid&&!opt.jumpsOnly)&&!jmp)continue;tested[k]=1;
   let far=0;
   for(let a=0;a<DIRS;a++){const yaw=yawOf(a);
    if(solid&&!opt.jumpsOnly)for(const mode of ['walk','sprint','crouch']){sims++;const r=simWalk(x,z,yaw,mode,Math.round((mode==='crouch'?.8:.5)/dt),dt);far=Math.max(far,Math.hypot(r.x-x,r.z-z));land(k,r,mode,yaw)}
    if(jmp)for(const sprint of [false,true]){sims++;land(k,simJump(x,z,yaw,sprint,dt),sprint?'sprint-jump':'walk-jump',yaw)}}
   // a cell is a stuck spot when half a second of walking, sprinting or crawling in any of 16 directions moves the player under 30 cm
   if(solid&&!opt.jumpsOnly){cellsTried++;if(far<.3)stuckCells.push([x,z,far])}}}
 P.pos.copy(keep);Object.assign(P,{airTime:0,altitude:0,vertical:0,land:0,stam:1,crouch:false});
 return {edges:[...edges.values()],wedges:[...wedges.values()],sims,stuckCells,cellsTried}}
// From an exact position: the furthest the player gets in 1.5 s walking, sprinting, crouching or jumping in 16 directions.
function escape(x,z,dt=1/30){
 let best=0,to=null;
 for(let a=0;a<DIRS;a++)for(const mode of ['walk','sprint','crouch','jump']){
  const r=mode==='jump'?simJump(x,z,yawOf(a),true,dt,Math.round(.7/dt)):simWalk(x,z,yawOf(a),mode,Math.round(1.5/dt),dt),d=Math.hypot(r.x-x,r.z-z);
  if(d>best){best=d;to=r}}
 return {best,to}}
// ===== S2: stuck spots and wall clips. Real pUpdate() walks, sprints, crawls and jumps in 16 directions from every reachable cell beside something solid. =====
(async()=>{
try{for(const id of ['harvest','drain','station']){
 // Let the browser service input and the test runner between the three large sweeps.
 await new Promise(done=>setTimeout(done,0));
 loadChapter(id);openDoors();chapterOver=true;const c=chap(),sp=spawnPoint(c),zone=Z.farm?'farm':id==='drain'?'crypt':'station';
 if(id==='drain'){Z.use('gate');rebuildZoneNav()}
 const st=standGrid(false),cr=standGrid(true),{comp,size}=components(cr),k0=snap(cr,sp.x,sp.z),main=comp[k0],reach=flood(cr,[k0]);
 if(id==='drain'){const s=Z.spawns.cellar;flood(cr,[snap(cr,s.x,s.z)],reach)}
 const r=explore(st,cr,comp,size,reach);
 const stuckW=[];for(const w of r.wedges){const e=escape(w.x,w.z);if(e.best<1)stuckW.push(`${xz(w.x,w.z)} (best ${f2(e.best)} m, entered by ${w.how} from ${xz(...w.from)})`)}
 ok(!r.stuckCells.length&&!stuckW.length,`${zone}: no spot the player can get into and cannot leave`,
  `${r.sims} real walks and jumps from ${r.cellsTried} cells beside something solid; cells that cannot move 30 cm: ${r.stuckCells.length}${r.stuckCells.length?' '+r.stuckCells.slice(0,6).map(c=>xz(c[0],c[1])).join(' '):''}; wedge positions between two colliders ${r.wedges.length}, of which cannot get 1 m away: ${stuckW.length}${stuckW.length?' '+stuckW.slice(0,6).join('; '):''}`);
 const group=list=>{const m=new Map();for(const e of list){const key=Math.round(e.to[0]/3)*3+','+Math.round(e.to[1]/3)*3;if(!m.has(key))m.set(key,{n:0,e});m.get(key).n+=e.n}return [...m.values()].map(({n,e})=>`${e.how.replace(' CLIP','')} from ${xz(...e.from)} yaw ${f2(e.yaw)} ends ${xz(...e.to)} (${n} variants${e.walk?`, ${f2(e.straight)} m straight, ${isFinite(e.walk)?f2(e.walk):'over 12'} m to walk round`:''})`)};
 const out=r.edges.filter(e=>e.b!==e.a),clip=r.edges.filter(e=>e.b===e.a);
 const o=group(out),cl=group(clip);
 ok(!out.length,`${zone}: no walk or jump carries the player out of the walkable area`,`${o.length} places${o.length?': '+o.slice(0,6).join('; '):''}`);
 ok(!clip.length,`${zone}: no walk or jump carries the player through a wall`,`${cl.length} places${cl.length?': '+cl.slice(0,6).join('; '):''}`);
}}catch(e){log('ERROR '+e.stack)}
done_();
})();
}
