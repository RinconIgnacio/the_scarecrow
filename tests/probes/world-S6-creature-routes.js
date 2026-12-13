// world S6: the creature's routes: scripted targets on its nav grid, doorway widths, a hide used twice gets its user caught
// Run: tests/probe.sh world-S6-creature-routes   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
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
// ===== S6: the creature's routes. Everything it is scripted to walk to must be on its nav grid, and it must fit through the doors on the way. =====
const navX=n=>(n%navSize-navMid)*.5,navZ=n=>(Math.floor(n/navSize)-navMid)*.5;
const v3=(x,z)=>new THREE.Vector3(x,0,z);
// Width of the passage at a point: distance to the nearest solid thing plus the nearest one on the opposite side.
function gapAt(x,z){const L=[];
 for(const c of cols){const nx=clamp(x,c.x0,c.x1),nz=clamp(z,c.z0,c.z1),d=Math.hypot(nx-x,nz-z);if(d<3)L.push({d,ux:(nx-x)/(d||1),uz:(nz-z)/(d||1),c})}
 L.sort((p,q)=>p.d-q.d);const a=L[0];if(!a)return 9;const b=L.find(q=>q.ux*a.ux+q.uz*a.uz<-.5);return b?a.d+b.d:9}
// Nav cells the creature can reach through passages at least `w` wide.
function wideReach(seed,w,width){const r=new Uint8Array(navCount),q=new Int32Array(navCount);let h=0,t=0;const s=walkableCell(seed);r[s]=1;q[t++]=s;
 while(h<t){const n=q[h++];for(const d of steps){const m=n+d;if(!walls[m]&&!r[m]&&width[m]>=w){r[m]=1;q[t++]=m}}}return r}
// Can the creature get within `r` of a point on its own grid? (nav() takes it to walkableCell(goal), then straight at the goal.)
function navTo(p,crR){const e=walkableCell(v3(p.x,p.z));return {ok:!!crR[e]&&!walls[e],cell:[navX(e),navZ(e)],off:Math.hypot(navX(e)-p.x,navZ(e)-p.z),wall:!!walls[cellIndex(p.x,p.z)]}}
// A real hide check: hide in it twice with the E key, then let the game's own search bring the creature from `from`.
function hideTwiceCaught(w,from,secs=60){
 Object.assign(P,{hidden:null,dead:false,crouch:false,airTime:0,altitude:0});P.pos.copy(w.front);P.yaw=w.camYaw+Math.PI;P.pitch=0;calm();
 for(const want of [true,false,true]){P.yaw=w.camYaw+Math.PI;P.pitch=0;tick(2);press('KeyE');tick(1);if(!!P.hidden!==want)return {err:`E did not ${want?'enter':'leave'} the hide (focus ${focus&&focus.kind})`}}
 w.used=2;   // T3 rule 11: calm entries no longer mark a place; a known place it checked once is opened on the next check
 Object.assign(C,{y:0,fly:false,approach:null,aware:0,lost:0,stuck:0,wait:0,flyT:1e9});C.pos.set(from.x,0,from.z);C.g.visible=true;
 searchAt(P.pos,secs+5);if(C.check!==w)return {err:'searchAt did not pick this hide'};
 let f=0,minD=1e9,flew=0;for(;f<secs*30&&!P.dead;f++){tick();minD=Math.min(minD,Math.hypot(C.pos.x-w.front.x,C.pos.z-w.front.z));if(C.fly)flew++}
 const r={dead:P.dead,t:f/30,minD,flew,end:[C.pos.x,C.pos.z],state:C.state};
 P.dead=false;P.hidden=null;w.used=0;$('hud').hidden=false;$('over').classList.add('hide');S.running=true;calm();return r}
