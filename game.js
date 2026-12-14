
{
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tr=language.translate;
if(typeof THREE==='undefined'){$('note').textContent=tr('No se pudo cargar el motor 3D.');throw 0}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
if(TOUCH)document.documentElement.classList.add('touch');
// ---------- render ----------
const renderer=new THREE.WebGLRenderer({antialias:!TOUCH});
renderer.setPixelRatio(Math.min(devicePixelRatio,TOUCH?1:1.35));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x19292e);scene.fog=new THREE.FogExp2(0x19292e,.032);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.045,320);camera.rotation.order='YXZ';
const amb=new THREE.HemisphereLight(0x92b9d0,0x634a37,.63);
const moon=new THREE.DirectionalLight(0xa2d7f0,.83);
moon.shadow.bias=-.00032;moon.shadow.normalBias=.027;
moon.castShadow=true;moon.shadow.mapSize.set(TOUCH?768:1536,TOUCH?768:1536);Object.assign(moon.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:160});
scene.add(amb,moon,moon.target);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const L=c=>new THREE.MeshLambertMaterial({color:c});
const M={wood:L(0x4a3a2c),wood2:L(0x2e241c),roof:L(0x2a2524),stone:L(0x5c5a55),white:L(0x8a877d),rust:L(0x5a2e20),dark:L(0x111111),hay:L(0x8a7440),metal:L(0x3c3f42)};
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}return t}

// ---------- colliders ----------
const cols=[];let doors;
const farm=buildFarm(scene,camera,cols,rnd,canvasTex,TOUCH),{head,beam}=farm;
const props=buildProps({scene,cols});
M.wood=farm.wood;M.wood2=farm.surface('boards',0x604735);
M.white=farm.surface('boards',0xfff6db,3,1);M.rust=farm.surface('boards',0xb85841,4,1);
M.stone=farm.surface('boards',0x999b94,3,1);M.hay=farm.surface('straw',0xfddb83);

function box(w,h,d,mat,x,y,z,col=1,low=0,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);if(col)cols.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,low,top:y+h/2});return m}
function collide(p,r){
 doors?.collide(p,r);
 for(const c of cols){
 if(c.low&&p===P.pos&&c.top!=null&&P.altitude>=c.top)continue;
 if(c.gap&&p===P.pos&&P.crouch)continue;const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;if(d2<r*r){if(d2>1e-6){const d=Math.sqrt(d2);p.x+=dx/d*(r-d);p.z+=dz/d*(r-d)}else{const l=p.x-c.x0,rr=c.x1-p.x,t=p.z-c.z0,b=c.z1-p.z,m=Math.min(l,rr,t,b);if(m===l)p.x=c.x0-r;else if(m===rr)p.x=c.x1+r;else if(m===t)p.z=c.z0-r;else p.z=c.z1+r}}}p.x=clamp(p.x,-118,118);p.z=clamp(p.z,-118,118)}
// Sight clears low furniture. Contact cannot cross it.
function blocked(ax,az,bx,bz,includeLow=false){
 if(doors?.blocks(ax,az,bx,bz))return true;
 const dx=bx-ax,dz=bz-az;
 for(const c of cols){
  if(c.low&&!includeLow)continue;
  if(Math.max(ax,bx)<c.x0||Math.min(ax,bx)>c.x1||Math.max(az,bz)<c.z0||Math.min(az,bz)>c.z1)continue;
  if(!dx||!dz)return true;
  const a=(c.x0-ax)/dx,b=(c.x1-ax)/dx,u=(c.z0-az)/dz,v=(c.z1-az)/dz;
  if(Math.max(Math.min(a,b),Math.min(u,v))<=Math.min(Math.max(a,b),Math.max(u,v)))return true
 }
 return false
}
// ---------- buildings ----------
const blds=[];
function building(name,cx,cz,w,d,h,mat,rise){const t=.3,door=2.2,sw=(w-door)/2;
 const exit=cx+2.35,back=cz-d/2;
 for(const [a,b] of [[cx-w/2,exit-.83],[exit+.83,cx+w/2]])box(b-a,h,t,mat,(a+b)/2,h/2,back);
 box(1.66,h-1.24,t,mat,exit,(h+1.24)/2,back,0);
 cols.push({x0:exit-.83,x1:exit+.83,z0:back-.15,z1:back+.15,gap:true});
 box(1.86,.14,.35,farm.trim,exit,1.28,back,0);
 farm.halo(scene,exit,.54,back+.21,2.5,0xa6daf7,.53);
 box(t,h,d,mat,cx-w/2,h/2,cz);box(t,h,d,mat,cx+w/2,h/2,cz);
 box(sw,h,t,mat,cx-door/2-sw/2,h/2,cz+d/2);box(sw,h,t,mat,cx+door/2+sw/2,h/2,cz+d/2);box(door,h-2.6,t,mat,cx,2.6+(h-2.6)/2,cz+d/2,0);
 box(w,.2,d,M.wood2,cx,h,cz,0);

 const b={name,cx,cz,w,d,h,rise,dIn:new THREE.Vector3(cx,0,cz+d/2-1.4),dOut:new THREE.Vector3(cx,0,cz+d/2+1.8)};farm.decorateBuilding(b,h,rise);blds.push(b);return b}
const bAt=p=>blds.find(b=>Math.abs(p.x-b.cx)<b.w/2&&Math.abs(p.z-b.cz)<b.d/2)||null;
building('casa',-32,30,14,12,3.2,M.white,3.5);
building('granero',36,-12,18,14,5,M.rust,6);
building('capilla',-14,-72,10,18,5,M.stone,6.5);
box(2.4,7,2.4,M.stone,-14,8.5,-62.6,0);{const s=new THREE.Mesh(new THREE.ConeGeometry(1.9,4,4),M.roof);s.position.set(-14,14,-62.6);s.rotation.y=Math.PI/4;s.castShadow=true;scene.add(s);box(.15,1.4,.15,M.dark,-14,16.6,-62.6,0);box(.8,.15,.15,M.dark,-14,16.8,-62.6,0)}
// furniture
box(1.6,.85,.9,M.wood,-36,.42,26,1,1);box(1.85,1,.6,M.wood2,-27.6,.5,24.6,1,1);box(.6,.9,.6,M.wood,-34.4,.45,26.9,1,1);
for(const [x,z] of [[30,-8],[31.3,-8],[30.6,-8.5],[44,-6.5],[44,-8],[40,-17]])box(1.2,.9,1.1,M.hay,x,.45,z,1,1);
box(2.6,1.5,1.4,M.metal,44,.75,-15,1,1);
for(let z=-74;z<=-66;z+=2){box(3.2,.9,.6,M.wood2,-16.8,.45,z,1,1);box(3.2,.9,.6,M.wood2,-11.2,.45,z,1,1)}
box(2.4,1,1,M.white,-14,.5,-80,1,1);
for(let i=0;i<14;i++){
 const x=-24-i%3*2.2,z=-62-Math.floor(i/3)*3.4;
 cols.push({x0:x-.3,x1:x+.3,z0:z-.09,z1:z+.09,low:1})
}

// ---------- corn ----------
const fields=[[8,92,10,104],[8,92,-104,-26],[-92,-8,-50,16],[-92,-8,50,104]];
const paths=[[8,40,60,40],[60,40,55,74],[-8,-10,-60,-10],[-60,-10,-62,-42],[8,-62,50,-62],[-8,74,-50,80]];
const clears=[[55,40,4.5],[30,-62,4],[-50,80,4]];
function dSeg(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az;const t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(ax+dx*t-px,az+dz*t-pz)}
const cornAt=(x,z)=>fields.some(f=>x>f[0]&&x<f[1]&&z>f[2]&&z<f[3])&&!paths.some(p=>dSeg(x,z,...p)<1.4)&&!clears.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]);
const updateCrops=farm.crops(fields,cornAt);
// ---------- lights inside ----------
const candle=new THREE.PointLight(0xff9a40,1.1,10,1.6);candle.position.set(-14,1.5,-79.6);scene.add(candle);
const lantern=new THREE.PointLight(0xffa050,.7,12,1.6);lantern.position.set(36,3.6,-12);scene.add(lantern);
box(.2,.3,.2,new THREE.MeshBasicMaterial({color:0xffb060}),36,3.45,-12,0,0,false);
for(const x of [-14.5,-13.6,-13.2])box(.06,.25,.06,new THREE.MeshBasicMaterial({color:0xffe0a0}),x,1.13,-79.6,0,0,false);
const cullScenery=farm.batchScenery();
const crows=createCrows(scene,blds,flushCrow);
const wingShadow=createWingShadow(scene);
// The first pass is a short scare on the road to the house: once the player
// is PASS_RADIUS metres from the truck, it sweeps fast and low out of the dark
// behind them. It is never seen: only its wingbeat and the shadow of its
// spread wings crossing the ground under them.
const PASS_RADIUS=14,PASS_DELAY=.8,PASS_HEIGHT=13,PASS_SPEED=20;
const grass=buildGrass({scene,camera,touch:TOUCH,rnd,bare:(x,z)=>Math.abs(x)<2.4||cornAt(x,z)||paths.some(p=>dSeg(x,z,...p)<.9)||
 blds.some(b=>Math.abs(x-b.cx)<b.w/2+.4&&Math.abs(z-b.cz)<b.d/2+.4)||cols.some(c=>x>c.x0-.15&&x<c.x1+.15&&z>c.z0-.15&&z<c.z1+.15)});
// ---------- interactables ----------
const inter=[];
function item(kind,id,label,mesh,x,y,z){mesh.position.set(x,y,z);scene.add(mesh);const o={kind,id,label,mesh,pos:new THREE.Vector3(x,y,z),on:true};inter.push(o);return o}
const glow=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15});
const NAMES={llaves:'las llaves',gasolina:'el bidón de gasolina',correa:'la correa del ventilador'};
{const k=new THREE.Group();const r=new THREE.Mesh(new THREE.TorusGeometry(.06,.012,6,14),glow(0xc9b37a));r.rotation.x=Math.PI/2;k.add(r);for(let i=0;i<2;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.01,.14),glow(0xb8b8b0));b.position.set(i*.05-.02,0,.1);b.rotation.y=i*.4;k.add(b)}item('obj','llaves','Tomar las llaves',k,-36,.87,26)}
{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(.45,.55,.25),glow(0x8a1a12));b.position.y=.28;g.add(b);const h=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.06),M.dark);h.position.y=.6;g.add(h);for(const x of [-.12,.12])farm.cube(g,M.dark,x,.57,0,.05,.09,.06);
 for(const a of [-1,1])farm.cube(g,glow(0x61170e),0,.27,.128,.027,.43,.02).rotation.z=a*.78;
 farm.rod(g,M.dark,[-.18,.54,0],[-.2,.61,0],.047);
 item('obj','gasolina','Tomar el bidón de gasolina',g,41.2,0,-17.6);
 props.model('pickup',m=>{m.scale.setScalar(2.7);m.position.y=1.24;m.rotation.y=Math.PI;farm.truck.add(m)});
 // The scanned jerrycan replaces the boxy stand-in once it loads; the pickup halo stays.
 props.model('jerrycan',m=>{for(const c of g.children)if(c.name!=='pickup')c.visible=false;m.rotation.y=.4;g.add(m)})}
{const t=new THREE.Mesh(new THREE.TorusGeometry(.18,.025,6,22),glow(0x2a2a2a));t.rotation.x=Math.PI/2;item('obj','correa','Tomar la correa del ventilador',t,-13.4,1.04,-80)}
const batPos=[[1.92,1.32,77.78],[-27,1.02,24.6],[35,.08,-3.4],[-5.5,.08,-48],[-23,.08,-60],[55,.08,40],[30,.08,-62],[-50,.08,80],[-28,.08,36.5]];
for(const [x,y,z] of batPos){const g=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.18,10),glow(0x2b5f2b));c.position.y=.09;g.add(c);const t=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.03,8),glow(0xc08a40));t.position.y=.19;g.add(t);item('bat','b','Tomar batería',g,x,y,z)}
// ---------- story: Tomás's tapes and the empty post ----------
for(const [i,t] of STORY.tapes.entries()){
 const g=new THREE.Group();g.rotation.y=i*1.3;
 farm.cube(g,M.dark,0,.025,0,.19,.05,.12);farm.cube(g,glow(0xd8cfb8),0,.052,0,.12,.004,.06);
 for(const x of [-.035,.035])farm.cube(g,M.metal,x,.053,0,.022,.005,.022);
 item('tape',i,'Escuchar la cinta',g,t.x,.08,t.z)
}
const bottleGlass=new THREE.MeshLambertMaterial({color:0x2f5a34,emissive:0x2f5a34,emissiveIntensity:.15,transparent:true,opacity:.86});
function bottleMesh(){
 const g=new THREE.Group();
 farm.rod(g,bottleGlass,[0,0,0],[0,.2,0],.045);farm.rod(g,bottleGlass,[0,.2,0],[0,.29,0],.045,.016);
 return g
}
for(const [x,z] of STORY.bottles){const b=bottleMesh();b.rotation.z=Math.PI/2;item('bottle','botella','Tomar botella',b,x,.05,z)}
{const k=new THREE.Group(),rust=glow(0x8a4a24);const r=new THREE.Mesh(new THREE.TorusGeometry(.07,.016,6,14),rust);r.rotation.x=Math.PI/2;k.add(r);
 farm.cube(k,rust,0,0,.15,.03,.014,.17);farm.cube(k,rust,.03,0,.21,.04,.014,.03);
 item('padkey','candado','Tomar la llave oxidada',k,STORY.padlockKey.x,.06,STORY.padlockKey.z)}
