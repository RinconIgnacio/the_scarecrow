// world S1: every goal, item, hide and exit of every chapter is reachable from the chapter spawn, in goal order
// Run: tests/probe.sh world-S1-reachability   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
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
// ===== reachability: every goal spot, item, hide and exit of each chapter, in goal order =====
const EYE=1.62,EYEC=1.0;
// Can the game's focus rule (frame(): 3-D distance from the eye < 2.8 and no full-height collider between) pick `o` from a reachable cell?
function canUse(o,W,st){
 let res=null;const n=Math.ceil(2.8/STEP),i0=Math.round((o.pos.x+LIM)/STEP),j0=Math.round((o.pos.z+LIM)/STEP);
 for(let j=j0-n;j<=j0+n;j++)for(let i=i0-n;i<=i0+n;i++){if(i<0||j<0||i>=NX||j>=NX)continue;const k=j*NX+i;if(!W[k])continue;
  const x=gx(k),z=gz(k),h=Math.hypot(x-o.pos.x,z-o.pos.z);
  for(const eye of st[k]?[EYE,EYEC]:[EYEC]){const d=Math.hypot(h,eye-o.pos.y);if(d>=2.8||blocked(x,z,o.pos.x,o.pos.z))continue;
   if(eye===EYE)return {how:'standing',x,z,d};if(!res)res={how:'crouched only',x,z,d}}}
 return res}
function canReach(p,r,W){const n=Math.ceil(r/STEP),i0=Math.round((p.x+LIM)/STEP),j0=Math.round((p.z+LIM)/STEP);
 for(let j=j0-n;j<=j0+n;j++)for(let i=i0-n;i<=i0+n;i++){if(i<0||j<0||i>=NX||j>=NX)continue;const k=j*NX+i;if(W[k]&&Math.hypot(gx(k)-p.x,gz(k)-p.z)<r)return true}return false}
function goalTargets(g){
 if(g.choices)return Object.keys(g.choices).map(id=>({name:id,o:itemFor(id)}));
 if(g.kind==='reach'){const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];return [{name:g.id,p,r:g.r||p.r||2}]}
 if(g.kind==='collect')return g.ids.map(id=>({name:g.id+':'+id,o:inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id)}));
 if(g.kind==='exit')return [{name:g.id,o:inter.find(o=>o.kind==='exit'&&(!g.item||o.id===g.item))}];
 if(g.kind==='wait'||g.kind==='survive')return [];
 return [{name:g.id,o:inter.find(o=>o.id===(g.item||g.id))}]}
function reachChapter(id){
 loadChapter(id);openDoors();const c=chap(),sp=spawnPoint(c);
 let st=standGrid(false),cr=standGrid(true),seeds=[snap(cr,sp.x,sp.z)],W=flood(cr,seeds);
 const Wany=new Uint8Array(NN),merge=()=>{for(let k=0;k<NN;k++)if(W[k])Wany[k]=1};merge();
 const test=t=>t.p?canReach(t.p,t.r,W):t.o?!!canUse(t.o,W,st):false;
 const all=c.goals.flatMap(goalTargets),first=new Map(all.map(t=>[t.name,test(t)]));
 let bad=0,stage=0;const notes=[];
 for(const g of c.goals){
  for(const t of goalTargets(g)){
   if(!t.p&&!t.o){bad++;notes.push(`${t.name}: no item or point in zone ${Z.id}`);continue}
   const how=t.p?(canReach(t.p,t.r,W)?{how:'walk'}:null):canUse(t.o,W,st);
   const at=t.p?xz(t.p.x,t.p.z)+' r'+t.r:xz(t.o.pos.x,t.o.pos.z)+' y'+f2(t.o.pos.y);
   if(!how){bad++;notes.push(`${t.name} at ${at}: NOT reachable when its goal is current (stage ${stage})`)}
   else if(how.how==='crouched only')notes.push(`${t.name} at ${at}: only usable crouched, from ${xz(how.x,how.z)}`);
   if(how&&!first.get(t.name))notes.push(`${t.name} at ${at}: closed off at chapter start, opens at stage ${stage} (in order)`);
  }
  let changed=false;
  if(g.kind==='use'&&Z.use?.(g.id)){rebuildZoneNav();changed=true}
  if(g.kind==='collect')for(const i of g.ids)Z.use?.(i);
  if(g.kind==='exit'&&g.spawn){const s=Z.spawns[g.spawn];seeds=[snap(cr,s.x,s.z)];changed=true}
  if(changed){stage++;st=standGrid(false);cr=standGrid(true);W=flood(cr,seeds);merge()}
 }
 // every other live item of the chapter: batteries, bottles, tapes, hides, look spots
 const goalItems=new Set(all.filter(t=>t.o).map(t=>t.o));let extras=0;
 for(const o of inter){if(goalItems.has(o))continue;extras++;
  const how=canUse(o,Wany,st);
  if(!how){bad++;notes.push(`${o.kind} ${o.id} at ${xz(o.pos.x,o.pos.z)} y${f2(o.pos.y)}: NOT reachable in any stage`)}
  else if(how.how==='crouched only')notes.push(`${o.kind} ${o.id} at ${xz(o.pos.x,o.pos.z)} y${f2(o.pos.y)}: only usable crouched`)}
 let cells=0;for(let k=0;k<NN;k++)if(Wany[k])cells++;
 ok(!bad,`${id}: every goal, item, hide and exit reachable in order`,`${all.length} goal targets + ${extras} other items, ${bad} unreachable, walkable ${(cells*STEP*STEP).toFixed(0)} m2 in ${stage+1} stage(s)`);
 for(const n of notes)log('   '+n);
 return {Wany,st,cr}}
try{for(const id of CAMPAIGN.map(c=>c.id)){const t0=performance.now();reachChapter(id);log('   ('+(performance.now()-t0).toFixed(0)+' ms)')}}catch(e){log('ERROR '+e.stack)}
done_();
}
