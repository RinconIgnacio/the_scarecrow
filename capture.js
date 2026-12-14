// The dropped camera cuts to a second angle. Keep it independent of the
// collision map so even a capture against a wardrobe has a clear silhouette.
function createCapture(C,world,farm){
 const lens=new THREE.PerspectiveCamera(50,1,.03,18);
 const stage=new THREE.Scene(),smooth=THREE.MathUtils.smoothstep;
 const mat=color=>new THREE.MeshPhongMaterial({color,shininess:9});
 function part(parent,geometry,material,x,y,z){
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
 }
 const body=new THREE.Group(),limb=new THREE.Group(),wound=new THREE.Group();
 stage.add(body,limb);limb.add(wound);
 const joints={};
 const ready=loadActorModel('assets/traveler.glb').then(({scene})=>{
  scene.traverse(o=>{
   if(o.isBone)joints[o.name]=o;
   if(!o.isSkinnedMesh)return;
   const original=o.material;
   original.map.encoding=THREE.LinearEncoding;
   const cloth=original.name==='Shirt',hair=original.name==='Hair';
   o.material=new THREE.MeshPhongMaterial({
    map:original.map,vertexColors:true,skinning:true,side:THREE.DoubleSide,
    alphaTest:hair?.32:0,specular:cloth?0x08090b:0x171518,shininess:cloth?7:21
   });
   o.frustumCulled=false;original.dispose();
  });
  body.add(scene.getObjectByName('Hips'),scene.getObjectByName('Victim'));
  limb.add(scene.getObjectByName('Sleeve'),scene.getObjectByName('LooseArm'));
 });
 const drops=[];
 let pool,built=false;
 const grip=new THREE.Vector3(),release=new THREE.Vector3();
 const rails=[];
 const glow=new THREE.PointLight(0xb8d5ff,0,1.9);
 // In the scene, not the creature: a light that comes and goes with the creature recompiles every material.
 world.add(glow);
 let beat=0;
 function build(){
  built=true;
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
  body.position.set(-.43,.144,.97);body.rotation.y=-.39;
  const blood=new THREE.MeshPhongMaterial({color:0x3c0304,specular:0x260c0c,shininess:58,side:THREE.DoubleSide});
  const dark=mat(0x250404);
  // Broken edges follow the sleeve and chest as they separate.
  function tornEdge(parent,x,y,z,r,tilt){
   const geo=new THREE.PlaneGeometry(1,1,45,12),v=geo.attributes.position;
   for(let i=0;i<v.count;i++){
    const a=i%46/45*Math.PI*2,t=Math.floor(i/46)/12;
    const radius=r*t*(.94+.08*Math.sin(9*a)+.105*Math.sin(5*a+.5)+.05*Math.sin(18*a));
    const noise=.42*Math.sin(a*15+5*t)+.36*Math.sin(a*6-t*4)+.12*Math.sin(a*31);
    v.setXYZ(i,Math.cos(a)*radius,r*(.31-.23*t+noise*t*.54),Math.sin(a)*radius);
   }
   geo.computeVertexNormals();
   const m=part(parent,geo,blood,x,y,z);m.rotation.x=tilt;
  }
  tornEdge(wound,0,.241,0,.085,.12);
  tornEdge(body,-.018,.019,-.206,.089,-1.32);
  // Wet marks are flat irregular contours on the boards, with narrow radial streaks.
  pool=new THREE.Group();stage.add(pool);pool.position.set(-.67,.009,.72);
  for(let i=0;i<63;i++){
   const a=2.4*i,r=i/63,size=.31*(1-r)**4+.005;
   const geo=new THREE.CircleGeometry(1,38),v=geo.attributes.position;
   for(let j=1;j<v.count;j++){
    const w=.91+.135*Math.sin(j*1.15+i)+.1*Math.cos(j*3.61);
    v.setXY(j,v.getX(j)*w,v.getY(j)*w);
   }
   const mark=part(pool,geo,i%4?blood:dark,.83*r*Math.cos(a),i*.000048,.71*r*Math.sin(a));
   mark.rotation.set(-Math.PI/2,0,-a);mark.scale.set(size*1.48,size*.79,1);
  }
  const bead=new THREE.SphereGeometry(1,7,5);
  for(let i=0;i<55;i++){
   const drop=part(stage,bead,blood,0,0,0);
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
  glow.intensity=0;C.resetPose();
  release.set(0,0,0);beat=0;
 }
 function roar(t){
  if(!built)build();
  const open=smooth(t,0,.33)*(1-smooth(t,1.22,1.8));
  C.cheekL.rotation.y=.062*open;C.cheekR.rotation.y=-.062*open;
  C.hat.rotation.x=-.033-.041*open;
  C.jaw.rotation.x=.014+.068*open;
  C.head.rotation.x-=open*.098;
  C.head.rotation.y=.109*Math.sin(5*t);
  glow.intensity=.42+.34*open;
  C.g.updateMatrixWorld(true);C.head.localToWorld(glow.position.set(.28,-.21,.54));
 }
 // Solve the two arm segments in torso space. Keep the elbow outside the
 // ribs, and constrain the wrist to the sleeve rather than stretching it.
 function grasp(target){
  const arm=C.aL,elbow=C.eL;
  const wrist=C.clawL.position.clone().add(new THREE.Vector3(-.021,-.093,.036));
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
  if(!built)build();
  if(C.g.parent!==stage)stage.add(C.g);
  C.g.position.set(0,0,0);C.g.rotation.set(0,0,0);
  const first=smooth(t,.27,.75)-smooth(t,1.12,1.54);
  const brace=smooth(t,1.42,1.92)-smooth(t,2.15,2.53);
  const pull=smooth(t,2.08,2.56)-smooth(t,2.77,3.45);
  const bite=first+brace+smooth(t,3.34,3.78);
  if(t>=.72&&beat===0){fx('bite3',.32);beat++}
  if(t>=2.09&&beat===1){fx('bite2',.49,{rate:.84});beat++}
  if(t>=3.64&&beat===2){fx('bite3',.39,{rate:.77});beat++}
  C.tor.position.set(-.178-.055*Math.sin(4*t),.665-.17*bite+.085*pull,.01);
  C.tor.rotation.set(1.05+.49*bite-.37*pull,-.16-.31*pull,.11*Math.sin(t*3));
  C.head.rotation.set(.28+.16*bite,-.2,-.08+.13*Math.sin(t*7));
  glow.intensity=0;
  C.clawL.rotation.z=.21*brace+.12*pull;
  C.clawR.rotation.z=-.27*bite;
  // As the hips lower, let the hem trail behind the knees along the boards.
  // Cancel the parent's forward pitch before adding the cloth's own angle.
  const drape=.84+.24*bite-.08*pull;
  C.coat.rotation.set(drape-C.tor.rotation.x,.08*Math.sin(t*3),.08);
  C.jaw.rotation.x=.02+.062*bite;
  for(const side of ['L','R']){
   const sign=side==='L'?-1:1,wing=C['w'+side];
   C['l'+side].position.y=.62;
   C['l'+side].rotation.set(-.72+.079*sign+.052*pull,0,.1*sign);
   const shin=1.82+.19*bite-.045*pull+.04*sign;
   C['k'+side].rotation.x=shin-C['l'+side].rotation.x;
   C['boot'+side].rotation.x=.02-shin;
   C['a'+side].rotation.set(-1.71-1.16*bite+.46*pull,0,sign*(.15+.45*pull));
   C['e'+side].rotation.set(.52-.13*bite-.61*pull,0,0);
   wing.scale.set(.76,.79,1);
   wing.rotation.set(-.09-.11*bite,sign*1.24,sign*(-.91+.046*pull),'YXZ');
   C['fan'+side].rotation.set(0,0,0);
  }
  const jerk=smooth(t,2.14,2.34)-smooth(t,2.34,2.78);
  const settle=t>2.33?Math.exp(-4*(t-2.33))*Math.sin(14*(t-2.33)):0;
  if(joints.Ribs){
   joints.Ribs.rotation.set(-.07*brace-.24*jerk,.055*first,.073*first+.23*jerk-.08*settle);
   joints.Neck.rotation.set(-.18*first-.19*brace-.25*settle,.09*jerk,-.14*jerk);
   joints.Knee.rotation.set(.045*brace,.064*jerk,.035*settle);
   joints.ArmRest.rotation.z=-.15*jerk+.072*settle;
  }
  body.rotation.z=.008*first+.019*brace;
  body.position.z=.974-.1*brace;
  const rip=t-2.30;
  wound.visible=rip>=0;
  pool.scale.setScalar(.53+.51*smooth(rip,0,2));
  // Track the palm during the pull. The severed arm moves freely after release.
  const yank=smooth(t,2.22,2.62);
  const swing=smooth(t,2.16,2.6);
  const hold=smooth(t,1.39,1.89)-smooth(t,2.78,3.49);
  const fallTime=Math.max(0,t-2.74);
  if(joints.Elbow){
   joints.Elbow.rotation.set(.14+.28*swing-.17*settle,.08*hold,.39-.28*swing-.34*smooth(fallTime,0,.47));
   joints.Wrist.rotation.set(.26*Math.sin(t*6)*hold,-.19+.42*swing,-.21+.24*Math.sin(fallTime*7));
  }
  limb.rotation.set(.05-.28*swing,-.66+.88*swing,-1.49+1.86*swing,'YZX');
  const socket=body.localToWorld(new THREE.Vector3(-.004,.012,-.211));
  limb.position.copy(socket).sub(new THREE.Vector3(0,.244,0).applyQuaternion(limb.quaternion));
  if(hold<1){
   const idleGrip=new THREE.Vector3(-.689+.08*bite,.232+.041*first,.773);
   grasp(idleGrip);
  }
  if(hold>0){
   const shoulder=C.aL.quaternion.clone(),forearm=C.eL.quaternion.clone();
   grip.copy(limb.position).lerp(new THREE.Vector3(-1.05,1.095,.55),yank);
   const actual=grasp(grip);
   C.aL.quaternion.slerp(shoulder,1-hold);
   C.eL.quaternion.slerp(forearm,1-hold);
   C.g.updateMatrixWorld(true);
   limb.position.lerp(C.eL.localToWorld(actual),hold*smooth(t,2.25,2.39));
  }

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
  // Ease back on the lift so the hat and wing tips stay inside the frame.
  const widen=still?1:pull;
  camera.position.set(-1.48-.065*widen,still?1.28:1.28+.021*t,-1.72-.245*widen);
  camera.lookAt(-.575,.63+(still?.1:.16*pull),.47);
  if(!still)camera.rotateZ(-.055);
  camera.fov=Math.max(43,Math.min(85,54/camera.aspect));
  camera.updateProjectionMatrix();
  const edge=.68*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
  rails[0].position.x=-edge*.88;
  rails[1].position.x=edge*.96;
 }
 return {ready,stage,lens,reset,roar,feed,glow,prepare(){if(!built)build()}};
}
