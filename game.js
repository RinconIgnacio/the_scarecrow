
{
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const put=(o,k,v)=>{if(o[k]!=v)o[k]=v};   // a HUD write only on change; loose: style reads back strings
const tr=language.translate;
// One public campaign. Keep the historical save namespaces untouched.
const journey=true,cinematic=true,opening=false,night=false;
document.title='The Scarecrow · The Last Harvest';
$('harvestLabel').hidden=false;
if(typeof THREE==='undefined'){$('note').textContent=tr('No se pudo cargar el motor 3D.');throw 0}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
// Picture quality follows the device; the controls follow the pointer the player last used (setTouch).
const LOWGFX=compactGraphics;
let TOUCH=matchMedia('(pointer:coarse)').matches;
if(TOUCH)document.documentElement.classList.add('touch');
// ---------- render ----------
const renderer=new THREE.WebGLRenderer({antialias:!LOWGFX});
renderer.setPixelRatio(Math.min(devicePixelRatio,LOWGFX?1:1.35));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x19292e);scene.fog=new THREE.FogExp2(0x19292e,.032);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.045,320);camera.rotation.order='YXZ';
// Night key and fill. Little fill and a strong low moon give the corn, boards and faces a lit side and a dark one
// (the storm-blue ambient of the art brief); warm practical lamps carry the rest.
const NIGHT_AMB=.44,NIGHT_SKY=0x7d9cbc,NIGHT_GROUND=0x2b2520,NIGHT_MOON=1.1;
const amb=new THREE.HemisphereLight(NIGHT_SKY,NIGHT_GROUND,NIGHT_AMB);
const moon=new THREE.DirectionalLight(0xa2d7f0,.83);
moon.shadow.bias=-.00032;moon.shadow.normalBias=.027;
moon.castShadow=true;moon.shadow.mapSize.set(LOWGFX?768:1536,LOWGFX?768:1536);Object.assign(moon.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:160});
scene.add(amb,moon,moon.target);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
const L=c=>new THREE.MeshLambertMaterial({color:c});
const M={wood:L(0x4a3a2c),wood2:L(0x2e241c),roof:L(0x2a2524),stone:L(0x5c5a55),white:L(0x8a877d),rust:L(0x5a2e20),dark:L(0x111111),hay:L(0x8a7440),metal:L(0x3c3f42)};
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}return t}

// ---------- colliders ----------
// `cols` always holds the live zone's colliders; enterZone swaps them.
const cols=[];let doors,Z={id:'farm',farm:true};
const farm=buildFarm(scene,camera,cols,rnd,canvasTex,LOWGFX),{head,beam}=farm;
// A held flashlight (Nico's, Reyes'): a warm narrow cone ahead, on only while the camera lamp is on (T3's sight rule).
const torchBeam=new THREE.SpotLight(0xffd29a,0,22,.45,.85,1);torchBeam.position.set(.25,-.3,0);torchBeam.target.position.set(0,-.25,-1);camera.add(torchBeam,torchBeam.target);
const props=buildProps({scene,cols});
M.wood=farm.wood;M.wood2=farm.surface('boards',0x604735);
M.white=farm.surface('boards',0xfff6db,3,1);M.rust=farm.surface('boards',0xb85841,4,1);
M.stone=farm.surface('boards',0x999b94,3,1);M.hay=farm.surface('straw',0xfddb83);

function box(w,h,d,mat,x,y,z,col=1,low=0,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);if(col)cols.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,low,top:y+h/2});return m}
// The four spots just outside box c on the line through p, nearest first.
const sides=(c,p,r)=>[[c.x0-r,p.z],[c.x1+r,p.z],[p.x,c.z0-r],[p.x,c.z1+r]].sort((a,b)=>Math.abs(a[0]-p.x)+Math.abs(a[1]-p.z)-Math.abs(b[0]-p.x)-Math.abs(b[1]-p.z));
// True when a body of radius r at (x,z) touches no wall (crawl gaps do not count for a crouched player).
const wallFree=(x,z,r,p)=>!cols.some(o=>!o.low&&!(o.gap&&p===P.pos&&P.crouch)&&(x-clamp(x,o.x0,o.x1))**2+(z-clamp(z,o.z0,o.z1))**2<r*r-1e-4);
function collide(p,r){
 if(Z.farm)doors?.collide(p,r);
 for(const c of cols){
  if(p.x<c.x0-r||p.x>c.x1+r||p.z<c.z0-r||p.z>c.z1+r)continue;
  if(c.low&&p===P.pos&&c.top!=null&&P.altitude>=c.top)continue;
  if(c.gap&&p===P.pos&&P.crouch)continue;
  const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d2=dx*dx+dz*dz;
  if(d2>=r*r)continue;
  let e;
  if(d2>1e-6){const d=Math.sqrt(d2);e=[p.x+dx/d*(r-d),p.z+dz/d*(r-d)]}else e=sides(c,p,r)[0];
  // Furniture never pushes the body against or into a wall: it takes the box's nearest side clear of walls, or none.
  if(c.low&&!wallFree(e[0],e[1],r,p)){e=sides(c,p,r).find(q=>wallFree(q[0],q[1],r,p));if(!e)continue}
  p.x=e[0];p.z=e[1]
 }
 p.x=clamp(p.x,-118,118);p.z=clamp(p.z,-118,118)
}
// The lowest ceiling, roof or lintel over (x,z) in this zone; Infinity in the open.
const ceiling=(x,z)=>Z.ceilingAt?.(x,z)??Infinity;
// Sight passes low furniture shorter than includeLow metres (all of it when falsy). Claws (true) reach over all low furniture and into crawl hatches.
function blocked(ax,az,bx,bz,includeLow=false){
 if(Z.farm&&doors?.blocks(ax,az,bx,bz))return true;
 const dx=bx-ax,dz=bz-az;
 for(const c of cols){
  if(c.low?includeLow===true||!(includeLow>0&&(c.top??1)>=includeLow):includeLow===true&&c.gap)continue;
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
const schoolBus={name:'bus',cx:19,cz:27,w:3,d:10,height:6,dIn:new THREE.Vector3(19,0,30),dOut:new THREE.Vector3(19,0,34)};
const insideBus=(x,z)=>Math.abs(x-19)<1.5&&Math.abs(z-27)<5;
const pumpHouse={name:'pump',cx:-73,cz:8,w:8,d:6,height:9,dIn:new THREE.Vector3(-73,0,9.5),dOut:new THREE.Vector3(-73,0,13)};
const inPump=(x,z)=>Math.abs(x-pumpHouse.cx)<4&&Math.abs(z-pumpHouse.cz)<3;
const bAt=p=>!Z.farm?null:proto&&coach.inside(p.x,p.z)?coachBld:insideBus(p.x,p.z)?schoolBus:inPump(p.x,p.z)?pumpHouse:blds.find(b=>Math.abs(p.x-b.cx)<b.w/2&&Math.abs(p.z-b.cz)<b.d/2)||null;
// The lowest thing over (x,z) on the farm: a front door lintel (2.6 m), else a building's ceiling; Infinity outside.
function farmCeiling(x,z){if(proto&&coach.inside(x,z))return 2.55;if(proto&&coach.sheltered({x,z}))return 2.56;if(insideBus(x,z))return 2.55;if(inPump(x,z))return 3.1;for(const b of blds){const dx=Math.abs(x-b.cx),dz=z-b.cz;
 if(dx<1.2&&Math.abs(dz-b.d/2)<.25)return 2.6;if(dx<b.w/2+.15&&Math.abs(dz)<b.d/2+.15)return b.h}return Infinity}
building('casa',-32,30,14,12,3.2,M.white,3.5);
building('granero',36,-12,18,14,5,M.rust,6);
building('capilla',-14,-72,10,18,5,M.stone,6.5);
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
const paths=[...Hollow.paths,...Hollow.trails];
const updateHollow=buildHollow({scene,farm,props,cols,camera,touch:LOWGFX,dSeg});
const cellar=buildCellar({scene,farm,M,canvasTex,touch:LOWGFX});cellar.room.position.y=-20;
const updatePlaces=buildPlaces({scene,farm,M,canvasTex,touch:LOWGFX,camera});
const updateRooms=buildRooms({scene,cols,farm,M,canvasTex,touch:LOWGFX});
const clears=[[19,27,6.2],[51,35,5.6],[55,40,4.5],[30,-62,4],[-50,80,4],[38,-90,3]];
// All path queries are proximity checks, up to 2.8 m for the treeline.
function dSeg(px,pz,ax,az,bx,bz){
 if(px<Math.min(ax,bx)-3||px>Math.max(ax,bx)+3||pz<Math.min(az,bz)-3||pz>Math.max(az,bz)+3)return Infinity;
 const dx=bx-ax,dz=bz-az;const t=clamp(((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(ax+dx*t-px,az+dz*t-pz)}
const cornAt=(x,z)=>Math.abs(x-roadX(z))>4.75&&fields.some(f=>Hollow.planted(f,x,z))&&!paths.some(p=>dSeg(x,z,...p)<1.4)&&!clears.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]);
const updateCrops=farm.crops(fields,cornAt);
// ---------- lights inside ----------
const candle=new THREE.PointLight(0xff9a40,1.1,10,1.6);candle.position.set(-14,1.5,-79.6);scene.add(candle);
const lantern=new THREE.PointLight(0xffa050,.7,12,1.6);lantern.position.set(36,3.6,-12);scene.add(lantern);
box(.2,.3,.2,new THREE.MeshBasicMaterial({color:0xffb060}),36,3.45,-12,0,0,false);
for(const x of [-14.5,-13.6,-13.2])box(.06,.25,.06,new THREE.MeshBasicMaterial({color:0xffe0a0}),x,1.13,-79.6,0,0,false);
const cullScenery=farm.batchScenery();
const flightLead=new THREE.Vector3();
const crows=createCrows(scene,blds,flushCrow);
const wingShadow=createWingShadow(scene);
// The farm's first crossing (crossing()) is never seen: only its wingbeat and the shadow of its
// spread wings sweeping the ground under the player.
const grass=buildGrass({scene,camera,touch:LOWGFX,rnd,bare:(x,z)=>Hollow.surface(x,z)||inPump(x,z)||insideBus(x,z)||Math.abs(x-16.6)<1.7&&Math.abs(z+90)<6.5||Math.abs(x-roadX(z))<2.4||Math.hypot(x+8.3,z+76)<1.5||cornAt(x,z)||paths.some(p=>dSeg(x,z,...p)<.9)||
 blds.some(b=>Math.abs(x-b.cx)<b.w/2+.4&&Math.abs(z-b.cz)<b.d/2+.4)||cols.some(c=>x>c.x0-.15&&x<c.x1+.15&&z>c.z0-.15&&z<c.z1+.15)});
// ---------- interactables ----------
// Each interactable belongs to one zone; `only` limits a farm item to some chapters.
// `allItems` holds every one; `inter` holds those live in the current chapter (applyChapter).
const inter=[],allItems=[];
function item(kind,id,label,mesh,x,y,z,{zone='farm',only,parent=scene}={}){mesh.position.set(x,y,z);parent.add(mesh);const o={kind,id,label,mesh,pos:new THREE.Vector3(x,y,z),on:true,zone,only};allItems.push(o);inter.push(o);return o}
const HARVEST={only:['harvest']};
const glow=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15});
const NAMES={llaves:'las llaves',gasolina:'el bidón de gasolina',correa:'la correa del ventilador',reloj:'el reloj',torch:'la linterna de Nico',jacket:'la chaqueta de Tomás',bidon:'el bidón',cigarros:'los cigarros',llavero:'las llaves de Reyes',linterna:'la linterna de Reyes'};
{const k=new THREE.Group();const r=new THREE.Mesh(new THREE.TorusGeometry(.06,.012,6,14),glow(0xc9b37a));r.rotation.x=Math.PI/2;k.add(r);for(let i=0;i<2;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.01,.14),glow(0xb8b8b0));b.position.set(i*.05-.02,0,.1);b.rotation.y=i*.4;k.add(b)}item('obj','llaves','Tomar las llaves',k,-36,.87,26,HARVEST)}
{const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(.45,.55,.25),glow(0x8a1a12));b.position.y=.28;g.add(b);const h=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.06),M.dark);h.position.y=.6;g.add(h);for(const x of [-.12,.12])farm.cube(g,M.dark,x,.57,0,.05,.09,.06);
 for(const a of [-1,1])farm.cube(g,glow(0x61170e),0,.27,.128,.027,.43,.02).rotation.z=a*.78;
 farm.rod(g,M.dark,[-.18,.54,0],[-.2,.61,0],.047);
 item('obj','gasolina','Tomar el bidón de gasolina',g,41.2,0,-17.6,HARVEST);
 props.model('pickup',m=>{m.scale.setScalar(2.7);m.position.y=1.24;m.rotation.y=Math.PI;farm.truck.add(m)});
 // The scanned jerrycan replaces the boxy stand-in once it loads; the pickup halo stays.
 props.model('jerrycan',m=>{for(const c of g.children)if(c.name!=='pickup')c.visible=false;m.rotation.y=.4;g.add(m)})}
{const t=new THREE.Mesh(new THREE.TorusGeometry(.18,.025,6,22),glow(0x2a2a2a));t.rotation.x=Math.PI/2;item('obj','correa','Tomar la correa del ventilador',t,-13.4,1.04,-80,HARVEST)}
const batPos=[[1.92,1.32,77.78],[-27,1.02,24.6],[35,.08,-3.4],[-5.5,.08,-48],[-23,.08,-60],[55,.08,40],[30,.08,-62],[-50,.08,80],[-28,.08,36.5]];
for(const [x,y,z] of batPos){const g=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.18,10),glow(0x2b5f2b));c.position.y=.09;g.add(c);const t=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.03,8),glow(0xc08a40));t.position.y=.19;g.add(t);item('bat','b','Tomar batería',g,x,y,z)}
// ---------- story: Tomás's tapes and the empty post ----------
for(const [i,t] of STORY.tapes.entries()){
 const g=new THREE.Group();g.rotation.y=i*1.3;
 farm.cube(g,M.dark,0,.025,0,.19,.05,.12);farm.cube(g,glow(0xd8cfb8),0,.052,0,.12,.004,.06);
 for(const x of [-.035,.035])farm.cube(g,M.metal,x,.053,0,.022,.005,.022);
 item('tape',i,'Escuchar la cinta',g,t.x,t.y??.08,t.z,{only:STORY.tapeChapters[i]})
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
 item('padkey','candado','Tomar la llave oxidada',k,STORY.padlockKey.x,.06,STORY.padlockKey.z,HARVEST)}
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
recLight.position.set(-.55,.076,-.45);recLight.visible=false;post.add(recLight);
farm.halo(recLight,0,0,0,.5,0xff2a1a,.9);
// ---------- campaign pieces on the farm ----------
const story=buildStoryProps({scene,farm,props,M,cols,touch:LOWGFX,canvasTex});post.add(story.dressed);
// The old emergency call box knocks twice. An answer is optional.
const callBox=new THREE.Group();
farm.cube(callBox,farm.wood,0,-.61,0,.16,1.55,.16);
farm.cube(callBox,glow(0x982817),0,0,.09,.41,.59,.24);
farm.cube(callBox,M.metal,0,.31,.11,.49,.04,.35);
for(let i=0;i<5;i++)farm.cube(callBox,M.dark,0,.18-i*.034,.215,.23,.016,.012);
farm.cube(callBox,glow(0xe0b664),0,-.14,.224,.13,.11,.04);
callBox.rotation.y=-.46;callBox.position.set(2.55,1.26,60);scene.add(callBox);
const beacon=new THREE.Mesh(new THREE.SphereGeometry(.072,8,6),new THREE.MeshBasicMaterial({color:0xff3820}));
const callGlow=farm.halo(beacon,0,0,0,1.6,0xff3417,.85);
const signal=item('look','signal','Contestar con un golpe',beacon,2.55,1.61,60,{only:['chapel']});
let heardBox=false,filmTime=0;
// The stranded coach is an independent episode on the county road.
const coach=buildCoach({scene,cols,model:props.model,touch:LOWGFX,height:(x,z)=>Hollow.height(x,z)});coach.setActive(false);
const coachBld={name:'coach',cx:coach.X,cz:coach.Z0,w:coach.W,d:coach.L,height:3,dIn:coach.doorAt.rear.clone(),dOut:coach.doorAt.rear.clone()};
{const s=coach.root.localToWorld.bind(coach.root),v=(x,y,z)=>{coach.root.updateMatrixWorld(true);return s(new THREE.Vector3(x,y,z))};
 for(const [id,label,x,y,z] of [['horn','Tocar el claxon',-coach.W/2+.6,1.25,-coach.L/2+.85],['rear','Salir por la puerta de emergencia',-coach.W/2+.35,1.2,coach.L/2-1.15]]){const at=v(x,y,z);item('use',id,label,new THREE.Object3D(),at.x,at.y,at.z,{only:['bus']})}
 {const at=v(.25,1.3,-coach.L/2+.45);item('look','coachRadio','Escuchar la central',new THREE.Object3D(),at.x,at.y,at.z,{only:['bus']})}
 item('use','dani','Detener a Dani',new THREE.Object3D(),coach.X,1.3,coach.Z0,{only:['bus']})}
item('obj','huellas','Grabar las huellas',story.tracks,-9.5,.1,-88.2,{only:['chapel']});
item('obj','tela','Tomar el jirón de costal',story.cloth,-22.4,.04,-77.2,{only:['chapel']});
item('obj','pluma','Tomar la pluma',story.feather,-16.4,.04,-61.4,{only:['chapel']});
item('use','drain','Revisar el desagüe',new THREE.Object3D(),-8.3,.89,-76.19,{only:['chapel']});
item('use','phone','Usar el teléfono',story.phone,-38.75,1.45,28.4,{only:['house']});
item('use','radio','Usar la radio',story.radio,-37.8,.9,34.9,{only:['house']});
// Chapter 1: the ruts end in the east corn at a dropped sack; the chapel holds a clue to the shaft.
item('obj','reloj','Tomar el reloj',story.dropped,38.4,.05,-90.3,{only:['chapel']});
const spot=(id,label,x,y,z,c)=>item('use',id,label,new THREE.Object3D(),x,y,z,{only:[c]});
spot('banca','Revisar las bancas',-16.2,.75,-70.5,'chapel');spot('pila','Revisar la pila bautismal',-10.4,.9,-65.4,'chapel');spot('sacristia','Revisar la sacristía',-17.96,1.34,-80.22,'chapel');
// Chapter 3: three places the fuse could be, then the doors and windows to board up.
spot('caja','Revisar la caja de herramientas',44,1.2,-15,'house');spot('molino','Revisar la caja del molino',17.6,1,47.2,'house');spot('guantera','Revisar la guantera',.6,1.1,79.3,'house');
// The siege (T4): hits per board, the hit rhythm, the visit and climb timers, the knocks, when it leaves, its walk, the hold.
const SIEGE={hpWindow:7,hpDoor:9,gap0:1.3,gap1:1,visit:6,visitDoor:6.5,braced:2,wind:.8,climb:4,inSearch:15,
 doorEvery:3,knocks:3,knockGap:1.6,end:9,walk:2.6,hold:2.5,late:26,second:4,shift:3};
let siegeWhy='',siegeKey='';   // the siege objective line (updObj runs before the siege block is reached)
const boards={};
// id, label, spot x, z, side window, the stand point outside (ox, oz), Nico's call for that opening
for(const [id,label,x,z,side,ox,oz,call] of [['puerta','Atrancar la puerta',-32,35.5,0,-32,37.8,'NICO: ¡La puerta!'],['oeste1','Tapar la ventana',-38.45,27.12,1,-40.3,27.12,'NICO: ¡Junto al teléfono!'],['oeste2','Tapar la ventana',-38.45,32.88,1,-40.3,32.88,'NICO: ¡Junto a la radio!'],['este','Tapar la ventana',-25.55,30,1,-24,30,'NICO: ¡La ventana del medio!'],['este2','Tapar la ventana',-25.55,27.12,1,-23.6,27.12,'NICO: ¡Junto al ropero!'],['este3','Tapar la ventana',-25.55,32.88,1,-23.6,32.88,'NICO: ¡Frente a la radio!']]){
 const g=new THREE.Group();g.position.set(x,0,z);g.visible=false;scene.add(g);boards[id]=g;
 for(const [y,r] of [[1.25,.12],[1.75,-.08],[2.2,.05]])farm.cube(g,M.wood2,0,y,0,side?.05:2.5,.17,side?1.6:.05).rotation[side?'x':'z']=r;
 spot(id,label,x+(side?(x<-32?.5:-.5):0),1.4,z+(side?0:-.5),'house');
 Object.assign(g,{hp:0,max:id==='puerta'?SIEGE.hpDoor:SIEGE.hpWindow,label,call,in:new THREE.Vector3(x+(side?(x<-32?.5:-.5):0),0,z+(side?0:-.5)),out:new THREE.Vector3(ox,0,oz)});
}
// The interior panes are batched with the wall. A broken pane covers the
// crossbars and leaves the jagged rim visible until the chapter resets.
const brokenPane=new THREE.Mesh(new THREE.PlaneGeometry(1.24,1.44),new THREE.MeshBasicMaterial({
 map:canvasTex(128,152,g=>{
  const sky=g.createLinearGradient(0,0,24,152);
  sky.addColorStop(0,'#172c40');sky.addColorStop(.62,'#080f15');sky.addColorStop(1,'#020306');
  g.fillStyle=sky;g.fillRect(0,0,128,152);
  g.translate(64,76);
  const rim=t=>Math.min(64/Math.abs(Math.cos(t)),76/Math.abs(Math.sin(t)));
  const point=(t,d)=>g.lineTo(Math.cos(t)*d,Math.sin(t)*d);
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,b=a+Math.PI/16,tip=a+.08+.15*Math.sin(i*1.6);
   g.fillStyle=i%3?'#213645':'#344f60';g.strokeStyle=i%4?'#66869b':'#aec6ca';
   g.beginPath();point(a,rim(a));point(tip,rim(tip)-15-12*Math.cos(i*7));
   point(b,rim(b));g.stroke();point(b,120);point(a,120);g.fill()
  }
 })
}));
const splinters=new THREE.InstancedMesh(new THREE.ConeGeometry(.028,.16,3),new THREE.MeshBasicMaterial({color:0x9dbecf}),16);
const shard=new THREE.Object3D();splinters.frustumCulled=false;
splinters.visible=false;scene.add(splinters);
function shatterWindow(b){
 if(b.shattered)return;
 b.shattered=true;
 const side=Math.sign(b.in.x-b.out.x);
 if(!b.hole){
  b.hole=brokenPane.clone();
  b.hole.position.set(b.position.x-side*.18,1.8,b.position.z);
  b.hole.rotation.y=side*Math.PI/2;farmRoot.add(b.hole)
 }
 b.hole.visible=true;
 splinters.position.copy(b.hole.position);splinters.rotation.y=b.hole.rotation.y;
 splinters.visible=true;splinters.time=0;fallGlass(0);
 const pos=soundAt(b.position,1.8);
 fx('glass',.6,{pos});fx('clatter',.26,{pos,delay:.53,rate:1.31})
}
function fallGlass(dt){
 const t=splinters.time+=dt;
 if(t>1.1){splinters.visible=false;return}
 for(let i=0;i<splinters.count;i++){
  const h=.46*Math.cos(3.9*i)+t*(i%4*.69)-4.9*t*t;
  shard.scale.setScalar(h>-1.74?.65+.5*(i%3):0);
  shard.position.set(Math.sin(i*5)*(.49+t),h,.07+(1+i%5*.59)*t);
  shard.rotation.set(i+t*13,i*2+t*6,t*(12-i));
  shard.updateMatrix();splinters.setMatrixAt(i,shard.matrix)
 }
 splinters.instanceMatrix.needsUpdate=true
}
function startWindowRaid(id){
 const b=boards[id];
 if(!b||id==='puerta'||b.shattered||b.hp||!inHouse(P.pos)||C.raid||C.state!=='roam'||current()?.kind==='survive')return false;
 C.raid={b,t:0};C.yaw=Math.sign(b.in.x-b.out.x)*Math.PI/2;
 C.aware=0;C.sawHide=false;C.contact=false;
 fx('rattle',.54,{rate:.73,pos:soundAt(b.position,1.8)});
 msg('¡Entra por la ventana! Escóndete.',2.65);
 return true
}
function climbWindow(dt,pd){
 const {b}=C.raid,t=C.raid.t+=dt;
 if(t>=1.1&&!b.shattered){
  fx('slam',.52,{rate:.7,pos:soundAt(b.position,1.7)});shatterWindow(b)
 }
 animateCreature(dt,0,false,false,pd);
 if(t<4.4)return;
 C.raid=null;C.pos.copy(b.in);C.grace=Math.max(C.grace,1.1);C.stuck=0;
 fx('boots1',.51,{rate:.67,pos:soundAt(b.in,.1)});
 // Search from the sill. Only sight or a sound gives away a hiding place.
 searchAt(b.in,SIEGE.inSearch,'sound');
 if(sees())C.aware=.5
}
// The west middle window was nailed shut long before the siege, so the six spots above are every opening left.
{const g=new THREE.Group();g.position.set(-38.45,0,30);scene.add(g);
 for(const [y,r] of [[1.25,-.06],[1.75,.1],[2.2,-.04]])farm.cube(g,M.wood2,0,y,0,.05,.17,1.6).rotation.x=r}
// Optional story in the house: the photo wall and Tomás's room.
for(const [id,label,note,x,y,z] of [['fotos','Mirar las fotos','Tomás, Nico y yo en la feria del 2014. Alguien recortó a Tomás de todas las demás.',-25.5,1.6,26.5],
 ['cuarto','Mirar el cuarto de Tomás','Su cama hecha. Un mapa de la Ruta 9 con cinco cruces rojas. La última está en esta granja.',-37.5,1,25]])
 Object.assign(item('look',id,label,new THREE.Object3D(),x,y,z,{only:['house']}),{note});
// An optional page by the north exit. The last row is in Lucía’s own hand.
{
 const sheet=canvasTex(256,320,g=>{
  g.fillStyle='#d5b884';g.fillRect(0,0,256,320);
  g.fillStyle='#46362b';g.font='bold 21px monospace';g.fillText('IBARRA   /   Nº 9',18,37);
  g.fillRect(13,51,228,3);g.fillRect(91,54,2,230);
  g.font='italic 23px serif';
  for(let i=0;i<7;i++){
   const y=83+i*32;g.fillRect(13,y+6,228,1);
   g.fillText(i===6?'23:47':'0'+(i+1)+':00',19,y);
   g.fillText(i===6?'Lucía':i===5?'Tomás':'—',106,y)
  }
  g.strokeStyle='#79210f';g.lineWidth=5;g.beginPath();g.ellipse(138,267,48,19,-.1,0,7);g.stroke()
 });
 const page=new THREE.Mesh(new THREE.PlaneGeometry(.43,.54),new THREE.MeshLambertMaterial({map:sheet,emissive:0x231908}));
 page.rotation.z=.08;
 Object.assign(item('look','registro','Leer el registro',page,-70.58,1.45,5.27),{note:'La última firma es la mía. Nunca había entrado aquí.'})
}
// Chapter 5: Nico's flashlight blinks from the corn.
// It glows through the leaves (no depth test), the way a torch reads through tall corn at night.
const blinker=farm.halo(scene,0,3.1,0,5,0xfff2c8,.9);blinker.material.depthTest=false;blinker.renderOrder=5;blinker.visible=false;
// Hazard lights blink on the truck while Nico waits in it.
for(const [id,[label,,x,y,z]] of Object.entries(STORY.finds)){
 const token=new THREE.Group();
 if(id==='busTape'){
  farm.cube(token,M.dark,0,0,0,.33,.21,.055);
  farm.cube(token,M.white,0,.035,.031,.28,.086,.008);
  for(const x of [-.079,.079])farm.rod(token,M.metal,[x,-.032,.027],[x,-.032,.039],.034);
  farm.cube(token,glow(0xf34224),.128,-.06,.033,.03,.018,.01)
 }
 const o=item('look',id,label,token,x,y,z);
 o.note=STORY.finds[id][1]
}
const hazards=[-1,1].map(s=>farm.halo(farm.truck,s*.9,.95,2.66,1.1,0xffa020,.9));
for(const o of allItems)pickupHalo(o);
function pickupHalo(o){
 const pickup=farm.halo(o.mesh,0,o.kind==='bat'||o.kind==='tape'||o.kind==='bottle'||o.kind==='padkey'?.11:o.id==='gasolina'?.28:.055,0,.46,0xffde90,o.kind==='use'?.4:.7);
 pickup.name='pickup';
}
const wards=[];
// A zone's hiding places get their collider and item in that zone.
function wardrobe(x,z,yaw,zone){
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
 (zone?zone.cols:cols).push({x0:x-(w?.4:.65),x1:x+(w?.4:.65),z0:z-(w?.65:.4),z1:z+(w?.65:.4),low:1,top:2.3});
 const o=item('ward','w','Esconderse',g,x,0,z,zone&&{zone:zone.id,parent:zone.group});o.pos.y=1.2;o.camYaw=yaw+Math.PI;o.front=new THREE.Vector3(x+f.x*1.1,0,z+f.z*1.1);o.leaves=leaves;if(!zone)wards.push(o);return o}
wardrobe(-26,24.7,0);wardrobe(28.5,-18.2,0);wardrobe(-18.3,-77.5,Math.PI/2);
item('truck','truck','',new THREE.Object3D(),1.2,1,79,{only:['harvest','wings']});
// ---------- creature (original design) ----------
const C={g:new THREE.Bone(),pos:new THREE.Vector3(),yaw:0,y:0};scene.add(C.g);
// At rest the crown is 2.15 m above ground, before adding the hat.
const creatureScale=.882;
C.g.scale.setScalar(creatureScale);
buildCreature(C);
const capture=createCapture(C,scene,farm);
// ---------- audio ----------
let AC=null,master,sound,dialogue,shelter,nextThunder;
function initAudio(){
 if(AC)return;
 try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
 master=AC.createGain();
 master.gain.value=$('volume').value/100;
 const limiter=AC.createDynamicsCompressor();
 limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=8;
 master.connect(limiter).connect(AC.destination);
 sound=createSoundscape(AC,master);
 if(window.tapeVoices)dialogue=createDialogue(AC,master,window.tapeVoices,sound.duck);
}
const fx=(name,level,options)=>sound?.play(name,level,options);
// A sound's place around the ears: x right, y up, z behind (the Web Audio listener faces -z and never moves).
function panAt(pos){
 const x=pos.x-P.pos.x,z=pos.z-P.pos.z;
 return (Math.cos(P.yaw)*x-Math.sin(P.yaw)*z)/Math.max(1,Math.hypot(x,z));
}
function fieldSound(name,volume,x,z,rate,delay){fx(name,volume,{pos:soundAt({x,z}),rate,delay})}
function soundAt(p,h=1.6){const x=p.x-P.pos.x,z=p.z-P.pos.z,c=Math.cos(P.yaw),s=Math.sin(P.yaw);return [c*x-s*z,h-camera.position.y,s*x+c*z]}
// A creature cue through a wall: the search whistle's wall factor, for every cue.
const WALL_GAIN=.38;
function flushCrow(pos){
 const at=soundAt(pos),level=.26/(1+P.pos.distanceTo(pos)*.07);
 fx('caw',level,{pos:at,rate:rnd(.84,1.04)});
 for(let i=0;i<3;i++)fx('swish',level*.55,{rate:rnd(1.15,1.42),delay:i*.24,pos:at});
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
 if(!event.target.closest('#go,#continue,#musicToggle,#coverToggle'))setMusic(true);
}
document.addEventListener('click',unlockTitle,true);
document.addEventListener('keydown',unlockTitle,true);
function thunder(level){fx('thunder',.43*level)}
function hushed(){return echoes.hushed||!!(proto&&coachDir?.hushed)}
function roomTone(room,cue){
 if(!sound)return;
 const quiet=!cut&&(P.hidden||P.dead||P.won||hushed());
 const place=quiet?null:Z.id==='crypt'||Z.id==='mill'?Z.id:room?'room':null;
 sound.space?.(place);
 if(quiet)sound.background?.(null);
 else if(cue==='tailgate'||cue==='pass'||cue==='gone')sound.background?.('idle',.13);
 else if(place==='crypt')sound.background?.('drip',.24);
 else if(place==='room'&&(Z.id==='diner'||Z.powered))sound.background?.('hum',.052);
 else if(!room&&Z.farm&&cue!=='freeze')sound.background?.('wind',.105);
 else sound.background?.(null)
}
function weatherAudio(room){
 if(!AC)return;
 const cover=P.dead||P.won?'end':P.hidden?'wardrobe':room?'inside':hushed()?'hush':'open';
 const state=cover+Z.id+!!Z.powered+hushed();
 if(shelter!==state){
  shelter=state;
  roomTone(room);
  sound.filter.frequency.setTargetAtTime(P.hidden?510:room?1350:5200,AC.currentTime,.16);
  sound.rain.gain.setTargetAtTime(cover==='end'?0:P.hidden?.032:hushed()?.012:Z.id==='crypt'?.021:room?.064:.15,AC.currentTime,.18);
 }
 // The storm is about 580 m away. Its light reaches the farm 1.7 seconds before the sound.
 if(!P.dead&&!P.won&&S.t>=nextThunder){
  nextThunder+=31;
  thunder(P.hidden?.27:room?.5:1);
 }
}
// Only a real footfall or wingbeat can move the mic meter.
let micLevel=0;
function creatureSound(duration,hz,volume,rate=1.18){
 if(P.zoom&&P.bat>0&&volume>.002){
  const dx=C.pos.x-camera.position.x,dz=C.pos.z-camera.position.z;
  const dy=C.y+1.6-camera.position.y;
  const forward=-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz;
  const dot=(forward*Math.cos(P.pitch)+dy*Math.sin(P.pitch))/Math.max(.01,Math.hypot(dx,dy,dz));
  if(dot>.8&&(proto&&C.y>=coach.H||!blocked(camera.position.x,camera.position.z,C.pos.x,C.pos.z))){
   const signal=Math.pow(dot,16);
   volume=Math.min(.8,volume*(1+3*signal));
   micLevel=Math.min(1,Math.sqrt(volume*signal*3));
  }
 }
 const wall=C.y<2.5?blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z):!!bAt(P.pos);
 const step=hz===170,gain=volume*(wall?WALL_GAIN:1),pos=soundAt(C.pos,C.y+(step?.18:1.8));
 // Rotate the boot variants without a random draw: the gait cadence must
 // never shift the hunter's random decisions.
 if(step)creatureSound.boot=((creatureSound.boot||0)+1)%3;
 fx(step?'boots'+creatureSound.boot:'flap',gain*.72,{pos,muffle:wall,rate:step?.65:rate});
 fx(step?'sole':'downstroke',gain*(step?.63:.56),{pos,muffle:wall,rate:step?.66:.84,delay:step?.018:.053})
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
  const volume=.29*Math.pow(clamp(1-pd/48,0,1),2)*(wall?WALL_GAIN:1);
  sound?.whistle(true,volume,soundAt(C.pos,C.y+1.6),wall);
  C.whistleLeft-=dt;
 }else sound?.whistle(false);
}
// Stop a pending decode as well as an already running motor on cut, death or exit.
let millMotor=null;
function stopThreat(){
 sound?.tension?.(0);
 shelter=null;sound?.background?.(null);sound?.space?.(null);
 millMotor?.then(source=>source?.stop());millMotor=null;
 sound?.whistle(false);
 sound?.hunt(false,true);
 C.whistleLeft=0;
}
const heart=v=>fx('heart',.42*v,{length:.82});
// ---------- state ----------
const neck={roll:0,rv:0,pitch:0,pv:0,dip:0,dv:0,fwd:0,yaw:0};// see headSprings
const P={vel:new THREE.Vector3(),pos:new THREE.Vector3(),yaw:0,pitch:0,eye:1.62,crouch:false,stam:1,tired:false,bat:.6,nv:false,hidden:null,got:{},dead:false,won:false,bob:0,step:0};
// Escape lab (developer prototype, chase.js): fences to vault, things to pull over.
let lab=false;
const chase=createChase({scene,cols,P,C,neck,fx:(...a)=>fx(...a),soundAt:(...a)=>soundAt(...a),noise:(p,r)=>predator.noise(p,r),rebuildNav:()=>rebuildNav(),
 cube:(...a)=>farm.cube(...a),wood:M.wood2,dark:M.dark,hay:M.hay,height:(x,z)=>Hollow.height(x,z),msg:(...a)=>msg(...a)});
const S={running:false,started:false,t:0,lockOK:false,deadT:0};
const filmed=new Set();   // zoneId+':'+markIndex, every mark filmed this run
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
 renderer.setPixelRatio(Math.min(devicePixelRatio,LOWGFX?1:1.35)*$('resolution').value/100);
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
 mouseDown=tRun=P.sprint=P.moving=P.walk=false;
 joy.id=look.id=null;joy.x=joy.y=0;
 $('knob').style.transform='';$('tbRun').classList.remove('act');
}
doors=buildDoors({scene,farm,blds,P,C,fx,soundAt});
const casaDoor=doors.entries.find(d=>!d.low&&Math.abs(d.x+32)<.1&&Math.abs(d.z-36)<.1);
const hands=firstPerson({farm,renderer,camera,P,doors,canvasTex,tracks:window.actorMotion});
// Tomás's camcorder in the grass by the post, lens on the post; its REC lamp is recLight.
const tape=hands.camcorder(post);tape.position.set(-.504,.06,-.344);tape.rotation.y=Math.PI;tape.visible=false;
const playButton=$('go');
let modelState='loading';
function showModelState(){
 const resume=$('continue');
 resume.disabled=$('busEscape').disabled=$('chapters').disabled=modelState!=='ready';
 playButton.disabled=modelState==='loading';
 playButton.setAttribute('aria-busy',String(playButton.disabled));
 const ready=!resume.hidden?'Nueva partida':'Jugar';
 playButton.querySelector('span').textContent=tr({loading:'Cargando…',ready,failed:'Reintentar'}[modelState]);
 $('modelError').hidden=modelState!=='failed';
}
// Every way into play waits for the three actor models; after a failed download it reloads the page.
function modelsReady(){if(modelState==='failed')location.reload();return modelState==='ready'}
showModelState();
// Create all three articulated rigs before gameplay begins.
for(const actor of [story.nico,story.double,story.tomas])poseDouble(actor,'reset');
const assetsReady=Promise.all([C.ready,hands.ready,capture.ready,dressCast(story)]);
const titleReady=assetsReady.then(()=>{modelState='ready'},error=>{
 console.error(error);
 modelState='failed';
}).then(()=>{
 showModelState();
 if(!S.started&&document.activeElement===document.body)focusTitle()
});

