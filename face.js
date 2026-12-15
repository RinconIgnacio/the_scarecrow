// Both actors share the same costume and mesh buffers, including the worn cap.
// Keep the built-in figure playable if the model cannot load.
async function dressBrothers(actors){
 let source;
 try{source=(await loadActorModel('assets/double-face.glb')).scene}
 catch(error){console.warn('Could not load the cast model',error);return false}
 source.traverse(o=>{
  if(!o.isMesh)return;
  const {name,map}=o.material,skin=name==='Skin',hair=name==='Hair';
  if(map)map.encoding=THREE.LinearEncoding;
  o.material=new THREE.MeshPhongMaterial({
   map,vertexColors:!!o.geometry.attributes.color,side:THREE.DoubleSide,
   color:skin?0xffe0cd:0xffffff,alphaTest:hair?.32:0,
   shininess:skin?21:7,specular:skin?0x1c1817:0x09090a
  });
  if(['gussets','sleeve','forearm'].includes(o.name))o.material.color.setHex(0xc6ac9c);
  o.receiveShadow=true
 });
 for(const actor of actors){
  const part=name=>source.getObjectByName(name).clone();
  actor.head.clear();
  actor.head.add(part('head'),part('brows'),part('baseball'));
  for(const o of actor.upper.children.slice())if(o.isMesh)actor.upper.remove(o);
  actor.upper.add(part('jacket'),part('seams'),part('gussets'));
  actor.arms.forEach((arm,i)=>{
   // A pose may already have moved the palm under the elbow. Swap only
   // geometry/material so all pivot indices and local positions stay intact.
   const elbow=arm.children.find(o=>o.isGroup);
   const palm=elbow?elbow.children[2]:arm.children[5],thumb=elbow?elbow.children[3]:arm.children[6];
   const hand=part('hand'),side=i?1:-1;
   function dress(mesh,name){
    const cloth=source.getObjectByName(name);
    mesh.geometry=cloth.geometry;mesh.material=cloth.material;
    mesh.scale.set(side,1,1);mesh.rotation.set(0,0,0)
   }
   dress(arm.children[0],'sleeve');
   arm.children[1].visible=arm.children[2].visible=false;
   const lower=elbow?elbow.children[0]:arm.children[3];
   dress(lower,'forearm');
   if(elbow)lower.position.set(0,0,0);
   else lower.position.set(.03*side,-.29,.02);
   (elbow?elbow.children[1]:arm.children[4]).visible=false;
   palm.geometry=hand.geometry;palm.material=hand.material;palm.scale.set(i?-1:1,1,1);
   thumb.visible=false;
  });
 }
 return true
}
