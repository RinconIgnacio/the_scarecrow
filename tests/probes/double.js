{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 try{
  check(typeof echoes==='object','a second voice can follow you');
  if(typeof echoes==='object'){
   const walk=(x,z,r)=>{const p=new THREE.Vector3(x,0,z);collide(p,r);return Math.hypot(p.x-x,p.z-z)<.001};
   for(const r of [.35,.45]){
    check(Array.from({length:33},(_,i)=>walk(19,34-i*.25,r)&&!cornAt(19,34-i*.25)).every(Boolean),'the bus aisle is open at radius '+r);
    check(!walk(20,28,r)&&!walk(-74,43,r),'solid seats and tower at radius '+r)
   }
   const voice=story.double;
   for(const action of ['stalk','contort','drop','crawl','window','protect','reset']){
    poseDouble(voice,action,.5,false);voice.updateMatrixWorld(true);
    let valid=true;voice.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))valid=false});
    check(valid,'finite joint transforms during '+action)
   }
   echoes.reset();check(!echoes.knows(),'the mystery starts unsolved');
   echoes.read('busTape');check(!echoes.knows(),'one witness alone is inconclusive');
   echoes.read('pumpTape');check(echoes.knows(),'the two recordings unlock the new decision');
   const saved=cpSnap();echoes.reset(saved.echoes);check(echoes.knows(),'rewind keeps both recordings');
   echoes.reset();check(!echoes.knows()&&!voice.visible,'restart removes evidence and the double');
  }
 }catch(e){lines.push('ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