const echoes=buildEchoes({scene,camera,farm,M,canvasTex,P,C,story,blocked,soundAt,fx,
 caption:line=>{
  if(sayNow||subT>0||sayQ.length)return false;
  subtitle(line,readT(line));return true
 }});
function reset(first){
 encounters.reset();
 C.roost=C.lastRidge=C.roofWalk=null;C.kitchenStep=0;
 C.raid=null;splinters.visible=roofDust.visible=false;
 roadPass=null;
 sound?.clearEffects?.();
 echoes.reset();
 timing.clear();
 doors.reset();hands.reset();predator.reset();silence();
 if(Z.farm)rebuildNav();
 P.airTime=P.altitude=P.vertical=P.land=0;P.vel.set(0,0,0);Object.assign(neck,{roll:0,rv:0,pitch:0,pv:0,dip:0,dv:0,fwd:0,yaw:P.yaw});
 for(const w of wards){w.inspected=false;w.anim=0;for(const l of w.leaves)l.hinge.rotation.y=0}
 P.exitWard=null;
 stopThreat();capture.reset();C.wasSearching=false;C.nextWhistle=0;
 crows.reset();
 clearInput();P.bob=P.step=P.sway=0;lastStep=-1;stepPan=.11;nextBreath=0;nextThunder=8.7;shelter=null;
 for(const mark of marks)mark.time=0;
 setBroken(false);camera.fov=Number($('fov').value);C.firstPass=false;
 focus=null;clearHud();P.tired=false;P.eye=1.62;P.pos.set(.4,0,75);P.yaw=0;P.pitch=0;P.crouch=false;P.stam=1;P.bat=.6;P.nv=false;P.hidden=null;P.got={};P.done={};P.unlocked=false;padlock.visible=true;P.bottles=0;for(const b of thrown)scene.remove(b.mesh);thrown.length=0;P.dead=false;P.won=false;
 for(const o of inter){o.on=true;o.mesh.visible=true}S.t=0;S.deadT=0;
 Object.assign(C,{pos:new THREE.Vector3(-90,0,20),y:30,state:'wait',timer:PASS_DELAY,aware:0,lost:0,search:0,stuck:0,fly:false,approach:null,sawHide:false,wait:0,flyT:rnd(30,50),from:null,to:null,tgt:new THREE.Vector3(),last:new THREE.Vector3(),check:null,grace:0,hold:0,breakOff:false,entry:null,lures:0,gap:0,closing:0,awayT:0,phase:0,twitch:0,stepAcc:0,stride:0,alert:0,lift:0,tilt:0,bank:0,dive:0,unseen:false,pv:new THREE.Vector3(),pp:new THREE.Vector3()});
 cab.visible=false;moon.color.setHex(0xa2d7f0);C.g.visible=false;wingShadow.hide();cut=null;cineOffset=0;document.body.classList.remove('cine');$('sub').classList.remove('on');subT=0;moveTruck(farm.truck.position.z-80);for(const h of tail)h.visible=false;recLight.visible=tape.visible=false;$('slit').style.display='none';$('flash').style.opacity=0;setNV(false);updObj();for(const b of ['tbF','tbC','tbRun'])$(b).classList.remove('act')}
function setNV(on){on=on&&!P.broken;$('tbF').classList.toggle('act',!!on);P.nv=on&&P.bat>0;Z.nightVision?.(P.nv);renderer.domElement.classList.toggle('nv',P.nv);const a=Z.ambient,f=Z.fog;amb.intensity=P.nv?(a?1.1:1.55):a?a.intensity:NIGHT_AMB;amb.color.set(P.nv?0x95aebc:a?a.color:NIGHT_SKY);amb.groundColor.setHex(P.nv||a?0x634a37:NIGHT_GROUND);scene.fog.density=f?f.density*(P.nv?.69:1):P.nv?.022:.032;
$('nvtag').textContent=P.nv?'NV ON':'NV OFF';$('noise').style.opacity=P.nv?.14:.043}
function timecode(seconds){
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,Math.floor(seconds)%60].map(n=>String(n).padStart(2,'0')).join(':')
}
let objT=0,guideT=0;
const guide=document.createElement('span');guide.className='guide';
// Keep the final destinations on the pause map. In the finder, show the
// next bend or doorway on the way there, even after a checkpoint rewind.
function chapelRoute(g,target){
 const {x,z}=P.pos,point=(x,z,label,y=1.15)=>({target:new THREE.Vector3(x,y,z),label});
 const inside=bAt(P.pos)?.name==='capilla',enter=g.id==='bar';
 if(inside){
  const goalZ=enter?target.z:-63;
  if(Math.abs(z-goalZ)>3&&Math.min(z,goalZ)<-65&&Math.max(z,goalZ)>-75){
   if(Math.abs(x+14)>.65)return point(-14,z,'Entra por el pasillo');
   return point(-14,goalZ,'Entra por el pasillo')
  }
 }
 if(inside!==enter){
  if(!inside&&z<-62&&Math.abs(x+14)>=5)
   return point(x<-14?-21:-7,-60,'Rodea la capilla');
  if(!inside&&z<-81)return point(x<-14?-21:-7,-84,'Rodea la capilla');
  const door=doors.entries.find(d=>d.x===-14&&!d.low);
  return point(-14,door.open?(enter?-65:-61):-63,enter?(door.open?'Entra por el pasillo':'Puerta principal'):'Sal al patio')
 }
 if(g.id==='walkBack'){
  const figure=echoes.roadFigure;
  if(figure&&!P.got.roadFilm&&P.bat>0)return point(figure.x,figure.z,P.zoom?'Mantén la figura en el centro':TOUCH?'Graba la figura · 2×':'Graba la figura · Z',.95);
  if(!P.got.signal&&z>58&&Math.abs(x)<8)return {target:signal.pos,label:'Poste rojo · opcional'};
  for(const bend of [42,21,-7,-33,-49])if(z>bend+3)
   return point(roadX(bend),bend,z>18?'Camina. Si corres, te oye.':'Curva del camino');
  return {target,label:'Gira hacia la capilla'}
 }
 if(g.id==='ruts'){
  if(z>-81&&x<-9)return point(x<-19?-21:-7,x>=-19?-60:-85,'Rodea la capilla');
  if(z>-86&&x<10)return point(-6,-88,'Detrás de la capilla');
  if(x<12)return point(...STORY.ruts[1],'Cruza la carretera');
  return {target,label:'Costal en el maíz'}
 }
 if(g.id==='evidence'&&x>16)return point(...STORY.ruts[1],'Cruza la carretera');
 if(!inside&&blocked(x,z,target.x,target.z)){
  if(x<-19&&target.x>=-9||x>-9&&target.x<=-19){
   const end=target.z<-72?-84:-60;
   return point(z<-81||z>-63?(target.x<-14?-21:-7):(x<-14?-21:-7),end,'Rodea la capilla')
  }
  if(target.x>=-9&&x<-9)return point(-7,z<-72?-84:-60,'Rodea la capilla');
  if(target.x<=-19&&x>-19)return point(-21,z<-72?-84:-60,'Rodea la capilla');
  if(target.z>-63&&z<-63)return point(x<-14?-21:-7,-60,'Rodea la capilla');
  if(target.z<-81&&z>-81)return point(x<-14?-21:-7,Math.abs(x+14)<5?-60:-84,'Rodea la capilla')
 }
 return {target}
}
const trail=$('trail'),trailProjection=new THREE.Vector3();
let trailPoint=null;
function showTrail(){
 const v=trailProjection;
 if(!trailPoint||$('obj').hidden||P.hidden||P.busy||focus?.pos===trailPoint||P.zoom||encounters.active){trail.hidden=true;return}
 v.copy(trailPoint);v.y=Math.max(.4,v.y+.38);
 v.project(camera);
 trail.hidden=v.z>1||v.z<0||Math.abs(v.x)>.94||Math.abs(v.y)>.86;
 if(!trail.hidden)trail.style.transform='translate('+((v.x+1)*50).toFixed(2)+'vw,'+((1-v.y)*50).toFixed(2)+'vh) rotate(45deg)'
}
function updateChapelRoad(dt){
 const d=signal.pos.distanceTo(P.pos);
 if(current()?.id==='walkBack'&&!P.got.bend&&P.pos.z<12&&Math.abs(P.pos.x-roadX(P.pos.z))<6&&!encounters.active&&!footsteps.level){
  P.got.bend=1;cpWant=true
 }
 if(signal.on&&d<26){
  callGlow.material.opacity=.67+.28*Math.cos(S.t*4);
  if(!heardBox&&d<8){
   heardBox=true;
   for(const delay of [0,.32])fx('wood0',.31,{delay,pos:soundAt(signal.pos)});
   msg('Dos golpes en el poste…',2)
  }
 }
 const f=echoes.roadFigure;
 if(!f||P.got.roadFilm||!P.zoom||!P.bat){filmTime=0;return}
 const v=trailProjection.copy(f);v.y+=1.06;v.project(camera);
 filmTime=Math.abs(v.x)<.42&&Math.abs(v.y)<.53&&v.z<1?filmTime+dt:0;
 if(filmTime>=.65){
  P.got.roadFilm=1;cpWant=true;P.bat=Math.min(1,P.bat+.2);fx('camera',.19);fx('static',.18,{length:.42});
  msg(()=>tr('En la grabación es Nico.')+'  ·  '+tr('Grabado · +20% de batería'),4);echoes.clear();guideT=0
 }
}
// This is a bearing, like the pin on the pause map. It must not use the
// creature's routes (which exclude crawl spaces and some doors).
function guideTo(g){
 trailPoint=null;
 if(proto&&g?.id==='field')return '';
 if(proto&&g?.choices)return tr('Volante · Ramón se queda / Atrás · Salen juntos');
 if(!g||g.choices||g.kind==='survive'||night&&g.id==='truck'&&!marks[3].done)return '';
 const spots=g.kind==='film'?[marks[0].mesh.position]:goalSpots(g);
 let target,d=Infinity;
 for(const p of spots){
  if(g.id==='parts'&&!P.unlocked&&p===itemFor('correa')?.pos)continue;
  const r=Math.hypot(p.x-P.pos.x,p.z-P.pos.z);
  if(r<d){target=p;d=r}
 }
 if(!target)return '';
 const chapel=chap().id==='chapel',parts=[];
 if(proto&&g.id==='dani'){if(!coachDir.people.dani.panic)return '';trailPoint=target}
 if(proto&&g.id==='house'){
  if(coach.inside(P.pos.x,P.pos.z)){
   target=coach.doorAt.rear;d=Math.hypot(target.x-P.pos.x,target.z-P.pos.z);
   parts.push(tr('Puerta trasera'))
  }
  trailPoint=target
 }
 if(chapel){
  const step=chapelRoute(g,target);
  target=trailPoint=step.target;d=Math.hypot(target.x-P.pos.x,target.z-P.pos.z);
  if(step.label)parts.push(tr(step.label));
  if(target===signal.pos&&P.pos.z>69)parts.push(tr(TOUCH?'Usa la palanca':'Camina con WASD'))
 }
 const bearing=Math.atan2(target.x-P.pos.x,P.pos.z-target.z)+P.yaw;
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][Math.round(bearing*4/Math.PI)&7];
 if(g.kind==='collect'){
  const id=g.ids.find(k=>itemFor(k)?.pos===target);
  if(g.items?.[id])parts.push(g.items[id].map(tr).join(' · '));
  else if(id&&d<8)parts.push(labelOf(itemFor(id)))
 }
 if(g.hold&&(!chapel||spots.includes(target))){
  const hold=TOUCH?tr('Mantén la mano'):tr('Mantén')+' E';
  parts.push(!chapel&&TOUCH?tr('Mantén')+' '+g.hold+' s':hold+' · '+g.hold+' s')
 }
 else if(chapel&&TOUCH&&focus&&(focus.pos===target||focus.kind==='door'&&target.x===-14)&&d<3)parts.push(tr('Toca la mano'));
 if(d>.35)parts.push(arrow+' '+Math.max(1,Math.round(d))+' m');
 return parts.join('  ·  ')
}
function updateGuide(dt){
 if($('obj').hidden||(guideT-=dt)>0)return;
 guideT=.15;put(guide.dataset,'bearing',guideTo(current()))
}
const siegeClock=g=>{const s=Math.ceil(Math.max(0,g.seconds-goalT));return ' · '+(s/60|0)+':'+String(s%60).padStart(2,'0')+(siegeWhy?' · '+tr(siegeWhy):'')};
function updObj(){
 guide.remove();trailPoint=null;trail.hidden=true;
 if(lab){$('obj').innerHTML=`<div>${tr('Prueba de huida: escapa del cazador.')}</div><div class="tapes">${tr(TOUCH?'Salta vallas · tira la estantería o las pacas · agachada por la ventana trasera':'Espacio: saltar vallas · E: tirar estantería o pacas · C: pasar agachada por la ventana trasera')}</div>`;return}
 $('obj').classList.toggle('chapel',chap().id==='chapel');
 const before=$('obj').innerHTML,c=chap(),line=(ok,text)=>`<div class="${ok?'ok':''}">${text}</div>`;
 $('obj').innerHTML=(c.any?c.goals:[current()].filter(Boolean)).map(g=>g.kind==='collect'&&!g.items?line(false,tr(g.text)+` ${g.ids.filter(gotId).length}/${g.ids.length}`):g.kind==='collect'?
  '<span class="task">'+tr(g.text)+' '+g.ids.filter(gotId).length+'/'+g.ids.length+'</span>'+g.ids.map(id=>{const [place,name]=g.items?.[id]||['',id];return line(gotId(id),(place?tr(place)+' · ':'')+tr(name))}).join(''):line(goalDone(g),tr(night&&marks[3].done?'Lleva a Nico a la camioneta':g.text)+(g.siege?siegeClock(g):g.kind==='survive'&&g===started?survBar(g):''))).join('')
  +(proto?'':night?(marks[3].done?'':`<div class="tapes">${tr(nightLead())}</div>`):`<div class="tapes">${tr('Cintas de Tomás')} ${P.tapes.length}/${STORY.tapes.length}</div>`)
  +(P.bottles?`<div class="tapes">${tr('Botellas')} ${P.bottles} · ${TOUCH?'G':'[G]'} ${tr('lanzar')}</div>`:'');
 $('tbG').dataset.count=String(P.bottles);
 $('tbG').disabled=!P.bottles;
 if($('obj').innerHTML!==before){$('obj').classList.add('on');objT=6}
 $('obj').classList.toggle('checklist',!!current()?.items);
 $('obj').insertBefore(guide,$('obj').querySelector('.tapes'));guideT=0
}
let msgT=0,currentMessage;
// Chapter starts, Rewind, Restart, Continue and the title begin with an empty message line and no caption, shown or queued.
function clearMsg(){msgT=0;currentMessage=null;const m=$('msg');m.style.transition='none';m.style.opacity=0;m.textContent='';m.offsetWidth;m.style.transition=''}
function clearHud(){
 dialogue?.stop();
 clearMsg();subT=0;sayQ=[];sayNow=null;$('sub').classList.remove('on');$('sub').textContent=''}
// Queue the recording with dialogue, but keep the discovery in the message
// area so a subtitle cannot erase it during a language change.
function narrate(text,seconds){
 if(dialogue&&window.tapeVoices[text])speak(text,1,seconds,{note:true});
 else msg(text,seconds)
}
function msg(t,s=3){
 currentMessage=typeof t==='function'?t:()=>tr(t);
 $('msg').textContent=currentMessage();$('msg').style.opacity=1;msgT=s}
// Chapter 4's repair parts found so far.
const parts=()=>['llaves','gasolina','correa'].filter(k=>P.got[k]).length,cnt=parts;   // cnt: v15-v19's name, kept for its tests and route runs
// The campaign's optional marks carry the clues in La última cinta.
// `marks` holds the live zone's marks; enterZone swaps them.
const marks=[];
const markMap=canvasTex(256,256,g=>{
 g.strokeStyle='#eee8d0';g.lineWidth=7;
 for(const [a,b,c,d] of [[120,31,134,242],[28,74,229,87],[37,154,119,84],[213,161,130,84],[75,91,52,145],[174,92,197,142],[89,108,76,157],[160,109,178,155]]){
  g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
 }
 g.beginPath();g.arc(124,48,30,0,Math.PI*2);g.stroke();
 for(let i=0;i<600;i++)g.clearRect(rnd(0,256),rnd(0,256),rnd(1,7),3);
});
function makeMark(x,y,z,yaw,clue,parent=scene){
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.55,1.55),new THREE.MeshBasicMaterial({map:markMap,transparent:true}));
 mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);
 return {mesh,clue};
}
for(const [x,z,clue] of [[-32,24.22,'La cinta anterior también empezó en esta casa.'],[36,-18.78,'No era un espantapájaros. Lo ataron al poste.'],[-16.7,-80.78,'La campana no suena desde que le crecieron alas.']])marks.push(makeMark(x,1.75,z,0,clue));
if(night){
 const {x,z}=STORY.post;
 const signal=makeMark(x+.09,1.95,z+.19,.4);
 signal.mesh.material.side=THREE.DoubleSide;
 marks.push(signal);
 marks.forEach((m,i)=>{
  m.clue=STORY.night.clues[i];
  const label=canvasTex(256,64,g=>{
   g.font='44px Lacquer, sans-serif';g.textAlign='center';g.fillStyle='#efe9cc';
   g.fillText(['TOMÁS','1979','I B A R R A','NICO'][i],128,47,242);
   for(let k=0;k<380;k++)g.clearRect(rnd(0,256),rnd(0,64),rnd(1,8),2);
  });
  const tag=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.325),new THREE.MeshBasicMaterial({map:label,transparent:true,side:m.mesh.material.side}));
  tag.position.set(0,-.92,0);m.mesh.add(tag);
 });
}
function canSignal(){return night&&marks[0].done&&marks[1].done&&marks[2].done&&!marks[3].done&&parts()===3}
function nightLead(){
 if(marks[3].done)return 'Lleva a Nico a la camioneta';
 if(canSignal())return 'Graba los tres destellos en el poste para encontrar a Nico';
 if(!marks[0].done)return TOUCH?'Casa · NV + 2×':'Casa · F + Z';
 if(!marks[1].done&&!marks[2].done)return 'Marcas de Tomás · Granero y capilla';
 if(!marks[1].done)return 'Marca de Tomás · Granero';
 if(!marks[2].done)return 'Marca de Tomás · Capilla';
 return 'Cuando suene la campana, busca tres destellos';
}
const finder=$('finder');
for(const [id,code] of [['tbCamera','KeyQ'],['tbZoom','KeyZ']]){
 const button=document.createElement('button');button.id=id;button.className='tb';button.innerHTML=TOUCH_ICONS[id];
 button.onclick=()=>act(code);$('tc').append(button);
}
function syncCameraLabels(){
 $('tbCamera').setAttribute('aria-label',tr(P.broken?'Linterna':'Cámara'));
 $('tbZoom').setAttribute('aria-label','Zoom 2×');
 $('tbP').setAttribute('aria-label',tr('Pausa y mapa'));
}
syncCameraLabels();
function setBroken(broken){
 P.broken=broken;P.torchOff=false;
 $('hud').classList.toggle('fault',broken);
 $('tbZoom').disabled=$('tbF').disabled=broken;
 $('tbCamera').innerHTML=broken?TOUCH_ICONS.torch:TOUCH_ICONS.tbCamera;
 syncCameraLabels();cameraMode(!broken,false)
}
const lampLit=()=>P.broken?P.got.torch&&!P.torchOff:P.raised&&!P.nv;
function cameraMode(raised,zoom){
 P.raised=raised;P.zoom=raised&&zoom;
 if(!P.zoom)micLevel=0;
 if(!raised)setNV(false);
 $('hud').classList.toggle('lowered',!P.raised);
 $('hud').classList.toggle('zoom',P.zoom);
 put($('mic'),'hidden',!(P.zoom&&P.bat));
 $('tbCamera').classList.toggle('act',P.raised);
 $('tbZoom').classList.toggle('act',P.zoom);
 $('noise').style.visibility=P.raised?'visible':'hidden';
}
// Optical zoom still works after the mic and night vision lose power.
function powerDraw(){return (P.nv?1/82:0)+(P.zoom?1/328:0)}
function drainCamera(dt){
 if((night||cinematic)&&!P.raised&&P.bat<.12)P.bat=Math.min(.12,P.bat+dt*.025);
 if(!P.bat)return;
 const before=P.bat;
 P.bat=Math.max(0,P.bat-dt*powerDraw());
 if(before>.2&&P.bat<=.2){fx('switch',.17);fx('switch',.12,{delay:.17})}
 if(!P.bat){
  setNV(false);micLevel=0;fx('switch',.23);
  if(night||cinematic)msg(TOUCH?'Baja la cámara con CAM para recuperar carga':'Baja la cámara con Q para recuperar carga',4);
  else msg('Batería agotada',2.5);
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
 put($('mic'),'hidden',!(P.zoom&&P.bat));
 let hint=P.zoom?'2×':'';
 if(P.zoom&&P.bat){
  $('mic').style.setProperty('--level',Math.ceil(Math.min(1,micLevel)*10)*10+'%');
  micLevel=Math.max(0,micLevel-dt*2.8);
 }
 for(const mark of marks){
  const at=mark.mesh.position;
  if(night){
   const active=mark!==marks[3]||canSignal();
   mark.mesh.visible=active&&P.nv&&!mark.done;
   if(!active){mark.time=0;continue}
  }
  if(mark===pocket){
   if(current()?.id!=='jacket'){mark.time=0;continue}
  }else mark.mesh.material.opacity=mark.done?.15:P.nv?1:.35;
  if(mark.done)continue;
  const ray=offset.subVectors(at,camera.position),distance=ray.length();
  if(distance>13||ray.normalize().dot(aim)<.978||blocked(P.pos.x,P.pos.z,at.x,at.z)){
   mark.time=0;continue;
  }
  hint=mark===pocket?tr(TOUCH?'Bolsillo · NV + 2×':'Bolsillo · F + Z para grabar'):tr(TOUCH?'Marca · NV + 2×':'Marca · F + Z para grabar');
  if(P.nv&&P.zoom&&P.bat){
   if(mark===pocket){
    for(const at of [.12,.36,1.32]){
     if(mark.time<at&&mark.time+dt>=at){
      const below=at>1;
      micLevel=below?1:.55;
      fx('wood0',below?.31:.15,{rate:below?.51:.83,pos:below?[0,-2,.25]:soundAt(Z.stitch,Z.stitch.y)})
     }
    }
   }
   mark.time+=dt;
   hint='● '+tr('GRABANDO')+'  '+Math.min(100,Math.floor(mark.time/1.65*100))+'%';
   if(mark.time>=1.65){
    mark.done=true;filmed.add(Z.id+':'+marks.indexOf(mark));cpWant=true;P.bat=Math.min(1,P.bat+.25);
    fx('camera',.23);
    if(mark===pocket)fx('static',.13,{length:.45});
    if(night){
     mark.mesh.visible=false;predator.noise(P.pos,14);
     advance();
     if(mark===marks[3]){blinker.visible=false;meetNico()}
     speak(mark.clue,1,readT(mark.clue));
     msg(nightLead(),4);
    }else if(dialogue&&mark.clue&&Z.id!=='crypt'){speak(mark.clue,1,5);msg('Batería +25%',3)}
    else msg(()=>(mark.clue?tr(mark.clue)+'  ·  ':'')+tr('Batería +25%'),5);
    hint=tr('Prueba')+' '+marks.filter(m=>m.done).length+'/'+marks.length;
   }
  }else mark.time=0;
 }
 if(filmTime>0&&!P.got.roadFilm)hint='● '+tr('GRABANDO')+'  '+Math.floor(filmTime/.65*100)+'%';
 if(!hint&&P.nv&&P.bat<.2)hint=tr('BATERÍA BAJA');
 if(finder.textContent!==hint)finder.textContent=hint;
 const drain=powerDraw();
 const remaining=drain&&P.bat?Math.ceil(P.bat/drain)+'s':'';
 if($('charge').textContent!==remaining)$('charge').textContent=remaining;
}
function crossing(){
 const z0=clamp(P.pos.z+32,-100,100),z1=clamp(P.pos.z-48,-100,100);
 C.from=new THREE.Vector3(clamp(P.pos.x+24,-100,100),0,z0);   // a diagonal over your head that lands off the road, not on the way you walk
 C.to=new THREE.Vector3(clamp(P.pos.x-36,-100,100),0,z1);
 C.passYaw=Math.atan2(C.from.x-C.to.x,C.from.z-C.to.z);
 C.pos.copy(C.from);C.state='flyby';C.y=PASS_HEIGHT;C.g.visible=false;C.firstPass=true;C.passPeak=false;
}
function alarm(){
 if(C.state==='hunt')return;
 const b=bAt(P.pos);if(!b)return;
 placeFair();
 C.last.copy(P.pos);C.tgt.copy(P.pos);C.search=15;C.state='search';C.aware=.35;

}
function atGap(range){
 return blds.some(b=>Math.abs(P.pos.x-b.cx-2.35)<1.1&&Math.abs(P.pos.z-b.cz+b.d/2)<range);
}

// ---------- input ----------
function act(code){if(!S.running||P.dead)return;
 if(code==='Space'&&chase.tryVault())return;
 if(code==='Space'&&!P.hidden&&!P.crouch&&!P.airTime&&P.stam>.13){
  P.airTime=.001;P.vertical=6.4;P.stam-=.12;P.runningJump=P.sprint;
  fx('cloth',.17,{rate:1.14,detail:true});
 }
 if(P.broken&&['KeyQ','KeyZ','KeyF'].includes(code)){
  if(code==='KeyQ'&&P.got.torch){
   P.torchOff=!P.torchOff;$('tbCamera').classList.toggle('act',!P.torchOff);fx('switch',.23)
  }else msg(P.got.torch?'La cámara se rompió al caer.':'Recoge la linterna de Nico');
  return
 }
 if(code==='KeyQ'){cameraMode(!P.raised,false);fx('cloth',.23,{rate:P.raised?1.12:.88,detail:true})}
 if(code==='KeyZ'){cameraMode(true,!P.zoom);fx('servo',.19,{rate:P.zoom?1.12:.82,detail:true})}
 if(code==='KeyF'){cameraMode(true,P.zoom);if(P.bat<=0)msg('Sin batería');else{setNV(!P.nv);fx('switch',.23)}}
 if(code==='KeyC'){
  if(P.airTime||(P.crouch&&atGap(.55)))return;
  P.crouch=!P.crouch;
 }
 if(code==='KeyE')use();
 if(code==='KeyG')throwBottle()}
addEventListener('keydown',e=>{
 keys[e.code]=true;
 if(cut&&e.code==='KeyZ'&&cut.lens){if(!e.repeat)zoomRoad();return}
 if(cut){if(!e.repeat&&['Space','Enter'].includes(e.code)){e.preventDefault();endCut()}return}
 if(!e.repeat&&e.code==='Escape'&&!panel.open&&!chapterMenu.open&&!$('pause').classList.contains('hide')){
  e.preventDefault();begin('pause');return
 }
 if(!S.running||P.dead||e.repeat)return;
 if(e.code==='Escape'){pauseGame();return}
 act(e.code);if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('mousedown',()=>mouseDown=true);addEventListener('mouseup',()=>mouseDown=false);
addEventListener('mousemove',e=>{if(cut?.lens&&(document.pointerLockElement||mouseDown))panRoad(e.movementX,e.movementY);
 if(!S.running||P.dead)return;if(document.pointerLockElement||mouseDown){P.yaw-=e.movementX*.000022*aimSensitivity();P.pitch=clamp(P.pitch-e.movementY*lookDirection()*.000022*aimSensitivity(),-1.4,1.4)}});
function lock(){try{const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
function pauseGame(){
 // Losing focus mid-scene pauses as soon as the scene hands back control.
 if(cut){away=true;return}
 P.busy=null;
 if(!S.running||P.dead||P.won)return;
 if(tapeRun&&cpSafe())cpTake();
 S.running=false;AC?.suspend();clearInput();$('tc').classList.remove('on');
 document.exitPointerLock?.();
 $('chapter').classList.remove('on');$('pause').classList.remove('hide');
 showPage(false);showLog();$('resume').focus({preventScroll:true});
}
addEventListener('blur',pauseGame);
// The page gets no keyup while it has no focus, so held keys are forgotten here and only here.
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)S.lockOK=true;else if(S.lockOK)pauseGame()});
function begin(id){away=false;$(id).classList.add('hide');disarmAll();$('hud').hidden=false;initAudio();AC?.resume();if(id==='start'||id==='chapterMenu')sound?.leave();else sound?.game();S.running=true;S.started=true;S.lockOK=false;if(TOUCH)$('tc').classList.add('on');else lock()}
$('go').onclick=()=>{if(!modelsReady())return;if(savedRun()&&!secondPress($('go')))return;newRun();startChapter(0,'start')};
$('busEscape').onclick=()=>{if(modelsReady()){storyBus=false;startProto('start')}};
$('resume').onclick=()=>begin('pause');
$('retry').onclick=()=>lab?startLab('over'):proto?startProto('over'):cpRestore(tapeRun.cp,'over');$('again').onclick=()=>{if(proto)return startProto('win');newRun();startChapter(0,'win')};
renderer.domElement.addEventListener('click',()=>{
 // While the mouse is captured the lens button cannot receive a click.
 if(cut?.lens&&document.pointerLockElement===renderer.domElement)zoomRoad();
 else if(!TOUCH&&S.running&&!document.pointerLockElement)lock()
});
function setTouch(on){
 if(on===TOUCH)return;
 TOUCH=on;document.documentElement.classList.toggle('touch',on);
 // lockOK=false first: losing the lock on purpose must not pause the game.
 if(S.running&&!P.dead){$('tc').classList.toggle('on',on);S.lockOK=false;if(on)document.exitPointerLock?.();else lock()}
 updObj();
}
addEventListener('pointerdown',e=>setTouch(e.pointerType!=='mouse'),{capture:true,passive:true});
// ---------- touch controls ----------
const joy={id:null,x:0,y:0,cx:0,cy:0},look={id:null,x:0,y:0};let tRun=false;
if('ontouchstart' in window||navigator.maxTouchPoints>0){const J=$('joy'),K=$('knob'),R=58;
 const setK=()=>K.style.transform=`translate(${joy.x*R}px,${joy.y*R}px)`;
 J.addEventListener('touchstart',e=>{e.preventDefault();const t=e.changedTouches[0],b=J.getBoundingClientRect();joy.id=t.identifier;joy.cx=b.left+b.width/2;joy.cy=b.top+b.height/2;joy.x=joy.y=0},{passive:false});
 addEventListener('touchmove',e=>{for(const t of e.changedTouches){
  if(t.identifier===joy.id){let dx=(t.clientX-joy.cx)/R,dy=(t.clientY-joy.cy)/R;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}joy.x=dx;joy.y=dy;setK()}
  else if(t.identifier===look.id&&cut?.lens){panRoad(t.clientX-look.x,t.clientY-look.y);look.x=t.clientX;look.y=t.clientY}
  else if(t.identifier===look.id&&S.running&&!P.dead){P.yaw-=(t.clientX-look.x)*.000055*aimSensitivity();P.pitch=clamp(P.pitch-(t.clientY-look.y)*lookDirection()*.000055*aimSensitivity(),-1.4,1.4);look.x=t.clientX;look.y=t.clientY}}
  if(!(e.target.closest&&e.target.closest('.scr,dialog')))e.preventDefault()},{passive:false});
 for(const ev of ['gesturestart','gesturechange','gestureend','contextmenu','selectstart','dragstart'])addEventListener(ev,e=>{if(TOUCH)e.preventDefault()},{passive:false});
 let lastT=0;addEventListener('touchend',e=>{const n=Date.now();if(n-lastT<350&&!(e.target.closest&&e.target.closest('button,dialog')))e.preventDefault();lastT=n},{passive:false});
 const end=e=>{for(const t of e.changedTouches){if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;setK()}if(t.identifier===look.id)look.id=null}};
 addEventListener('touchend',end);addEventListener('touchcancel',end);
 renderer.domElement.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(look.id===null){look.id=t.identifier;look.x=t.clientX;look.y=t.clientY}e.preventDefault()},{passive:false});
 const tap=(id,fn)=>$(id).addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();fn()},{passive:false});
 tap('tbE',()=>{keys.KeyE=true;act('KeyE')});for(const ev of ['touchend','touchcancel'])$('tbE').addEventListener(ev,()=>{keys.KeyE=false});tap('tbG',()=>act('KeyG'));tap('tbF',()=>{act('KeyF');$('tbF').classList.toggle('act',P.nv)});tap('tbC',()=>{act('KeyC');$('tbC').classList.toggle('act',P.crouch)});
 tap('tbP',pauseGame);tap('tbJump',()=>act('Space'));
 // A second finger gets no click while the first is steering or panning.
 tap('tbCamera',()=>act('KeyQ'));tap('tbZoom',()=>act('KeyZ'));tap('roadLens',zoomRoad);
 $('tbRun').addEventListener('touchstart',e=>{e.preventDefault();tRun=true;$('tbRun').classList.add('act')},{passive:false});
 const stopRun=e=>{tRun=false;$('tbRun').classList.remove('act')};$('tbRun').addEventListener('touchend',stopRun);$('tbRun').addEventListener('touchcancel',stopRun)}
