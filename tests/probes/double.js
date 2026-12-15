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
   const voice=story.double,random=Math.random;
   let draws=0;
   try{
    Math.random=()=>{draws++;return random()};
    for(const actor of [voice,story.nico]){
     poseDouble(actor,'stalk',.1);poseDouble(actor,'reset')
    }
   }finally{Math.random=random}
   check(!draws,'the first appearance does not consume the hunter’s random sequence');
   P.pos.set(-28,0,30);P.yaw=-Math.PI/2;C.state='wait';
   echoes.reset();
   for(const t of [10,11])echoes.step(t,.03,0,false,false,'chapel');
   check(voice.visible,'a face rises at the east window');
   C.state='hunt';echoes.step(11.1,.03,0,false,false,'chapel');
   check(!voice.visible&&!echoes.hushed,'real pursuit cancels the apparition and restores sound');
   C.state='wait';echoes.reset();
   check(typeof cellar==='object'&&!cellar.room.visible,'the cellar starts out of view');
   if(typeof cellar==='object'){
    play('below',()=>{});nextShot();nextShot();tickCut(.3);
    check(cellar.room.visible&&story.nico.visible&&Math.abs(story.nico.position.y-cellar.room.position.y)<.01,'Nico stands on the cellar floor');
    endCut();check(!cellar.room.visible&&!story.nico.visible,'skipping removes the cellar and cast')
   }
   play('together',()=>{});tickCut(1.4);
   const target=story.nico.head.getWorldPosition(new THREE.Vector3()).sub(camera.position);
   const distance=target.length();
   farm.truck.updateWorldMatrix(true,true);
   const sight=new THREE.Raycaster(camera.position,target.normalize(),0,distance);
   sight.camera=camera;check(!sight.intersectObject(farm.truck,true).some(hit=>hit.object.isMesh&&hit.object.visible),'the pickup does not hide Nico on the original rescue route');
   endCut();
   Object.assign(C,{state:'siege',mode:'climb',attack:'este',yaw:-Math.PI/2,st:.45});
   C.pos.copy(boards.este.out);animateCreature(.1,0,false,false,5);
   check(C.g.position.x<C.pos.x-.5&&C.pos.equals(boards.este.out),'the hunter leans into the breach without moving its hitbox');
   for(let i=0;i<45;i++)animateCreature(1/60,0,false,false,5);
   check(Math.abs(C.head.rotation.x)<1&&Math.abs(C.head.rotation.z)<1,'the hunter holds a stable head angle during entry');
   C.state='wait';animateCreature(.1,0,false,false,5);
   check(C.g.position.x===C.pos.x,'the breach pose releases on cancellation');
   for(const action of ['stalk','contort','drop','crawl','window','protect','reset']){
    poseDouble(voice,action,.5,false);voice.updateMatrixWorld(true);
    let valid=true;voice.traverse(o=>{if(!o.matrixWorld.elements.every(Number.isFinite))valid=false});
    check(valid,'finite joint transforms during '+action)
   }
   echoes.reset();check(!echoes.knows(),'the mystery starts unsolved');
   showLog();const tapeCount=$('tapeCount').textContent;
   echoes.read('busTape');showLog();
   check($('tapeCount').textContent===tapeCount&&$('log').textContent.includes(tr(STORY.finds.busTape[1])),'evidence does not change the campaign tape total');
   check(!echoes.knows(),'one witness alone is inconclusive');
   echoes.read('pumpTape');check(echoes.knows(),'the two recordings unlock the new decision');
   const saved=cpSnap();echoes.reset(saved.echoes);check(echoes.knows(),'rewind keeps both recordings');
   echoes.reset();check(!echoes.knows()&&!voice.visible,'restart removes evidence and the double');
  }
 }catch(e){lines.push('ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