try{
 const runs=[['harvest','farm',null],['drain','crypt, gate shut',null],['drain','crypt, gate open',()=>{Z.use('gate');rebuildZoneNav()}],['station','station',null],['bell','station (ch.7)',null]];
 for(const [id,name,prep] of runs){
  loadChapter(id);chapterOver=true;if(prep)prep();
  const seed=Z.farm?v3(.4,46):v3(Z.creature.spawn.x,Z.creature.spawn.z),crR=creatureReach([seed]);
  let free=0,reach=0;for(let n=0;n<navCount;n++){if(!walls[n]){free++;if(crR[n])reach++}}
  log(`== ${name} (chapter ${id}): nav cells free ${free}, creature can reach ${reach} from ${xz(seed.x,seed.z)}`);
  // 1. scripted targets on the nav grid
  const targets=[];
  for(const w of wards)targets.push({n:`hide front ${xz(w.front.x,w.front.z)}`,p:w.front,need:1.3});
  for(const [k,p] of Object.entries(Z.points||{}))targets.push({n:`point '${k}' ${xz(p.x,p.z)}`,p,need:1.5,roam:true});
  for(const [k,p] of Object.entries(Z.spawns||{}))targets.push({n:`spawn '${k}' ${xz(p.x,p.z)}`,p,need:1.5,roam:true});
  if(Z.farm){for(const b of blds){targets.push({n:`${b.name} door inside ${xz(b.dIn.x,b.dIn.z)}`,p:b.dIn,need:1.3});targets.push({n:`${b.name} alarm start ${xz(b.dOut.x,b.dOut.z+14)}`,p:v3(b.dOut.x,b.dOut.z+14),need:.36})}
   targets.push({n:'after-finale start (0.40,46.00)',p:v3(.4,46),need:.36})}
  else targets.push({n:`creature spawn ${xz(seed.x,seed.z)}`,p:seed,need:.36});
  const bad=[];for(const t of targets){const r=navTo(t.p,crR);t.r=r;if(!r.ok||r.off>t.need)bad.push(`${t.n}: nav cell ${xz(...r.cell)} ${r.ok?'reachable':'UNREACHABLE'}, ${f2(r.off)} m from the target`)}
  const byDesign=bad.filter(b=>/cellar|upstairs/.test(b)),real=bad.filter(b=>!/cellar|upstairs/.test(b));
  ok(!real.length,`${name}: every place the creature is sent to is on its nav grid`,`${targets.length} targets, off-grid ${real.length}${real.length?': '+real.join('; '):''}${byDesign.length?`; by design (sealed cellar): ${byDesign.length}`:''}`);
  if(!Z.farm){const kept=Z.roam.length,should=targets.filter(t=>t.roam&&t.r.ok).length;
   ok(kept===should,`${name}: the roam list holds every named place the creature can walk to now`,`Z.roam has ${kept}, reachable now ${should}`)}
  // 2. doorways: where is the creature's route narrower than the 1.4 m rule (ZONES.md), and what lies behind
  const width=new Float32Array(navCount);for(let n=0;n<navCount;n++)if(crR[n])width[n]=gapAt(navX(n),navZ(n));
  // widest route to each target: the largest w for which the target is still reachable through cells at least w wide
  const routeWidth=t=>{const e=walkableCell(v3(t.p.x,t.p.z));if(!crR[e])return 0;let lo=.8,hi=4;if(!wideReach(seed,lo,width)[e])return width[e];
   for(let i=0;i<7;i++){const mid=(lo+hi)/2;if(wideReach(seed,mid,width)[e])lo=mid;else hi=mid}return lo};
  const rows=targets.filter(t=>t.r.ok).map(t=>({n:t.n,w:routeWidth(t)})).sort((a,b)=>a.w-b.w),narrow=rows.filter(r=>r.w<1.4);
  // where the narrowest point is: the narrow cells next to the area reachable at 1.4 m
  const r14=wideReach(seed,1.4,width),necks=[];
  for(let n=0;n<navCount;n++)if(crR[n]&&!r14[n]&&width[n]<1.4&&steps.some(d=>r14[n+d])&&steps.some(d=>crR[n+d]&&!r14[n+d]&&width[n+d]>=1.4))necks.push(`${f2(width[n])} m at ${xz(navX(n),navZ(n))}`);
  const line=`route widths: narrowest ${rows.slice(0,4).map(r=>r.n+' '+f2(r.w)+' m').join('; ')}; under 1.4 m: ${narrow.length} of ${rows.length}${necks.length?'; narrow doorways: '+necks.slice(0,10).join(', '):''}`;
  if(!Z.farm)ok(!narrow.length,`${name}: every route to a place the creature is sent is at least 1.4 m wide (zone rule, ZONES.md)`,line);
  else{log(`   farm doors: ${doors.entries.map(d=>`${xz(d.x,d.z)} ${f2(d.w??0)} m${d.low?' (crawl hatch)':''}`).join(', ')}`);log('   farm '+line)}
  // 3. the real thing: a hide used twice gets its user caught
  for(const w of wards){const from=Z.farm?(()=>{const b=blds.reduce((a,b)=>Math.hypot(b.cx-w.pos.x,b.cz-w.pos.z)<Math.hypot(a.cx-w.pos.x,a.cz-w.pos.z)?b:a);return v3(b.dOut.x,b.dOut.z+14)})():seed;
   if(id==='drain'&&!prep&&!navTo(w.front,crR).ok){log(`   hide ${xz(w.pos.x,w.pos.z)} is beyond the shut gate at this stage`);continue}
   const r=hideTwiceCaught(w,from);
   ok(!r.err&&r.dead,`${name}: hiding twice in the hide at ${xz(w.pos.x,w.pos.z)} gets the player caught`,r.err?'probe problem: '+r.err:`creature from ${xz(from.x,from.z)}: ${r.dead?'caught after '+f2(r.t)+' s':'NOT caught in 60 s, closest '+f2(r.minD)+' m to the hide front, ended '+xz(...r.end)+' '+r.state}${r.flew?', flew '+r.flew+' frames':''}`)}
 }
}catch(e){log('ERROR '+e.stack)}
done_();
}