// ---------- interaction ----------
let focus=null;
// E acts on what is nearest the crosshair by angle (T5 rules 1-6).
const REACH=2.8,CONE=Math.acos(.72),FEET=.5,HIDE_FIRST=10,OPTIONAL=.6,DEAD_ON=.05;
const optional=o=>o.kind==='look'||o.kind==='bat'||o.kind==='tape'||o.kind==='bottle';
// Radians between the crosshair and o, or -1 when o is out of reach, behind a wall or not in front.
function aimOff(o){
 const dx=o.pos.x-P.pos.x,dz=o.pos.z-P.pos.z,h=Math.hypot(dx,dz),d=offset.subVectors(o.pos,camera.position).length();
 if(d>=REACH||blocked(P.pos.x,P.pos.z,o.pos.x,o.pos.z))return -1;
 const a=Math.acos(clamp(offset.dot(facing)/d,-1,1));
 // A low item ahead counts at any pitch: measured flat, like doors.focus().
 return a<=CONE||h<FEET||-dx*Math.sin(P.yaw)-dz*Math.cos(P.yaw)>=Math.cos(CONE)*h?a:-1;
}
// A use spot offers itself only to its current goal; a later goal's spot stays quiet unless that goal says why not
// yet (`early`). The siege's board spots and optional look items are never held back.
const offered=o=>(!proto||o.id!=='dani'||coachDir.people.dani.panic)&&(o.id!=='puerta'||barFrom(P.pos))&&(o.kind!=='use'||!!current()?.siege&&!!boards[o.id]||(g=>!!g&&(g===current()||!!g.early))(goalAt(o.id)));
function pick(){
 if(P.hidden)return null;
 camera.getWorldDirection(facing);
 if(P.busy&&aimOff(P.busy.o)>=0)return P.busy.o;
 let best=null,bs=Infinity,bd=Infinity,need=null,ns=Infinity;
 const offer=(o,s,d)=>{if(s<bs-1e-6||s<bs+1e-6&&d<bd){best=o;bs=s;bd=d}if((o.kind==='use'||o.kind==='door')&&s<ns){need=o;ns=s}};
 for(const o of inter){if(!o.on||!offered(o))continue;const a=aimOff(o);
  if(a>=0)offer(o,o.kind==='ward'&&C.state==='hunt'?a-HIDE_FIRST:a,offset.subVectors(o.pos,camera.position).length())}
 let d=Z.farm&&doors.focus();
 if(d&&chap().id==='chapel'&&d.x===-14&&(d.x-P.pos.x)*facing.x+(d.z-P.pos.z)*facing.z<=0)d=null;
 // Barring the front door from inside (the board goal, or re-boarding it in the siege): the board spot takes E, not
 // the door behind it; barring shuts an open door.
 const bar=d===casaDoor&&itemFor('puerta');
 if(d&&!(bar?.on&&offered(bar))){const e=camera.position,t=(d.z-e.z)/facing.z,x=e.x+facing.x*t,y=e.y+facing.y*t,dist=offset.subVectors(d.pos,e).length();
  // The doorway under the crosshair wins outright.
  if(t>0&&Math.abs(x-d.x)<=d.w&&y>=0&&y<=d.h)offer(d,0,t);else offer(d,Math.acos(clamp(offset.dot(facing)/dist,-1,1)),dist)}
 // An optional look or pick-up yields to a use spot or a door in reach, unless the crosshair is on it or it is clearly nearer.
 return best&&need&&optional(best)&&bs>DEAD_ON&&ns<bs+OPTIONAL?need:best;
}
// The key in front of a prompt. Touch shows none: the on-screen button is the key.
const keyTag=(k,hold)=>TOUCH?(hold?tr('Mantén')+' · ':''):'['+(hold?tr('Mantén')+' ':'')+k+'] ';
function pickupSound(id){
 const clip={llaves:'keys',llavero:'keys',correa:'rattle',gasolina:'water1',fuel:'water1',plug:'pipe',torch:'switch',linterna:'switch'}[id];
 fx(clip||'cloth',.22,{rate:clip==='water1'?.64:1})
}
function use(){if(P.hidden){const w=P.hidden;if(C.g.visible&&C.state!=='wait'&&C.y<1.2&&C.pos.distanceTo(w.front)<2.5)return msg('Está justo afuera.',1.5);hands.hide(false);if(w.leaves.length){P.exitWard=w;w.anim=.92}else w.anim=.74;C.sawHide=false;P.hidden=null;P.pos.copy(w.front);P.yaw=w.camYaw;$('slit').style.display='none';fx(w.leaves.length?'door':'cloth',.23);return}
 if(!P.busy&&chase.tryDrop())return;
 if(!focus?.on||P.busy)return;const o=focus;focus=null;
 if(o.kind==='door'){if(doors.toggle(o,P,P.sprint)){hands.touch(o);predator.noise(o.pos,P.sprint?25:11)}}
 else if(o.kind==='bat'){const gain=Math.min(.4,1-P.bat);if(gain<.01){msg('La batería está llena.',2);o.on=true;return}o.on=false;o.mesh.visible=false;P.bat+=gain;hands.react('battery');fx('lock',.16,{rate:1.35});fx('switch',.23,{delay:.18});msg(()=>tr('Batería +{n}%').replace('{n}',Math.round(gain*100)),2)}
 else if(o.kind==='obj'&&o.id==='correa'&&!P.unlocked){msg('La correa está encadenada al altar. El candado necesita una llave.',3.5);fx('lock',.26);fx('rattle',.24,{delay:.1})}
 else if(o.kind==='padkey'){o.on=false;o.mesh.visible=false;P.unlocked=true;padlock.visible=false;advance();fx('keys',.23);msg('Una llave oxidada sobre una tumba sin nombre. Abre el candado de la capilla.',4)}
 else if(o.id==='recorder'){
  o.on=o.mesh.visible=false;clearHud();resolveGoal(current())
 }
 else if(o.kind==='obj'&&chap().harvest){o.on=false;o.mesh.visible=false;P.got[o.id]=1;advance();pickupSound(o.id);const n=parts();msg(n<3?()=>tr('Tienes {item}. Algo se movió allá afuera.').replace('{item}',tr(NAMES[o.id])):'Ya tienes todo. Vuelve a la camioneta.',3.5);
  if(n<3){alarm();chapter(n)}else play('finale',afterFinale)}   // the last part plays the finale: no alarm to carry into it
 else if(o.kind==='obj'){o.on=false;o.mesh.visible=false;P.got[o.id]=1;pickupSound(o.id);const name=NAMES[o.id]||chap().goals.find(g=>g.ids?.includes(o.id))?.items?.[o.id]?.[1],lamp=o.id==='linterna',got=()=>name?tr('Tienes {item}.').replace('{item}',tr(name)):tr('Lo tienes.');
  const clue={reloj:'Es el reloj de Tomás. Todavía funciona.',huellas:'Las llantas vienen de la capilla.',tela:'El costal huele a agua estancada.',pluma:'La pluma está cubierta de lodo negro.'}[o.id];
  if(clue){
   if(o.id==='huellas'){cameraMode(true,false);fx('camera',.21)}
   if(o.id==='reloj')for(let i=0;i<5;i++)fx('switch',.13,{delay:.2+i*.49,rate:1.4});
   msg(clue,3.6)
  }else if(o.id==='torch')msg(TOUCH?'Toca la linterna para apagarla':'Linterna de Nico · [Q] para apagarla',4);
  else msg(lamp?()=>got()+'  ·  '+tr('La luz te deja ver, y le deja verte. {key} baja la cámara y la apaga.').replace('{key}',TOUCH?'CAM':'[Q]'):got,lamp?5:2.5);
  advance()}
 else if(o.kind==='use')useGoal(o.id);
 else if(o.kind==='look'){
  if(o.id==='coachRadio'){o.on=false;coachDir.use('radio');return}
  if(o===signal){
   o.on=o.mesh.visible=false;P.got.signal=1;cpWant=true;
   fx('wood0',.26,{pos:soundAt(o.pos)});
   fx('toll',.26,{delay:.95,pos:soundAt({x:-14,z:-63},6)});
   msg('Algo me contestó desde la capilla.',3);return
  }
  if(o.id==='tower'){
   if(C.state==='hunt'||C.state==='search'||P.airTime||current()?.kind==='survive')return msg('Ahora no puedo subir.',2);
   const nv=P.nv,escort=story.nico.visible;story.nico.visible=false;
   play('lookout',()=>{echoes.clear();story.nico.visible=escort;setNV(nv);camera.fov=Number($('fov').value);camera.updateProjectionMatrix();resumePlay()});
   return
  }
  if(STORY.finds[o.id]){
   echoes.read(o.id);cpWant=true;
   if(o.id.endsWith('Tape')){
    hands.react('tape');
    if(night)predator.noise(o.pos,17)
   }
  }
  fx(o.id.endsWith('Tape')?'cassette':'cloth',.16);narrate(o.note,6)
 }
 else if(o.kind==='exit')leave(o);
 else if(o.kind==='bottle'){if(P.bottles>=3){msg('No puedes cargar más botellas',2);o.on=true;return}o.on=false;o.mesh.visible=false;P.bottles++;updObj();fx('bottle',.23);if(P.bottles===1)msg('Lanza la botella con G para distraerlo',3.5)}
 else if(o.kind==='tape'){hands.react('tape');o.on=false;o.mesh.visible=false;P.tapes.push(o.id);saveTapes();updObj();fx('cassette',.26);
  speak(()=>tr('CINTA 06 · PARTE {n}').replace('{n}',o.id+1)+' — '+tr(STORY.tapes[o.id].line),1,0,{voice:STORY.tapes[o.id].line})}
 else if(o.kind==='ward'){const watched=sees(true)&&(C.state==='hunt'||C.aware>=.5);   // judged on the stance before getting in
  o.startEye=camera.position.clone();o.startYaw=P.yaw;o.startPitch=P.pitch;
  if(!o.leaves.length)o.startEye=null;   // v15's glide into the cabinet is for wardrobes; a desk, dumpster or locker keeps the campaign's step back
  o.anim=o.leaves.length?.92:.74;P.exitWard=null;hands.hide(true);P.airTime=P.altitude=P.vertical=0;P.hidden=o;if(o.used)msg(o.used>1?'Ya revisó este escondite. Si vuelve, lo abre.':'Ya te escondiste aquí. Lo va a recordar.',3);else if(o.inspected)msg('Ya revisó este armario. Puede volver.',3);if(C.state==='search'||C.state==='hunt'||watched)o.used=Math.max(o.used||0,1);$('tbC').classList.remove('act');P.yaw=o.camYaw;P.pitch=0;P.crouch=false;$('slit').style.display='none';fx('cloth',.17,{detail:true});if(o.leaves.length)fx('shut',.23,{delay:.67});else if(Z.id==='station')fx('rattle',.13);if(watched){C.sawHide=true;if(C.state!=='hunt'){searchAt(P.pos,10);C.check=o}}}
 else if(o.kind==='truck'){const miss=['llaves','gasolina','correa'].filter(k=>!P.got[k]);if(chap().harvest&&miss.length)msg(()=>tr('Faltan')+': '+miss.map(k=>tr(NAMES[k])).join(', '),3);else useGoal('truck')}}
function engine(){fx('engine',.51)}
function showWin(){document.exitPointerLock?.();
 const m=campaignT/60|0,s=campaignT%60|0;$('winT').textContent=`● ${tr('PRUEBAS')} ${filmed.size}/${MARK_TOTAL} · ${tr('CINTAS')} ${P.tapes.length}/${STORY.tapes.length} · ${m}:${String(s).padStart(2,'0')}`;
 if(opening){
  $('win').querySelector('h1').textContent=tr('FIN DEL AVANCE');
  $('winStory').textContent=tr('Nico no salió de la casa. ¿Quién llamó desde el maíz?');
  $('winT').textContent='● REC  '+m+':'+String(s).padStart(2,'0')+'  ·  '+tr('PRUEBAS')+' '+filmed.size;
 }
 if(proto)$('winT').textContent='● REC  '+m+':'+String(s).padStart(2,'0')+'  ·  '+tr('Autobús 12');
 $('winTruth').hidden=!!proto||opening||night||P.tapes.length<STORY.tapes.length;$('win').classList.remove('hide');
 store('run',null);tapeRun=null;$('again').focus({preventScroll:true})}
// The game-over line fits where she was caught.
const OVER_LINES={
 gaze:'No podía dejar de mirarlo. La próxima vez, mira al suelo o date la vuelta.',
 signal:'La cara estaba dentro de la imagen. Baja la cámara en cuanto aparezca.',
 swoop:'Las alas rozaron el suelo. Agáchate y espera a que pasen.',
 steps:'Había dos pares de pasos en la cinta. Cuando oigas los otros, detente o agáchate.',field:'La grabación termina en un borrón de alas y dientes.',
 house:'La cámara cae sobre las tablas del piso. Sigue grabando una puerta abierta.',
 crypt:'La linterna rueda debajo de la mesa. Una mano cae junto a la mía.',
 mill:'Se detiene la cinta. Algo sigue dando vueltas en el molino.',
 station:'La cinta termina sobre el piso de la comisaría. Algo sigue respirando cerca del micrófono.'};
let deathAt='field';
function die(){
 encounters.clear();
 dialogue?.stop();
 echoes.clear();
 predator.cancel();
 deathAt=Z.farm?(bAt(P.pos)?'house':'field'):Z.id;
 $('hud').hidden=true;$('tc').classList.remove('on');$('sub').classList.remove('on');subT=0;P.dead=true;weatherAudio();S.deadT=0;P.hidden=null;$('slit').style.display='none';stopThreat();setNV(false);
 fx('roar',.68);
 fx('boots1',.44,{rate:.6});
 // Face the attacker on its actual approach, including when backed into a corner.
 const direction=C.pos.clone().sub(P.pos);
 if(direction.lengthSq()<.001)direction.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
 direction.setLength(1.17);
 const at=P.pos.clone().add(direction);
 if(!proto&&!blocked(P.pos.x,P.pos.z,at.x,at.z))C.pos.copy(at);
 if(proto)deathAt='swoop';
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
 // It leaves from the eye, so its first frame is swept like the rest and a wall at arm's length stops it.
 mesh.position.copy(camera.position);scene.add(mesh);
 // Only a throw it saw or heard (14 m) leaves a launch point; the break alone never gives the thrower away.
 const observed=!predator.locked&&(sees()||predator.audible(P.pos,14));
 thrown.push({mesh,origin:observed?P.pos.clone():null,v:dir.multiplyScalar(14).add(new THREE.Vector3(0,3.2,0))});
 fx('swish',.23)
}
// After two bottles it no longer falls for one: it goes to where the throw started, if it saw or heard that; otherwise it ignores it.
function lure(at,origin=null){
 if(predator.locked||['wait','flyby'].includes(C.state)||C.pos.distanceTo(at)>60||(C.state==='hunt'&&sees()))return false;
 if(!reached[walkableCell(at)])return false;   // campaign: glass it cannot walk to draws nothing
 const wise=++C.lures>2;
 if(wise&&!origin){
  msg('Ya no cae con las botellas.',2.5);
  return false;
 }
 if(wise)msg('Ya no cae con las botellas. Viene hacia donde la lanzaste.',3.5);
 if(C.state==='siege'){siegeGo(nearestBoard(wise?origin:at));C.aware=Math.min(C.aware,.6);return true}   // it goes to the opening nearest the bottle
 searchAt(wise?origin:at,10,'glass');C.aware=Math.min(C.aware,.6);return true
}
// What a bottle cannot pass at (x,y,z), coming from a: the ground, the map edge, a ceiling or roof from its underside up,
// a wall up to its top (a wall without `top` is full height), a farm door leaf.
const bottleStops=(a,x,y,z)=>y<=.05+(Z.farm?Math.max(-.315,Hollow.height(x,z)):0)||Math.abs(x)>=118||Math.abs(z)>=118||y>=ceiling(x,z)
 ||cols.some(c=>!c.low&&y<(c.top??Infinity)&&x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)
 ||!!(Z.farm&&y<2.6&&doors.blocks(a.x,a.z,x,z));
// Moves a bottle to `to` in steps of at most 0.05 m (half the thinnest wall). True when something stopped it: the bottle
// is left on that surface and b.at is the last clear point in front of it.
function fly(b,to){const p=b.mesh.position,n=Math.ceil(p.distanceTo(to)/.05)||1,a=p.clone(),s=to.clone().sub(p).divideScalar(n),q=new THREE.Vector3(),m=new THREE.Vector3();
 for(let i=0;i<n;i++){q.copy(a).add(s);
  if(bottleStops(a,q.x,q.y,q.z)){for(let k=0;k<4;k++){m.copy(a).add(q).multiplyScalar(.5);if(bottleStops(a,m.x,m.y,m.z))q.copy(m);else a.copy(m)}
   p.copy(q);b.at=a;return true}
  a.copy(q)}
 p.copy(to);return false}
