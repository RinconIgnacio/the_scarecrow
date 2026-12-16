// Shared GLB and environment texture budget. iPad can report a fine pointer.
const compactGraphics=matchMedia('(pointer:coarse)').matches||
 (navigator.maxTouchPoints>1&&/Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent));
const hunterPath=compactGraphics&&!window.embeddedAudio?'assets/creeper-mobile.glb?v=38a':'assets/creeper.glb?v=38a';
// Start the cast before background props fill the browser's request queue.
if(!window.embeddedAudio&&document.getElementById('go')){
 for(const url of [hunterPath,'assets/hands.glb','assets/traveler.glb','assets/double-face.glb?v=32a']){
  const preload=document.createElement('link');
  preload.rel='preload';preload.as='fetch';preload.crossOrigin='anonymous';
  preload.href=url;document.head.append(preload)
 }
}
function compactImage(image,limit){
 const scale=limit/Math.max(image.width,image.height);
 if(!(scale<1))return image;
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(image.width*scale));
 canvas.height=Math.max(1,Math.round(image.height*scale));
 const ctx=canvas.getContext('2d');
 if(!ctx)return image;
 ctx.drawImage(image,0,0,canvas.width,canvas.height);
 return canvas
}
class SurfaceLoader extends THREE.TextureLoader{
 load(url,done,progress,fail){
  if(!compactGraphics)return super.load(url,done,progress,fail);
  return super.load(url,t=>{
   t.image=compactImage(t.image,512);
   done?.(t)
  },progress,fail)
 }
}
function compactModel(gltf,limit){
 // Multiple material slots can share a bitmap. Close it only after rebinding all references.
 const images=new Map(),materials=new Set();
 for(const scene of gltf.scenes)scene.traverse(o=>{
  if(o.material)for(const m of [].concat(o.material))materials.add(m)
 });
 for(const m of materials)for(const t of Object.values(m)){
  if(!t?.isTexture||!t.image)continue;
  const source=t.image;
  if(!images.has(source))images.set(source,compactImage(source,limit));
  t.image=images.get(source)
 }
 for(const [source,image] of images)if(source!==image)source.close?.()
}
// Only a lack of progress counts as a stall. A slow transfer can keep going.
function downloadModel(url){
 return new Promise((resolve,reject)=>{
  const request=new XMLHttpRequest();
  request.open('GET',url);
  request.responseType='arraybuffer';
  let idle;
  function resetIdle(){
   clearTimeout(idle);
   idle=setTimeout(()=>request.abort(),15000)
  };
  request.onloadend=()=>clearTimeout(idle);
  request.onerror=request.onabort=()=>reject(Error('Model download interrupted: '+url));
  request.onload=()=>{
   if(request.status===200)resolve(request.response);
   else reject(Error('Model '+request.status+': '+url))
  };
  request.onprogress=resetIdle;
  request.send();resetIdle()
 })
}

async function readModel(path){
 const loader=new THREE.GLTFLoader();
 // The standalone build resolves the model from its embedded data.
 if(window.embeddedAudio){
  try{return await loader.loadAsync(path)}
  catch{return loader.loadAsync(path)}
 }
 loader.manager.itemStart(path);
 try{
  for(let attempt=0;attempt<2;attempt++){
   try{
    const url=attempt?path+(path.includes('?')?'&':'?')+'retry=1':path;
    const data=await downloadModel(url);
    return await new Promise((ok,fail)=>loader.parse(data,THREE.LoaderUtils.extractUrlBase(path),ok,fail))
   }catch(error){
    if(attempt){loader.manager.itemError(path);throw error}
    await new Promise(done=>setTimeout(done,400))
   }
  }
 }finally{loader.manager.itemEnd(path)}
}

async function loadActorModel(path){
 const gltf=await readModel(path);
 if(compactGraphics)compactModel(gltf,path===hunterPath?1024:512);
 return gltf
}

