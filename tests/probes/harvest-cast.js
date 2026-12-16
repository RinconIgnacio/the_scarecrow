{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const has=(actor,name)=>actor?.getObjectByName(name);
 check(has(story.double.head,'stitches')&&!has(story.double.head,'grin')&&!has(story.double.head,'teeth'),'the damage follows the natural mouth');
 check(!has(story.double.head,'sockets')&&!has(story.double.head,'glints'),'no painted sockets or glowing pins over the eyes');
 const detail=has(story.double.head,'hollow');
 const surfaces=new Set();
 detail?.traverse(o=>{if(o.isMesh&&o.material.map)surfaces.add(o.material.name)});
 check(surfaces.has('Eyes')&&surfaces.has('Bruised'),'the double uses human eyes and a separate weathered skin');
 for(const actor of [story.nico,story.reyes,story.double]){
  let eyes;
  actor.head.traverse(o=>{if(o.material?.name==='Eyes')eyes=o.geometry.attributes.position});
  const bounds=[new THREE.Box3(),new THREE.Box3()];
  for(let i=0;i<(eyes?.count||0);i++){
   const p=new THREE.Vector3().fromBufferAttribute(eyes,i);
   bounds[Number(p.x>0)].expandByPoint(p)
  }
  const [a,b]=bounds.map(box=>box.getCenter(new THREE.Vector3()));
  check(b.x-a.x>.06&&b.x-a.x<.069&&Math.abs(a.x+b.x)<.002&&Math.abs(a.y-b.y)<.001&&Math.abs(a.z-b.z)<.0015,'level, centered eyes on '+actor.head.children[0].name);
 }
 check(story.double.arms.every(arm=>Math.abs(arm.position.x)<.23),'jacket shoulders follow the torso');
 check(has(story.nico.head,'head')&&!has(story.nico,'grin'),'Nico retains his own face');
 check(has(story.reyes,'uniform')&&has(story.reyes,'officerHat'),'Reyes has a uniform and hat');
 check(story.carried.name==='sealedSack'&&story.carried.geometry===story.fallen.geometry&&!story.carried.children.length,'both sacks share a sealed shell without exposed limbs');
 check(has(story.dressed,'bindings')&&has(story.dressed,'jacket'),'the body on the post wears the jacket and bindings');
 if(story.carried){
  play('passenger',()=>{});nextShot();nextShot();
  for(const t of [0,.47,.9]){
   cut.t=t;tickCut(0);camera.updateMatrixWorld();story.double.updateWorldMatrix(true,true);
   check(Math.abs(story.double.head.rotation.z)<.09,'restrained neck angle during the close-up at '+t+' s');
   const eyes=story.double.head.localToWorld(new THREE.Vector3(0,.13,.11)).project(camera);
   check(story.double.visible&&Math.abs(eyes.x)<.7&&Math.abs(eyes.y)<.8&&Math.abs(eyes.z)<1,'the eye line is in the mirror shot at '+t+' s')
  }
  endCut();
  play('chapelSighting',()=>{});
  nextShot();cut.t=1;tickCut(0);
  check(story.waiting.visible&&story.victim.visible,'both people appear in the chapel shot');
  cut.t=4;tickCut(0);
  check(!story.victim.visible&&story.waiting.visible,'only one remains by the drain');
  endCut();cineReset();
  check(!story.waiting.visible&&!story.victim.visible&&!story.dressed.visible,'no bodies leak into gameplay');
 }
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