// A brass padlock and a chain hold the belt to the altar until the key is found.
const padlock=new THREE.Group();padlock.position.set(-13.4,1.04,-80);scene.add(padlock);
farm.cube(padlock,glow(0xb08a3a),.05,-.06,.3,.13,.15,.06);
const shackle=new THREE.Mesh(new THREE.TorusGeometry(.045,.013,6,12,Math.PI),M.metal);shackle.position.set(.05,.03,.3);padlock.add(shackle);
for(let i=0;i<5;i++){const link=new THREE.Mesh(new THREE.TorusGeometry(.032,.009,5,10),M.metal);link.position.set(.05,0,.17+.033*i-.13);link.rotation.y=i%2?0:Math.PI/2;padlock.add(link)}
const post=new THREE.Group();post.position.set(STORY.post.x,0,STORY.post.z);post.rotation.y=.4;scene.add(post);
farm.rod(post,farm.wood,[0,0,0],[.04,3.4,0],.1,.075);farm.rod(post,farm.wood,[-1.25,2.62,0],[1.25,2.5,0],.065);
// The ropes were cut, not untied.
for(const s of [-1,1]){farm.rod(post,M.dark,[s*.9,2.56,0],[s*.86,1.98,.06],.02,.014);farm.rod(post,M.dark,[s*.12,1.1,0],[s*.16,.72,.07],.02,.014)}
cols.push({x0:STORY.post.x-.22,x1:STORY.post.x+.22,z0:STORY.post.z-.22,z1:STORY.post.z+.22,low:1});
const recLight=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:0xff2a1a}));
recLight.position.set(-.55,.22,-.45);recLight.visible=false;post.add(recLight);
farm.halo(recLight,0,0,0,.5,0xff2a1a,.9);
for(const o of inter){
 const pickup=farm.halo(o.mesh,0,o.kind==='bat'||o.kind==='tape'||o.kind==='bottle'||o.kind==='padkey'?.11:o.id==='gasolina'?.28:.055,0,.46,0xffde90,.7);
 pickup.name='pickup';
}
const wards=[];
function wardrobe(x,z,yaw){
 const g=new THREE.Group(),leaves=[];
 farm.cube(g,M.wood2,0,1.15,-.37,1.3,2.3,.06);
 for(const side of [-1,1]){
  farm.cube(g,M.wood2,side*.62,1.15,0,.06,2.3,.8);
  const hinge=new THREE.Group();hinge.position.set(side*.62,0,.409);g.add(hinge);
  // Real slats reveal a strip of the room from the inside.
  farm.cube(hinge,M.wood,-side*.308,.766,0,.602,1.42,.05);
  farm.cube(hinge,M.wood,-side*.308,1.99,0,.602,.43,.05);
  for(const u of [.046,.574])farm.cube(hinge,M.wood,-side*u,1.626,0,.072,.30,.05);
  for(const y of [1.507,1.718])farm.cube(hinge,M.wood2,-side*.309,y,0,.47,.064,.052).rotation.x=-.23;
  farm.cube(hinge,farm.brass,-side*.55,1.05,.052,.046,.18,.05);

  leaves.push({side,hinge});
 }
 farm.cube(g,M.wood,0,2.28,0,1.44,.13,.94);
 g.rotation.y=yaw;
 const f=new THREE.Vector3(-Math.sin(yaw+Math.PI),0,-Math.cos(yaw+Math.PI));const w=Math.abs(Math.sin(yaw))>.5;
 cols.push({x0:x-(w?.4:.65),x1:x+(w?.4:.65),z0:z-(w?.65:.4),z1:z+(w?.65:.4),low:1});
 const o=item('ward','w','Esconderse',g,x,0,z);o.pos.y=1.2;o.camYaw=yaw+Math.PI;o.front=new THREE.Vector3(x+f.x*1.1,0,z+f.z*1.1);o.leaves=leaves;wards.push(o)}
wardrobe(-26,24.7,0);wardrobe(28.5,-18.2,0);wardrobe(-18.3,-77.5,Math.PI/2);
item('truck','t','',new THREE.Object3D(),1.2,1,79);
// ---------- creature (original design) ----------
const C={g:new THREE.Bone(),pos:new THREE.Vector3(),yaw:0,y:0};scene.add(C.g);
// At rest the crown is 2.15 m above ground, before adding the hat.
const creatureScale=.882;
C.g.scale.setScalar(creatureScale);
buildCreature(C);
const capture=createCapture(C,scene,farm);
// ---------- audio ----------
let AC=null,master,sound,shelter,nextThunder;
function initAudio(){
 if(AC)return;
 try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
 master=AC.createGain();
 master.gain.value=$('volume').value/100;
 const limiter=AC.createDynamicsCompressor();
 limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=8;
 master.connect(limiter).connect(AC.destination);
 sound=createSoundscape(AC,master);
}
const fx=(name,level,options)=>sound?.play(name,level,options);
function panAt(pos){
 const x=pos.x-P.pos.x,z=pos.z-P.pos.z;
 return (Math.cos(P.yaw)*x-Math.sin(P.yaw)*z)/Math.max(1,Math.hypot(x,z));
}
function flushCrow(pos){
 const pan=panAt(pos),level=.26/(1+P.pos.distanceTo(pos)*.07);
 fx('caw',level,{pan,rate:rnd(.84,1.04)});
 for(let i=0;i<3;i++)fx('swish',level*.55,{rate:rnd(1.15,1.42),delay:i*.24,pan});
}
let titleMusic=false;
function setMusic(on){
 if(S.started)return;
 initAudio();if(!sound)return;
 AC.resume();titleMusic=on;
 $('musicToggle').setAttribute('aria-pressed',String(on));
 sound.music(on,$('musicVolume').value/100*.52).then(ok=>{
  if(ok===false)$('musicToggle').setAttribute('aria-pressed','false');
 });
}
$('musicToggle').onclick=()=>setMusic(!titleMusic);
$('musicVolume').oninput=e=>{if(!S.started&&(titleMusic||e.isTrusted))setMusic(true)};
function unlockTitle(event){
 if(!event.isTrusted||S.started)return;
 document.removeEventListener('click',unlockTitle,true);
 document.removeEventListener('keydown',unlockTitle,true);
 if(!event.target.closest('#go,#musicToggle,#coverToggle'))setMusic(true);
}
document.addEventListener('click',unlockTitle,true);
document.addEventListener('keydown',unlockTitle,true);
function thunder(level){fx('thunder',.43*level)}
function weatherAudio(room){
 if(!AC)return;
 const cover=P.dead||P.won?'end':P.hidden?'wardrobe':room?'inside':'open';
 if(shelter!==cover){
  shelter=cover;
  sound.filter.frequency.setTargetAtTime(P.hidden?510:room?1350:5200,AC.currentTime,.16);
  sound.rain.gain.setTargetAtTime(cover==='end'?0:P.hidden?.045:room?.09:.15,AC.currentTime,.18);
 }
 // The storm is about 580 m away. Its light reaches the farm 1.7 seconds before the sound.
 if(!P.dead&&!P.won&&S.t>=nextThunder){
  nextThunder+=31;
  thunder(P.hidden?.27:room?.5:1);
 }
}
// Only a real footfall or wingbeat can move the mic meter.
let micLevel=0;
function creatureSound(duration,hz,volume){
 if(P.zoom&&P.bat>0&&volume>.002){
  const dx=C.pos.x-camera.position.x,dz=C.pos.z-camera.position.z;
  const dy=C.y+1.6-camera.position.y;
  const forward=-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz;
  const dot=(forward*Math.cos(P.pitch)+dy*Math.sin(P.pitch))/Math.max(.01,Math.hypot(dx,dy,dz));
  if(dot>.8&&!blocked(camera.position.x,camera.position.z,C.pos.x,C.pos.z)){
   const signal=Math.pow(dot,16);
   volume=Math.min(.8,volume*(1+3*signal));
   micLevel=Math.min(1,Math.sqrt(volume*signal*3));
  }
 }
 fx(hz===170?'boots'+Math.floor(Math.random()*3):'flap',volume*.78,{pan:panAt(C.pos),rate:hz===170?.65:1.18})
}
// Roll once per search, never once per frame. Only count real walking time.
function searchVoice(dt,moved,air,pd){
 const searching=C.state==='search'&&!cut&&!P.dead&&!P.won;
 if(searching&&!C.wasSearching){
  C.whistleDelay=S.t>=C.nextWhistle&&Math.random()<.25?rnd(1.7,4.2):Infinity;
 }
 C.wasSearching=searching;
 const walking=searching&&!air&&C.y<.05&&moved>dt*.55;
 if(!walking)C.whistleLeft=0;
 else if(pd<48&&(C.whistleDelay-=dt)<=0){
  C.whistleDelay=Infinity;
  C.nextWhistle=S.t+rnd(50,95);
  C.whistleLeft=12;
 }
 if(C.whistleLeft>0){
  const wall=blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z);
  const volume=.29*Math.pow(clamp(1-pd/48,0,1),2)*(wall?.38:1);
  sound?.whistle(true,volume,panAt(C.pos));
  C.whistleLeft-=dt;
 }else sound?.whistle(false);
}
function stopThreat(){
 sound?.whistle(false);
 sound?.hunt(false,true);
 C.whistleLeft=0;
}
const heart=v=>fx('heart',.42*v,{length:.82});
// ---------- state ----------
const P={pos:new THREE.Vector3(),yaw:0,pitch:0,eye:1.62,crouch:false,stam:1,tired:false,bat:.6,nv:false,hidden:null,got:{},dead:false,won:false,bob:0,step:0};
const S={running:false,started:false,t:0,lockOK:false,deadT:0};
// Use real intervals before clamping simulation time. Only keep the last
// ten seconds of active play in memory. No graphics data leaves this page.
const timing=(()=>{
 const samples=new Float64Array(4096);
 let first=0,count=0,total=0,active=false;
 function clear(){
  first=count=total=0;active=false;
  $('performanceSample').hidden=true;
 }
 function record(seconds,playing){
  const continuous=playing&&active;
  active=playing;
  if(!continuous||seconds<=0)return;
  while(count&&(total+seconds>10||count===samples.length)){
   total-=samples[first];first=(first+1)%samples.length;count--;
  }
  samples[(first+count)%samples.length]=seconds;total+=seconds;count++;
 }
 function show(){
  $('performanceSample').hidden=total<1;
  if(total<1)return;
  const canvas=renderer.domElement;
  $('performanceDuration').textContent=Math.round(total)+' s';
  $('performanceRate').textContent=(count/total).toFixed(1)+' FPS · '+canvas.width+' × '+canvas.height;
 }
 return {clear,record,show};
})();
addEventListener('resize',timing.clear);
for(const id of ['shadows','resolution','grain','fov'])$(id).addEventListener('change',timing.clear);
const panel=$('panel');
function showPanel(controls){
 if(!controls){timing.show();pages[0].click()}
 $('controls').hidden=!controls;$('settings').hidden=controls;panel.setAttribute('aria-labelledby',controls?'controlsTitle':'settingsTitle');
 panel.showModal();panel.scrollTop=0;
}
$('how').onclick=$('pauseHow').onclick=()=>showPanel(true);
$('options').onclick=$('pauseOptions').onclick=()=>showPanel(false);
$('volume').oninput=()=>{if(master)master.gain.setTargetAtTime($('volume').value/100,AC.currentTime,.035)};
$('brightness').oninput=()=>document.body.style.setProperty('--light',$('brightness').value/100);
$('grain').onchange=()=>$('noise').hidden=!$('grain').checked;
$('shadows').onchange=()=>renderer.shadowMap.enabled=$('shadows').checked;
$('resolution').onchange=()=>{
 renderer.setPixelRatio(Math.min(devicePixelRatio,TOUCH?1:1.35)*$('resolution').value/100);
};
$('showObjectives').onchange=()=>$('obj').hidden=!$('showObjectives').checked;
$('reticle').onchange=()=>$('cross').hidden=!$('reticle').checked;
const pages=document.querySelectorAll('#settings [data-page]');
for(const tab of pages)tab.onclick=()=>{
 for(const other of pages){
  other.setAttribute('aria-pressed',other===tab);
  $(other.dataset.page).hidden=other!==tab;
 }
};
function updateSlider(input){
 const progress=100*(+input.value-input.min)/(input.max-input.min);
 input.style.setProperty('--fill',progress+'%');
 input.nextElementSibling.value=input.value+(input.id==='fov'?'°':'%');
}
for(const input of document.querySelectorAll('#settings input')){
 const key='the-scarecrow.'+input.id;
 const check=input.type==='checkbox';
 try{
  const cached=localStorage.getItem(key);
  if(cached!==null){
   if(check)input.checked=cached==='true';else input.value=cached;
  }
 }catch{}
 if(!check)input.addEventListener('input',()=>updateSlider(input));
 input.addEventListener(check?'change':'input',()=>{
  try{localStorage.setItem(key,check?input.checked:input.value)}catch{}
 });
 if(!check)input.dispatchEvent(new Event('input'));
 input.dispatchEvent(new Event('change'));
}
$('defaults').onclick=()=>{
 for(const input of document.querySelectorAll('.sheet:not([hidden]) input')){
  if(input.type==='checkbox')input.checked=input.defaultChecked;
  else{input.value=input.defaultValue;input.dispatchEvent(new Event('input'))}
  input.dispatchEvent(new Event('change'));
 }
};
function aimSensitivity(){return $('sensitivity').value*(P.zoom?.5:1)}
function lookDirection(){return $('invert').checked?-1:1}
const keys={};let mouseDown=false;
function clearInput(){
 for(const k in keys)keys[k]=false;
 mouseDown=tRun=P.sprint=P.moving=false;
 joy.id=look.id=null;joy.x=joy.y=0;
 $('knob').style.transform='';$('tbRun').classList.remove('act');
}
doors=buildDoors({scene,farm,blds,P,C,fx,panAt});
const hands=firstPerson({farm,renderer,camera,P,doors,canvasTex,tracks:window.actorMotion});
const playButton=$('go');
let modelState='loading';
function showModelState(){
 playButton.disabled=modelState==='loading';
 playButton.setAttribute('aria-busy',String(playButton.disabled));
 playButton.querySelector('span').textContent=tr({loading:'Cargando…',ready:'Jugar',failed:'Reintentar'}[modelState]);
 if(modelState==='failed')$('note').textContent=tr('No se pudo cargar el modelo 3D. Recarga la página.');
}
showModelState();
const assetsReady=Promise.all([C.ready,hands.ready,capture.ready]);
assetsReady.then(()=>{modelState='ready';showModelState()},error=>{
 console.error(error);
 modelState='failed';showModelState();
});
function reset(first){
 timing.clear();
 doors.reset();hands.reset();C.silhouette(false);predator.reset();
 P.airTime=P.altitude=P.vertical=P.land=0;
 P.exitWard=null;
 for(const w of wards){w.inspected=false;w.anim=0;for(const l of w.leaves)l.hinge.rotation.y=0}
 stopThreat();capture.reset();C.wasSearching=false;C.nextWhistle=0;
 crows.reset();
 clearInput();P.bob=P.step=P.sway=0;nextThunder=8.7;shelter=null;
 for(const mark of marks){mark.time=0;mark.done=false}
 P.recordings=0;cameraMode(true,false);camera.fov=Number($('fov').value);C.firstPass=false;
 focus=null;msgT=0;$('msg').style.opacity=0;P.tired=false;P.eye=1.62;P.pos.set(.4,0,75);P.yaw=0;P.pitch=0;P.crouch=false;P.stam=1;P.bat=.6;P.nv=false;P.hidden=null;P.got={};P.unlocked=false;padlock.visible=true;P.tapes=[];P.bottles=0;for(const b of thrown)scene.remove(b.mesh);thrown.length=0;P.dead=false;P.won=false;
 for(const o of inter){o.on=true;o.mesh.visible=true}S.t=0;S.deadT=0;
 Object.assign(C,{pos:new THREE.Vector3(-90,0,20),y:30,state:'wait',timer:PASS_DELAY,aware:0,lost:0,search:0,stuck:0,fly:false,approach:null,sawHide:false,wait:0,flyT:rnd(30,50),from:null,to:null,tgt:new THREE.Vector3(),last:new THREE.Vector3(),pv:new THREE.Vector3(),pp:P.pos.clone(),check:null,lures:0,phase:0,twitch:0,stepAcc:0,stride:0,alert:0,lift:0,tilt:0});
 C.g.visible=false;wingShadow.hide();cut=null;cineOffset=0;document.body.classList.remove('cine');$('sub').classList.remove('on');subT=0;moveTruck(farm.truck.position.z-80);for(const h of tail)h.visible=false;recLight.visible=false;$('slit').style.display='none';$('flash').style.opacity=0;setNV(false);updObj();for(const b of ['tbF','tbC','tbRun'])$(b).classList.remove('act')}
