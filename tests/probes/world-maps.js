// world maps: ASCII maps of each zone from the game's colliders and the player's reach (output saved in ../world/)
// Run: tests/probe.sh world-maps   (prints one PASS/FAIL line per assertion; an ERROR line means the probe itself broke)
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
// ASCII maps of each zone from the game's own colliders and the player's reach (sweep output, not a test).
function draw(title,x0,x1,z0,z1,R,reach,marks,legend){
 log('=== '+title);log(`x ${x0} (left) .. ${x1} (right), z ${z0} (top) .. ${z1} (bottom), one character = ${R} m`);
 const W=Math.round((x1-x0)/R)+1,H=Math.round((z1-z0)/R)+1,rows=[];
 for(let j=0;j<H;j++){let row='';const z=z0+j*R;for(let i=0;i<W;i++){const x=x0+i*R;
  const hit=cols.filter(c=>x>=c.x0-R/2&&x<=c.x1+R/2&&z>=c.z0-R/2&&z<=c.z1+R/2);
  let ch=' ';const k=snap(reach.cr,x,z,Math.max(1,Math.round(R/STEP/2)));
  if(k>=0&&reach.r[k])ch=(Z.farm&&(Math.abs(x)>105||Math.abs(z)>105))?'~':'.';
  if(hit.some(c=>!c.low&&!c.gap))ch='#';else if(hit.some(c=>c.gap))ch='=';else if(hit.length&&ch!=='.')ch='+';else if(hit.length&&R<=.5)ch='+';
  row+=ch}rows.push(row.split(''))}
 for(const [ch,x,z] of marks){const i=Math.round((x-x0)/R),j=Math.round((z-z0)/R);if(i>=0&&j>=0&&i<W&&j<H)rows[j][i]=ch}
 for(const r of rows)log(r.join(''));log(legend);log('')}
try{
 const base="# wall or full-height collider   + low collider (furniture, fence)   . floor the player can reach   (blank) not reachable";
 // ---- farm ----
 loadChapter('harvest');chapterOver=true;openDoors();{const sp=spawnPoint(chap()),cr=standGrid(true),r=flood(cr,[snap(cr,sp.x,sp.z)]),reach={cr,r};
  const H=wards.map(w=>['H',w.pos.x,w.pos.z]),S=CAMPAIGN.filter(c=>c.zone==='farm').map(c=>['S',c.spawn.x,c.spawn.z]);
  draw('farm overview',-118,118,-118,118,3,reach,[...S,...H],base+"   ~ reachable ground beyond +-105 m (creature's points stop at 105; NEW-3)   S chapter spawns   H hides");
  const X=[[-11.75,-81],[38.25,-19],[-29.75,24],[44.25,-5.5],[27.5,-18.5],[40,-18.5],[-38.5,35.5],[-38,35.5]].map(p=>['X',...p]);
  const leg=base+"   = crawl hatch   H hide   X safe pocket (S3)   J jump start   O where the jump ends (NEW-2)";
  draw('farm: barn (granero)',25,51,-23,-2,.5,reach,[...H,...X,['J',42.5,-10],['J',42,-8],['O',46.5,-4],['O',49.5,-4],['O',51,-7.5]],leg);
  draw('farm: house (casa)',-42,-22,20,39,.5,reach,[...H,...X],leg);
  draw('farm: chapel (capilla)',-24,-4,-85,-61,.5,reach,[...H,...X,['J',-18.5,-75],['O',-23.5,-72],['J',-12.5,-75],['O',-5.5,-72]],leg+' (chapel clips at 20 fps only)')}
 // ---- crypt ----
 loadChapter('drain');chapterOver=true;{const sp=spawnPoint(chap()),cr=standGrid(true),r=flood(cr,[snap(cr,sp.x,sp.z)]);const gate=Z.cols.find(c=>Math.abs(c.z0+54.12)<.01);
  Z.use('gate');rebuildZoneNav();const cr2=standGrid(true),r2=flood(cr2,[snap(cr2,sp.x,sp.z),snap(cr2,Z.spawns.cellar.x,Z.spawns.cellar.z)]);
  const m=[...wards.map(w=>['H',w.pos.x,w.pos.z]),['S',Z.spawns.start.x,Z.spawns.start.z],['s',Z.spawns.cellar.x,Z.spawns.cellar.z],['C',Z.creature.spawn.x,Z.creature.spawn.z],['G',23.25,-54]];
  for(const o of inter)if(o.on&&o.zone==='crypt'&&o.kind!=='ward')m.push([o.kind==='exit'?'E':o.kind==='tape'||o.kind==='bat'||o.kind==='bottle'?'i':'g',o.pos.x,o.pos.z]);
  draw('crypt (gate open)',-8,64,-64,4,1,{cr:cr2,r:r2},m,base+"   S start   s cellar spawn (sealed room, reached by the shaft exit; creature cannot follow: 1.00 nav floods/frame while it hunts)   H hide   C creature spawn   G gate   E exit   g goal item   i pickup")}
 // ---- station ----
 loadChapter('station');chapterOver=true;{const sp=spawnPoint(chap()),cr=standGrid(true),r=flood(cr,[snap(cr,sp.x,sp.z)]),reach={cr,r};
  const m=[...wards.map(w=>['H',w.pos.x,w.pos.z]),['S',sp.x,sp.z],['B',0,-33.3],['C',Z.creature.spawn.x,Z.creature.spawn.z],['X',2.5,-22.75],['X',-4.5,-14.5],['O',0,-39],['O',2.8,-36.5],['O',4,-40]];
  for(const o of inter)if(o.on&&o.zone==='station'&&o.kind!=='ward')m.push([o.kind==='exit'?'E':o.kind==='tape'||o.kind==='bat'||o.kind==='bottle'?'i':'g',o.pos.x,o.pos.z]);
  draw('station',-40,40,-42,28,1,reach,m,base+"   S chapter 6 spawn   B chapter 7 spawn (in front of the generator, no yaw)   O where a jump at the generator ends, outside the fence (NEW-1)   X safe pocket (S3)   H hide   C creature spawn   E exit   g goal item   i pickup");
  draw('station: shed and alley',-16,18,-42,-25,.5,reach,[['B',0,-33.3],['C',Z.creature.spawn.x,Z.creature.spawn.z],['J',-1.5,-35],['J',-2,-35],['O',0,-39],['O',2.75,-36.5],['O',4,-40],['O',0,-41.5]],base+"   B chapter 7 spawn   J jump start   O landing outside (NEW-1)   C creature spawn")}
}catch(e){log('ERROR '+e.stack)}
done_();
}
