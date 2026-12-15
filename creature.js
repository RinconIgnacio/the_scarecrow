// Retry the failed download only, before binding anything to the scene.
async function loadActorModel(path){
 const loader=new THREE.GLTFLoader();
 try{return await loader.loadAsync(path)}
 catch{return loader.loadAsync(path)}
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
 C.resetPose=()=>{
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
 async function load(){
  const {scene}=await loadActorModel('assets/creeper.glb?v=16');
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
    const rain=new THREE.TextureLoader().load('assets/coat-rain.webp?v=32a',undefined,undefined,()=>{
     coat.specularMap=null;coat.specular.setHex(0x0c0c0c);coat.needsUpdate=true
    });
    rain.flipY=false;
    coat.specularMap=rain
   }
   else mesh.material.onBeforeCompile=shader=>hunterFace(shader,C.gaze);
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
function solveLimb(arm,elbow,wrist,delta,bend){
  const a=elbow.position.length(),b=wrist.length();
  const d=THREE.MathUtils.clamp(delta.length(),Math.abs(a-b)+.001,a+b-.001);
  delta.normalize();
  const along=(d*d+a*a-b*b)/(2*d);
  bend.addScaledVector(delta,-bend.dot(delta)).normalize();
  const joint=bend.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(delta,along);
  arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),joint.clone().normalize());
  const tip=delta.multiplyScalar(d).sub(joint).applyQuaternion(arm.quaternion.clone().invert());
  elbow.quaternion.setFromUnitVectors(wrist.clone().normalize(),tip.normalize());
}

