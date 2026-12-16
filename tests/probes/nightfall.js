{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const plant=story.drain.getObjectByName('Tendrils');
 check(plant?.isMesh&&plant.geometry.attributes.color&&plant.geometry.index.count<24000,'the chapel has one bounded mesh for leaf and wood detail');
 for(const actor of [story.nico,story.reyes]){
  const lashes=actor.head.getObjectByName('lashes');
  check(lashes.geometry.attributes.position.array.some((y,i)=>i%3===1&&y>.137),'raised brow hairs on '+actor.head.children[0].name);
  const key=lashes.morphTargetInfluences;
  check(!!key?.length,'eyelid motion follows the lashes');
  if(key?.length){
   actor.visible=true;
   let low=1,high=0;
   for(let i=0;i<300;i++){
    story.blink(i/30);
    low=Math.min(low,key[0]);high=Math.max(high,key[0])
   }
   check(high>0.9&&low===0,'blink closes, opens and returns to rest');
   actor.visible=false
  }
 }
 check(!story.double.head.getObjectByName('lashes').material.morphTargets,'the double keeps its independent stare during shader warmup');
 play('chapelSighting',()=>{});nextShot();nextShot();cut.t=4.3;tickCut(0);
 check(cineLamp.intensity>.75,'window light reaches the face through the final step');
 check(C.obscured,'the chapel sighting keeps the hunter silhouetted');
 endCut();
 check(!C.obscured&&C.g.children.some(o=>o.isSkinnedMesh&&o.material.specularMap),'wet leather and cloth have distinct reflections');
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
