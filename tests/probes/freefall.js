{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const n=story.nico,v=()=>new THREE.Vector3();
 const sample=t=>{cut.t=t;tickCut(0);camera.updateMatrixWorld()};
 const steady=$('steady').checked;$('steady').checked=false;
 play('prologue',()=>{});nextShot();nextShot();
 let error=0;
 for(let i=0;i<150;i++){
  sample(i/30);
  const p=story.rival.position.clone();p.y=1.3;
  error=Math.max(error,Math.abs(p.project(camera).x))
 }
 if(!reduced.matches)check(error<.45,'pickup stays within the central 45 percent of the view');
 endCut();play('ditch',()=>{});nextShot();nextShot();
 const turn=n.head.rotation.y;
 sample(2.4);
 check(Math.abs(turn-n.head.rotation.y)>.22&&cineLamp.intensity>0,'Nico turns to Lucía in the hazard light');
 sample(4.999);const shoulder=n.arms[1].rotation.x;
 nextShot();check(Math.abs(n.arms[1].rotation.x-shoulder)<.005,'match the shoulder across the reverse angle');
 sample(3.7);check(Math.abs(n.arms[1].rotation.x-shoulder)>.15,'he lowers the arm as she answers');
 endCut();
 let done=0;
 for(const skip of [true,false]){
  $('steady').checked=!skip;
  play('fall',()=>done++);
  const {torch,grate}=story,elbow=doubleJoints.get(n)[0].elbow;
  const start=n.upper.rotation.x;
  sample(4.499);
  check(n.upper.rotation.x-start>.45&&torch.visible,'Nico stoops to shine the light down');
  const held=torch.position.clone();
  check(held.distanceTo(elbow.children[2].getWorldPosition(v()))<.08,'flashlight is in his palm');
  nextShot();check(held.distanceTo(torch.position)<.006,'light holds through cut');
  sample(.8);const loose=torch.position.y;
  sample(1.15);check(loose-torch.position.y>.42,'torch accelerates after release');
  sample(2.4);check(torch.visible&&torch.position.y< -3&&cineLamp.position.y< -2,'light hits the shaft floor');
  nextShot();const origin=camera.position.clone();sample(1.4);
  check(grate.visible&&grate.rotation.x>1,'grate swings from the far edge');
  const axis=camera.quaternion.clone();sample(2.8);
  check(axis.angleTo(camera.quaternion)<.35,'the shaft stays upright through impact');
  check((!skip||reduced.matches)?camera.position.equals(origin):camera.position.y< -2,'steady framing or descent inside the shaft');
  if(skip)$('skip').click();else tickCut(.5);
  check(!cut&&!torch.visible&&grate.visible&&grate.rotation.x===0&&!n.visible&&cineLamp.intensity===0,'restore the set on '+(skip?'skip':'completion'))
 }
 check(done===2,'both exits return control once');
 $('steady').checked=steady;
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
