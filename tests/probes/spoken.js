(async()=>{
 const log=[],check=(ok,line)=>log.push((ok?'PASS ':'FAIL ')+line);
 try{
  const n=story.nico,r=story.reyes,skin=a=>a.head.getObjectByProperty('name',a===n?'head':'deputy').children.find(o=>o.material?.name==='Skin'||o.material?.name==='Weathered');
  check(!!n.speak&&!!r.speak&&!story.double.speak,'living speakers have independent jaws');
  if(n.speak){
   const ac=new OfflineAudioContext(1,24000*5,24000);
   for(const lang of ['en','es']){
    const line=STORY.scenes.ditch[2].line;
    const buffer=await ac.decodeAudioData(Uint8Array.from(atob(window.tapeVoices[line][lang][0]),x=>x.charCodeAt(0)).buffer);
    const weights=Array.from({length:Math.ceil(buffer.duration*30)+20},(_,i)=>jawOpening(buffer,i/30));
    check(Math.max(...weights)>.62&&weights.every(w=>w>=0&&w<=1)&&weights.slice(-20).every(x=>!x),lang+' syllables move and return to rest')
   }
   const old=dialogue;
   dialogue={play:()=>0,stop:()=>{},jaw:()=>.72};
   play('ditch',()=>{});nextShot();nextShot();
   check(skin(n).morphTargetInfluences[1]===.72&&skin(r).morphTargetInfluences[1]===0,'only Nico speaks');
   story.blink(1.76);
   check(skin(n).morphTargetInfluences[0]>.9&&skin(n).morphTargetInfluences[1]===.72,'blink and voice can overlap');
   nextShot();check(!skin(n).morphTargetInfluences[1],'Nico listens during Lucía’s line');
   n.speak(1);endCut();check(!skin(n).morphTargetInfluences[1],'skip closes his mouth');
   play('cruiser',()=>{});nextShot();
   check(skin(r).morphTargetInfluences[1]===.72&&!skin(n).morphTargetInfluences[1],'Reyes speaks alone at the station');
   endCut();dialogue=old
  }
 }catch(e){log.push('FAIL '+String(e))}
 const pre=document.createElement('pre');pre.textContent=log.join('\n');document.body.replaceChildren(pre)
})();
