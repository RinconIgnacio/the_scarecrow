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
 // A second triangle list shares the same vertices, materials and pose.
 // Keep the face, close shots and cutscenes at the original resolution.
 let body,full,far;
 C.detail=(eye,threshold)=>{
  if(!far)return;
  const limit=threshold+(body.geometry===far?-.15:.15);
  body.geometry=threshold&&eye.distanceToSquared(C.g.position)>limit*limit?far:full;
 };
 C.resetPose=()=>{
  if(full)body.geometry=full;
  for(const [name,key,parent,x,y,z] of rest){
   if(!parent)continue;
   const joint=C[key];
   joint.rotation.set(0,0,0);joint.scale.setScalar(1);joint.position.set(x,y,z);
  }
 };
 C.resetPose();
 const ink=new THREE.MeshBasicMaterial({color:0x040609,skinning:true,side:THREE.DoubleSide});
 const surfaces=[];
 C.silhouette=on=>{
  for(const [mesh,material] of surfaces)mesh.material=on?ink:material;
  C.obscured=on;
 };
 async function load(){
  const {scene}=await loadActorModel('assets/creeper.glb?v=16');
  const parts=[];
  scene.traverse(o=>{if(o.isSkinnedMesh)parts.push(o)});
  if(parts.length!==2)throw Error('Missing character surface');
  const source=parts[0].skeleton;
  const joints=source.bones.map(o=>bones.get(o.name));
  if(joints.some(o=>!o)||joints.length!==bones.size)throw Error('Invalid character rig');
  const skeleton=new THREE.Skeleton(joints,source.boneInverses);
  for(const mesh of parts){
   const m=mesh.material;
   // The farm uses legacy linear lighting. Keep both surfaces in the same
   // colour space and let the actual texture supply the eyes and teeth.
   m.map.encoding=THREE.LinearEncoding;
   m.map.anisotropy=4;
   mesh.material=new THREE.MeshPhongMaterial({
    name:m.name,map:m.map,normalMap:m.normalMap,normalScale:new THREE.Vector2(.4,.4),
    specular:0x161515,shininess:19,vertexColors:true,skinning:true,side:THREE.DoubleSide
   });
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
  .loadAsync('assets/creeper-lod.bin?v=21');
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