function smash(b){scene.remove(b.mesh);thrown.splice(thrown.indexOf(b),1);
 // The creature looks half a metre back along the throw from the break: the thrower's side of a wall or door,
 // and from over the edge fence, at the fence.
 const s=Math.hypot(b.v.x,b.v.z)||1,at=new THREE.Vector3(clamp(b.at.x-b.v.x/s*.5,-EDGE,EDGE),0,clamp(b.at.z-b.v.z/s*.5,-EDGE,EDGE)),far=clamp(P.pos.distanceTo(at)/40,0,1);
 fx('glass',.54*(1-far*.7),{pos:soundAt(b.at,b.at.y)});
 lure(at,b.origin)
}
function updateThrows(dt){
 for(let i=thrown.length-1;i>=0;i--){
  const b=thrown[i];b.v.y-=9.8*dt;b.mesh.rotation.x+=dt*11;b.mesh.rotation.z+=dt*7;
  if(fly(b,b.mesh.position.clone().addScaledVector(b.v,dt)))smash(b)
 }
}
// ---------- cutscenes ----------
// A scene is a list of shots from story.js. While one plays the game is paused,
// the HUD gives way to letterbox bars and any skip key ends the scene.
let cut=null,away=false,cineOffset=0,subT=0,currentSub,truckSpeed=0;
const V3=a=>new THREE.Vector3(...a);
function subtitle(text,s,line=text){
 currentSub=typeof text==='function'?text:()=>tr(text);
 $('sub').textContent=currentSub();$('sub').classList.add('on');
 const length=dialogue?.play(line,language.current)||0;
 subT=Math.max(s,length);
 return length
}
function card(number,title){
 const el=$('chapter');
 el.innerHTML=`<small>${tr(number)}</small><b>${tr(title)}</b>`;
 el.classList.remove('on');void el.offsetWidth;el.classList.add('on')
}
// Chapter 4's beat cards, one per repair part.
function chapter(i){if(!night)card(...STORY.chapters[i])}
$('chapter').onanimationend=()=>$('chapter').classList.remove('on');
// Tail lights only glow once the engine catches.
const tail=[-1,1].map(s=>farm.halo(farm.truck,s*.85,.9,2.62,1.3,0xff2a12,.85));
// The ditch: the pickup nose down and rolled onto its passenger side; cineReset sets it back on the road.
function ditched(on){farm.truck.rotation.set(on?.05:0,0,on?-.11:0);farm.truck.position.y=on?-.08:0}
function moveTruck(d){farm.truck.position.z-=d;head.position.z-=d;head.target.position.z-=d}
function standAt(x,z,yaw){
 Object.assign(C,{y:0,yaw,fly:false,approach:null});C.pos.set(x,0,z);C.g.visible=true;
 standingPose(x,z,yaw)
}
function standingPose(x,z,yaw){
 C.g.position.set(x,0,z);C.g.rotation.y=yaw;C.resetPose();
 C.g.rotation.x=C.g.rotation.z=0;C.hat.visible=true;wings(0);
 C.tor.position.set(0,1.148,0);C.tor.rotation.set(.043,0,0);C.head.rotation.set(-.034,0,.029);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  C['a'+side].rotation.set(.023,0,-sign*.069);
  C['e'+side].rotation.x=-.044;

 }
}
// Bends both legs at hip and knee by k radians at the knee, the boots kept flat (k 0 straightens them).
function crouch(k){for(const s of ['L','R']){C['l'+s].rotation.x=-.62*k;C['k'+s].rotation.x=k;C['boot'+s].rotation.x=-.38*k}}
// Wing spread 0 is folded into the back, 1 is fully open, matching animateCreature on the ground.
// The first third of any opening is the wings pushing out of the back.
const stowK=k=>.14+.86*THREE.MathUtils.smoothstep(k,0,.3);
function wings(k){
 for(const side of ['L','R']){const sign=side==='L'?-1:1;
  const st=stowK(k);C['w'+side].scale.set((.74+.88*k)*st,(.78+.46*k)*st,1);C['w'+side].rotation.set(0,sign*1.28*(1-k),-sign*.98*(1-k),'YXZ')}
}
function rivalOnRoad(x,z){park(story.rival,x+roadX(z),z,Math.PI+Math.atan(roadX(z+.5)-roadX(z-.5)))}
function park(g,x,z,yaw){g.position.set(x,0,z);g.rotation.set(0,yaw,0);g.visible=true}
const shake=(k)=>{camera.position.x+=rnd(-1,1)*k;camera.position.y+=rnd(-1,1)*k};
const once=(key,fn)=>{if(!cut[key]){cut[key]=true;fn()}};
const gripR=new THREE.Vector3();
// One light for interiors staged in cutscenes; dark otherwise.
const cineLamp=new THREE.PointLight(0xc6d2dc,0,13,1.5);scene.add(cineLamp);
// Nico pans independently of the road-aligned cabin. Keep its glass out of playback.
const cab=new THREE.Group();cab.visible=false;scene.add(cab);
props.model('farm_pickup_cab',m=>{
 m.traverse(o=>{if(o.isMesh){
  o.castShadow=false;
  if(o.material.transparent){o.material.depthWrite=false;o.material.shininess=65}
 }});
 cab.add(m)
});
let dawn=false;
function cineReset(){
 document.body.classList.remove('impact');
 if(story.tomas.visible){
  story.tomas.visible=false;$('tapePlay').hidden=true;
  C.resetPose();C.g.visible=false;C.g.position.copy(C.pos);C.g.rotation.set(0,C.yaw,0)
 }
 $('roadLens').hidden=$('roadShot').hidden=true;
 story.inspectCab(false);story.nico.speak?.(0);story.reyes.speak?.(0);
 cellar.room.visible=false;echoes.clear();poseDouble(story.nico,'reset',0);
 cab.visible=false;moon.color.setHex(0xa2d7f0);
 dawn=false;for(const h of hazards)h.visible=false;
 if(story.waiting.visible){
  C.resetPose();C.g.visible=false;
  C.tor.rotation.order=C.head.rotation.order='XYZ'
 }
 for(const g of [story.rival,story.reyes,story.nico,story.torch,story.victim,story.waiting,story.dressed])g.visible=false;
 story.rivalLights(false);C.silhouette(false);story.rungs.visible=false;
 ditched(false);cineLamp.intensity=0;cineLamp.color.setHex(0xc6d2dc);Z.siren?.forEach(m=>m.emissive.setHex(0));C.g.rotation.x=C.g.rotation.z=0;story.bell.rotation.z=0;document.body.classList.remove('paused');
}
function counter(){
 park(story.nico,-1.37,-.61,.63);
 story.nico.head.rotation.x=.1;story.nico.arms[0].rotation.x=-.42;story.nico.arms[1].rotation.x=-.21
}
function cupTick(dt,t){
 if(t>=1.69)once('cupHit',()=>fx('cup',.29,{pan:cut.shot.cue==='leftVoice'?-.59:0}))
}
function raiseGate(side){
 const x=Z.points[side].x;
 Z.open(side);park(story.nico,x,-15.45,0);
 cineLamp.position.set(x+.68,1.97,-13.95);cineLamp.color.setHex(0xfed0a0);cineLamp.intensity=side==='left'?.21:.52;
 fx('chain',.32,{rate:.83});fx('clatter',.22,{rate:.59});fx('shut',.24,{delay:1.21,rate:.7})
}
// One performance across both angles. His eyes go back to the road before he points.
function roadside(t){
 const n=story.nico,ease=THREE.MathUtils.smoothstep;
 const look=ease(t,.12,1.14)-ease(t,2.55,3.31)+ease(t,3.6,4.29);
 const point=ease(t,2.5,3.46)-ease(t,5.2,6.68),yielding=ease(t,6.62,7.95);
 const breath=Math.sin(t*3.5)*.014;
 n.head.rotation.set(.16-.19*look+.28*yielding+breath,-.63+.77*look-.28*yielding,.09*point);
 n.upper.rotation.set(.09+.1*point+breath,-.23*point+.11*look,.075*yielding);
 n.arms[1].rotation.set(-.11-1.13*point,.17*point,.095+.27*point);
 n.arms[0].rotation.set(-.2+.24*point,0,-.14);
 const rig=doubleJoints.get(n);
 rig[1].elbow.rotation.x=-.14-.46*point;
 rig[0].elbow.rotation.x=-.38+.21*yielding;
 const pulse=ease(t%1,0,.09)-ease(t%1,.4,.56);
 cineLamp.position.set(4.94,1.94,80.68);cineLamp.color.setHex(0xffc28c);
 cineLamp.intensity=.62+.52*pulse;
 CUES.hazards.tick(0,t)
}
// Keep the light in the same palm on either side of the cut. Freeze the
// release transform before the arm recoils, even when sampling a single frame.
function drainPose(t){
 const {nico:n,torch}=story,ease=THREE.MathUtils.smoothstep;
 const lean=ease(t,.32,2.72),reach=ease(t,2.7,4.27);
 const slip=Math.max(0,t-5.19),snatch=ease(slip,0,.2)-ease(slip,.24,.84);
 const brace=ease(slip,.25,1.12),rig=doubleJoints.get(n);
 n.upper.rotation.set(.17+.68*lean,.08*(1-reach),-.04*(1-reach));
 n.head.rotation.set(.51-.13*lean+.11*reach+.08*Math.sin(t*3),.29*(1-lean)-.19*reach,.06);
 n.arms[0].rotation.set(-.42-.98*lean-.18*reach,0,0);
 rig[0].elbow.rotation.x=-.58-.14*reach;
 n.arms[1].rotation.set(-.22-.69*lean-.55*brace,0,.12+.26*snatch);
 rig[1].elbow.rotation.x=-.25-.38*lean+.32*brace;
 const hand=rig[0].elbow.children[2];
 hand.getWorldPosition(torch.position);
 n.upper.rotation.x+=.14*snatch-.12*brace;
 n.arms[0].rotation.x+=.29*snatch+.38*brace;
 rig[0].elbow.rotation.x+=.5*snatch-.16*brace;
 const flight=Math.min(1,slip),bounce=ease(slip,1,1.34);
 torch.position.y=THREE.MathUtils.lerp(torch.position.y,-3.74,flight*flight)+.09*Math.sin(bounce*Math.PI);
 torch.position.z+=.08*flight-.13*bounce;
 torch.rotation.set(1.12+.31*reach+11.14*flight+.31*Math.sin(bounce*Math.PI),-.5*bounce,0);
 cineLamp.color.setHex(0xffdfaa);
 cineLamp.position.copy(torch.position);cineLamp.position.y+=.22;
 cineLamp.intensity=.86+.34*reach-.79*flight+.13*Math.cos(flight*20)
}
// Tomás left the camera on the valve shelf. The lens never follows him.
function abduction(dt,t){
 const n=story.tomas,ease=THREE.MathUtils.smoothstep;
 const listen=ease(t,2,2.85),turn=ease(t,4.2,5.2),reach=ease(t,6.1,6.64);
 const pull=ease(t,6.63,7.22),drag=ease(t,7.15,11.83),step=Math.sin(drag*44);
 const still=$('steady').checked||reduced.matches;
 const screen=$('tapePlay');
 put(screen.querySelector('time'),'textContent',timecode(137+t));
 screen.style.setProperty('--tracking',still?'-60%':((t*.21)%1*112-56)+'vh');
 renderer.domElement.style.filter='grayscale(.82) sepia(.42) hue-rotate(87deg) contrast(1.06) brightness('+(1.42*(1-ease(t,12.8,13.38)))+')';
 if(t>=1.88)once('knock',()=>{subtitle('[Dos golpes en la tubería]',1.95);fx('pipe',.29,{pan:-.72,rate:.68});fx('pipe',.24,{pan:-.72,rate:.71,delay:.26})});
 if(t>=4.08)once('reply',()=>{subtitle('[Un golpe a su espalda]',1.85);fx('pipe',.37,{pan:.66,rate:.52})});
 if(t>=5.43)once('breath',()=>fx('secondBreath',.34,{rate:.73}));
 if(t>=6.63)once('grab',()=>{fx('cloth',.6);fx('swish',.33);fx('pant',.48,{rate:.77});fx('slam',.4,{delay:.31,rate:.68})});
 if(t>=11.68)once('answer',()=>{subtitle('[Dos golpes en la cámara]',1.7);fx('wood0',.44,{rate:.7});fx('wood0',.42,{rate:.72,delay:.24})});
 if(t>=12.85)once('signal',()=>fx('static',.36,{rate:.8}));
 if(t>=.61)once('step',()=>{fx('water1',.21);fx('sole',.2,{delay:.46});fx('water0',.18,{delay:.9})});
 const stride=Math.floor(drag*14);
 if(stride>0)once('drag'+stride,()=>fx(stride%2?'boots1':'water1',.43-.28*drag,{rate:.73}));
 const retreat=ease(t,.36,2.16),foot=Math.sin(retreat*Math.PI*3);
 const approach=ease(t,2.9,6.65),x=-.34+.21*pull+.06*step-.19*(1-retreat)-1.6*ease(t,10.41,11.75);
 const z=-10.08+.83*(1-retreat)-.56*pull-7.7*drag;
 n.position.set(x,.14*pull+.04*step+.035*Math.abs(foot)-.13*(1-retreat),z);
 n.rotation.set(.03*pull,-.25+.57*turn-.49*pull,.08*pull*step);
 n.upper.rotation.x=.12+.39*(1-retreat)+.09*listen-.19*pull+.025*Math.sin(4*t);
 n.head.rotation.set(.19-.23*(1-retreat)-.13*listen-.41*pull,-.78*listen+1.86*turn-1.25*reach,.09*listen);
 for(let j=0;j<2;j++){
  const sign=j?1:-1;
  n.arms[j].rotation.set(-.12-.2*listen-(j?.91:.41)*reach+.22*step+.13*sign*foot,0,sign*(.1+.45*reach+.27*step));
  const {elbow,knee}=doubleJoints.get(n)[j];
  elbow.rotation.x=-.48-.25*listen-(j?.36:.94)*reach+.29*step;
  n.legs[j].rotation.x=-.32*(1-retreat)-.43*pull+sign*(.07+.33*step+.31*foot);
  knee.rotation.x=.13+.58*(1-retreat)+.31*pull-sign*.24*step+.22*Math.max(0,sign*foot)
 }
 C.g.position.set(x+.29*(1-approach),.055*Math.abs(step),z-.63-6.85*(1-approach));
 C.tor.rotation.x=.12+.13*reach;C.head.rotation.set(-.12+.19*turn,.22-.24*reach,-.2*listen);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  C['a'+side].rotation.set(-.22-.61*reach,0,-sign*(.32+.04*reach));
  C['e'+side].rotation.set(-.14-.57*reach,0,-sign*.22*reach);
  C['l'+side].rotation.x=sign*(.33*step+.22*Math.sin(approach*27));
  C['k'+side].rotation.x=.24*Math.max(0,sign*step)
 }
 cineLamp.position.z=-8.7+.85*(1-retreat)-.57*pull-3.5*drag;
 cineLamp.intensity=3.08-.81*listen+1.07*turn-.54*pull;
 amb.intensity=.14+.26*turn;
 if(!still&&t>6.64&&t<6.96)camera.rotateZ(.023*Math.sin((t-6.64)*29));
}
// A silhouette at the bend catches the headlights, then clears the cab.
function overpass(t){
 const ease=THREE.MathUtils.smoothstep,coil=ease(t,1.6,2.7),leap=ease(t,2.75,3.45);
 const air=clamp((t-3.15)/1.9,0,1),beat=Math.sin(air*Math.PI*3);
 const x=.22+.48*air,z=11-16*air*air,y=leap*.44+air*air*3.45;
 C.g.position.set(x,y,z);C.g.visible=t<5.1;
 C.tor.rotation.x=.21+.35*coil+.47*leap;
 C.head.rotation.set(-.17-.68*leap,.32*(1-ease(t,.4,1.7)),.28*coil*(1-leap));
 C.tor.position.y=1.15-.23*coil*(1-leap);
 const spread=ease(t,1.7,3.02);
 for(const s of ['L','R']){
  const sign=s==='L'?-1:1,w=C['w'+s];
  w.scale.set((.74+1.02*spread)*stowK(spread),(.78+.47*spread)*stowK(spread),1);
  w.rotation.set(-.12*leap,sign*(1.28-1.09*spread),sign*(-.98+1.18*spread+.54*beat*leap),'YXZ');
  C['a'+s].rotation.set(-.6*leap,0,-sign*(.08+.35*spread));
  C['l'+s].rotation.x=-.65*coil+leap*1.41;
  C['k'+s].rotation.x=1.31*coil-.73*leap
 }
 if(t>1.65)once('unfold',()=>fx('cloth',.31,{rate:.58,pan:-.42}));
 if(t>2.79)once('lift',()=>fx('downstroke',.47,{rate:.71,pos:[-.4,1,-5]}));
 if(t>4.25)once('wingRush',()=>fx('wings',.55,{rate:.76,pos:[.5,2,-1]}));
 if(t>4.7)once('roof',()=>{fx('slam',.36,{rate:.56,pos:[0,1.2,.3]});fx('rattle',.29,{rate:.72,delay:.11});fx('pant',.22,{rate:1.11,delay:.26})});
 if(t>4.7&&!$('steady').checked&&!reduced.matches)camera.rotateX(-.065*Math.sin((t-4.7)*21)*Math.exp(-5*(t-4.7)))
}
function clearOverpass(){
 C.g.visible=false;C.silhouette(false);C.resetPose();C.g.position.copy(C.pos);C.g.rotation.set(0,C.yaw,0)
}
const CUES={
 dispatch12:{start(){fx('switch',.2);fx('static',.11)}},
 departure12:{start(){fx('door',.28);fx('rev',.27,{delay:.6})},tick(dt,t){
  parked12.position.x=-.9*Math.max(0,t-.6)**2;
  if(t>4.2)once('tyre',()=>fx('slam',.42))
 }},
 overpass:{start(){standAt(.22,11,Math.PI);C.silhouette(true)},tick(dt,t){overpass(t)}},
 abduction:{start(){
  $('tapePlay').hidden=false;story.tomas.visible=C.g.visible=true;
  C.resetPose();C.g.rotation.set(0,-.15,0);wings(0);
  cineLamp.position.set(-.77,1.72,-8.65);cineLamp.color.setHex(0xc5dfce);
  fx('cassette',.36);fx('static',.12);fx('pant',.18,{rate:.73})
 },tick:abduction},
 victim:{start(){
  cineLamp.position.set(22.05,1.98,-21.14);cineLamp.color.setHex(0xb1cfe0);cineLamp.intensity=1.35;
  fx('water1',.17,{rate:.62});fx('secondBreath',.17,{pos:[0,-1,1]})
 }},
 register:{start(){
  cineLamp.position.set(21.2,1.6,-27.8);cineLamp.intensity=1.65;
  fx('wood0',.21,{pan:.54});fx('wood0',.2,{pan:.54,delay:.23})
 }},
 denim:{start(){
  Z.items.find(o=>o.id==='jacket').mesh.visible=true;
  cineLamp.position.set(26.61,1.72,-21.61);cineLamp.intensity=.94;
  fx('wood0',.31,{pos:[0,-1.8,.72],rate:.54})
 }},
 neon:{start(){fx('buzz',.18,{pos:[-2,3,-5]});fx('gravel0',.3);fx('gravel2',.29,{delay:.6});fx('thunder',.08,{rate:.67})}},
 counter:{start:counter,tick(dt,t){
  const n=story.nico,k=cut.name==='call'?THREE.MathUtils.smoothstep(t,0,.74):0;
  n.rotation.y=.63+1.52*k;n.head.rotation.y=-.18+.69*k;
  n.upper.rotation.x=.064+.014*Math.cos(t*3.2)
 }},
 cup:{start(){counter();fx('wood1',.14)},tick(dt,t){
  cupTick(dt,t);story.nico.head.rotation.x=.34*THREE.MathUtils.smoothstep(t,.51,1.79);
  story.nico.arms[1].rotation.x=-.39*Math.sin(Math.PI*t/3.45)
 }},
 ring:{start(){Z.setRinging(true);fx('payphone',.21,{pan:.47})}},
 receiver:{start(){counter();fx('switch',.27);fx('static',.13,{length:1.54})}},
 receiverCopy:{start(){fx('static',.062,{length:3.1})},tick:cupTick},
 millSiren:{start(){fx('millSiren',.24);fx('generator',.11,{length:4.8,rate:.63})}},
 tapeLight:{start(){fx('clatter',.11,{pos:[-4,0,-3],rate:.55})}},
 spool:{start(){Z.playTape(true);fx('cassette',.26);fx('static',.07,{length:4.5})}},
 third:{start(){fx('wood0',.21);fx('wood0',.19,{delay:.24})},tick(dt,t){
  if(t>1.51)once('floorAnswer',()=>fx('wood0',.38,{pos:[0,-1,2],rate:.65}))
 }},
 millSteps:{start(){Z.playTape(false);fx('lock',.25);fx('boots1',.37,{pos:[3,0,1],rate:.56})}},
 breaker:{start(){Z.power(false);fx('switch',.33);fx('generator',.26,{rate:.51,length:1.55});fx('shut',.3)}},
 leftVoice:{start(){fx('static',.07,{length:1.29,pan:-.46})},tick:cupTick},
 rightVoice:{start(){fx('wood1',.24,{pan:.62})}},
 raiseLeft:{start(){raiseGate('left')},tick:cupTick},
 raiseRight:{start(){raiseGate('right')},tick(dt,t){story.nico.head.rotation.x=.38*(1-THREE.MathUtils.smoothstep(t,.71,2.1))}},
 wrongBrother:{tick(dt,t){poseDouble(story.nico,'contort',t,$('steady').checked||reduced.matches)}},
 brother:{start(){fx('cup',.24,{pan:-.74})},tick(dt,t){poseDouble(story.nico,'protect',t,$('steady').checked||reduced.matches)}},
 morning:{start(){dawn=true;fx('rev',.25)},tick:dt=>CUES.drive.tick(dt)},
  insideVoice:{start(){
   C.g.visible=false;park(story.nico,-30.4,31.25,-1.18);
   cineLamp.color.setHex(0xffcb8c);cineLamp.position.set(-31.8,2.2,31.9);cineLamp.intensity=1.38;
   fx('wood0',.26,{pos:[1,.1,-2]});fx('wood0',.21,{pos:[1,.1,-2],delay:.24})
  },tick(dt,t){poseDouble(story.nico,'protect',t,$('steady').checked||reduced.matches)}},
  outsideVoice:{start(){
   story.nico.visible=false;
   cineLamp.color.setHex(0xadc3cb);cineLamp.position.set(-24.85,2.4,30);cineLamp.intensity=.84;
   fx('static',.16,{length:.5});
  },tick(dt,t){
   echoes.atWindow(30,Math.max(0,t-1.1),$('steady').checked||reduced.matches);
   if(t>2.8)once('answer',()=>fx('wood0',.44,{rate:.52,pos:[0,0,-1]}))
  }},
  ...doubleCues({story,park,cellar,cineLamp,fx,scene,steady:()=>$('steady').checked||reduced.matches}),
 sputter:{start(){ditched(true);for(let i=0;i<3;i++)fx('engine',.35,{length:.49,delay:.3+i*.6,rate:.76})},
  tick(dt,t){head.intensity=t>2.4?0:Math.random()<.35?.35:2.4}},
 bell:{start(){for(let i=0;i<3;i++)fx('bell',.36,{delay:i*1.4})},tick(dt,t){(Z.bell||story.bell).rotation.z=.6*Math.sin(t*2.25)*Math.min(1,t)}},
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
   if(Math.sin(C.phase)<0&&Math.sin(previous)>=0)fx('flap',.8*(1-.5*k),{rate:.68});
   animateCreature(dt,0,true,false,12);
   wingShadow.show(C.pos.x+1.6,C.pos.z-1,Math.PI,C.phase,.85*(1-k),.22);
  }},
 boardTruck:{start(){story.nico.visible=false;ditched(false);CUES.ignite.start()},tick:(dt,t)=>CUES.ignite.tick(dt,t)},
 ignite:{start(){truckSpeed=0;fx('start',.5);for(const h of tail)h.visible=true},tick(dt,t){head.intensity=t<1.3?(Math.random()<.5?.3:2.6):3}},
 drive:{tick(dt){truckSpeed+=dt*2.4;moveTruck(truckSpeed*dt)}},
 brake:{start(){fx('rev',.3,{rate:.8})},tick(dt){truckSpeed=Math.max(0,truckSpeed-dt*7);moveTruck(truckSpeed*dt)}},
 rec:{start(){if(journey)dawn=true;story.dressed.visible=!journey;tape.visible=true;for(const o of inter)if(o.kind==='bat')o.mesh.visible=false},tick(dt,t){recLight.visible=t%1.2<.7}},
 // Prologue: the black truck rides the bumper, leans on the horn and passes.
 tailgate:{start(){story.rivalLights(true);fx('horn',.42,{delay:1.4});fx('horn',.42,{delay:3.1})},
  tick(dt,t){rivalOnRoad(.8,camera.position.z-17+Math.min(t,3)*1.2)}},
 pass:{start(){story.rivalLights(true);fx('horn',.35,{pan:-.52});fx('rev',.38,{pan:-.74,delay:1.25})},
  tick(dt,t){
   const k=t/5,lane=THREE.MathUtils.smoothstep;
   rivalOnRoad(.8-3.66*lane(t,0,1.95)+2.46*lane(t,3.35,5),camera.position.z-13.4+6*k+31.4*k*k);
   if(!$('steady').checked&&!reduced.matches){
    facing.copy(story.rival.position);facing.y=1.32;
    facing.z+=.42*Math.sin(t*1.45);
    camera.lookAt(facing)
   }
   if(t>=2.82)once('rush',()=>fx('swish',.34,{rate:.74,pan:-.72}))
  }},
 gone:{start(){story.rivalLights(true)},tick(dt,t){rivalOnRoad(-.4,camera.position.z+24+t*7)}},
 // Nico's tape, paused on the cab as it rode their bumper: lit by their headlights, windows painted black.
 freeze:{start(){
   park(story.rival,-1.2,33.3,Math.PI);story.rivalLights(!cinematic);
   if(cinematic){
    story.inspectCab(true);
    cineLamp.position.set(-.6,2.2,35.6);cineLamp.intensity=.4;
    cut.from.set(-.93,1.86,39);cut.to.copy(cut.from);
    cut.look.set(-.92,1.76,34.38);cut.lookTo.copy(cut.look)
   }else{cineLamp.position.set(-1.2,1.3,40);cineLamp.intensity=.35}
   document.body.classList.add('paused');fx('cassette',.2,{rate:.87})
  }},
 // The chapel. Keep the wings folded and the face hidden in the window light.
 sighting:{start(){
   park(story.rival,-6.8,-81.3,.12);standAt(-7.95,-76.98,-.35);C.silhouette(true);
   story.waiting.visible=true;
   cineLamp.position.set(-5.1,3.2,-77.6);cineLamp.intensity=2.85
  },tick(dt,t){chapelPose(C,story,t-cut.shot.dur)}},
 feed:{tick(dt,t){
   chapelPose(C,story,t);
   if(t>2.52)once('cloth',()=>fx('swish',.28,{rate:.68}));
   if(t>3.34)once('drain',()=>fx('water1',.53,{rate:.63}))
  }},
 turn:{tick(dt,t){
   chapelPose(C,story,t+5);
   if(t>1.68)once('plant',()=>fx('boots1',.38,{rate:.67}));
   if(t>2.36)once('pivot',()=>fx('boots0',.29,{rate:.75}));
   if(t>2.96)once('heel',()=>fx('boots2',.24,{rate:.63}));
   if(t>3.91)once('advance',()=>fx('boots1',.48,{rate:.54}))
  }},
 // The ditch: it comes back and rams them.
 ram:{start(){story.rivalLights(true);fx('horn',.5,{delay:.3});fx('rev',.5)},
  tick(dt,t){rivalOnRoad(.8,camera.position.z-22+Math.min(t/3.4,1)*16.5);
   if(t>3.4){once('hit',()=>{fx('slam',.65,{rate:.69});fx('glass',.5);fx('clatter',.45)});shake(.09*Math.max(0,1-(t-3.4)))}}},
 // The fall: Nico leans in, drops his flashlight, Lucía slips.
 lean:{start(){park(story.nico,-7.93,-77.05,0);story.torch.visible=story.rungs.visible=true},
  tick(dt,t){drainPose(t)}},
 drop:{tick(dt,t){
  drainPose(4.5+t);
  if(t>.69)once('slip',()=>fx('keys',.18,{rate:.87}));
  if(t>1.69)once('splash',()=>fx('water1',.47,{rate:.65}))
 }},
 fall:{tick(dt,t){
  drainPose(8+t);
  const give=THREE.MathUtils.smoothstep(t,.36,.96);
  if(t>.31)once('break',()=>{sound?.background?.(null);sound?.space?.('crypt');fx('pipe',.4,{pos:[0,-2,-1],rate:.76})});
  if(t>.86)once('slip',()=>fx('swish',.52,{rate:.65}));
  if(t>2.19)once('land',()=>{
   fx('sole',.41,{rate:.68});fx('water0',.42,{rate:.65});
   fx('glass',.24,{rate:1.18});fx('static',.2,{delay:.12,rate:.76});
   document.body.classList.add('impact')
  });
  if(!$('steady').checked&&!reduced.matches){
   const plunge=clamp((t-.77)/1.42,0,1),impact=THREE.MathUtils.smoothstep(t,2.19,2.69);
   camera.position.lerpVectors(cut.from,cut.to,plunge*plunge);
   camera.position.y+=.14*Math.sin(impact*Math.PI);
   camera.lookAt(facing.set(camera.position.x,-3.8,camera.position.z-.12));
   camera.rotateZ(-.11*give+.25*plunge-.09*impact)
  }
 }},
 // Chapter 5: it lands on the roof, rolls off, is hit and stands back up.
 // The cab roof spans z 79 to 80.2 at y 2.28 (the truck parked at z 80); it lands crouched there, claws in the sheet metal.
 roofland:{start(){standAt(2.5,79.6,2.3);crouch(1.6);C.g.position.y=2.28-.45;C.tor.rotation.x=.75;for(const s of ['L','R']){C['a'+s].rotation.x=-.95;C['e'+s].rotation.x=-.55}
   wings(.8);fx('wings',.55);fx('slam',.55,{rate:.65,delay:.35,pos:[0,2,0]});fx('pipe',.34,{rate:.72,delay:.45,pos:[0,2,0]})},tick(dt,t){wings(.8-.25*Math.min(1,t/1.5));if(t>.35)shake(.02)}},
 // Thrown forward off the cab and over the hood: curled, arms flailing, wings half open, one full roll to the road.
 tumble:{start(){standAt(2.5,79.6,Math.PI);crouch(1.9);C.tor.rotation.x=.8;wings(.3);fx('rev',.3,{rate:.7})},
  tick(dt,t){const k=Math.min(1,t/1.4);C.g.position.set(2.5,1.83*(1-k)+.6*Math.sin(k*Math.PI),79.6-k*6.2);C.g.rotation.x=-(2*Math.PI+1.5)*THREE.MathUtils.smoothstep(k,0,1);
   for(const [s,ph] of [['L',0],['R',2]]){C['a'+s].rotation.x=-1.4+.8*Math.sin(t*9+ph);C['e'+s].rotation.x=-.9+.4*Math.sin(t*7+ph)}
   if(k===1)once('thud',()=>fx('slam',.54,{rate:.72}))}},
 hit:{start(){fx('rev',.5);standAt(2.4,73.4,Math.PI);wings(.2);for(const s of ['L','R']){const sign=s==='L'?-1:1;C['a'+s].rotation.set(-.4,0,sign*1.1);C['e'+s].rotation.x=-.2}},
  tick(dt,t){if(t<.5)moveTruck(dt*4);const k=Math.min(1,t/.6);C.g.position.set(2.4,0,73.4-k*3);C.g.rotation.x=-1.5;
   if(t>.25)once('thud',()=>{fx('slam',.63,{rate:.64});fx('roar',.35)});if(t<1)shake(.04)}},
 getup:{start(){standAt(2.4,70.4,2.58);wings(.15);cineLamp.position.set(3.3,2.4,68.9);cineLamp.intensity=1.3},tick(dt,t){const k=THREE.MathUtils.smoothstep(t,.6,3.4);C.g.rotation.x=-1.5*(1-k);
   C.cheekL.rotation.y=.7*k;C.cheekR.rotation.y=-.7*k;C.head.rotation.z=k>.95?.35*Math.sin(t*23):0;if(k>.9)once('roar',()=>fx('roar',.45))}},
 flee:{start(){standAt(2.4,70.4,-Math.PI/2)},tick(dt,t){const moved=dt*3.2;C.pos.x-=moved;C.phase+=moved*(C.gaitPace||2.8);animateCreature(dt,moved,false,false,10);C.g.visible=C.pos.x>-8.6}},// gone into the corn edge
 // Chapter 6: Reyes waits by the station's own cruiser, its light bar washing the street red and blue.
 cruiser:{start(){park(story.reyes,-18.8,-1.9,1.17);cineLamp.position.set(-19.8,2.4,-2.2);cineLamp.intensity=1.4},
  tick(dt,t){const on=t%.5<.25;Z.siren[0].emissive.setHex(on?0xff2010:0);Z.siren[1].emissive.setHex(on?0:0x2040ff);cineLamp.color.setHex(on?0xff3020:0x3050ff)}},
 // Chapter 4 opens high over the road, under a thinner fog so the farm reads.
 aerial:{start(){scene.fog.density=.016}},
 // Chapter 7, in the station: the bell across the street, the choice in the interview room, the lift from its roof.
 toll:{start(){scene.fog.density=.025;for(let i=0;i<3;i++)fx('toll',.42,{delay:i*1.5})},tick:(dt,t)=>CUES.bell.tick(dt,t+1)},
 breathe:{start(){standAt(.3,-20.9,-.4);wings(0);park(story.nico,-1.8,-24.9,.48);cineLamp.position.set(-.2,2.6,-18.9);cineLamp.intensity=1.3;fx('bell',.2,{rate:.8})},
  tick(dt,t){const k=THREE.MathUtils.smoothstep(t,.4,3);C.tor.rotation.x=.107+.6*k;C.head.rotation.x=-.035-.3*k}},
 choose:{start(){CUES.breathe.start()},tick(dt,t){const k=THREE.MathUtils.smoothstep(t,0,1.8);C.g.rotation.y=-.4-2.26*k;C.tor.rotation.x=.107+.5*k;
   wings(THREE.MathUtils.smoothstep(t,2.6,3.6));if(t>2.6)once('wing',()=>fx('wings',.5))}},
 // It carries Nico off by the arms: head down, legs swinging under him.
 lift:{start(){standAt(.4,-24.4,.8);wings(1);story.nico.visible=true;story.nico.upper.rotation.x=.12;story.nico.head.rotation.x=.55;scene.fog.density=.012;fx('wings',.6);fx('toll',.3,{delay:1})},
  tick(dt,t){C.y=4.2+t*t*.75;C.pos.x=.4-Math.max(0,t-3)**2*.9;C.phase+=dt*7;animateCreature(dt,0,true,false,20);C.g.updateMatrixWorld(true);
   const n=story.nico,grip=C.clawL.getWorldPosition(offset).add(C.clawR.getWorldPosition(gripR)).multiplyScalar(.5);
   // Arms up in its claws, body hanging below its talons so he reads against the sky.
   n.position.set(grip.x,grip.y-2.02,grip.z-.3);offset.subVectors(camera.position,n.position).setY(0).setLength(.3);n.position.add(offset);// clear of its coat from the lens
   n.rotation.set(.1*Math.sin(t*2.1),0,.08*Math.sin(t*1.7));
   n.legs.forEach((l,k)=>l.rotation.set(.3*Math.sin(t*3.1+k*1.9)-.12,0,(k?.05:-.05)));
   n.arms.forEach((a,k)=>a.rotation.set(.1,0,(k?1:-1)*(Math.PI-.28)));
   // Hold the creature in frame as it climbs: the operator chases it with the lens.
   camera.lookAt(facing.lerp(gripR.set(C.pos.x,C.y-.6,C.pos.z),.8));
   // Storm light catches the pair from the lens side, so they hold between the flashes.
   cineLamp.position.lerpVectors(n.position,camera.position,.2);cineLamp.intensity=2.4}},
 dies:{start(){if(journey)fx('millSiren',.16);CUES.lift.start()},tick(dt,t){CUES.lift.tick(dt,6+t*.6);document.body.style.setProperty('--light',String(Math.max(0,1-t/5.2)*$('brightness').value/100))}},
 // Epilogue: dawn, the dressed post.
 emptyPost:{start(){dawn=true;C.g.visible=false;story.nico.visible=false;story.dressed.visible=false;
   cineLamp.position.set(STORY.post.x,2.6,STORY.post.z+.35)},
  tick(dt,t){cineLamp.intensity=t<1.5&&t%.5<.22?4:0}},
 dawn:{start(){dawn=true;story.dressed.visible=true;C.g.visible=false}},
 hazards:{tick(dt,t){for(const h of hazards)h.visible=t%1<.5}},
 // Out of the ditched truck, Nico stands at the passenger door.
 stay:{start(){ditched(true);park(story.nico,4.1,79.4,.3)},tick(dt,t){roadside((cut.i===2?0:5)+t)}}
};
// Nico can frame the passing truck before handing the tape to Lucía.
// Road clips are bonus notes for Chapter I, separate from the five collectible tapes.
const roadAim=new THREE.Vector3();
function roadShot(lens,dt){
 const wing=cut.shot.cue==='overpass',cab=cut.shot.cue==='freeze',id=wing?'roadWing':'roadCab';
 const panel=$('roadShot'),frame=$('roadFrame');
 put(panel,'hidden',(!wing&&!cab)||(wing&&cut.t>4.2&&!P.got[id]));
 if(panel.hidden)return;
 const saved=!!P.got[id];
 if(!saved){
  camera.updateMatrixWorld();
  if(wing)roadAim.copy(C.g.position).y+=1.32;
  else story.wheel.getWorldPosition(roadAim);
  roadAim.project(camera);
  const centered=roadAim.z<1&&Math.abs(roadAim.x)<.35&&Math.abs(roadAim.y)<.44;
  lens.lock=lens.zoom&&centered?Math.min(1,lens.lock+dt/.65):0;
  put($('roadProgress').style,'width',Math.round(lens.lock*100)+'%');
  if(lens.lock>=1){
   P.got[id]=1;P.bat=Math.min(1,P.bat+.2);fx('cassette',.23,{rate:1.13})
  }
 }
 put(frame,'hidden',!!P.got[id]);
 panel.classList.toggle('saved',!!P.got[id]);
 const hint=P.got[id]?'Grabado · +20% de batería':lens.zoom?
  wing?'Mantén la figura en el centro':'Centra el volante':
  wing?'Acerca la imagen · Graba la figura':'Acerca la imagen · Graba el volante';
 put($('roadHint'),'textContent',tr(hint))
}
function panRoad(dx,dy){
 const lens=cut.lens,limit=cut.shot.cue==='freeze'?.085:cut.name==='chapelSighting'?.14:.38;
 lens.yaw=clamp(lens.yaw-dx*.0018,-limit,limit);
 lens.pitch=clamp(lens.pitch-dy*.0018*lookDirection(),-limit*.55,limit*.55)
}
function zoomRoad(){
 if(!cut?.lens||$('roadLens').hidden)return;
 const lens=cut.lens;lens.zoom=!lens.zoom;
 $('roadLens').setAttribute('aria-pressed',String(lens.zoom));fx('servo',.16,{rate:lens.zoom?1.12:.82,detail:true})
}
$('roadLens').onclick=zoomRoad;
function play(name,done){
 C.raid=C.roofWalk=null;splinters.visible=roofDust.visible=false;
 encounters.clear();silence();
 echoes.clear();
 shelve();
 stopThreat();predator.cancel();
const zone=Z.id,stage=STORY.stage[name]||'farm';if(zone!==stage)enterZone(stage);
 const shots=STORY.scenes[name];
 cut={name,shots,i:-1,clock:0,duration:shots.reduce((t,shot)=>t+shot.dur,0),done,zone};
 if(cinematic&&(name==='prologue'||name==='chapelSighting')){
  cut.lens={zoom:false,yaw:0,pitch:0};$('roadLens').hidden=false;
  $('roadLens').setAttribute('aria-pressed','false')
 }
 setNV(false);S.running=false;clearInput();$('hud').hidden=true;$('tc').classList.remove('on');$('chapter').classList.remove('on');
 document.body.classList.add('cine');beam.intensity=0;camera.fov=48;camera.updateProjectionMatrix();
 nextShot()
}
function nextShot(){
 if(cut.shot?.cue==='overpass')clearOverpass();
 if(cut.shot?.cue==='rescue'){
  cellar.room.visible=story.nico.visible=false;cineLamp.intensity=0;
 }
 const shot=cut.shots[++cut.i];
 wingShadow.hide();renderer.domElement.style.filter='';
 if(!shot)return endCut(false);
 Object.assign(cut,{shot,t:0,boomed:false,hit:false,thud:false,roar:false,wing:false,from:V3(shot.from),to:V3(shot.to),look:V3(shot.look),lookTo:V3(shot.lookTo||shot.look)});
 // weather.js strikes when (t+24)%31 reaches 0, so shift the storm clock to land one on cue.
 if(shot.flash!=null)cineOffset=((7-S.t-cut.clock-shot.flash)%31+31)%31;
 // Let the score climb through the turn, then give Nico the silence.
 const levels={chapelSighting:[.42,.65,.88,0],fall:[0,.42,.65],taken:[.35,.55,.7,.86,.26],ledger:[.18,.38,.5],millArrival:[.38,.53],blackout:[.44,.13,0,0]};
 if(levels[cut.name])sound?.tension?.((levels[cut.name][cut.i]||0)*Number($('musicVolume').value)/100);
 if(shot.caption||shot.line)subtitle(shot.caption||shot.line,shot.dur+.4,shot.line||null);
 else{dialogue?.stop();subT=0;$('sub').classList.remove('on');$('sub').textContent=''}
 dialogue?.prefetch?.(cut.shots.slice(cut.i+1,cut.i+4).map(s=>s.line),language.current);
 // `fov` narrows the lens for a zoomed shot; every other shot uses the cutscene default.
 if(cut.lens){
  cut.lens.yaw=cut.lens.pitch=cut.lens.lock=0;
  $('roadLens').hidden=cut.name==='chapelSighting'&&!shot.cue;
  if(shot.cue==='tailgate'||shot.cue==='freeze'||$('roadLens').hidden)cut.lens.zoom=false;
  $('roadLens').setAttribute('aria-pressed',String(cut.lens.zoom))
 }
 camera.fov=cut.lens&&shot.cue==='freeze'?24:shot.fov||48;camera.updateProjectionMatrix();
 setNV(false);// each shot starts from the zone's own fog and ambient; its cue may change them
 roomTone(Z.interior&&shot.cue!=='neon',shot.cue);
 CUES[shot.cue]?.start?.();
 tickCut(0)// pose the new shot's camera now, so the frame it starts on is not drawn from the old shot's camera
}
function tickCut(dt){
 cut.t+=dt;cut.clock+=dt;
 const shot=cut.shot,k=$('steady').checked||reduced.matches?0:THREE.MathUtils.smoothstep(cut.t,0,shot.dur);
 camera.position.lerpVectors(cut.from,cut.to,k);
 camera.lookAt(facing.lerpVectors(cut.look,cut.lookTo,k));
 cab.visible=cut.name==='prologue'&&shot.cue!=='freeze';
 if(cab.visible){
  cab.position.copy(camera.position);
  if(!$('steady').checked&&!reduced.matches)cab.position.y+=.005*Math.sin(cut.clock*13)+.003*Math.sin(cut.clock*23);
  cineLamp.position.copy(camera.position);cineLamp.intensity=.46
 }
 if(shot.flash!=null&&!cut.boomed&&cut.t>shot.flash+.8){cut.boomed=true;thunder(1)}
 CUES[shot.cue]?.tick?.(dt,cut.t);
 const voice=shot.line||'';
 if(story.nico.visible)story.nico.speak?.(voice.startsWith('NICO:')?dialogue?.jaw()||0:0);
 if(story.reyes.visible)story.reyes.speak?.(voice.startsWith('REYES:')?dialogue?.jaw()||0:0);
 if(cut.lens){
  const lens=cut.lens,replay=shot.cue==='freeze';
  // The frame is paused. Only the steering wheel moves.
  if(replay){
   story.wheel.rotation.z=1.44*THREE.MathUtils.smoothstep(cut.t,1.3,2.86)-.46*THREE.MathUtils.smoothstep(cut.t,3,3.56);
   if(cut.t>1.38)once('creak',()=>fx('servo',.1,{rate:.49,pan:.19}));
   if(cut.t>3)once('wheelStop',()=>fx('keys',.12,{rate:.66,pan:.19}))
  }
  camera.rotateY(lens.yaw);camera.rotateX(lens.pitch);
  const wide=shot.fov||48,close=cut.name==='chapelSighting'?Math.max(18,wide*.63):25;
  const target=replay?(lens.zoom?13.5:24):(lens.zoom?close:wide);
  camera.fov+=(target-camera.fov)*Math.min(1,dt*9);camera.updateProjectionMatrix();roadShot(lens,dt)
 }
 if(cut.t>=shot.dur)nextShot()
}
function endCut(skipped=true){
 if(cut.shot?.cue==='overpass')clearOverpass();
 if(skipped)sound?.clearEffects?.();
 sound?.background?.(null);sound?.space?.(null);shelter=null;
 sound?.tension?.(0);
 dialogue?.stop();
 const scene=cut;cut=null;cineOffset=0;recLight.visible=tape.visible=false;cineReset();wingShadow.hide();renderer.domElement.style.filter='';enterZone(scene.zone);$('brightness').oninput();
 document.body.classList.remove('cine');$('sub').classList.remove('on');subT=0;
 scene.done()
}
function resumePlay(){S.running=true;$('hud').hidden=false;if(TOUCH)$('tc').classList.add('on');if(away){away=false;pauseGame()}}
// The bell wakes it on the road between the farm and the truck. It starts searching from there.
function afterFinale(){
 const spot=V3([.4,0,46]);
 if(spot.distanceTo(P.pos)<18)spot.set(clamp(P.pos.x+(P.pos.x>0?-26:26),-EDGE,EDGE),0,P.pos.z);
 C.g.visible=true;   // Skipping the shadow shot bypasses the takeoff that reveals the hunter.
 Object.assign(C,{state:'search',search:14,aware:.5,y:13,fly:true,approach:null});   // v19: it leaves the finale in the air, where the takeoff ended, and comes down on the road
 C.pos.copy(spot);C.pos.z+=9;C.last.copy(spot);C.tgt.copy(spot);C.search=45;C.grace=GRACE;
 resumePlay();chapter(3);msg(night?nightLead():current()?.text||'Vuelve a la camioneta',night?4:3)
}
function showPage(tapes){
 $('logPage').hidden=!tapes;$('mapPage').hidden=tapes;
 $('mapTab').setAttribute('aria-pressed',String(!tapes));
 $('logTab').setAttribute('aria-pressed',String(tapes));
}
$('mapTab').onclick=()=>showPage(false);
$('logTab').onclick=()=>showPage(true);
const SKETCH_TITLES={diner:'ÚLTIMA LUZ',mill:'EL MOLINO',crypt:'BAJO LA CAPILLA',station:'COMISARÍA DE SAN ISIDRO'};
function showLog(){
 $('pauseTime').textContent=timecode(campaignT);
 {const c=chap();$('pauseChapter').textContent=storyTitle(c)}   // the chapter's own title, as Chapters lists it; the beat cards are chapterLabel()
 $('pauseObj').innerHTML=$('obj').innerHTML;
 $('tapeCount').textContent=P.tapes.length+'/'+STORY.tapes.length;
 $('emptyTapes').hidden=!!P.tapes.length||!inter.some(o=>o.kind==='tape'&&o.on);
 $('emptyTapes').textContent=tr(night?'Las cintas de Tomás están repartidas por la granja.':'Tomás escondió sus cintas donde grababa. En este capítulo hay una.');
 const goals=chap().harvest?[]:goalSpots(current()),title=SKETCH_TITLES[Z.id];
 const repairs=!!chap().harvest&&(!night||current()?.id==='parts');
 if(night){
  if(!marks[0].done)goals.push(marks[0].mesh.position);
  else if(parts()===3){
   goals.push(farm.truck.position);
   if(canSignal())goals.push(STORY.post);
   else if(!marks[3].done)for(const mark of marks.slice(1,3))if(!mark.done)goals.push(mark.mesh.position);
  }
 }
 $('fieldMap').setAttribute('aria-label',tr(Z.farm?'Mapa de la granja':'Croquis: '+title));
 $('legendGoal').textContent=tr(repairs?'Pendiente':'Objetivo');$('legendFound').hidden=!repairs;
 if(!$('pause').classList.contains('hide'))Z.farm?drawFieldMap($('fieldMap'),P,fields,paths,blds,tr,{harvest:repairs,goals})
  :drawZoneSketch($('fieldMap'),P,Z,Z.seen,tr,title,goals);
 const entries=P.tapes.map(i=>STORY.tapes[i].line);
 const found=echoes.saved().map(id=>STORY.finds[id][1]);
 if(P.got.roadWing)found.push('Ruta 9 · Un hombre en mitad del camino. Al abrir las alas, tapó todo el parabrisas.');
 if(P.got.roadCab)found.push('Ruta 9 · La imagen está en pausa. El volante sigue girando.');
 zones.crypt.marks.forEach((mark,i)=>{
  if(mark.clue&&filmed.has('crypt:'+i))found.push(mark.clue)
 });
 if(night){
  for(const mark of marks)if(mark.done)entries.push(mark.clue);
  $('emptyTapes').hidden=!!entries.length;
  $('tapeCount').textContent=entries.length+'/'+(STORY.tapes.length+marks.length);
 }
 if(found.length){
  // Optional discoveries are readable here but never count toward Tomás’s tapes.
  entries.push(...found);$('emptyTapes').hidden=true
 }
 $('log').innerHTML=entries.map(line=>`<li>${tr(line)}</li>`).join('');
 $('logWrap').hidden=!entries.length
}
$('skip').onclick=()=>{if(cut)endCut()};
// ---------- creature AI ----------
// The first pass (v18): once the player is PASS_RADIUS metres from the truck, it sweeps fast and high out of the dark
// behind her and on ahead; only the shadow of its wings and their beat give it away.
const PASS_RADIUS=14,PASS_DELAY=.8,PASS_HEIGHT=13,PASS_SPEED=20;
const TORCH=4,EDGE=105,GATE_EASE=4,CONTACT=1.6,STUCK_SEARCH=8,SPAWN_MIN=25,SPAWN_FAR=24,GRACE=3,GRACE_AWARE=.5,REACT=2,SURV_OFF=15,LEAVE_LEAD=12,GONE_FAR=24,CLOSING=.05,NEAR_V=.5,FULL_WAIT=8,AWAY_T=30,LAND_MIN=30,LAND_GRACE=8,HUNT_FLY=40,OPEN_HOLD=3,HEARD=30,CHASE_GAP=10,CHASE_CLOSE=3.6,CHASE_FAST=6.6,NOTICE=1,STRIKE_NEAR=2.5;
const inCorn=p=>Z.farm&&cornAt(p.x,p.z);
function sees(ignoreHide){if(C.roofWalk)return false;if(P.hidden&&!ignoreHide)return false;if(!C.g.visible||C.state==='wait')return false;
 const dx=P.pos.x-C.pos.x,dz=P.pos.z-C.pos.z,d=Math.hypot(dx,dz);let r=34;if(inCorn(P.pos))r=P.crouch?3.5:11;else if(P.crouch)r=20;
 if(!lampLit())r*=.76;                      // the lamp is off: camera lowered, or infrared night vision
 if(C.y>3&&bAt(P.pos))return false;
 if(d>r)return false;if(d>4&&(Math.sin(C.yaw)*dx+Math.cos(C.yaw)*dz)/d<.3)return false;   // facing cone in the air too
 if(C.roost?lookoutBlocked(P.pos):blocked(C.pos.x,C.pos.z,P.pos.x,P.pos.z,C.y<3&&(P.crouch&&d>2?.75:1.7)))return false;  // walls always; low cover only from the ground
 return Math.max(d/r,.01)}