// Chapel blocking in seconds relative to the cut to the drain. Sample the
// same motion on either side of each edit, even on a slow frame or a skip.
function chapelPose(C,story,t){
 const V=THREE.Vector3,smooth=THREE.MathUtils.smoothstep;
 const beat=(a,b)=>smooth(t,a,b);
 // Catch at the sound. The chest stops for a moment as the eyes shift.
 const hold=beat(4.22,4.66)-beat(5.24,5.82),breath=Math.sin(2.7*t+.34)*(1-hold);
 const brace=beat(-5.76,-3.56)-beat(-2.81,-.77),heave=beat(-1.05,-.32)-beat(.02,.67);
 const lower=beat(.18,2.45),drop=beat(2.45,2.82),rise=beat(3.02,4.53);
 const push=lower-rise,recoil=drop-beat(2.85,3.57);
 const listen=beat(3.96,4.52)-beat(5.53,6.47);
 const inhale=beat(5.72,6.21)-beat(6.56,7.34),sniff=beat(8.42,8.87)-beat(8.98,9.49);
 const tug=beat(-4.08,-3.32)-beat(-3.29,-2.46),balance=beat(2.37,2.95)-beat(3.21,4.39);
 const first=beat(5.95,6.71),second=beat(6.6,7.39),last=beat(7.34,7.98);
 const pivot=.97*first+1.18*second+.83*last;
 // A final half step towards the truck, starting with the weight on the right.
 const advance=beat(8.14,8.93),plant=Math.sin(Math.PI*advance),weight=beat(8.22,9.35);
 const twist=.22*beat(4.16,4.68)+.58*beat(5.55,6.2)-.66*beat(6.25,7.89)-.14*beat(7.86,8.43);
 const swing=Math.sin(Math.PI*first)-Math.sin(Math.PI*second)+.65*Math.sin(Math.PI*last);
 const lean=.173+.072*brace-.103*heave+.239*push+.183*recoil-.073*rise+.066*weight+.018*breath-.055*inhale+.064*sniff;
 const hip=1.115-.089*brace+.014*heave-.155*push-.044*recoil-.052*Math.abs(swing)-.045*plant-.03*weight;
 const shift=-.055*swing+.038*brace+.061*plant-.027*weight,forward=-.094*push+.226*weight;
 C.g.rotation.y=-Math.PI/2+pivot;
 C.tor.position.set(shift,hip,forward);
 C.tor.rotation.set(lean,twist-.13*brace+.17*balance,.077*brace+.055*swing-.094*push+.048*tug-.055*inhale,'YXZ');
 const hem=beat(6.13,6.84)-beat(7.68,8.24),settle=beat(8.91,9.17)-beat(9.17,9.49);
 C.coat.rotation.set(-.8*lean+.11*plant-.055*settle,-.38*twist-.27*hem,.085*swing-.13*balance);
 // Stop mid-rise at the sound, then let the brim lead the shoulders.
 const glance=1.14*beat(5.34,5.71)-.09*beat(5.71,5.93)+.18*beat(5.96,6.45)-.79*beat(6.5,7.32)-.44*beat(7.28,7.88);
 const stare=beat(7.43,8.5),flinch=beat(5.25,5.47)-beat(5.5,5.86);
 const focus=beat(5.13,5.23)-beat(6.4,7.35),blink=beat(7.68,7.75)-beat(7.75,7.84);
 C.gaze.value.set(-.013*focus+.009*(beat(8.22,8.31)-beat(8.59,8.68)),blink);
 C.head.rotation.set(-.61*lean+.24*(1-rise)-.16*listen+.048*stare+.023*breath+.09*flinch-.1*inhale+.09*settle,
  glance+.16*listen+.25*(1-drop)+.15*brace-.2*tug,.11*brace-.18*listen+.092*stare-.085*sniff,'YXZ');
 C.hat.rotation.x=-.046+.016*breath-.09*recoil+.047*flinch-.038*settle;
 C.jaw.rotation.x=.03+.018*breath+.055*recoil+.136*inhale+.094*sniff;
 const fall=story.lowerBody(t,brace,heave);
 if(t<3.31)story.carried.upper.updateWorldMatrix(true,false);
 for(const side of ['L','R']){
  const sign=side==='L'?-1:1;
  // Alternate the loaded leg. Each ankle stays in world space until its step.
  const step=sign>0?1.52*first+1.46*last:2.98*second;
  const lift=sign>0?Math.sin(Math.PI*first)+.7*Math.sin(Math.PI*last):Math.sin(Math.PI*second)+.86*plant;
  const angle=step-pivot;
  const ankle=new V(sign*.228,.145+.127*lift,-.035+(sign<0?.49*advance:0)).applyAxisAngle(new V(0,1,0),angle);
  const thigh=C['l'+side],shin=C['k'+side],boot=C['boot'+side];
  thigh.position.set(sign*.12844+shift,hip,forward);
  solveLimb(thigh,shin,boot.position,ankle.sub(thigh.position),new V(sign*.22,0,1));
  boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
   .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.2*lift,angle,0,'YXZ')));
  const arm=C['a'+side],elbow=C['e'+side],claw=C['claw'+side];
  // The near hand lets go last. The forearms overshoot and settle
  // before the next movement reaches the shoulders.
  const delay=sign>0?.105:0;
  const reach=beat(2.45+delay,3.04+delay);
  const loose=beat(2.72+delay,3.21+delay)-beat(3.28+delay,3.98+delay);
  const drag=sign*(.29*swing-.24*plant-.12*weight)+.36*loose+sign*.15*inhale;
  arm.rotation.set(-.16+drag-.55*push,sign*(.22*twist-.12),sign*(-.27+.09*push+.18*loose));
  elbow.rotation.set(-.19-.053*breath-(sign>0?.36:.12)*listen-.095*inhale-.18*settle,0,0);
  claw.rotation.set(-.16*(1-reach)+.29*loose-.13*inhale,-sign*reach*(.44+.12*inhale),-sign*(.06+.12*listen+.18*recoil+.16*tug));
  const uncurl=beat(2.27+delay,2.57+delay)-beat(3.38+delay,4.41+delay);
  C['tip'+side].rotation.z=-sign*(.83-.78*uncurl-.34*rise+.17*tug+.19*inhale+.37*stare);
  C['cheek'+side].rotation.y=-sign*(.071*inhale+.092*sniff+.03*recoil);
  if(reach<1){
   const shoulder=arm.quaternion.clone(),forearm=elbow.quaternion.clone();
   const target=story.carried.upper.localToWorld(new V(-sign*.21,.49,.05));
   target.y+=fall;
   C.grasp(side,target);
   arm.quaternion.slerp(shoulder,reach);
   elbow.quaternion.slerp(forearm,reach);
  }
  // The folded membranes and coat lag the shoulders by a fraction of a step.
  const flex=beat(2.51+delay,3.08+delay)-beat(3.19+delay,4.43+delay);
  const flare=beat(5.61+delay,6.16+delay)-beat(6.47+delay,7.68+delay);
  const open=.24*flex+.19*flare+.08*tug+.06*inhale;
  const wing=C['w'+side];
  wing.scale.set(.54+open,.66+.42*open,.86);
  wing.rotation.set(-.14*lean,sign*(1.29-.68*open),sign*(-1.72+.03*breath+.08*swing+1.57*open),'YXZ');
  C['fan'+side].rotation.z=sign*(-.18+.35*loose+.19*inhale+.15*settle);
 }
}
