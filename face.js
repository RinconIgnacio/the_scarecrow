// The figures retain their original animated joints and playable fallback meshes.
async function dressCast(story){
 let source;
 try{source=(await loadActorModel('assets/double-face.glb?v=26a')).scene}
 catch(error){console.warn('Could not load the cast model',error);return false}
 source.traverse(o=>{
  if(!o.isMesh)return;
  const {name,map,color}=o.material,skin=name==='Skin',blood=name.startsWith('Blood_');
  if(map)map.encoding=THREE.LinearEncoding;
  o.material=new THREE.MeshPhongMaterial({
   name,map,vertexColors:!!o.geometry.attributes.color,side:THREE.DoubleSide,
   color:skin?0xffe0cd:color,alphaTest:name==='Hair'?.32:blood?.4:0,
   shininess:blood?42:skin?21:7,specular:blood?0x392221:skin?0x1c1817:0x09090a,
   emissive:name==='Glint'?0xffd893:0,
   polygonOffset:blood,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  });
  if(blood)o.material.color.setRGB(.78,.53,.55);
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
  actor.head.add(part(fake?'hollow':'head',skin),part('brows'));
  if(hat)actor.head.add(part(hat));
  if(fake){
   for(const name of ['weeping','sockets','glints','palate','grin','teeth','stitches','drips'])actor.head.add(part(name))
  }else if(!hat)actor.head.add(part('temple'));
  for(const o of actor.upper.children.slice())if(o.isMesh)actor.upper.remove(o);
  actor.upper.add(part(coat,coat==='upper'?sleeves:null),part('seams'),part('gussets',sleeves));
  if(coat==='upper')actor.upper.add(part('collar'),part('soaked'));
  if(fake||actor===story.dressed)actor.upper.add(part('bib'));
  actor.arms.forEach((arm,i)=>{
   // poseDouble moves the lower sleeve and hand under an elbow before loading.
   const elbow=arm.children.find(o=>o.isGroup),side=i?1:-1;
   const lower=elbow?elbow.children[0]:arm.children[3];
   const palm=elbow?elbow.children[2]:arm.children[5];
   function replace(mesh,name,tint,mirror){
    const piece=part(name,tint);
    mesh.geometry=piece.geometry;mesh.material=piece.material;
    mesh.scale.set(mirror,1,1);mesh.rotation.set(0,0,0)
   }
   const cloth=coat==='jacket'?'':'cotton';
   replace(arm.children[0],cloth+'sleeve',sleeves,side);
   arm.children[1].visible=arm.children[2].visible=false;
   replace(lower,cloth+'forearm',sleeves,side);
   if(elbow)lower.position.set(0,0,0);
   else lower.position.set(.03*side,-.29,.02);
   (elbow?elbow.children[1]:arm.children[4]).visible=false;
   replace(palm,'hand',skin,-side);
   (elbow?elbow.children[3]:arm.children[6]).visible=false;
   if(!elbow){
    const leg=actor.legs[i];
    leg.clear();leg.add(part(i?'legR':'legL'))
   }
  })
 }
 dress(story.nico,'jacket',0xc6ac9c,0xffe0cd,'baseball');
 dress(story.double,'jacket',0xa99488,0xb0b5ad,'baseball');
 dress(story.reyes,'uniform',0xe1decf,0xe5bb99,'officerHat');
 story.reyes.head.add(part('whiskers'));
 story.reyes.scale.set(1.105,1.03,1.07);
 dress(story.dressed,'jacket',0xb9988a,0xbda89d);
 story.dressed.upper.add(part('bindings'));
 dress(story.carried,'upper',0x829fae,0xcabeb1);
 dress(story.fallen,'upper',0xd69b8d,0xa77663);
 story.pool.add(part('pool'));
 return true
}
