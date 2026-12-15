// The figures retain their original animated joints and playable fallback meshes.
async function dressCast(story){
 let source;
 try{source=(await loadActorModel('assets/double-face.glb?v=29a')).scene}
 catch(error){console.warn('Could not load the cast model',error);return false}
 source.traverse(o=>{
  if(!o.isMesh)return;
  const {name,map,color}=o.material,skin=['Skin','Bruised','Weathered'].includes(name),blood=name.startsWith('Blood_');
  if(map)map.encoding=THREE.LinearEncoding;
  o.material=new THREE.MeshPhongMaterial({
   name,map,vertexColors:!!o.geometry.attributes.color,side:THREE.DoubleSide,
   color:name==='Eyes'?0x72645b:skin?0xffe0cd:color,alphaTest:name==='Hair'?.32:blood?.4:0,
   shininess:blood?30:skin?28:name==='Eyes'?95:6,
   specular:blood?0x0b0706:skin?0x0c0907:name==='Eyes'?0x0b0a09:0x030303,
   polygonOffset:blood,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  if(blood)o.material.color.setRGB(.65,.54,.51);
  o.receiveShadow=true
 });
 function part(name,tint){
  const piece=source.getObjectByName(name).clone();
  if(tint)piece.traverse(o=>{
   if(!o.isMesh||['Hair','Eyes'].includes(o.material.name))return;
   o.material=o.material.clone();o.material.color.setHex(tint)
  });
  return piece
 }
 function dress(actor,coat,sleeves,skin,hat){
  const fake=actor===story.double;
  actor.head.clear();
  actor.head.add(part(fake?'hollow':actor===story.reyes?'deputy':'head',skin),part('mouth'),part('lashes'));
  if(hat)actor.head.add(part(hat,hat==='baseball'?0xb09986:0xcaad94));
  if(fake)actor.head.add(part('stitches'));
  else if(!hat)actor.head.add(part('temple'));
  for(const o of actor.upper.children.slice())if(o.isMesh)actor.upper.remove(o);
  actor.upper.add(part(coat,coat==='upper'?sleeves:coat==='uniform'?0xc8b59b:0xb4a293),part('seams'),part('gussets',sleeves));
  if(coat==='upper')actor.upper.add(part('collar'),part('soaked'));
  if(fake||actor===story.dressed)actor.upper.add(part('bib'));
  actor.arms.forEach((arm,i)=>{
   // Some poses already have a joint for the lower sleeve and hand.
   const elbow=arm.children.find(o=>o.isGroup),side=i?1:-1;
   const lower=elbow?elbow.children[0]:arm.children[3];
   const palm=elbow?elbow.children[2]:arm.children[5];
   function replace(mesh,name,tint,mirror){
    const piece=part(name,tint);
    mesh.geometry=piece.geometry;mesh.material=piece.material;
    mesh.scale.set(mirror,1,1);mesh.rotation.set(0,0,0)
   }
   arm.position.x=side*.222;
   const cloth=coat==='jacket'?'':'cotton';
   replace(arm.children[0],cloth+'sleeve',sleeves,side);
   arm.children[1].visible=arm.children[2].visible=false;
   replace(lower,cloth+'forearm',sleeves,side);
   if(elbow)lower.position.set(0,0,0);
   else lower.position.set(.03*side,-.29,.02);
   (elbow?elbow.children[1]:arm.children[4]).visible=false;
   replace(palm,'hand',skin,-side);
   (elbow?elbow.children[3]:arm.children[6]).visible=false;
   if(!actor.legs[i].children.some(o=>o.isGroup)){
    const leg=actor.legs[i];
    leg.clear();leg.add(part(i?'legR':'legL'))
   }
  })
 }
 dress(story.nico,'jacket',0xc6ac9c,0xffe0cd,'baseball');
 dress(story.double,'jacket',0xa99488,0xd2d3cf,'baseball');
 dress(story.reyes,'uniform',0xa29883,0xe5bb99,'officerHat');
 story.reyes.head.scale.set(1.07,1.04,1.04);
 story.reyes.scale.set(1.105,1.03,1.07);
 dress(story.dressed,'jacket',0xb9988a,0xbda89d);
 story.dressed.upper.add(part('bindings'));
 dress(story.carried,'upper',0x829fae,0xcabeb1);
 dress(story.fallen,'upper',0xd69b8d,0xa77663);
 story.pool.add(part('pool'));
 return true
}