// A half-metre grid includes furniture and low fences, which block walking
// but not visibility. The creature cannot follow the player through crawl gaps.
const navSize=475,navMid=237,navCount=navSize*navSize;
const walls=new Uint8Array(navCount),nextCell=new Int32Array(navCount),queue=new Int32Array(navCount);
// Rebuilt from `cols` on every zone change; cells outside an interior zone's bounds are walls.
function rebuildNav(bounds){
 walls.fill(0);nextCell.fill(0);destination=-1;
 for(let n=0;n<navSize;n++){
  walls[n]=walls[navCount-1-n]=walls[n*navSize]=walls[n*navSize+navSize-1]=1;
 }
 if(bounds)for(let n=0;n<navCount;n++){
  const x=(n%navSize-navMid)*.5,z=(Math.floor(n/navSize)-navMid)*.5;
  if(x<=bounds.x0||x>=bounds.x1||z<=bounds.z0||z>=bounds.z1)walls[n]=1;
 }
 for(const {x0,x1,z0,z1} of cols){
  for(let z=Math.ceil((z0-.46)*2);z<=(z1+.46)*2;z++){
   for(let x=Math.ceil((x0-.46)*2);x<=(x1+.46)*2;x++){
    const i=(z+navMid)*navSize+x+navMid;if(i>=0&&i<navCount)walls[i]=1;
   }
  }
 }
 // An open farm door's leaves stand out from the wall: the creature walks round them instead of pushing into one.
 if(!bounds)for(const d of doors?.entries||[])if(!d.low&&d.t===1)for(const l of d.leaves)for(let a=0;a<=d.w;a+=.25){
  const x=l.pivot.position.x+a*l.dx,z=d.z+a*l.dz;
  for(let j=Math.ceil((z-.5)*2);j<=(z+.5)*2;j++)for(let i=Math.ceil((x-.5)*2);i<=(x+.5)*2;i++)walls[(j+navMid)*navSize+i+navMid]=1}
}
const cellIndex=(x,z)=>(Math.round(z*2)+navMid)*navSize+Math.round(x*2)+navMid;
const cellPoint=n=>new THREE.Vector3((n%navSize-navMid)*.5,0,(Math.floor(n/navSize)-navMid)*.5);
function walkableCell(p){
 const i=cellIndex(p.x,p.z);
 if(reached[i])return i;
 for(let radius=1;radius<=5;radius++){
  let best=Infinity,found;
  for(let j=-radius;j<=radius;j++)for(let k=-radius;k<=radius;k++){
   const n=i+j*navSize+k;
   if(!reached[n])continue;
   const c=cellPoint(n),d=c.distanceToSquared(p);
   if(d<best&&!blocked(p.x,p.z,c.x,c.z,true)){best=d;found=n}
  }
  if(found!==undefined)return found;
 }
 return i;
}
// Reuse the reverse breadth-first search while following a stationary target.
let destination=-1;rebuildNav();
const steps=[1,-1,navSize,-navSize],diag=[[navSize,1],[navSize,-1],[-navSize,1],[-navSize,-1]];
function nav(goal){
 const start=walkableCell(C.pos),end=walkableCell(goal);
 if(start===end||!reached[start]||!reached[end])return goal;
 if(end!==destination||!nextCell[start]){
  destination=end;nextCell.fill(0);
  let head=0,tail=1;queue[0]=end;nextCell[end]=end;
  while(head<tail&&!nextCell[start]){
   const n=queue[head++];
   for(let i=0;i<4;i++){
    const near=n+steps[i];
    if(walls[near]&&near!==start||nextCell[near])continue;   // a leaf that swung open onto it must not strand it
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
 schoolBus,{cx:-74,cz:43,w:5,d:5,height:14,dOut:new THREE.Vector3(-74,0,47)},pumpHouse,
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
// The ridges are the iron caps in farm.decorateBuilding. Use a gable end,
// clear of the barn vane, house chimney and the chapel's south spire.
const ridges=blds.flatMap(b=>(b.name==='capilla'?[-1]:[-1,1]).map(side=>({
 b,side,height:b.h+b.rise+.24,
 at:new THREE.Vector3(b.cx,0,b.cz+side*(b.d/2-.35)),
 launch:new THREE.Vector3(b.cx,0,b.cz+side*(b.d/2+5))
})));
// A boot compresses a plank, then the loose fitting under it answers.
// Keep the impact over the listener even when the camera is facing away.
const houseRoof=blds.find(b=>b.name==='casa');
// A little plaster sifts out of the ceiling directly below each boot.
const dustPosition=new THREE.BufferAttribute(new Float32Array(24*3),3);
const roofDust=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',dustPosition),
 new THREE.PointsMaterial({size:.021,color:0xe1c395,transparent:true,depthWrite:false}));
roofDust.visible=false;roofDust.frustumCulled=false;scene.add(roofDust);
function siftDust(dt){
 const t=roofDust.age+=dt;
 if(t>.76||!inHouse(P.pos)){roofDust.visible=false;return}
 roofDust.material.opacity=.74*(1-t/.76);
 for(let i=0;i<dustPosition.count;i++){
  const a=i*2.4,r=.07+.065*(i%7)+.36*t;
  dustPosition.setXYZ(i,r*Math.cos(a),-t*(.5+i%5*.36+2.2*t),r*Math.sin(a))
 }
 dustPosition.needsUpdate=true
}
function roofStep(at,h,n){
 const inside=inHouse(P.pos),gain=clamp(1-at.distanceTo(P.pos)/(inside?24:30),0,1)*(inside?1:.42);
 if(!gain)return;
 if(inside&&!roofDust.visible){
  roofDust.position.set(at.x,houseRoof.h-.08,at.z);
  roofDust.visible=true;roofDust.age=0;siftDust(0)
 }
 const pos=soundAt(at,h),rate=[.68,.58,.63][n%3];
 fx('boots'+n%3,.52*gain,{pos,rate,muffle:inside});
 fx('wood'+n%3,.34*gain,{pos,rate:rate*.82,delay:.038});
 if(n%3===1)fx('rattle',.16*gain,{pos,rate:.56,delay:.15,muffle:true})
}
// The first visit is still safe. A few steps pass over the kitchen,
// hesitate above the phone and recede before the line goes dead.
const firstSteps=[2.6,3.21,3.85,4.41,5.19,6.76,7.34,7.85,8.33];
function kitchenSteps(){
 const i=C.kitchenStep||0;
 if(i>=firstSteps.length||S.t<firstSteps[i])return;
 C.kitchenStep=i+1;
 if(!inHouse(P.pos)||encounters.active)return;
 const at=new THREE.Vector3(-37+1.2*i,0,33.6-.54*i);
 roofStep(at,6.94-Math.abs(at.x+32)*.5,i);
 if(!i&&msgT<=0)msg('Pasos en el tejado.',2)
}
// The same roof joins the siege windows and the farm patrol's lookout.
// Choose an intact pane before crossing. Never steer it toward a hiding spot.
function crossHouse(id,siege){
 const end=boards[id].out,from=C.pos.clone(),side=Math.sign(end.x-houseRoof.cx);
 const a=siege?new THREE.Vector3(houseRoof.cx-side*6,0,from.z):from.clone();
 const b=new THREE.Vector3(houseRoof.cx+side*6,0,end.z);
 C.roofWalk={id,siege,from,a,b,end,t:0,duration:a.distanceTo(b)/(siege?1.52:1.33),steps:0,noise:0};
 C.roost=null;C.fly=true;C.aware=0;C.approach=null;
 if(siege)fx('flap',.28,{pos:soundAt(from),rate:.7});
 else if(msgT<=0)msg('Pasos en el tejado.',2)
}
function rooftopPatrol(){
 const windows=Object.keys(boards).filter(id=>id!=='puerta'&&!boards[id].shattered);
 if(!windows.length)return;
 crossHouse(windows[Math.floor(Math.random()*windows.length)],false)
}
function walkHouse(dt){
 const w=C.roofWalk,{from,a,b,end,siege,duration,id}=w;
 if(C.state!==(siege?'siege':'roam')||!C.fly||!Z.farm||!siege&&(C.awayT>0||current()?.kind==='survive')){
  C.roofWalk=null;return false
 }
 const oldX=C.pos.x,oldZ=C.pos.z;
 const t=(w.t+=dt)-(siege?1.05:0),u=clamp(t/duration,0,1);
 const air=t<0||t>=duration;
 if(t<0){
  const k=1+t/1.05;
  C.pos.lerpVectors(from,a,k*k);C.y=3.86*(1-(1-k)**3)+1.62*Math.sin(k*Math.PI)
 }else if(t<duration){
  C.pos.lerpVectors(a,b,u);
  // Clear the crooked chimney on the west pitch.
  const bend=clamp(1-Math.abs(C.pos.x+35.5)/2.1,0,1);
  C.pos.z+=bend*Math.max(0,29.6-C.pos.z);
  C.y=6.86-.5*Math.abs(C.pos.x-houseRoof.cx);
  if(!siege&&inHouse(P.pos)&&P.sprint)w.noise+=dt;
  if(u>.55&&!w.warned&&inHouse(P.pos)){
   w.warned=true;
   if(msgT<=0&&(!siege||C.attack===id))msg(end.x<houseRoof.cx?'Cruje el lado de la radio.':'Cruje el lado del ropero.',2.4)
  }
 }else{
  if(!siege&&w.enter==null){
   w.enter=inHouse(P.pos)&&!boards[id].shattered&&Math.random()<(w.noise>.5?.85:.48);
   if(!w.enter){
    C.roofWalk=null;C.tgt=awayPick();C.flyT=rnd(12,21);
    fx('downstroke',.42,{pos:soundAt(C.pos,C.y),rate:.68});return false
   }
  }
  const k=Math.min(1,(t-duration)/.96);
  C.pos.lerpVectors(b,end,1-(1-k)**2);C.y=3.86*(1-k*k)+.6*Math.sin(k*Math.PI);
  if(k===1){
   C.roofWalk=null;C.fly=false;C.y=0;C.stuck=0;C.approach=null;
   fx('sole',.38,{pos:soundAt(end,.2),rate:.53});
   if(!siege){C.flyT=rnd(12,21);startWindowRaid(id)}
   return true
  }
 }
 const dx=C.pos.x-oldX,dz=C.pos.z-oldZ,d=Math.hypot(dx,dz);
 if(d>.0001)C.yaw=lerpA(C.yaw,Math.atan2(dx,dz),dt*9);
 const beat=Math.floor(C.phase/Math.PI);
 C.phase+=air?dt*7:d*(C.gaitPace||4.6);
 if(!air&&Math.floor(C.phase/Math.PI)!==beat)roofStep(C.pos,C.y,w.steps++);
 animateCreature(dt,d,air,false,C.pos.distanceTo(P.pos));
 wingShadow.hide();
 return true
}
function patrolRoof(){
 // Rotate lookouts. Prefer roofs near the patrol route; don't use the
 // player's current position to face the lookout once it has settled.
 let best,score=Infinity;
 for(const ridge of ridges){
  const cost=ridge.at.distanceTo(P.pos)+.18*ridge.at.distanceTo(C.pos)+(ridge===C.lastRidge?32:0);
  if(cost<score){score=cost;best=ridge}
 }
 C.lastRidge=best;
 C.roost={ridge:best,phase:'approach',time:0};
 C.fly=true;C.approach=null;C.firstPass=false;C.wait=0;C.stuck=0;
 fx('flap',.34,{pos:soundAt(C.pos),rate:.68})
}
// A high lookout can see over its own eaves. Start the ordinary wall
// check just beyond the facade, never inside or through a second building.
function lookoutBlocked(at){
 const {x,z}=C.pos,r=C.roost;
 if(!r||r.phase==='approach'||!C.fly||C.y<r.ridge.height-.1)return blocked(x,z,at.x,at.z);
 if(bAt(at))return true;
 const {b,side}=r.ridge,dx=at.x-x,dz=at.z-z;
 if(side*dz<0)return blocked(x,z,at.x,at.z);
 const edge=b.cz+side*(b.d/2+.32);
 const t=Math.min((b.w/2+.32)/(Math.abs(dx)||1e-6),Math.max(0,side*(edge-z))/(Math.abs(dz)||1e-6));
 return t>=1||blocked(x+dx*t,z+dz*t,at.x,at.z)
}
// Normal sight, noise and suspicion still run during a patrol. An alert
// launches it past the eaves before handing the pursuit back to the dive AI.
function roofFlight(dt,see,pd){
 const r=C.roost,{at,launch,height,side}=r.ridge;
 if(C.state!=='roam'||C.awayT>0||current()?.kind==='survive'){
  if(r.phase==='approach'){C.roost=null;return null}
  r.phase='launch'
 }
 if(r.phase==='approach'){
  if(C.pos.distanceToSquared(at)>.01)return {goal:at,speed:C.y<3?0:12,height:10};
  r.phase='settle'
 }
 if(r.phase==='settle'){
  if(C.y>height+.11)return {goal:at,speed:0,height};
  C.y=height;r.phase='watch';C.aware=0;   // a full warning from the perch even after spotting movement in flight
  fx('boots1',.42*clamp(1-pd/60,0,1),{rate:.59,pos:soundAt(at,height),muffle:!!bAt(P.pos)})
 }
 if(r.phase==='watch'){
  r.time+=dt;
  if(r.time>2.25&&r.ridge.b===houseRoof&&inHouse(P.pos)&&!r.checked){
   r.checked=true;rooftopPatrol();
   if(C.roofWalk)return {goal:null,speed:0,height}
  }
  if(r.time<7||see||C.aware){
   if(!see)C.yaw=lerpA(C.yaw,(side===1?0:Math.PI)+1.06*Math.sin(1.17*r.time),dt*3);
   return {goal:null,speed:0,height}
  }
  r.phase='launch';C.tgt=roamPick()
 }
 if(C.pos.distanceToSquared(launch)>.1)return {goal:launch,speed:7,height:height+1.7};
 C.roost=null;C.flyT=rnd(12,21);
 return null
}
// Two times in five it patrols the parts still missing, or the truck once all are found.
function guardPick(){if(!Z.farm)return null;const need=inter.filter(o=>o.kind==='obj'&&o.on),spot=parts()===3?farm.truck.position:need.length?need[Math.random()*need.length|0].pos:null;
 if(spot)for(let i=0;i<8;i++){const v=new THREE.Vector3(clamp(spot.x+rnd(-12,12),-EDGE,EDGE),0,clamp(spot.z+rnd(-12,12),-EDGE,EDGE));if(!bAt(v)&&!walls[cellIndex(v.x,v.z)])return v}return null}
// It walks to where you were (snapped to a spot it can reach), then checks the nearest known hiding place. Being heard never shortens a search.
// A wardrobe it checks: one you hid in before, near the search (the campaign's rule); after a sighting, also the
// nearest one, empty or not (v15's rule). A scent never sends it to a wardrobe.
function searchAt(at,time,clue='sight'){const n=walkableCell(at),spot=reached[n]?cellPoint(n):C.pos.clone();
 Object.assign(C,{state:'search',search:Math.max(time,C.state==='search'?C.search:0),check:null,wait:0,inspectTime:0,clue,approach:null});C.tgt.copy(spot);C.last.copy(spot);
 if(clue==='scent')return;
 let near=25;for(const w of wards)if(w.used&&w.front.distanceTo(at)<near){near=w.front.distanceTo(at);C.check=w}
 if(C.check||clue!=='sight')return;
 let best=7;
 for(const w of wards){
  const d=w.front.distanceTo(at);
  if(d<best&&!blocked(at.x,at.z,w.front.x,w.front.z)){best=d;C.check=w}
 }
}
// When it loses sight it runs to where you were heading, not where it last saw you.
function predict(){const p=C.last.clone().addScaledVector(C.pv,1.6);p.x=clamp(p.x,-105,105);p.z=clamp(p.z,-105,105);if(!walls[cellIndex(p.x,p.z)])C.last.copy(p)}
// A search point near where it last knew you were, on a cell it can walk to.
function searchPick(){for(let i=0;i<8;i++){const v=V3([clamp(C.last.x+rnd(-7,7),-EDGE,EDGE),0,clamp(C.last.z+rnd(-7,7),-EDGE,EDGE)]);if(reached[cellIndex(v.x,v.z)]&&!(bAt(v)&&!bAt(C.last))&&!(C.entry&&!bAt(v)))return v}return C.last.clone()}
function roamPick(){if(C.awayT>0&&Z.farm)return awayPick();if(!Z.farm){const r=(Z.roam||[]).filter(p=>!C.awayT||p.distanceTo(P.pos)>=GONE_FAR),all=r.length?r:Z.roam||[];return (all[Math.random()*all.length|0]||C.pos).clone()}if(Math.random()<.4){const v=guardPick();if(v)return v}const rad=clamp(40-parts()*8,16,40);for(let i=0;i<10;i++){const a=rnd(0,6.28),d=rnd(rad*.6,rad),v=new THREE.Vector3(clamp(P.pos.x+Math.cos(a)*d,-EDGE,EDGE),0,clamp(P.pos.z+Math.sin(a)*d,-EDGE,EDGE));if(!bAt(v)&&!walls[cellIndex(v.x,v.z)])return v}return new THREE.Vector3(0,0,0)}
// A farm point 45 m from you on its own side (on from you through it), one it can walk to and outside every building.
function awayPick(){const a0=Math.atan2(C.pos.z-P.pos.z,C.pos.x-P.pos.x);
 for(let i=0;i<16;i++){const a=a0+(i%2?1:-1)*Math.ceil(i/2)*.4,v=V3([clamp(P.pos.x+Math.cos(a)*45,-EDGE,EDGE),0,clamp(P.pos.z+Math.sin(a)*45,-EDGE,EDGE)]);if(reached[cellIndex(v.x,v.z)]&&!bAt(v)&&v.distanceTo(P.pos)>=GONE_FAR)return v}
 const t=C.awayT;C.awayT=0;const v=roamPick();C.awayT=t;return v}   // none: an ordinary roam point (roamPick would call back here while awayT runs)
// It is really leaving: out of the world, or roaming at least GONE_FAR away and not closing on you (CLOSING m/s: the
// smoothed rate only decays toward 0, so a creature that stopped never reads exactly 0); in your view it must also be
// facing away.
const gone=()=>!C.g.visible||C.state==='wait'||C.state==='roam'&&!C.aware&&Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z)>=GONE_FAR&&C.closing<=CLOSING&&(!inView(C.pos)||Math.sin(C.yaw)*(P.pos.x-C.pos.x)+Math.cos(C.yaw)*(P.pos.z-C.pos.z)<=0);
function startFlyby(){C.roost=null;C.firstPass=false;const a=rnd(0,6.28),dx=Math.cos(a),dz=Math.sin(a);C.from=new THREE.Vector3(P.pos.x-dx*85,0,P.pos.z-dz*85);C.to=new THREE.Vector3(clamp(P.pos.x+dx*70,-EDGE,EDGE),0,clamp(P.pos.z+dz*70,-EDGE,EDGE));C.pos.copy(C.from);C.y=20;C.state='flyby';C.g.visible=true;}
// ---------- siege (Chapter 3) ----------
// It works round the barred house one opening at a time, and comes in only where a board gives way.
const inHouse=p=>bAt(p)?.name==='casa';
// Where barring the front door works: inside, and out of the open door's swing (boardUp shuts the door). The prompt
// is offered only here, so a hold that is offered always bars it.
const barFrom=p=>inHouse(p)&&!(casaDoor.open&&p.z>35.4);
const houseHolds=()=>inHouse(P.pos)&&!C.entry&&Object.values(boards).every(b=>b.hp>0);
function siegeGo(id){
 const old=boards[C.attack];
 if(!C.roofWalk&&C.visits>1&&id!=='puerta'&&old&&C.attack!=='puerta'&&
    C.pos.distanceTo(old.out)<1&&(old.out.x+32)*(boards[id].out.x+32)<0)crossHouse(id,true);
 C.attack=id;C.mode='walk'
}
const nearestBoard=p=>Object.keys(boards).reduce((a,b)=>p.distanceTo(boards[b].out)<p.distanceTo(boards[a].out)?b:a);
function siegePick(){
 C.visits++;
 if(C.visits%SIEGE.doorEvery===0&&C.attack!=='puerta')return 'puerta';
 const w=Object.keys(boards).filter(i=>i!=='puerta'&&i!==C.attack),hp=i=>boards[i].hp/boards[i].max;
 if(Math.random()<.5)return w.reduce((a,b)=>hp(b)+Math.random()*.01<hp(a)?b:a);   // the weakest window
 return w.reduce((a,b)=>P.pos.distanceTo(boards[b].out)>P.pos.distanceTo(boards[a].out)?b:a);   // the farthest one
}
function siegeStart(){
 C.roofWalk=null;
 // A flyby directly above the house is still outside the boarded door.
 const inside=!C.fly&&C.y<3&&inHouse(C.pos);
 Object.assign(C,{aware:0,fly:false,approach:null,sawHide:false,check:null,stuck:0,y:0,visits:0,entry:null,
  attack:'puerta',mode:'hit',knocks:SIEGE.knocks,st:SIEGE.wind+1,vt:0,braced:0,side:0});
 if(inside){C.entry='puerta';searchAt(C.pos,SIEGE.inSearch);return}   // it was already in: search, then out
 C.state='siege';C.pos.copy(boards.puerta.out);C.g.visible=true;   // behind the shut door: never in view
}
function siegeResume(){Object.assign(C,{state:'siege',aware:0,check:null,fly:false,approach:null});if(!C.entry)siegeGo(siegePick())}
function siegeHit(){
 const b=boards[C.attack],near=clamp(1-P.pos.distanceTo(b.position)/22,0,1),pos=soundAt(b.position);
 b.rotation[C.attack==='puerta'?'z':'x']=rnd(-.04,.04);
 if(C.knocks>0){C.knocks--;C.st=SIEGE.knockGap;fx('wood0',.35*near,{rate:.8,pos});if(!C.knocks)siegeGo(siegePick());return}
 const gap=SIEGE.gap0+(SIEGE.gap1-SIEGE.gap0)*clamp(goalT/current().seconds,0,1),held=P.busy?.id===C.attack,k=planks(b);
 C.st=gap;C.vt+=gap;if(held)C.braced++;else b.hp--;
 fx('door',.38*near+.08,{rate:held?.75:.55,pos});
 fx('slam',(.44*near+.08)*(held?.5:1),{rate:held?1.12:.85,pos});
 if(planks(b)<k)fx('clatter',.4*near+.05,{pos});
 if(!b.hp){breakBoard(C.attack);Object.assign(C,{mode:'climb',st:SIEGE.climb});speak('NICO: ¡Arrancó las tablas! ¡Tápala o escóndete!',3,3);return}
 // The last SIEGE.late s it tears at the window beside this one too, every SIEGE.second-th hit (none beside the door):
 // a board you are not holding can give way there, and it walks along the wall to that one and climbs in there (never a jump between windows).
 const w2=C.attack!=='puerta'&&goalT>=current().seconds-SIEGE.late&&++C.side%SIEGE.second===0&&Object.keys(boards).filter(i=>i!=='puerta'&&i!==C.attack&&boards[i].hp&&P.busy?.id!==i&&Math.sign(boards[i].out.x-boards[i].position.x)===Math.sign(b.out.x-b.position.x)).sort((i,j)=>boards[i].hp-boards[j].hp)[0];
 if(w2){const b2=boards[w2];b2.hp--;planks(b2);b2.rotation.x=.04;fx('door',.4*clamp(1-P.pos.distanceTo(b2.position)/22,0,1)+.1,{rate:.6,pos:soundAt(b2.position)});
  if(!b2.hp){if(held){P.busy=null;msg('Aguantó. Se fue a otra.',2)}C.left={id:C.attack,t:S.t};breakBoard(w2);Object.assign(C,{attack:w2,mode:'walk'});speak('NICO: ¡Arrancó las tablas! ¡Tápala o escóndete!',3,3);return}}
 if(C.vt>=(C.attack==='puerta'?SIEGE.visitDoor:SIEGE.visit)||C.braced>=SIEGE.braced){
  if(held){P.busy=null;msg('Aguantó. Se fue a otra.',2)}   // it moves on while you brace: the hold ends as a success
  C.left={id:C.attack,t:S.t};siegeGo(siegePick())}
}
// Where it walks this frame (null = stand and face the board).
function siegeStep(dt){
 if(C.entry){const e=boards[C.entry];if(C.pos.distanceTo(e.in)>1)return e.in;   // leaves the way it came
  C.pos.copy(e.out);C.entry=null;siegeGo(siegePick());return null}
 const b=boards[C.attack];
 if(C.mode==='walk'){if(C.pos.distanceTo(b.out)>.6)return b.out;
  Object.assign(C,{mode:b.hp?'hit':'climb',st:b.hp?SIEGE.wind:SIEGE.climb,vt:0,braced:0});speak(b.call,2,2.5)}
 C.face=b.position;
 if((C.st-=dt)>0)return null;
 if(C.mode==='climb'){C.entry=C.attack;C.pos.copy(b.in);searchAt(b.in,SIEGE.inSearch);C.aware=0;return null}
 siegeHit();return null;
}
// One fixed crossing of the bend. No target, sight check or knowledge
// transferred to the hunter, who stays asleep for the entire chapter.
let roadPass=null;
function chapelShadow(dt){
 if(roadPass===null){
  if(current()?.id!=='walkBack'||P.pos.z>42||P.pos.z<38||Math.abs(P.pos.x-roadX(P.pos.z))>5)return;
  roadPass=0
 }
 if(roadPass>=2)return;
 const prev=roadPass,t=roadPass+=dt;
 if(t>=2){wingShadow.hide();return}
 const x=roadX(32)+16*(1-t),z=32+5*(1-t);
 const fade=Math.min(1,t*2,(2-t)*2);
 wingShadow.show(x,z,Math.atan2(16,5),t*5,fade,.085,1.26,fade*.85);
 if(prev===0)fx('flap',.36,{pos:soundAt({x,z},11),rate:.65});
 if(prev<.92&&t>=.92)fx('swish',.27,{pos:soundAt({x,z},10),rate:.58})
}
function cUpdate(dt){
 if(!C.fly||C.state==='wait'||C.state==='siege')C.roost=null;
 if(Z.farm&&doors.update(dt))rebuildNav();
 if(splinters.visible)fallGlass(dt);
 if(roofDust.visible)siftDust(dt);
 const items=parts(),pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);let goal=null,speed=0,goalY=0;
 if(dt){const v=(C.gap-pd)/dt;C.closing=Math.abs(v)>20?0:C.closing+(v-C.closing)*Math.min(1,dt);C.gap=pd;C.awayT=Math.max(0,C.awayT-dt)}   // m/s it closes on you, smoothed over about a second; a jump (placed, moved) restarts it
 if(C.roofWalk&&walkHouse(dt))return;
 if(C.raid){
  if(C.state==='roam'&&Z.farm&&!C.fly&&!C.awayT&&current()?.kind!=='survive')return climbWindow(dt,pd);
  C.raid=null
 }
 if(C.state==='wait'){
  if(chap().id==='house'&&current()?.id!=='siege')kitchenSteps();
  if(chap().id==='chapel')chapelShadow(dt);
  // Waiting beside the truck in The Harvest, even after skipping the intro, never triggers a reveal: it comes PASS_DELAY s after you set off.
  if(Z.farm&&chap().harvest&&!items&&Math.hypot(P.pos.x-.4,P.pos.z-75)<PASS_RADIUS)return;
  C.timer-=dt;if(C.timer<0){if(Z.farm)crossing();else appear('roam')}return}
 if(C.hold>0){if(C.hold>=OPEN_HOLD)fx('roar',.35,{pos:soundAt(C.pos,C.y+1.2)});C.hold=Math.max(0,C.hold-dt);if(C.state==='hunt')C.yaw=lerpA(C.yaw,Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z),dt*6);sound?.hunt(false);animateCreature(dt,0,false,false,pd);return}   // the grace waits out the hold
 const see=!(C.state==='siege'&&inHouse(P.pos))&&!predator.locked&&sees();
 const clue=predator.sense(dt,see,pd);
  // the run it watched you take: the dive leads it
 if(see){
  if(C.contact&&dt)C.pv.lerp(P.pos.clone().sub(C.pp).multiplyScalar(1/dt).clampLength(0,7),Math.min(1,dt*6));
  else C.pv.setScalar(0);
  C.pp.copy(P.pos);
 }
 C.contact=see;
 // sees() last, so `see` keeps its distance (0.6 s to notice point blank); T4 rule 17: working the boards it hunts only a player outside, never one seen through a broken opening
 let pass=null,patrol=null;
 if(C.state==='flyby'&&!C.firstPass){
  if(see){C.state='roam';C.tgt.copy(C.pos);C.flyT=rnd(12,21)}
  else if(clue)searchAt(clue.point,8,clue.kind);
 }
 if(C.state==='flyby'){goal=C.to;speed=C.firstPass?PASS_SPEED:14;goalY=C.firstPass?PASS_HEIGHT:15;C.fly=true;if(C.firstPass)C.g.visible=false;
  if(Math.hypot(C.pos.x-C.to.x,C.pos.z-C.to.z)<3){if(C.firstPass)C.g.visible=true;C.state='roam';C.tgt=awayPick();
   if(C.firstPass&&Math.abs(P.pos.x)<8)C.tgt.set(-66,0,16);
   C.flyT=C.firstPass?rnd(30,55):rnd(12,21)}}   // it lands on ahead, never back over you
 else{
  if(C.state!=='hunt'){
   if(see){if(!C.aware)fx('roar',.12,{rate:.5,length:.9,pos:soundAt(C.pos,C.y+1.2)});   // it noticed you
    C.last.copy(P.pos);if(C.state==='search')C.tgt.copy(P.pos);
    const noticing=.6+5.4*see;
    C.aware=C.roost?Math.min(C.roost.phase==='watch'?1:.5,C.aware+dt/Math.max(4.2,noticing)):
      Math.min(C.fly||C.y>1.2?.9:1,C.aware+dt/noticing)}                 // 0.6 s point blank .. 6 s at the edge
   else{if(C.aware>=.5&&C.state==='roam')searchAt(C.last,10);C.aware=Math.max(0,C.aware-dt*.3)}
   if(C.grace>0){C.grace-=dt;C.aware=Math.min(C.aware,GRACE_AWARE)}else if(current()?.chase&&!P.hidden)C.aware=1;   // on a chase leg, once the grace is over, it knows
   if(C.aware>=1){C.state='hunt';C.last.copy(P.pos);C.lost=0;C.aware=1;msg('¡CORRE!',1.5);
    if(!current()?.chase&&pd>STRIKE_NEAR){C.hold=NOTICE;fx('roar',.3,{pos:soundAt(C.pos,C.y+1.2)})}}}   // it found you: a roar and a beat to run before it comes, unless it is already on you
  // A footstep, landing or door is heard where it happened (predator.js), a scent where you were a while ago: one point each, never a live fix.
  if(clue&&C.state!=='hunt'&&C.state!=='siege')searchAt(clue.point,clue.kind==='scent'?5:8,clue.kind);
  if(C.state==='roam'){
   if(!C.fly&&canFly()&&['harvest','wings'].includes(chap().id)&&!C.awayT&&current()?.kind!=='survive'){
    if(!Number.isFinite(C.flyT))C.flyT=rnd(12,21);
    if(C.flyT>13&&inHouse(P.pos))C.flyT=13;
    if((C.flyT-=dt)<0&&!see&&!C.aware&&pd>16&&!bAt(C.pos)&&!flightHeight(null,0))patrolRoof()
   }
   if(see){speed=0;goal=null;C.face=P.pos}else{if(C.wait>0){C.wait-=dt}else{goal=C.tgt;speed=2.3;if(!C.fly&&C.pos.distanceTo(C.tgt)<1.5){C.tgt=roamPick();if(Math.random()<.35)C.wait=rnd(2,5)}}}}
  else if(C.state==='siege'){goal=siegeStep(dt);if(C.roofWalk)return;speed=goal?SIEGE.walk:0}
  else if(C.state==='search'&&C.check){goal=C.check.front;speed=3.3;
   if(!C.fly&&C.pos.distanceTo(goal)<1.3){const w=C.check;goal=null;C.face=w.pos;if(!C.inspectTime)C.knew=!!w.inspected;C.inspectTime+=dt;
    if(P.hidden===w&&(C.sawHide||(w.used>1||C.knew)&&C.inspectTime>.85))return die();   // it watched you get in; or, after a moment's look, a second check or one it already looked inside
    if(C.inspectTime>.85)w.inspected=true;                                         // only a visit makes a wardrobe familiar
    if(!C.wait){C.wait=2.5;w.anim=.06;fx('door',.3,{rate:.62,pos:soundAt(w.pos)})}  // the door jolts about 19 degrees; the slit stays
    else if((C.wait-=dt)<=0){C.wait=0;if(P.hidden===w){w.used=2;msg('Sacudió la puerta y siguió de largo. La próxima vez la abre.',4)}C.check=null}}}
  else if(C.state==='search'){goal=C.tgt;speed=see&&pd>STRIKE_NEAR?0:3.3;if(!speed)C.face=P.pos;C.search-=dt;if(!C.fly&&C.pos.distanceTo(C.tgt)<1.3)C.tgt=searchPick();if(C.search<0){C.aware=0;if(current()?.siege)siegeResume();else{C.state='roam';C.tgt=roamPick()}}}   // a search that sees you stops and stares while it makes you out
  else if(C.state==='hunt'&&!predator.locked){
   speed=(lab?6.6:5.1)+.3*items;   // the escape lab: faster than her sprint, so obstacles and sight lines decide it
   if((current()?.chase||C.breakOff)&&!P.hidden){C.last.copy(P.pos);C.lost=0;speed=pd<CHASE_GAP?Math.min(speed,CHASE_CLOSE):Math.max(speed,CHASE_FAST)}   // the chase band: in the fog behind you
   if(C.sawHide&&P.hidden){
    goal=P.hidden.front;
    if(C.y<1.2&&C.pos.distanceTo(goal)<1.3&&!blocked(C.pos.x,C.pos.z,goal.x,goal.z))return die();
   }else if(see){
    C.last.copy(P.pos);C.clue='sight';C.lost=0;goal=C.last;
   }else if(clue&&!current()?.chase&&!C.breakOff){
    // Hearing does not maintain visual pursuit through a closed door.
    C.pv.setScalar(0);C.aware=.35;searchAt(clue.point,8,clue.kind);
    goal=C.tgt;speed=3.3;
   }else{
    if(!C.lost)predict();
    C.lost+=dt;goal=C.last;
    if(C.lost>4.5||C.pos.distanceTo(C.last)<1.2){
     searchAt(C.last,10,C.clue||'sight');C.aware=.2;C.sawHide=false;
      if(canFly())   // a zone has no sky to take off into
      if(!C.fly&&!bAt(C.pos)&&!bAt(C.last)&&Math.random()<.45&&flightHeight(null,0)===0){C.fly=true;C.approach=null;fx('flap',.5*Math.pow(clamp(1-pd/40,0,1),1.2),{rate:.7,pan:panAt(C.pos)})}
    }
   }
   if(pd>40&&!C.fly&&see&&!bAt(C.pos)&&canFly())C.fly=true}
  // The dive (predator.js): a telegraphed strike on the farm, warned a second ahead, that a sidestep dodges. Never in a siege or a chase leg.
  if(C.roost)patrol=roofFlight(dt,see,pd);
  if(!patrol&&Z.farm&&!C.hold&&!current()?.siege&&!current()?.chase&&!C.breakOff){
   pass=predator.attack(dt,see,pd);
  }else if(predator.locked)predator.cancel();
  if(patrol){goal=patrol.goal;speed=patrol.speed;goalY=patrol.height}
  else if(pass){goal=pass.goal;speed=pass.speed;goalY=pass.height}
  else if(C.fly){
   if(!(C.state==='hunt'&&pd<HUNT_FLY))speed=Math.max(speed,10);   // a hunt this close flies no faster than it runs: no dive
   // Keep the approach even if the player moves or disappears during descent.
   if(!C.approach){
    const target=goal||C.pos;
    const building=airObstacles.find(b=>Math.abs(target.x-b.cx)<b.w/2+4&&Math.abs(target.z-b.cz)<b.d/2+4);
    if(building)C.approach=building.dOut.clone().add(new THREE.Vector3(0,0,5));
   }
   if(C.approach)goal=C.approach;
   let landing=(!goal||C.pos.distanceTo(goal)<5)&&flightHeight(null,0)===0;
   const at=goal||C.pos;if(landing&&C.state!=='hunt'&&!current()?.siege&&Math.min(pd,Math.hypot(at.x-P.pos.x,at.z-P.pos.z))<LAND_MIN){C.tgt=awayPick();goal=C.tgt;landing=false}   // only a hunt lands next to you; a search walks back in
   goalY=landing?0:8;
   if(landing&&C.y<.6){C.fly=false;C.drop=true;C.fallV=-1.6*C.y;C.stuck=0;C.approach=null;if(C.state!=='hunt'){C.grace=Math.max(C.grace,LAND_GRACE);C.aware=Math.min(C.aware,GRACE_AWARE)}}
  }
 }
 if(C.fly&&!pass&&(!patrol||C.roost?.phase==='approach')){
  const safe=flightHeight(goalY===0?null:goal,goalY);
  if(safe>goalY&&C.y<safe-2)speed*=.35;
  goalY=safe;
 }
 // Cause before effect: the wings live folded into its back. When it decides to fly it stops,
 // hunches, and they push out and unfurl; only then does it leave the ground or the roof.
 if(C.y>2&&!C.g.visible)C.wingOut=1;   // already airborne out of sight (a pass from 85 m)
 if(C.fly&&!C.wasFly&&(C.wingOut||0)<.5)C.perch=true;
 if(C.perch&&(!C.fly||C.wingOut>=.92))C.perch=false;
 if(C.perch&&!pass){goalY=C.y;speed=0}
 C.wasFly=C.fly;
 // move
 // The last half metre of a landing is a fall under gravity, so the touchdown carries weight.
 if(C.fly)C.drop=false;
 if(C.drop){C.fallV-=9.81*dt;C.y=Math.max(0,C.y+C.fallV*dt);if(C.y===0){C.drop=false;C.motion.impact(-C.fallV)}}
 else{C.y+=(goalY-C.y)*Math.min(1,dt*(pass?7:C.state==='flyby'?1:1.6));if(!C.fly&&C.y<.05)C.y=0}
 let moved=0;
 if(goal&&speed>0){const tg=(pass||C.state==='flyby'||(C.fly&&C.y>3))?goal:nav(goal);const dx=tg.x-C.pos.x,dz=tg.z-C.pos.z,d=Math.hypot(dx,dz);
  if(d>.05){const st=Math.min(d,speed*dt*(!C.fly&&inCorn(C.pos)?.85:1)),ox=C.pos.x,oz=C.pos.z;C.pos.x+=dx/d*st;C.pos.z+=dz/d*st;if(!(C.fly&&C.y>2.5))collide(C.pos,.45);moved=Math.hypot(C.pos.x-ox,C.pos.z-oz);
   C.yaw=lerpA(C.yaw,Math.atan2(dx,dz),dt*6);
   if(!C.fly&&C.state!=='flyby'){if(moved<st*.3)C.stuck+=dt;else C.stuck=Math.max(0,C.stuck-dt);if(C.stuck>1.3){
    const b=bAt(C.pos);
    if(current()?.siege){if(C.entry&&C.state==='search'){C.check=null;C.tgt=searchPick()}else{if(C.entry)C.pos.copy(boards[C.entry].in);siegeResume()}}   // never flies or cuts a search in the siege: stuck inside (an open door leaf) it searches elsewhere
    else if(b){C.state='search';C.tgt.copy(b.dIn);C.search=Math.max(C.search,4);C.aware=0}
    else if(canFly())C.fly=true;
    else if(C.state==='hunt'){searchAt(C.last,STUCK_SEARCH);C.aware=.6}else if(C.state==='search'){C.check=null;C.tgt=searchPick()}else C.tgt=roamPick();
    C.stuck=0
   }}}}
 else if(C.face){C.yaw=lerpA(C.yaw,Math.atan2(C.face.x-C.pos.x,C.face.z-C.pos.z),dt*3)}
 C.face=null;
 // contact
 // A dive misses a player under a roof or crouched in the corn, and only connects on its line (1.16 m).
 if(!P.hidden&&(!predator.locked||!bAt(P.pos)&&!(P.crouch&&inCorn(P.pos)))&&C.y<1.2&&C.state==='hunt'&&C.pos.distanceTo(P.pos)<(predator.locked?1.16:CONTACT)&&!blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z,true))return die();
 // sounds
 const air=(C.fly||C.state==='flyby')&&C.roost?.phase!=='watch'&&!C.perch,pace=C.gaitPace||2.8;   // unfurling on the ground is still standing
 sound?.hunt(C.state==='hunt'&&!cut&&!P.dead&&!P.won);
 searchVoice(dt,moved,air,pd);
 const previousPhase=C.phase,beat=Math.floor(previousPhase/Math.PI);
 const unseenPass=C.state==='flyby'&&C.firstPass;
 // A long approach, one silent glide overhead, then a receding stroke.
 // Flight stays on the original line even if the player stops or hides.
 const glide=unseenPass?1-THREE.MathUtils.smoothstep(pd,5,16):C.dive;
 C.phase+=air?dt*(unseenPass?7.8:7)*(1-.84*glide):moved*pace;
 if(!air&&Math.floor(C.phase/Math.PI)!==beat){
  creatureSound(.14,170,.5*Math.pow(clamp(1-pd/35,0,1),2))
 }
 if(air&&Math.sin(C.phase)<0&&Math.sin(previousPhase)>=0){
  if(unseenPass){
   const v=Math.pow(clamp(1-pd/55,0,1),1.35);
   creatureSound(.44,260,v*(1-glide),C.pos.distanceTo(C.from)<40?.76:.62);
  }else creatureSound(.28,260,.6*Math.pow(clamp(1-pd/60,0,1),2),.82);
 }
 if(unseenPass&&!C.passPeak&&pd<7){
  C.passPeak=true;
  const roof=!!bAt(P.pos);
  fx('swish',roof?.1:.42,{rate:.56,pos:soundAt(C.pos,C.y),muffle:roof})
 }
 if(unseenPass&&!bAt(P.pos)){
  const fade=Math.min(1,C.pos.distanceTo(C.from)/10,C.pos.distanceTo(C.to)/10);
  wingShadow.show(C.pos.x,C.pos.z,C.passYaw,C.phase,fade,.085,1.2,glide)
 }else if(air&&C.g.visible&&C.y>2.5&&pd<45&&!bAt(P.pos))wingShadow.show(C.pos.x,C.pos.z,C.yaw+Math.PI,C.phase,clamp((C.y-2.5)/3,0,1)*clamp(1-pd/45,0,1)*.8);
 else wingShadow.hide();
 animateCreature(dt,moved,air,see,pd);
}
const motionAt=new THREE.Vector3();
// Gait from the CMU motion capture walks and runs (mocap.cs.cmu.edu, see README):
// a walk keeps a foot down (duty about .56, pelvis highest at mid-stance) and
// a run has a flight phase (duty .25 sprinting to .4 jogging; .3 here, pelvis
// lowest at mid-stance).
// The ground a planted foot covers is bounded by the leg (.84 leg lengths
// in this crouch), so the stride follows from the duty: 1.5 legs walking,
// 2.8 running, as in the captures. Leg here is .91 m.
const FLARE_SWEEP=.8;    // stroke plane tilt while braking for a landing
const GAIT={leg:.91,reach:.84,walk:{duty:.56,bob:.016},run:{duty:.3,bob:-.05}};
function animateCreature(dt,moved,air,see,pd){
 const cycle=2*Math.PI;
 // Walk below a Froude number of .4, run above 1. The phase advance uses
 // the same pace next frame, so planted feet cover exactly one stride.
 const froude=C.motion.out.speed**2/(9.81*GAIT.leg);
 C.run=(C.run||0)+((air?C.run||0:THREE.MathUtils.smoothstep(froude,.4,1))-(C.run||0))*(1-Math.exp(-4*dt));
 const gait=k=>THREE.MathUtils.lerp(GAIT.walk[k],GAIT.run[k],C.run);
 const pace=C.gaitPace=cycle*gait('duty')/(GAIT.reach*GAIT.leg);
 // Ground motion follows distance travelled. Blend the joints through takeoff and landing.
 const blend=1-Math.exp(-10*dt),sw=Math.sin(C.phase);
 C.stride+=((air||!dt?0:clamp(moved/(dt*2.2),0,1))-C.stride)*blend;
 C.lift+=((air?1:0)-C.lift)*blend;
 C.alert+=((C.state==='hunt'?1:.6*C.aware)-C.alert)*blend;
 C.stalk=(C.stalk||0)+(((C.state==='search'&&!air)?1:0)-(C.stalk||0))*blend;
 // Flight effort from the real climb rate. Takeoff: the legs finish their
 // push and the first stroke starts from the top. Landing: the membranes
 // flare forward to brake and the legs reach for the ground.
 if(dt>0){C.climbV=(C.climbV||0)+((C.y-(C.lastY??C.y))/dt-(C.climbV||0))*(1-Math.exp(-dt/.1))}C.lastY=C.y;
 if(air&&C.lift<.05&&C.y<.6){C.launch=1;C.phase+=((Math.PI/2-.2-C.phase)%cycle+cycle)%cycle}
 C.launch=Math.max(0,(C.launch||0)-dt/.6);
 const launch=C.launch*C.launch*(3-2*C.launch),rising=air?clamp(C.climbV/6,0,1):0;
 const braking=C.drop?1:air?(1-THREE.MathUtils.smoothstep(C.y,.8,4))*clamp(-C.climbV/2,0,1):0;
 C.flare=(C.flare||0)+(braking-(C.flare||0))*(1-Math.exp(-8*dt));
 if(C.drop)C.wingAdd=(C.wingAdd||0)+dt*8;
 // Wings out: 0 folded into the back, .5 pushed out but still folded, 1 unfurled for flight.
 const wantWings=C.fly||C.drop||C.state==='flyby'||(C.y>.05&&C.roost?.phase!=='watch');
 const was=C.wingOut||0;C.wingOut=clamp(was+(wantWings?dt/.8:-dt/1.3),0,1);
 if(was<.02&&C.wingOut>=.02&&C.g.visible&&dt>0){const d=C.pos.distanceTo(P.pos);fx('cloth',.3*clamp(1-d/30,0,1),{rate:.6,pos:soundAt(C.pos)});fx('flap',.32*clamp(1-d/40,0,1),{rate:.5,delay:.42,pos:soundAt(C.pos)})}
 const emerge=THREE.MathUtils.smoothstep(C.wingOut,0,.5),unfurl=THREE.MathUtils.smoothstep(C.wingOut,.42,1);
 const flare=C.flare,open=Math.max(C.lift,flare,.62*unfurl*(1-C.lift)),effort=(1+.35*rising+.55*launch)*(1+.25*flare);
 // A slower recovery and a short loaded stroke. Keep the sound phase
 // and dive timing intact as the wing tips trail the shoulder.
 const stroke=C.phase-.31*sw,flight=open*(1-.84*C.dive);
 const fold=flight*THREE.MathUtils.smoothstep(Math.cos(stroke),-.37,.92);
 // Momentum from how the body actually travelled this frame (see creatureMotion).
 const M=C.motion.update(dt,motionAt.set(C.pos.x,C.y,C.pos.z),C.yaw,1-C.lift);

 const {lift,alert,stride}=C,step=Math.cos(C.phase-.42)*stride;
 const breach=!!C.raid||C.state==='siege'&&C.mode==='climb'&&C.attack!=='puerta';
 const climb=C.raid?C.raid.t:SIEGE.climb-C.st;
 const lean=breach?THREE.MathUtils.smoothstep(climb,.32,2.48):0;
 const breath=Math.sin(S.t*3.4);
 const stance=gait('duty');
 const hip=1.134-stride*(.081+.018*alert-gait('bob')*GAIT.leg/creatureScale*Math.cos(2*C.phase-stance*cycle))-.075*C.stalk*(1-lift);
 C.coat.rotation.set(-.035+.048*step-.42*lift-.11*alert+M.coatX-.6*M.pitch,.108*step+M.coatY,.028*stride*sw+M.coatZ-.5*M.roll);
 C.hat.rotation.x=-.028+.024*stride*Math.sin(2*C.phase-.44)-.023*lift+M.hat;
 C.jaw.rotation.x=.008+.022*alert+.007*breath;
 C.tor.rotation.set(.062+.91*lift+(.204+.039*Math.sin(2*C.phase))*alert*(1-lift)+.018*breath,-.158*step+.036*breath,.047*step+.029*lift*sw);
 C.tor.rotation.z+=C.bank+.065*stride*Math.sin(C.phase)*(1-lift);C.tor.rotation.x+=.29*C.dive+.24*C.stalk*(1-lift);
 C.tor.rotation.x+=M.pitch-.45*launch-.5*flare+.06*flight*Math.cos(stroke);C.tor.rotation.z+=M.roll;C.tor.rotation.y+=M.twist;
 C.tor.position.set(-.046*step,hip+.008*breath-.062*flight*Math.sin(stroke-.48)+M.sink,.017*stride*Math.sin(C.phase*2)+.25*M.pitch);
 const turn=see?lerpA(C.yaw,Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z),1)-C.yaw:C.state==='search'?.72*Math.sin(S.t*2.5):0;
 C.head.rotation.y+=(clamp(turn+(see?0:M.look),-.8,.8)-C.tor.rotation.y-C.head.rotation.y)*blend;
 C.twitch-=dt;
 if(C.twitch<0){C.twitch=rnd(.65,2.7);C.tilt=rnd(-.24,.21)}
 C.head.rotation.z+=((1-alert)*C.tilt+.42*lean-C.head.rotation.z)*blend;
 C.head.rotation.x+=(-C.tor.rotation.x-.47*lean+Math.atan2(.37,see?Math.max(pd,1):14)+.038*breath+.25*lift-C.head.rotation.x)*blend;
 // No half-spread display on the ground any more: folded wings stay folded until it means to fly.
 const spread=open;
 // The shoulders hunch forward while the wings work their way out of the back.
 C.tor.rotation.x+=.16*Math.sin(Math.PI*emerge)*(1-C.lift);C.head.rotation.x-=.08*Math.sin(Math.PI*emerge)*(1-C.lift);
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
  leg.position.set(sign*.12844,hip,0);
  knee.rotation.set((flex-.095)*(1-lift)+.51*lift,0,0);
  leg.rotation.set(thigh*(1-lift)+lift*(.55+.13*sign),0,-sign*.078);
  C['boot'+side].rotation.set((toe-thigh-flex+.095)*(1-lift),0,0);
  // The push leaves the legs straight with the toes pointed; a landing
  // reaches forward with soft knees.
  if(launch>0){knee.rotation.x*=1-.85*launch;leg.rotation.x+=(-.2-leg.rotation.x)*launch;C['boot'+side].rotation.x+=(.7-C['boot'+side].rotation.x)*launch}
  if(flare>0&&!C.roost){const reach=flare*(1-.6*(1-lift)*!C.drop);knee.rotation.x+=(.35-knee.rotation.x)*reach;leg.rotation.x+=(-.4+.06*sign-leg.rotation.x)*reach;C['boot'+side].rotation.x+=(.05-C['boot'+side].rotation.x)*reach}
  C['swing'+side]=swing;
  const armSwing=-sign*Math.cos(C.phase-.79)*stride;
  C['claw'+side].rotation.z=-sign*(.06+.12*alert+.13*armSwing+.07*breath);
  C['a'+side].rotation.set(-.28*lift+(1-lift)*(-.16*alert+armSwing*(.41+.26*alert)),.08*sign*alert,sign*(-.291+.16*alert+.09*lift+.05*sw*stride));
  C['e'+side].rotation.x=-.091-.42*alert-.14*stride*(1-armSwing)-.074*stride*sign*Math.sin(C.phase-.89)-.032*breath;
  // Fold the wrists behind the shoulder blades. The outer membranes
  // follow the downstroke with a delay, then fan out in flight.
  const stow=.14+.86*emerge;
  wing.scale.set((.74+.88*spread-.56*C.dive-.24*fold)*stow,(.78+.46*spread-.17*C.dive-.09*fold)*stow,1);
  const assist=.42*alert*stride*(1-lift)*Math.sin(2*C.phase);
  // Fast power stroke, slower recovery. Fold the wrist into the airflow
  // on the return and let the tip trail the shoulder through the reversal.
  const drive=open*(1-C.dive)*effort,wingPhase=C.phase+(C.wingAdd||0)-.21*sw;
  const recovery=.5+.5*Math.cos(wingPhase),tip=wingPhase-.94;
  const stroke=Math.sin(wingPhase)*drive*(.57+sign*.18*C.bank);
  wing.rotation.set(-.16*open+.09*drive*Math.cos(wingPhase)+FLARE_SWEEP*flare,
   sign*(1.28*(1-spread)+.68*C.dive+.19*drive*recovery),
   sign*(-.98*(1-spread)+stroke+.032*breath+assist),'YXZ');
  C['fan'+side].rotation.set(.13*lift+.19*drive*Math.cos(tip)+M.tipX,
   sign*(.085*lift+.33*drive*recovery),
   sign*(drive*(.34*Math.sin(tip)-.18*recovery)-.19*C.dive)+M.tipZ);
  C['cheek'+side].rotation.y=-sign*.038*alert;
 }
 C.g.position.set(C.pos.x,C.y+(Z.farm&&!C.fly?Hollow.height(C.pos.x,C.pos.z):0),C.pos.z);C.g.rotation.y=C.yaw;
 if(C.roost?.phase==='watch'){
  const bend=(1-C.lift)*(.59+.19*C.aware);
  crouch(bend);C.g.position.y-=.91*(1-Math.cos(bend));
  C.tor.rotation.x+=bend*.65;C.head.rotation.x+=see?Math.atan2(C.y,pd)-bend*.65:.18
 }
 // Hold each boot where it landed while it carries the weight. A rooftop
 // crouch keeps its authored legs.
 else if(!breach&&C.g.visible&&dt>0&&!C.drop&&!(C.launch>0)){
  C.g.updateMatrixWorld(true);
  const moving=stride>.06,ground=1-lift;
  C.motion.plant('L',C.swingL,moving,ground,dt,C.motion.feet.R);
  C.motion.plant('R',C.swingR,moving,ground,dt,C.motion.feet.L);
 }
 // Only the rendered pose reaches through the sill. The AI stays outside until landing.
 if(breach){
  const sill=(C.raid?.b||boards[C.attack]).position;
  const reach=THREE.MathUtils.smoothstep(climb,2.65,3.96);
  C.g.position.lerp(sill,.55*lean+.41*reach);
  const land=C.raid?THREE.MathUtils.smoothstep(climb,3.78,4.4):0;
  const tuck=C.raid?reach*(1-land):0;
  C.g.position.y+=.47*reach+.18*tuck;
  if(C.raid){
   C.g.position.lerp(C.raid.b.in,land);
   C.tor.rotation.x+=.45*tuck;
   C.lL.rotation.x-=1.29*tuck;C.kL.rotation.x+=2.18*tuck;
   C.lR.rotation.x-=.58*tuck;C.kR.rotation.x+=1.1*tuck
  }
  C.tor.rotation.x+=.55*lean*(1-land);
  C.aL.rotation.x-=1.52*lean*(1-land);C.aR.rotation.x-=1.37*reach*(1-land);
  C.lR.rotation.x-=.96*reach*(1-land);C.kR.rotation.x+=1.19*reach*(1-land)
 }
}
function lerpA(a,b,t){let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*Math.min(1,t)}
// ---------- player ----------
// Surface -> [sample family, level, rate]. Zones name their own surfaces; the farm's are worked out here.
let lastStep=-1,stepPan=.11,nextBreath=0;
const STEPS={gravel:['gravel',1,1],grass:['grass',1,1],wood:['wood',1,1],water:['water',1,1],
 stone:['gravel',.8,.8],straw:['grass',.85,.9],asphalt:['water',.45,1.15]};