function setNV(on){$('tbF').classList.toggle('act',!!on);P.nv=on&&P.bat>0;renderer.domElement.classList.toggle('nv',P.nv);amb.intensity=P.nv?1.55:.63;amb.color.set(P.nv?0x95aebc:0x92b9d0);scene.fog.density=P.nv?.022:.032;
$('nvtag').textContent=P.nv?'NV ON':'NV OFF';$('noise').style.opacity=P.nv?.14:.043}
function timecode(seconds){
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,Math.floor(seconds)%60].map(n=>String(n).padStart(2,'0')).join(':')
}
let objT=0;
function updObj(){
 const before=$('obj').innerHTML,places={llaves:'Casa',gasolina:'Granero',candado:'Cementerio',correa:'Capilla'};
 const done=k=>k==='candado'?P.unlocked:P.got[k];
 $('obj').innerHTML=(cnt()===3?tr('Vuelve a la camioneta'):Object.keys(places).map(k=>
  `<div class="${done(k)?'ok':''}">${tr(places[k])} · ${tr(k==='candado'?'la llave del candado':NAMES[k])}</div>`).join(''))
  +`<div class="tapes">${tr('Cintas de Tomás')} ${P.tapes.length}/${STORY.tapes.length}</div>`
  +(P.bottles?`<div class="tapes">${tr('Botellas')} ${P.bottles} · ${TOUCH?'G':'[G]'} ${tr('lanzar')}</div>`:'');
 $('tbG').dataset.count=String(P.bottles);
 $('tbG').disabled=!P.bottles;
 if($('obj').innerHTML!==before){$('obj').classList.add('on');objT=6}
}
let msgT=0,currentMessage;
function msg(t,s=3){
 currentMessage=typeof t==='function'?t:()=>tr(t);
 $('msg').textContent=currentMessage();$('msg').style.opacity=1;msgT=s}
const cnt=()=>Object.keys(P.got).length;
// Filming the marks is optional. Keeping one in frame costs time and light.
const marks=[];
for(const [x,z,clue] of [[-32,24.22,'La cinta anterior también empezó en esta casa.'],[36,-18.78,'No era un espantapájaros. Lo ataron al poste.'],[-16.7,-80.78,'La campana no suena desde que le crecieron alas.']]){
 const map=canvasTex(256,256,g=>{
  g.strokeStyle='#eee8d0';g.lineWidth=7;
  for(const [a,b,c,d] of [[120,31,134,242],[28,74,229,87],[37,154,119,84],[213,161,130,84],[75,91,52,145],[174,92,197,142],[89,108,76,157],[160,109,178,155]]){
   g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
  }
  g.beginPath();g.arc(124,48,30,0,Math.PI*2);g.stroke();
  for(let i=0;i<600;i++)g.clearRect(rnd(0,256),rnd(0,256),rnd(1,7),3);
 });
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.55,1.55),new THREE.MeshBasicMaterial({map,transparent:true}));
 mesh.position.set(x,1.75,z);scene.add(mesh);
 marks.push({mesh,clue});
}
const finder=$('finder');
for(const [id,code] of [['tbCamera','KeyQ'],['tbZoom','KeyZ']]){
 const button=document.createElement('button');button.id=id;button.className='tb';button.innerHTML=TOUCH_ICONS[id];
 button.onclick=()=>act(code);$('tc').append(button);
}
function syncCameraLabels(){
 $('tbCamera').setAttribute('aria-label',tr('Cámara'));
 $('tbZoom').setAttribute('aria-label','Zoom 2×');
 $('tbP').setAttribute('aria-label',tr('Pausa y mapa'));
}
syncCameraLabels();
function cameraMode(raised,zoom){
 P.raised=raised;P.zoom=raised&&zoom;
 if(!P.zoom)micLevel=0;
 if(!raised)setNV(false);
 $('hud').classList.toggle('lowered',!P.raised);
 $('hud').classList.toggle('zoom',P.zoom);
 $('mic').hidden=!(P.zoom&&P.bat);
 $('tbCamera').classList.toggle('act',P.raised);
 $('tbZoom').classList.toggle('act',P.zoom);
 $('noise').style.visibility=P.raised?'visible':'hidden';
}
// Optical zoom still works after the mic and night vision lose power.
function powerDraw(){return (P.nv?1/82:0)+(P.zoom?1/328:0)}
function drainCamera(dt){
 if(!P.bat)return;
 const before=P.bat;
 P.bat=Math.max(0,P.bat-dt*powerDraw());
 if(before>.2&&P.bat<=.2){fx('switch',.17);fx('switch',.12,{delay:.17})}
 if(!P.bat){
  setNV(false);micLevel=0;fx('switch',.23);msg('Batería agotada',2.5);
 }
}
function updateTape(dt){
 const base=Number($('fov').value);
 const target=P.dead?($('steady').checked||reduced.matches?63:63-20*THREE.MathUtils.smoothstep(S.deadT,.1,.62)):P.zoom?2*Math.atan(Math.tan(base*Math.PI/360)/2)*180/Math.PI:
  !P.raised?base+12:P.sprint&&!$('steady').checked?base+6:base;
 camera.fov+=(target-camera.fov)*Math.min(1,dt*10);
 camera.updateProjectionMatrix();
 if(P.dead)return;
 const aim=camera.getWorldDirection(facing);
 $('mic').hidden=!(P.zoom&&P.bat);
 let hint=P.zoom?'2×':'';
 if(P.zoom&&P.bat){
  $('mic').style.setProperty('--level',Math.ceil(Math.min(1,micLevel)*10)*10+'%');
  micLevel=Math.max(0,micLevel-dt*2.8);
 }
 for(const mark of marks){
  const at=mark.mesh.position;
  mark.mesh.material.opacity=mark.done?.15:P.nv?1:.35;
  if(mark.done)continue;
  const ray=offset.subVectors(at,camera.position),distance=ray.length();
  if(distance>13||ray.normalize().dot(aim)<.978||blocked(P.pos.x,P.pos.z,at.x,at.z)){
   mark.time=0;continue;
  }
  hint=tr(TOUCH?'Marca · NV + 2×':'Marca · F + Z para grabar');
  if(P.nv&&P.zoom){
   mark.time+=dt;
   hint='● '+tr('GRABANDO')+'  '+Math.min(100,Math.floor(mark.time/1.65*100))+'%';
   if(mark.time>=1.65){
    mark.done=true;P.recordings++;P.bat=Math.min(1,P.bat+.25);
    fx('camera',.23);msg(()=>tr(mark.clue)+'  ·  '+tr('Batería +25%'),5);
    hint=tr('Prueba')+' '+P.recordings+'/3';
   }
  }else mark.time=0;
 }
 if(!hint&&P.nv&&P.bat<.2)hint=tr('BATERÍA BAJA');
 if(finder.textContent!==hint)finder.textContent=hint;
 const drain=powerDraw();
 const remaining=drain&&P.bat?Math.ceil(P.bat/drain)+'s':'';
 if($('charge').textContent!==remaining)$('charge').textContent=remaining;
}
function crossing(){
 const z0=clamp(P.pos.z+32,-100,100),z1=clamp(P.pos.z-48,-100,100);
 C.from=new THREE.Vector3(clamp(P.pos.x+4,-100,100),0,z0);
 C.to=new THREE.Vector3(clamp(P.pos.x-3,-100,100),0,z1);
 C.passYaw=Math.atan2(C.from.x-C.to.x,C.from.z-C.to.z);
 C.pos.copy(C.from);C.state='flyby';C.y=PASS_HEIGHT;C.g.visible=false;C.firstPass=true;C.passPeak=false;
}
function alarm(){
 if(C.state==='hunt')return;
 const b=bAt(P.pos);if(!b)return;
 if(C.state==='wait'){
  C.pos.copy(b.dOut);C.pos.z+=36;C.y=13;C.g.visible=true;C.fly=true;
 }else if(C.pos.distanceTo(b.dIn)>52)return;
 searchAt(b.dIn,15,'alarm');C.aware=.35;

}
function atGap(range){
 return blds.some(b=>Math.abs(P.pos.x-b.cx-2.35)<1.1&&Math.abs(P.pos.z-b.cz+b.d/2)<range);
}

