// The figures retain their original animated joints and playable fallback meshes.
async function dressCast(story){
 let source;
 try{source=(await loadActorModel('assets/double-face.glb?v=32a')).scene}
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
 // Different rhythms for the two living actors. The double never blinks.
 const living=[story.nico,story.reyes].map(actor=>({actor,lids:fitFace(actor)}));
 story.blink=t=>{
  for(let i=0;i<living.length;i++){
   const {actor,lids}=living[i];
   if(!actor.visible)continue;
   const phase=(t+(i?4.8:1.6))%(i?8.1:9.7);
   const u=phase>=3.27?phase-3.27:phase;
   const amount=THREE.MathUtils.smoothstep(u,0,.068)-THREE.MathUtils.smoothstep(u,.092,.217);
   for(const mesh of lids)mesh.morphTargetInfluences[0]=amount
  }
 };
 return true
}

// Use the existing lid rim and the attached lashes, keeping the eye spheres,
// brows and the rest of the face stationary. Measurements are in head space.
function fitFace(actor){
 const meshes=[],jaw=[];
 actor.head.traverse(o=>{
  const name=o.material?.name,lash=name==='Lashes';
  if(!lash&&name!=='Skin'&&name!=='Weathered')return;
  // r128 caches morph slots per geometry. Keep the still actors on their original mesh.
  const g=o.geometry=o.geometry.clone();
  o.material=o.material.clone();
  const p=g.attributes.position,closed=p.clone();
  for(let i=0;i<p.count;i++){
   const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
   if(z<.085||y<.112||y>.147||lash&&y>.136)continue;
   const smooth=THREE.MathUtils.smoothstep;
   const dx=Math.abs(x-.0325);
   const band=1-smooth(dx,.010,.017);
   const lift=band*(lash?1:1-smooth(Math.abs(y-.1295),.005,.016));
   if(!lift)continue;
   const meet=.127+.001*Math.min(dx/.013,1);
   const dy=lash?-.0064:meet-y;
   closed.setY(i,y+dy*lift);
   closed.setZ(i,z+lift*(.0011+Math.max(0,.103-z)*.98))
  }
  closed.name='Blink';
  g.morphAttributes.position=[closed];
  if(!lash){
   const open=p.clone(),ease=THREE.MathUtils.smoothstep;
   // The lip seam sits 57 mm above the neck pivot. Both skin patches meet on the chin.
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const weight=ease(z,.026,.092)*(1-ease(Math.abs(x),.021,.061))*(1-ease(y,.054,.058));
    open.setXYZ(i,x,y-.012*weight,z-.004*weight)
   }
   open.name='Jaw';
   g.morphAttributes.position.push(open);jaw.push(o)
  }
  o.material.morphTargets=true;
  o.updateMorphTargets();
  meshes.push(o)
 });
 actor.speak=amount=>{for(const mesh of jaw)mesh.morphTargetInfluences[1]=amount};
 return meshes
}
