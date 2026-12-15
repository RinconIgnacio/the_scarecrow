{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const sample=t=>{
  cut.t=t;tickCut(0);C.g.updateMatrixWorld(true);
  return {head:C.head.rotation.y,hip:C.g.rotation.y,spine:C.tor.rotation.x,
          hand:C.clawL.getWorldPosition(new THREE.Vector3()),boot:C.bootR.getWorldPosition(new THREE.Vector3())}
 };
 const attached=()=>[-1,1].every(sign=>{
  const side=sign<0?'L':'R';
  story.carried.upper.updateWorldMatrix(true,false);
  const target=story.carried.upper.localToWorld(new THREE.Vector3(-sign*.21,.49,.05));
  C['e'+side].updateWorldMatrix(true,false);
  const grip=C['claw'+side].position.clone().add(new THREE.Vector3(sign*.021,-.093,.036));
  return C['e'+side].localToWorld(grip).distanceTo(target)<.005
 });
 play('chapelSighting',()=>{});
 const skins=C.g.children.filter(o=>o.isSkinnedMesh);
 check(skins.length===2&&skins.every(o=>o.material.map&&o.material.vertexColors)&&skins.some(o=>o.material.normalMap),'the chapel retains skin, coat and relief maps');
 const savedSound=sound,cues=[];
 sound={play:name=>cues.push(name)};
 check(attached(),'both hands are on the shoulders on the very first frame');
 const fingers=()=>C.tipR.rotation.z;
 const closed=fingers();
 const open=sample(.1),load=sample(3.3),carry=sample(6-.001);
 check(Math.abs(load.spine-open.spine)>.04&&open.hand.distanceTo(load.hand)>.04,'the first wide shot shows a shift under the weight');
 nextShot();
 check(carry.hand.distanceTo(sample(0).hand)<.005,'no jump across the first cut');
 const elbows=story.carried.arms.map(arm=>arm.children.find(c=>c.isGroup));
 const start=sample(.2),lift=elbows.map(e=>e?.rotation.x),low=sample(2.4);
 check(elbows.every((e,i)=>e&&Math.abs(e.rotation.x-lift[i])>.07),'both elbows move independently as the weight settles');
 check(attached(),'both hands still touch at the lip of the drain');
 check(start.hand.distanceTo(low.hand)>.24&&story.victim.visible,'lower the grip to the drain');
 check(start.boot.distanceTo(low.boot)<.01,'the planted boot holds through the bend');
 sample(3.3);
 check(Math.abs(fingers()-closed)>.4,'fingers uncurl at release');
 check(!story.victim.visible&&story.waiting.visible,'the body falls through before the reaction');
 const listen=sample(4.999);
 nextShot();
 const still=sample(0),listening=C.jaw.rotation.x;
 sample(.23);
 check(Math.abs(C.gaze.value.x)>.008&&Math.abs(C.head.rotation.y-still.head)<.05,'eyes move before the head');
 const look=sample(.7),step=sample(1.36);
 check(Math.abs(C.jaw.rotation.x-listening)>.05,'the jaw reacts after the head turns');
 check(cineLamp.color.r>cineLamp.color.b*1.4,'warm light separates the hunter from the wall');
 sample(3);const before=C.bootL.getWorldPosition(new THREE.Vector3()),end=sample(4.3);
 check(C.bootL.getWorldPosition(new THREE.Vector3()).x>before.x+.32,'a deliberate step towards the truck');
 check(listen.hand.distanceTo(still.hand)<.006,'carry the release into the turn');
 check(Math.abs(look.head-still.head)>.5&&Math.abs(look.hip-still.hip)<.1,'the head turns before the hips');
 check(step.boot.y>still.boot.y+.025,'the pivot lifts the moving boot');
 check(Math.cos(end.hip+end.head-1.41)>.95&&C.g.visible,'the hunter finishes facing the truck');
 sound=savedSound;
 check(cues.join(',')==='thunder,swish,water1,boots1,boots0,boots2,boots1','thunder, cloth, splash and four footfalls in order');
 endCut();
 check(cineLamp.intensity===0&&C.gaze.value.lengthSq()===0&&!story.victim.visible&&!story.waiting.visible&&Math.abs(C.eL.rotation.y)<.01,'clear the chapel pose after a skip');
 C.lift=1;C.dive=0;
 const span=phase=>{C.phase=phase;animateCreature(0,0,true,false,10);return C.wR.scale.x};
 const recovery=span(0),down=span(Math.PI);
 check(down>recovery+.13,'wing folds in recovery and extends on the power stroke');
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