// ---------- input ----------
function act(code){if(!S.running||P.dead)return;
 if(code==='Space'&&!P.hidden&&!P.crouch&&!P.airTime&&P.stam>.13){
  P.airTime=.001;P.vertical=6.4;P.stam-=.12;P.runningJump=P.sprint;
  fx('swish',.16,{rate:1.14});
 }
 if(code==='KeyQ'){cameraMode(!P.raised,false);fx('swish',.23)}
 if(code==='KeyZ'){cameraMode(true,!P.zoom);fx('camera',.23)}
 if(code==='KeyF'){cameraMode(true,P.zoom);if(P.bat<=0)msg('Sin batería');else{setNV(!P.nv);fx('switch',.23)}}
 if(code==='KeyC'||code==='ControlLeft'){
  if(P.airTime||(P.crouch&&atGap(.55)))return;
  P.crouch=!P.crouch;
 }
 if(code==='KeyE')use();
 if(code==='KeyG')throwBottle()}
addEventListener('keydown',e=>{
 if(cut){if(!e.repeat&&['Space','Enter'].includes(e.code)){e.preventDefault();endCut()}return}
 if(!e.repeat&&e.code==='Escape'&&!panel.open&&!$('pause').classList.contains('hide')){
  e.preventDefault();begin('pause');return
 }
 if(!S.running||P.dead||e.repeat)return;
 if(e.code==='Escape'){pauseGame();return}
 keys[e.code]=true;
 act(e.code);if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousedown',()=>mouseDown=true);addEventListener('mouseup',()=>mouseDown=false);
addEventListener('mousemove',e=>{if(!S.running||P.dead)return;if(document.pointerLockElement||mouseDown){P.yaw-=e.movementX*.000022*aimSensitivity();P.pitch=clamp(P.pitch-e.movementY*lookDirection()*.000022*aimSensitivity(),-1.4,1.4)}});
function lock(){try{const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function pauseGame(){
 // Losing focus mid-scene pauses as soon as the scene hands back control.
 if(cut){away=true;return}
 if(!S.running||P.dead||P.won)return;
 S.running=false;AC?.suspend();clearInput();$('tc').classList.remove('on');
 document.exitPointerLock?.();
 $('chapter').classList.remove('on');$('pause').classList.remove('hide');
 showPage(false);showLog();$('resume').focus({preventScroll:true});
}
addEventListener('blur',pauseGame);
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)S.lockOK=true;else if(S.lockOK)pauseGame()});
function begin(id){$(id).classList.add('hide');$('hud').hidden=false;initAudio();AC?.resume();if(id==='start')sound?.leave();else sound?.game();S.running=true;S.started=true;S.lockOK=false;if(TOUCH)$('tc').classList.add('on');else lock()}
$('go').onclick=()=>{
 if(modelState==='failed')return location.reload();
 if(modelState!=='ready')return;
 reset(true);begin('start');play('intro',afterIntro)
};
$('resume').onclick=()=>begin('pause');
$('retry').onclick=()=>{reset(false);begin('over');chapter(0)};$('again').onclick=()=>{reset(true);begin('win');play('intro',afterIntro)};
renderer.domElement.addEventListener('click',()=>{if(!TOUCH&&S.running&&!document.pointerLockElement)lock()});
// ---------- touch controls ----------
const joy={id:null,x:0,y:0,cx:0,cy:0},look={id:null,x:0,y:0};let tRun=false;
if(TOUCH){const J=$('joy'),K=$('knob'),R=58;
 const setK=()=>K.style.transform=`translate(${joy.x*R}px,${joy.y*R}px)`;
 J.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0],b=J.getBoundingClientRect();joy.id=t.identifier;joy.cx=b.left+b.width/2;joy.cy=b.top+b.height/2;joy.x=joy.y=0},{passive:false});
 addEventListener('touchmove',e=>{for(const t of e.changedTouches){
  if(t.identifier===joy.id){let dx=(t.clientX-joy.cx)/R,dy=(t.clientY-joy.cy)/R;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joy.x=dx;joy.y=dy;setK()}
  else if(t.identifier===look.id&&S.running&&!P.dead){P.yaw-=(t.clientX-look.x)*.000055*aimSensitivity();P.pitch=clamp(P.pitch-(t.clientY-look.y)*lookDirection()*.000055*aimSensitivity(),-1.4,1.4);look.x=t.clientX;look.y=t.clientY}}
  if(!(e.target.closest&&e.target.closest('.scr,dialog')))e.preventDefault()},{passive:false});
 for(const ev of ['gesturestart','gesturechange','gestureend','contextmenu','selectstart','dragstart'])addEventListener(ev,e=>e.preventDefault(),{passive:false});
 let lastT=0;addEventListener('touchend',e=>{const n=Date.now();if(n-lastT<350&&!(e.target.closest&&e.target.closest('button,dialog')))e.preventDefault();lastT=n},{passive:false});
 const end=e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;setK()}if(t.identifier===look.id)look.id=null}};
 addEventListener('touchend',end);addEventListener('touchcancel',end);
 renderer.domElement.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(look.id===null){look.id=t.identifier;look.x=t.clientX;look.y=t.clientY}e.preventDefault()},{passive:false});
 const tap=(id,fn)=>$(id).addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();fn()},{passive:false});
 tap('tbE',()=>act('KeyE'));tap('tbG',()=>act('KeyG'));tap('tbF',()=>{act('KeyF');$('tbF').classList.toggle('act',P.nv)});tap('tbC',()=>{act('KeyC');$('tbC').classList.toggle('act',P.crouch)});
 tap('tbP',pauseGame);tap('tbJump',()=>act('Space'));
 $('tbRun').addEventListener('touchstart',e=>{e.preventDefault();tRun=true;$('tbRun').classList.add('act')},{passive:false});
 const stopRun=e=>{tRun=false;$('tbRun').classList.remove('act')};$('tbRun').addEventListener('touchend',stopRun);$('tbRun').addEventListener('touchcancel',stopRun)}
// ---------- interaction ----------
let focus=null;
function use(){if(P.hidden){const w=P.hidden;hands.hide(false);P.exitWard=w;w.anim=.92;C.sawHide=false;P.hidden=null;P.pos.copy(w.front);P.yaw=w.camYaw;$('slit').style.display='none';fx('door',.23);return}
 if(!focus?.on)return;const o=focus;focus=null;
 if(o.kind==='door'){if(doors.toggle(o,P,P.sprint)){hands.touch(o);predator.noise(o.pos,P.sprint?25:11)}}
 else if(o.kind==='bat'){o.on=false;o.mesh.visible=false;P.bat=Math.min(1,P.bat+.4);fx('switch',.23);msg('Batería +40%',2)}
 else if(o.kind==='obj'&&o.id==='correa'&&!P.unlocked){msg('La correa está encadenada al altar. El candado necesita una llave.',3.5);fx('lock',.32)}
 else if(o.kind==='padkey'){o.on=false;o.mesh.visible=false;P.unlocked=true;padlock.visible=false;updObj();fx('keys',.23);msg('Una llave oxidada sobre una tumba sin nombre. Abre el candado de la capilla.',4)}
 else if(o.kind==='obj'){o.on=false;o.mesh.visible=false;P.got[o.id]=1;updObj();fx(o.id==='llaves'?'keys':'swish',.23);const n=cnt();msg(n<3?()=>tr('Tienes {item}. Algo se movió allá afuera.').replace('{item}',tr(NAMES[o.id])):'Ya tienes todo. Vuelve a la camioneta.',3.5);alarm();
  if(n<3)chapter(n);else play('finale',afterFinale)}
 else if(o.kind==='bottle'){if(P.bottles>=3){msg('No puedes cargar más botellas',2);o.on=true;return}o.on=false;o.mesh.visible=false;P.bottles++;updObj();fx('bottle',.23);if(P.bottles===1)msg('Lanza la botella con G para distraerlo',3.5)}
 else if(o.kind==='tape'){o.on=false;o.mesh.visible=false;P.tapes.push(o.id);updObj();fx('camera',.19,{rate:.74});
  subtitle(()=>tr('CINTA 06')+' · '+P.tapes.length+'/'+STORY.tapes.length+' — '+tr(STORY.tapes[o.id].line),9)}
 else if(o.kind==='ward'){
  o.startEye=camera.position.clone();o.startYaw=P.yaw;o.startPitch=P.pitch;
  // Only a witness can follow the player straight to the cabinet.
  C.sawHide=C.state==='hunt'&&!predator.locked&&sees();
  o.anim=.92;P.exitWard=null;hands.hide(true);P.airTime=P.altitude=P.vertical=0;P.hidden=o;
  if(o.inspected)msg('Ya revisó este armario. Puede volver.',3);
  $('tbC').classList.remove('act');P.yaw=o.camYaw;P.pitch=0;P.crouch=false;
  $('slit').style.display='none';fx('shut',.23);
 }
 else if(o.kind==='truck'){const miss=['llaves','gasolina','correa'].filter(k=>!P.got[k]);if(miss.length)msg(()=>tr('Faltan')+': '+miss.map(k=>tr(NAMES[k])).join(', '),3);else win()}}
function engine(){fx('engine',.51)}
function win(){$('tc').classList.remove('on');P.won=true;weatherAudio();S.running=false;
 play('ending',()=>P.tapes.length===STORY.tapes.length?play('truth',showWin):showWin())}
function showWin(){document.exitPointerLock?.();
 const m=S.t/60|0,s=S.t%60|0;$('winT').textContent=`● ${tr('PRUEBAS')} ${P.recordings}/3 · ${tr('CINTAS')} ${P.tapes.length}/${STORY.tapes.length} · ${m}:${String(s).padStart(2,'0')}`;
 $('winTruth').hidden=P.tapes.length<STORY.tapes.length;$('win').classList.remove('hide')}