// Joint pivots in local space. The game can reset and stage the actor
// synchronously while the two skinned surfaces decode in the background.
function buildCreature(C){
 const rest=[
  ["Root","g",null,0.0,0.0,0.0],
  ["Spine","tor","g",0.0,1.15,0.0],
  ["Duster","coat","tor",0.0,0.3372,-0.059488],
  ["Head","head","tor",0.0,1.091616,0.06084],
  ["Hat","hat","head",0.0,0.156832,-0.036504],
  ["Jaw","jaw","head",0.0,0.017576,-0.00676],
  ["Cheek_L","cheekL","head",-0.064896,0.055432,0.083824],
  ["Wing_L","wL","tor",-0.233896,0.882056,-0.212264],
  ["WingTip_L","fanL","wL",-0.420472,0.41912,-0.04732],
  ["UpperArm_L","aL","tor",-0.271752,0.79688,-0.02028],
  ["Forearm_L","eL","aL",-0.179816,-0.289328,-0.018928],
  ["Fingers_L","clawL","eL",-0.166296,-0.323128,0.11492],
  ["Thigh_L","lL","g",-0.12844,1.15,0.0],
  ["Shin_L","kL","lL",-0.079768,-0.498336,0.005408],
  ["Foot_L","bootL","kL",-0.077064,-0.52728,-0.044616],
  ["Cheek_R","cheekR","head",0.064896,0.055432,0.083824],
  ["Wing_R","wR","tor",0.233896,0.882056,-0.212264],
  ["WingTip_R","fanR","wR",0.420472,0.41912,-0.04732],
  ["UpperArm_R","aR","tor",0.271752,0.79688,-0.02028],
  ["Forearm_R","eR","aR",0.179816,-0.289328,-0.018928],
  ["Fingers_R","clawR","eR",0.166296,-0.323128,0.11492],
  ["Thigh_R","lR","g",0.12844,1.15,0.0],
  ["Shin_R","kR","lR",0.079768,-0.498336,0.005408],
  ["Foot_R","bootR","kR",0.077064,-0.52728,-0.044616]
 ];
 const bones=new Map();
 for(const [name,key,parent] of rest){
  const bone=parent?new THREE.Bone():C.g;
  if(parent)C[parent].add(bone);
  bone.name=name;C[key]=bone;bones.set(name,bone);
 }
 // Add a knuckle under each existing palm. The tips are rigidly bound
 // to the palm in the source mesh, leaving room for a second influence.
 const fingers=[];
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1,tip=new THREE.Bone();
  tip.name='Knuckle_'+side;
  tip.position.set(sign*.091,-.16,.055);
  C['claw'+side].add(tip);
  C['tip'+side]=tip;fingers.push(tip)
 }
 // A second triangle list shares the same vertices, materials and pose.
 // Keep the face, close shots and cutscenes at the original resolution.
 let body,full,far;
 C.detail=(eye,threshold)=>{
  if(!far)return;
  const limit=threshold+(body.geometry===far?-1:1);
  body.geometry=threshold&&eye.distanceToSquared(C.g.position)>limit*limit?far:full;
 };
 C.gaze={value:new THREE.Vector2()};
 C.motion=creatureMotion(C);
 C.resetPose=()=>{
  C.motion.reset();
  if(full)body.geometry=full;
  C.gaze.value.set(0,0);
  for(const tip of fingers)tip.rotation.z=0;
  for(const [name,key,parent,x,y,z] of rest){
   if(!parent)continue;
   const joint=C[key];
   joint.rotation.set(0,0,0);joint.scale.setScalar(1);joint.position.set(x,y,z);
  }
 };
 C.resetPose();
 C.grasp=(side,target)=>{
  const sign=side==='L'?-1:1,arm=C['a'+side],elbow=C['e'+side];
  const wrist=C['claw'+side].position.clone().add(new THREE.Vector3(sign*.021,-.093,.036));
  C.tor.updateWorldMatrix(true,false);
  const delta=C.tor.worldToLocal(target.clone()).sub(arm.position);
  solveLimb(arm,elbow,wrist,delta,new THREE.Vector3(sign,.12,-.18));
  return wrist
 };
 const ink=new THREE.MeshBasicMaterial({color:0x050606,skinning:true,side:THREE.DoubleSide});
 const surfaces=[];
 C.silhouette=on=>{
  for(const [mesh,material] of surfaces)mesh.material=on?ink:material;
  C.obscured=on;
 };
 async function load(){
  const {scene}=await loadActorModel(hunterPath);
  const parts=[];
  scene.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)});
  if(parts.length!==2)throw Error('Missing character surface');
  const source=parts[0].skeleton;
  const joints=source.bones.map(o=>bones.get(o.name));
  if(joints.some(o=>!o)||joints.length!==bones.size)throw Error('Invalid character rig');
  const inverses=source.boneInverses.slice();
  for(const tip of fingers){
   const offset=tip.position.clone().negate();
   inverses.push(new THREE.Matrix4().makeTranslation(offset.x,offset.y,offset.z).multiply(inverses[joints.indexOf(tip.parent)]));
   joints.push(tip)
  }
  const skeleton=new THREE.Skeleton(joints,inverses);
  for(const mesh of parts){
   const m=mesh.material;
   // The farm uses legacy linear lighting. Keep both surfaces in the same
   // colour space and let the actual texture supply the eyes and teeth.
   m.map.encoding=THREE.LinearEncoding;
   m.map.anisotropy=4;
   mesh.material=new THREE.MeshPhongMaterial({
    name:m.name,map:m.map,normalMap:m.normalMap,normalScale:new THREE.Vector2(.4,.4),
    specular:0x0c0c0c,shininess:22,vertexColors:true,skinning:true,side:THREE.DoubleSide
   });
   if(m.name==='Hide'){
    weatherHunter(mesh.geometry,joints,fingers);
    const coat=mesh.material;
    coat.specular.setHex(0x302f2e);
    coat.shininess=36;
    const rain=new SurfaceLoader().load('assets/coat-rain.webp?v=32a',undefined,undefined,()=>{
     coat.specularMap=null;coat.specular.setHex(0x0c0c0c);coat.needsUpdate=true
    });
    rain.flipY=false;
    coat.specularMap=rain
   }
   else mesh.material.onBeforeCompile=shader=>hunterFace(shader,C.gaze);
   surfaces.push([mesh,mesh.material]);
   m.dispose();
   mesh.bind(skeleton,new THREE.Matrix4());
   mesh.castShadow=mesh.receiveShadow=true;
   // r128 cannot derive animated bounds. Enclose the entire wing stroke,
   // including banking and the bent feeding pose, in character space.
   mesh.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.18,0),3.35);
   mesh.frustumCulled=true;
   if(m.name==='Hide'){body=mesh;full=mesh.geometry}
   C.g.add(mesh);
  }
 }
 C.ready=load();
 // A missing or incompatible optional index must never prevent Play.
 const indices=new THREE.FileLoader().setResponseType('arraybuffer')
  .loadAsync('assets/creeper-lod.bin?v=16');
 C.detailReady=Promise.all([C.ready,indices]).then(([,buffer])=>{
  const index=new Uint32Array(buffer);
  if(!full||!index.length||index.length%3||index.length>=full.index.count||index.some(i=>i>=full.attributes.position.count))return false;
  far=new THREE.BufferGeometry();
  for(const [key,attr] of Object.entries(full.attributes))far.setAttribute(key,attr);
  far.setIndex(new THREE.BufferAttribute(index,1));
  far.boundingSphere=full.boundingSphere;
  return true;
 }).catch(()=>false);
}