const footsteps=createFootsteps(fx);
// Remember two actual prints. When the player turns, the figure freezes on
// the older one. Borrow the dormant rig only for the draw, never the AI position.
let lastPrint=null,pursuer=null;
function silence(){footsteps.reset();lastPrint=pursuer=null;put($('footsteps'),'hidden',true)}
function glimpse(){
 if(!pursuer||P.dead||cut||C.g.visible||!canEcho()||!inView(pursuer))return false;
 const dx=P.pos.x-pursuer.x,dz=P.pos.z-pursuer.z;
 if(dx*dx+dz*dz<1)return false;
 $('chapter').classList.remove('on');
 standingPose(pursuer.x,pursuer.z,Math.atan2(dx,dz));
 C.tor.rotation.x=.19;C.head.rotation.set(-.17,0,.31+.018*Math.sin(S.t*4));
 C.jaw.rotation.x=.18;C.g.visible=true;
 return true
}
// A live hunter already investigates the sampled footfall. The tape answers
// only during long quiet stretches, never on a forced run or a safe exit.
function canEcho(){
 const g=current();
 return !proto&&C.state==='wait'&&C.timer>20&&!chap().harvest&&Z.id!=='diner'&&g&&!g.chase&&g.kind!=='survive'&&g.kind!=='exit'
}
// Shuffle only the entries that fit this stretch of the route. A rewind
// clears the danger but keeps the draw history, so it can't replay the trap.
const encounters=(()=>{
 const warning=$('omen'),hint=$('omenHint'),bar=$('omenBar');
 const used=new Set();
 let event=null,last='',next=0,walk=0,seed,goal;
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function clear(){
  if(!event)return;
  if(event.kind==='crawl'||event.kind==='whisper')story.double.visible=false;
  else silence();  // Don't immediately answer an escape with a second lethal warning.
  if(event.kind==='swoop')wingShadow.hide();
  warning.hidden=true;$('hud').classList.remove('interference');
  event=null;walk=0;next=S.t+12+roll()*16
 }
 function reset(){
  clear();seed=crypto.getRandomValues(new Uint32Array(1))[0];
  // Give the truck, its dialogue and the first wing shadow their own space.
  next=(chap().id==='chapel'?16:12)+roll()*6;walk=0
 }
 function choose(kinds){
  let pool=kinds.filter(k=>k!==last&&!used.has(k));
  if(!pool.length){used.clear();pool=kinds.filter(k=>k!==last)}
  if(!pool.length)return;
  last=pool[Math.floor(roll()*pool.length)];used.add(last);
  return last
 }
 // A clear line in the player's forward cone, never on the far side of a door.
 function ahead(yaw,d){
  const p=new THREE.Vector3(P.pos.x-d*Math.sin(yaw),0,P.pos.z-d*Math.cos(yaw));
  return Math.abs(p.x)<116&&Math.abs(p.z)<116&&!blocked(P.pos.x,P.pos.z,p.x,p.z,true)&&!walls[cellIndex(p.x,p.z)]?p:null
 }
 function begin(){
  const side=roll()<.5?-1:1,yaw=P.yaw+side*(.06+roll()*.13);
  const far=ahead(yaw,12+roll()*3),near=ahead(yaw,5+roll()*2);
  const kinds=['whisper'];
  if(P.raised&&!P.broken)kinds.push('signal');
  if(near&&Math.abs(P.pitch)<.48){
   kinds.push('crawl');
   if(!P.crouch)kinds.push('gaze');
   if(far&&Z.farm&&!P.crouch&&!bAt(P.pos)&&!bAt(far)&&!bAt(near))kinds.push('swoop')
  }
  const kind=choose(kinds);
  if(!kind)return;
  const at=kind==='whisper'?ahead(P.yaw+Math.PI+side*.45,3.8):kind==='gaze'?far||near:near;
  const duration=kind==='whisper'?2.6:kind==='crawl'?2.7:3.7+roll()*.8;
  event={kind,side,at,yaw,t:0,duration,beat:0};
  if(kind==='whisper'){
   fx('callLu',.27,{pos:at?soundAt(at):[side*2,0,1.6],rate:.76});return
  }
  if(kind==='crawl'){
   fx('squelch',.3,{pos:soundAt(at),rate:.67});return
  }
  warning.hidden=false;
  if(kind==='signal'){
   $('hud').classList.add('interference');
   fx('static',.31,{length:.58,rate:.7});fx('servo',.28,{rate:.48})
  }else if(kind==='swoop')fx('flap',.44,{pos:soundAt(far,6),rate:.57});
  else fx('rattle',.36,{pos:soundAt(at),rate:.58})
 }
 function tick(dt){
  const g=current();
  // A new objective starts with a clear view of the route.
  if(g!==goal){clear();goal=g;walk=0}
  // The fuel run leads directly to a mandatory search. Patrol chapters
  // already have their own attacker, including during a wake delay.
  if(!S.running||cut||P.dead||P.won||P.hidden||P.busy||!canEcho()||C.g.visible||
     g.choices||P.broken||g.id==='lamp'||chap().creature==='stalk'||chap().creature==='hunt'){
   clear();return
  }
  if(!event){
   if(P.moving&&!P.airTime&&!P.sprint)walk+=dt;
   if(S.t<next||walk<3.5||!P.moving||P.airTime||P.sprint||P.zoom||focus||footsteps.level>0||echoes.busy)return;
   begin();if(!event){next=S.t+2;return}
  }
  const e=event,{kind,at,side,duration}=e,t=e.t+=dt,u=t/duration;
  if(kind==='whisper'){
   if(t>1&&!e.beat){e.beat=1;fx('secondBreath',.25,{pan:-side*.85,rate:.72})}
   // The voice has a body only if you look back in time.
   if(at&&inView(at)&&at.distanceTo(P.pos)>1.3){
    const seen=t-(e.seenAt??=t),figure=story.double;
    park(figure,at.x,at.z,Math.atan2(P.pos.x-at.x,P.pos.z-at.z)+Math.PI);
    poseDouble(figure,'stalk',0,true);
    figure.head.rotation.y=side*1.35*THREE.MathUtils.smoothstep(seen,0,.36);
    if(seen>.72)clear()
   }else story.double.visible=false;
   if(u>=1)clear();
   return
  }
  if(kind==='crawl'){
   const d=at.distanceTo(P.pos);
   if(u>=1||d<1.6||!inView(at)){clear();return}
   const figure=story.double;
   park(figure,at.x,at.z,Math.atan2(P.pos.x-at.x,P.pos.z-at.z));
   poseDouble(figure,t<.8?'contort':t<1.5?'drop':'crawl',t<.8?t:t<1.5?t-.8:t-1.5,$('steady').checked||reduced.matches);
   if(t>1.5){
    if(!e.beat){e.beat=1;fx('cutCry',.29,{pos:soundAt(at),rate:.81})}
    at.lerp(P.pos,Math.min(1,dt*4.6/d))
   }
   return
  }
  const turned=kind==='gaze'&&(!inView(at)||at.distanceTo(P.pos)<1.2||
    Math.abs(P.pitch-Math.atan2(1.78-P.eye,at.distanceTo(P.pos)))>camera.fov*Math.PI/360);
  if(kind==='signal'&&!P.raised||turned||kind==='swoop'&&bAt(P.pos)){
   fx('swish',.21,{pan:-side*.7,rate:.63});clear();return
  }
  const cue=kind==='signal'?tr('Baja la cámara'):kind==='swoop'?tr('Quédate agachada'):tr('Aparta la mirada');
  const key=TOUCH?'':kind==='signal'?'[Q] ':kind==='swoop'?'[C] ':'';
  put(hint,'textContent',key+cue+' · '+Math.max(1,Math.ceil(duration-t)));
  put(bar.style,'width',Math.max(0,Math.ceil(100*(1-u)))+'%');
  const beat=Math.min(3,Math.floor(u*4));
  if(beat>e.beat){
   e.beat=beat;
   if(kind==='signal')fx('secondBreath',.14+.21*u,{rate:.87-u*.3,pan:side*.52});
   if(kind==='gaze')fx('boots1',.19+.22*u,{pos:soundAt(at),rate:.64});
   if(kind==='swoop')fx('flap',.18+.27*u,{pos:[side*(1-u)*5,4-3*u,-9+9*u],rate:.61+.35*u})
  }
  if(u<1)return;
  if(kind==='swoop'&&!e.passed&&P.crouch&&!P.airTime){
   e.passed=true;warning.hidden=true;fx('swish',.44,{pos:[0,1.2,-.2],rate:.8})
  }
  if(e.passed){if(t>duration+.48)clear();return}
  const yaw=kind==='gaze'?Math.atan2(P.pos.x-at.x,P.pos.z-at.z):kind==='signal'?P.yaw:e.yaw;
  clear();captureFrom(yaw,kind)
 }
 // Use the dormant creature rig only during the draw. No new meshes or
 // changes to the real patrol's position, hearing or pathfinding.
 function draw(){
  if(!event||C.g.visible||cut||P.dead)return false;
  const {kind,t,duration,at,side,yaw}=event,u=t/duration;
  if(kind==='crawl'||kind==='whisper')return false;
  const still=$('steady').checked||reduced.matches;
  if(kind==='gaze'){
   standingPose(at.x,at.z,Math.atan2(P.pos.x-at.x,P.pos.z-at.z));
   C.tor.rotation.x=.08+.24*u;C.head.rotation.set(-.19*u,0,side*(.08+.49*u));
   C.jaw.rotation.x=.08+.38*u
  }else if(kind==='signal'){
   // A face trapped in the viewfinder stays pinned to the lens as it pans.
   standingPose(0,0,0);
   C.g.scale.setScalar(creatureScale*.12);
   C.g.position.set(.032*side*(1-u),-.222,-.41+.32*u).applyQuaternion(camera.quaternion).add(camera.position);
   C.g.quaternion.copy(camera.quaternion);
   C.head.rotation.set(.1,0,side*.26);C.jaw.rotation.x=.09+.4*u
  }else{
   const d=(duration-t)*5.4,x=P.pos.x-d*Math.sin(yaw),z=P.pos.z-d*Math.cos(yaw);
   standingPose(x,z,yaw);
   C.g.position.y=.65+.017*d*d;C.tor.rotation.x=1.19;C.head.rotation.x=-.94;
   C.g.rotation.z=side*.14;
   const stroke=still?0:Math.sin(t*6-.22*Math.sin(t*6)),reach=Math.min(1,u*u);
   for(const s of ['L','R']){
    const sign=s==='L'?-1:1,wing=C['w'+s];
    wing.scale.set(1.52,1.14,1);
    wing.rotation.set(-.13,sign*(.13+.24*reach),sign*stroke*.48,'YXZ');
    C['l'+s].rotation.x=.88+.09*sign;C['k'+s].rotation.x=.56;
    C['a'+s].rotation.set(-.45-.97*reach,0,-sign*.26);
    C['e'+s].rotation.x=-.28
   }
   wingShadow.show(x,z,yaw,t*6,.77,.18)
  }
  C.g.visible=true;return true
 }
 return {reset,clear,tick,draw,get active(){return event?.kind}}
})();

function captureFrom(yaw,cause){
 for(const offset of [0,Math.PI/2,-Math.PI/2,Math.PI]){
  const x=P.pos.x-1.17*Math.sin(yaw+offset),z=P.pos.z-1.17*Math.cos(yaw+offset);
  C.pos.set(x,0,z);
  if(!blocked(P.pos.x,P.pos.z,x,z))break
 }
 die();deathAt=cause;
 if(cause==='signal')fx('static',.32,{rate:.59,length:.72});
 if(cause==='swoop')fx('swish',.42,{pos:[0,1,-.3],rate:.69})
}
function followSteps(dt){
 if(P.hidden){silence();return}
 const echo=canEcho()&&!encounters.active;
 if(footsteps.tick(dt,!P.airTime&&(!P.moving||P.crouch),P.sprint,echo)){
  captureFrom(P.yaw+Math.PI,'steps');return
 }
 const meter=$('footsteps'),n=footsteps.remaining,l=footsteps.level;
 if(n!==null)$('chapter').classList.remove('on');
 if(!echo||l<.32)lastPrint=pursuer=null;
 put(meter,'hidden',l<=0||!!encounters.active);
 if(l<=0)return;
 put(meter,'className',n!==null?'close':l>=.32?'answer':'');
 put($('stepLabel'),'textContent',n!==null?tr('¡Detente o agáchate!')+' '+Math.ceil(n):l<.32?tr('Ruido'):echo?tr('Otros pasos · camina'):tr('Ruido alto'));
 put($('stepFill').style,'width',Math.ceil(l*12)*100/12+'%')
}
function footfall(room,corn){

 const x=P.pos.x,z=P.pos.z,road=Math.abs(x-roadX(z))<2.4,
  name=!Z.farm?Z.surfaceAt?.(x,z)||(room?'stone':'gravel')
   :Hollow.surface(x,z)??(room?(room.name==='capilla'?'straw':'wood'):corn?'grass':road&&Math.abs(Math.abs(x-roadX(z))-1.15)<.47?'water'
   :road||paths.some(p=>dSeg(x,z,...p)<.9)?'gravel':'grass');
 const loud=Z.farm&&Hollow.surface(x,z),answer=canEcho()&&!encounters.active;
 predator.noise(P.pos,footsteps.step(name,P.sprint,P.crouch,P.land>.95,loud,corn,answer));
 if(footsteps.level>=.32&&answer&&!P.crouch){
  if(lastPrint&&lastPrint.distanceToSquared(P.pos)>2&&!inView(lastPrint)&&(!pursuer||!inView(pursuer)))pursuer=lastPrint;
  lastPrint=P.pos.clone()
 }
 const [sample,level,rate]=STEPS[name]||STEPS.gravel,strength=P.crouch?.052:P.sprint?.21:.13;
 // Rotate variants without adding random draws to the hunter simulation.
 lastStep=(lastStep+1+Math.floor(Math.random()*2))%3;
 stepPan=-stepPan;
 const landing=P.land>.95,pan=landing?0:stepPan,pitch=rnd(.91,1.07);
 fx(sample+lastStep,strength*2*level,{rate:rate*pitch,pan,detail:true});
 const hard=name==='stone'||name==='asphalt'||name==='wood';
 fx('sole',landing?.38:strength*(hard?1.33:.58),{rate:(landing?.76:hard?1.12:.96)*pitch,pan,detail:true});
 if(landing||P.sprint||corn&&!P.crouch)fx('cloth',landing?.2:corn?.14:.076,{rate:pitch*(corn?.77:1.16),pan:-pan,delay:.048,detail:true});
}
// The campaign's hiding view for a spot without doors: the camera steps back from it into the dark.
function hideView(w){P.sway=0;
 const d=.51+.61*THREE.MathUtils.smoothstep(w.anim,.28,.74);
 $('slit').style.display=w.anim<.25?'block':'none';
 camera.position.set(w.pos.x-Math.sin(w.camYaw)*d,1.6,w.pos.z-Math.cos(w.camYaw)*d);P.yaw=clamp(P.yaw,w.camYaw-.5,w.camYaw+.5);P.pitch=clamp(P.pitch,-.3,.3);P.pos.set(camera.position.x,0,camera.position.z);P.sprint=P.moving=false}
// The body under the camera: speed builds and bleeds off instead of switching,
// each heel strike drops the eye a little and recovers, the head rolls into turns
// and strafes, pitches back when she sets off and forward when she stops, and a
// landing compresses by how far she fell. Springs at fixed substeps, so the feel
// does not change with frame rate. Aim (yaw, pitch) is never delayed.
function headSprings(dt,fw,rt){
 const fwd=P.vel.dot(fw),side=P.vel.dot(rt);
 let turn=P.yaw-neck.yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));neck.yaw=P.yaw;
 const rate=dt>0?turn/dt:0,acc=dt>0?(fwd-neck.fwd)/dt:0;neck.fwd=fwd;
 const scare=1+.6*Math.min(1,P.fear||0);
 // A sprint drops the head into the run; a spent runner's head lolls with each stride.
 const spent=P.sprint?Math.max(0,.5-P.stam)*2:0;
 const rollTo=clamp(rate*.0065,-.035,.035)-side*.006*scare+(P.sprint?Math.sin(P.bob)*(.008+.016*spent):0),
  pitchTo=clamp(acc*.0045,-.03,.03)-(P.sprint?.03+.02*Math.min(1,P.fear||0)+.025*spent:0);
 for(let n=Math.max(1,Math.ceil(dt/(1/120))),h=dt/n,i=0;i<n;i++){
  neck.rv+=(-70*(neck.roll-rollTo)-11*neck.rv)*h;neck.roll+=neck.rv*h;
  neck.pv+=(-55*(neck.pitch-pitchTo)-8.5*neck.pv)*h;neck.pitch+=neck.pv*h;
  neck.dv+=(-140*neck.dip-15*neck.dv)*h;neck.dip+=neck.dv*h;
 }
}
function pUpdate(dt){
 const room=Z.farm?bAt(P.pos):Z.interior||Z.roofs?.some(r=>P.pos.x>r.x0&&P.pos.x<r.x1&&P.pos.z>r.z0&&P.pos.z<r.z1)?{name:'capilla'}:null;weatherAudio(room);
 for(const w of wards)if(w.anim>0){
  w.anim=Math.max(0,w.anim-dt);
  const t=1-w.anim/.92;
  const angle=1.35*THREE.MathUtils.smoothstep(t,0,.36)*(1-THREE.MathUtils.smoothstep(t,.61,1));
  for(const l of w.leaves)l.hinge.rotation.y=l.side*angle;
 }
 P.land*=Math.exp(-dt*11);
 if(P.airTime){
  P.airTime+=dt;P.altitude+=P.vertical*dt-10*dt*dt;P.vertical-=20*dt;
  const head=ceiling(P.pos.x,P.pos.z)-P.eye-.15;if(P.altitude>head){P.altitude=Math.max(0,head);P.vertical=Math.min(P.vertical,0)}   // heads stop short of lintels and ceilings
  if(P.altitude<=0){
   neck.dv-=clamp(-P.vertical*.045,.18,.6);
   P.altitude=P.vertical=P.airTime=0;P.land=1;P.step=0;
   collide(P.pos,.35);footfall(room,inCorn(P.pos));
  }
 }
 if(P.hidden&&!P.hidden.leaves.length)return hideView(P.hidden);   // a zone's own spot (desk, dumpster, locker): the campaign's step-back view
 if(P.hidden){
  P.sway=0;P.sprint=P.moving=false;P.vel.set(0,0,0);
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
  P.pos.set(camera.position.x,0,camera.position.z);
  return;
 }
 if(chase.stepVault(dt)){P.walk=true;P.eye+=((1.62)-P.eye)*Math.min(1,dt*8);neck.dip+=neck.dv*dt;neck.dv+=(-140*neck.dip-15*neck.dv)*dt;
  camera.position.set(P.pos.x,P.eye+P.altitude+(Z.farm?Hollow.height(P.pos.x,P.pos.z):0)+neck.dip,P.pos.z);return}
 const fw=new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),rt=new THREE.Vector3(Math.cos(P.yaw),0,-Math.sin(P.yaw)),dir=new THREE.Vector3();
 if(keys.KeyW||keys.ArrowUp)dir.add(fw);if(keys.KeyS||keys.ArrowDown)dir.sub(fw);if(keys.KeyD||keys.ArrowRight)dir.add(rt);if(keys.KeyA||keys.ArrowLeft)dir.sub(rt);
 if(joy.id!==null&&Math.hypot(joy.x,joy.y)>.15){dir.addScaledVector(fw,-joy.y).addScaledVector(rt,joy.x)}
 const go=dir.lengthSq()>0,corn=inCorn(P.pos);if(go)dir.normalize();
 // The road gateways out of the farm: she slows to a stop over the last GATE_EASE m before the fence line and says why.
 if(Z.farm&&Math.abs(P.pos.x-roadX(P.pos.z))<6){const out=Math.abs(P.pos.z)-(EDGE-GATE_EASE);if(out>0&&dir.z*Math.sign(P.pos.z)>0){dir.z*=Math.max(0,1-out/GATE_EASE);if(out>GATE_EASE/2&&S.t>gateMsgT){msg('No me voy sin Nico.',2.5);gateMsgT=S.t+8}}}
 const ahead=go?dir.dot(fw):0;                         // 1 straight ahead, 0 sideways, -1 straight back
 const run=go&&ahead>.5&&(keys.ShiftLeft||keys.ShiftRight||tRun)&&!P.tired&&!P.crouch;
 const sp=(P.crouch?1.6:run?6.4:3.2)*(corn?.85:1)*(1-.2*Math.max(0,-ahead));
 let travel=0;
 // Setting off takes about a third of a second (more into a sprint or through corn); stopping, about a fifth.
 const grip=(go?(run?3.6:6):11)*(corn?.75:1)*(P.airTime?.15:1);
 P.vel.lerp(go?dir.clone().multiplyScalar(sp):new THREE.Vector3(),1-Math.exp(-dt*grip));
 if(!go&&P.vel.lengthSq()<1e-4)P.vel.set(0,0,0);
 if(P.vel.lengthSq()>0){const x=P.pos.x,z=P.pos.z;P.pos.addScaledVector(P.vel,dt);collide(P.pos,.35);const moved=Math.hypot(P.pos.x-x,P.pos.z-z);travel=moved;
  // a wall takes the speed out of the push
  if(moved<P.vel.length()*dt*.5)P.vel.multiplyScalar(.5)}
 // walk = move input (a hold cancels on it); moving and sprint = ground really covered, so pushing a wall is neither
 P.walk=go;P.moving=go&&travel>sp*dt*.3;P.sprint=run&&P.moving;
 if(P.sprint){P.stam-=dt/6;if(P.stam<=0){P.stam=0;P.tired=true}}else{P.stam=Math.min(1,P.stam+dt/9);if(P.stam>.3)P.tired=false}
 if(P.stam<.46&&S.t>=nextBreath){
  nextBreath=S.t+1.05+P.stam*1.85;
  fx('pant',(.46-P.stam)*.37,{rate:.93+(1-P.stam)*.17,detail:true})
 }
 if(travel>0){
  const stride=P.sprint?1.9:P.crouch?1.05:1.5;
  if(!P.airTime){P.bob+=travel*Math.PI/stride;P.step+=travel/stride}
  if(P.step>=1){P.step-=1;footfall(room,corn);neck.dv-=P.sprint?.26:P.crouch?.05:.12*Math.min(1,travel/dt/3.2)}
 }
 P.eye+=((P.crouch?1.0:1.62)-P.eye)*Math.min(1,dt*8);
 // The camera settles after each stride without changing the player's aim or collision radius.
 const amplitude=travel>0?(P.sprint?.057:P.crouch?.013:.03)*(P.zoom?.4:1):0;
 P.sway+=(amplitude-P.sway)*(1-Math.exp(-dt*10));
 const steady=$('steady').checked||reduced.matches;
 const lateral=steady?0:Math.sin(P.bob)*P.sway*.63;
 const rise=steady?0:-Math.cos(2*P.bob)*P.sway+.004*Math.sin(S.t*2.1);
 headSprings(dt,fw,rt);
 camera.position.set(P.pos.x+rt.x*lateral,P.eye+rise+P.altitude+(Z.farm?Hollow.height(P.pos.x,P.pos.z):0)-(steady?0:P.land*.095-neck.dip),P.pos.z+rt.z*lateral);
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
const clock=new THREE.Clock();let hb=0,vigA=0,crick=0,phantom=30,lastStamp="",grainTime=-1,hideTag='',hideLow=0,hideT=0;
// Grain at half the screen's resolution: three prebuilt noise tiles, one laid at a random offset each tape frame.
const ncv=$('noise'),nctx=ncv.getContext('2d'),grains=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d'),im=g.createImageData(256,256),d=im.data;for(let i=0;i<d.length;i+=4){d[i]=d[i+1]=d[i+2]=Math.random()*255;d[i+3]=255}g.putImageData(im,0,0);return nctx.createPattern(c,'repeat')});
const sizeGrain=()=>{ncv.width=Math.ceil(innerWidth/2);ncv.height=Math.ceil(innerHeight/2)};sizeGrain();addEventListener('resize',sizeGrain);
function dateStamp(){
 const now=new Date();
 const months=language.current==='en'?'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC':'ENE FEB MAR ABR MAY JUN JUL AGO SEP OCT NOV DIC';
 return months.split(' ')[now.getMonth()]+' '+String(now.getDate()).padStart(2,'0')+' '+now.getFullYear();
}
let dstr=dateStamp();
document.addEventListener('localechange',()=>{
 dialogue?.stop();
 dstr=dateStamp();updObj();showContinue();
 if(msgT>0)$('msg').textContent=currentMessage();
 if(subT>0)$('sub').textContent=currentSub();
 showLog();
 $('prompt').textContent=finder.textContent='';
 syncCameraLabels();
});
// ---------- zones ----------
// Everything built so far is the farm. Other zones get their own group; only one is shown.
const farmRoot=new THREE.Group(),farmSky=scene.background;
// Nico and Reyes stay out of the farm's group: cutscenes stage them in the station too.
for(const o of [...scene.children])if(![camera,C.g,amb,cineLamp,capture.glow,story.nico,story.reyes].includes(o))farmRoot.add(o);
scene.add(farmRoot);
const CAMPAIGN=STORY.journey,chapterIndex=id=>CAMPAIGN.findIndex(c=>c.id===id);
const goalsFor=zone=>CAMPAIGN.filter(c=>c.zone===zone).flatMap(c=>c.goals);
const zones={farm:{id:'farm',farm:true,group:farmRoot,cols:[...cols],wards:[...wards],marks:[...marks],ceilingAt:farmCeiling}};
// A board shows one plank per third of its hits left; barring the door locks it, breaking that board bursts it open.
function planks(b){const k=Math.ceil(b.hp*3/b.max);b.children.forEach((m,i)=>m.visible=i<k);b.visible=k>0;return k}
function boardUp(id){const b=boards[id];if(!b)return;b.hp=b.max;planks(b);
 if(id==='puerta'){if(casaDoor.open)doors.toggle(casaDoor,C,true);casaDoor.locked=true}}
function breakBoard(id){const b=boards[id];b.hp=0;planks(b);const pos=soundAt(b.position);
 if(id==='puerta'){casaDoor.locked=false;if(!casaDoor.open)doors.toggle(casaDoor,C,true);fx('clatter',.6,{pos})}else shatterWindow(b)}
Object.assign(zones.farm,{use:boardUp,reset(){for(const b of Object.values(boards)){b.hp=0;planks(b);b.rotation.set(0,0,0);b.shattered=false;if(b.hole)b.hole.visible=false}casaDoor.locked=false}});
const zoneCtx={camcorder:hands.camcorder,scene,markMap,touch:LOWGFX,canvasTex,surface:farm.surface,sky:farm.sky,model:props.model,cube:farm.cube,rod:farm.rod,halo:farm.halo,M};
// A hiding place the zone built itself keeps its mesh; otherwise it gets a wardrobe.
function hideSpot(h,z){
 if(!h.mesh)return wardrobe(h.x,h.z,h.yaw,z);
 const w=Math.abs(Math.sin(h.yaw))>.5,f=new THREE.Vector3(Math.sin(h.yaw),0,Math.cos(h.yaw));
 z.cols.push({x0:h.x-(w?.4:.65),x1:h.x+(w?.4:.65),z0:h.z-(w?.65:.4),z1:h.z+(w?.65:.4),low:1,top:2});
 const o=item('ward','w','Esconderse',h.mesh,h.x,0,h.z,{zone:z.id,parent:z.group});
 o.pos.y=1.2;o.camYaw=h.yaw+Math.PI;o.front=new THREE.Vector3(h.x+f.x*1.1,0,h.z+f.z*1.1);o.leaves=[];return o
}
function addZone(z,id){
 Object.assign(z,{id,farm:false});
 if(!z.group.parent)scene.add(z.group);
 z.group.visible=false;
 z.wards=z.hides.map(h=>hideSpot(h,z));
 z.marks=(z.marks||[]).map(m=>makeMark(m.x,m.y,m.z,m.yaw,m.clue,z.group));
 for(const i of z.items)pickupHalo(item(i.kind,i.id,i.label,i.mesh,i.x,i.y,i.z,{zone:id,parent:z.group}));
 // A use goal aimed at a named point (a prisoner, a door) gets an invisible item there.
 for(const g of goalsFor(id))if(g.kind==='use'&&(g.point||g.choices)){
  for(const [key,label] of Object.entries(g.choices||{[g.id]:g.label||'Hablar'})){
   const p=z.points[g.point||key];
   if(p)item('use',key,label,new THREE.Object3D(),p.x,p.y??1.2,p.z,{zone:id,parent:z.group})
  }
 }
 zones[id]=z;
}
for(const [id,build] of [['crypt',typeof buildCrypt==='function'&&buildCrypt],['station',typeof buildStation==='function'&&buildStation]]){
 let z=null;
 if(build)try{z=build(zoneCtx)}catch(e){console.warn('zone '+id+' failed to build; using the placeholder room',e)}
 addZone(z||buildPlaceholder(zoneCtx,id,goalsFor(id)),id);
}
zones.crypt.group.add(story.tomas);
if(journey){
 addZone(buildDiner(zoneCtx),'diner');
 const patrol=zones.station.cruiser.clone();
 patrol.position.set(5.25,-.09,8.42);patrol.rotation.y=1.4;zones.diner.group.add(patrol);
 addZone(buildMill(zoneCtx),'mill');
}
// The sewn pocket uses the same exposure, charge reward and save path as other evidence.
const pocket=cinematic&&zones.crypt.stitch&&{clue:STORY.finds.busTape[1],mesh:new THREE.Object3D()};
if(pocket){
 pocket.mesh.position.copy(zones.crypt.stitch);pocket.mesh.rotation.y=-Math.PI/2;
 zones.crypt.marks.push(pocket)
}
// Share the county wreck mesh for the exterior. Its single baked shell
// has no working glass or doors, so boarding cuts to the playable cabin.
const parked12=new THREE.Group();
parked12.visible=false;parked12.position.set(0,-.06,8.35);parked12.rotation.y=Math.PI/2;
zones.diner.group.add(parked12);
props.model('schoolbus',m=>parked12.add(m));
const amber12=new THREE.PointLight(0xff9b42,1.4,8);
amber12.position.set(-1.8,2,-2);parked12.add(amber12);
for(const [id,x,z,label] of [['dispatch',.2,-4.15,'Llamar a la central'],['board12',0,4.86,'Subir al doce']])
 item('use',id,label,new THREE.Object3D(),x,1.35,z,{zone:'diner',parent:zones.diner.group,only:['bus']});
const MARK_TOTAL=night?zones.farm.marks.length:Object.values(zones).reduce((n,z)=>n+z.marks.length,0);
function syncMarks(){marks.forEach((m,i)=>{
 m.time=0;m.done=filmed.has(Z.id+':'+i);
 if(night)m.mesh.visible=false;
})}
const reached=new Uint8Array(navCount),spawnD=new Uint16Array(navCount);   // spawnD: BFS distance in half-metre steps, scratch for walkDist and hiddenSpot
// Cells the creature can walk to from its spawn (the farm from the road start).
function floodReach(){const sp=Z.creature?.spawn||{x:.4,z:70};reached.fill(0);const s=cellIndex(sp.x,sp.z);if(walls[s])return;let head=0,tail=1;queue[0]=s;reached[s]=1;
 while(head<tail){const n=queue[head++];for(const d of steps){const m=n+d;if(!walls[m]&&!reached[m]){reached[m]=1;queue[tail++]=m}}}}
