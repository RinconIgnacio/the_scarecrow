{
 const pre=document.createElement('pre'),lines=[];
 const check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 try{
  const {nico,reyes,dressed,victim,waiting,grate}=story;
  for(const actor of [nico,reyes,dressed,victim.children[0],waiting.children[0]]){
   check(actor?.head.getObjectByName('head')&&actor.arms.length===2&&actor.legs.length===2&&
    [...actor.arms,...actor.legs].every(joint=>joint.children[0]?.getObjectByProperty('isMesh',true)),'head and four articulated limbs');
  }
  check(nico.getObjectByName('baseball')&&reyes.getObjectByName('officerHat'),'distinct costumes');
  check(dressed.getObjectByName('jacket')&&dressed.arms[0].rotation.z<-1,'Nico on the crossbar');
  check(nico.arms[0].getObjectByName('jacketL')&&reyes.arms[1].getObjectByName('uniformR'),'shoulder seams move with the arms');
  play('chapelSighting',()=>{});
  check(!grate.visible&&waiting.visible&&victim.visible,'two people at the open drain');
  nextShot();
  cut.t=1;tickCut(0);
  const held=victim.position.y;
  cut.t=2.8;tickCut(0);
  check(held>victim.position.y&&victim.visible,'released body drops');
  cut.t=3.4;tickCut(0);
  check(!victim.visible&&waiting.visible,'one person remains beside the shaft');
  endCut();
  check(!waiting.visible&&!victim.visible&&grate.visible,'skip resets the chapel');
 }catch(e){lines.push('FAIL '+e.stack)}
 pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
