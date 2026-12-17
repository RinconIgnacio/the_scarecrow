// The stranded charter bus: a playable set piece on the county road north of
// the Ibarra farm (docs/CINEMATIC_STORYLINE.md, Act IV, development prototype).
// The playable cabin retains separate panes, doors and seat colliders.
function buildCoach(g){
 const {scene,cols,model,touch,height}=g;
 const X=16.6,Z0=-90,L=12,W=2.55,H=3.1,front=Z0-L/2,rear=Z0+L/2;
 const y0=height(X,Z0),root=new THREE.Group();root.position.set(X,y0,Z0);root.visible=false;scene.add(root);
 // Safety glass after a blow: a crazed star around the impact, rings, and a
 // milky haze, drawn once. The old flat grey pane caught the torch as a white disc.
 function crackTex(){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let seed=7;const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  x.fillStyle='rgba(120,130,132,.3)';x.fillRect(0,0,256,256);
  const cx=150,cy=118,haze=x.createRadialGradient(cx,cy,2,cx,cy,70);haze.addColorStop(0,'rgba(215,222,224,.75)');haze.addColorStop(1,'rgba(215,222,224,0)');x.fillStyle=haze;x.fillRect(0,0,256,256);
  x.strokeStyle='rgba(225,232,234,.8)';x.lineCap='round';
  for(let i=0;i<22;i++){let a=i/22*Math.PI*2+r()*.25,px=cx,py=cy,len=60+r()*150;x.lineWidth=.6+r()*1.1;x.beginPath();x.moveTo(px,py);
   for(let d=0;d<len;d+=8){a+=(r()-.5)*.28;px+=Math.cos(a)*8;py+=Math.sin(a)*8;x.lineTo(px,py)}x.stroke()}
  for(const R of [14,30,52,80]){x.lineWidth=.7;x.beginPath();for(let k=0;k<=40;k++){const a=k/40*Math.PI*2,q=R*(1+(r()-.5)*.22);k?x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q):x.moveTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.stroke()}
  const t=new THREE.CanvasTexture(c);return t
 }
 const phong=(color,o={})=>new THREE.MeshPhongMaterial({color,specular:0x111111,shininess:14,...o});
 const M={
  paint:phong(0xaf6829,{specular:0x1e1e1e,shininess:26}),stripe:phong(0x29221e,{specular:0x222222,shininess:30}),
  skirt:phong(0x2a2b2c),tyre:phong(0x141414),rim:phong(0x777a7c,{specular:0x444444,shininess:50}),
  glass:new THREE.MeshPhongMaterial({color:0x1b2428,specular:0x0c0f10,shininess:30,transparent:true,opacity:.24,depthWrite:false,side:THREE.DoubleSide}),
  cracked:new THREE.MeshPhongMaterial({color:0xaab3b5,map:crackTex(),specular:0x262c2e,shininess:24,transparent:true,depthWrite:false,side:THREE.DoubleSide}),
  seat:phong(0x3a3430),cover:phong(0x8a8475),floor:phong(0x2a2724),wall:phong(0x6f6c63),ceil:phong(0xa9a69c),
  lamp:new THREE.MeshBasicMaterial({color:0xdfeae4}),amber:new THREE.MeshBasicMaterial({color:0x2a1600}),red:new THREE.MeshBasicMaterial({color:0x3a0504}),
  head:new THREE.MeshBasicMaterial({color:0xfff3d6}),dash:phong(0x1c1d1f),led:new THREE.MeshBasicMaterial({color:0x1a3a12})
 };
 const box=(w,h,d,m,x,y,z,p=root)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!touch||m!==M.glass;p.add(o);return o};
 // Body: skirt, lower panels with the county line stripe, window band, upper
 // panel and a roof with rounded shoulders.
 const sides=[-1,1];
 for(const s of sides){
  const gap=s<0?L/2-1.15:-L/2+1.1;
  for(const [a,b] of [[-L/2,gap-.48],[gap+.48,L/2]]){
   box(.06,.55,b-a,M.skirt,s*W/2,.42,(a+b)/2);
   box(.06,.62,b-a,M.paint,s*W/2,.99,(a+b)/2);
   box(.065,.1,b-a,M.stripe,s*(W/2+.002),1.2,(a+b)/2)
  }
  box(.06,.42,L,M.paint,s*W/2,2.5,0);
 }
 box(W,.12,L,M.paint,0,2.77,0);
 for(const s of sides){const r=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,L,8,1,false,s>0?0:Math.PI,Math.PI/2),M.paint);r.rotation.x=Math.PI/2;r.rotation.y=s>0?0:0;r.position.set(s*(W/2-.16),2.66,0);r.castShadow=true;root.add(r)}
 // Rear wall with tail lights; front with windscreen and headlights.
 box(W,2.25,.08,M.paint,0,1.6,L/2);box(W,.45,.1,M.skirt,0,.42,L/2);
 const tails=sides.map(s=>box(.22,.4,.04,M.red,s*.98,1.05,L/2+.05));
 box(W,.95,.1,M.paint,0,.95,-L/2);box(W,.32,.1,M.skirt,0,.38,-L/2);box(W,.35,.1,M.paint,0,2.55,-L/2);
 const heads=sides.map(s=>{
  const lamp=new THREE.Mesh(new THREE.CircleGeometry(.121,16),M.head);
  lamp.rotation.y=Math.PI;lamp.position.set(s*1.03,.84,-L/2-1.86);
  root.add(lamp);return lamp
 });
 // Bumper, destination sign and mirrors give the front its silhouette.
 box(W+.06,.18,.16,M.skirt,0,.42,-L/2-.08);box(W+.06,.18,.16,M.skirt,0,.42,L/2+.08);
 const routePlate=document.createElement('canvas');routePlate.width=512;routePlate.height=64;
 const ink=routePlate.getContext('2d');ink.fillStyle='#19130e';ink.fillRect(0,0,512,64);
 ink.fillStyle='#ffb251';ink.font='bold 54px monospace';ink.textAlign='center';ink.fillText('12   IBARRA',256,51);
 const plate=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(routePlate)});
 box(1.7,.22,.03,plate,0,2.51,-L/2-.06);
 const aislePlate=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.15),plate);
 aislePlate.position.set(0,2.43,-L/2+.08);root.add(aislePlate);
 for(const s of sides){box(.05,.05,.55,M.skirt,s*(W/2+.25),2.25,-L/2-.1);box(.06,.38,.2,M.skirt,s*(W/2+.5),2.05,-L/2-.35)}
 box(1.3,.22,2.2,M.skirt,0,2.94,1.2);   // roof air conditioner
 const hazards=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([s,e])=>box(.12,.08,.12,M.amber,s*(W/2+.01),2.62,e*(L/2-.1)));
 // Windows: one pane per bay, so one can crack and one can break.
 const windows=[];
 const bay=1.2,first=-L/2+1.9;
 for(const s of sides)for(let i=0;i<8;i++){
  const z=first+i*bay+bay/2;if(s>0&&z<-L/2+2.2)continue;
  if(s<0&&z>4)continue;
  const pane=box(.02,.88,bay-.12,M.glass,s*(W/2+.005),1.74,z);pane.castShadow=false;
  box(.07,.92,.1,M.skirt,s*W/2,1.74,z-bay/2);
  windows.push({pane,side:s,z:Z0+z,x:X+s*W/2,broken:false,cracked:false})
 }
 for(const s of sides)box(.07,.92,.1,M.skirt,s*W/2,1.74,first+8*bay);
 const screen=box(W-.1,1.05,.02,M.glass,0,1.95,-L/2-.02);screen.castShadow=false;
 windows.push({pane:screen,side:0,z:front,x:X,broken:false,cracked:false,front:true});
 // Front door (east side) and the rear emergency door (west side).
 const door=new THREE.Group();door.position.set(W/2,0,-L/2+.6);root.add(door);
 const leaf=box(.05,2.1,1,M.glass,0,1.3,.5,door);box(.06,2.12,.06,M.skirt,0,1.3,0,door);box(.06,2.12,.06,M.skirt,0,1.3,1,door);
 const hatch=new THREE.Group();hatch.position.set(-W/2,0,L/2-1.6);root.add(hatch);
 box(.06,1.9,.9,M.paint,0,1.2,.45,hatch);box(.07,.08,.5,M.red,-.01,1.95,.45,hatch);
 // Reuse the scanned bonnet, grille and front wheels without importing
 // the wreck's sealed walls over the playable doorways. Share mesh buffers.
 model('schoolbus',source=>{
  source.traverse(o=>{
   if(!o.isMesh)return;
   const {attributes,index}=o.geometry,indices=[];
   for(let i=0;i<index.count;i+=3){
    const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    if(tri.every(j=>attributes.position.getZ(j)<-3.06&&attributes.position.getY(j)<1.71))indices.push(...tri)
   }
   const geo=new THREE.BufferGeometry();
   for(const [key,a] of Object.entries(attributes))geo.setAttribute(key,a);
   geo.setIndex(indices);
   const nose=new THREE.Mesh(geo,o.material);
   nose.name='Twelve bonnet';nose.position.set(0,0,-L/2+3.16);nose.scale.set(.91,.84,1);
   nose.castShadow=nose.receiveShadow=true;root.add(nose)
  })
 });
 // Wheels: the rear pair sits flat on cut tyres.
 const wheel=new THREE.CylinderGeometry(.5,.5,.32,16);wheel.rotateZ(Math.PI/2);
 for(const s of sides)for(const [z,flat] of [[L/2-2.6,true]]){
  const t=new THREE.Mesh(wheel,M.tyre);t.position.set(s*(W/2-.12),flat?.4:.5,z);if(flat)t.scale.set(1,.8,1);t.castShadow=true;root.add(t);
  const r=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.34,10).rotateZ(Math.PI/2),M.rim);r.position.copy(t.position);root.add(r)
 }
 for(const s of sides)for(const z of [-L/2+2.1,L/2-2.6])box(.52,.5,1.25,M.wall,s*(W/2-.32),.6,z);   // wheel arches inside
 // Interior: floor, ceiling, wall lining, luggage racks and two banks of seats.
 box(W-.12,.04,L-.2,M.floor,0,.04,0);box(W-.12,.04,L-.2,M.ceil,0,2.6,0);
 for(const s of sides){box(.03,.62,L-.3,M.wall,s*(W/2-.05),1,0);box(.4,.05,L-1.8,M.wall,s*(W/2-.26),2.3,.7)}
 const rows=10,pitch=.8,start=-L/2+2.3;
 const cushion=new THREE.InstancedMesh(new THREE.BoxGeometry(.86,.16,.46),M.seat,rows*2),back=new THREE.InstancedMesh(new THREE.BoxGeometry(.86,.72,.1),M.seat,rows*2),top=new THREE.InstancedMesh(new THREE.BoxGeometry(.86,.16,.13),M.cover,rows*2);
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.14,0,0)),one=new THREE.Vector3(1,1,1),v=new THREE.Vector3();let n=0;
 for(let r=0;r<rows;r++)for(const s of sides){
  const x=s*(W/2-.52),z=start+r*pitch;
  cushion.setMatrixAt(n,m4.compose(v.set(x,.5,z),new THREE.Quaternion(),one));back.setMatrixAt(n,m4.compose(v.set(x,.9,z+.27),q,one));top.setMatrixAt(n,m4.compose(v.set(x,1.3,z+.33),q,one));n++
 }
 for(const o of [cushion,back,top]){o.castShadow=o.receiveShadow=true;root.add(o)}
 // The driver's corner: seat, wheel, dash with the CB radio.
 box(.5,.5,.5,M.seat,-W/2+.6,.5,-L/2+1.3);box(.5,.8,.1,M.seat,-W/2+.6,1,-L/2+1.55);
 box(W-.2,.25,.5,M.dash,0,1.12,-L/2+.35);
 const steer=new THREE.Mesh(new THREE.TorusGeometry(.22,.025,6,18),M.dash);steer.position.set(-W/2+.6,1.25,-L/2+.85);steer.rotation.x=-1.1;root.add(steer);
 const radio=box(.3,.09,.2,M.dash,.25,1.3,-L/2+.45),led=box(.03,.02,.01,M.led,.33,1.31,-L/2+.34);
 // Practical light: two strips that can flicker and fail in stages.
 const strips=[-3.2,1.6].map(z=>box(.14,.03,2.4,M.lamp,0,2.57,z));
 const cabin=[-3.2,1.6].map((z,i)=>{const l=new THREE.PointLight(0xe9efe4,i?1:1.15,8.5,2);l.position.set(0,2.35,z);root.add(l);return l});
 if(touch)cabin[1].visible=false;
 const beam=new THREE.SpotLight(0xfff0d0,2.2,42,.42,.6,1.4);beam.position.set(0,.9,-L/2-2);beam.target.position.set(0,0,-L/2-20);root.add(beam,beam.target);
 const blink=new THREE.PointLight(0xff9a2a,0,10,2);blink.position.set(0,2.9,0);root.add(blink);
 // The wing wipes the windows in travel order. Three parallel gouges descend from the rain rail.
 const shade=new THREE.MeshBasicMaterial({color:0x030509,transparent:true,opacity:.86,depthWrite:false});
 const smear=box(.026,.86,1.8,shade,0,1.74,0);
 const talons=new THREE.Group();root.add(talons);
 for(let i=-1;i<=1;i++){
  const mark=box(.025,.47-.07*Math.abs(i),.037,shade,0,0,i*.11,talons);mark.rotation.x=.19
 }
 smear.visible=talons.visible=false;
 // Colliders (world space): the shell with its two doorways, and the seat banks.
 const wx=a=>X+a,wz=b=>Z0+b,c=(x0,x1,z0,z1,o={})=>{const e={x0:wx(x0),x1:wx(x1),z0:wz(z0),z1:wz(z1),...o};cols.push(e);return e};
 const shell=[
  c(-W/2,W/2,-L/2-1.84,-L/2,{low:1,top:1.45}),
  c(-W/2-.05,-W/2+.05,-L/2,L/2-1.6),c(-W/2-.05,-W/2+.05,L/2-.7,L/2),
  c(W/2-.05,W/2+.05,-L/2+1.6,L/2),c(-W/2,W/2,-L/2-.05,-L/2+.05),c(-W/2,W/2,L/2-.05,L/2+.05),
  c(-W/2,W/2,-L/2,-L/2+.6,{low:1,top:1.25})
 ];
 const frontGap=c(W/2-.05,W/2+.05,-L/2+.6,-L/2+1.6),rearGap=c(-W/2-.05,-W/2+.05,L/2-1.6,L/2-.7);
 const banks=sides.map(s=>c(s>0?W/2-.95:-W/2+.05,s>0?W/2-.05:-W/2+.95,start-.25,start+(rows-1)*pitch+.4,{low:1,top:1.35}));
 const away={x0:1e9,x1:1e9,z0:1e9,z1:1e9};
 // Temporary detour. A roof by the west ditch gives the long way round
 // a real blind spot. The exposed bend is quicker but carries running steps.
 const refuge={x:6.8,z:-68.5};
 const rust=phong(0x673e26),tin=phong(0x454844);
 const Xr=refuge.x-X,Zr=refuge.z-Z0;
 const ground=height(refuge.x,refuge.z)-y0;
 for(const i of sides)for(const j of sides){
  const x=Xr+2*i,z=Zr+1.5*j;
  box(.12,2.64,.12,rust,x,ground+1.29,z);
  shell.push(c(x-.06,x+.06,z-.06,z+.06))
 }
 box(4.65,.16,3.64,tin,Xr,ground+2.65,Zr);
 box(4.08,.22,.1,rust,Xr,ground+2.44,Zr-1.5);
 for(const x of [-1.94,1.94])box(.09,.22,3.35,rust,Xr+x,ground+2.44,Zr);
 box(.36,.13,.15,M.amber,Xr,ground+2.37,Zr-1.55);
 const nightLamp=new THREE.PointLight(0xffac58,.93,6,1.7);
 nightLamp.position.set(Xr,ground+2.16,Zr-1.62);root.add(nightLamp);
 const stripe=new THREE.MeshBasicMaterial({color:0xd5ac63});
 for(const [x,z] of [[-2,-14],[-.5,18]]){
  const h=height(X+x,Z0+z)-y0;
  box(3.15,.37,.12,rust,x,h+1,z);
  for(const side of sides)box(.13,1.4,.2,tin,x+side*1.32,h+.7,z);
  for(let i=-3;i<=3;i++)box(.19,.39,.14,stripe,x+i*.4,h+1,z).rotation.z=-.55;
  shell.push(c(x-1.58,x+1.58,z-.11,z+.11,{low:1,top:1.24}))
 }
 const all=[...shell,frontGap,rearGap,...banks],saved=all.map(e=>({...e}));
 const setGap=(e,open)=>{const i=all.indexOf(e);Object.assign(e,open?away:saved[i])};
 return {sheltered:p=>Math.abs(p.x-refuge.x)<2.23&&Math.abs(p.z-refuge.z)<1.74,
  smear,talons,root,X,Z0,L,W,H,front,rear,windows,door,leaf,hatch,cabin,strips,beam,blink,hazards,heads,tails,radio,led,M,
  inside:(x,z)=>Math.abs(x-X)<W/2-.04&&Math.abs(z-Z0)<L/2-.04,
  doorAt:{front:new THREE.Vector3(X+W/2+1,0,front+1.1),rear:new THREE.Vector3(X-W/2-1,0,rear-1.15)},
  setActive(on){root.visible=on;for(const e of all){const i=all.indexOf(e);Object.assign(e,on?saved[i]:away)}},
  // Dani blocks this narrow doorway during his scripted exit.
  openFront(on){door.rotation.y=on?-1.3:0},
  openRear(on){setGap(rearGap,on);hatch.rotation.y=on?1.4:0},
  reset(){for(const w of windows){w.broken=w.cracked=false;w.pane.visible=true;w.pane.material=M.glass}door.rotation.y=0;hatch.rotation.y=0}
 }
}

