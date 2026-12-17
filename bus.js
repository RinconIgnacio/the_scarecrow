// The stranded charter bus: a playable set piece on the county road north of
// the Ibarra farm (docs/CINEMATIC_STORYLINE.md, Act IV, development prototype).
// Built from boxes like the farm buildings and kept on the z axis, so every
// collider stays an axis-aligned box. The director below owns the hunter
// until the group leaves the bus; then the regular predator AI takes over.
function buildCoach(g){
 const {scene,cols,figure,touch,height}=g;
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
  paint:phong(0x9b9585,{specular:0x1e1e1e,shininess:26}),stripe:phong(0x2b4f4f,{specular:0x222222,shininess:30}),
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
  box(.06,.55,L,M.skirt,s*W/2,.42,0);
  box(.06,.62,L,M.paint,s*W/2,.99,0);
  box(.065,.1,L,M.stripe,s*(W/2+.002),1.2,0);
  box(.06,.42,L,M.paint,s*W/2,2.5,0);
 }
 box(W,.12,L,M.paint,0,2.77,0);
 for(const s of sides){const r=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,L,8,1,false,s>0?0:Math.PI,Math.PI/2),M.paint);r.rotation.x=Math.PI/2;r.rotation.y=s>0?0:0;r.position.set(s*(W/2-.16),2.66,0);r.castShadow=true;root.add(r)}
 // Rear wall with tail lights; front with windscreen and headlights.
 box(W,2.25,.08,M.paint,0,1.6,L/2);box(W,.45,.1,M.skirt,0,.42,L/2);
 const tails=sides.map(s=>box(.22,.4,.04,M.red,s*.98,1.05,L/2+.05));
 box(W,.95,.1,M.paint,0,.95,-L/2);box(W,.32,.1,M.skirt,0,.38,-L/2);box(W,.35,.1,M.paint,0,2.55,-L/2);
 const heads=sides.map(s=>box(.32,.16,.04,M.head,s*.86,.78,-L/2-.06));
 // Bumper, destination sign and mirrors give the front its silhouette.
 box(W+.06,.18,.16,M.skirt,0,.42,-L/2-.08);box(W+.06,.18,.16,M.skirt,0,.42,L/2+.08);
 const sign=box(1.7,.2,.03,new THREE.MeshBasicMaterial({color:0xff9b3a}),0,2.58,-L/2-.06);
 for(const s of sides){box(.05,.05,.55,M.skirt,s*(W/2+.25),2.25,-L/2-.1);box(.06,.38,.2,M.skirt,s*(W/2+.5),2.05,-L/2-.35)}
 box(1.3,.22,2.2,M.skirt,0,2.94,1.2);   // roof air conditioner
 const hazards=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([s,e])=>box(.12,.08,.12,M.amber,s*(W/2+.01),2.62,e*(L/2-.1)));
 // Windows: one pane per bay, so one can crack and one can break.
 const windows=[];
 const bay=1.2,first=-L/2+1.9;
 for(const s of sides)for(let i=0;i<8;i++){
  const z=first+i*bay+bay/2;if(s>0&&z<-L/2+2.2)continue;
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
 // Wheels: the rear pair sits flat on cut tyres.
 const wheel=new THREE.CylinderGeometry(.5,.5,.32,16);wheel.rotateZ(Math.PI/2);
 for(const s of sides)for(const [z,flat] of [[-L/2+2.1,false],[L/2-2.6,true]]){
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
 const beam=new THREE.SpotLight(0xfff0d0,2.2,42,.42,.6,1.4);beam.position.set(0,.9,-L/2-.2);beam.target.position.set(0,0,-L/2-20);root.add(beam,beam.target);
 const blink=new THREE.PointLight(0xff9a2a,0,10,2);blink.position.set(0,2.9,0);root.add(blink);
 // Colliders (world space): the shell with its two doorways, and the seat banks.
 const wx=a=>X+a,wz=b=>Z0+b,c=(x0,x1,z0,z1,o={})=>{const e={x0:wx(x0),x1:wx(x1),z0:wz(z0),z1:wz(z1),...o};cols.push(e);return e};
 const shell=[
  c(-W/2-.05,-W/2+.05,-L/2,L/2-1.6),c(-W/2-.05,-W/2+.05,L/2-.7,L/2),
  c(W/2-.05,W/2+.05,-L/2+1.6,L/2),c(-W/2,W/2,-L/2-.05,-L/2+.05),c(-W/2,W/2,L/2-.05,L/2+.05),
  c(-W/2,W/2,-L/2,-L/2+.6,{low:1,top:1.25})
 ];
 const frontGap=c(W/2-.05,W/2+.05,-L/2+.6,-L/2+1.6),rearGap=c(-W/2-.05,-W/2+.05,L/2-1.6,L/2-.7);
 const banks=sides.map(s=>c(s>0?W/2-.95:-W/2+.05,s>0?W/2-.05:-W/2+.95,start-.25,start+(rows-1)*pitch+.4,{low:1,top:1.35}));
 const away={x0:1e9,x1:1e9,z0:1e9,z1:1e9};
 const all=[...shell,frontGap,rearGap,...banks],saved=all.map(e=>({...e}));
 const setGap=(e,open)=>{const i=all.indexOf(e);Object.assign(e,open?away:saved[i])};
 return {root,X,Z0,L,W,H,front,rear,windows,door,leaf,hatch,cabin,strips,beam,blink,hazards,heads,tails,radio,led,M,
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
 const {coach,C,P,fx,speak,msg,soundAt,inView,figure,THREE}=g;
 const V=THREE.Vector3,here=new V(),tmp=new V();
 // Four people besides Lucía. Nico is the existing cast figure.
 const people={
  nico:{fig:g.nico,name:'Nico'},
  ramon:{fig:figure(g.lambert(0x3b4552),g.lambert(0x26272a),'cap'),name:'Ramón'},
  ines:{fig:figure(g.lambert(0x6a2f2a),g.lambert(0x2c2a33),null),name:'Inés'},
  dani:{fig:figure(g.lambert(0x4b5a3a),g.lambert(0x31353b),null),name:'Dani'}
 };
 const spots={nico:[.76,2.7],ramon:[-.68,-4.5],ines:[.76,-.95],dani:[-.76,1.45]};
 let st,t,beat,saved,lead,taken,decision,watchT,roofZ,windowAt,stepT,dust,flick,quiet;
 const world=(x,z)=>here.set(coach.X+x,0,coach.Z0+z);
 function put(id,x,z){const p=people[id];world(x,z);p.fig.position.set(here.x,g.height(here.x,here.z),here.z);p.fig.rotation.set(0,Math.PI,0);p.fig.visible=true;p.alive=true;p.follow=false;p.slow=false;p.stayed=false;p.panic=false;p.cower=false;sit(p,true)}
 // Reuse the campaign's articulated elbows and knees. This also returns Nico
 // to a neutral pose when the player leaves the coach episode.
 function sit(p,on){
  const f=p.fig;
  poseDouble(f,'reset');p.rig=doubleJoints.get(f);p.seated=on;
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
  st='settle';t=0;beat=0;hold=0;noiseT=6;rush=0;returning=false;attention=null;escT=0;overDone=0;dive=null;bust=0;saved=null;lead=null;taken=[];decision=null;watchT=0;roofZ=coach.L/2;windowAt=null;stepT=0;flick=0;quiet=0;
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
 const owns=()=>st!=='escape'&&st!=='end';
 // Idle life: breathing, small weight shifts and heads that turn to a sound.
 let attention=null,leave=0,hold=0;
 function passengerPose(p,dt,k){
  const f=p.fig,blend=1-Math.exp(-12*dt);
  p.duck+=((p.cower||p.follow&&P.crouch?1:0)-p.duck)*blend;
  const duck=p.duck,lookUp=attention?.y>2.5&&!p.cower;
  f.head.rotation.x+=((lookUp?-.58:p.cower?.25:-.1*duck)-f.head.rotation.x)*blend;
  f.upper.rotation.x=.04+.018*Math.sin(k*1.7)+.4*duck+(p.panic?.23:0);
  f.upper.rotation.z=.02*Math.sin(k*.6);
  if(p.seated){
   if(p!==people.ramon)for(const {side,arm,elbow} of p.rig){
    arm.rotation.x=-.18-1.28*duck;
    elbow.rotation.set(-1.05-.86*duck,0,-side*.5*duck)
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
    if(p.seated){sit(p,false);f.position.x=coach.X}
    const target=p.follow===true?P.pos:people[p.follow].fig.position,dx=target.x-f.position.x,dz=target.z-f.position.z,d=Math.hypot(dx,dz);
    const want=p.follow===true?1.7:1.5;
    if(d>want){const s=Math.min(d-want,dt*(p.slow?1.6:d>5?4.6:3.2)),nx=f.position.x+dx/d*s,nz=f.position.z+dz/d*s;tmp.set(nx,0,nz);g.collide(tmp,.25);f.position.x=tmp.x;f.position.z=tmp.z;
     f.rotation.y=Math.atan2(dx,dz)}
    f.position.y=g.height(f.position.x,f.position.z)
   }
   passengerPose(p,dt,k)
  }
 }
 const look=(x,z,y=0)=>{attention=new V(x,y,z)};
 // The hunter, staged: standing in the field, crossing over, on the roof, at a window.
 function stage(x,y,z,yaw,fly){C.pos.set(x,0,z);C.y=y;C.yaw=yaw;C.fly=fly;C.g.visible=true}
 function animate(dt,moved,air){g.animate(dt,moved,air,false,Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z))}
 function lights(dt){
  // The hazards tick on the roof corners; the strips buzz and dip when weight lands above.
  const on=g.now()%1.1<.55;for(const h of coach.hazards)h.material.color.setHex(on?0xff8a1c:0x2a1600);coach.blink.intensity=on?.8:0;
  flick=Math.max(0,flick-dt);const dip=flick>0?(Math.random()<.5?.1:1):1;
  coach.cabin.forEach((l,i)=>{const dead=beat>=3&&i===0||beat>=5;l.intensity=dead?0:(i?1:1.15)*dip;coach.strips[i].material.color.setHex(dead?0x202322:0xdfeae4)})
 }
 function crack(w){if(w.cracked||w.broken)return;w.cracked=true;w.pane.material=coach.M.cracked;fx('glass',.2,{pos:soundAt(tmp.set(w.x,0,w.z),1.7),rate:1.25})}
 function smash(w){w.broken=true;w.pane.visible=false;fx('glass',.6,{pos:soundAt(tmp.set(w.x,0,w.z),1.7),rate:.8});fx('roar',.35,{pos:soundAt(tmp,1.5),rate:.9})}
 function tick(dt){
  t+=dt;idle(dt);
  if(st==='diner'){if(t>4)attention=null;return}
  lights(dt);
  const inside=coach.inside(P.pos.x,P.pos.z);
  if(st==='settle'){
   if(t>1.5&&beat===0){beat=1;speak(['DANI: ¿Estamos todos?', 'RAMÓN: Cinco con el chofer.', 'RAMÓN: Las dos de atrás. Algo las cortó, no fue un clavo.']);look(coach.X,coach.front)}
   if(t>7&&beat===1&&!g.talking()){beat=2;speak(['INÉS: Hay alguien en la carretera. Allá, donde se acaba la luz.','DANI: No veo nada. ¿Dónde?']);attention=world(-.35,-coach.L/2-15).clone()}
   // The figure stands on the road where the headlights give out, 15 m ahead.
   // It stays while nobody watches it closely. Watched too long, it turns and
   // walks off into the corn. Once nobody is looking, it is simply gone.
   if(beat>=2&&beat<3){
    if(!C.g.visible){const f=world(-.35,-coach.L/2-15);stage(f.x,0,f.z,0,false);leave=0}
    const seen=g.looking(C.pos,P.zoom?.12:.07)&&(P.zoom||P.nv);
    if(seen)watchT+=dt;
    if(watchT>4.5&&!leave){leave=1;fx('swish',.3,{pos:soundAt(C.pos,1),rate:.7})}
    if(leave){C.yaw+=(Math.PI/2-C.yaw)*Math.min(1,dt*3);C.pos.x+=dt*1.25;C.phase+=dt*1.25*(C.gaitPace||2.8);animate(dt,1.25*dt,false)}else animate(dt,0,false);
    const gone=leave&&C.pos.x>coach.X+4.6;
    if(gone||(watchT>1.2||t>40)&&!g.looking(C.pos,.6)){C.g.visible=false;beat=3;st='pass';t=0;attention=null;
     speak(watchT>1.2?['LUCÍA: Ya no está.','INÉS: Estaba ahí. Lo viste tú también.']:['INÉS: Ya no está. Estaba ahí, te lo juro.']);g.done('field')}
   }
   return
  }
  if(st==='pass'){
   // A long silence, then something heavy crosses over the roof.
   if(!quiet&&g.talking()&&hold<10){hold+=dt;t=Math.min(t,2.5)}
   if(t>4&&!quiet){quiet=1;hold=0}
   if(t>6.5){
    const k=(t-6.5)/2.4;
    stage(coach.X+40-80*k,9-3*Math.sin(Math.PI*k),coach.Z0+10-20*k,-Math.PI/2-.3,true);C.phase+=dt*7;animate(dt,0,true);
    if(k>.42&&!saved){saved=1;flick=.8;fx('flap',.7,{pos:soundAt(world(0,0),3.4),rate:.6});fx('wood0',.4,{pos:soundAt(world(0,0),3),rate:.55});look(coach.X,coach.Z0,3)}
    if(k>=1){C.g.visible=false;st='roof';t=0;quiet=0;speak(['DANI: ¿Qué fue eso? ¿Qué fue eso?','RAMÓN: Un búho. Es un búho, muchacho.'])}
   }
   return
  }
  if(st==='roof'){
   // Footsteps walk the roof from the back toward the driver. Dust sifts
   // down where each one lands. The cabin stays lit until the front strip fails.
   if(t>5){
    stepT-=dt;
    if(stepT<=0&&roofZ>-coach.L/2+1){
     if(roofZ===coach.L/2)msg('[Pasos en el techo hacia el frente]',4);
     stepT=.85+Math.random()*.4;roofZ-=.9;const p=world(.3*Math.sin(roofZ),roofZ);
     fx('boots'+(Math.floor(-roofZ*3)%3+3)%3,.34,{pos:soundAt(p,coach.H),rate:.62,muffle:true});fx('wood0',.18,{pos:soundAt(p,coach.H),rate:.5,delay:.12});
     flick=.25;look(p.x,p.z,3);g.dust(p,coach.H-.4)}
    if(roofZ<=-1.5&&beat<4){beat=4;speak(['DANI: Está encima. Abran la puerta, me voy.','RAMÓN: ¡Siéntate! Afuera no hay nada que hacer.']);msg('Acércate a Dani y detenlo.',5);people.dani.panic=true}
    if(people.dani.panic&&!decision){
     // Dani heads for the front door unless Lucía stops him.
     if(people.dani.seated){sit(people.dani,false);people.dani.fig.position.x=coach.X;fx('cloth',.2,{pos:soundAt(people.dani.fig.position,1)})}
     const f=people.dani.fig,door=world(.6,-coach.L/2+1.4),dx=door.x-f.position.x,dz=door.z-f.position.z,d=Math.hypot(dx,dz);
     if(d>.3){const s=Math.min(d,dt*1.1);f.position.x+=dx/d*s;f.position.z+=dz/d*s;f.rotation.y=Math.atan2(dx,dz)}
     else{decision='dani-left';coach.openFront(true);fx('door',.3,{pos:soundAt(f.position,1.2)});people.dani.leave=0}
    }
    if(decision==='dani-left'){
     const f=people.dani.fig,p=people.dani;p.leave+=dt;f.position.x+=dt*2.6;f.rotation.y=Math.PI/2;
     if(p.leave>2.4&&p.alive){p.alive=false;f.visible=false;taken.push('dani');fx('cutCry',.4,{pos:soundAt(f.position,1.5)});fx('flap',.6,{pos:soundAt(f.position,4)});coach.openFront(false);
      speak(['INÉS: ¡Dani!','RAMÓN: Cierren. Cierren la puerta.']);g.done('dani');st='window';t=0;hold=0}
    }
    if(decision==='dani-stayed'){g.done('dani');st='window';t=0;hold=0}
    return
   }
   return
  }
  if(st==='window'){
   // It comes down the side where people are, puts a hand on the glass,
   // and breaks one pane. Then it lets go, and the front strip dies.
   if(!windowAt){
    // Pick a side, then the busiest bay on it. The sound and crack tell you where.
    const side=Math.random()<.5?-1:1;
    let best=null,score=-1;
    for(const w of coach.windows){if(w.front||w.side!==side)continue;let s=0;for(const p of Object.values(people))if(p.alive&&p.fig.visible)s+=1/(1+Math.abs(p.fig.position.z-w.z));if(s>score){score=s;best=w}}
    windowAt=best||coach.windows[0];
   }
   const w=windowAt;
   // Let the cabin finish talking, then a beat of quiet before the hand.
   if(!w.cracked&&g.talking()&&hold<10){hold+=dt;t=Math.min(t,1.5)}
   if(t>3&&t<9){stage(w.x+.55*w.side,.0,w.z,-Math.PI/2*w.side,false);animate(dt,0,false);look(w.x,w.z,1.7)}
   if(t>4.2&&!w.cracked){crack(w);beat=5;msg((w.x-P.pos.x)*Math.cos(P.yaw)-(w.z-P.pos.z)*Math.sin(P.yaw)>0?'[Cruje el vidrio a la derecha]':'[Cruje el vidrio a la izquierda]',2.4)}
   if(t>6.6&&!w.broken){smash(w);flick=1.2;for(const p of Object.values(people))if(p.alive)p.cower=true}
   if(t>9&&C.g.visible){C.g.visible=false;fx('flap',.55,{pos:soundAt(tmp.set(w.x,4,w.z),4),rate:.66});attention=null}
   if(t>11){st='choose';t=0;for(const p of Object.values(people))p.cower=false;
    speak(['INÉS: La casa con la luz. Cruzando el maíz, al suroeste. Tendrán teléfono.','RAMÓN: Yo no dejo mi autobús. Si toco el claxon viene adelante, por mí.','NICO: Lu. O nos vamos ahora o no nos vamos.']);g.done('window')}
   return
  }
  if(st==='choose'){
   // Either sound the horn (it comes to the front, Ramón stays at the wheel)
   // or slip out of the rear door now, all together, with it on the roof.
   if(!C.g.visible){stage(coach.X+.2,coach.H+.05,coach.Z0+1.2,Math.PI,false);C.roofWalk=true;C.g.visible=false}
   if(t>45&&decision!=='late'){decision='late';speak('INÉS: Se está moviendo otra vez. Decide, Lucía.')}
   return
  }
  if(st==='over'){
   for(const p of Object.values(people))if(p.follow)p.cower=P.crouch;
   const sp=overLast?Math.hypot(P.pos.x-overLast.x,P.pos.z-overLast.z)/Math.max(dt,1e-3):0;overLast=(overLast||new V()).set(P.pos.x,0,P.pos.z);
   if(t>1&&t<4.2&&sp>.6&&!P.crouch)bust=1;
   const k=Math.min(1,t/5.2);
   if(!dive){
    here.lerpVectors(overFrom,overTo,k);stage(here.x,7+9*Math.abs(k-.5),here.z,Math.atan2(overTo.x-overFrom.x,overTo.z-overFrom.z),true);C.phase+=dt*(5+4*Math.abs(k-.5));animate(dt,0,true);
    if(k>.42&&Math.abs(k-.42)<dt/5.2)fx('flap',.9,{pos:soundAt(C.pos,C.y),rate:.5});
    if(bust&&k>.46){const id=tail();if(id){dive={id,from:C.pos.clone(),y:C.y,t:0};fx('roar',.5,{pos:soundAt(C.pos,C.y),rate:.85})}}
   }else{
    dive.t+=dt;const f=people[dive.id].fig.position,q=Math.min(1,dive.t/.55);
    stage(dive.from.x+(f.x-dive.from.x)*q,dive.y*(1-q)*(1-q),dive.from.z+(f.z-dive.from.z)*q,C.yaw,true);C.phase+=dt*3;animate(dt,0,true);
    if(q>=1){take(dive.id);finishOver(false)}
   }
   if(!dive&&k>=1){C.g.visible=false;finishOver(true)}
   return
  }
  if(st==='horn'){
   // The hunter drops onto the hood and tears at the windscreen while the
   // others leave by the back.
   const w=coach.windows.find(x=>x.front);
   if(t>1.2){stage(coach.X,0,coach.front-1.3,0,false);animate(dt,0,false)}
   if(t>2.6&&!w.cracked)crack(w);
   if(t>4.4&&!w.broken)smash(w);
   if(t>1.5&&t<12&&Math.floor(t/1.6)!==Math.floor((t-dt)/1.6))fx('horn',.45,{pos:soundAt(world(0,-coach.L/2),1),length:.7});
   if(!coach.rearOpen&&t>1.8){coach.rearOpen=true;coach.openRear(true);fx('door',.25,{pos:soundAt(coach.doorAt.rear,1)})}
   // The group follows Lucía out at once; the hunter stays on the hood
   // while the horn lasts, then turns to the field.
   if(!inside&&!coach.leaving){coach.leaving=true;let prev=true;for(const id of ['nico','ines','dani']){const p=people[id];if(!p.alive)continue;p.follow=prev;prev=id}}
   if(t>11||coach.leaving&&Math.hypot(P.pos.x-coach.X,P.pos.z-coach.Z0)>30)escape('horn');
   return
  }
 }
 function finishOver(passed){
  st='escape';t=0;for(const p of Object.values(people))p.cower=false;
  if(passed){returning=true;msg('Camina. Si corres, te oye.',4);Object.assign(C,{state:'wait',timer:10,fly:true,y:12});C.g.visible=false;if(people.ines.alive)speak(['INÉS: … Se fue. Sigue, despacio.'])}
 }
 function escape(how){
  st='escape';C.roofWalk=false;attention=null;coach.leaving=false;
  let prev=true;for(const id of ['nico','ines','ramon','dani']){const p=people[id];if(!p.alive||!p.fig.visible)continue;if(id==='ramon'&&how==='horn'){p.fig.position.copy(world(-.7,-coach.L/2+1.4));p.stayed=true;continue}p.follow=prev;prev=id}
  if(how==='horn'){
   // It is busy at the front. It turns to the field when the horn stops.
   Object.assign(C,{state:'search',search:25,aware:.4,fly:false,y:0,check:null,approach:null});C.tgt.copy(world(0,-coach.L/2-2));C.last.copy(C.tgt);C.g.visible=true
  }else{
   Object.assign(C,{state:'search',search:30,aware:.55,fly:true,y:coach.H+.2,check:null,approach:null});C.pos.copy(world(0,1));C.tgt.copy(coach.doorAt.rear);C.last.copy(C.tgt);C.g.visible=true
  }
  if(how==='rear')g.done('choose')
 }
 // While outside, a companion caught in the open is taken and the hunter
 // leaves with them: one loss, then relief before it comes back.
 let rush=0,returning=false,noiseT=6,escT=0,overDone=0,overFrom=null,overTo=null,bust=0,dive=null,overLast=null;
 function take(id){
  const p=people[id];p.alive=false;p.fig.visible=false;taken.push(id);fx('cutCry',.45,{pos:soundAt(p.fig.position,1.5)});
  for(const q of Object.values(people))if(q.follow===id)q.follow=p.follow;
  speak({nico:'LUCÍA: ¡Nico! ¡NICO!',ramon:'RAMÓN: ¡Lucía!',ines:'INÉS: ¡Lucía!',dani:'DANI: ¡Lucía!'}[id]);
  Object.assign(C,{state:'wait',timer:14,fly:true,y:12});C.g.visible=false
 }
 // The last of the line: the follower nobody follows.
 const tail=()=>Object.keys(people).find(id=>{const p=people[id];return p.alive&&p.follow&&p.fig.visible&&!Object.values(people).some(q=>q.alive&&q.follow===id)});
 function escapeTick(dt){
  idle(dt);lights(dt);
  // Four people through dry corn are heard. Crouched, the group slows and
  // the sound carries less; out on the road or the grass it carries least.
  // Once, deep in the corn, it passes low over the group. Down and still,
  // it goes by. Walking upright, it drops on whoever is last in line.
  escT+=dt;
  if(!overDone&&escT>12&&C.state!=='hunt'&&Math.hypot(P.pos.x-coach.X,P.pos.z-coach.Z0)>20&&tail()){
   overDone=1;st='over';t=0;bust=0;dive=null;overLast=null;C.state='wait';
   const d=tmp.set(P.pos.x-coach.X,0,P.pos.z-coach.Z0).normalize();overFrom=P.pos.clone().addScaledVector(d,-34);overTo=P.pos.clone().addScaledVector(d,34);
   fx('flap',.8,{pos:soundAt(overFrom,10),rate:.55});fx('heart',.5);msg('Agáchate y no te muevas.',5);
   if(people.nico.alive)speak('NICO: Arriba. ¡Al suelo! ¡Nadie se mueva!');
   return}
  // After a clean pass the hunter is still circling. A sustained sprint
  // brings it back from the far end of the pass to the last sound it heard.
  if(returning){
   rush=P.sprint?rush+dt:0;
   if(C.state!=='wait'||C.timer<=0)returning=false;
   else if(rush>=.9){
    returning=false;
    C.g.visible=true;C.last.copy(P.pos);C.pv.setScalar(0);
    C.yaw=Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
    Object.assign(C,{state:'hunt',aware:1,lost:0,clue:'noise',hold:.95,approach:null,check:null});
    fx('roar',.48,{pos:soundAt(C.pos,C.y)});
    msg('¡Vuelve! Agáchate entre el maíz.',3)
   }
  }
  noiseT-=dt;
  if(noiseT<=0&&P.moving){const group=Object.values(people).filter(p=>p.alive&&p.follow).length,corn=g.inCorn(P.pos);
   noiseT=P.crouch?6:3.5;if(group)g.noise(P.pos.clone(),(corn?16:9)*(P.crouch?.5:1)+2*group)}
  for(const p of Object.values(people))if(p.follow)p.slow=P.crouch;
  if(C.g.visible&&C.y<1.6)for(const [id,p] of Object.entries(people)){
   if(!p.alive||!p.follow||!p.fig.visible)continue;
   // Searching the rows does not reveal someone crouched in the corn.
   if(C.state!=='hunt'&&P.crouch&&g.inCorn(p.fig.position))continue;
   if(Math.hypot(p.fig.position.x-C.pos.x,p.fig.position.z-C.pos.z)<1.3){take(id);break}
  }
 }
 function use(id){
  if(st==='roof'&&id==='dani'&&people.dani.panic&&!decision){decision='dani-stayed';people.dani.panic=false;msg('Dani se queda contigo.',2);speak(['LUCÍA: Dani. Mírame. Afuera es donde quiere que estés.','DANI: … Está bien. Está bien.']);return true}
  if(st==='choose'&&id==='horn'){decision='horn';st='horn';t=0;fx('horn',.6,{pos:soundAt(world(0,-coach.L/2),1)});g.done('choose');msg('Ramón se queda. Sal por atrás.',10);speak(['RAMÓN: Váyanse por atrás. Yo lo entretengo.','LUCÍA: ¡Ramón, ven con nosotros!','RAMÓN: ¡Ya!']);return true}
  if(st==='choose'&&id==='rear'){decision='rear';coach.openRear(true);fx('door',.22,{pos:soundAt(coach.doorAt.rear,1)});speak(['NICO: Despacio. Uno por uno.','RAMÓN: Voy con ustedes. No me dejen atrás.']);escape('rear');return true}
  if(id==='dani'){msg('Dani tiembla, pero no se mueve. Todavía.',2);return true}
  if(id==='horn'||id==='rear'){msg('Todavía no.',1.5);return true}
  if(id==='radio'){fx('static',.25,{pos:soundAt(world(.25,-coach.L/2+.45),1.3)});speak(st==='settle'?'CENTRAL (radio): …unidad doce, repita su… …grúa al amanecer…':'CENTRAL (radio): …no se muevan del vehículo… …repito…');return true}
  return false
 }
 function summary(){
  const alive=Object.entries(people).filter(([,p])=>p.alive&&!p.stayed).map(([,p])=>p.name),stayed=Object.values(people).filter(p=>p.stayed).map(p=>p.name);
  return {alive,stayed,taken:taken.map(id=>people[id].name),decision}
 }
 return {reset,tick,escapeTick,owns,use,summary,people,get state(){return st},get hushed(){return !!quiet},end(){st='end';sit(people.nico,false)}}
}
