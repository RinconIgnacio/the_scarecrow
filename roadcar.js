// Lucía's pickup for the road opening: the visible truck, cabin and driver camera,
// all mounted on the physics body from driving.js. Rendering never moves the body;
// it only reads the interpolated state (docs/ROAD_OPENING_RESET.md §3).
// Body: assets/pickup.glb (Mint, CC0), rescaled to period proportions, wheels cut
// from the mesh so they turn, steer and ride the suspension. Cabin: original, built here.
(function(root){
'use strict';
// Model-space wheel centres (pickup.glb units) and the body's non-uniform scale.
const MODEL={scale:[2.45,2.2,2.65],wheelY:-.297,wheelZ:[-.529,.601],wheelX:.31,wheelR:.178,offsetY:.318};
// Cabin layout in body coordinates (metres; origin at the centre of mass, -z forward).
const CAB={eye:[-.40,.83,-.02],wheel:[-.40,.50,-.52],wheelTilt:.85,wheelR:.205,floor:-.2,dashZ:-.9,dashY:.58,
 roof:1.13,back:.27,side:.8,glassZ:-1.13};
// The sedan (CGTrader "Lada 1200" body, exported from its .blend): uniform scale to 4.07 m,
// model front is +z. Body origin sits at the centre of mass: model (cx, oy, cz) after the half turn.
const LADA_MODEL={url:'assets/lada.glb',scale:1.5158,cx:-.056,oy:-.5145,cz:1.2955};
// Lada cabin, left-hand drive, measured on the model (body coordinates, -z forward).
const CAB_LADA={eye:[-.36,.6,.12],wheel:[-.36,.31,-.3],wheelTilt:.42,wheelR:.195,floor:-.32,dashZ:-.6,dashY:.33,
 roof:.76,back:.55,side:.68,glassZ:-.74};
function createCar(THREE,{scene,world,camera,mobile=false,reduced=false,kind='pickup'}){
 const V=THREE.Vector3,Q=THREE.Quaternion;
 const SEDAN=kind==='lada';
 const vehicle=Driving.createVehicle(SEDAN?Driving.LADA:Driving.PICKUP);
 const spec=vehicle.spec,st=vehicle.state;
 const root=new THREE.Group();scene.add(root);
 const shell=new THREE.Group();root.add(shell);          // exterior body
 const cabin=new THREE.Group();root.add(cabin);          // interior
 const wheelGroups=st.wheels.map(()=>{const g=new THREE.Group(),spin=new THREE.Group();g.add(spin);root.add(g);return {g,spin}});
 const loader=new THREE.GLTFLoader();
 // ---------- exterior: cut wheels out of the single Mint mesh ----------
 function subset(geo,tris,center){
  const src=geo.index?geo.index.array:null,out=new THREE.BufferGeometry();
  for(const name of Object.keys(geo.attributes)){
   const a=geo.attributes[name],k=a.itemSize,arr=new Float32Array(tris.length*3*k);
   let o=0;for(const t of tris)for(let v=0;v<3;v++){const i=src?src[t*3+v]:t*3+v;for(let c=0;c<k;c++)arr[o++]=a.array[i*k+c]}
   out.setAttribute(name,new THREE.BufferAttribute(arr,k))
  }
  if(center){const p=out.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)-center[0],p.getY(i)-center[1],p.getZ(i)-center[2])}
  return out
 }
 const ready=SEDAN?loadSedan():new Promise(res=>loader.load('assets/pickup.glb',g=>{
  let mesh=null;g.scene.traverse(o=>{if(o.isMesh)mesh=o});
  const geo=mesh.geometry,pos=geo.attributes.position,idx=geo.index.array,triCount=idx.length/3;
  const body=[],wheels=[[],[],[],[]],c=new V();
  for(let t=0;t<triCount;t++){
   c.set(0,0,0);for(let v=0;v<3;v++){const i=idx[t*3+v];c.x+=pos.getX(i)/3;c.y+=pos.getY(i)/3;c.z+=pos.getZ(i)/3}
   let w=-1;
   if(Math.abs(c.x)>.212)for(let k=0;k<2;k++)if(Math.hypot(c.y-MODEL.wheelY,c.z-MODEL.wheelZ[k])<MODEL.wheelR)w=k*2+(c.x>0?1:0);
   // The bed is filled with a hay load (model -z is the rear): drop it, keep the stake rails.
   const bale=c.z<-.07&&c.z>-.89&&c.y>-.03&&Math.abs(c.x)<.336;
   if(w>=0)wheels[w].push(t);else if(!bale)body.push(t)
  }
  const mat=mesh.material;mat.envMapIntensity=.9;
  const bodyMesh=new THREE.Mesh(subset(geo,body),mat);bodyMesh.castShadow=bodyMesh.receiveShadow=true;
  bodyMesh.scale.set(...MODEL.scale);bodyMesh.position.y=MODEL.offsetY;bodyMesh.rotation.y=Math.PI;shell.add(bodyMesh);   // model faces +z
  // The model's bed is a solid hay load with no floor under it: build a planked floor and a little cargo.
  {const bx=.352*MODEL.scale[0],z0=.07*MODEL.scale[2],z1=.89*MODEL.scale[2],fy=-.025*MODEL.scale[1]+MODEL.offsetY;
   const bt=new THREE.TextureLoader().load('assets/boards.webp');bt.encoding=THREE.sRGBEncoding;bt.wrapS=bt.wrapT=THREE.RepeatWrapping;bt.repeat.set(1.2,2.2);bt.rotation=Math.PI/2;
   const bn=new THREE.TextureLoader().load('assets/boards-n.webp');bn.wrapS=bn.wrapT=THREE.RepeatWrapping;bn.repeat.copy(bt.repeat);bn.rotation=bt.rotation;
   const floor=new THREE.Mesh(new THREE.BoxGeometry(bx*2,.035,z1-z0),new THREE.MeshStandardMaterial({map:bt,normalMap:bn,color:0x9a8a74,roughness:.88}));
   floor.position.set(0,fy-.018,(z0+z1)/2);floor.castShadow=floor.receiveShadow=true;shell.add(floor);
   // painted steel bedsides up to the stake pockets
   const paint=new THREE.MeshStandardMaterial({color:0x51708c,roughness:.55,metalness:.3});
   for(const sx of [-1,1]){const w=new THREE.Mesh(new THREE.BoxGeometry(.03,.2,z1-z0),paint);w.position.set(sx*(bx-.012),fy+.08,(z0+z1)/2);w.castShadow=w.receiveShadow=true;shell.add(w)}
   // steel runners under the planks, seen from behind
   for(const x of [-.5,0,.5]){const r=new THREE.Mesh(new THREE.BoxGeometry(.05,.06,z1-z0),new THREE.MeshStandardMaterial({color:0x2c2a28,roughness:.7,metalness:.4}));r.position.set(x*bx,fy-.065,(z0+z1)/2);shell.add(r)}
   // a worn spare tyre lying flat and a folded tarp
   const tyre=new THREE.Mesh(new THREE.TorusGeometry(.27,.1,10,28),new THREE.MeshStandardMaterial({color:0x1d1c1b,roughness:.9}));
   tyre.rotation.x=Math.PI/2;tyre.position.set(-.32,fy+.1,z1-.45);tyre.castShadow=true;shell.add(tyre);
   const tarp=new THREE.Mesh(new THREE.BoxGeometry(.7,.09,.5,6,1,4),new THREE.MeshStandardMaterial({color:0x4d5236,roughness:.95}));
   {const p=tarp.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setY(i,p.getY(i)+(Math.sin(p.getX(i)*9)+Math.cos(p.getZ(i)*11))*.012);tarp.geometry.computeVertexNormals()}
   tarp.position.set(.3,fy+.045,z0+.5);tarp.rotation.y=.15;tarp.castShadow=true;shell.add(tarp)}
  const ws=(spec.radius/ (MODEL.wheelR*.95));
  wheels.forEach((tris,i)=>{
   const k=i>>1,center=[(i&1?1:-1)*MODEL.wheelX,MODEL.wheelY,MODEL.wheelZ[k]];
   // body coordinates of this model wheel after the half turn
   const bx=-center[0]*MODEL.scale[0],bz=-center[2]*MODEL.scale[2];
   let best=0;st.wheels.forEach((w,j)=>{if(Math.hypot(w.x-bx,w.z-bz)<Math.hypot(st.wheels[best].x-bx,st.wheels[best].z-bz))best=j});
   const m=new THREE.Mesh(subset(geo,tris,center),mat);m.castShadow=true;m.scale.setScalar(ws*.98);m.rotation.y=Math.PI;
   wheelGroups[best].spin.add(m)
  });
  res()
 }));
 // ---------- exterior: the sedan, a multi-part model with its own wheels ----------
 function loadSedan(){return new Promise(res=>loader.load(LADA_MODEL.url,g=>{
  const L=LADA_MODEL,m=g.scene;m.scale.setScalar(L.scale);m.rotation.y=Math.PI;m.position.set(L.cx,L.oy,L.cz);shell.add(m);
  // Procedural Blender materials do not survive glTF: give seats, trim plastic, chrome, rubber and glass real ones.
  const fabric=new THREE.MeshStandardMaterial({color:0x6d675e,map:seatTex,roughness:.92});
  const plastic=new THREE.MeshStandardMaterial({color:0x1c1b1a,roughness:.62,map:vinylTex});
  const headGlass=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.08,transparent:true,opacity:.35,depthWrite:false});
  m.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const n=o.material.name||'';
   if(n==='Headlight_Glass'){o.material=headGlass;o.castShadow=false}
   else if(/Glass/.test(n)){o.material=glass;o.castShadow=false;o.renderOrder=2}
   else if(/Fabric/.test(n))o.material=fabric;
   else if(/Plastic/.test(n))o.material=plastic;
   else if(/Procideral metal|Exhaust/.test(n))o.material=chrome;
   else if(/rubber|Rubber|bottom|Brake/i.test(n))o.material=rubber;
   else o.material.envMapIntensity=.85});
  // Wheels: move each wheel node into its physics wheel's spin group, centred on the hub.
  const keep={p:root.position.clone(),q:root.quaternion.clone()};root.position.set(0,0,0);root.quaternion.identity();
  for(const w of wheelGroups){w.g.position.set(0,0,0);w.g.rotation.set(0,0,0);w.spin.rotation.set(0,0,0)}
  root.updateMatrixWorld(true);
  const wheelNodes=[];m.traverse(o=>{const k=(o.name||'').replace(/[^a-z]/gi,'');if(/wheel(Bk|Ft)(L|R)$/i.test(k)&&!wheelNodes.some(n=>n===o.parent))wheelNodes.push(o)});
  for(const node of wheelNodes){const box=new THREE.Box3().setFromObject(node),c=box.getCenter(new V());
   let best=0;st.wheels.forEach((w,j)=>{if(Math.hypot(w.x-c.x,w.z-c.z)<Math.hypot(st.wheels[best].x-c.x,st.wheels[best].z-c.z))best=j});
   const sp=wheelGroups[best].spin;sp.updateMatrixWorld(true);sp.attach(node);node.position.sub(c);
   node.traverse(o=>{if(o.isMesh)o.castShadow=true})}
  root.position.copy(keep.p);root.quaternion.copy(keep.q);
  sedanReady=wheelNodes.length;res()
 },undefined,e=>{console.warn('sedan model failed',e);res()}))}
 let sedanReady=0;
 // ---------- cabin ----------
 const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t};
 const grain=(g,w,h,base,amp,seed=1)=>{g.fillStyle=base;g.fillRect(0,0,w,h);let s=seed;const r=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<w*h/6;i++){const v=(r()-.5)*amp;g.fillStyle=v>0?`rgba(255,255,255,${v})`:`rgba(0,0,0,${-v})`;g.fillRect(r()*w,r()*h,1+r()*2,1)}};
 const vinylTex=tex(256,256,(g,w,h)=>grain(g,w,h,'#2a2622',.09,3));vinylTex.wrapS=vinylTex.wrapT=THREE.RepeatWrapping;vinylTex.repeat.set(3,3);
 const paintIn=new THREE.MeshStandardMaterial({color:0x6f8ea6,roughness:.45,metalness:.25});         // body colour painted inside
 const vinyl=new THREE.MeshStandardMaterial({color:0x8a8178,map:vinylTex,roughness:.72});
 const dashMat=new THREE.MeshStandardMaterial({color:SEDAN?0x242321:0x6c8aa2,roughness:.5,metalness:.2});
 const black=new THREE.MeshStandardMaterial({color:0x151515,roughness:.55});
 const chrome=new THREE.MeshStandardMaterial({color:0xcfd3d6,roughness:.18,metalness:1});
 const rubber=new THREE.MeshStandardMaterial({color:0x1b1a19,roughness:.85});
 const liner=new THREE.MeshStandardMaterial({color:0xb8ae99,roughness:.95,map:tex(256,256,(g,w,h)=>{grain(g,w,h,'#bdb39d',.05,7);g.strokeStyle='rgba(0,0,0,.07)';for(let x=0;x<w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}})});
 const seatTex=tex(512,256,(g,w,h)=>{grain(g,w,h,'#6a3b2b',.08,11);for(let x=0;x<w;x+=42){const gr=g.createLinearGradient(x,0,x+42,0);gr.addColorStop(0,'rgba(0,0,0,.35)');gr.addColorStop(.15,'rgba(255,255,255,.08)');gr.addColorStop(.85,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=gr;g.fillRect(x,0,42,h)}});
 const seatMat=new THREE.MeshStandardMaterial({map:seatTex,roughness:.6});
 const glass=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.05,transmission:0,transparent:true,opacity:.09,envMapIntensity:1.2,depthWrite:false,side:THREE.DoubleSide});
 // Sun-baked dust on the windscreen: dense at the base and edges, wiper arcs cleaner.
 const dustTex=tex(512,256,(g,w,h)=>{g.clearRect(0,0,w,h);
  for(let i=0;i<9000;i++){const x=Math.random()*w,y=Math.random()*h;const cx=(x<w/2?w*.27:w*.73),arc=Math.hypot((x-cx)/1.1,(y-h*1.05))/(h*.95);
   const a=(.02+.06*Math.pow(y/h,2)+(arc<1&&arc>.25?-.03:.03)+.05*Math.pow(Math.abs(x/w-.5)*2,3));if(a<=0)continue;g.fillStyle=`rgba(196,180,150,${a})`;g.fillRect(x,y,1.5,1.5)}
  for(let i=0;i<25;i++){g.fillStyle='rgba(60,50,40,.25)';const x=Math.random()*w,y=Math.random()*h*.8;g.beginPath();g.arc(x,y,1+Math.random()*1.5,0,7);g.fill()}});
 const dust=new THREE.MeshBasicMaterial({map:dustTex,transparent:true,depthWrite:false,opacity:.8});
 const add=(geo,m,x,y,z,rx=0,ry=0,rz=0,parent=cabin)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);o.castShadow=false;o.receiveShadow=true;return o};
 // Rounded slab: extruded rounded rectangle, for panels that should not read as boxes.
 function slab(w,h,d,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:Math.min(.012,d/3),bevelSize:Math.min(.012,r),bevelSegments:3,curveSegments:6});g.translate(0,0,-d/2);g.computeVertexNormals();return g}
 const C=SEDAN?CAB_LADA:CAB;
 // Dashboard: painted steel swept back under the windscreen, a short lip over the
 // gauges, no padding (a 1960s half-ton). Its driver-side face sits at z = C.dashZ.
 const FACE=C.dashZ+.002;
 {const prof=new THREE.Shape();prof.moveTo(0,0);prof.lineTo(.07,-.02);prof.lineTo(.3,.12);prof.lineTo(.3,.19);prof.lineTo(.05,.2);prof.quadraticCurveTo(-.03,.2,-.02,.16);prof.lineTo(0,0);
  const g=new THREE.ExtrudeGeometry(prof,{depth:C.side*2-.05,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2,curveSegments:8});
  g.rotateY(Math.PI/2);g.translate(-C.side+.025,0,0);
  const dash=new THREE.Mesh(g,dashMat);dash.position.set(0,C.dashY-.2,C.dashZ);cabin.add(dash);dash.receiveShadow=true;
  // chrome trim along the lip and a strip across the face
  add(new THREE.BoxGeometry(C.side*2-.1,.006,.006),chrome,0,C.dashY-.005,FACE+.012);
  add(new THREE.BoxGeometry(C.side*2-.1,.004,.004),chrome,0,C.dashY-.15,FACE+.004);
  // glovebox door, radio with push buttons, ashtray, knobs for lights and wipers
  add(slab(.36,.12,.012,.015),dashMat,.43,C.dashY-.11,FACE+.006);
  add(new THREE.BoxGeometry(.05,.012,.006),chrome,.43,C.dashY-.07,FACE+.014);
  add(slab(.2,.065,.014,.01),chrome,.05,C.dashY-.1,FACE+.007);
  for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.016,.012,.012),black,-.012+i*.03,C.dashY-.122,FACE+.016);
  add(new THREE.PlaneGeometry(.12,.022),new THREE.MeshBasicMaterial({color:0x2a2218}),.05,C.dashY-.088,FACE+.0145);
  for(const x of [-.06,.16])add(new THREE.CylinderGeometry(.013,.013,.024,14),chrome,x,C.dashY-.1,FACE+.012,Math.PI/2);
  for(const x of [-.66,-.16])add(new THREE.CylinderGeometry(.01,.01,.03,12),black,x,C.dashY-.16,FACE+.015,Math.PI/2);
  add(slab(.1,.03,.01,.008),chrome,.05,C.dashY-.165,FACE+.006);
 }
 // Gauges: speedometer (mph), fuel and temperature, with lit needles that the physics drives.
 const gauges={};
 {const face=tex(512,256,(g,w,h)=>{g.fillStyle='#14130f';g.fillRect(0,0,w,h);
   const dial=(cx,cy,r,a0,a1,labels,big)=>{g.strokeStyle='#d9d1bd';g.fillStyle='#d9d1bd';g.lineWidth=2;
    g.beginPath();g.arc(cx,cy,r,a0,a1);g.stroke();
    labels.forEach((l,i)=>{const a=a0+(a1-a0)*i/(labels.length-1);g.lineWidth=i%2?1.5:3;
     g.beginPath();g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.lineTo(cx+Math.cos(a)*(r-(big?16:10)),cy+Math.sin(a)*(r-(big?16:10)));g.stroke();
     if(l!=='')g.font=(big?'bold 22px':'bold 16px')+' sans-serif',g.textAlign='center',g.fillText(l,cx+Math.cos(a)*(r-(big?36:24)),cy+Math.sin(a)*(r-(big?36:24))+7)})};
   dial(256,150,120,Math.PI*1.1,Math.PI*1.9,SEDAN?['0','','40','','80','','120','','160','','200']:['0','','20','','40','','60','','80','','100'],true);
   g.font='bold 15px sans-serif';g.fillText(SEDAN?'km/h':'MPH',256,200);
   dial(80,150,52,Math.PI*1.15,Math.PI*1.85,['E','','½','','F'],false);dial(432,150,52,Math.PI*1.15,Math.PI*1.85,['C','','','','H'],false);
   g.font='12px sans-serif';g.fillText('FUEL',80,190);g.fillText('TEMP',432,190);
   g.fillStyle='#57524a';g.font='11px monospace';g.fillText('0 4 7 1 2 6',256,232)});
  const pane=add(new THREE.PlaneGeometry(.30,.15),new THREE.MeshBasicMaterial({map:face,toneMapped:false,color:0x8d877c}),C.wheel[0],C.dashY-.08,FACE+.004,-.08);
  add(slab(.33,.17,.02,.05),black,C.wheel[0],C.dashY-.08,FACE-.004,-.08);
  const needle=(x,y,len,parent)=>{const g=new THREE.Group();g.position.set(x,y,.002);parent.add(g);
   const n=new THREE.Mesh(new THREE.PlaneGeometry(.004,len),new THREE.MeshBasicMaterial({color:0xe8642c,toneMapped:false}));n.position.y=len/2;g.add(n);return g};
  gauges.speed=needle(0,-.017,.075,pane);gauges.fuel=needle(-.287*.34/1,-.017,.03,pane);gauges.temp=needle(.287*.34/1,-.017,.03,pane);
  gauges.fuel.position.x=-.103;gauges.temp.position.x=.103;
  const bezel=add(new THREE.TorusGeometry(.083,.006,8,40,Math.PI*.95),chrome,0,0,.004,0,0,Math.PI*.025,pane);bezel.position.set(0,-.017,.004);
  gauges.pane=pane
 }
 // Floor, firewall, door cards, pillars, roof liner, back wall with rear window.
 add(new THREE.BoxGeometry(C.side*2,.04,1.45),rubber,0,C.floor,-.43);
 add(slab(C.side*2-.04,.34,.03,.02),paintIn,0,C.dashY-.34,C.dashZ-.04);
 if(!SEDAN)for(const s of [-1,1]){
  const door=add(slab(1.3,C.dashY-C.floor+.02,.05,.04),paintIn,s*(C.side+.02),(C.dashY+C.floor)/2,-.43,0,Math.PI/2);
  add(slab(.95,.3,.02,.03),vinyl,s*(C.side-.015),C.floor+.46,-.36,0,Math.PI/2);
  add(new THREE.BoxGeometry(.06,.04,1.35),paintIn,s*(C.side-.01),C.dashY+.02,-.43);       // sill under the window
  add(new THREE.CylinderGeometry(.01,.012,.07,8),chrome,s*(C.side-.05),C.floor+.6,-.78,Math.PI/2);  // handle
  add(new THREE.TorusGeometry(.03,.006,6,16),chrome,s*(C.side-.04),C.floor+.5,-.1,0,Math.PI/2);    // window crank
  // A-pillar from the dash corner up to the roof, raked with the windscreen.
  const a0=new V(s*(C.side-.04),C.dashY+.04,C.glassZ+.06),a1=new V(s*(C.side-.1),C.roof-.04,C.glassZ+.32);
  const pil=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,a0.distanceTo(a1),10),paintIn);
  pil.position.copy(a0).add(a1).multiplyScalar(.5);pil.quaternion.setFromUnitVectors(new V(0,1,0),a1.clone().sub(a0).normalize());cabin.add(pil);
  // B-pillar at the back corner
  add(new THREE.BoxGeometry(.08,C.roof-C.dashY,.09),paintIn,s*(C.side-.03),(C.roof+C.dashY)/2,C.back-.03);
 }
 if(!SEDAN){   // the sedan model brings its own roof lining, pillars, doors, seats and glass
 add(slab(C.side*2,.05,1.25,.02),liner,0,C.roof,-.36);
 add(new THREE.BoxGeometry(C.side*2,.07,.06),paintIn,0,C.roof-.05,C.glassZ+.34);                  // header rail
 // Back wall: painted steel below and around a small rear window.
 add(new THREE.BoxGeometry(C.side*2,C.dashY-C.floor+.02,.04),paintIn,0,(C.dashY+C.floor)/2,C.back);
 add(new THREE.BoxGeometry(C.side*2,.1,.04),paintIn,0,C.roof-.06,C.back);
 for(const s of [-1,1])add(new THREE.BoxGeometry(.34,C.roof-C.dashY,.04),paintIn,s*(C.side-.17),(C.roof+C.dashY)/2,C.back);
 // Glass: windscreen, door windows (half down on Lucía's side), rear window.
 {const wsH=Math.hypot(C.roof-C.dashY,.3);const ws=add(new THREE.PlaneGeometry(C.side*2-.12,wsH),glass,0,(C.roof+C.dashY)/2+.01,C.glassZ+.17,-Math.atan2(.3,C.roof-C.dashY)+0);
  ws.rotation.x=Math.atan2(.3,C.roof-C.dashY)*-1;ws.renderOrder=2;
  const d=add(new THREE.PlaneGeometry(C.side*2-.12,wsH),dust,0,(C.roof+C.dashY)/2+.012,C.glassZ+.168);d.rotation.x=ws.rotation.x;d.renderOrder=3;
  add(new THREE.PlaneGeometry(1.0,.5),glass,C.side+.005,C.dashY+.28,-.42,0,Math.PI/2).renderOrder=2;
  add(new THREE.PlaneGeometry(1.0,.16),glass,-C.side-.005,C.dashY+.09,-.42,0,Math.PI/2).renderOrder=2;
  add(new THREE.PlaneGeometry(1.0,.34),glass,0,(C.roof+C.dashY)/2,C.back-.025).renderOrder=2}
 // Bench seat: tuck-and-roll cushion and backrest.
 {const cush=add(slab(1.5,.14,.5,.06),seatMat,0,C.floor+.4,.0);
  const back=add(slab(1.5,.62,.13,.06),seatMat,0,C.floor+.78,C.back-.1,-.16)}
 }
 // Sun visors, rear-view mirror, a dangling air freshener, a cassette on the dash.
 for(const s of [-1,1])add(slab(.34,.13,.018,.025),liner,s*.4,C.roof-.045,C.glassZ+.4,1.47);
 const mirrorArm=add(new THREE.CylinderGeometry(.008,.008,.08,8),chrome,0,C.roof-.08,C.glassZ+.43);
 const mirrorBody=add(slab(.25,.075,.035,.03),black,0,C.roof-.135,C.glassZ+.45,0,0,0);mirrorBody.userData.live=true;   // gets its reflection later: keep out of the static batch
 // ---------- steering column and wheel ----------
 const wheelRig=new THREE.Group();cabin.add(wheelRig);wheelRig.position.set(...C.wheel);wheelRig.rotation.x=-C.wheelTilt;
 const steer=new THREE.Group();wheelRig.add(steer);
 {const rimMat=new THREE.MeshStandardMaterial({color:0x2a2420,roughness:.42,metalness:.05});
  const rim=new THREE.Mesh(new THREE.TorusGeometry(C.wheelR,.0145,12,64),rimMat);steer.add(rim);
  // finger grips moulded in the rim
  for(let i=0;i<36;i++){const a=i/36*Math.PI*2;if(Math.abs(Math.sin(a))<.45)continue;const b=new THREE.Mesh(new THREE.SphereGeometry(.0105,8,6),rimMat);b.position.set(Math.cos(a)*(C.wheelR-.011),Math.sin(a)*(C.wheelR-.011),.004);steer.add(b)}
  for(const a of [Math.PI/2+.5,Math.PI/2-.5+Math.PI,Math.PI*1.5+.0]){ // three spokes, the bottom one dropped
   const sp=new THREE.Mesh(new THREE.BoxGeometry(C.wheelR-.04,.022,.008),chrome);sp.position.set(Math.cos(a)*(C.wheelR/2),Math.sin(a)*(C.wheelR/2),-.012);sp.rotation.z=a;steer.add(sp)}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.04,24),chrome);hub.rotation.x=Math.PI/2;hub.position.z=-.02;steer.add(hub);
  const horn=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,.012,24),black);horn.rotation.x=Math.PI/2;horn.position.z=-.004;steer.add(horn);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,.5,12),dashMat);col.rotation.x=Math.PI/2;col.position.z=-.28;wheelRig.add(col);
  const shifter=new THREE.Mesh(new THREE.CylinderGeometry(.006,.008,.2,8),chrome);shifter.position.set(.12,.02,-.14);shifter.rotation.z=-1.2;wheelRig.add(shifter);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.016,12,10),black);knob.position.set(.21,-.02,-.14);wheelRig.add(knob)}
 // ---------- batch the static cabin ----------
 // Everything added straight to the cabin so far is fixed trim: merge it per material
 // (about 70 draws down to a dozen). Parts with children (gauges, mirror) stay separate.
 {const groups=new Map();
  for(const o of [...cabin.children])if(o.isMesh&&!o.children.length&&!o.userData.live){const k=o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
  for(const list of groups.values()){if(list.length<2)continue;
   const parts=list.map(o=>{o.updateMatrix();const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix);return g});
   const names=Object.keys(parts[0].attributes).filter(n=>parts.every(g=>g.attributes[n]&&g.attributes[n].itemSize===parts[0].attributes[n].itemSize));
   const out=new THREE.BufferGeometry();
   for(const n of names){const k=parts[0].attributes[n].itemSize,len=parts.reduce((a,g)=>a+g.attributes[n].count*k,0),a=new Float32Array(len);let off=0;
    for(const g of parts){a.set(g.attributes[n].array,off);off+=g.attributes[n].count*k}out.setAttribute(n,new THREE.BufferAttribute(a,k))}
   const m=new THREE.Mesh(out,list[0].material);m.receiveShadow=true;m.renderOrder=Math.max(...list.map(o=>o.renderOrder));
   for(const o of list)cabin.remove(o);cabin.add(m)}
 }
 // ---------- hands on the wheel ----------
 const hands={L:null,R:null,ready:false};
 // Work-jacket sleeves: waxed cotton canvas, a woven texture and bump for the folds.
 const canvasTex=tex(256,256,(g,w,h)=>{g.fillStyle='#6b6550';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const v=(x+y)%4?14:-10,n=(Math.random()-.5)*26;g.fillStyle=`rgba(${v>0?255:0},${v>0?240:0},${v>0?200:0},${Math.abs(v+n)/255})`;g.fillRect(x,y,2,2)}
  for(let i=0;i<40;i++){g.fillStyle=`rgba(40,34,22,${.05+Math.random()*.08})`;g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,8+Math.random()*30,3+Math.random()*8,Math.random()*3,0,7);g.fill()}});
 canvasTex.wrapS=canvasTex.wrapT=THREE.RepeatWrapping;canvasTex.repeat.set(2,3);
 const sleeveMat=new THREE.MeshStandardMaterial({color:0x8d8570,map:canvasTex,bumpMap:canvasTex,bumpScale:.0015,roughness:.86,side:THREE.DoubleSide});
 // A tapered tube with soft fold rings, unit length along +y.
 function sleeveGeo(r0,r1,folds){const g=new THREE.CylinderGeometry(1,1,1,18,16,true);g.translate(0,.5,0);const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i));
   let r=r0+(r1-r0)*y;r*=1+folds*(.08*Math.max(0,Math.sin(y*26+Math.sin(a*2)*1.4))*(1-y*.5)+.03*Math.sin(a*3+y*9));
   p.setX(i,Math.cos(a)*r);p.setZ(i,Math.sin(a)*r)}g.computeVertexNormals();return g}
 const arms=[];
 loader.load('assets/hands.glb',({scene:hs})=>{
  for(const code of ['L','R']){
   const arm=hs.getObjectByName('Arm'+code);arm.add(hs.getObjectByName('Hand'+code));
   const side=code==='L'?-1:1;
   const grip=new THREE.Group();steer.add(grip);
   const ang=side<0?Math.PI*.78:Math.PI*.22;           // a little above ten and two
   grip.position.set(Math.cos(ang)*C.wheelR,Math.sin(ang)*C.wheelR,0);
   const holder=new THREE.Group();grip.add(holder);holder.add(arm);
   // Measure the glove's own axes from its bones: wrist → middle knuckle is the
   // finger direction; where the fingertip moves when the finger curls is the palm side.
   arm.updateMatrixWorld(true);
   const P=n=>{const o=arm.getObjectByName(code+'_'+n);const v=new V();o.getWorldPosition(v);return arm.worldToLocal(v)};
   const wrist=P('hand'),knuckle=P('f_middle01'),tip0=P('f_middle03');
   const mids=[1,2,3].map(j=>arm.getObjectByName(code+'_f_middle0'+j));for(const m of mids)m.rotation.x-=.6;arm.updateMatrixWorld(true);
   const tip1=P('f_middle03');for(const m of mids)m.rotation.x+=.6;arm.updateMatrixWorld(true);
   const F=knuckle.clone().sub(wrist).normalize(),Pn=tip1.sub(tip0);Pn.sub(F.clone().multiplyScalar(Pn.dot(F))).normalize();
   const L=new THREE.Matrix4().makeBasis(F,Pn,new V().crossVectors(F,Pn));
   // Target frame at the grip: rim tangent t, radial r, wheel axis n (toward the driver), in the wheel's frame.
   const r=new V(Math.cos(ang),Math.sin(ang),0),n=new V(0,0,1);
   // Aim in cabin space, then bring it into the grip's frame: the forearm (wrist → elbow)
   // drops back toward a low elbow beside the body; the hand continues it over the rim,
   // bent toward the wheel centre, with the palm pressed forward onto the rim.
   const rigQ=wheelRig.quaternion.clone(),toGrip=rigQ.clone().invert();
   const G=grip.position.clone().applyQuaternion(rigQ).add(wheelRig.position);
   const S=new V(C.eye[0]+side*.215,C.eye[1]-.34,C.eye[2]+.1),E=S.clone().add(new V(side*.09,-.25,-.07));
   const D=E.sub(G).normalize(),rc=r.clone().applyQuaternion(rigQ),nc=n.clone().applyQuaternion(rigQ);
   const Ftc=D.clone().negate().addScaledVector(rc,-.55).addScaledVector(nc,-.35).normalize();
   let Ptc=nc.clone().multiplyScalar(-.75).addScaledVector(rc,-.45);Ptc.sub(Ftc.clone().multiplyScalar(Ptc.dot(Ftc))).normalize();
   const Ft=Ftc.applyQuaternion(toGrip),Pt=Ptc.applyQuaternion(toGrip);
   const Tm=new THREE.Matrix4().makeBasis(Ft,Pt,new V().crossVectors(Ft,Pt));
   holder.quaternion.setFromRotationMatrix(Tm.multiply(L.clone().transpose()));
   // Put the palm (between wrist and knuckles, on the palm side) on the rim surface.
   const palm=wrist.clone().lerp(knuckle,.62).addScaledVector(Pn,.028);
   holder.position.copy(palm.applyQuaternion(holder.quaternion).multiplyScalar(-1)).addScaledVector(r,.03).addScaledVector(n,.012);
   hands.frames=hands.frames||{};hands.frames[code]={F,Pn};
   arm.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshStandardMaterial({vertexColors:true,skinning:true,roughness:.62,side:THREE.DoubleSide});o.frustumCulled=false;o.castShadow=false}});
   const digits=['f_index','f_middle','f_ring','f_pinky','thumb'].map(n=>[1,2,3].map(j=>arm.getObjectByName(code+'_'+n+'0'+j)));
   hands[code]={arm,holder,grip,digits,side};
   // Sleeve from the wrist toward the shoulder, solved each frame.
   // The glove's forearm stub runs from the Arm root to the wrist bone; the sleeve follows
   // that axis so the cuff always swallows the stub, then the upper arm closes to the shoulder.
   const fore=new THREE.Mesh(sleeveGeo(.054,.044,1),sleeveMat);
   const upper=new THREE.Mesh(sleeveGeo(.062,.056,.6),sleeveMat);
   const elbow=new THREE.Mesh(new THREE.SphereGeometry(.057,14,10),sleeveMat);
   const cuff=new THREE.Mesh(new THREE.TorusGeometry(.043,.006,8,20),sleeveMat);
   for(const m of [fore,upper,elbow,cuff]){m.frustumCulled=false;m.castShadow=false}
   cabin.add(fore,upper,elbow);arms.push({code,side,fore,upper,elbow,cuff,wristBone:arm.getObjectByName(code+'_hand')});
  }
  hands.ready=true
 });
 function poseFingers(dt){
  for(const code of ['L','R']){const h=hands[code];if(!h)continue;
   h.digits.forEach((d,j)=>{if(j===4){d[0].rotation.x=-.35;d[1].rotation.x=-.45;d[2].rotation.x=-.35;return}
    const k=1+j*.05;d[0].rotation.x=-1.0*k;d[1].rotation.x=-1.2*k;d[2].rotation.x=-.75*k})}
 }
 // Two-bone arm from a shoulder point in the cabin to the wrist on the rim.
 const sh=new V(),wr=new V(),el=new V(),tmp=new V(),tmp2=new V();
 function solveArms(){
  for(const a of arms){const h=hands[a.code];if(!h)continue;
   a.wristBone.getWorldPosition(wr);cabin.worldToLocal(wr);
   h.arm.getWorldPosition(tmp2);cabin.worldToLocal(tmp2);
   const axis=tmp2.sub(wr).normalize();                         // from the wrist back along the stub
   // Shoulders sit low and wide of the eye, a little behind it.
   sh.set(C.eye[0]+a.side*.215,C.eye[1]-.34,C.eye[2]+.1);
   // Forearm along the stub axis, bent a little toward the body and down so the elbow drops.
   const fdir=axis.clone().addScaledVector(new V(a.side,-.6,.2).normalize(),.12).normalize();
   const L2=.27;el.copy(wr).addScaledVector(fdir,L2);
   // Keep the upper arm a plausible length: pull the elbow toward the shoulder if it is too far.
   const L1=.31,du=el.distanceTo(sh);if(du>L1)el.lerp(sh,(du-L1)/du*.6);
   const tip=wr.clone().addScaledVector(axis,-.012);              // cuff just past the wrist bone
   const seg=(m,p,q)=>{m.position.copy(p);m.scale.set(1,p.distanceTo(q),1);m.quaternion.setFromUnitVectors(new V(0,1,0),tmp.copy(q).sub(p).normalize())};
   seg(a.upper,sh,el);seg(a.fore,el,tip);a.elbow.position.copy(el);
   a.cuff.position.copy(tip).addScaledVector(axis,.006);a.cuff.quaternion.setFromUnitVectors(new V(0,0,1),axis)}
 }
 // ---------- rear-view mirror: a real reflection at low resolution ----------
 const mirrorRT=new THREE.WebGLRenderTarget(mobile?192:320,mobile?64:104,{encoding:THREE.sRGBEncoding});
 const mirrorCam=new THREE.PerspectiveCamera(22,320/104,1.05,900);   // near plane beyond the model's solid cab back wall
 {const m=new THREE.Mesh(new THREE.PlaneGeometry(.235,.065),new THREE.MeshBasicMaterial({map:mirrorRT.texture,toneMapped:false}));
  mirrorRT.texture.wrapS=THREE.RepeatWrapping;mirrorRT.texture.repeat.x=-1;mirrorRT.texture.offset.x=1;   // flip in UV, keep the face winding
  m.position.set(0,0,.031);mirrorBody.add(m);mirrorBody.rotation.y=.13;mirrorBody.rotation.x=.05}
 // ---------- driver head and camera ----------
 const head={p:new V(),v:new V(),look:new THREE.Euler(0,0,0,'YXZ')};
 let view='driver';
 const interp={pos:[0,0,0],q:[0,0,0,1]},bodyQ=new Q(),bodyP=new V();
 const focus=new V();
 function reset(s=world.start){vehicle.place(world,s.x,s.z,s.yaw);head.p.set(0,0,0);head.v.set(0,0,0);for(const w of st.wheels)w.angle=0}
 function stepSim(input){vehicle.step(input,world)}
 let mirrorTick=0;
 function render(alpha,dt,input){
  vehicle.lerp(alpha,interp.pos,interp.q);
  bodyP.set(...interp.pos);bodyQ.set(...interp.q);
  root.position.copy(bodyP);root.quaternion.copy(bodyQ);
  focus.copy(bodyP);
  // Wheels: suspension travel, steer and spin from the physics.
  st.wheels.forEach((w,i)=>{const g=wheelGroups[i];
   const ext=spec.rest-Math.min(spec.rest,w.comp);
   g.g.position.set(w.x,spec.mountY-ext,w.z);g.g.rotation.y=w.steer;g.spin.rotation.x=-w.angle});
  steer.rotation.z=st.steer*4.6;
  // Gauges.
  const vmax=SEDAN?200:100,vk=SEDAN?3.6:2.237;gauges.speed.rotation.z=-(Math.min(vmax,Math.abs(vehicle.speed)*vk)/vmax*Math.PI*.8-Math.PI*.4);
  gauges.fuel.rotation.z=-(.62*Math.PI*.7-Math.PI*.35);gauges.temp.rotation.z=-(Math.min(1,.35+st.t/400)*Math.PI*.7*.55-Math.PI*.35);
  poseFingers(dt);
  // Head: a damped spring in the cabin, pushed by the acceleration the seat feels.
  // Positive accel[2] means the body accelerates backward (braking): the head goes forward.
  const k=reduced?0:1,a=st.accel;
  const target=tmp.set(-a[0]*.006,-(a[1]-9.81)*.004,a[2]*.0085).multiplyScalar(k);
  target.x=THREE.MathUtils.clamp(target.x,-.07,.07);target.z=THREE.MathUtils.clamp(target.z,-.05,.1);// seat back and belt
  const stiff=60,damp=11;
  head.v.addScaledVector(tmp2.copy(target).sub(head.p),stiff*dt).multiplyScalar(Math.max(0,1-damp*dt));
  head.p.addScaledVector(head.v,dt);
  // Engine and road through the seat: tiny, tied to rpm and surface, removed with reduced motion.
  const rumble=reduced?0:(.0006+.0004*st.throttle)*Math.sin(st.t*st.rpm/60*Math.PI*2*.5)+(st.wheels[0].surface!=='asphalt'?.0025:.0004)*Math.sin(st.t*61.7)*Math.min(1,Math.abs(vehicle.speed)/8);
  if(view==='driver'){
   cabin.visible=true;
   const eye=tmp.set(C.eye[0]+head.p.x,C.eye[1]+head.p.y+rumble,C.eye[2]+head.p.z);
   camera.position.copy(eye).applyQuaternion(bodyQ).add(bodyP);
   head.look.set(input.lookPitch-.06+(reduced?0:-head.p.z*.6),input.lookYaw,(reduced?0:-head.p.x*.5),'YXZ');
   camera.quaternion.copy(bodyQ).multiply(new Q().setFromEuler(head.look));
  }else{
   // Exterior: a soft chase camera that keeps the horizon level.
   const yaw=vehicle.yaw+input.lookYaw,dist=8.5,h=2.6;
   const want=tmp.set(bodyP.x+Math.sin(yaw)*dist,bodyP.y+h,bodyP.z+Math.cos(yaw)*dist);
   const gy=world.height(want.x,want.z)+1.2;if(want.y<gy)want.y=gy;
   camera.position.lerp(want,Math.min(1,dt*4));camera.lookAt(bodyP.x,bodyP.y+.9,bodyP.z);
  }
  root.updateMatrixWorld(true);
  if(hands.ready)solveArms();
  // Mirror every other frame.
  if(view==='driver'&&(mirrorTick++&1)===0&&window.ROAD){
   mirrorBody.getWorldPosition(mirrorCam.position);mirrorCam.quaternion.copy(bodyQ).multiply(new Q().setFromEuler(new THREE.Euler(-.03,Math.PI,0)));
   const r=ROAD.renderer,was=cabin.visible;cabin.visible=false;r.setRenderTarget(mirrorRT);r.render(ROAD.scene,mirrorCam);r.setRenderTarget(null);cabin.visible=was}
 }
 function toggleView(){view=view==='driver'?'chase':'driver';cabin.visible=view==='driver';if(view==='chase')camera.position.set(focus.x,focus.y+4,focus.z+10)}
 return {vehicle,root,cabin,shell,ready,reset,step:stepSim,render,toggleView,get view(){return view},set view(v){view=v},focus,CAB:C,kind,hands,steer,get sedanReady(){return sedanReady}}
}
const api={createCar,CAB,MODEL};
if(typeof module!=='undefined')module.exports=api;else root.RoadCar=api;
})(typeof window!=='undefined'?window:globalThis);