// A damped spring stepped at a fixed 120 Hz, so secondary motion settles
// the same way at 30, 60 or 144 frames per second. A low damping ratio
// overshoots once (follow-through); near 1 it settles without a bounce.
class Spring{
 constructor(hz,ratio){const w=2*Math.PI*hz;this.k=w*w;this.c=2*ratio*w;this.x=0;this.v=0}
 step(target,h){this.v+=(this.k*(target-this.x)-this.c*this.v)*h;this.x+=this.v*h}
 reset(){this.x=this.v=0}
}

// A cinematic is sampled at arbitrary times (cuts, skips, single-frame
// probes), so its secondary motion cannot carry state between frames.
// Integrate the springs once over the whole shot at 120 Hz and sample the
// table: the same follow-through on either side of every edit.
function bakeSprings(from,to,drive,specs){
 const H=1/120,n=Math.ceil((to-from)/H)+1,keys=Object.keys(specs);
 const table=keys.map(()=>new Float32Array(n));
 const springs=keys.map(k=>new Spring(...specs[k]));
 let goal=drive(from);
 springs.forEach((sp,i)=>{sp.x=goal[keys[i]]});
 for(let j=0;j<n;j++){
  goal=drive(from+j*H);
  springs.forEach((sp,i)=>{if(j)sp.step(goal[keys[i]],H);table[i][j]=sp.x});
 }
 const out={};
 return t=>{
  const u=THREE.MathUtils.clamp((t-from)/H,0,n-1),j=Math.min(n-2,Math.floor(u)),f=u-j;
  keys.forEach((k,i)=>{out[k]=table[i][j]+(table[i][j+1]-table[i][j])*f});
  return out
 }
}