function die(){
 predator.cancel();
 $('hud').hidden=true;$('tc').classList.remove('on');$('sub').classList.remove('on');subT=0;P.dead=true;weatherAudio();S.deadT=0;P.hidden=null;$('slit').style.display='none';stopThreat();setNV(false);
 fx('roar',.68);
 fx('boots1',.44,{rate:.6});
 // Face the attacker on its actual approach, including when backed into a corner.
 const direction=C.pos.clone().sub(P.pos);
 if(direction.lengthSq()<.001)direction.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
 direction.setLength(1.17);
 const at=P.pos.clone().add(direction);
 if(!blocked(P.pos.x,P.pos.z,at.x,at.z))C.pos.copy(at);
 C.y=0;C.yaw=Math.atan2(-direction.x,-direction.z);C.g.visible=true
}
// ---------- bottles ----------
// A thrown bottle flies on a simple arc and breaks on the ground or a wall.
// The creature goes to look unless it can already see you.
const thrown=[];
function throwBottle(){
 if(!P.bottles||P.hidden)return;
 P.bottles--;updObj();
 const dir=camera.getWorldDirection(new THREE.Vector3()),mesh=bottleMesh();
 mesh.position.copy(camera.position).addScaledVector(dir,.4);scene.add(mesh);
 // Hearing the impact later cannot reveal where an unnoticed throw started.
 const observed=!predator.locked&&(sees()||predator.audible(P.pos,14));
 thrown.push({mesh,origin:observed?P.pos.clone():null,v:dir.multiplyScalar(14).add(new THREE.Vector3(0,3.2,0))});
 fx('swish',.23)
}
function lure(at,origin=null){
 if(predator.locked||['wait','flyby'].includes(C.state)||C.pos.distanceTo(at)>60||(C.state==='hunt'&&sees()))return false;
 const wise=++C.lures>2;
 if(wise&&!origin){
  msg('Ya no cae con las botellas.',2.5);
  return false;
 }
 if(wise)msg('Ya no cae con las botellas. Viene hacia donde la lanzaste.',3.5);
 searchAt(wise?origin:at,10,'glass');C.aware=Math.min(C.aware,.6);return true
}
function updateThrows(dt){
 for(let i=thrown.length-1;i>=0;i--){
  const b=thrown[i],p=b.mesh.position;
  b.v.y-=9.8*dt;p.addScaledVector(b.v,dt);b.mesh.rotation.x+=dt*11;b.mesh.rotation.z+=dt*7;
  const wall=p.y<3&&cols.some(c=>!c.low&&p.x>c.x0&&p.x<c.x1&&p.z>c.z0&&p.z<c.z1);
  if(p.y>.05&&!wall&&Math.abs(p.x)<118&&Math.abs(p.z)<118)continue;
  scene.remove(b.mesh);thrown.splice(i,1);
  const at=new THREE.Vector3(p.x,0,p.z),far=clamp(P.pos.distanceTo(at)/40,0,1);
  fx('glass',.54*(1-far*.7));
  lure(at,b.origin)
 }
}
// ---------- cutscenes ----------
// A scene is a list of shots from story.js. While one plays the game is paused,
// the HUD gives way to letterbox bars and any skip key ends the scene.
let cut=null,away=false,cineOffset=0,subT=0,currentSub,truckSpeed=0;
const V3=a=>new THREE.Vector3(...a);
function subtitle(text,s){currentSub=typeof text==='function'?text:()=>tr(text);$('sub').textContent=currentSub();$('sub').classList.add('on');subT=s}
function chapter(i){
 const [number,title]=STORY.chapters[i],card=$('chapter');
 card.innerHTML=`<small>${tr(number)}</small><b>${tr(title)}</b>`;
 card.classList.remove('on');void card.offsetWidth;card.classList.add('on')
}
$('chapter').onanimationend=()=>$('chapter').classList.remove('on');
// Tail lights only glow once the engine catches.
const tail=[-1,1].map(s=>farm.halo(farm.truck,s*.85,.9,2.62,1.3,0xff2a12,.85));
function moveTruck(d){farm.truck.position.z-=d;head.position.z-=d;head.target.position.z-=d}
function standAt(x,z,yaw){
 Object.assign(C,{y:0,yaw,fly:false,approach:null});C.pos.set(x,0,z);C.g.visible=true;
 C.g.position.set(x,0,z);C.g.rotation.y=yaw;C.resetPose();
 C.tor.position.set(0,1.148,0);C.tor.rotation.set(.043,0,0);C.head.rotation.set(-.034,0,.029);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  C['a'+side].rotation.set(.023,0,-sign*.069);
  C['e'+side].rotation.x=-.044;

 }
}
const CUES={
 sputter:{start(){for(let i=0;i<3;i++)fx('engine',.35,{length:.49,delay:.3+i*.6,rate:.76})},
  tick(dt,t){head.intensity=t>2.4?0:Math.random()<.35?.35:2.4}},
 bell:{start(){for(let i=0;i<3;i++)fx('bell',.36,{delay:i*1.4})}},
 // The body stays hidden on the road. Only its shadow on the grass slowly
 // unfolds its wings, with a heavy step and a breath of air.
 lurk:{start(){standAt(.4,46,Math.PI);C.g.visible=false;fx('boots1',.34,{rate:.5,delay:.7})},tick(dt,t){
   C.g.visible=false;
   wingShadow.show(3,45.8,Math.PI+.12,Math.PI*(1-clamp((t-.6)/2.4,0,1)),clamp(t/.7,0,1)*.95,.3,.6);
   if(t>3.05&&!cut.flapped){cut.flapped=true;fx('flap',.62,{rate:.55})}
  }},
 // A blurred, darkened glimpse as it launches: too fast and dim to read.
 takeoff:{start(){renderer.domElement.style.filter='blur(5px) brightness(.45) contrast(1.15)';
   Object.assign(C,{fly:true,y:.3,dive:0,bank:0,phase:0});C.pos.set(.4,0,46);C.yaw=Math.PI;C.g.visible=true;
   fx('flap',.95,{rate:.62});fx('flap',.85,{rate:.7,delay:.3});fx('swish',.5,{rate:.6,delay:.15})},
  tick(dt,t){const k=clamp(t/1.7,0,1),previous=C.phase;
   C.y=.3+13*k*k;C.pos.z=46+9*k*k;C.phase+=dt*10;
   if(Math.sin(C.phase)>=0&&Math.sin(previous)<0)fx('flap',.8*(1-.5*k),{rate:.68});
   animateCreature(dt,0,true,false,12);
   wingShadow.show(C.pos.x+1.6,C.pos.z-1,Math.PI,C.phase,.85*(1-k),.22);
  }},
 ignite:{start(){truckSpeed=0;engine();for(const h of tail)h.visible=true},tick(dt,t){head.intensity=t<1.3?(Math.random()<.5?.3:2.6):3}},
 drive:{tick(dt){truckSpeed+=dt*2.4;moveTruck(truckSpeed*dt)}},
 watch:{start(){standAt(2.2,86,Math.PI)},tick(dt){truckSpeed+=dt*2.4;moveTruck(truckSpeed*dt)}},
 rec:{start(){for(const o of inter)if(o.kind==='bat')o.mesh.visible=false},tick(dt,t){recLight.visible=t%1.2<.7}}
};
function play(name,done){
 stopThreat();predator.cancel();
 cut={name,shots:STORY.scenes[name],i:-1,clock:0,done};
 away=false;setNV(false);S.running=false;clearInput();$('hud').hidden=true;$('tc').classList.remove('on');$('chapter').classList.remove('on');
 document.body.classList.add('cine');beam.intensity=0;camera.fov=48;camera.updateProjectionMatrix();
 nextShot()
}
function nextShot(){
 const shot=cut.shots[++cut.i];
 wingShadow.hide();renderer.domElement.style.filter='';
 if(!shot)return endCut();
 Object.assign(cut,{shot,t:0,boomed:false,from:V3(shot.from),to:V3(shot.to),look:V3(shot.look),lookTo:V3(shot.lookTo||shot.look)});
 // weather.js strikes when (t+24)%31 reaches 0, so shift the storm clock to land one on cue.
 if(shot.flash!=null)cineOffset=((7-S.t-cut.clock-shot.flash)%31+31)%31;
 if(shot.line)subtitle(shot.line,shot.dur+.4);
 CUES[shot.cue]?.start?.()
}
function tickCut(dt){
 cut.t+=dt;cut.clock+=dt;
 const shot=cut.shot,k=$('steady').checked||reduced.matches?0:THREE.MathUtils.smoothstep(cut.t,0,shot.dur);
 camera.position.lerpVectors(cut.from,cut.to,k);
 camera.lookAt(facing.lerpVectors(cut.look,cut.lookTo,k));
 if(shot.flash!=null&&!cut.boomed&&cut.t>shot.flash+.8){cut.boomed=true;thunder(1)}
 CUES[shot.cue]?.tick?.(dt,cut.t);
 if(cut.t>=shot.dur)nextShot()
}
function endCut(){
 const scene=cut;cut=null;cineOffset=0;recLight.visible=false;wingShadow.hide();renderer.domElement.style.filter='';
 document.body.classList.remove('cine');$('sub').classList.remove('on');subT=0;
 scene.done()
}
function resumePlay(){S.running=true;$('hud').hidden=false;if(TOUCH)$('tc').classList.add('on');if(away){away=false;pauseGame()}}
function afterIntro(){
 C.silhouette(false);C.resetPose();
 Object.assign(C,{state:'wait',timer:PASS_DELAY,y:30,fly:false,lift:0,phase:0,twitch:0});C.pos.set(-90,0,20);C.g.visible=false;
 resumePlay();chapter(0);msg('La camioneta no arranca. Sigue el camino hasta la casa.',4)
}
// The bell sends it to intercept the return route, regardless of which
// repair part the player picked up last. Skipping the shot must do the same.
function afterFinale(){
 // It leaves the finale in the air and comes down somewhere on the road.
 standAt(.4,46,Math.PI);C.fly=true;C.y=10;
 C.contact=C.sawHide=false;C.pv.setScalar(0);C.aware=.5;
 searchAt(V3([.4,0,23]),14,'bell');
 resumePlay();chapter(3);msg('Vuelve a la camioneta',3)
}
function showPage(tapes){
 $('logPage').hidden=!tapes;$('mapPage').hidden=tapes;
 $('mapTab').setAttribute('aria-pressed',String(!tapes));
 $('logTab').setAttribute('aria-pressed',String(tapes));
}
$('mapTab').onclick=()=>showPage(false);
$('logTab').onclick=()=>showPage(true);
function showLog(){
 $('pauseTime').textContent=timecode(S.t);
 $('pauseChapter').textContent=STORY.chapters[cnt()].map(tr).join(' · ');
 $('pauseObj').innerHTML=$('obj').innerHTML;
 $('tapeCount').textContent=P.tapes.length+'/'+STORY.tapes.length;
 $('emptyTapes').hidden=!!P.tapes.length;
 $('fieldMap').setAttribute('aria-label',tr('Mapa de la granja'));
 if(!$('pause').classList.contains('hide'))drawFieldMap($('fieldMap'),P,fields,paths,blds,tr);
 $('log').innerHTML=P.tapes.map(i=>`<li>${tr(STORY.tapes[i].line)}</li>`).join('');
 $('logWrap').hidden=!P.tapes.length
}
$('skip').onclick=()=>{if(cut)endCut()};
// ---------- creature AI ----------
const inCorn=p=>cornAt(p.x,p.z);
function sees(){
 if(!C.g.visible||C.state==='wait'||P.hidden)return false;
 const dx=P.pos.x-C.pos.x,dz=P.pos.z-C.pos.z,d=Math.hypot(dx,dz);
 const air=C.y>3,corn=inCorn(P.pos);
 if(air&&(bAt(P.pos)||P.crouch&&corn))return false;
 const range=(corn?(P.crouch?3.5:11):P.crouch?20:34)*(P.raised?1:.76)*(air?1.2:1);
 if(d>range)return false;
 // A pass exposes a wider strip, with a small blind spot behind the wings.
 const bearing=(Math.sin(C.yaw)*dx+Math.cos(C.yaw)*dz)/Math.max(.01,d);
 if(d>(air?4:1.45)&&bearing<(air?-.04:.3))return false;
 return !blocked(C.pos.x,C.pos.z,P.pos.x,P.pos.z);
}
// A half-metre grid includes furniture and low fences, which block walking
// but not visibility. The creature cannot follow the player through crawl gaps.
const navSize=475,navMid=237,navCount=navSize*navSize;
const walls=new Uint8Array(navCount),nextCell=new Int32Array(navCount),queue=new Int32Array(navCount);
for(let n=0;n<navSize;n++){
 walls[n]=walls[navCount-1-n]=walls[n*navSize]=walls[n*navSize+navSize-1]=1;
}
for(const {x0,x1,z0,z1} of cols){
 for(let z=Math.ceil((z0-.46)*2);z<=(z1+.46)*2;z++){
  for(let x=Math.ceil((x0-.46)*2);x<=(x1+.46)*2;x++){
   walls[(z+navMid)*navSize+x+navMid]=1;
  }
 }
}
const cellIndex=(x,z)=>(Math.round(z*2)+navMid)*navSize+Math.round(x*2)+navMid;
const cellPoint=n=>new THREE.Vector3((n%navSize-navMid)*.5,0,(Math.floor(n/navSize)-navMid)*.5);
function walkableCell(p){
 const i=cellIndex(p.x,p.z);
 if(!walls[i])return i;
 for(let radius=1;radius<=5;radius++){
  let best=Infinity,found;
  for(let j=-radius;j<=radius;j++)for(let k=-radius;k<=radius;k++){
   const n=i+j*navSize+k;
   if(walls[n]!==0)continue;
   const d=cellPoint(n).distanceToSquared(p);
   if(d<best){best=d;found=n}
  }
  if(found!==undefined)return found;
 }
 return i;
}
// Reuse the reverse breadth-first search while following a stationary target.
let destination=-1;
const steps=[1,-1,navSize,-navSize];
function nav(goal){
 const start=walkableCell(C.pos),end=walkableCell(goal);
 if(start===end)return goal;
 if(end!==destination||!nextCell[start]){
  destination=end;nextCell.fill(0);
  let head=0,tail=1;queue[0]=end;nextCell[end]=end;
  while(head<tail&&!nextCell[start]){
   const n=queue[head++];
   for(let i=0;i<4;i++){
    const near=n+steps[i];
    if(walls[near]||nextCell[near])continue;
    nextCell[near]=n;queue[tail++]=near;
   }
  }
 }
 if(!nextCell[start])return goal;
 // Cut corners only if the whole segment stays clear, including the
 // creature's radius. This also prevents oscillation at a doorway.
 let n=start;
 for(let i=0;i<12&&n!==end;i++)n=nextCell[n];
 const point=cellPoint(n);
 const dx=point.x-C.pos.x,dz=point.z-C.pos.z;
 for(let i=1;i<30;i++){
  if(walls[cellIndex(C.pos.x+dx*i/30,C.pos.z+dz*i/30)])return cellPoint(nextCell[start]);
 }
 return point;
}
// Start climbing before reaching the expanded roof line. Land outside
// the front entrance and resume pathfinding on foot.
const airObstacles=[
 ...blds.map(b=>({...b,height:b.name==='capilla'?20:b.name==='granero'?16:10})),
 {cx:24,cz:1,w:16,d:7,height:24,dOut:new THREE.Vector3(24,0,7)},
 {cx:16,cz:49,w:5,d:2,height:17,dOut:new THREE.Vector3(16,0,53)}
];
function flightHeight(goal,base){
 let height=base;
 const delta=goal?goal.clone().sub(C.pos).normalize():new THREE.Vector3();
 for(const b of airObstacles){
  for(let i=0;i<=16;i+=2){
   if(Math.abs(C.pos.x+i*delta.x-b.cx)<b.w/2+4&&Math.abs(C.pos.z+i*delta.z-b.cz)<b.d/2+4){
    height=Math.max(height,b.height);break;
   }
  }
 }
 return height;
}
// Two times in five it patrols the parts still missing, or the truck once all are found.
function guardPick(){const need=inter.filter(o=>o.kind==='obj'&&o.on),spot=cnt()===3?farm.truck.position:need.length?need[Math.random()*need.length|0].pos:null;
 if(spot)for(let i=0;i<8;i++){const v=new THREE.Vector3(clamp(spot.x+rnd(-12,12),-105,105),0,clamp(spot.z+rnd(-12,12),-105,105));if(!bAt(v)&&!walls[cellIndex(v.x,v.z)])return v}return null}