function enterZone(id){
 if(cinematic)farm.sunset(0,amb,moon);
 const z=zones[id];Z=z;
 for(const k in zones)zones[k].group.visible=k===id;
 cols.length=0;cols.push(...z.cols);
 wards.length=0;wards.push(...z.wards);
 marks.length=0;marks.push(...z.marks);syncMarks();
 rebuildNav(z.farm?null:z.bounds);floodReach();
 if(z.farm)scene.background=farmSky;
 else{
  scene.fog.color.setHex(z.fog.color);scene.background=new THREE.Color(z.fog.color);
  // The creature roams between the zone's named places it can actually walk to.
  z.roam=[...Object.values(z.points),...Object.values(z.spawns)].filter(p=>reached[walkableCell(V3([p.x,0,p.z]))]).map(p=>V3([p.x,0,p.z]));
 }
 setNV(P.nv);
 // Play pressed before the title's warm-up finished: pay each pass once, here. Not at boot: assets are still loading.
 if(!LOWGFX&&warmQ.length<5){warm(id);if(id==='farm')warm('truck');warm('rest')}
}
const canFly=()=>Z.farm;
function rebuildZoneNav(){cols.length=0;cols.push(...Z.cols);rebuildNav(Z.farm?null:Z.bounds);floodReach()}
// The pause sketch of a zone fills in the floor and walls she has passed within SKETCH_R, never through a wall.
const SKETCH_R=5;
function reveal(){
 const seen=Z.seen||(Z.seen=new Uint8Array(navCount)),c=cellIndex(P.pos.x,P.pos.z),r=SKETCH_R*2;
 if(Z.seenFrom===c)return;Z.seenFrom=c;   // the walled cells in reach were tested from this cell already: test again only after a step
 for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
  const n=c+j*navSize+k;if(seen[n]||j*j+k*k>r*r)continue;
  const x=(n%navSize-navMid)*.5,z=(Math.floor(n/navSize)-navMid)*.5;
  const wall=cols.some(o=>!o.low&&x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1);
  if(!wall&&blocked(P.pos.x,P.pos.z,x,z))continue;
  seen[n]=wall?2:1;   // a wall cell counts though the ray to its centre ends inside it
 }
}
// Build every shader while the title is up: one hidden draw per zone and light set, forced visible and unculled.
const WARM_FALLBACK_MS=8000;// starts the warm-up if onLoad never fires (nothing to load in an offline build)
// Mobile GPUs upload only what the camera sees. Never force hidden zones
// or the capture stage into memory, even on a chapter change.
let warmQ=LOWGFX?[]:['farm','truck','rest','crypt','station'];const warmed={};
const warmRT=new THREE.WebGLRenderTarget(32,32,{encoding:renderer.outputEncoding});
const under=(o,a)=>{for(let p=o.parent;p;p=p.parent)if(p===a)return true;return false};
function predraw(stage,cam,roots,except){
 const shown=[],culled=[];
 for(const r of roots)r.traverse(o=>{if(o.isLight||o===except||except&&under(o,except))return;
  if(!o.visible){shown.push(o);o.visible=true}if(o.frustumCulled){culled.push(o);o.frustumCulled=false}});
 renderer.setRenderTarget(warmRT);renderer.render(stage,cam);renderer.setRenderTarget(null);
 for(const o of shown)o.visible=false;for(const o of culled)o.frustumCulled=true;
}
function warm(id){
 if(warmed[id])return;warmed[id]=true;
 if(id==='rest'){renderer.setRenderTarget(warmRT);hands.render();renderer.setRenderTarget(null);
  capture.prepare();const was=C.g.visible;capture.stage.add(C.g);predraw(capture.stage,capture.lens,[capture.stage]);capture.reset();C.g.visible=was;return}
 const zone=id==='truck'?'farm':id,rival=story.rival,rv=rival.visible,shown={};
 for(const k in zones){shown[k]=zones[k].group.visible;zones[k].group.visible=k===zone}
 // The truck's headlight is a light: the farm needs programs with and without it.
 rival.visible=id!=='farm';predraw(scene,camera,[zones[zone].group,C.g,story.nico,story.reyes],id==='farm'?rival:null);
 rival.visible=rv;for(const k in zones)zones[k].group.visible=shown[k];
}
function warmNext(){if(S.started){warmQ=[];return}const id=warmQ.shift();if(id){warm(id);setTimeout(warmNext,0)}}
{const prev=THREE.DefaultLoadingManager.onLoad;THREE.DefaultLoadingManager.onLoad=()=>{prev?.();titleReady.then(()=>{if(modelState==='ready')setTimeout(warmNext,0)})}}   // the actor GLBs bind after onLoad
setTimeout(()=>{if(warmQ.length===5)warmNext()},WARM_FALLBACK_MS);
function spawnPoint(c){
 if(typeof c.spawn==='object')return c.spawn;
 return Z.spawns[c.spawn]||Z.points[c.spawn]||Object.values(Z.spawns)[0];
}
function place(s){P.pos.set(s.x,0,s.z);P.yaw=s.yaw??0;P.pitch=0;camera.position.set(s.x,P.eye,s.z)}
// ---------- fair placement (T2): never in view, always a walk away, from behind ----------
// Behind a wall from the player, or so deep in fog that under 25 % of it shows. Not the view cone.
const unseen=v=>blocked(P.pos.x,P.pos.z,v.x,v.z)||v.distanceTo(P.pos)>1.18/scene.fog.density;
// 8-way BFS over reachable cells from `from` into spawnD; stops at `goal` or past `limit` metres. Returns the queue length.
function flood8(from,goal=-1,limit=Infinity){spawnD.fill(0);let head=0,tail=1;queue[0]=from;spawnD[from]=1;
 while(head<tail){const n=queue[head++];if(n===goal||spawnD[n]>limit*2)return tail;
  for(const d of steps){const m=n+d;if(reached[m]&&!spawnD[m]){spawnD[m]=spawnD[n]+1;queue[tail++]=m}}
  for(const [a,b] of diag){const m=n+a+b;if(reached[m]&&!spawnD[m]&&reached[n+a]&&reached[n+b]){spawnD[m]=spawnD[n]+1;queue[tail++]=m}}}
 return tail}
// Metres the creature walks from the player to v, or Infinity past limit.
function walkDist(v,limit=Infinity){const goal=walkableCell(v);flood8(walkableCell(P.pos),goal,limit);return spawnD[goal]&&(spawnD[goal]-1)/2<=limit?(spawnD[goal]-1)/2:Infinity}
function nearHide(){let b=null,bd=Infinity;for(const w of wards)if(!w.used){const d=walkDist(w.front,90);if(d<bd){bd=d;b=w}}return b}
// The walk it must be away: SPAWN_MIN, or on a survive goal enough to react and walk to the nearest unused hide first.
function leadWalk(){if(current()?.kind!=='survive')return SPAWN_MIN;const h=nearHide();return h?Math.max(SPAWN_MIN,(walkDist(h.front,90)/3.2+REACT)*3.3):SPAWN_MIN}
// A reachable spot unseen, SPAWN_FAR away and farther from where you are going than you are by leadWalk().
function hiddenSpot(retreat=0){
 const need0=leadWalk(),g=current(),h=g?.kind==='survive'?nearHide():null,pc=walkableCell(P.pos);
 const spots=goalSpots(g).sort((a,b)=>a.distanceTo(P.pos)-b.distanceTo(P.pos));
 let s=walkableCell(h?.front||spots[0]||P.pos);if(!reached[s])s=pc;
 const tail=flood8(s),need=(spawnD[pc]||1)+need0*2;
 // A retreat should open the gap, even when it was already beyond the spawn minimum.
 // In a tight room keep the most distant valid spot on the safe side of the goal.
 let best=null,bestGap=0;
 for(let k=0;k<tail;k++){
  const n=queue[k];if(spawnD[n]<need)continue;
  const c=cellPoint(n),gap=c.distanceTo(P.pos);
  if(gap<(Z.farm?SPAWN_MIN:SPAWN_FAR)||gap<=bestGap||!unseen(c))continue;
  if(gap>=retreat)return c;
  best=c;bestGap=gap
 }
 if(best)return best;
 for(let k=tail-1;k>=0;k--){const c=cellPoint(queue[k]);if(c.distanceTo(P.pos)>=SPAWN_MIN&&unseen(c))return c}
 const sp=Z.creature?.spawn||{x:clamp(P.pos.x+(P.pos.x>0?-30:30),-EDGE,EDGE),z:P.pos.z};return V3([sp.x,0,sp.z])}
// The placement rule: asleep, flying, out of the world, or unseen and too close: moved to hiddenSpot(). Always a grace.
function placeFair(force,retreat=0){const need=leadWalk();
 if(force||C.state==='wait'||C.state==='flyby'||!C.g.visible||unseen(C.pos)&&walkDist(C.pos,need)<need){const s=hiddenSpot(retreat);C.pos.set(s.x,0,s.z);C.y=0;C.fly=false;C.drop=false;C.roost=null;C.approach=null;C.g.visible=true;C.g.rotation.set(0,0,0);C.flyT=Infinity}
 C.grace=current()?.kind==='survive'?Math.max(GRACE,need/3.3-REACT):GRACE}
// inView is for vanishing (off screen is enough: you cannot see it leave behind your back); unseen is for appearing.
const inView=v=>{if(unseen(v))return false;const dx=v.x-P.pos.x,dz=v.z-P.pos.z,d=Math.hypot(dx,dz)||1,half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);return (-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz)/d>Math.cos(half)};
// A survive goal's search gives up: it walks off to the roam point most on its own side, away from you.
function sendAway(){if(C.state==='hunt'||C.state==='wait'||!C.g.visible)return;const far=Z.farm?awayPick():(Z.roam||[]).reduce((a,p)=>{const s=p.distanceTo(P.pos)-p.distanceTo(C.pos);return !a||s>a.s?{p,s}:a},null)?.p;
 Object.assign(C,{state:'roam',aware:0,check:null,wait:0,grace:GRACE,awayT:LEAVE_LEAD+AWAY_T});C.tgt=far?far.clone():roamPick()}
// ---------- creature modes ----------
function wake(mode){
 if(mode==='off'||mode==='wait')C.roofWalk=null;
 // An awake creature in sight, hunting, flying by or already far enough keeps its place.
 if(mode!=='off'&&mode!=='wait'&&C.g.visible&&C.state!=='wait'){const need=leadWalk();if(C.state==='hunt'||C.state==='flyby'||!unseen(C.pos)||walkDist(C.pos,need)>=need){C.grace=Math.max(C.grace,GRACE);return}}
 Object.assign(C,{aware:0,lost:0,search:0,stuck:0,fly:false,approach:null,sawHide:false,wait:0,check:null,breakOff:false,hold:0});
 if(mode==='off'||mode==='wait'){
  Object.assign(C,{state:'wait',timer:mode==='off'?Infinity:chap().harvest?PASS_DELAY:chap().wake??9,y:Z.farm?30:0});
  C.pos.set(-90,0,20);C.g.visible=false
  return
 }
 appear(mode);
}
function appear(mode){
 if(Z.farm&&mode!=='hunt'){startFlyby();return}
 // On the farm it starts out of sight and searches where she roughly is: it has to find her, never just know.
 if(Z.farm){const s=hiddenSpot(30),guess=P.pos.clone().add(V3([rnd(-9,9),0,rnd(-9,9)]));C.pos.set(s.x,0,s.z);C.y=0;C.g.visible=true;C.g.rotation.set(0,0,0);C.flyT=Infinity;searchAt(guess,25,'sound');C.grace=GRACE;return}
 // A zone hunt is the chapter 7 opening: it stands at its spawn behind you and roars (first hold frame), then searches.
 if(mode==='hunt'){C.pos.set(Z.creature.spawn.x,0,Z.creature.spawn.z);C.y=0;C.g.visible=true;C.g.rotation.set(0,0,0);C.flyT=Infinity;
  searchAt(C.pos,HEARD);C.grace=GRACE;C.hold=OPEN_HOLD;return}
 placeFair(true);C.state='roam';C.tgt=roamPick()
}
// ---------- campaign runner ----------
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
let CH=cinematic?0:chapterIndex('harvest'),started=null,goalT=0,survShown='',fullT=0,campaignT=0,skipping=false,chapterOver=false,sayQ=[],sayNow=null,sayGen=0,tapeRun=null,cpWant=false,cpWaitT=0,gateMsgT=0;
const CP_GRACE=8,CP_AWARE=.025,CP_WAIT_MAX=15,CP_FAR=20,CP_GROUND=1;
let proto=null,coachDir=null;const chap=()=>proto||CAMPAIGN[CH];
const gotId=id=>id==='candado'?P.unlocked:!!P.got[id];
const goalDone=g=>!!P.done?.[g.id];
const current=()=>chap().goals.find(g=>!goalDone(g));
const savePrefix='the-scarecrow.harvest.';
const store=(k,v)=>{if(proto&&(k==='run'||k==='chapter'))return;try{localStorage.setItem(savePrefix+k,JSON.stringify(v))}catch(e){}};
const stored=(k,v)=>{try{return JSON.parse(localStorage.getItem(savePrefix+k))??v}catch(e){return v}};
// Tape ids are indexes into STORY.tapes; a stored list that is not an array, or holds anything else, is cleaned up.
const tapeIds=v=>Array.isArray(v)?[...new Set(v.filter(i=>Number.isInteger(i)&&i>=0&&i<STORY.tapes.length))]:[];
function loadTapes(){P.tapes=tapeIds(stored('tapes',[]))}
function saveTapes(){store('tapes',tapeIds([...tapeIds(stored('tapes',[])),...P.tapes]))}
function storyTitle(c){return (c===proto?tr('Autobús 12'):night?tr('RUTA 9'):tr('CAPÍTULO '+ROMAN[c.chapter-1]))+' · '+tr(c.title)}
function chapterLabel(){const c=chap();if(night)return ['RUTA 9',c.title];return c.harvest?STORY.chapters[Math.min(parts(),3)]:['CAPÍTULO '+ROMAN[c.chapter-1],c.title]}
// Collect and pick-up goals finish on their own; the rest are finished by done().
function finished(g){if(g.kind==='film')return marks[0].done;return g.kind==='collect'?g.ids.every(gotId):g.kind==='obj'?gotId(g.id):false}
function advance(){
 if(chapterOver||!P.done)return updObj();
 for(let g=current();g&&finished(g);g=current())P.done[g.id]=1;
 updObj();cpWant=true;
 const g=current();
 if(!g)return completeChapter();
 if(g!==started){started=g;goalT=0;const save=g.kind==='survive'&&tapeRun&&cpSafe();onGoal(g);updObj();if(save)cpTake()}   // a survive goal is saved as it starts; safety is judged before onGoal sets the creature on you
}
function done(id){if(P.done)P.done[id]=1;if(id==='gate'&&chap().id==='drain')ines.follow();if(id==='phone'&&chap().id==='house'&&!proto)speak(rollCall(),2);advance()}
// A checkpoint: everything no goal can rebuild, by value. Never the creature's position. Pick-ups and hiding places
// are named by zone and place, so a save outlives a change to the order they are built in.
const placeId=o=>o.zone+'@'+o.pos.x.toFixed(2)+','+o.pos.z.toFixed(2);
function cpSnap(){
 const at=P.hidden?P.hidden.front:P.pos,r=n=>Math.round(n*100)/100;
 return {echoes:echoes.saved(),g:current()?.id??null,got:Object.keys(P.got),key:P.unlocked,pos:[r(at.x),r(at.z),r(P.yaw)],
  bat:Math.round(P.bat*1000)/1000,bottles:P.bottles,
  taken:allItems.flatMap(o=>o.zone===Z.id&&!o.on&&(o.kind==='bat'||o.kind==='bottle')?[placeId(o)]:[]),
  hides:Object.fromEntries(wards.filter(w=>w.used).map(w=>[placeId(w),w.used])),lures:C.lures,filmed:[...filmed],t:Math.round(campaignT),
  cr:C.state==='wait'?(isFinite(C.timer)?Math.max(CP_GRACE,Math.round(C.timer)):null):'roam'};
}
// Standing on floor: a free nav cell within CP_GROUND (the grid inflates walls by 0.46 m). Not walkableCell(): it only
// returns cells the creature can reach, and the crypt cellar is sealed from it.
function onFloor(p){const c=cellIndex(p.x,p.z),k=CP_GROUND*2;for(let j=-k;j<=k;j++)for(let i=-k;i<=k;i++)if(i*i+j*j<=k*k&&!walls[c+j*navSize+i])return true;return false}
// Never save a trap: not mid-air, mid-hold, in a scene, inside a survive goal (only at its very start), off walkable
// ground, or while it is onto you.
function cpSafe(){
 const g=current(),at=P.hidden?P.hidden.front:P.pos;
 return !P.dead&&!P.won&&!cut&&!chapterOver&&!P.airTime&&!P.altitude&&!P.busy&&!!g&&(g.kind!=='survive'||started===g&&goalT===0)
  &&!C.raid&&!C.roofWalk&&onFloor(at)
  &&(C.state!=='hunt'&&C.state!=='search'&&C.aware<CP_AWARE||cpWaitT>CP_WAIT_MAX&&!sees(true)&&C.pos.distanceTo(P.pos)>CP_FAR);
}
function cpTake(){cpWant=false;cpWaitT=0;tapeRun.cp=cpSnap();store('run',tapeRun)}
// On resume the creature is off, keeps its wake timer, or waits CP_GRACE s and then enters the normal way.
function setCreature(cr){wake(cr==null?'off':'wait');if(cr!=null)C.timer=cr==='roam'?CP_GRACE:cr}
// Rewind, Restart chapter and Continue. One zone reset before any Z.use: crypt use('gate') splices a collider.
function cpRestore(cp,screen){
 const c=chap(),n=Math.max(0,c.goals.findIndex(g=>g.id===cp.g));
 reset(true);applyChapter();echoes.reset(cp.echoes);
 campaignT=cp.t;filmed.clear();for(const k of cp.filmed||[])filmed.add(k);syncMarks();
 let nav=false;
 for(const g of c.goals.slice(0,n)){
  P.done[g.id]=1;if(g.power!=null)Z.setPower?.(g.power);
  if(g.kind==='use'){if(Z.use?.(g.id))nav=true;if(g.restore)Z.setPower?.(true)}
 }
 for(const id of cp.got||[]){P.got[id]=1;const o=itemFor(id);if(!o)continue;o.on=false;if(o.kind==='use'){if(Z.use?.(id))nav=true}else o.mesh.visible=false}
 if(cp.key){P.unlocked=true;padlock.visible=false;const k=inter.find(o=>o.kind==='padkey');if(k){k.on=false;k.mesh.visible=false}}
 // Same rule as useGoal: a spot no later goal needs stops offering itself.
 for(const g of c.goals.slice(0,n))if(g.kind==='use'){const id=g.item||g.id,o=itemFor(id);if(o&&!c.goals.some(x=>!goalDone(x)&&x.kind==='use'&&(x.item||x.id)===id))o.on=false}
 if(nav)rebuildZoneNav();
 P.bat=cp.bat;P.bottles=cp.bottles;
 const taken=new Set(cp.taken);
 for(const o of allItems)if(o.zone===Z.id&&(o.kind==='bat'||o.kind==='bottle')&&taken.has(placeId(o))){o.on=false;o.mesh.visible=false}
 for(const w of wards)w.used=cp.hides?.[placeId(w)]||0;C.lures=cp.lures||0;
 place({x:cp.pos[0],z:cp.pos[1],yaw:cp.pos[2]});collide(P.pos,.35);
 if(screen)begin(screen);
 resumePlay();card(...chapterLabel());advance();   // advance() runs onGoal(current): its line, Nico, its items
 if(c.goals[n].ids?.some(gotId)||cp.g==='walkBack'&&P.got.bend)sayQ.length=0;    // a part-done collect does not repeat its opening line
 // The chapter's first checkpoint in a chapter that opens on a hunt (ch7, A13) replays that opening; the rest come back
 // the generic way.
 if(cp.opening&&c.creature==='hunt')wake('hunt');else if(c.goals[n].kind!=='survive')setCreature(cp.cr);   // a survive goal's onGoal set the creature on it already
 cpWant=false;tapeRun.cp=cp;store('run',tapeRun);
}
function itemFor(id){return inter.find(o=>o.id===id)}
// Where goal g is done: its reach spot, or the live items a use/obj/exit goal or the untaken items a collect goal needs.
function goalSpots(g){
 if(!g)return [];
 if(g.kind==='reach'){const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points?.[g.point];return p?[V3([p.x,0,p.z])]:[]}
 const ids=g.choices?Object.keys(g.choices):g.kind==='collect'?g.ids.filter(id=>!gotId(id)):['use','obj','exit'].includes(g.kind)&&(g.item||g.id)?[g.item||g.id]:[];
 return ids.map(itemFor).filter(o=>o?.on).map(o=>o.pos);
}
const holdOf=o=>current()?.siege&&boards[o.id]?SIEGE.hold:o.kind==='use'&&goalAt(o.id)===current()?current()?.hold||0:0;
// A use goal's own label shows only while it is the current goal; before that the item's plain label (E gives its `early` line).
function labelOf(o){
 if(o.kind==='truck'){
  if(!chap().harvest)return tr('Subir a la camioneta');
  if(parts()!==3)return tr('Revisar la camioneta');
  if(night)return tr(marks[3].done?(echoes.knows()?'Escuchar la radio':'Salir con Nico'):'Irte sin Nico');
  return tr('Reparar y arrancar');
 }
 if(o.kind==='obj'&&o.id==='correa'&&!P.unlocked)return tr('Ver la correa encadenada');
 const g=o.kind==='use'&&goalAt(o.id);
 return tr(g&&g===current()&&g.label||o.label);
}
// The goal this item or spot serves next: the first unfinished goal that takes it.
function goalAt(id){return chap().goals.find(g=>!goalDone(g)&&(g.kind==='collect'?g.ids.includes(id)&&!P.got[id]:g.kind==='obj'?g.id===id:g.kind==='use'&&((g.item||g.id)===id||g.choices?.[id])))}
function resolvable(g){
 if(g.choices)return Object.keys(g.choices).every(itemFor);
 if(g.kind==='reach')return !!(g.at||Z.points?.[g.point]);
 if(g.kind==='use'||g.kind==='obj')return !!itemFor(g.item||g.id);
 if(g.kind==='collect')return g.ids.every(id=>gotId(id)||itemFor(id)||id==='candado');
 if(g.kind==='exit')return inter.some(o=>o.kind==='exit'&&(!g.item||o.id===g.item));
 return true;
}
function meetNico(){
 park(story.nico,P.pos.x+.9,P.pos.z+.6,1.2);
 story.nico.upper.rotation.x=.6;
}
function onGoal(g){
 fullT=0;
 if(g.id==='torch'||g.id==='recorder'){
  setBroken(true);
  if(g.id==='torch'){
   P.pitch=-.59;
   msg('La cámara se rompió al caer.',4)
  }
  else $('tbCamera').classList.add('act')
 }else if(P.broken)setBroken(false);
 for(const o of inter)if((o.kind==='obj'||o.kind==='padkey')&&goalAt(o.id)===g&&!gotId(o.id)){o.on=true;o.mesh.visible=true}
 {const gs=chap().goals,prev=gs[gs.indexOf(g)-1];C.breakOff=g.kind==='survive'&&C.state==='hunt'&&!!prev?.chase}   // the survive after a chase keeps the band until it is off screen
 skipping=!resolvable(g);
 if(skipping)console.warn('campaign: no way to finish goal '+g.id+' in zone '+Z.id+'; skipping it');
 if(g.say&&!(night&&marks[3].done))speak(g.say);
 if(g.id==='jacket'&&pocket&&!pocket.done)msg(TOUCH?'Graba las puntadas del bolsillo · NV + 2×':'Graba las puntadas del bolsillo · F + Z',6);
 if(proto)return; // The coach director owns Nico, including after the group splits.
 const escort=g.nico||night&&marks[3].done;
 story.nico.visible=!!escort&&Z.farm;if(escort&&!story.nico.userData.near)meetNico();
 story.nico.userData.near=!!escort;
 if(Z.id==='diner'){
  counter();Z.setRinging(g.id==='phone');
  if(g.id==='depart')msg('La misma voz. Hasta el ruido de la taza.',5)
 }
 if(Z.id==='mill'){
  replySide=null;Z.playTape(false);Z.power(g.id!=='voice');
  if(g.id!=='voice')millMotor=fx('generator',.12,{loop:true,rate:.73,pan:.24});
  if(g.id==='voice')msg('01 · El tintineo de la taza.     02 · La noche que se fue mamá.',8)
 }
 if(g.creature)wake(g.creature);
 if(g.power!=null){Z.setPower?.(g.power);if(!g.power)fx('buzz',.22,{rate:.79})}
 // Surviving means it is looking for you right now: from its side, SURV_OFF short of you, never straight onto you.
 if(g.siege)siegeStart();
 else if(g.kind==='survive'&&C.state!=='hunt'){wake('stalk');if(C.state==='flyby')placeFair(true);const d=C.pos.clone().sub(P.pos).setY(0),L=d.length();searchAt(L>SURV_OFF?P.pos.clone().addScaledVector(d,SURV_OFF/L):C.pos.clone(),g.seconds)}
}
// Captions: one line at a time. pri 0 dialogue, 1 a tape transcript, 2 a callout to read now, 3 a siege break (cuts a callout off).
// Higher pri goes first and cuts in; s is a fixed time, 0 = reading time from the text.
const SUB_CPS=15,SUB_BASE=1,SUB_MIN=2,SUB_FAST=20,SUB_GAP=.3,TAPE_MIN=9;
const readT=(t,quick)=>{const n=(typeof t==='function'?t():tr(t)).length;return quick?Math.max(SUB_MIN,n/SUB_FAST):Math.max(SUB_MIN,SUB_BASE+n/SUB_CPS)};
function speak(lines,pri=0,s=0,{voice,note=false}={}){
 sayGen++;
 for(const text of [].concat(lines)){const i=sayQ.findIndex(q=>q.pri<pri);sayQ.splice(i<0?sayQ.length:i,0,{text,pri,s,voice,note,gen:sayGen})}
 if(sayNow&&pri>sayNow.pri)shelve();
 if(!sayNow&&!cut)stepCaptions(0)}
// Take the line off screen; it returns to the front of its priority unless it was already read.
function shelve(){
 dialogue?.stop();
 const c=sayNow;sayNow=null;subT=0;$('sub').classList.remove('on');
 if(c&&(c.pri===1||c.t<readT(c.text,true))){const i=sayQ.findIndex(q=>q.pri<=c.pri);sayQ.splice(i<0?sayQ.length:i,0,c)}}
function stepCaptions(dt){
 const c=sayNow;
 if(c){c.t+=dt;
  // A newer objective is waiting: finish this one at the quick pace.
  const need=c.pri===0&&sayQ.some(q=>q.gen>c.gen)?Math.min(c.need,Math.max(c.length,readT(c.text,true))):c.need;
  if(c.t<need+SUB_GAP){if(c.t>=need&&subT>0){subT=0;$('sub').classList.remove('on')}return}
  sayNow=null}
 const n=sayQ.shift();if(!n)return;
 sayNow=n;n.t=0;n.need=n.s||(n.pri===1?Math.max(TAPE_MIN,readT(n.text)):readT(n.text));
 if(n.note){
  n.length=dialogue.play(n.text,language.current);
  msg(n.text,Math.max(n.need,n.length))
 }else n.length=subtitle(n.text,n.need,n.voice);
 if(sayQ.length)dialogue?.prefetch?.(sayQ.slice(0,2).map(q=>q.voice||q.text),language.current);
 n.need=Math.max(n.need,n.length)}