// Weight, momentum and ground contact layered over the authored gait.
// The gameplay position and heading stay authoritative. This layer reads
// how the body actually moved and answers with lean, bank, lag and planted
// feet, so the same simulation drives every speed, turn and stop.
function creatureMotion(C){
 const V=THREE.Vector3,H=1/120,clamp=THREE.MathUtils.clamp,smooth=THREE.MathUtils.smoothstep;
 const springs={
  pitch:new Spring(1.5,.5),   // lean into acceleration, rock forward on a hard stop
  roll:new Spring(1.3,.55),   // bank into a turn against the centripetal pull
  twist:new Spring(2.3,.75),  // the shoulders lead the hips through a turn
  sink:new Spring(2.2,.45),   // the pelvis absorbs a stop and a footfall
  look:new Spring(3.2,.8),    // the head leads the shoulders
  coatX:new Spring(1.05,.22), // long hem: low, loose and late
  coatZ:new Spring(1.15,.26),
  coatY:new Spring(1.4,.35),
  hat:new Spring(2.8,.3),
  tipX:new Spring(1.9,.28),   // folded membranes trail the shoulders
  tipZ:new Spring(1.7,.3)
 };
 const last=new V(),vel=new V(),acc=new V(),tmp=new V(),fwd=new V(),pole=new V();
 const footTurn=new THREE.Quaternion(),footEuler=new THREE.Euler(0,0,0,'YXZ');
 let yaw=0,spin=0,fresh=true,clock=0;
 const feet={L:{pos:new V(),from:new V(),cur:new V(),on:false,step:-1,yaw:0,fromYaw:0},
             R:{pos:new V(),from:new V(),cur:new V(),on:false,step:-1,yaw:0,fromYaw:0}};
 const m={
  out:{pitch:0,roll:0,twist:0,sink:0,look:0,coatX:0,coatY:0,coatZ:0,hat:0,tipX:0,tipZ:0,speed:0},
  reset(){
   for(const s of Object.values(springs))s.reset();
   for(const f of Object.values(feet)){f.on=false;f.step=-1;f.cur.set(0,0,0)}
   vel.set(0,0,0);acc.set(0,0,0);spin=0;fresh=true;clock=0;
   for(const k in m.out)m.out[k]=0
  },
  // pos: the body's world position, heading: its yaw, ground: 1 standing, 0 in the air.
  update(dt,pos,heading,ground){
   if(!(dt>0))return m.out;
   // A cut, a respawn or a staged pose moves the actor discontinuously.
   if(fresh||pos.distanceToSquared(last)>2.25){
    last.copy(pos);yaw=heading;fresh=false;
    for(const s of Object.values(springs))s.reset();
    vel.set(0,0,0);acc.set(0,0,0);spin=0;
    return m.out
   }
   const v=tmp.subVectors(pos,last).divideScalar(dt);
   last.copy(pos);
   // Filter the gameplay velocity (it can change in one frame) into a
   // body velocity with mass, then differentiate that for acceleration.
   const follow=1-Math.exp(-dt/.09),prev=fwd.copy(vel);
   vel.lerp(v,follow);
   acc.lerp(prev.subVectors(vel,prev).divideScalar(dt),1-Math.exp(-dt/.06));
   let turn=heading-yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));yaw=heading;
   spin+=(turn/dt-spin)*(1-Math.exp(-dt/.07));
   const sin=Math.sin(heading),cos=Math.cos(heading);
   const ahead=acc.x*sin+acc.z*cos,side=acc.x*cos-acc.z*sin;
   const speed=Math.hypot(vel.x,vel.z),drag=clamp(speed/5.5,0,1);
   const centripetal=clamp(speed*spin,-14,14);
   const targets={
    pitch:clamp(.022*ahead,-.15,.17)*ground,
    roll:clamp(-.012*centripetal,-.16,.16)*ground,
    twist:clamp(.09*spin,-.3,.3),
    sink:clamp(.006*Math.min(0,ahead),-.06,0)*ground-.02*Math.abs(clamp(.012*centripetal,-1,1))*ground,
    look:clamp(.16*spin,-.42,.42),
    coatX:clamp(-.016*ahead,-.22,.22)-.13*drag,
    coatZ:clamp(-.014*side+.008*centripetal,-.2,.2),
    coatY:clamp(-.06*spin,-.2,.2),
    hat:clamp(-.009*ahead,-.07,.07)-.03*drag,
    tipX:clamp(-.012*ahead,-.18,.18),
    tipZ:clamp(.011*centripetal,-.16,.16)
   };
   clock+=dt;
   // Fixed substeps. Cap the catch-up so a stalled tab cannot explode the solve.
   let n=Math.min(12,Math.floor(clock/H));clock-=n*H;if(clock>H)clock=0;
   while(n-->0)for(const k in springs)springs[k].step(targets[k],H);
   for(const k in springs)m.out[k]=springs[k].x;
   m.out.speed=speed;
   return m.out
  },
  // Touchdown at v m/s: the pelvis gives, the chest pitches over, and the
  // folded membranes, hem and hat overshoot.
  impact(v){v=clamp(v,0,6);springs.sink.v-=.5*v;springs.pitch.v+=.55*v;springs.tipX.v+=.9*v;springs.coatX.v-=.5*v;springs.hat.v+=.3*v},
  // Lock each boot to the ground while it carries weight. side: 'L'/'R';
  // swing: 0 in stance, rising to 1 through the swing; moving: the gait
  // is active; ground: 1 standing. Solves the leg to the locked point.
  plant(side,swing,moving,ground,dt,other){
   const f=feet[side],sign=side==='L'?-1:1;
   const thigh=C['l'+side],shin=C['k'+side],boot=C['boot'+side];
   if(ground<.6){f.on=false;f.step=-1;return}
   boot.getWorldPosition(tmp);
   const proc=fwd.copy(tmp),procYaw=C.g.rotation.y;
   let target=f.cur,footYaw=procYaw,lift=0;
   if(moving){
    f.step=-1;
    // The last stretch of the swing already meets the ground: plant there,
    // or a stop that freezes the cycle would drag the heel back.
    // Ankle height over flat ground in the authored stance (game.js animateCreature).
    const ground=C.g.position.y+(sign<0?.141:.137)*C.g.scale.y;
    if(swing<=0||swing>.92&&proc.y<ground+.03){
     // Touch down where the swing ended, then hold that point.
     if(!f.on){f.on=true;f.pos.copy(f.cur.lengthSq()?f.cur:proc);f.pos.y=Math.min(proc.y,ground)-.004;f.yaw=procYaw}
     target=f.pos;footYaw=f.yaw
    }else{
     if(f.on){f.on=false;f.from.copy(f.pos);f.fromYaw=f.yaw}
     const s=smooth(swing,0,.72);
     target=tmp.lerpVectors(f.from,proc,s);target.y=proc.y;
     footYaw=f.fromYaw+Math.atan2(Math.sin(procYaw-f.fromYaw),Math.cos(procYaw-f.fromYaw))*s
    }
   }else{
    // Standing. Hold the stance until the body has drifted off it, then
    // take one short corrective step, never both feet at once.
    if(f.step<0&&!f.on&&!f.cur.lengthSq()){f.on=true;f.pos.copy(proc);f.yaw=procYaw}
    if(f.step<0&&(!f.on||f.pos.distanceTo(proc)>.17||Math.abs(Math.atan2(Math.sin(procYaw-f.yaw),Math.cos(procYaw-f.yaw)))>.55)&&!(other.step>=0)){
     f.step=0;f.from.copy(f.on?f.pos:f.cur);f.fromYaw=f.on?f.yaw:procYaw;f.on=false
    }
    if(f.step>=0){
     f.step=Math.min(1,f.step+dt/.38);
     const s=smooth(f.step,0,1);
     target=tmp.lerpVectors(f.from,proc,s);
     target.y=THREE.MathUtils.lerp(f.from.y,proc.y,s)+.1*Math.sin(Math.PI*f.step);
     footYaw=f.fromYaw+Math.atan2(Math.sin(procYaw-f.fromYaw),Math.cos(procYaw-f.fromYaw))*s;
     lift=.25*Math.sin(Math.PI*f.step);
     if(f.step>=1){f.step=-1;f.on=true;f.pos.copy(proc);f.yaw=procYaw}
    }else if(f.on){target=f.pos;footYaw=f.yaw}
   }
   f.cur.copy(target);
   // Blend in over takeoff and landing instead of snapping between solvers.
   const weight=smooth(ground,.6,1);
   if(weight<1)target=tmp.lerpVectors(proc,f.cur,weight);
   const local=C.g.worldToLocal(tmp.copy(target));
   const toe=boot.rotation.x+thigh.rotation.x+shin.rotation.x;
   solveLimb(thigh,shin,boot.position,local.sub(thigh.position),pole.set(sign*.12,0,1));
   const turn=Math.atan2(Math.sin(footYaw-procYaw),Math.cos(footYaw-procYaw));
   boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
    .multiply(footTurn.setFromEuler(footEuler.set(toe*(moving?1:0)+lift,turn,0,'YXZ')))
  },
  feet
 };
 return m
}