// Look for a cabinet near the last sighting, regardless of occupancy.
// Only a physical visit makes a cabinet familiar.
function searchAt(at,time,clue='sight'){
 Object.assign(C,{state:'search',search:time,check:null,inspectTime:0,clue,approach:null});
 C.tgt.copy(at);C.last.copy(at);
 if(clue!=='sight')return;
 let best=7;
 for(const w of wards){
  const d=w.front.distanceTo(at);
  if(d<best&&!blocked(at.x,at.z,w.front.x,w.front.z)){best=d;C.check=w}
 }
}
// When it loses sight it runs to where you were heading, not where it last saw you.
function predict(){const p=C.last.clone().addScaledVector(C.pv,1.6);p.x=clamp(p.x,-105,105);p.z=clamp(p.z,-105,105);if(!walls[cellIndex(p.x,p.z)])C.last.copy(p)}
function roamPick(){
 if(Math.random()<.4){const v=guardPick();if(v)return v}
 const rad=clamp(40-cnt()*8,16,40);
 for(let i=0;i<10;i++){
  const a=rnd(0,6.28),d=rnd(rad*.6,rad);
  const v=new THREE.Vector3(clamp(C.pos.x+Math.cos(a)*d,-105,105),0,clamp(C.pos.z+Math.sin(a)*d,-105,105));
  if(!bAt(v)&&!walls[cellIndex(v.x,v.z)])return v;
 }
 return new THREE.Vector3(0,0,0)
}
function startFlyby(){
 C.firstPass=false;C.from=C.pos.clone();C.to=guardPick()||roamPick();
 C.state='flyby';C.fly=true;C.approach=null;C.g.visible=true;
}
function cUpdate(dt){
 doors.update(dt);
 const items=cnt(),pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);let goal=null,speed=0,goalY=0;
 if(C.state==='wait'){
  // Waiting beside the truck, even after skipping the intro, never triggers a reveal.
  if(Math.hypot(P.pos.x-.4,P.pos.z-75)<PASS_RADIUS&&!items&&!P.tapes.length)return;
  C.timer-=dt;
  if(C.timer<0)crossing();
  return;
 }
 const see=!predator.locked&&sees();
 const clue=predator.sense(dt,see,pd);
 if(see){
  if(C.contact&&dt)C.pv.lerp(P.pos.clone().sub(C.pp).multiplyScalar(1/dt).clampLength(0,7),Math.min(1,dt*6));
  else C.pv.setScalar(0);
  C.pp.copy(P.pos);
 }
 C.contact=see;
 let pass=null;
 if(C.state==='flyby'&&!C.firstPass){
  if(see){C.state='roam';C.tgt.copy(C.pos);C.flyT=rnd(30,55)}
  else if(clue)searchAt(clue.point,8,clue.kind);
 }
 if(C.state==='flyby'){goal=C.to;speed=C.firstPass?PASS_SPEED:14;goalY=C.firstPass?PASS_HEIGHT:15;C.fly=true;if(C.firstPass)C.g.visible=false;
  if(Math.hypot(C.pos.x-C.to.x,C.pos.z-C.to.z)<3){if(C.firstPass)C.g.visible=true;C.state='roam';C.tgt=roamPick();C.flyT=rnd(30,55)}}
 else{
  if(C.state!=='hunt'){if(see){C.aware+=dt*(1.4+2.5*(1-pd/34));}else C.aware=Math.max(0,C.aware-dt*.15);
   if(see&&C.aware>=1){C.state='hunt';C.check=null;C.clue='sight';C.last.copy(P.pos);C.lost=0;C.aware=1;msg('¡CORRE!',1.5);fx('roar',.34,{rate:1.18,pan:panAt(C.pos)})}}
  if(clue&&C.state!=='hunt')searchAt(clue.point,clue.kind==='scent'?5:8,clue.kind);
  if(C.state==='roam'){C.flyT-=dt;if(C.flyT<0&&!see&&!C.fly&&!bAt(C.pos)&&flightHeight(null,0)===0){startFlyby();return}
   if(see){speed=0;goal=null;C.face=P.pos}else{if(C.wait>0){C.wait-=dt}else{goal=C.tgt;speed=2.3;if(!C.fly&&C.pos.distanceTo(C.tgt)<1.5){C.tgt=roamPick();if(Math.random()<.35)C.wait=rnd(2,5)}}}}
  else if(C.state==='search'&&C.check){goal=C.check.front;speed=3.3;C.search-=dt;
   if(C.search<0)C.check=null;
   else if(!C.fly&&C.pos.distanceTo(goal)<1.3&&!blocked(C.pos.x,C.pos.z,goal.x,goal.z,true)){
    speed=0;C.face=C.check.pos;C.inspectTime+=dt;
    if(C.inspectTime>.85){
     if(C.check.inspected&&P.hidden===C.check)return die();
     C.check.inspected=true;C.check=null;
    }
   }else C.inspectTime=0;
  }
  else if(C.state==='search'){goal=C.tgt;speed=3.3;C.search-=dt;if(!C.fly&&C.pos.distanceTo(C.tgt)<1.3){C.tgt=new THREE.Vector3(clamp(C.last.x+rnd(-7,7),-105,105),0,clamp(C.last.z+rnd(-7,7),-105,105));if(bAt(C.tgt)&&!bAt(C.last))C.tgt.copy(C.last)}if(C.search<0){C.aware=0;C.state='roam';C.tgt=roamPick()}}
  else if(C.state==='hunt'&&!predator.locked){
   speed=5.1+.3*items;
   if(C.sawHide&&P.hidden){
    goal=P.hidden.front;
    if(C.y<1.2&&C.pos.distanceTo(goal)<1.3&&!blocked(C.pos.x,C.pos.z,goal.x,goal.z))return die();
   }else if(see){
    C.last.copy(P.pos);C.clue='sight';C.lost=0;goal=C.last;
   }else if(clue){
    // Hearing does not maintain visual pursuit through a closed door.
    C.pv.setScalar(0);C.aware=.35;searchAt(clue.point,8,clue.kind);
    goal=C.tgt;speed=3.3;
   }else{
    if(!C.lost)predict();
    C.lost+=dt;goal=C.last;
    if(C.lost>4.5||C.pos.distanceTo(C.last)<1.2){
     searchAt(C.last,10,C.clue||'sight');C.aware=.2;C.sawHide=false;
      if(!C.fly&&!bAt(C.pos)&&!bAt(C.last)&&Math.random()<.45&&flightHeight(null,0)===0){C.fly=true;C.approach=null;fx('flap',.5*Math.pow(clamp(1-pd/40,0,1),1.2),{rate:.7,pan:panAt(C.pos)})}
    }
   }
  }
  pass=predator.attack(dt,see,pd);
  if(pass){goal=pass.goal;speed=pass.speed;goalY=pass.height}
  else if(C.fly){
   speed=Math.max(speed,10);
   // Keep the approach even if the player moves or disappears during descent.
   if(!C.approach){
    const target=goal||C.pos;
    const building=airObstacles.find(b=>Math.abs(target.x-b.cx)<b.w/2+4&&Math.abs(target.z-b.cz)<b.d/2+4);
    if(building)C.approach=building.dOut.clone().add(new THREE.Vector3(0,0,5));
   }
   if(C.approach)goal=C.approach;
   const landing=(!goal||C.pos.distanceTo(goal)<5)&&flightHeight(null,0)===0;
   goalY=landing?0:8;
   if(landing&&C.y<.6){C.fly=false;C.stuck=0;C.approach=null}
  }
 }
 if(C.fly&&!pass){
  const safe=flightHeight(goalY===0?null:goal,goalY);
  if(safe>goalY&&C.y<safe-2)speed*=.35;
  goalY=safe;
 }
 // move
 C.y+=(goalY-C.y)*Math.min(1,dt*(pass?7:C.state==='flyby'?1:1.6));if(!C.fly&&C.y<.05)C.y=0;
 let moved=0;
 if(goal&&speed>0){const tg=(pass||C.state==='flyby'||(C.fly&&C.y>3))?goal:nav(goal);const dx=tg.x-C.pos.x,dz=tg.z-C.pos.z,d=Math.hypot(dx,dz);
  if(d>.05){const st=Math.min(d,speed*dt),ox=C.pos.x,oz=C.pos.z;C.pos.x+=dx/d*st;C.pos.z+=dz/d*st;if(!(C.fly&&C.y>2.5))collide(C.pos,.45);moved=Math.hypot(C.pos.x-ox,C.pos.z-oz);
   C.yaw=lerpA(C.yaw,Math.atan2(dx,dz),dt*6);
   if(!C.fly&&C.state!=='flyby'){if(moved<st*.3)C.stuck+=dt;else C.stuck=Math.max(0,C.stuck-dt);if(C.stuck>1.3){
    const b=bAt(C.pos);
    if(b){C.state='search';C.tgt.copy(b.dIn);C.search=4;C.aware=0}
    else C.fly=true;
    C.stuck=0
   }}}}
 else if(C.face){C.yaw=lerpA(C.yaw,Math.atan2(C.face.x-C.pos.x,C.face.z-C.pos.z),dt*3)}
 C.face=null;
 // contact
 if(!P.hidden&&(!predator.locked||(!bAt(P.pos)&&!(P.crouch&&inCorn(P.pos))))&&C.y<1.2&&C.state!=='flyby'&&C.pos.distanceTo(P.pos)<(predator.locked?1.16:1.4)&&
    !blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z,true))return die();
 // sounds
 const air=C.fly||C.state==='flyby',pace=2.8;
 sound?.hunt(C.state==='hunt'&&!cut&&!P.dead&&!P.won);
 searchVoice(dt,moved,air,pd);
 const previousPhase=C.phase,beat=Math.floor(previousPhase/Math.PI);
 const unseenPass=C.state==='flyby'&&C.firstPass;
 // Slow the wing cycle and draw the elbows aft in the committed glide.
 // The unseen pass beats hard and fast so the wings are what the player hears.
 C.phase+=air?dt*(unseenPass?11:7)*(1-.76*C.dive):moved*pace;
 if(!air&&Math.floor(C.phase/Math.PI)!==beat){
  creatureSound(.14,170,.5*Math.pow(clamp(1-pd/35,0,1),2))
 }
 if(air&&Math.sin(C.phase)>=0&&Math.sin(previousPhase)<0){
  if(unseenPass){
   // Heavy, deep wingbeats swelling out of the dark and right over the player's head.
   const v=Math.pow(clamp(1-pd/42,0,1),1.4);
   fx('flap',.95*v,{pan:panAt(C.pos),rate:.78});
   if(pd<14)fx('flap',.7*v,{pan:panAt(C.pos),rate:.66,delay:.08});
  }else creatureSound(.28,260,.6*Math.pow(clamp(1-pd/60,0,1),2));
 }
 if(unseenPass&&!C.passPeak&&pd<5){C.passPeak=true;fx('flap',1,{rate:.6,pan:panAt(C.pos)})}
 if(unseenPass)wingShadow.show(C.pos.x,C.pos.z,C.passYaw,C.phase,clamp(C.pos.distanceTo(C.from)/10,0,1)*clamp(Math.hypot(C.pos.x-C.to.x,C.pos.z-C.to.z)/10,0,1));
 else if(air&&C.g.visible&&C.y>2.5&&pd<45)wingShadow.show(C.pos.x,C.pos.z,C.yaw+Math.PI,C.phase,clamp((C.y-2.5)/3,0,1)*clamp(1-pd/45,0,1)*.8);
 else wingShadow.hide();
 animateCreature(dt,moved,air,see,pd);
}
function animateCreature(dt,moved,air,see,pd){
 const cycle=2*Math.PI,pace=2.8;
 // Ground motion follows distance travelled. Blend the joints through takeoff and landing.
 const blend=1-Math.exp(-10*dt),sw=Math.sin(C.phase);
 C.stride+=((air||!dt?0:clamp(moved/(dt*2.2),0,1))-C.stride)*blend;
 C.lift+=((air?1:0)-C.lift)*blend;
 C.alert+=((C.state==='hunt'?1:0)-C.alert)*blend;
 C.stalk=(C.stalk||0)+(((C.state==='search'&&!air)?1:0)-(C.stalk||0))*blend;
 const {lift,alert,stride}=C,step=Math.cos(C.phase-.42)*stride;
 const breath=Math.sin(S.t*3.4);
 const stance=.357-.062*alert;
 const hip=1.134-stride*(.081+.018*alert-.03*Math.cos(2*C.phase-stance*cycle))-.075*C.stalk*(1-lift);
 C.coat.rotation.set(-.035+.048*step-.42*lift-.11*alert,.108*step,.028*stride*sw);
 C.hat.rotation.x=-.028+.024*stride*Math.sin(2*C.phase-.44)-.023*lift;
 C.jaw.rotation.x=.008+.022*alert+.007*breath;
 C.tor.rotation.set(.062+.91*lift+(.204+.039*Math.sin(2*C.phase))*alert*(1-lift)+.018*breath,-.158*step+.036*breath,.047*step+.029*lift*sw);
 C.tor.rotation.z+=C.bank+.065*stride*Math.sin(C.phase)*(1-lift);C.tor.rotation.x+=.29*C.dive+.24*C.stalk*(1-lift);
 C.tor.position.set(-.046*step,hip+.008*breath+.065*sw*lift,.017*stride*Math.sin(C.phase*2));
 const turn=see?lerpA(C.yaw,Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z),1)-C.yaw:C.state==='search'?.72*Math.sin(S.t*2.5):0;
 C.head.rotation.y+=(clamp(turn,-.8,.8)-C.tor.rotation.y-C.head.rotation.y)*blend;
 C.twitch-=dt;
 if(C.twitch<0){C.twitch=rnd(.65,2.7);C.tilt=rnd(-.24,.21)}
 C.head.rotation.z+=((1-alert)*C.tilt-C.head.rotation.z)*blend;
 C.head.rotation.x+=(-C.tor.rotation.x+Math.atan2(.37,see?Math.max(pd,1):14)+.038*breath+.25*lift-C.head.rotation.x)*blend;
 const confined=bAt(C.pos)||blds.some(b=>Math.abs(C.pos.x-b.cx)<b.w/2+1.8&&Math.abs(C.pos.z-b.cz)<b.d/2+1.8);
 const spread=lift+(1-lift)*alert*(confined?.08:.54);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,knee=C['k'+side],leg=C['l'+side],wing=C['w'+side];
  // The foot travels backwards at body speed in stance. Solve a two-link
  // leg to meet it, then lift the toe and recover before the next footfall.
  const phase=((C.phase/cycle+(sign>0?.5:0))%1+1)%1;
  const swing=clamp((phase-stance)/(1-stance),0,1),bend=Math.sin(Math.PI*swing);
  const forward=(stance*.5-phase+swing*swing*(3-2*swing))*cycle/(pace*creatureScale)*stride;
  // Distances from the rig after the slight inward roll of the thighs.
  // The shin points 4.8 degrees back in bind pose. Compensate that offset
  // and lift the ankle by the projected length of the claws on toe-off.
  const toe=.31*bend*bend*stride;
  const ankle=side==='L'?.141:.137;
  const drop=hip-ankle-.29*Math.sin(toe)-stride*(.105+.07*alert)*bend*bend;
  const upper=.503,lower=.534;
  const flex=Math.acos(clamp((drop*drop+forward*forward-upper*upper-lower*lower)/(2*upper*lower),-1,1));
  const thigh=-Math.atan2(forward,drop)-Math.atan2(lower*Math.sin(flex),upper+lower*Math.cos(flex))+.011;
  leg.position.y=hip;leg.rotation.z=-sign*.078;
  knee.rotation.x=(flex-.095)*(1-lift)+.51*lift;
  leg.rotation.x=thigh*(1-lift)+lift*(.55+.13*sign);
  C['boot'+side].rotation.x=(toe-thigh-flex+.095)*(1-lift);
  const armSwing=-sign*Math.cos(C.phase-.79)*stride;
  C['claw'+side].rotation.z=-sign*(.06+.12*alert+.13*armSwing+.07*breath);
  C['a'+side].rotation.set(-.28*lift+(1-lift)*(-.16*alert+armSwing*(.41+.26*alert)),.08*sign*alert,sign*(-.291+.16*alert+.09*lift+.05*sw*stride));
  C['e'+side].rotation.x=-.091-.42*alert-.14*stride*(1-armSwing)-.074*stride*sign*Math.sin(C.phase-.89)-.032*breath;
  // Fold the wrists behind the shoulder blades. The outer membranes
  // follow the downstroke with a delay, then fan out in flight.
  wing.scale.set(.74+.88*spread-.56*C.dive,.78+.46*spread-.17*C.dive,1);
  const assist=.42*alert*stride*(1-lift)*Math.sin(2*C.phase);
  wing.rotation.set(-.16*lift,sign*(1.28*(1-spread)+.68*C.dive),sign*(-.98*(1-spread)+sw*.53*lift*(1-.84*C.dive)+.032*breath+assist),'YXZ');
  C['fan'+side].rotation.set(.13*lift,sign*.085*lift,sign*(.28*lift*Math.sin(C.phase-1.17)-.19*C.dive));
  C['cheek'+side].rotation.y=-sign*.038*alert;
 }
 C.g.position.set(C.pos.x,C.y,C.pos.z);C.g.rotation.y=C.yaw}
