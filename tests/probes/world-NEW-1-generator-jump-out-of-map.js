// world NEW-1: jumping at the shed generator (station, chapters 6 and 7) throws the player through the wall and the fence, out of the map
// Run: tests/probe.sh world-NEW-1-generator-jump-out-of-map   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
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
// NEW-1: jumping onto the generator in the shed throws the player through the shed's back wall and the alley fence, out of the map.
// Real handlers only: startChapter() + skipped intro, keydown/keyup events, frame() at 1/30 s.
try{
 const inside=()=>P.pos.x>Z.bounds.x0&&P.pos.x<Z.bounds.x1&&P.pos.z>-35.9&&P.pos.z<Z.bounds.z1; // the alley fence stands at z=-36
 const FENCE=-36;
 // 1. Chapter 7, straight from its spawn (which faces the generator from 1.5 m): hold W, tap Space after n frames.
 const out7=[];
 for(let n=0;n<=12;n+=2){
  loadChapter('bell');chapterOver=true;                        // creature quiet, goals frozen: only movement is under test
  const s0=xz(P.pos.x,P.pos.z)+' yaw '+f2(P.yaw);
  press('KeyW');tick(n);press('Space');tick(40);release('KeyW');tick(5);
  out7.push({n,z:P.pos.z,x:P.pos.x,s0});
 }
 const thrown=out7.filter(o=>o.z<FENCE);
 ok(!thrown.length,'bell: W + Space from the chapter spawn keeps the player inside the alley fence (z > -36)',
  `spawn ${out7[0].s0}; thrown out in ${thrown.length}/${out7.length} timings: `+out7.map(o=>`jump after ${o.n} frames -> ${xz(o.x,o.z)}`).join('; '));
 // 2. Chapter 6, where two hold-goals and a 45 s survive goal keep the player at the generator: walk along the back wall and jump.
 const run=(x,z,yaw,sprint)=>{loadChapter('station');chapterOver=true;P.pos.set(x,0,z);P.yaw=yaw;tick(2);
  if(sprint)press('ShiftLeft');press('KeyW');press('Space');tick(40);release('KeyW');release('ShiftLeft');tick(5);return [P.pos.x,P.pos.z]};
 const a=run(-1.5,-35,3*Math.PI/2,false),b=run(-2,-35,5.5,true),c=run(1.5,-35,Math.PI/2,false),d=run(0,-33.3,0,true);
 ok(a[1]>FENCE,'station: walking jump along the shed back wall over the generator stays in the shed',`from (-1.50,-35.00) heading +x ends ${xz(...a)}`);
 ok(c[1]>FENCE,'station: same jump from the other side stays in the shed',`from (1.50,-35.00) heading -x ends ${xz(...c)}`);
 ok(b[1]>FENCE,'station: sprint jump across the generator stays in the shed',`from (-2.00,-35.00) yaw 5.50 ends ${xz(...b)}`);
 ok(d[1]>FENCE,'station: sprint jump straight at the generator from the door side stays in the shed',`from (0.00,-33.30) yaw 0 ends ${xz(...d)}`);
 // 3. Once outside there is no way back: walk, sprint, crouch and jump in 16 directions from where the player landed, and flood the walk grid.
 run(-1.5,-35,3*Math.PI/2,false);const ox=P.pos.x,oz=P.pos.z;
 const cr=standGrid(true),{comp,size}=components(cr),sp=Z.spawns.arrival,main=comp[snap(cr,sp.x,sp.z)],here=comp[snap(cr,ox,oz)];
 let back=0;for(let a=0;a<16;a++)for(const mode of ['walk','sprint','crouch']){const r=simWalk(ox,oz,a*Math.PI/8,mode,300);const k=snap(cr,r.x,r.z);if(k>=0&&comp[k]===main)back++}
 ok(here===main||back>0,'station: a player thrown outside can walk back in',`landed ${xz(ox,oz)} in walk-component ${here} (${(size[here]*STEP*STEP).toFixed(0)} m2, the field outside the fences), main area is component ${main}; ${back}/48 ten-second walks returned`);
 // 4. What the game does next, creature live (Chapter 7 as shipped): the hunt cannot reach the player and the chapter cannot go on.
 P.tapes=[];startChapter(chapterIndex('bell'),'start');skipScenes();
 press('KeyW');tick(2);press('Space');tick(40);release('KeyW');
 const f0=floods;let frames=0,minD=1e9,t0=performance.now();
 for(;frames<900&&!P.dead;frames++){tick();minD=Math.min(minD,Math.hypot(C.pos.x-P.pos.x,C.pos.z-P.pos.z))}
 const ms=(performance.now()-t0)/frames;
 ok(P.dead||P.pos.z>FENCE,'bell: with the creature hunting, a player who jumped at the generator is still in play after 30 s',
  `player ${xz(P.pos.x,P.pos.z)} alive ${!P.dead} after ${f2(frames/30)} s, creature ${xz(C.pos.x,C.pos.z)} state ${C.state}, closest ${f2(minD)} m, nav floods ${f2((floods-f0)/frames)}/frame, goal still '${current()?.id}', frame ${ms.toFixed(2)} ms`);
}catch(e){log('ERROR '+e.stack)}
done_();
}