// The hide atlas scatters each garment over many islands. Dye in bind
// space, using the same joint weights that keep the cloth on the actor.
function weatherHunter(geometry,joints,fingers){
 const {color,position,skinIndex,skinWeight}=geometry.attributes;
 const leather=[1.16,.92,.75],iron=[.87,1.15,1.16],rust=[.71,.34,.27],bone=[1.27,1.09,.87];
 const tips=joints.map(j=>joints.indexOf(fingers.find(tip=>tip.parent===j)));
 const dyes=joints.map(j=>{
  if(j.name.startsWith('Wing'))return rust;
  if(j.name.startsWith('Fingers'))return bone;
  if(j.name==='Hat')return [.97,.81,.64];
  if(j.name==='Head'||j.name==='Jaw')return iron;
  return leather
 });
 for(let i=0;i<color.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  let r=0,g=0,b=0;
  for(let j=i*4;j<i*4+4;j++){
   const w=skinWeight.array[j]/255;
   if(!w)continue;
   const k=skinIndex.array[j],dye=dyes[k],smooth=THREE.MathUtils.smoothstep;
   const chest=joints[k].name==='Spine'?smooth(z,.065,.126)*(1-smooth(Math.abs(x),.09,.16))*
    smooth(y,1.34,1.58)*(1-smooth(y,2,2.15)):0;
   r+=w*(dye[0]+chest*(iron[0]-dye[0]));
   g+=w*(dye[1]+chest*(iron[1]-dye[1]));
   b+=w*(dye[2]+chest*(iron[2]-dye[2]))
  }
  const tip=tips[skinIndex.getX(i)];
  if(tip>=0&&skinWeight.getX(i)===255&&z>.01&&Math.abs(x)>.575){
   const curl=Math.round(255*(1-THREE.MathUtils.smoothstep(y,1.091,1.188)));
   skinIndex.setY(i,tip);skinWeight.setXY(i,255-curl,curl)
  }
  const fray=Math.sin(86*x+36*z)*Math.sin(33*y-77*z);
  const mud=THREE.MathUtils.smoothstep(y+.055*fray,.12,.72);
  const stain=z>0&&y>1.08&&y<1.96?THREE.MathUtils.smoothstep(x+.055*fray,.53,.67):0;
  color.setXYZ(i,color.getX(i)*r*(.7+.3*mud+.055*fray),
   color.getY(i)*g*(.49+.51*mud)*(1-.81*stain),color.getZ(i)*b*(.37+.63*mud)*(1-.82*stain))
 }
}