let tollT=0,replySide=null,replyTime=0;
function listenAtBay(dt){
 const side=P.pos.x<0?'left':'right',spot=Z.points[side];
 const near=Math.hypot(P.pos.x-spot.x,P.pos.z-spot.z)<3.3?side:null;
 if(near!==replySide){
  if(replySide){dialogue?.stop();subT=0;$('sub').classList.remove('on')}
  replySide=near;replyTime=0
 }
 if(!near)return;
 if(!replyTime){
  const shot=STORY.scenes.blackout[side==='left'?2:3];
  subtitle(shot.caption,shot.dur,shot.line)
 }
 if(side==='left'&&replyTime<1.69&&replyTime+dt>=1.69)fx('cup',.29,{pos:soundAt(spot)});
 replyTime=(replyTime+dt>=6)?0:replyTime+dt
}
function stepGoals(dt){
 campaignT+=dt;const g=current();if(!g?.siege||houseHolds())goalT+=dt;if(itemFor('puerta'))boardStep(dt,g);   // the siege clock runs only while the house holds
 if(cpWant){cpWaitT+=dt;if(tapeRun&&cpSafe())cpTake()}
 stepCaptions(dt);
 if(Z.id==='diner'){
  const n=story.nico,dx=P.pos.x-n.position.x,dz=P.pos.z-n.position.z;
  const angle=Math.atan2(dx,dz)-n.rotation.y;
  n.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*dt*2.7;
  n.upper.rotation.x=.061+.016*Math.cos(S.t*3);
  if(g?.id==='phone'&&goalT%4.8<dt)fx('payphone',.22,{pos:soundAt(Z.points.phone)})
 }
 if(Z.id==='mill'&&g?.id==='voice')listenAtBay(dt);
 // Two taps close by. The answer comes from below, across the cells,
 // or inside the pickup. Do not schedule sounds past an interruption.
 if(g?.reply&&C.state!=='hunt'){
  const start=g.reply==='floor'?7:g.reply==='cell'?5:9;
  for(const offset of [0,.24,1.46]){
   const at=start+offset;
   if(goalT-dt<at&&goalT>=at){
    const reply=offset>1;
    const pos=!reply?[-.5,0,-.6]:g.reply==='floor'?[0,-2,.4]:g.reply==='cell'?[4,0,2]:soundAt(farm.truck.position);
    fx(g.reply==='cell'?'clatter':'wood0',reply?.23:.17,{rate:reply?.57:.84,pos,length:.46})
   }
  }
 }
 // Nico's flashlight: three quick blinks at the spot he is calling from, then dark.
 // He holds it up over the corn so she can see it.
 const signal=canSignal();
 const b=goalT%2.8;blinker.visible=!!((g?.blink||signal)&&Z.farm&&!chapterOver)&&(b<.3||b>.5&&b<.8||b>1&&b<1.3);
 if(signal){
  const d=Math.hypot(P.pos.x-STORY.post.x,P.pos.z-STORY.post.z);
  blinker.position.set(STORY.post.x,1.95+1.65*THREE.MathUtils.smoothstep(d,8,20),STORY.post.z);
  if(d<13&&P.nv)blinker.visible=false;
 }
 else if(g?.blink)blinker.position.set(g.at[0],2.2,g.at[1]);
 // Nico keeps a step behind her while they move together.
 if((g?.nico||night&&marks[3].done)&&Z.farm){const n=story.nico.position,dx=P.pos.x-n.x,dz=P.pos.z-n.z,d=Math.hypot(dx,dz);
  if(d>1.6){const k=(d-1.6)/d*Math.min(1,dt*3);n.x+=dx*k;n.z+=dz*k}n.y=Hollow.height(n.x,n.z);story.nico.rotation.y=Math.atan2(dx,dz)}
 // Chapter 7: the church bell tolls on its own the whole time.
 if(chap().toll&&!chapterOver){Z.bell&&(Z.bell.rotation.z=.45*Math.sin(campaignT*1.5));if((tollT-=dt)<=0){tollT=4.2;fx('toll',.2)}}if(!g||chapterOver)return;
 if(skipping){if(goalT>1)done(g.id);return}
 if(g.kind==='reach'){const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];if(Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<(g.r||p.r||2)&&!blocked(P.pos.x,P.pos.z,p.x,p.z))resolveGoal(g)}
 else if(g.kind==='wait'&&goalT>=g.seconds)done(g.id);
 else if(g.kind==='survive'){
  if(!g.siege&&survWhy(g)&&goalT<g.seconds)goalT-=dt;                          // paused, never reset; the siege holds its own clock (T4)
  else if(goalT>=g.seconds){
   goalT=g.seconds;fullT+=dt;
   // The time is up, but it ends only once it is really leaving. Close and out of sight it is moved off; otherwise you
   // wait while it walks away, at most FULL_WAIT s of it not hunting, eyeing you or flying: then it ends anyway, the
   // creature moved off if you cannot see it, or left walking away (without "Se alejó") if it is GONE_FAR off in view.
   const calm=C.state!=='hunt'&&!C.aware&&!C.fly,away=g.siege||gone(),near=!away&&C.state!=='hunt'&&(C.gap<GONE_FAR||calm&&fullT>=FULL_WAIT)&&!inView(C.pos),
    cap=calm&&fullT>=FULL_WAIT&&C.gap>=GONE_FAR;
   if(away||near||cap){
    if(!g.siege){if(C.state==='search')Object.assign(C,{search:0,check:null,wait:0});if(away||near)msg('Se alejó.',2.5)}
    // The cut ends the repair. A player still holding the boards did not let go early.
    if(g.siege&&P.busy&&boards[P.busy.id]){P.busy=null;fx('cloth',.13,{detail:true})}
    done(g.id);
    if(near||!away){if(near)placeFair(true,C.gap+Math.max(0,C.closing));Object.assign(C,{state:'roam',aware:0,awayT:AWAY_T});C.tgt=roamPick()}
    return}
   if(C.state==='search'||C.state==='roam'&&!C.awayT)sendAway()}
  else if(!g.siege&&goalT>=g.seconds-LEAVE_LEAD&&goalT-dt<g.seconds-LEAVE_LEAD)sendAway();
  objT=Math.max(objT,1);                                      // the objective stays on screen for the whole goal (the siege's too)
  if(!g.siege){const s=survBar(g);if(s!==survShown){survShown=s;updObj()}}}
 // Last, so the frame that reaches `west` breaks off while it is still behind you.
 if(C.breakOff&&C.state!=='hunt')C.breakOff=false;
 if(C.breakOff&&!cut&&!inView(C.pos)){C.breakOff=false;C.state='roam';placeFair(true);searchAt(C.pos,current().seconds);C.aware=0}   // it lost you: it searches where it lands, far from the way back
}
// The six board spots: live only for the board goal, and in the siege only on a damaged board while it is outside.
// The jolt of a hit decays here. Off before the board goal, so the front door's own prompt wins.
function boardStep(dt,g){
 for(const id in boards){const b=boards[id],o=itemFor(id);
  o.on=g?.id==='board'?!P.got[id]:!!g?.siege&&b.hp<b.max&&!C.entry;
  o.label=b.hp?'Sujetar las tablas':b.label;
  b.rotation.x*=Math.exp(-dt*14);b.rotation.z*=Math.exp(-dt*14)}
 if(!g?.siege)return;
 // The countdown and why it waits, redrawn once a second; with SIEGE.end left it goes, unseen, and they hear it go.
 const left=Math.max(0,g.seconds-goalT);
 siegeWhy=C.entry?'':!inHouse(P.pos)?'Vuelve adentro':Object.values(boards).some(b=>!b.hp)?'Tapa lo que rompió':'';
 const key=Math.ceil(left)+siegeWhy;if(key!==siegeKey){siegeKey=key;updObj()}
 if(C.state!=='wait'&&!C.entry&&left<=SIEGE.end){
  const pos=soundAt(C.pos,3);
  fx('downstroke',.32,{pos});fx('wings',.32,{pos,delay:.18});
  Object.assign(C,{state:'wait',timer:Infinity});C.g.visible=false;speak(g.leave)}
}
// Why a survive goal's clock is stopped ('' = it runs), and the objective's bar for it.
const survWhy=g=>C.state==='hunt'?'Te persigue':C.aware?'Te vio':g.hide&&!P.hidden&&!P.crouch?'Escóndete o agáchate':goalT>=g.seconds&&!gone()?'Está cerca':'';
const survBar=g=>{const n=Math.min(10,Math.floor(goalT/g.seconds*10)),w=survWhy(g);return ' '+'▮'.repeat(n)+'▯'.repeat(10-n)+(w?' · '+tr(w):'')};
// E at a use item finishes the current use goal or one spot of a collect goal. `hold` makes it a timed
// action: stay facing the spot until it is done (frame() counts it down), walking off cancels it.
const HALF='Lo dejaste a medias.',HOLD_STEP=.25,HIDE_RANK=['A salvo','Sigue rondando','Está cerca'],HIDE_HOLD=2;
function holdStart(o,id,hold){P.busy={o,id,left:hold,hold};fx('cloth',.12,{detail:true});if(msgT>0&&currentMessage?.()===tr(HALF))clearMsg()}
// An observation or action may have a skippable insert before its checkpoint.
function resolveGoal(g){
 if(!g.scene)return done(g.id);
 Z.setRinging?.(false);
 if(Z.id==='mill')wake('off');
 const nv=P.nv;
 play(g.scene,()=>{
  camera.fov=Number($('fov').value);camera.updateProjectionMatrix();setNV(nv);
  if(g.id==='recorder'){
   P.got.recorder=1;
   P.bat=Math.max(P.bat,.75);
   msg(TOUCH?'Cámara de Tomás · Visión nocturna y zoom disponibles':'Cámara de Tomás · [F] visión nocturna · [Z] zoom',5)
  }
  resumePlay();done(g.id)
 })
}
function useGoal(id){
 if(proto&&Z.id==='diner'){
  if(id!==current()?.id)return;
  if(id==='dispatch'){
   Z.setRinging(false);sayQ=[];sayNow=null;
   play('dispatch12',()=>{fx('static',.21);story.nico.visible=true;done(id);resumePlay()})
  }else if(id==='board12'){
   for(const p of Object.values(coachDir.people))p.fig.visible=false;
   play('detour',()=>startProto(null,true))
  }
  return
 }
 if(proto&&coachDir.use(id))return;
 if(id==='puerta'&&!barFrom(P.pos)){P.busy=null;return msg('Párate adentro, frente a la puerta.',2)}   // never lock yourself out
 const sg=current(),sb=boards[id];
 if(sg?.siege&&sb){const o=itemFor(id);if(C.entry||sb.hp>=sb.max)return;   // the spot is off then anyway
  if(P.busy?.o!==o)return holdStart(o,id,SIEGE.hold);
  P.busy=null;const was=sb.hp;boardUp(id);fx('slam',.29,{rate:1.12,pos:soundAt(sb.position)});
  if(!was&&C.state==='siege'&&C.attack===id&&C.mode==='climb')siegeGo(siegePick());   // boarded in time: it moves on
  return}
 const g=goalAt(id),o=itemFor(id);
 if(!g||g!==current())return msg(g?.early||'Todavía no.',2.5);
 const spot=g.kind==='collect';
 if(g.hold&&P.busy?.o!==o){
  if(g.record)cameraMode(true,false);
  return holdStart(o,id,g.hold)
 }
 if(g.record){
  fx('camera',.18);
  for(const delay of [.12,.45,1.37])fx('door',.26,{rate:.62,delay,pos:soundAt(o.pos,-3),muffle:true})
 }
 P.busy=null;
 if(spot){
  P.got[id]=1;o.on=false;Z.use?.(id);
  const left=g.ids.filter(i=>!P.got[i]).length;
  if(g.id==='board')fx('slam',.32,{rate:1.09});
  else if(!left&&g.id==='key')fx('keys',.28);
  else if(!left&&g.id==='bar')fx('pipe',.24);
  else if(!left&&g.id==='fuse')fx('switch',.25);
  else pickupSound(id);
  const miss=g.clues?.[id]||g.misses?.[g.ids.length-left-1]||g.miss;
  if(!left&&g.clues)msg(()=>tr(miss)+'  ·  '+tr(g.note),5);
  else msg(left?miss||'Nada aquí.':g.note||g.text,left?2.5:4.5);
  return advance();
 }
 if(g.scene){o.on=false;return resolveGoal(g)}
 if(g.choices){o.on=false;P.bay=id;return done(g.id)}
 // Only a character speaking over the radio or quoted testimony has a voice.
 if(g.note){
  if(g.note.startsWith('«')||g.note.includes('(radio):'))narrate(g.note,4);
  else msg(g.note,3)
 }
 if(Z.use?.(g.id))rebuildZoneNav();if(g.restore)Z.setPower?.(true);
 // A spot no later goal needs stops offering itself (e.g. the opened gate).
 if(!chap().goals.some(x=>x!==g&&!goalDone(x)&&x.kind==='use'&&(x.item||x.id)===id))o.on=false;
 // The last action may load a chapter and clear the old scene's sounds.
 done(g.id);
 const action={drain:'rattle',pry:'pipe',gate:'chain',lamp:'buzz',phone:'switch',radio:Z.farm?'switch':'squelch',call:'squelch',
  breaker:'lock',pull:'generator',generator:'generator',story3:'keys',truck:'door',depart:'door'}[g.id];
 if(action)fx(action,.25,{rate:g.id==='pull'?.78:1,length:g.id==='pull'?.92:g.id==='generator'?2.3:undefined});
 if(g.id==='pry')fx('chain',.21,{delay:.24,rate:.76});
 if(g.id==='gate')fx('lock',.22,{rate:.83});
}
function leave(o){
 const g=current();
 if(g?.kind==='exit'&&(!g.item||g.item===o.id)){if(g.spawn){place(Z.spawns[g.spawn]);fx('door',.4)}return done(g.id)}
 msg('Todavía no puedes salir.',2.5);
}
function completeChapter(){
 if(chapterOver)return;chapterOver=true;
 if(proto)return protoEnd();
 const c=chap(),next=c.next?chapterIndex(c.next):-1;
 if(next>stored('chapter',0))store('chapter',next);showChapters();
 const go=()=>next>=0?startChapter(next):finish();
 c.outro?play(c.outro,go):go();
}
function chooseVoice(end){
 const dialog=$('voiceChoice');
 document.exitPointerLock?.();
 dialog.oncancel=e=>e.preventDefault();
 dialog.onclose=()=>{dialog.onclose=null;end(dialog.returnValue==='below'?'below':'passenger')};
 dialog.showModal();
}
function finish(){
 P.won=true;weatherAudio();S.running=false;store('chapter',Math.max(stored('chapter',0),CAMPAIGN.filter(c=>!c.archive).length-1));
 // The story ends at the station at dawn; only the archived mill keeps its two doors.
 if(chap().id!=='mill'){const r=roll,missing=r?[...r.stayed,...r.taken]:[];
  $('winStory').textContent=tr('Amanecer en la Ruta 9. El doce sigue en la cuneta, vacío.')+(missing.length?'\n'+tr('Sin noticias de')+' · '+missing.join(', '):'');return showWin()}
 const rescued=P.bay==='right',line=rescued?STORY.night.together:STORY.night.passenger;
 const scenes=rescued?['openRight','home']:['openLeft','passenger'];
 if(P.tapes.length===STORY.tapes.length)scenes.push('truth');
 return playAll(scenes,()=>{
  $('winStory').textContent=tr(line);showWin()
 })
}
// Play, Play again or a chapter picked from the menu starts a new run.
function newRun(){campaignT=0;filmed.clear();P.bat=.6;P.bottles=0}
// A chapter start carries the battery and bottles held now; newRun() sets the defaults first. Tapes carry over.
// THE LAST NIGHT hands chapter three to bus Twelve's own director and takes the survivors back.
let storyBus=false,roll=null;
function rollCall(){
 const r=roll||{alive:['Nico'],stayed:[],taken:[]},say=(t,n)=>tr(t).replace('{n}',n);
 const lines=['REYES (teléfono): Ayudante Reyes. La central me dio este número. ¿Quién está con usted?','LUCÍA: Lucía.'];
 for(const n of r.alive)lines.push('LUCÍA: '+n+'.','REYES (teléfono): '+n+'.');
 for(const n of r.stayed)lines.push(say('LUCÍA: {n} se quedó en el autobús.',n));
 for(const n of r.taken)lines.push(say('LUCÍA: A {n} se lo llevó.',n));
 lines.push('REYES (teléfono): Quédense adentro. Cierren todo. Estoy a cuarenta minutos.');
 return lines;
}
function startChapter(i,screen){
 if(CAMPAIGN[i]?.bus){if(i>stored('chapter',0))store('chapter',i);storyBus=true;roll=null;return startProto(screen||'start')}
 leaveProto();if(!labStarting){lab=false;chase.setActive(false)}
 const bat=P.bat,bottles=P.bottles;
 CH=i;const c=chap();
 reset(true);P.bat=bat;P.bottles=bottles;
 applyChapter();
 if(screen)begin(screen);
 if(c.intro)playAll([].concat(c.intro),afterIntro);else afterIntro();
}
// The bus prototype runs as a chapter object outside CAMPAIGN: no save, no
// progress, no change to the nine-chapter campaign or its tests.
const dustPool=[];
function removeDust({pts}){scene.remove(pts);pts.geometry.dispose();pts.material.dispose()}
function clearCoachDust(){dustPool.forEach(removeDust);dustPool.length=0}
function coachDust(p,y){
 const n=LOWGFX?10:22,geo=new THREE.BufferGeometry(),pos=new Float32Array(n*3);
 for(let i=0;i<n;i++){pos[i*3]=p.x+rnd(-.35,.35);pos[i*3+1]=y+rnd(0,.15);pos[i*3+2]=p.z+rnd(-.35,.35)}
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.018,color:0xbfb6a2,transparent:true,opacity:.7,depthWrite:false}));scene.add(pts);dustPool.push({pts,t:0})
}
function coachTick(dt){
 coachDir.tick(dt);
 if(!Z.farm){amber12.intensity=1.1+.7*Math.sin(S.t*5);return}
 coachLight(dt);
 const d=itemFor('dani'),f=coachDir.people.dani.fig;if(d){d.pos.set(f.position.x,f.position.y+1.3,f.position.z);d.mesh.position.copy(d.pos)}
 for(let i=dustPool.length-1;i>=0;i--){const q=dustPool[i];q.t+=dt;const a=q.pts.geometry.attributes.position;for(let j=0;j<a.count;j++)a.setY(j,a.getY(j)-dt*(.5+.3*(j%3)));a.needsUpdate=true;q.pts.material.opacity=.7*(1-q.t/1.6);if(q.t>1.6){removeDust(q);dustPool.splice(i,1)}}
}
// Inside the bus the sky fill drops and the strip lights carry the scene;
// night vision keeps its own levels.
let coachIn=0;
function coachLight(dt){
 coachIn+=((coach.inside(P.pos.x,P.pos.z)?1:0)-coachIn)*Math.min(1,dt*3);
 if(!P.nv)amb.intensity=NIGHT_AMB*(1-.72*coachIn);
 for(const id of ['horn','rear','dani'])itemFor(id)?.mesh.traverse(m=>{if(m.name==='pickup')m.visible=false});
}
function startProto(screen,boarded=false){
 lab=false;chase.setActive(false);
 clearCoachDust();newRun();tapeRun=null;
 const onboard=boarded||screen==='over'||(!screen&&Z.farm);
 const c=onboard?STORY.prototypes[0]:STORY.busDiner;
 parked12.visible=!onboard;parked12.position.x=0;
 proto=c;coachDir=coachDir||coachDirector({coach,C,P,fx,speak,msg,soundAt,tracks:window.actorMotion,figure:story.figure,THREE,nico:story.nico,
  lambert:c=>new THREE.MeshLambertMaterial({color:c}),height:(x,z)=>Hollow.height(x,z),collide,now:()=>S.t,
  looking:(v,cone)=>{const dx=v.x-P.pos.x,dz=v.z-P.pos.z,d=Math.hypot(dx,dz)||1;return (-Math.sin(P.yaw)*dx-Math.cos(P.yaw)*dz)/d>Math.cos(cone)},talking:()=>!!sayNow||sayQ.length>0,shadow:wingShadow,blocked,cover:bAt,die,beat:creatureSound,steady:()=>$('steady').checked||reduced.matches,
  interrupt:()=>{sayQ=[];sayNow=null;dialogue?.stop();subT=0;$('sub').classList.remove('on')},
  score:v=>sound?.tension?.(v*Number($('musicVolume').value)/100),inCorn,animate:animateCreature,done,dust:coachDust});
 reset(true);P.bat=.8;applyChapter();coachDir.reset(!onboard);
 if(screen)begin(screen);
 place(spawnPoint(c));resumePlay();card('Autobús 12',c.title);advance();
 if(!onboard){
  Z.setRinging(true);
  speak(['DANI: Te guardé el café.','INÉS: Dani, ¿cuánto llevo afuera?','DANI: Te lo calenté tres veces.','NICO: Lucía la sacó de debajo de la capilla. Necesita un médico.'])
 }
}
// The escape lab: the farm at night (Las alas), the hunter already looking for her,
// and the obstacles around the farmhouse. Nothing here is saved.
let labStarting=false;
function startLab(screen){
 labStarting=true;newRun();startChapter(CAMPAIGN.findIndex(c=>c.id==='wings'),screen);labStarting=false;
 while(cut)endCut();sayQ=[];sayNow=null;
 lab=true;chase.reset();chase.setActive(true);
 P.pos.set(-32,0,49);P.yaw=0;P.pitch=0;P.vel.set(0,0,0);P.bat=.8;
 // it comes from behind her, out of sight, already searching toward the yard
 Object.assign(C,{fly:false,drop:false,roost:null,approach:null,check:null,y:0,hold:0,grace:0,aware:0,flyT:Infinity});
 // far off in the corn, drawn to something in the east field first: she has a minute to learn the yard
 C.pos.set(10,0,84);C.g.visible=true;searchAt(new THREE.Vector3(2,0,66),25,'sound');C.grace=12;
 updObj();card(tr('Prueba'),tr('HUIDA'))
}
function leaveProto(){if(!proto)return;parked12.visible=false;clearCoachDust();coachDir.end();proto=null;coachIn=0;setNV(P.nv);coach.setActive(false);for(const p of Object.values(coachDir.people))p.fig.visible=false;C.roofWalk=false}
function protoEnd(){
 const r=coachDir.summary();coachDir.end();
 if(storyBus){roll=r;storyBus=false;chapterOver=false;const i=chapterIndex('house');if(i>stored('chapter',0))store('chapter',i);return startChapter(i,null)}P.won=true;S.running=false;
 const names=['Lucía',...r.alive],report=[tr('En la casa')+' · '+names.join(', ')];
 if(r.stayed.length)report.push(tr('Se quedó en el autobús')+' · '+r.stayed.join(', '));
 if(r.taken.length)report.push(tr('Desaparecidos')+' · '+r.taken.join(', '));
 const line=names.length===5?'RAMÓN: Cinco con el chofer.':r.stayed.length?'LUCÍA: El claxon sigue sonando.':r.alive.includes('Dani')?'DANI: Le voy a dar los nombres.':'LUCÍA: Falta gente. Mande ayuda.';
 $('winStory').textContent=report.join('\n')+'\n\n'+tr(line);showWin()
}
// Inés, below the chapel: behind the plank door until Lucía lifts the latch, then at her heels.
const ines=createCompanion({figure:story.figure,lambert:c=>new THREE.MeshLambertMaterial({color:c}),THREE});
function applyChapter(){
 const c=chap();
 if(c.id==='drain')ines.wait(23.5,-56.3,0);else ines.hide();
 P.done={};P.busy=null;P.bay=null;story.nico.userData.near=false;started=null;chapterOver=false;sayQ=[];sayNow=null;
 callBox.visible=c.id==='chapel';heardBox=false;filmTime=0;
 zones[c.zone].reset?.();enterZone(c.zone);for(const w of wards)w.used=0;
 inter.length=0;
 for(const o of allItems){
  const live=(!proto||o.only?.includes('bus')||o.kind==='ward')&&o.zone===c.zone&&!(o.kind==='tape'&&P.tapes.includes(o.id))&&(o.only?o.only.includes(c.id):
   o.zone==='farm'||!['obj','use'].includes(o.kind)||c.goals.some(g=>g.id===o.id||g.item===o.id||g.ids?.includes(o.id)||g.choices?.[o.id]));
  o.on=true;o.mesh.visible=live||o.kind==='use';
  if(live)inter.push(o);
 }
 for(const o of inter)if((o.kind==='obj'||o.kind==='padkey')&&goalAt(o.id)){o.on=false;o.mesh.visible=false}
 Z.setPower?.(true);
 place(spawnPoint(c));C.g.visible=false;
 Object.assign(C,{state:'wait',timer:Infinity});
 updObj();
}
// Chapter select: every chapter up to the furthest one reached, with the tapes found so far.
const chapterMenu=$('chapterMenu');
// Developer mode opens every chapter and can skip its opening scene. Turn it
// on with ?dev=1 or five quick taps on the title (?dev=0 or five more turn it
// off). It is remembered on this device and changes nothing else in a run.
const devQuery=new URLSearchParams(location.search).get('dev');
if(devQuery!=null)store('dev',devQuery==='1');
let devMode=stored('dev',false);
function showDev(){
 document.body.classList.toggle('dev',devMode);
 $('devBadge').hidden=!devMode;$('devIntro').hidden=!devMode;
}
{let taps=[];$('start').querySelector('h1').addEventListener('pointerup',()=>{
 const now=performance.now();taps=taps.filter(t=>now-t<2500);taps.push(now);
 if(taps.length<5)return;taps=[];devMode=!devMode;store('dev',devMode);showDev();showChapters()
})}
function showChapters(){$('chapters').hidden=!(devMode||stored('chapter',0)>0)}
$('chapters').onclick=()=>{
 const furthest=devMode?CAMPAIGN.length:stored('chapter',0);
 $('chapterList').replaceChildren(...CAMPAIGN.flatMap((c,i)=>c.archive&&!devMode?[]:[c]).map(c=>{const i=CAMPAIGN.indexOf(c);
  const li=document.createElement('li'),b=document.createElement('button'),label=document.createElement('span'),arm=document.createElement('span');
  b.className='campaignEntry';label.textContent=(devMode?(i+1)+'. ':'')+(c.archive?tr('Archivo')+' · ':'')+storyTitle(c);arm.textContent=tr('Pulsa otra vez: borra la partida');arm.hidden=true;b.append(label,arm);b.disabled=i>furthest;
  b.onclick=()=>{if(!modelsReady())return;if(savedRun()&&!secondPress(b))return;chapterMenu.close();for(const id of ['pause','over','win'])$(id).classList.add('hide');newRun();startChapter(i,'start');
   if(devMode&&$('devSkip').checked)while(cut)endCut()};
  li.append(b);return li}),
  ...(devMode?STORY.prototypes.map(c=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=tr('Autobús 12')+' · '+tr(c.title);
   b.onclick=()=>{if(!modelsReady())return;chapterMenu.close();for(const id of ['pause','over','win'])$(id).classList.add('hide');storyBus=false;startProto('start')};li.append(b);return li}):[]),
  ...(devMode?[(()=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=tr('Prueba de huida');
   b.onclick=()=>{if(!modelsReady())return;chapterMenu.close();for(const id of ['pause','over','win'])$(id).classList.add('hide');startLab('start')};li.append(b);return li})()]:[]));
 chapterMenu.showModal();
};
showDev();showChapters();
// A saved run is usable only in the current format (v2: places, not indexes), for a chapter that still exists, with
// checkpoints cpRestore can place: an older or damaged save offers no Continue.
const cpUsable=cp=>Array.isArray(cp?.pos)&&cp.pos.length===3&&cp.pos.every(Number.isFinite)&&Number.isFinite(cp.t)&&Number.isFinite(cp.bat);
// A save from the old story (an archived chapter, or a goal the last night no longer has) offers no Continue:
// Play starts the new story instead of dropping the player back into the old one.
function savedRun(){const r=stored('run',null),c=r?.v===2&&CAMPAIGN[chapterIndex(r.ch)];
 return c&&!c.archive&&(r.cp.g==null||c.goals.some(g=>g.id===r.cp.g))&&cpUsable(r.cp)&&cpUsable(r.start)?r:null}
function showContinue(){const r=savedRun(),c=r&&CAMPAIGN[chapterIndex(r.ch)];$('continue').hidden=!c;
 if(c)$('continueAt').textContent=storyTitle(c);
 showModelState()}
$('continue').onclick=()=>{const r=savedRun();if(!r||!modelsReady())return;tapeRun=r;CH=chapterIndex(r.ch);cpRestore(r.cp,'start')};
// Menú principal: the run stays at its last checkpoint; Continuar picks it up.
function toTitle(){
 leaveProto();
 for(const id of ['pause','over','win'])$(id).classList.add('hide');disarmAll();
 S.running=S.started=false;stopThreat();AC?.suspend();clearInput();
 clearHud();   // no message or caption left over the title
 $('hud').hidden=true;$('tc').classList.remove('on');document.exitPointerLock?.();
 showChapters();showContinue();$('start').classList.remove('hide');focusTitle();
}
// Every menu opens with its first button focused (T7 rule 5): Continuar when a run is saved, else Jugar.
function focusTitle(){const c=$('continue');(!c.hidden&&!c.disabled?c:playButton).focus({preventScroll:true})}
for(const b of document.querySelectorAll('.toTitle'))b.onclick=toTitle;
for(const b of document.querySelectorAll('.pickChapter'))b.onclick=$('chapters').onclick;
// Restart throws away the chapter's progress, and Play or a chapter pick the saved run, so each takes a second press:
// the first swaps the button's label (its first span) for its warning (its second span), which stays until a click
// lands anywhere else or its screen closes. No timer: a warning that undid itself made the next press arm it again.
function disarm(b){const [label,arm]=b.querySelectorAll(':scope>span');label.hidden=false;arm.hidden=true}
function disarmAll(except){for(const b of document.querySelectorAll('.restart,#go,.campaignEntry'))if(b!==except)disarm(b)}
function secondPress(b){
 const [label,arm]=b.querySelectorAll(':scope>span'),armed=!arm.hidden;disarm(b);if(armed)return true;
 label.hidden=true;arm.hidden=false;return false}
document.addEventListener('click',e=>disarmAll(e.target.closest?.('button')),true);
for(const b of document.querySelectorAll('.restart'))b.onclick=()=>{
 if(!secondPress(b))return;
 const screen=b.closest('.scr').id;
 if(proto)startProto(screen);else cpRestore(tapeRun.start,screen)
};
showContinue();focusTitle();
function playAll(names,done){const [first,...rest]=names;play(first,rest.length?()=>playAll(rest,done):done)}
function afterIntro(){
 const c=chap();
 if(Z.id!==c.zone)enterZone(c.zone);
 place(spawnPoint(c));wake(c.creature||'off');resumePlay();
 card(...chapterLabel());if(c.say)narrate(c.say,4);
 advance();
 tapeRun={v:2,ch:c.id,start:{...cpSnap(),opening:true}};tapeRun.cp=tapeRun.start;cpWant=false;store('run',tapeRun);   // always: a chapter always has a checkpoint
}
const predator=createPredator({C,P,bAt,inCorn,blocked,lookoutBlocked,airObstacles,rnd,msg,fx,soundAt});
loadTapes();reset(true);applyChapter();camera.position.set(.4,1.62,75);
// Metres from the eye to what the held torch lights first, up to TORCH_NEAR: the floor under a lowered view, or the
// first collider straight ahead (a 2D ray, as blocked() reads them). Close up the torch dims, so face-first into a
// wall it no longer blows out; down a tunnel it keeps its full reach (stealth-T3-light).
const TORCH_NEAR=3;
function torchNear(){
 const fx=-Math.sin(P.yaw)||1e-9,fz=-Math.cos(P.yaw)||1e-9,x=P.pos.x,z=P.pos.z,down=.245-P.pitch;let t=down>.05?P.eye/Math.sin(Math.min(down,1.5)):TORCH_NEAR;
 for(const c of cols){if(c.low)continue;const a=(c.x0-x)/fx,b=(c.x1-x)/fx,u=(c.z0-z)/fz,v=(c.z1-z)/fz,n=Math.max(Math.min(a,b),Math.min(u,v));
  if(n>=0&&n<t&&n<=Math.min(Math.max(a,b),Math.max(u,v)))t=n}
 return t}
// Storm, lights and props keep moving during cutscenes too.
const dayMist=new THREE.Color(.38,.34,.30),daySky=new THREE.Color(0xffedcc),daySun=new THREE.Color(0xffdc99),dayBounce=new THREE.Color(0x634a37);let duskWas=0;
function world(dt,T){
 story.blink?.(S.t+(cut?cut.clock:0));
 if(C.g.visible)C.detail(camera.position,cut||P.dead||P.zoom?0:TOUCH?16:26);
 if(S.running&&objT>0&&(objT-=dt)<=0)$('obj').classList.remove('on');
 const range=P.nv?91:63;
 if(Z.farm){
 // it flushes them as it passes: an omen
 // A bird sees the flight path a fraction before it reaches the roof.
 // This cue only uses the hunter's motion, never a hidden player's location.
 let omen=null;
 if(!cut&&Z.farm&&C.state!=='wait'&&(C.g.visible||C.firstPass)){
  omen=C.pos;
  if(C.fly&&C.y>2.5){
   const yaw=C.firstPass&&C.state==='flyby'?C.passYaw+Math.PI:C.yaw;
   omen=flightLead.set(C.pos.x+7*Math.sin(yaw),C.y,C.pos.z+7*Math.cos(yaw))
  }
 }
 crows.update(dt,cut||P.dead||P.won?null:P,S.t,omen);
 const steady=$('steady').checked||reduced.matches;
 const flash=farm.update(S.t+cineOffset+(cut?cut.clock:0),steady);
 moon.intensity=NIGHT_MOON+flash*1.65;
 farm.dawn.value=+dawn;
 if(dawn){scene.fog.color.setRGB(.36,.33,.32);moon.intensity=1.25}
 else scene.fog.color.setRGB(.125+flash*.11,.18+flash*.11,.21+flash*.11);
 // Late light belongs only to the opening drive. The ditch hands back the night.
 const dusk=cut?.name==='prologue'?1-.56*THREE.MathUtils.smoothstep(cut.clock,5,cut.duration):
  cut?.name==='chapelSighting'?.44*(1-THREE.MathUtils.smoothstep(cut.clock,0,15.5)):0;
 if(dusk){
  farm.dawn.value=dusk;
  scene.fog.color.lerp(dayMist,dusk);scene.fog.density=.032-.014*dusk;
  amb.color.setHex(NIGHT_SKY).lerp(daySky,dusk);amb.groundColor.setHex(NIGHT_GROUND).lerp(dayBounce,dusk);amb.intensity=NIGHT_AMB+1.15*dusk;
  moon.color.setHex(0xa2d7f0).lerp(daySun,dusk);moon.intensity+=.97*dusk
 }
 // When the golden opening hands back the night, hand back the night's key and fill too.
 else if(duskWas){amb.color.setHex(NIGHT_SKY);amb.groundColor.setHex(NIGHT_GROUND);moon.color.setHex(0xa2d7f0);if(!P.nv)amb.intensity=Z.ambient?.intensity??NIGHT_AMB}
 duskWas=dusk;
 updateHollow(S.t,S.running&&!cut&&!P.dead&&!P.won,steady,fieldSound,story.watcher);
 echoes.lights(S.t,steady);
 updatePlaces(S.t,camera.position,steady,S.running&&!cut&&!P.dead&&!P.won,echoes.monitor);
 updateRooms(S.t,camera.position,steady,S.running&&!cut&&!P.dead&&!P.won,fieldSound);
 updateCrops();grass.update(S.t+cineOffset);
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
 moon.position.set(camera.position.x+13,38,camera.position.z-69);moon.target.position.set(camera.position.x,0,camera.position.z);
 if(cinematic){
  const light=cut?.name==='prologue'?1-.46*THREE.MathUtils.smoothstep(cut.clock,6,cut.duration):
   cut?.name==='chapelSighting'?.54*(1-THREE.MathUtils.smoothstep(cut.clock,0,10)):0;
  farm.sunset(light,amb,moon)
 }
 candle.intensity=1+Math.sin(T*13)*.12+Math.random()*.15;lantern.intensity=.65+Math.sin(T*7)*.08+(Math.random()<.02?-.5:0);
 if(!cut)head.intensity=P.dead?.13:Math.random()<.015?.4:3;
 // Nico waits in the truck with the hazards on through Chapter 1.
 if(!cut)for(const h of hazards)h.visible=chap().id==='chapel'&&T%1<.5;
 }else{
  Z.update?.(dt,S.t+(cut?cut.clock:0),camera.position,cinematic&&!cut&&P.nv&&P.zoom&&P.bat>0);
  if(Z.id==='crypt'&&!proto){if(P.done?.gate&&ines.mode==='wait')ines.follow();ines.update(dt,P.pos,{crouched:P.crouch,hidden:!!P.hidden})}
  // The church bell across the street swings through Chapter 7.
  if(Z.bell&&chap().id==='bell'&&!cut){Z.bell.rotation.z=.55*Math.sin(S.t*2.3);if(Math.floor(S.t/2.73)!==Math.floor((S.t-dt)/2.73))fx('toll',.3)}
 }
 for(const o of inter){
  if(o.kind==='ward'||o.kind==='obj')o.mesh.visible=o.on&&o.pos.distanceToSquared(camera.position)<range*range;
 }
 if(!cut)beam.intensity=P.dead?.12:P.hidden||!lampLit()?0:P.got.torch||P.got.linterna?1.5:.55;
 // Omen: the camera light stutters when it is close, before you can see it.
 if(!cut&&beam.intensity>0&&C.g.visible&&C.state!=='wait'&&!$('steady').checked&&!reduced.matches){
  const near=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
  if(near<20&&Math.random()<.22*(1-near/20))beam.intensity*=rnd(.05,.4);
 }
 torchBeam.intensity=cut||P.dead||!beam.intensity||!(P.got.torch||P.got.linterna)?0:TORCH*clamp((torchNear()/TORCH_NEAR)**2,.12,1);
 for(const o of inter)if(['bat','obj','tape','bottle','padkey'].includes(o.kind)&&o.mesh.children)o.mesh.traverse(m=>{if(m.name==="pickup")m.material.opacity=.48+.29*Math.sin(T*3);else if(m.material?.emissive&&m.material.emissive.getHex())m.material.emissiveIntensity=.16+Math.sin(T*3)*.11});
 if(subT>0){subT-=dt;if(subT<=0)$('sub').classList.remove('on')}
 else if(subT>-1&&(subT-=dt)<=-.7&&!$('sub').classList.contains('on')){subT=-1;$('sub').textContent=''}   // a read caption leaves the page once faded
}
function frame(){requestAnimationFrame(frame);const real=clock.getDelta(),dt=Math.min(real,.05),T=clock.elapsedTime;
 timing.record(real,S.running&&!cut&&!P.dead&&!P.won&&!document.hidden);
 if(cut){if(cut.name==='dispatch12')coachDir.tick(dt);tickCut(dt);world(dt,T);renderer.render(scene,camera);return}
 if(!S.running||!$('over').classList.contains('hide'))return;
 if(S.running&&!P.dead&&!P.won){S.t+=dt;pUpdate(dt);chase.update(dt);followSteps(dt);if(P.dead)return;if(!Z.farm)reveal();
  if(proto)coachTick(dt);else cUpdate(dt)
  if(P.dead)return;updateThrows(dt);stepGoals(dt);updateGuide(dt);
  if(P.sprint&&P.zoom)cameraMode(true,false);
  if(!P.dead)drainCamera(dt);
  focus=pick();
  if(chap().id==='chapel')updateChapelRoad(dt);
  if(proto||chap().id==='chapel')showTrail();
  if(P.busy){const b=P.busy;if(focus!==b.o||P.hidden||!keys.KeyE||P.walk){P.busy=null;msg(current()?.siege&&C.left?.id===b.id&&S.t-C.left.t<SIEGE.hold?'Aguantó. Se fue a otra.':HALF,C.left?.id===b.id?2:1)}else if((b.left-=Math.min(real,HOLD_STEP))<=0)useGoal(b.id)}   // a hold runs on the wall clock (slow frames do not stretch it), a stall adds at most HOLD_STEP; a siege brace begun as it moved on and let go: it held
  const pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
  let p='';
  if(P.hidden){const want=C.sawHide?'Te vio entrar':C.check===P.hidden?'Viene a revisar aquí':gone()?'A salvo':pd<GONE_FAR||C.closing>NEAR_V?'Está cerca':'Sigue rondando',r=HIDE_RANK.indexOf(want),was=HIDE_RANK.indexOf(hideTag);
   hideLow=r<was?hideLow+dt:0;hideT+=dt;   // it never flickers: a calmer line waits HIDE_HOLD s of wanting it, a closer one HIDE_HOLD s since the last change (at once out of "A salvo")
   if(want!==hideTag&&(r<0||was<0||was===0||(r>was?hideT:hideLow)>=HIDE_HOLD)){hideTag=want;hideLow=hideT=0}
   p=keyTag('E')+tr('Salir')+' · '+tr(hideTag)}
  else if(hideTag='',P.busy){const k=Math.min(10,Math.round((1-P.busy.left/P.busy.hold)*10));p=labelOf(P.busy.o)+' '+'▮'.repeat(k)+'▯'.repeat(10-k)}
  else if(chase.nearDrop())p=keyTag('E')+tr(chase.nearDrop().label);
  else if(chase.canVault())p=keyTag('Space')+tr('Saltar');
  else if(focus)p=keyTag('E',holdOf(focus))+labelOf(focus);
  else if(atGap(2.5))p=P.crouch?tr('Pasa por debajo'):keyTag('C')+tr('Agáchate para pasar');
  if($('prompt').textContent!==p)$('prompt').textContent=p;
  if($('tbE').classList.contains('act')!==!!P.busy)$('tbE').classList.toggle('act',!!P.busy);
  const danger=C.state==='hunt'?1:C.state==='wait'?0:Math.max(C.aware,clamp(1-pd/22,0,1));
  const va=Math.round((C.state==='hunt'?1:C.aware)*20)/20;if(va!==vigA){vigA=va;$('vig').style.setProperty('--aware',va)}
  const stress=Math.max(P.fear,danger*.76);
  encounters.tick(dt);if(P.dead)return;
  if(!proto&&Z.farm&&S.running&&!cut&&!encounters.active)echoes.step(S.t,dt,stress,!!current()?.siege,$('steady').checked||reduced.matches,chap().id);
  hb-=dt;if(stress>.15&&hb<0){heart(.29+stress*.63);hb=1.13-stress*.61}
  // Mute ambience at the output. Skipping the random draws would change the hunter’s next move.
  const ambience=hushed()?0:1;
  crick-=dt;if(crick<0){crick=rnd(3,9);const calm=C.state==='wait'||pd>30;if(calm&&!P.hidden)fx('crickets',Z.farm&&!bAt(P.pos)?.056*ambience:0,{rate:rnd(.94,1.05),length:1.6})}
  // False alarms: now and then a wingbeat or a rustle in the corn from somewhere around you, while it is far away.
  if(!Z.farm)phantom=Math.max(phantom,1);   // false alarms belong to the farm
  phantom-=dt;if(phantom<0){phantom=rnd(25,60);if(!proto&&C.state!=='hunt'&&C.state!=='wait'&&pd>35&&!P.hidden){const a=rnd(0,6.28),pan=panAt(new THREE.Vector3(P.pos.x+Math.cos(a)*18,0,P.pos.z+Math.sin(a)*18));if(Math.random()<.5)fx('flap',.16*ambience,{rate:.68,pan});else for(let i=0;i<2;i++)fx('grass'+(Math.random()*3|0),.22*ambience,{rate:.7,delay:i*.42,pan})}}
  if(danger>.3&&!P.hidden&&!$('steady').checked){camera.position.x+=rnd(-1,1)*.012*danger;camera.position.y+=rnd(-1,1)*.012*danger}
  put($('stamfill').style,'width',Math.round(P.stam*100)+'%');put($('stam').style,'opacity',P.stam<.99?'1':'0')}
 else if(P.dead){
  S.deadT+=dt;
  const still=$('steady').checked||reduced.matches;
  if(S.deadT<1.85){
   // Hold the face in frame as the creature snatches the camera.
   const reach=THREE.MathUtils.smoothstep(S.deadT,.14,.6);
   const lunge=still?0:reach;
   C.g.position.copy(C.pos);C.g.rotation.set(0,C.yaw,0);
   if(!still&&deathAt==='swoop')C.g.position.y=1.06*(1-reach);
   C.tor.position.set(0,1.12,0);C.tor.rotation.set(.24+.29*lunge,0,0);
   const tilt=deathAt==='gaze'?.58:-.18;
   C.head.rotation.set(.209-.423*lunge,0,still?0:tilt*(1-reach)+.07*reach);
   for(const side of ['L','R']){
    const sign=side==='L'?-1:1,wing=C['w'+side];
    wing.scale.setScalar(stowK(Math.max(C.wingOut||0,THREE.MathUtils.clamp(S.deadT*1.4,0,1))));wing.rotation.set(0,0,sign*(.27-.2*lunge));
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
  if(S.deadT>6.55&&$('over').classList.contains('hide')){
   document.exitPointerLock?.();
   const m=campaignT/60|0,s=campaignT%60|0;
   $('overT').textContent=`● ${tr('SEÑAL PERDIDA')} · ${m}:${String(s).padStart(2,'0')}`;
   $('over').classList.remove('hide');
   const line=OVER_LINES[deathAt]||OVER_LINES.field;
   $('overLine').textContent=tr(line);dialogue?.play(line,language.current);
   $('overCp').textContent=proto?storyTitle(proto):tr('La cinta vuelve a: «{goal}»').replace('{goal}',tr(chap().goals.find(g=>g.id===tapeRun?.cp.g)?.text||''));$('retry').focus({preventScroll:true})}}

 if(!P.dead){
  camera.rotation.set(P.pitch,P.yaw,0);
  if(!P.hidden&&!$('steady').checked&&!reduced.matches){camera.rotation.x+=neck.pitch;camera.rotation.z+=neck.roll}
  if(P.hidden?.anim&&P.hidden.startEye&&!$('steady').checked&&!reduced.matches){
   const w=P.hidden,t=THREE.MathUtils.smoothstep(1-w.anim/.92,.3,.81);
   camera.rotation.set(w.startPitch*(1-t)+P.pitch*t-.125*Math.sin(t*Math.PI),
    lerpA(w.startYaw,P.yaw,t),.073*Math.sin(t*Math.PI));
  }
  camera.updateMatrixWorld();
  hands.update(dt,$('steady').checked||reduced.matches);
  // The camcorder in her hands takes the light around her: the zone's ambient, darker under a roof, brighter in the torch or near a lit lamp.
  hands.light(amb.intensity/NIGHT_AMB*(Z.ceilingAt?.(P.pos.x,P.pos.z)<9?.55:1)+(torchBeam.intensity?.35:0)+(Z.lights?.some(l=>l.intensity>0&&l.position.distanceToSquared(camera.position)<l.distance*l.distance*.25)?.5:0));
 }
 if(P.dead&&S.deadT>=1.85){
  renderer.render(capture.stage,capture.lens);
  return;
 }
 updateTape(dt);
 world(dt,T);
 if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').style.opacity=0}
 put($('dot').style,'visibility',(T%1.2)<.7?'visible':'hidden');
 const stamp=Math.floor(campaignT)+dstr;
 if(stamp!==lastStamp){
 lastStamp=stamp;$('counter').textContent=timecode(campaignT);
 const gt=(23*3600+47*60+campaignT)%86400,hh=gt/3600|0,mm=(gt%3600)/60|0,ss=gt%60|0;$('ts').innerHTML=`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}<br>${dstr}`;
 }
 put($('batfill').style,'width',Math.round(P.bat*100)+'%');put($('batfill').style,'backgroundColor',P.bat<.2?'var(--rec)':'white');
 if(P.raised&&!ncv.hidden&&T-grainTime>=1/24){grainTime=T;nctx.setTransform(1,0,0,1,-Math.random()*256,-Math.random()*256);nctx.fillStyle=grains[Math.random()*3|0];nctx.fillRect(0,0,ncv.width+256,ncv.height+256)}
 const seen=encounters.draw()||glimpse();
 renderer.render(scene,camera);
 if(seen){C.g.visible=false;C.g.scale.setScalar(creatureScale)}
 if(!P.dead&&!P.broken)hands.render()}
frame();
}
