{
 const pre=document.createElement('pre'),lines=[];
 const check=(ok,msg)=>lines.push((ok?'PASS ':'FAIL ')+msg);
 (async()=>{
  for(let i=0;i<100&&!story.grate.getObjectByName('farm_chapel_grate');i++)await new Promise(r=>setTimeout(r,80));
  const checkPart=(g,name)=>check(g.getObjectByName(name)?.material.map?.image?.width>0,name+' has its baked colour map');
  checkPart(story.grate,'farm_chapel_grate');
  checkPart(story.bell,'farm_chapel_bell');
  checkPart(zones.station.bell,'farm_chapel_bell');
  checkPart(tape,'farm_post_camera');
  checkPart(zones.farm.group,'farm_cemetery_tablet');
  checkPart(zones.farm.group,'farm_house_kitchen');
  checkPart(zones.farm.group,'farm_barn_tack');
  checkPart(zones.crypt.group,'crypt_chamber_mended');
  checkPart(zones.crypt.group,'crypt_shaft_roots');
  play('prologue',()=>{});
  check(pickupCab.visible&&pickupCab.children.length>0,'pickup cab in the opening shot');
  while(cut&&cut.shot.cue!=='freeze')nextShot();
  check(cut&&!pickupCab.visible,'exterior shot clears the cab');
  if(cut)endCut();
  check(!pickupCab.visible&&cineLamp.intensity===0,'cab and lamp reset');
  CUES.bell.tick(0,1);
  check(Math.abs(story.bell.rotation.z)>.1,'bronze bell swings');
  CUES.fall.start();
  check(!story.grate.visible,'grate drops on cue');
  cineReset();
  check(story.grate.visible&&story.bell.rotation.z===0,'grate and bell reset');
  const mat=new THREE.Matrix4();
  check(grass.cells.every(({m,full})=>{
   for(let i=0;i<full;i++){
    m.getMatrixAt(i,mat);
    if(Math.hypot(mat.elements[12]-56.08,mat.elements[14]-41.26)<1.099)return false;
   }
   return true;
  }),'no grass in the camcorder close-up');
  const hide=C.g.children.find(o=>o.isSkinnedMesh&&o.material.name==='Hide');
  C.detail(C.g.position.clone().add(V3([0,0,6])),.85);
  check(hide.geometry.index.count/3<=17000,'pursuit uses the lightweight body');
  C.detail(C.g.position,0);
  check(hide.geometry.index.count/3>100000,'close shots retain the original body');
  pre.textContent=lines.join('\n');
 })().catch(e=>pre.textContent='FAIL '+e.stack).finally(()=>document.body.replaceChildren(pre));
}