// Keep the original wrinkles, veins and teeth. The two eyes occupy
// different parts of the face UVs, so the gaze travels with the skull.
function hunterFace(shader,gaze){
 shader.uniforms.glance=gaze;
 shader.fragmentShader='uniform vec2 glance;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec2 eye=vUv-(vUv.x<.5?vec2(.263,.274):vec2(.747,.276));
  float lid=length(eye*vec2(10.8,33.));
  vec2 iris=eye-vec2(glance.x,.002);
  float radius=length(iris);
  float cornea=(1.-smoothstep(.52,1.,lid))*smoothstep(.06,.25,diffuseColor.r);
  vec3 amber=mix(vec3(.16,.038,.005),vec3(.94,.54,.14),1.-smoothstep(.014,.033,radius));
  amber*=.8+.19*sin(atan(iris.y,iris.x)*47.);
  amber*=smoothstep(.008,.013,radius);
  vec3 irisColor=mix(diffuseColor.rgb*vec3(1.15,1.06,.87),amber,1.-smoothstep(.029,.033,radius));
  irisColor+=vec3(1.6,1.42,1.05)*(1.-smoothstep(.002,.007,length(iris-vec2(.009,-.009))));
  diffuseColor.rgb*=vec3(1.04,1.28,1.12);
  diffuseColor.rgb=mix(diffuseColor.rgb,irisColor,cornea);
  float closed=1.-smoothstep(-.038,-.026,eye.y-.065*glance.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.049,.04),closed*(1.-smoothstep(.63,1.,lid)));
  float wound=length((vUv-vec2(.67,.741))*vec2(8.,15.));
  float trail=abs(vUv.x-.67+.092*(vUv.y-.74)+.006*sin(vUv.y*85.));
  float drip=(1.-smoothstep(.001,.014,trail))*smoothstep(.71,.76,vUv.y)*(1.-smoothstep(.85,.88,vUv.y));
  float blood=max(drip,1.-smoothstep(.1,1.,wound));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.009,.005)*(.58+diffuseColor.r),blood);
 `)
}

// Two links in parent space. The pole keeps the elbow or knee on the
// intended side of the bend. Clamp the distance instead of stretching bones.
// Reused every frame by the walking legs: no garbage per solve.
const limbScratch=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Quaternion()];
function solveLimb(arm,elbow,wrist,delta,bend){
  const a=elbow.position.length(),b=wrist.length();
  const d=THREE.MathUtils.clamp(delta.length(),Math.abs(a-b)+.001,a+b-.001);
  delta.normalize();
  const along=(d*d+a*a-b*b)/(2*d);
  bend.addScaledVector(delta,-bend.dot(delta)).normalize();
  const joint=bend.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(delta,along);
  const [rest,aim,reach,undo]=limbScratch;
  arm.quaternion.setFromUnitVectors(rest.copy(elbow.position).normalize(),aim.copy(joint).normalize());
  const tip=delta.multiplyScalar(d).sub(joint).applyQuaternion(undo.copy(arm.quaternion).invert());
  elbow.quaternion.setFromUnitVectors(reach.copy(wrist).normalize(),tip.normalize());
}

// Chapel blocking in seconds relative to the cut to the drain. Sample the
// same motion on either side of each edit, even on a slow frame or a skip.
function chapelBeats(t){
 const beat=(a,b)=>THREE.MathUtils.smoothstep(t,a,b),breath=Math.sin(2.7*t+.34);
 const brace=beat(-5.7,-3.2)-beat(-2.9,-.6),heave=beat(-1.25,-.3)-beat(.06,.65);
 // Sink into the knees before the heave, so the legs, not the back, lift.
 const gather=beat(-1.75,-1.25)-beat(-1.2,-.55);
 const lower=beat(.18,2.45),drop=beat(2.45,2.82),rise=beat(3.02,4.53);
 const push=lower-rise,recoil=drop-beat(2.85,3.57);
 const listen=beat(3.96,4.46)-beat(5.66,6.7);
 const first=beat(5.95,6.71),second=beat(6.6,7.39),last=beat(7.34,7.98);
 // In profile the turn from the pipe to the road is only 101 degrees.
 const turn=1.76/2.98,pivot=(.97*first+1.18*second+.83*last)*turn;
 // A final half step towards the truck, starting with the weight on the right.
 const advance=beat(8.14,8.93),plant=Math.sin(Math.PI*advance),weight=beat(8.22,9.35);
 const twist=.32*beat(4.16,5.45)+.48*beat(5.47,6.2)-.66*beat(6.25,7.89)-.14*beat(7.86,8.43);
 const swing=Math.sin(Math.PI*first)-Math.sin(Math.PI*second)+.65*Math.sin(Math.PI*last);
 const lean=.173+.072*brace-.103*heave+.239*push+.183*recoil-.073*rise+.066*weight+.018*breath+.05*gather;
 const hip=1.115-.12*brace+.03*heave-.155*push-.044*recoil-.052*Math.abs(swing)-.045*plant-.03*weight-.05*gather;
 return {beat,breath,brace,heave,gather,lower,drop,rise,push,recoil,listen,first,second,last,turn,pivot,advance,plant,weight,twist,swing,lean,hip}
}
// Follow-through for the chapel, baked over the three shots (see bakeSprings).
// The torso lags its authored line a little and overshoots when the load
// changes. The hem, the hat and the wrapped body answer later and looser.
function chapelSecondary(story){
 if(story.chapelBake)return story.chapelBake;
 const vy=t=>{story.lowerBody(t,...(b=>[b.brace,b.heave])(chapelBeats(t)));return [story.victim.position.y,story.victim.rotation.x]};
 const drive=t=>{
  const b=chapelBeats(t),[y0,pitch]=vy(t),[y1]=vy(t-.02),[y2]=vy(t+.02);
  const lift=t<2.45?(y2-2*y0+y1)/.0004:0;
  return {lean:b.lean,hip:b.hip,coat:-.8*b.lean,hat:-.61*b.lean+.24*(1-b.rise),
   body:t<2.45?pitch:0,sag:THREE.MathUtils.clamp(.035*lift,-.35,.35)}
 };
 story.chapelBake=bakeSprings(-6.5,10,drive,{lean:[2.1,.5],hip:[2.4,.45],coat:[1,.22],hat:[2.6,.28],body:[1.25,.3],sag:[1.6,.25]});
 return story.chapelBake
}
function chapelPose(C,story,t){
 const V=THREE.Vector3;
 const S=chapelSecondary(story)(t);
 const {beat,breath,brace,heave,drop,rise,push,recoil,listen,first,second,last,turn,pivot,advance,plant,weight,twist,swing,lean:authored}=chapelBeats(t);
 const lean=S.lean,hip=S.hip;
 const shift=-.055*swing+.038*brace+.061*plant-.027*weight,forward=-.094*push+.226*weight;
 C.g.rotation.y=-.35+pivot;
 C.tor.position.set(shift,hip,forward);
 C.tor.rotation.set(lean,twist-.13*brace,.077*brace+.055*swing-.094*push,'YXZ');
 C.coat.rotation.set(S.coat+.05*Math.sin(t*3),-.38*twist,.085*swing);
 // Stop mid-rise at the sound, then let the brim lead the shoulders.
 const glance=1.07*beat(5.27,5.77)+.16*beat(5.8,6.45)-.79*beat(6.5,7.32)-.44*beat(7.28,7.88);
 const stare=beat(7.43,8.5);
 C.head.rotation.set(-.61*lean+.24*(1-rise)-.16*listen+.048*stare+.023*breath,
  glance+.16*listen+.25*(1-drop)+.15*brace,.11*brace-.14*listen+.115*stare,'YXZ');
 // The brim settles after the skull: a loose hat lags each change of pitch.
 C.hat.rotation.x=-.046+.027*Math.sin(3*t-.5)-.09*recoil+.7*(S.hat-(-.61*authored+.24*(1-rise)));
 C.jaw.rotation.x=.03+.018*breath+.055*recoil;
 const fall=story.lowerBody(t,brace,heave);
 // The wrapped body swings under the grip instead of turning about its
 // middle, and its lower end sags harder as the heave loads it.
 if(t<2.45){
  const victim=story.victim,grip=new V(0,.49,.05);
  story.carried.updateWorldMatrix(true,false);
  const held=story.carried.localToWorld(grip.clone());
  victim.rotation.x+=S.body-victim.rotation.x;
  story.carried.morphTargetInfluences[0]=THREE.MathUtils.clamp(story.carried.morphTargetInfluences[0]+S.sag,0,1.25);
  story.carried.updateWorldMatrix(true,false);
  victim.position.add(held.sub(story.carried.localToWorld(grip)));
 }
 const release=beat(2.45,3.13);
 if(t<3.31)story.carried.updateWorldMatrix(true,false);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  // Alternate the loaded leg. Each ankle stays in world space until its step.
  const step=(sign>0?1.52*first+1.46*last:2.98*second)*turn;
  const lift=sign>0?Math.sin(Math.PI*first)+.7*Math.sin(Math.PI*last):Math.sin(Math.PI*second)+.86*plant;
  const angle=step-pivot;
  const ankle=new V(sign*.228,.145+.127*lift,-.035+(sign<0?.49*advance:0)).applyAxisAngle(new V(0,1,0),angle);
  const thigh=C['l'+side],shin=C['k'+side],boot=C['boot'+side];
  thigh.position.set(sign*.12844+shift,hip,forward);
  solveLimb(thigh,shin,boot.position,ankle.sub(thigh.position),new V(sign*.22,0,1));
  boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
   .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.2*lift,angle,0,'YXZ')));
  const arm=C['a'+side],elbow=C['e'+side],claw=C['claw'+side];
  const reach=sign>0?beat(2.48,3.31):release;
  const drag=Math.sin(5.6*t+sign)*.068+sign*(.29*swing-.24*plant-.12*weight);
  arm.rotation.set(-.16+drag-.55*push,sign*(.22*twist-.12),sign*(-.27+.09*push));
  elbow.rotation.set(-.23-.08*breath-.29*listen,0,0);
  claw.rotation.set(-.16*(1-reach)+.15*recoil,0,-sign*(.06+.12*listen+.1*recoil));
  if(reach<1){
   const shoulder=arm.quaternion.clone(),forearm=elbow.quaternion.clone();
   const target=story.carried.localToWorld(new V(-sign*.21,.49,.05));
   target.y+=fall;
   C.grasp(side,target);
   arm.quaternion.slerp(shoulder,reach);
   elbow.quaternion.slerp(forearm,reach);
  }
  // The folded membranes and coat lag the shoulders by a fraction of a step.
  C['w'+side].rotation.set(-.14*lean,sign*(1.43-.08*recoil),sign*(-1.06+.036*breath+.08*swing),'YXZ');
  C['fan'+side].rotation.z=sign*(.08*Math.sin(t*2.4-.7)+.17*recoil);
 }
}