// The night on the bus as a small state machine. Beats advance on what the
// player and the hunter actually do (a sighting through the camera, a door, a
// horn), never on a countdown dressed up as a task. g: the game's helpers.
function coachDirector(g){
 const {coach,C,P,fx,speak,msg,soundAt,tracks,figure,THREE}=g;
 // Optional camera-relative actor capture. Tracks are supplied locally.
 // Normalised phase is driven by distance, not render frame rate.
 function sample(key,u){
  const clip=tracks?.[key];if(!clip?.length)return null;
  const at=u*(clip.length-1),i=Math.floor(at);
  return clip[i].map((v,j)=>THREE.MathUtils.lerp(v,clip[Math.ceil(at)][j],at-i))
 }
 const V=THREE.Vector3,here=new V(),tmp=new V();
 // Four people besides Lucía. Nico is the existing cast figure.
 const people={
  nico:{fig:g.nico,name:'Nico'},
  ramon:{fig:figure(g.lambert(0x3b4552),g.lambert(0x26272a),'cap'),name:'Ramón'},
  ines:{fig:figure(g.lambert(0x6a2f2a),g.lambert(0x2c2a33),null),name:'Inés'},
  dani:{fig:figure(g.lambert(0x4b5a3a),g.lambert(0x31353b),null),name:'Dani'}
 };
 const spots={nico:[.76,2.7],ramon:[-.68,-4.5],ines:[.76,-.95],dani:[-.76,1.45]};
 let st,t,beat,taken,decision,roofZ,windowAt,stepT,flick,quiet;
 let attention,side,departure,patrol,warning,lock,relief,heard,seen,flap;
 // The vigil: after the first pane goes, it waits in the corn. Never a full body before the decision:
 // only the corn, its eyes when light or night vision finds them, and the claws at the glass.
 let vg=null;
 const eyes=new THREE.Group(),eyeMat=new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false});
 for(const x of [-.07,.07]){const e=new THREE.Mesh(new THREE.SphereGeometry(.028,8,6),eyeMat);e.position.x=x;eyes.add(e);
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(.46,.46),new THREE.MeshBasicMaterial({map:glowTex(),color:0xffb86a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false}));
  halo.position.x=x;e.userData.halo=halo;eyes.add(halo)}
 eyes.visible=false;eyes.renderOrder=5;for(const e of eyes.children)e.renderOrder=5;
 function glowTex(){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),q=x.createRadialGradient(16,16,0,16,16,16);
  q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.3,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)}
 const VIGIL={strikes:3,max:330,far:[24,30],quiet:[14,26],lurk:[4,7],tell:2.3};
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
 const world=(x,z)=>here.set(coach.X+x,0,coach.Z0+z);
 function put(id,x,z){const p=people[id];world(x,z);p.fig.position.set(here.x,g.height(here.x,here.z),here.z);p.fig.rotation.set(0,Math.PI,0);p.fig.visible=true;p.alive=true;p.follow=false;p.slow=false;p.stayed=false;p.panic=false;p.cower=false;sit(p,true)}
 // Reuse the campaign's articulated elbows and knees. This also returns Nico
 // to a neutral pose when the player leaves the coach episode.
 function sit(p,on){
  const f=p.fig;
  poseDouble(f,'reset');p.rig=doubleJoints.get(f);p.seated=on;p.rise=0;
  p.lastX=f.position.x;p.lastZ=f.position.z;p.stride=p.motion=p.duck=0;
  if(!on)return;
  f.upper.position.y=.61;
  for(const {side,leg,knee,arm,elbow} of p.rig){
   leg.position.y=.63;leg.rotation.x=-1.45;knee.rotation.x=1.45;
   if(p===people.ramon){arm.rotation.set(-1.49,0,-side*.15);elbow.rotation.x=-.3}
  }
 }
 function reset(diner=false){
  coach.leaving=false;coach.rearOpen=false;
  st='settle';t=beat=stepT=flick=quiet=0;taken=[];decision=windowAt=attention=null;
  roofZ=coach.L/2-.55;side=Math.random()<.5?-1:1;
  departure=patrol=warning=relief=heard=seen=flap=0;lock=null;
  coach.beam.intensity=2.2;coach.smear.visible=coach.talons.visible=false;
  g.shadow.hide();g.score(0);vg=null;eyes.visible=false;
  coach.reset();coach.setActive(true);coach.openFront(false);coach.openRear(false);
  for(const [id,[x,z]] of Object.entries(spots))put(id,x,z);
  C.g.visible=false;C.fly=false;C.y=0;C.state='wait';C.timer=Infinity;
  if(diner){
   st='diner';coach.setActive(false);
   for(const [id,x,z,yaw] of [['nico',-1.37,-.61,.63],['ines',.56,-1.7,-.85],['dani',-.89,.23,2.45],['ramon',.39,4.3,Math.PI]]){
    const p=people[id];sit(p,false);p.fig.position.set(x,0,z);p.fig.rotation.y=yaw;p.lastX=x;p.lastZ=z
   }
   look(-.89,.23,1.5)
  }
 }

 // Idle life: breathing, small weight shifts and heads that turn to a sound.
 function rise(p,dt){
  if(!p.seated)return true;
  p.rise=Math.min(1,p.rise+dt/.83);
  const u=p.rise,source=sample('rise',u),f=p.fig;
  const lift=source?clamp((source[0]-.27)/.62,0,1):smooth(u,.2,1);
  f.upper.rotation.x=.09+.52*Math.sin(Math.PI*u);
  f.upper.position.y=.61+.31*lift;
  for(const {side,leg,knee,arm,elbow} of p.rig){
   leg.position.y=.63+.31*lift;leg.rotation.x=-1.45*(1-lift);
   knee.rotation.x=1.45*(1-lift);arm.rotation.z=-side*.45*Math.sin(Math.PI*u);
   elbow.rotation.x=-.6
  }
  f.position.x+=(coach.X-f.position.x)*Math.min(1,dt*8*lift);
  if(u<1)return false;
  sit(p,false);return true
 }
 function passengerPose(p,dt,k){
  if(p.seated&&p.rise>0)return;
  const f=p.fig,blend=1-Math.exp(-12*dt);
  p.duck+=((p.cower||p.follow&&P.crouch?1:0)-p.duck)*blend;
  const duck=p.duck,lookUp=attention?.y>2.5&&!p.cower;
  f.head.rotation.x+=((lookUp?-.58:p.cower?.25:-.1*duck)-f.head.rotation.x)*blend;
  f.upper.rotation.x=.04+.018*Math.sin(k*1.7)+.4*duck+(p.panic?.23:0);
  f.upper.rotation.z=.04*Math.sin(k*.6)+.12*duck*Math.sin(k*.3);
  const reach=p===people.ines&&st==='settle'&&beat===2?1:0;
  f.upper.rotation.y+=(.3*f.head.rotation.y-f.upper.rotation.y)*blend;
  if(p.seated){
   if(p!==people.ramon)for(const {side,arm,elbow} of p.rig){
    arm.rotation.x+=(-.3-1.28*duck-(side===1?1.18*reach:0)+.08*Math.sin(k+side)-arm.rotation.x)*blend;
    elbow.rotation.set(-1.05-.86*duck+(side===1?.92*reach:0),0,-side*.5*duck)
   }
   return
  }
  // Advance the step by ground covered, including Dani's dash to the door.
  // A blocked follower settles instead of marching in place.
  const distance=Math.min(Math.hypot(f.position.x-p.lastX,f.position.z-p.lastZ),dt*4.6);
  p.lastX=f.position.x;p.lastZ=f.position.z;
  p.motion+=(Math.min(1,distance/Math.max(.001,dt*3.2))-p.motion)*blend;
  p.stride+=distance*(4.4-1.8*p.motion);
  const swing=Math.sin(p.stride)*p.motion,hip=.92-.16*duck+.025*Math.abs(swing);
  const phase=(p.stride/(2*Math.PI))%1;
  const captured=sample(duck>.55?'low':p.motion>.73?'dash':'stride',phase);
  if(captured){
   // The source crouch is a crawl. Preserve the height of our shorter stride.
   const weight=p.motion*(duck>.55?.36:.84);
   const lean=clamp(Math.PI-captured[1],0,.65);
   f.upper.rotation.x+=weight*(lean-f.upper.rotation.x);
   f.upper.position.y=hip+weight*(captured[0]-(duck>.55?.27:.89));
   for(const {side,leg,knee,ankle,arm,elbow} of p.rig){
    const i=side===1?2:6,blend=(a,b)=>a+(b-a)*weight;
    leg.position.y=f.upper.position.y+.02;
    leg.rotation.x=blend(.53*side*swing-.59*duck,captured[i]);
    knee.rotation.x=blend(1.16*duck,captured[i+1]);
    ankle.rotation.x=-.65*(leg.rotation.x+knee.rotation.x);
    arm.rotation.x=blend(-.13-.4*side*swing,captured[i+2]);
    elbow.rotation.x=blend(-.24-.5*p.motion,captured[i+3])
   }
   return
  }
  f.upper.position.y=hip;f.upper.rotation.y=.11*swing;
  for(const {side,leg,knee,ankle,arm,elbow} of p.rig){
   const step=side*swing,lift=Math.max(0,-side*Math.cos(p.stride))*p.motion;
   leg.position.y=hip+.02;leg.rotation.x=.53*step-.59*duck-.28*lift;
   knee.rotation.x=1.16*duck+.72*lift;ankle.rotation.x=-.57*duck-.28*lift;
   arm.rotation.x=-.13-.4*step-.34*duck;elbow.rotation.x=-.24-.5*p.motion-(p.panic?.6:0)
  }
 }
 function idle(dt){
  for(const [id,p] of Object.entries(people)){
   if(!p.alive||!p.fig.visible)continue;const f=p.fig,k=g.now()*(1.6+id.length*.13);
   const look=attention?Math.atan2(attention.x-f.position.x,attention.z-f.position.z)-f.rotation.y:Math.atan2(P.pos.x-f.position.x,P.pos.z-f.position.z)-f.rotation.y;
   const a=Math.atan2(Math.sin(look),Math.cos(look));f.head.rotation.y+=(THREE.MathUtils.clamp(a,-1.1,1.1)-f.head.rotation.y)*Math.min(1,dt*(attention?6:2));
   if(p.follow){
    if(!rise(p,dt))continue;
    const target=p.follow===true?P.pos:people[p.follow].fig.position,dx=target.x-f.position.x,dz=target.z-f.position.z,d=Math.hypot(dx,dz);
    const want=p.follow===true?1.7:1.5;
    if(d>want){const s=Math.min(d-want,dt*(p.slow?1.6:d>5?4.6:3.2)),nx=f.position.x+dx/d*s,nz=f.position.z+dz/d*s;tmp.set(nx,0,nz);g.collide(tmp,.25);f.position.x=tmp.x;f.position.z=tmp.z;
     turn(f,dx,dz,dt)}
    f.position.y=g.height(f.position.x,f.position.z)
   }
   passengerPose(p,dt,k)
  }
 }
 function turn(f,x,z,dt){
  const a=Math.atan2(x,z)-f.rotation.y;
  f.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*7))
 }
 const look=(x,z,y=0)=>{attention=new V(x,y,z)};
 // The roof path is audible but never renders a second body outside the glass.
 function trace(x,y,z,dt){
  const dx=x-C.pos.x,dz=z-C.pos.z;
  if(dx||dz)C.yaw=Math.atan2(dx,dz);
  C.pos.set(x,0,z);C.y=y;C.phase+=dt*6
 }
 function lights(dt){
  // The hazards tick on the roof corners; the strips buzz and dip when weight lands above.
  const on=g.now()%1.1<.55;for(const h of coach.hazards)h.material.color.setHex(on?0xff8a1c:0x2a1600);coach.blink.intensity=on?.8:0;
  flick=Math.max(0,flick-dt);const dip=flick>0&&!g.steady()?1-.88*Math.sin(Math.PI*Math.min(1,flick/.65)):1;
  coach.cabin.forEach((l,i)=>{const dead=beat>=3&&i===0||beat>=5;l.intensity=dead?0:(i?1:1.15)*dip;coach.strips[i].material.color.setHex(dead?0x202322:0xdfeae4)})
 }
 function crack(w){if(w.cracked||w.broken)return;w.cracked=true;w.pane.material=coach.M.cracked;fx('glass',.2,{pos:soundAt(tmp.set(w.x,0,w.z),1.7),rate:1.25})}
 function smash(w){w.broken=true;w.pane.visible=false;fx('glass',.6,{pos:soundAt(tmp.set(w.x,0,w.z),1.7),rate:.8});fx('cloth',.18,{pos:soundAt(tmp,1.5),rate:.6})}
 function tick(dt){
  t+=dt;idle(dt);
  if(st==='diner'){if(t>4)attention=null;return}
  lights(dt);
  const inside=coach.inside(P.pos.x,P.pos.z);
  if(st==='settle'){
   if(!beat){
    beat=1;speak(['RAMÓN: Las dos de atrás. Algo las cortó, no fue un clavo.','DANI: ¿Estamos todos?','RAMÓN: Cinco con el chofer.']);look(coach.X,coach.front)
   }
   if(beat===1&&!g.talking()){
    beat=2;t=0;g.score(.19);
    speak(['INÉS: Algo tapó los faros.','DANI: No veo nada. ¿Dónde?']);
    look(coach.X,coach.front-13,2)
   }
   if(beat===2){
    const k=smooth(t,0,5);
    // Sweep the edge of the headlight cone. NV reveals the shadow on the road.
    coach.beam.intensity=2.2-1.96*Math.sin(k*Math.PI);
    g.shadow.show(coach.X+side*(10-9*k),coach.front-14+5*k,1.57*side,t*4,.88,.11,.85);
    trace(coach.X+side*(24-21*k),8-3*k,coach.front-15+6*k,dt);
    if(t<dt*1.1||Math.floor(t)!==Math.floor(t-dt))g.beat(.4,260,.12,.7);
    if(k===1||t>1.1&&P.zoom&&P.bat&&g.looking(C.pos,.31)){
     coach.beam.intensity=2.2;departure=C.pos.clone();departure.y=C.y;beat=3;st='pass';t=0;quiet=1;g.done('field')
    }
   }
   return
  }
  if(st==='pass'){
   const u=Math.min(1,t/3.3),k=smooth(u,0,1);
   trace(departure.x+(coach.X-departure.x)*k,coach.H+(departure.y-coach.H)*(1-k)+3*Math.sin(Math.PI*k),
    departure.z+(coach.Z0+roofZ-departure.z)*k,dt);
   const approach=1-smooth(t,0,1.3);
   g.shadow.show(C.pos.x+approach*(coach.X+side-C.pos.x),C.pos.z,C.yaw+Math.PI,C.phase,.95,.14,.9);
   coach.smear.visible=Math.abs(C.pos.z-coach.Z0)<5.3;
   coach.smear.position.set(side*(coach.W/2-.028),1.74,C.pos.z-coach.Z0);
   if(t>=1.65&&t-dt<1.65){g.beat(.44,260,.76,.56);look(C.pos.x,C.pos.z,5);flick=.65}
   if(u>=1){
    g.shadow.hide();coach.smear.visible=false;st='roof';t=0;quiet=0;
    fx('slam',.55,{pos:soundAt(C.pos,coach.H),rate:.62});g.dust(C.pos,coach.H-.4);
    speak(['DANI: ¿Qué fue eso? ¿Qué fue eso?','RAMÓN: Un búho. Es un búho, muchacho.'])
   }
   return
  }
  if(st==='roof'){
   if(t>.65){
    stepT-=dt;
    if(roofZ>-coach.L/2+1){
     const first=roofZ===coach.L/2-.55;
     roofZ-=dt*.98;
     trace(coach.X+.3*Math.sin(roofZ),coach.H,coach.Z0+roofZ,dt);
     if(first)msg('[Pasos en el techo hacia el frente]',4)
    }
    if(stepT<=0&&roofZ>-coach.L/2+1){
     stepT=.85+Math.random()*.4;const p=C.pos;
     g.beat(.14,170,.7);fx('wood0',.18,{pos:soundAt(p,coach.H),rate:.5,delay:.12});
     flick=.25;look(p.x,p.z,3);g.dust(p,coach.H-.4)}
    if(roofZ<.5&&beat<4){beat=4;speak(['DANI: Está encima. Abran la puerta, me voy.','RAMÓN: ¡Siéntate! Afuera no hay nada que hacer.']);msg('Acércate a Dani y detenlo.',5);people.dani.panic=true}
    if(people.dani.panic&&!decision){
     // Dani heads for the front door unless Lucía stops him.
     if(!rise(people.dani,dt))return;
     const f=people.dani.fig,door=world(.6,-coach.L/2+1.4),dx=door.x-f.position.x,dz=door.z-f.position.z,d=Math.hypot(dx,dz);
     if(d>.3){const s=Math.min(d,dt*1.1);f.position.x+=dx/d*s;f.position.z+=dz/d*s;turn(f,dx,dz,dt)}
     else{decision='dani-left';coach.openFront(true);fx('door',.3,{pos:soundAt(f.position,1.2)});people.dani.leave=0}
    }
    if(decision==='dani-left'){
     const f=people.dani.fig,p=people.dani;p.leave+=dt;f.position.x+=dt*2.6;f.rotation.y=Math.PI/2;
     if(p.leave>2.4&&p.alive){p.alive=false;f.visible=false;taken.push('dani');fx('cutCry',.4,{pos:soundAt(f.position,1.5)});fx('flap',.6,{pos:soundAt(f.position,4)});coach.openFront(false);
      speak(['INÉS: ¡Dani!','RAMÓN: Cierren. Cierren la puerta.']);g.done('dani');st='window';t=0}
    }
    if(decision==='dani-stayed'&&rise(people.dani,dt)){g.done('dani');st='window';t=0}
    return
   }
   return
  }
  if(st==='window'){
   if(!windowAt){
    // Follow the sound of movement, not a random window or the player's coordinates.
    const target=people.dani.alive?people.dani.fig.position:people.ramon.fig.position;
    windowAt=coach.windows.filter(w=>w.side===side).sort((a,b)=>Math.abs(a.z-target.z)-Math.abs(b.z-target.z))[0];
    departure=C.pos.clone();look(windowAt.x,windowAt.z,2)
   }
   const w=windowAt,k=smooth(t,0,2.7);
   trace(departure.x+(w.x-side*.35-departure.x)*k,coach.H,departure.z+(w.z-departure.z)*k,dt);
   if(t<2.7&&Math.floor(t*2)!==Math.floor((t-dt)*2))g.beat(.15,170,.53);
   coach.talons.visible=t>2.4&&t<4.6;
   coach.talons.position.set(side*(coach.W/2-.03),2.46-.82*smooth(t,2.4,3.8),w.z-coach.Z0);
   if(t>=2.8&&!w.cracked){
    crack(w);beat=5;quiet=1;
    msg((w.x-P.pos.x)*Math.cos(P.yaw)-(w.z-P.pos.z)*Math.sin(P.yaw)>0?'[Cruje el vidrio a la derecha]':'[Cruje el vidrio a la izquierda]',2.4)
   }
   if(t>=4.6){
    smash(w);flick=.65;quiet=0;st='vigil';t=0;startVigil(w);
   }
   return
  }
  if(st==='vigil'){vigil(dt,inside);return}
  if(st==='choose'){
   // Shift weight above the broken pane. The roof still conceals the hunter.
   if((stepT-=dt)<=0){
    stepT=2.5+Math.random()*3;g.beat(.14,170,.42);g.dust(C.pos,coach.H-.4)
   }
   return
  }
  hunt(dt,inside)
 }
 // ---------- the vigil ----------
 // Four sectors round the coach: where Lucía has been looking keeps a guard value; it comes in
 // where nobody has looked for a while, toward a pane with somebody sitting beside it.
 const centre=()=>here.set(coach.X,0,coach.Z0);
 function sectorOf(x,z){const a=Math.atan2(x-coach.X,z-coach.Z0);return ((Math.round(a/(Math.PI/2))%4)+4)%4}
 function ring(angle,r){return new V(coach.X+Math.sin(angle)*r,0,coach.Z0+Math.cos(angle)*r*1.25)}
 function startVigil(w){
  if(!eyes.parent)C.g.parent.add(eyes);
  vg={mode:'drop',t:0,strikes:0,guard:[0,0,0,0],angle:Math.atan2(w.x-coach.X,w.z-coach.Z0),from:C.pos.clone(),
   quiet:rnd(...VIGIL.quiet),said:new Set(),near:0,out:0,rustle:0,eye:0,spotted:0,target:null,victim:null};
  C.g.visible=false;C.fly=false;
  speak(['NICO: ¿Dónde está? ¿Dónde se fue?','RAMÓN: Al maíz. Lo oí bajar.']);
 }
 const LINES=[
  ['ramon','RAMÓN: La central dijo que esperáramos. Que alguien viene por la nueve.'],
  ['dani','DANI: ¿Y si se fue? A lo mejor ya se fue.'],
  ['ines','INÉS: No se fue. Escucha el maíz.'],
  ['nico','NICO: Lu, alumbra las ventanas. Le molesta la luz.'],
  ['ramon','RAMÓN: Treinta años en esta ruta. Nunca paré aquí de noche.'],
  ['dani','DANI: Son dos kilómetros. Si corro llego.'],
  ['ramon','RAMÓN: Nadie se baja de mi autobús.'],
  ['ines','INÉS: A mí me trajo por el techo. No grita. Respira.'],
  ['nico','NICO: Mira por dónde no miramos. Por ahí entra.'],
  ['ines','INÉS: Escoge. Se queda mirando y escoge.']
 ];
 const CRY={nico:'NICO: ¡Lu! ¡Lu, la ventana!',ramon:'RAMÓN: ¡Aquí! ¡Está en mi ventana!',ines:'INÉS: ¡Lucía! ¡Detrás de mí!',dani:'DANI: ¡No, no, no! ¡La ventana!'};
 const GONE={nico:['LUCÍA: ¡Nico!','RAMÓN: ¡Se lo llevó! ¡Por la ventana!'],ramon:['NICO: ¡Ramón!','NICO: Se lo llevó. Por la ventana, Lu.'],
  ines:['NICO: ¡Inés!','NICO: Se la llevó. Ni gritó.'],dani:['NICO: ¡Dani!','NICO: Se lo llevó. Por la ventana, Lu.']};
 function chatter(){
  if(g.talking()||vg.quiet>0)return;
  const line=LINES.find(([id,l])=>!vg.said.has(l)&&people[id].alive);
  if(line){vg.said.add(line[1]);speak(line[1])}vg.quiet=rnd(...VIGIL.quiet)
 }
 function victimFor(sector){
  // A seated passenger nearest a pane on the quiet side. Ramón's seat faces the door.
  const sideOf=sector===1?1:sector===3?-1:0;
  const list=Object.entries(people).filter(([id,p])=>p.alive&&!p.stayed&&p.fig.visible&&(sideOf===0||Math.sign(p.fig.position.x-coach.X)===sideOf));
  if(!list.length)return null;
  const [id,p]=list[Math.floor(Math.random()*list.length)];
  const pane=coach.windows.filter(w=>!w.front&&w.side===Math.sign(p.fig.position.x-coach.X)).sort((a,b)=>Math.abs(a.z-p.fig.position.z)-Math.abs(b.z-p.fig.position.z))[0];
  return pane&&{id,p,pane}
 }
 const angleOf=p=>Math.atan2(p.x-coach.X,(p.z-coach.Z0)/1.25),radiusOf=p=>Math.hypot(p.x-coach.X,(p.z-coach.Z0)/1.25);
 const way=new V();
 function walkTo(target,speed,dt){
  // Never through the coach: swing round it on an ellipse until the target's bearing is clear.
  let da=angleOf(target)-angleOf(C.pos);da=Math.atan2(Math.sin(da),Math.cos(da));
  const r=Math.max(9,radiusOf(C.pos));
  if(Math.abs(da)>.35&&radiusOf(target)<r+1){const a=angleOf(C.pos)+Math.sign(da)*Math.min(Math.abs(da),.5);way.copy(ring(a,r));
   step(way,speed,dt);return C.pos.distanceTo(target)}
  return step(target,speed,dt)
 }
 function step(target,speed,dt){
  const dx=target.x-C.pos.x,dz=target.z-C.pos.z,d=Math.hypot(dx,dz);
  if(d>.05){const s=Math.min(d,speed*dt);C.pos.x+=dx/d*s;C.pos.z+=dz/d*s;C.yaw=Math.atan2(dx,dz);C.phase+=s*(C.gaitPace||2.8)}
  return d
 }
 function vigil(dt,inside){
  const v=vg;v.t+=dt;v.quiet-=dt;
  const lamp=P.raised&&!P.nv&&P.bat>0,optic=(P.nv||P.zoom)&&P.bat>0;
  // Guard: the side Lucía faces, more with the lamp or the lens.
  const facing=sectorOf(P.pos.x-Math.sin(P.yaw)*20,P.pos.z-Math.cos(P.yaw)*20);
  for(let i=0;i<4;i++)v.guard[i]=Math.max(0,Math.min(3,v.guard[i]+(i===facing?dt*(lamp||optic?2.2:1):-dt*.3)));
  const dist=C.pos.distanceTo(P.pos);
  // Spotted: the eyes catch the camera light, or show up green in night vision.
  const range=lamp?17:optic?32:6;
  const caught=v.mode!=='drop'&&v.mode!=='strike'&&dist<range&&g.looking(C.pos,P.zoom?.16:.24);
  v.eye+=((caught?1:0)-v.eye)*Math.min(1,dt*(caught?9:3));
  eyes.visible=v.eye>.02;eyes.position.set(C.pos.x,g.height(C.pos.x,C.pos.z)+1.96,C.pos.z);eyes.rotation.y=Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
  for(const e of eyes.children){if(e.material===eyeMat)continue;e.material.opacity=.8*v.eye}eyeMat.opacity=v.eye;
  // Corn: a rustle where it moves, louder the closer and faster it goes.
  v.rustle-=dt;
  const moving=v.mode==='circle'||v.mode==='approach'||v.mode==='flee';
  if(moving&&v.rustle<=0){v.rustle=v.mode==='flee'?.22:rnd(.6,1.4);
   if(!g.inCorn(C.pos))fx('sole',.1*clamp(1-dist/24,0,1),{pos:soundAt(C.pos,.1),rate:.55+.1*Math.random()});else fx('grass'+Math.floor(Math.random()*3),(v.mode==='flee'?.36:.2)*clamp(1-dist/34,0,1),{pos:soundAt(C.pos,1),rate:.62+.2*Math.random()})}
  // Lucía steps outside: it stops circling and comes for her. Back inside, it gives up.
  if(!inside&&!P.hidden&&!coach.sheltered(P.pos)){v.out+=dt;if(v.out>.1&&v.out-dt<=.1)speak(people.ramon.alive?'RAMÓN: ¡Lucía! ¡Adentro, ahora!':'NICO: ¡Lu! ¡Adentro!',3)}else v.out=0;
  if(v.out>2.2&&v.mode!=='strike'&&v.mode!=='drop'){
   v.mode='charge';C.state='hunt';
   if(step(P.pos,6.2,dt)<1.4){eyes.visible=false;C.g.visible=true;g.die();return}
   g.animate(dt,0,false,true,dist);return
  }
  if(v.mode==='charge'&&v.out===0){v.mode='flee';v.t=0;C.state='search'}
  C.state=v.mode==='circle'?'roam':'search';
  if(v.mode==='drop'){
   // Off the roof on the side it broke, into the rows.
   const k=smooth(v.t,0,.9),out=ring(v.angle,VIGIL.far[0]*.45);
   C.pos.lerpVectors(v.from,out,k);C.y=coach.H*(1-k*k);
   if(v.t>=.35&&v.t-dt<.35)fx('slam',.3,{pos:soundAt(C.pos,.5),rate:.7});
   if(k>=1){C.y=0;v.mode='flee';v.t=0}
  }
  else if(v.mode==='flee'){
   // Back out to the far ring, fast, then quiet for a while.
   if(walkTo(ring(v.angle,rnd(VIGIL.far[0],VIGIL.far[1])),5.6,dt)<1.5||v.t>6){v.mode='circle';v.t=0;v.hold=rnd(...VIGIL.quiet)+8}
  }
  else if(v.mode==='circle'){
   // It drifts round the far ring, slowly, toward the side nobody is watching.
   const quietSide=v.guard.indexOf(Math.min(...v.guard)),goal=quietSide*Math.PI/2;
   let da=goal-v.angle;da=Math.atan2(Math.sin(da),Math.cos(da));
   v.angle+=clamp(da,-dt*.05,dt*.05);walkTo(ring(v.angle,VIGIL.far[0]),1.4,dt);
   chatter();
   if(v.t>v.hold&&v.guard[quietSide]<.4){
    const pick=victimFor(quietSide);
    if(pick){v.target=pick;v.mode='approach';v.t=0;v.angle=Math.atan2(pick.pane.x-coach.X,pick.pane.z-coach.Z0)}
    else v.hold+=4
   }
  }
  else if(v.mode==='approach'||v.mode==='lurk'){
   const pane=v.target.pane,stand=tmp.set(pane.x+pane.side*5,0,pane.z);
   if(v.mode==='approach'&&walkTo(stand,2.1,dt)<.4){v.mode='lurk';v.t=0;v.wait=rnd(...VIGIL.lurk);g.beat(.14,170,.5)}
   if(v.mode==='lurk'){C.yaw=Math.atan2(pane.x-C.pos.x,pane.z-C.pos.z);if(Math.floor(v.t/1.7)!==Math.floor((v.t-dt)/1.7))g.beat(.3,120,.35*clamp(1-dist/18,0,1),.8)}
   if(caught){
    // Found in the light: it holds a heartbeat, then it is gone into the corn.
    v.spotted+=dt;
    if(v.spotted>.45){v.spotted=0;v.mode='flee';v.t=0;fx('swish',.35,{pos:soundAt(C.pos,1.5),rate:.7});g.score(.5);
     msg(people.nico.alive?'NICO: ¡Ahí! ¡Lo viste!':'[Se mete en el maíz]',2.5);v.guard[sectorOf(C.pos.x,C.pos.z)]=3}
   }else if(v.mode==='lurk'&&v.t>v.wait){v.mode='strike';v.t=0;v.saved=false;
    const p=v.target.p;look(pane.x,pane.z,1.5);
    speak(CRY[v.target.id],3);
    msg(((pane.x-P.pos.x)*Math.cos(P.yaw)-(pane.z-P.pos.z)*Math.sin(P.yaw)>0?'[Raspa el vidrio a la derecha]':'[Raspa el vidrio a la izquierda]'),2.4)}
  }
  else if(v.mode==='strike'){
   const {pane,p,id}=v.target;
   walkTo(tmp.set(pane.x+pane.side*.6,0,pane.z),7,dt);
   coach.talons.visible=v.t>.5;coach.talons.position.set(pane.side*(coach.W/2-.03),2.3-.7*smooth(v.t,.5,VIGIL.tell),pane.z-coach.Z0);
   if(v.t>.6&&v.t-dt<=.6){crack(pane);fx('glass',.22,{pos:soundAt(tmp.set(pane.x,0,pane.z),1.6),rate:1.5})}
   // Defend: be at the pane and facing it, or hold the lamp on it.
   const at=Math.hypot(P.pos.x-pane.x,P.pos.z-pane.z);
   if(!v.saved&&(at<2.7&&g.looking(tmp.set(pane.x,1.5,pane.z),.6)||lamp&&at<9&&g.looking(tmp.set(pane.x,1.5,pane.z),.3))){v.saved=true;
    msg('[Lo apartas de la ventana]',2.5);rise(p,1);p.fig.position.x+=(coach.X-p.fig.position.x)*.8}
   if(v.t>=VIGIL.tell){
    smash(pane);flick=.65;coach.talons.visible=false;v.strikes++;
    if(v.saved){fx('roar',.4,{pos:soundAt(C.pos,2),rate:.8});speak(id==='ines'?'INÉS: Gracias. Gracias.':id==='dani'?'DANI: Me tenía. Me tenía del brazo.':id==='nico'?'NICO: Estoy bien. Estoy bien, Lu.':'RAMÓN: Mi chamarra. Se llevó la manga.',2)}
    else if(v.strikes===1&&!vg.warned||id==='nico'||id==='ines'){vg.warned=true;
     // Nico and Inés are needed later in the night: the others drag them back, bleeding.
     if(v.strikes>1){fx('cutCry',.4,{pos:soundAt(p.fig.position,1.3)});speak(id==='nico'?['NICO: ¡Ah! ¡Mi hombro!','INÉS: Te tengo. Te tengo. No mires.']:['INÉS: ¡Suéltame!','NICO: ¡Jálala! ¡Jálala!'],3)}else
     // The first one is pulled back by the others: it shows what the next one costs.
     {fx('cutCry',.35,{pos:soundAt(p.fig.position,1.3)});speak(['INÉS: ¡Agárrenlo!','RAMÓN: ¡Lo tengo! ¡Lo tengo!','NICO: Lu, no puedes dejar un lado sin mirar.'].filter(l=>people[l.startsWith('INÉS')?'ines':l.startsWith('RAMÓN')?'ramon':'nico'].alive),3)}}
    else{p.alive=false;p.fig.visible=false;taken.push(id);fx('cutCry',.45,{pos:soundAt(p.fig.position,1.5)});fx('flap',.4,{pos:soundAt(C.pos,3)});
     const left=Object.values(people).filter(q=>q.alive).map(q=>q.name);
     speak(GONE[id].filter(l=>!l.startsWith('NICO')||left.includes('Nico')),3)}
    v.mode='flee';v.t=0;v.target=null;
   }
  }
  g.animate(dt,0,false,false,dist);C.g.visible=false;
  if(v.strikes>=VIGIL.strikes&&v.mode!=='strike'||st==='vigil'&&v.t>VIGIL.max&&v.mode==='circle'||vg.skip)endVigil()
 }
 function endVigil(){
  eyes.visible=false;coach.talons.visible=false;vg=null;st='choose';t=0;
  for(const p of Object.values(people))p.cower=true;
  const alive=id=>people[id].alive;
  speak([alive('ines')?'INÉS: La casa con la luz. Cruzando el maíz, al suroeste. Tendrán teléfono.':'NICO: Hay una casa con luz al suroeste. Tendrán teléfono.',
   alive('ramon')?'RAMÓN: Yo no dejo mi autobús. Si toco el claxon viene adelante, por mí.':'NICO: El claxon. Si suena adelante, va para allá.',
   'NICO: Lu. O nos vamos ahora o no nos vamos.']);
  g.done('window')
 }
 // One physical flight. The route is fixed to the county, never centred on
 // Lucía. Only a real sighting or sustained noise can divert it from the road.
 const route=[[15,-68],[-5,-49],[-33,-3],[-50,16],[-21,-38],[9,-86]];
 function flyTo(target,y,speed,dt){
  const dx=target.x-C.pos.x,dz=target.z-C.pos.z,d=Math.hypot(dx,dz);
  const yaw=Math.atan2(dx,dz),delta=yaw-C.yaw;
  const turn=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*3,dt*3);
  C.yaw+=turn;C.bank+=(-.35*turn/Math.max(.001,3*dt)-C.bank)*dt*5;
  const travel=Math.min(speed*dt,d);
  C.pos.x+=Math.sin(C.yaw)*travel;C.pos.z+=Math.cos(C.yaw)*travel;
  C.y+=clamp(y-C.y,-dt*8,dt*7);
  C.phase+=dt*(C.y<y?7:4.4);
  return d
 }
 function hunt(dt,inside){
  const dist=C.pos.distanceTo(P.pos);
  if(!inside&&!coach.leaving){
   coach.leaving=true;
   let prev=true;
   for(const id of ['nico','ines','ramon','dani']){
    const p=people[id];if(!p.alive||p.stayed)continue;
    p.follow=prev;p.cower=false;prev=id
   }
  }
  if(st==='launch'){
   const horn=decision==='horn';
   // Run along the roof before lifting off its edge.
   const end=horn?coach.front:coach.rear,k=smooth(t,0,2.4);
   const old=C.pos.clone();
   C.pos.z=departure.z+(end-departure.z)*k;
   C.pos.x=departure.x+(coach.X-departure.x)*k;
   const d=C.pos.distanceTo(old);
   C.phase+=d*(C.gaitPace||2.8);
   C.yaw=horn?Math.PI:0;
   if(t>=2.4){
    C.fly=true;C.state='search';st='escape';t=0;
    relief=horn?10:3;g.beat(.44,260,.85,.56)
   }
   g.animate(dt,d,C.fly,false,dist);
   return
  }
  relief=Math.max(0,relief-dt);
  const safe=inside||P.hidden||coach.sheltered(P.pos)||g.cover(P.pos);
  const open=!safe&&!g.blocked(C.pos.x,C.pos.z,P.pos.x,P.pos.z);
  const facing=(Math.sin(C.yaw)*(P.pos.x-C.pos.x)+Math.cos(C.yaw)*(P.pos.z-C.pos.z))/Math.max(.01,dist);
  const visible=open&&!P.crouch&&dist<27&&facing>.22&&(!g.inCorn(P.pos)||dist<13);
  const noisy=!safe&&P.sprint&&dist<38;
  heard=noisy?heard+dt:Math.max(0,heard-2*dt);
  seen=visible?seen+dt:Math.max(0,seen-2*dt);
  if(!lock&&relief<=0&&(heard>.46||seen>.58)){
   lock=P.pos.clone();warning=1.75;C.state='hunt';C.last.copy(lock);
   g.score(.65);fx('heart',.52);g.beat(.44,260,.9,.6);
   msg('¡En picado! Agáchate o sal de su trayectoria.',3)
  }
  if(lock){
   // Commit to the last observation. Cannot turn onto a dodging player.
   warning=Math.max(0,warning-dt);
   const range=C.pos.distanceTo(lock);
   // Leave enough approach distance for a real descent even at close range.
   const speed=warning?Math.min(6,Math.max(0,range-13)):Math.min(11,range*8/Math.max(1,C.y));
   const obstructed=coach.sheltered(C.pos)||g.blocked(C.pos.x,C.pos.z,lock.x,lock.z);
   flyTo(lock,warning||obstructed?8:clamp(range*.55,.2,8),speed,dt);
   if(!warning&&!obstructed&&range<2.3&&C.y<1.6&&open&&dist<1.95&&!P.crouch){
    g.score(0);g.shadow.hide();g.die();return
   }
   if(!warning&&(range<1&&C.y<1.6||C.y<1.1||C.pos.distanceTo(lock)>range+.01)){
    lock=null;relief=5;heard=seen=0;C.state='search';g.score(.14);
    msg('Camina. Si corres, te oye.',3)
   }
  }else{
   const [x,z]=route[patrol];
   const bait=decision==='horn'&&t<6;
   const target=bait?here.set(coach.X+7*Math.sin(t),0,coach.front-8):here.set(x,0,z);
   if(flyTo(target,bait?6:9+2*Math.sin(t),bait?6:10,dt)<5&&!bait)patrol=(patrol+1)%route.length;
   if(bait&&Math.floor(t/1.6)!==Math.floor((t-dt)/1.6))fx('horn',.36,{pos:soundAt(coach.doorAt.front,1),length:.7})
  }
  flap-=dt;
  if(flap<=0){flap=1.12;g.beat(.44,260,.55*Math.max(0,1-dist/55),.68)}
  C.aware=lock?1:Math.min(.7,seen+heard);
  g.shadow.show(C.pos.x,C.pos.z,C.yaw+Math.PI,C.phase,clamp(1-dist/36,0,1),.17);
  g.animate(dt,0,true,visible,dist)
 }
 function use(id){
  if(st==='roof'&&id==='dani'&&people.dani.panic&&!decision){
   decision='dani-stayed';people.dani.panic=false;msg('Dani se queda contigo.',2);
   speak(['LUCÍA: Dani. Mírame. Afuera es donde quiere que estés.','DANI: … Está bien. Está bien.']);return true
  }
  if(st==='choose'&&id==='horn'&&!people.ramon.alive){msg('Ramón ya no está. Sal por atrás.',3);return true}
  if(st==='choose'&&(id==='horn'||id==='rear')){
   decision=id;st='launch';t=0;attention=null;msg('',0);
   // The roof hides the initial running pose from inside the aisle.
   departure=C.pos.clone();C.state='search';C.y=2.84;
   C.g.position.set(C.pos.x,C.y,C.pos.z);C.g.rotation.y=id==='horn'?Math.PI:0;
   C.g.visible=true;g.interrupt();
   coach.openRear(true);g.done('choose');g.score(.4);
   fx('door',.23,{pos:soundAt(coach.doorAt.rear,1)});
   if(id==='horn'){
    people.ramon.stayed=true;people.ramon.cower=false;
    fx('horn',.6,{pos:soundAt(coach.doorAt.front,1)});msg('Ramón se queda. Sal por atrás.',10);
    speak('RAMÓN: Váyanse por atrás. Yo lo entretengo.',2)
   }else if(people.ramon.alive)speak('RAMÓN: Voy con ustedes. No me dejen atrás.',2);
   speak('INÉS: Si vuelve, bajo el techo de la luz amarilla.');
   return true
  }
  if(id==='radio'){
   fx('static',.25,{pos:soundAt(world(.25,-coach.L/2+.45),1.3)});
   speak('CENTRAL (radio): …unidad doce, repita su… …grúa al amanecer…');return true
  }
  return false
 }
 function summary(){
  const alive=Object.entries(people).filter(([,p])=>p.alive&&!p.stayed).map(([,p])=>p.name),stayed=Object.values(people).filter(p=>p.stayed).map(p=>p.name);
  return {alive,stayed,taken:taken.map(id=>people[id].name),decision}
 }
 return {reset,tick,use,summary,people,get state(){return st},get vigil(){return vg},skipVigil(){if(vg)vg.skip=true},get hushed(){return !!quiet},end(){
  st='end';g.shadow.hide();g.score(0);sit(people.nico,false)
 }}
}