function lerpA(a,b,t){let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*Math.min(1,t)}
// ---------- player ----------
function footfall(room,corn){
 predator.noise(P.pos,P.land>.95?18:P.crouch?0:P.sprint?24:corn?10:7);
 const strength=P.crouch?.052:P.sprint?.21:.13;
 const rut=Math.abs(Math.abs(P.pos.x)-1.15)<.47;
 const surface=room?(room.name==='capilla'?'boots':'wood'):corn?'grass':rut?'water':'gravel';
 fx(surface+Math.floor(Math.random()*3),strength*2.25,{rate:rnd(.91,1.07)});
}
function pUpdate(dt){
 const room=bAt(P.pos);weatherAudio(room);
 for(const w of wards)if(w.anim>0){
  w.anim=Math.max(0,w.anim-dt);
  const t=1-w.anim/.92;
  const angle=1.35*THREE.MathUtils.smoothstep(t,0,.36)*(1-THREE.MathUtils.smoothstep(t,.61,1));
  for(const l of w.leaves)l.hinge.rotation.y=l.side*angle;
 }
 P.land*=Math.exp(-dt*11);
 if(P.airTime){
  P.airTime+=dt;P.altitude+=P.vertical*dt-10*dt*dt;P.vertical-=20*dt;
  if(P.altitude<=0){
   P.altitude=P.vertical=P.airTime=0;P.land=1;P.step=0;
   collide(P.pos,.35);footfall(room,inCorn(P.pos));
  }
 }
 if(P.hidden){
  P.sway=0;P.sprint=P.moving=false;
  const w=P.hidden,t=1-w.anim/.92,steady=$('steady').checked||reduced.matches;
  const enter=THREE.MathUtils.smoothstep(t,.21,.68);
  const yaw=w.camYaw;
  P.yaw=clamp(P.yaw,yaw-.52,yaw+.52);P.pitch=clamp(P.pitch,-.27,.27);
  const breath=steady?0:.006*Math.sin(S.t*(2.1+P.fear*2));
  camera.position.set(w.pos.x-Math.sin(yaw)*.105+Math.cos(yaw)*.203,1.608+breath,w.pos.z-Math.cos(yaw)*.105-Math.sin(yaw)*.203);
  if(w.startEye&&enter<1){
   camera.position.lerp(w.startEye,1-enter);
   if(!steady)camera.position.y-=.137*Math.sin(enter*Math.PI);
  }
  $('slit').style.display=t>.88?'block':'none';
  return;
 }
 const fw=new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),rt=new THREE.Vector3(Math.cos(P.yaw),0,-Math.sin(P.yaw)),dir=new THREE.Vector3();
 if(keys.KeyW||keys.ArrowUp)dir.add(fw);if(keys.KeyS||keys.ArrowDown)dir.sub(fw);if(keys.KeyD||keys.ArrowRight)dir.add(rt);if(keys.KeyA||keys.ArrowLeft)dir.sub(rt);
 if(joy.id!==null&&Math.hypot(joy.x,joy.y)>.15){dir.addScaledVector(fw,-joy.y).addScaledVector(rt,joy.x)}
 P.moving=dir.lengthSq()>0;const corn=inCorn(P.pos);
 P.sprint=P.moving&&(keys.ShiftLeft||keys.ShiftRight||tRun)&&!P.tired&&!P.crouch;
 if(P.sprint){P.stam-=dt/6;if(P.stam<=0){P.stam=0;P.tired=true}}else{P.stam=Math.min(1,P.stam+dt/9);if(P.stam>.3)P.tired=false}
 const sp=(P.crouch?1.6:P.sprint?6.4:3.2)*(corn?.85:1);
 let travel=0;
 if(P.moving){
  const x=P.pos.x,z=P.pos.z;
  dir.normalize();P.pos.addScaledVector(dir,sp*dt);collide(P.pos,.35);
  travel=Math.min(sp*dt,Math.hypot(P.pos.x-x,P.pos.z-z));
  const stride=P.sprint?1.9:P.crouch?1.05:1.5;
  if(!P.airTime){P.bob+=travel*Math.PI/stride;P.step+=travel/stride}
  if(P.step>=1){P.step-=1;footfall(room,corn)}
 }
 P.eye+=((P.crouch?1.0:1.62)-P.eye)*Math.min(1,dt*8);
 // The camera settles after each stride without changing the player's aim or collision radius.
 const amplitude=travel>0?(P.sprint?.057:P.crouch?.013:.03)*(P.zoom?.4:1):0;
 P.sway+=(amplitude-P.sway)*(1-Math.exp(-dt*10));
 const steady=$('steady').checked||reduced.matches;
 const lateral=steady?0:Math.sin(P.bob)*P.sway*.63;
 const rise=steady?0:-Math.cos(2*P.bob)*P.sway+.004*Math.sin(S.t*2.1);
 camera.position.set(P.pos.x+rt.x*lateral,P.eye+rise+P.altitude-(steady?0:P.land*.095),P.pos.z+rt.z*lateral);
 if(P.exitWard&&P.pos.distanceTo(P.exitWard.front)>1.45)P.exitWard=null;
 if(P.exitWard){
  const w=P.exitWard,t=1-w.anim/.92;
  const eye=new THREE.Vector3(w.pos.x-Math.sin(w.camYaw)*.105+Math.cos(w.camYaw)*.203,1.608,w.pos.z-Math.cos(w.camYaw)*.105-Math.sin(w.camYaw)*.203);
  camera.position.lerp(eye,1-THREE.MathUtils.smoothstep(t,.15,.66));
  if(!w.anim)P.exitWard=null;
 }
}
// ---------- loop ----------
const facing=new THREE.Vector3(),offset=new THREE.Vector3();
const predator=createPredator({C,P,bAt,inCorn,blocked,airObstacles,rnd,msg,fx,panAt});
const clock=new THREE.Clock();let hb=0,crick=0,phantom=30,lastStamp="",grainTime=-1;
const nctx=$('noise').getContext('2d'),nimg=nctx.createImageData(160,90);
function dateStamp(){
 const now=new Date();
 const months=language.current==='en'?'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC':'ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC';
 return months.split(' ')[now.getMonth()]+' '+String(now.getDate()).padStart(2,'0')+' '+now.getFullYear();
}
let dstr=dateStamp();
document.addEventListener('localechange',()=>{
 showModelState();
 dstr=dateStamp();updObj();
 if(msgT>0)$('msg').textContent=currentMessage();
 if(subT>0)$('sub').textContent=currentSub();
 showLog();
 $('prompt').textContent=finder.textContent='';
 syncCameraLabels();
});
reset(true);camera.position.set(.4,1.62,75);
// Storm, lights and props keep moving during cutscenes too.
function world(dt,T){
 if(C.g.visible)C.detail(camera.position,cut||P.dead||P.zoom?0:TOUCH?16:26);
 crows.update(dt,cut||P.dead||P.won?null:P,S.t,!cut&&C.g.visible&&C.state!=='wait'?C.pos:null);
 if(S.running&&objT>0&&(objT-=dt)<=0)$('obj').classList.remove('on');
 const flash=farm.update(S.t+cineOffset+(cut?cut.clock:0),$('steady').checked||reduced.matches);
 moon.intensity=.79+flash*1.65;
 scene.fog.color.setRGB(.125+flash*.11,.18+flash*.11,.21+flash*.11);
 updateCrops();grass.update(S.t+cineOffset);
 const range=P.nv?91:63;
 props.update(S.t+cineOffset,camera.position,range);cullScenery(range);
 // Fog hides distant detail. Door physics and pickup state remain active at all distances.
 for(const d of doors.entries){
  const distance=d.pos.distanceTo(camera.position);
  for(const {pivot,trim} of d.leaves){
   pivot.visible=distance<range;
   const detail=distance<(P.zoom?48:25);
   if(pivot.userData.detail===detail)continue;
   pivot.userData.detail=detail;
   for(const piece of trim)piece.visible=detail;
  }
 }
 for(const o of inter){
  if(o.kind==='ward'||o.kind==='obj')o.mesh.visible=o.on&&o.pos.distanceToSquared(camera.position)<range*range;
 }
 if(!cut)beam.intensity=P.dead?.12:P.hidden||!P.raised?0:P.nv?.52:.55;
 // Omen: the camera light stutters when it is close, before you can see it.
 if(!cut&&beam.intensity>0&&C.g.visible&&C.state!=='wait'&&!$('steady').checked&&!reduced.matches){
  const near=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
  if(near<20&&Math.random()<.22*(1-near/20))beam.intensity*=rnd(.05,.4);
 }
 moon.position.set(camera.position.x+13,26,camera.position.z-69);moon.target.position.set(camera.position.x,0,camera.position.z);
 candle.intensity=1+Math.sin(T*13)*.12+Math.random()*.15;lantern.intensity=.65+Math.sin(T*7)*.08+(Math.random()<.02?-.5:0);
 if(!cut)head.intensity=P.dead?.13:Math.random()<.015?.4:3; for(const o of inter)if(['bat','obj','tape','bottle','padkey'].includes(o.kind)&&o.mesh.children)o.mesh.traverse(m=>{if(m.name==="pickup")m.material.opacity=.48+.29*Math.sin(T*3);else if(m.material?.emissive&&m.material.emissive.getHex())m.material.emissiveIntensity=.16+Math.sin(T*3)*.11});
 if(subT>0){subT-=dt;if(subT<=0)$('sub').classList.remove('on')}
}
function frame(){
 requestAnimationFrame(frame);
 const elapsed=clock.getDelta(),dt=Math.min(elapsed,.05),T=clock.elapsedTime;
 timing.record(elapsed,S.running&&!cut&&!P.dead&&!P.won&&!document.hidden);
 if(cut){tickCut(dt);world(dt,T);renderer.render(scene,camera);return}
 if(!S.running||!$('over').classList.contains('hide'))return;
 if(S.running&&!P.dead&&!P.won){S.t+=dt;pUpdate(dt);cUpdate(dt);if(P.dead)return;updateThrows(dt);
  if(P.sprint&&P.zoom)cameraMode(true,false);
  if(!P.dead)drainCamera(dt);
  focus=null;
  if(!P.hidden){
   let best=2.8,alignment=-1;
   camera.getWorldDirection(facing);
   for(const o of inter){
    if(!o.on)continue;
    const v=offset.subVectors(o.pos,camera.position),d=v.length();
    if(d>=2.8)continue;
    const aim=v.normalize().dot(facing);
    if(d>=1&&aim<=.72)continue;
    // The battery on the hood and the repair prompt share a reach zone.
    // With all parts collected, use aim to break this specific overlap.
    const overlap=focus&&((focus.kind==='bat'&&o.kind==='truck')||
                   (focus.kind==='truck'&&o.kind==='bat'))&&cnt()===3;
    if(overlap?aim<=alignment:d>=best)continue;
    if(blocked(P.pos.x,P.pos.z,o.pos.x,o.pos.z))continue;
    best=d;alignment=aim;focus=o;
   }
  }
  if(!P.hidden&&!focus)focus=doors.focus();
  $('prompt').textContent=P.hidden?'[E] '+tr('Salir'):focus?('[E] '+tr(focus.kind==='truck'?(cnt()===3?'Reparar y arrancar':'Revisar la camioneta'):focus.label)):'';
  if(!focus&&!P.hidden&&atGap(2.5))$('prompt').textContent=tr(P.crouch?'Pasa por debajo':'[C] Agáchate para pasar');
  const pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z),danger=C.state==='hunt'?1:C.state==='wait'?0:clamp(1-pd/22,0,1);
  const stress=Math.max(P.fear,danger*.76);
  hb-=dt;if(stress>.15&&hb<0){heart(.29+stress*.63);hb=1.13-stress*.61}
  crick-=dt;if(crick<0){crick=rnd(3,9);const calm=C.state==='wait'||pd>30;if(calm&&!P.hidden)fx('crickets',.056,{rate:rnd(.94,1.05),length:1.6})}
  // False alarms: now and then a wingbeat or a rustle in the corn from somewhere around you, while it is far away.
  phantom-=dt;if(phantom<0){phantom=rnd(25,60);if(C.state!=='hunt'&&C.state!=='wait'&&pd>35&&!P.hidden){const a=rnd(0,6.28),pan=panAt(new THREE.Vector3(P.pos.x+Math.cos(a)*18,0,P.pos.z+Math.sin(a)*18));if(Math.random()<.5)fx('flap',.16,{rate:.68,pan});else for(let i=0;i<2;i++)fx('grass'+(Math.random()*3|0),.22,{rate:.7,delay:i*.42,pan})}}
  if(danger>.3&&!P.hidden&&!$('steady').checked){camera.position.x+=rnd(-1,1)*.012*danger;camera.position.y+=rnd(-1,1)*.012*danger}
  $('stamfill').style.width=P.stam*100+'%';$('stam').style.opacity=P.stam<.99?1:0}
 else if(P.dead){
  S.deadT+=dt;
  const still=$('steady').checked||reduced.matches;
  if(S.deadT<1.85){
   // Hold the face in frame as the creature snatches the camera.
   const reach=THREE.MathUtils.smoothstep(S.deadT,.14,.6);
   const lunge=still?0:reach;
   C.g.position.copy(C.pos);C.g.rotation.y=C.yaw;
   C.tor.position.set(0,1.12,0);C.tor.rotation.set(.24+.29*lunge,0,0);
   C.head.rotation.set(.209-.423*lunge,0,still?0:-.18+.25*reach);
   for(const side of ['L','R']){
    const sign=side==='L'?-1:1,wing=C['w'+side];
    wing.scale.setScalar(1);wing.rotation.set(0,0,sign*(.27-.2*lunge));
    C['fan'+side].rotation.z=sign*.12*Math.cos(S.deadT*3);
    C['a'+side].rotation.set(-1.31-.32*lunge,0,-sign*.265);
    C['e'+side].rotation.set(-.41,0,0);
   }
   camera.position.set(P.pos.x,1.63+.045*lunge,P.pos.z);
   C.head.getWorldPosition(facing);
   camera.lookAt(facing);camera.rotateZ(still?0:.055*Math.sin(S.deadT*9));
   capture.roar(S.deadT);
   $('flash').style.opacity=.95*THREE.MathUtils.smoothstep(S.deadT,1.52,1.85);
  }else{
   capture.feed(S.deadT-1.85,camera,still,fx);
   $('flash').style.opacity=1-THREE.MathUtils.smoothstep(S.deadT,1.85,2.12)+THREE.MathUtils.smoothstep(S.deadT,6,6.55);
  }
  if(S.deadT>6.55&&$('over').classList.contains('hide')){document.exitPointerLock&&document.exitPointerLock();const m=S.t/60|0,s=S.t%60|0;$('overT').textContent=`● ${tr('SEÑAL PERDIDA')} · ${m}:${String(s).padStart(2,'0')}`;$('over').classList.remove('hide')}}
 
 if(!P.dead){
  camera.rotation.set(P.pitch,P.yaw,0);
  if(P.hidden?.anim&&P.hidden.startEye&&!$('steady').checked&&!reduced.matches){
   const w=P.hidden,t=THREE.MathUtils.smoothstep(1-w.anim/.92,.3,.81);
   camera.rotation.set(w.startPitch*(1-t)+P.pitch*t-.125*Math.sin(t*Math.PI),
    lerpA(w.startYaw,P.yaw,t),.073*Math.sin(t*Math.PI));
  }
  camera.updateMatrixWorld();
  hands.update(dt,$('steady').checked||reduced.matches);
 }
 if(P.dead&&S.deadT>=1.85){
  renderer.render(capture.stage,capture.lens);
  return;
 }
 updateTape(dt);
 world(dt,T);
 if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').style.opacity=0}
 $('dot').style.visibility=(T%1.2)<.7?'visible':'hidden';
 const stamp=Math.floor(S.t)+dstr;
 if(stamp!==lastStamp){
 lastStamp=stamp;$('counter').textContent=timecode(S.t);
 const gt=(23*3600+47*60+S.t)%86400,hh=gt/3600|0,mm=(gt%3600)/60|0,ss=gt%60|0;$('ts').innerHTML=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}<br>${dstr}`;
 }
 $('batfill').style.width=P.bat*100+'%';$('batfill').style.background=P.bat<.2?'var(--rec)':'#fff';
 if(P.raised&&!$('noise').hidden&&T-grainTime>=1/24){grainTime=T;const d=nimg.data;for(let i=0;i<d.length;i+=4){const v=Math.random()*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}nctx.putImageData(nimg,0,0);}
 renderer.render(scene,camera);if(!P.dead)hands.render()}
frame();
}
