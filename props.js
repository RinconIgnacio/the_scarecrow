// Photo-scanned CC0 props from Poly Haven, packed as GLB. Colliders are added at
// build time so the nav grid and grass see them; meshes stream in once loaded.
function buildProps({scene,cols}){
 const loader=new THREE.GLTFLoader(),cache={},groups=[];
 function model(file,done){
  cache[file]=cache[file]||new Promise(ok=>loader.load('assets/'+file+'.glb',gltf=>{
   // Match the scene's Phong lighting; PBR materials glow without an environment map.
   gltf.scene.traverse(o=>{if(!o.isMesh)return;const m=o.material;
    o.material=new THREE.MeshPhongMaterial({map:m.map,normalMap:m.normalMap,normalScale:m.normalScale,
     transparent:m.transparent,opacity:m.opacity,side:m.side,shininess:m.metalness>.5?30:8,specular:m.metalness>.5?0x2a2620:0x111111});
    o.castShadow=o.receiveShadow=true});ok(gltf.scene)
  }));
  cache[file].then(s=>done(s.clone()))
 }
 function put(file,x,z,{yaw=0,y=0,tilt=0,size=0}={}){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.set(tilt,yaw,0,'YXZ');scene.add(g);
  if(size)cols.push({x0:x-size,x1:x+size,z0:z-size,z1:z+size,low:1,top:file==='tyre'?.56:undefined});
  groups.push(g);model(file,m=>g.add(m));return g
 }
 // The cabinet and bales already have colliders. Parent both interiors before the farm is grouped.
 const kitchen=new THREE.Group(),tack=new THREE.Group();
 kitchen.position.set(-32,0,30);tack.position.set(36,0,-12);scene.add(kitchen,tack);
 model('farm_interior',m=>{
  for(const [room,name] of [[kitchen,'farm_house_kitchen'],[tack,'farm_barn_tack']]){
   const mesh=m.getObjectByName(name);mesh.castShadow=false;room.add(mesh);
  }
 });
 // Oil drums along the barn's east wall and beside the farmhouse.
 for(const [x,z,yaw] of [[45.8,-8.2,0],[45.85,-8.78,1.2],[46.35,-8.45,2.4],[-24.4,26.4,.5],[-24.45,27,2]])put('barrel',x,z,{yaw,size:.26});
 // Crates stacked under the farmhouse's east window.
 put('crate',-27.6,36.7,{yaw:.05,size:.45});put('crate',-27.55,36.72,{yaw:-.08,y:.33});put('crate',-27.62,36.68,{yaw:.14,y:.66});
 // Old tyres stacked flat behind the barn.
 for(let i=0;i<3;i++)put('tyre',27.8+.04*i,-21,{tilt:Math.PI/2,yaw:i,y:.08+i*.16,size:i?0:.32});
 // A spade left standing in fresh earth at the cemetery.
 put('spade',-23.4,-67.6,{y:.32,tilt:.18,yaw:.7});
 // Tomás's camp: a cut stump and his dead lantern.
 put('stump',-44.8,76.6,{y:.12,yaw:1,size:.6});put('lantern',-46.6,78.9,{yaw:.5});
 // The porch rocking chair moves on its own.
 const rocker=put('rocker',-34.9,36.9,{yaw:.35,size:.4});
 return {model,update(t,eye,range){
  for(const g of groups)g.visible=g.position.distanceToSquared(eye)<range*range;
  kitchen.visible=kitchen.position.distanceToSquared(eye)<18*18;
  tack.visible=tack.position.distanceToSquared(eye)<18*18;
  rocker.rotation.x=.07*Math.sin(t*1.4)*Math.max(0,Math.sin(t*.21))
 }}
}
