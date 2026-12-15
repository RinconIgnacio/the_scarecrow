{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const has=(actor,name)=>actor?.getObjectByName(name);
 check(has(story.double.head,'grin')&&has(story.double.head,'stitches'),'the double wears the stitched grin');
 check(has(story.nico.head,'head')&&!has(story.nico,'grin'),'Nico retains his own face');
 check(has(story.reyes,'uniform')&&has(story.reyes,'officerHat'),'Reyes has a uniform and hat');
 check(has(story.carried,'upper')&&has(story.fallen,'upper')&&has(story.pool,'pool'),'two people at the drain');
 check(has(story.dressed,'bindings')&&has(story.dressed,'jacket'),'the body on the post wears the jacket and bindings');
 if(story.carried){
  play('passenger',()=>{});nextShot();nextShot();
  for(const t of [0,.47,.9]){
   cut.t=t;tickCut(0);camera.updateMatrixWorld();story.double.updateWorldMatrix(true,true);
   const eyes=has(story.double,'glints').localToWorld(new THREE.Vector3(.013,.13,.11)).project(camera);
   check(story.double.visible&&Math.abs(eyes.x)<.7&&Math.abs(eyes.y)<.8&&Math.abs(eyes.z)<1,'the eye reflection is in the mirror shot at '+t+' s')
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
