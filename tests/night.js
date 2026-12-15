// python3 tests/playtest.py night.html night.js  (serve night.html?night on a test origin)
// Stand beside each target and park the hunter. The game handles input, recording, checkpointing and endings.
assetsReady.then(async()=>{
 const lines=[],check=(ok,label)=>{if(!ok)throw Error(label);lines.push('PASS '+label)};
 const original={raf:window.requestAnimationFrame,render:renderer.render,delta:clock.getDelta};
 const keysToSave=['run','tapes','chapter'].flatMap(k=>['the-scarecrow.'+k,'the-scarecrow.night.'+k]);
 const before=new Map(keysToSave.map(k=>[k,localStorage.getItem(k)]));
 const classicIntact=()=>['run','chapter','tapes'].every(k=>localStorage.getItem('the-scarecrow.'+k)===before.get('the-scarecrow.'+k));
 function tick(n=1){
  while(n--){
   Object.assign(C,{state:'wait',timer:1e6,aware:0,fly:false});C.g.visible=false;
   frame();
  }
 }
 function press(code){
  if(TOUCH){
   const button=$({KeyE:'tbE',KeyF:'tbF',KeyQ:'tbCamera',KeyZ:'tbZoom'}[code]);
   if(code==='KeyQ'||code==='KeyZ')button.click();
   else for(const type of ['touchstart','touchend'])button.dispatchEvent(new TouchEvent(type,{cancelable:true}));
  }else for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}));
 }
 function skip(){for(let i=0;cut&&i<12;i++)$('skip').click()}
 function face(at,yaw,d){
  P.pos.set(at.x+Math.sin(yaw)*d,0,at.z+Math.cos(yaw)*d);collide(P.pos,.35);
  const x=P.pos.x-at.x,z=P.pos.z-at.z;
  P.yaw=Math.atan2(x,z);P.pitch=Math.atan2(at.y-1.62,Math.hypot(x,z));
  tick(2);
 }
 function useTarget(id){
  const target=itemFor(id);
  if(!target?.on)throw Error('Inactive: '+id);
  for(const d of [1.2,1.8,.7,2.4])for(let i=0;i<8;i++){
   face(target.pos,i*Math.PI/4,d);
   if(focus===target){press('KeyE');skip();return}
  }
  throw Error('Could not interact with '+id);
 }
 function recordMark(i){
  const mark=marks[i],mesh=mark.mesh;
  if(!P.zoom)press('KeyZ');
  if(!P.nv)press('KeyF');
  for(const d of [3,2,1.3]){
   face(mesh.position,mesh.rotation.y,d);
   tick(55);
   if(mark.done)break;
  }
  check(mark.done&&filmed.has('farm:'+i),'Recorded mark '+i+' with night vision and zoom');
  if(P.nv)press('KeyF');
  if(P.zoom)press('KeyZ');
  skip();
 }
 function escape(rescue,secret=false){
  if(rescue){recordMark(1);recordMark(2)}
  for(const id of ['llaves','gasolina','candado','correa'])useTarget(id);
  check(current()?.id==='truck'&&parts()===3,'Repairs unlock the truck');
  if(rescue){
   recordMark(3);tick(3);
   check(story.nico.visible&&savedRun()?.cp.filmed.includes('farm:3'),'Nico follows and the post is saved');
   cpRestore(savedRun().cp);tick(2);
   check(story.nico.visible&&marks[3].done,'Rewind keeps Nico with the player');
  }else{
   press('KeyZ');press('KeyF');face(marks[3].mesh.position,.4,3);tick(55);
   check(!marks[3].done,'The post needs both clues');
  }
  const truck=itemFor('truck');
  if(secret){check(labelOf(truck)===tr('Escuchar la radio'),'Radio replaces the truck prompt after both recordings');useTarget('truck');return}
  check(labelOf(truck)===tr(rescue?'Salir con Nico':'Irte sin Nico'),'Truck prompt names the choice');
  useTarget('truck');
  check(!$('win').classList.contains('hide')&&!savedRun(),'Finished and cleared the night checkpoint');
  return $('winStory').innerText.trim();
 }
 try{
  check(new URLSearchParams(location.search).has('night')&&CAMPAIGN.length===1,'One-night route selected');
  window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
  $('go').click();if(!S.started)$('go').click();
  let revealed=false,shadow=false;
  for(let i=0;cut&&i<750;i++){frame();revealed||=C.g.visible||wingShadow.visible}
  check(!cut&&!revealed&&C.state==='wait','No creature or shadow in the opening');
  P.pos.set(.4,0,58);
  for(let i=0;i<80;i++){frame();revealed||=C.g.visible;shadow||=wingShadow.visible}
  check(!revealed&&shadow&&C.firstPass,'First contact on the road is the passing shadow');
  check(current()?.id==='film'&&marks.length===4,'Starts with the house recording');
  const house=marks[0].mesh;
  face(house.position,house.rotation.y,3);
  P.bat=0;press('KeyQ');press('KeyE');tick(65);
  check(!P.raised&&!filmed.size&&current()?.id==='film','A lowered empty camera and Use cannot advance the story');
  check(P.bat>0&&P.bat<=.12,'Lowering the camera recovers reserve power');
  press('KeyZ');tick(65);
  check(!filmed.size&&current()?.id==='film','Optical zoom alone cannot record');
  recordMark(0);tick(3);showLog();
  check($('log').textContent.includes(tr(STORY.night.clues[0])),'The recording is readable in the log');
  check(current()?.id==='parts'&&savedRun()?.cp.g==='parts'&&classicIntact(),'House recording unlocks repairs in a separate save');
  die();tick(210);$('retry').click();tick(2);
  check(!P.dead&&marks[0].done&&current()?.id==='parts','Rewind restores the house recording and repair goal');
  const alone=escape(false);
  $('again').click();skip();
  check(current()?.id==='film'&&!filmed.size&&!marks.some(m=>m.done),'Play again resets the evidence');
  recordMark(0);
  const together=escape(true);
  check(alone===tr(STORY.night.alone)&&together===tr(STORY.night.together)&&alone!==together,'Returning for Nico changes the ending');
  lines.push('Solo: '+alone,'Rescue: '+together);
  for(const ending of ['below','passenger']){
   $('again').click();skip();tick(2);
   check(!echoes.saved().length,'Starting another night clears the witness log');
   recordMark(0);useTarget('busTape');tick(3);
   check(!echoes.knows()&&savedRun().cp.echoes.includes('busTape'),'One tape survives a checkpoint');
   useTarget('pumpTape');tick(3);showLog();
   check(echoes.knows()&&$('log').textContent.includes(tr(STORY.finds.busTape[1])),'Both voices are in the log');
   cpRestore(savedRun().cp);tick(2);check(echoes.knows(),'Rewind remembers both voices');
   escape(true,true);
   const dialog=$('voiceChoice');
   check(dialog.open,'The radio leaves a decision at the truck');
   const closed=new Promise(resolve=>dialog.addEventListener('close',resolve,{once:true}));
   dialog.querySelector('[value="'+ending+'"]').click();await closed;
   check(cut?.name===ending,'The chosen shot sequence starts');
   for(let i=0;cut&&i<700;i++)frame();
   check(!cut&&$('winStory').textContent===tr(STORY.night[ending])&&!savedRun(),'Completed the '+ending+' ending');
  }
  check(classicIntact(),'Campaign save, tapes and unlocked chapters are unchanged');
 }catch(error){lines.push('FAIL '+error.stack)}
 finally{
  for(const [key,value] of before){
   if(localStorage.getItem(key)===value)continue;
   if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
  }
  window.requestAnimationFrame=original.raf;renderer.render=original.render;clock.getDelta=original.delta;
 }
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
});
