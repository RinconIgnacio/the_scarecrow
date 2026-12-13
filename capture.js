// The dropped camera cuts to a second angle. Keep it independent of the
// collision map so even a capture against a wardrobe has a clear silhouette.
function createCapture(C,world,farm){
 const lens=new THREE.PerspectiveCamera(50,1,.03,18);
 const stage=new THREE.Scene(),smooth=THREE.MathUtils.smoothstep;
 const mat=color=>new THREE.MeshPhongMaterial({color,shininess:9});
 function part(parent,geometry,material,x,y,z){
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
 }
 const ball=new THREE.SphereGeometry(1,22,14);
 function oval(parent,m,x,y,z,w,h,d){
  const obj=part(parent,ball,m,x,y,z);obj.scale.set(w,h,d);return obj;
 }
 const drops=[];
 let limb,wound,pool;
 const grip=new THREE.Vector3(),release=new THREE.Vector3();
 const rails=[],folds=[];
 const glow=new THREE.PointLight(0xb8d5ff,0,1.9);
 // In the scene, not the creature: a light that comes and goes with the creature recompiles every material.
 world.add(glow);
 let body,beat=0;
 function build(){
  stage.background=new THREE.Color(0x0b1117);
  stage.fog=new THREE.FogExp2(0x14202c,.145);
  stage.add(new THREE.HemisphereLight(0x94b8d3,0x47302e,.62));
  const rim=new THREE.PointLight(0x91caff,3.1,6);
  rim.position.set(-.3,2.58,.75);stage.add(rim);
  const key=new THREE.PointLight(0xff8460,1.5,4);
  key.position.set(-2.1,1.42,-.58);stage.add(key);
  const board=farm.surface('boards',0x655746,2,1,.025);
  const iron=mat(0x251e19);
  farm.cube(stage,board,0,-.08,0,12,.16,10);
  for(let i=-14;i<=14;i++){
   farm.cube(stage,board,i*.33,1.7,3.8,.3,4,.12).rotation.z=Math.sin(4*i)*.012;
  }
  for(const y of [.35,1.98])farm.cube(stage,board,0,y,3.66,10,.16,.15);
  for(let i=-3;i<=3;i++){
   farm.cube(stage,iron,i*.77,1.6,3.3,.06,4,.07);
  }
  // Folded pinions trail down the back as the shoulders roll forward.
  const hide=farm.surface('dirt',0x463941,1.5,2,.002);
  hide.specular.setHex(0x393436);hide.shininess=10;hide.side=THREE.DoubleSide;
  for(const sign of [-1,1]){
   const geo=new THREE.PlaneGeometry(1,1,36,38),pos=geo.attributes.position;
   for(let i=0;i<pos.count;i++){
    const u=i%37/36,v=Math.floor(i/37)/38;
    const arc=Math.sin(Math.PI*v),ridge=Math.cos(8*Math.PI*u);
    const w=.042+.284*arc**.58;
    pos.setXYZ(i,sign*(.032+w*u+.074*v),
     .84-1.32*v-.15*u+.024*ridge*v,
     -.204-(.143+.08*arc)*Math.sin(u*Math.PI)-.019*ridge-.07*arc);
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
   const vane=C[sign<0?'foldL':'foldR']=new THREE.Group();C.tor.add(vane);
   part(vane,geo,hide,0,0,0);
   vane.visible=false;folds.push(vane);
  }
  const shirt=farm.surface('sack',0x585b50,3,3,.004),denim=farm.surface('sack',0x28313b,3,2,.006);
  const skin=farm.surface('dirt',0x735343,1,1,.005),hair=mat(0x241914);
  body=new THREE.Group();stage.add(body);
  body.position.set(-.43,0,.974);body.rotation.y=-.39;
  oval(body,shirt,-.22,.2,0,.445,.178,.248);
  oval(body,denim,-.61,.17,0,.235,.155,.204);
  oval(body,skin,.172,.2,0,.137,.088,.093);
  oval(body,skin,.358,.188,0,.148,.141,.112);
  oval(body,hair,.39,.163,0,.141,.13,.119);
  oval(body,skin,.306,.322,0,.026,.035,.023);
  oval(body,skin,.349,.181,.105,.027,.043,.016);
  oval(body,denim,-.49,.176,0,.054,.17,.232);
  oval(body,shirt,.105,.197,0,.059,.139,.156);
  for(let i=0;i<5;i++)oval(body,iron,-.08*i,.376-.045*(i-2)**2*.21,0,.012,.009,.011);
  for(const s of [-1,1]){
   oval(body,denim,-1.08,.126,s*.132,.53,.11,.105);
   oval(body,iron,-1.58,.145,s*.14,.148,.14,.095);
   if(s<0)continue;
   oval(body,shirt,.04,.18,s*.21,.132,.114,.124);
   oval(body,shirt,-.093,.13,s*.318,.24,.093,.09).rotation.y=s*.42;
   oval(body,shirt,-.39,.088,s*.394,.185,.076,.07);
   oval(body,skin,-.596,.058,s*.399,.091,.042,.064);
   for(let f=0;f<4;f++)oval(body,skin,-.68,.045,s*(.36+f*.024),.064,.018,.011);
  }
  // The near sleeve splits at the shoulder. The forearm pivots at the
  // monster's grip until release, then tumbles onto the floor.
  const blood=new THREE.MeshPhongMaterial({color:0x500405,specular:0x160d0c,shininess:68});
  const dark=mat(0x230206),bone=mat(0xc6aa83);
  limb=new THREE.Group();stage.add(limb);
  oval(limb,shirt,0,.124,0,.087,.165,.086);
  oval(limb,skin,0,-.136,0,.071,.199,.067);
  oval(limb,skin,0,-.344,.008,.058,.088,.035);
  oval(limb,skin,.053,-.342,.023,.021,.058,.017).rotation.z=.41;
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.025;
   oval(limb,skin,x,-.419+.008*Math.abs(i-2),.017,.013,.055,.013).rotation.x=-.24;
  }
  const sleeve=oval(limb,denim,0,-.025,0,.087,.023,.081);
  sleeve.rotation.z=.08;
  wound=new THREE.Group();limb.add(wound);
  oval(wound,blood,0,.264,0,.091,.056,.091);
  oval(wound,bone,.012,.307,.006,.025,.058,.021);
  for(let i=0;i<21;i++){
   const a=i*2.4,x=.072*Math.cos(a),z=.072*Math.sin(a);
   oval(wound,i%3?blood:dark,x,.228,z,.019,.062+.05*Math.sin(i*5),.022);
  }
  oval(body,blood,.03,.21,-.226,.126,.106,.056);
  for(let i=0;i<28;i++){
   const x=.1-.35*Math.random(),z=-.245+.24*Math.random();
   const y=.2+.178*Math.sqrt(Math.max(0,1-((x+.22)/.445)**2-(z/.248)**2));
   oval(body,i%4?blood:dark,x,y,z,.021+Math.random()*.06,.018,.031);
  }
  pool=new THREE.Group();stage.add(pool);pool.position.set(-.78,.014,.65);
  for(let i=0;i<60;i++){
   const a=2.4*i,r=i/62;
   const size=.32*(1-r)**3+.011;
   oval(pool,i%4?blood:dark,.85*r*Math.cos(a),i*.00008,.68*r*Math.sin(a),size*1.47,.004,size);
  }
  for(let i=0;i<55;i++){
   const drop=oval(stage,blood,0,0,0,.009,.012,.015);
   drops.push({drop,v:new THREE.Vector3(-2.55*Math.random(),.4+2.3*Math.random(),-3.5*Math.random()),delay:Math.random()*.14});
  }
  // Close, out-of-focus edges of two broken stalls frame the recording.
  stage.add(lens);
  for(const side of [-1,1]){
   const rail=farm.cube(lens,board,0,0,-.68,.054,1.95,.061);
   rail.rotation.set(.08,side*.28,-.038*side);
   rails.push(rail);
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,12,64,64,64);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(1,'#000');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const shade=new THREE.MeshBasicMaterial({color:0x050303,alphaMap:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false});
  function shadow(x,z,w,d){
   const m=part(stage,new THREE.PlaneGeometry(w,d),shade,x,.009,z);
   m.rotation.x=-Math.PI/2;
  }
  shadow(-.94,.92,3.25,1.44);
  shadow(0,.18,2.6,2.7);
 }
 function reset(){
  if(C.g.parent!==world)world.add(C.g);
  glow.intensity=0;C.coat.rotation.set(0,0,0);C.hat.visible=true;
  for(const side of ['L','R']){
   C['l'+side].position.y=1.15;
   for(const prefix of ['l','k','boot','a','e'])C[prefix+side].rotation.set(0,0,0);
  }
  for(const vane of folds)vane.visible=false;
  C.wL.visible=C.wR.visible=true;
  C.cheekL.rotation.y=C.cheekR.rotation.y=0;
  release.set(0,0,0);beat=0;
 }
 function roar(t){
  if(!body)build();
  const open=smooth(t,0,.33)*(1-smooth(t,1.22,1.8));
  C.cheekL.rotation.y=.403*open;C.cheekR.rotation.y=-.403*open;
  C.hat.rotation.x=.067-.041*open;
  C.head.rotation.x-=open*.098;
  C.head.rotation.y=.109*Math.sin(5*t);
  C.tails.rotation.set(.25*open,.12*Math.sin(7*t),-.06);
  glow.intensity=.42+.34*open;
  C.g.updateMatrixWorld(true);C.head.localToWorld(glow.position.set(.28,-.21,.54));
 }
 // Solve the two arm segments in torso space. Keep the elbow outside the
 // ribs, and constrain the wrist to the sleeve rather than stretching it.
 function grasp(target){
  const arm=C.aL,elbow=C.eL;
  const wrist=new THREE.Vector3(-.009,-.474,.14);
  C.g.updateMatrixWorld(true);
  const delta=C.tor.worldToLocal(target.clone()).sub(arm.position);
  const a=elbow.position.length(),b=wrist.length();
  const d=THREE.MathUtils.clamp(delta.length(),Math.abs(a-b)+.001,a+b-.001);
  delta.normalize();
  const along=(d*d+a*a-b*b)/(2*d);
  const bend=new THREE.Vector3(-1,.12,-.18);
  bend.addScaledVector(delta,-bend.dot(delta)).normalize();
  const joint=bend.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(delta,along);
  arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize());
  const tip=delta.multiplyScalar(d).sub(joint).applyQuaternion(arm.quaternion.clone().invert());
  elbow.quaternion.setFromUnitVectors(wrist.clone().normalize(),tip.normalize());
  return wrist;
 }
 function feed(t,gameCamera,still,fx){
  const camera=lens;camera.aspect=gameCamera.aspect;
  if(!body)build();
  if(C.g.parent!==stage)stage.add(C.g);
  for(const vane of folds)vane.visible=true;
  C.g.position.set(0,0,0);C.g.rotation.set(0,0,0);
  const first=smooth(t,.27,.75)-smooth(t,1.12,1.54);
  const brace=smooth(t,1.42,1.92)-smooth(t,2.15,2.53);
  const pull=smooth(t,2.08,2.56)-smooth(t,2.77,3.45);
  const bite=first+brace+smooth(t,3.34,3.78);
  if(t>=.72&&beat===0){fx('bite3',.32);beat++}
  if(t>=2.09&&beat===1){fx('bite2',.49,{rate:.84});beat++}
  if(t>=3.64&&beat===2){fx('bite3',.39,{rate:.77});beat++}
  C.tor.position.set(-.16-.055*Math.sin(4*t),.67-.11*bite+.085*pull,.01);
  C.tor.rotation.set(1.05+.49*bite-.37*pull,-.16-.31*pull,.11*Math.sin(t*3));
  C.head.rotation.set(.28+.16*bite,-.2,-.08+.13*Math.sin(t*7));
  C.tails.rotation.set(-.79-.32*bite,.12*Math.sin(t*4),.18*pull);
  glow.intensity=0;
  C.clawL.rotation.z=.55*brace+.37*pull;
  C.clawR.rotation.z=-.27*bite;
  C.coat.rotation.set(.18-.28*bite+.114*pull,.08*Math.sin(t*3),.08);
  for(const side of ['L','R']){
   const sign=side==='L'?-1:1,wing=C['w'+side];
   C['l'+side].position.y=.62;
   C['l'+side].rotation.x=-1.12;
   C['k'+side].rotation.x=2.27;
   C['boot'+side].rotation.x=-1.15;
   C['a'+side].rotation.set(-1.71-1.16*bite+.46*pull,0,sign*(.15+.45*pull));
   C['e'+side].rotation.set(.52+.44*bite-.61*pull,0,0);
   wing.visible=false;
   folds[sign<0?0:1].rotation.set(-.08-.15*bite,sign*(-.13-.05*pull),sign*.055);
  }
  body.rotation.z=.035*first+.14*brace;
  body.position.z=.974-.1*brace;
  const rip=t-2.30;
  wound.visible=rip>=0;
  pool.scale.setScalar(.53+.51*smooth(rip,0,2));
  // Track the palm during the pull. The severed arm moves freely after release.
  const yank=smooth(t,2.22,2.62);
  const swing=smooth(t,2.16,2.6);
  const hold=smooth(t,1.39,1.89)-smooth(t,2.78,3.49);
  limb.position.set(-.58,.17,.627);
  if(hold>0){
   const shoulder=C.aL.quaternion.clone(),forearm=C.eL.quaternion.clone();
   grip.set(-.58-.47*yank,.17+.878*yank,.627-.07*yank);
   const actual=grasp(grip);
   C.aL.quaternion.slerp(shoulder,1-hold);
   C.eL.quaternion.slerp(forearm,1-hold);
   C.g.updateMatrixWorld(true);
   limb.position.lerp(C.eL.localToWorld(actual),hold);
  }
  limb.rotation.set(.46-.69*swing,.22,-1.16+1.53*swing);
  if(t<=2.74)release.copy(limb.position);
  if(t>2.74&&release.lengthSq()===0)release.set(-1.22,1.29,.5);
  if(t>2.74){
   const duration=Math.sqrt(Math.max(.01,(release.y-.094)/4.905));
   const fall=Math.min(duration,t-2.74),k=fall/duration;
   limb.position.set(release.x-.15*k,release.y-4.905*fall*fall,release.z-.96*k);
   limb.rotation.set(-.23+.26*k,.22+.14*k,.37+1.2*k);
  }
  for(const {drop,v,delay} of drops){
   const time=rip-delay;
   drop.visible=time>=0;
   if(!drop.visible)continue;
   const travel=Math.min(time,(v.y+Math.sqrt(v.y*v.y+9.81*.84))/9.81);
   const height=.84+v.y*travel-4.905*travel**2;
   drop.position.set(-.633+travel*v.x,Math.max(.018,height),.67+travel*v.z);
   drop.scale.set(height>.02?.005:.018,height>.02?.019:.003,height>.02?.009:.027);
  }
  camera.position.set(-1.61,still?1.022:1.022+.018*t,-1.745);
  camera.lookAt(-.515,.645+(still?0:.135*pull),.45);
  if(!still)camera.rotateZ(-.055);
  camera.fov=Math.max(43,Math.min(85,54/camera.aspect));
  camera.updateProjectionMatrix();
  const edge=.68*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
  rails[0].position.x=-edge*.88;
  rails[1].position.x=edge*.96;
 }
 return {stage,lens,reset,roar,feed,glow,prepare(){if(!body)build()}};
}
