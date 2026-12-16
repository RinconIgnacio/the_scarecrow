{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const sample=t=>{
  cut.t=t;tickCut(0);C.g.updateMatrixWorld(true);
  return {head:C.head.rotation.y,hip:C.g.rotation.y,spine:C.tor.rotation.x,
          hand:C.clawL.getWorldPosition(new THREE.Vector3()),boot:C.bootR.getWorldPosition(new THREE.Vector3())}
 };
 const attached=()=>[-1,1].every(sign=>{
  const side=sign<0?'L':'R';
  story.carried.updateWorldMatrix(true,false);
  const target=story.carried.localToWorld(new THREE.Vector3(-sign*.21,.49,.05));
  C['e'+side].updateWorldMatrix(true,false);
  const grip=C['claw'+side].position.clone().add(new THREE.Vector3(sign*.021,-.093,.036));
  return C['e'+side].localToWorld(grip).distanceTo(target)<.005
 });
 play('chapelSighting',()=>{});
 // Check the authored lenses as well as the pose. A narrow lens at road
 // distance used to turn the listening beat into a full face portrait.
 const distant=()=>camera.fov>=22&&camera.position.distanceTo(C.g.position)>20&&C.obscured;
 check(distant(),'first sighting stays on the road in silhouette');
 const lip=story.lip.getWorldPosition(new THREE.Vector3());
 const normal=new THREE.Vector3(0,1,0).transformDirection(story.lip.matrixWorld);
 check(lip.y>.8&&normal.z<-.3&&normal.x>.15,'raised open mouth tilts toward the carrier and the road');
 check(story.rival.visible&&story.rival.position.distanceTo(story.drain.position)<6,'rival is parked beside the pipe');
 const savedSound=sound,cues=[],levels=[];
 sound={play:name=>cues.push(name),tension:v=>levels.push(v)};
 check(Object.values(STORY.scenes).flat().every(shot=>!shot.line||/^[A-ZÁÉÍÓÚÑ ]+(?: \([^)]+\))?:/.test(shot.line)),'cinematic captions are dialogue only');
 check(!$('sub').classList.contains('on'),'no explanatory caption over the first sighting');
 check(attached(),'both hands are on the shoulders on the very first frame');
 const open=sample(.1),load=sample(3.3),carry=sample(6-.001);
 check(Math.abs(load.spine-open.spine)>.04&&open.hand.distanceTo(load.hand)>.04,'the first wide shot shows a shift under the weight');
 nextShot();
 check(carry.hand.distanceTo(sample(0).hand)<.005,'no jump across the first cut');
 check(distant(),'release stays at a distance');
 const start=sample(.2),low=sample(2.4);
 check(attached(),'both hands still touch at the lip of the drain');
 check(start.hand.distanceTo(low.hand)>.24&&story.victim.visible,'lower the grip to the drain');
 check(start.boot.distanceTo(low.boot)<.01,'the planted boot holds through the bend');
 sample(3.3);
 check(!story.victim.visible&&story.waiting.visible,'the body falls through before the reaction');
 const listen=sample(4.999);
 nextShot();
 const still=sample(0),look=sample(.7),step=sample(1.36);
 sample(3);const before=C.bootL.getWorldPosition(new THREE.Vector3()),end=sample(4.3);
 check(C.bootL.getWorldPosition(new THREE.Vector3()).x>before.x+.32,'a deliberate step towards the truck');
 check(listen.hand.distanceTo(still.hand)<.006,'carry the release into the turn');
 check(Math.abs(look.head-still.head)>.5&&Math.abs(look.hip-still.hip)<.1,'the head turns before the hips');
 check(step.boot.y>still.boot.y+.025,'the pivot lifts the moving boot');
 check(distant(),'the final turn never cuts to a portrait');
 check(Math.cos(end.hip+end.head-1.41)>.95&&C.obscured,'the silhouette finishes facing the truck');

 check(cues.join(',')==='thunder,swish,water1,boots1,boots0,boots2,boots1','thunder, cloth, splash and four footfalls in order');
 endCut();
 sound=savedSound;
 check(levels.length===3&&levels[0]>0&&levels[1]>levels[0]&&levels[2]===0,'score swells on the turn and fades when skipped');
 check(!C.obscured&&!story.victim.visible&&!story.waiting.visible&&Math.abs(C.eL.rotation.y)<.01,'clear the chapel pose after a skip');
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
