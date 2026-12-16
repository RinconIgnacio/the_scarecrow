// A late decode after a skip must never speak over the next line.
{
 const out=[],test=(ok,name)=>out.push((ok?'PASS ':'FAIL ')+name);
 // The harvest chapter plays the rhythm against the truck window instead of naming it.
 test(STORY.campaign.every(c=>c.id==='harvest'?c.goals.some(g=>g.reply==='glass'):JSON.stringify(c.goals).includes('golpe')),'The knock motif runs through all seven chapters');
 test(typeof createDialogue==='function','Offline dialogue player installed');
 if(typeof createDialogue==='function'){
  const decoded=[],starts=[],stops=[];
  const ac={currentTime:0,decodeAudioData(bytes){return {then(fn){decoded.push(()=>fn(new Uint8Array(bytes)[0]));return {catch(){}}}}},
   createGain(){return {gain:{setTargetAtTime(){}},connect(){}}},
   createBufferSource(){return {connect(){},start(){starts.push(this.buffer)},stop(){stops.push(this.buffer)}}}};
  const bank={uno:{es:['AQ==',1],en:['Ag==',2]}};
  const d=createDialogue(ac,{},bank);
  test(d.play('uno','es')===1&&d.play('uno','en')===2,'Durations follow the selected language');
  decoded[1]();decoded[0]();
  test(starts.join()==='2','A late decode cannot interrupt the next line');
  d.stop();d.stop();
  test(stops.join()==='2','Stopping is safe twice');
  d.play('uno','es');d.stop();decoded[2]();
  test(starts.join()==='2','Skipping cancels a pending recording');
  test(!d.play('missing','en'),'Unrecorded lines keep their subtitles');
 }
 const pre=document.createElement('pre');pre.textContent=out.join('\n');document.body.replaceChildren(pre)
}
