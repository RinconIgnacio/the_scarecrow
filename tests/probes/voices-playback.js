(async()=>{
 const log=[],check=(ok,line)=>{if(!ok)throw Error(line);log.push('PASS '+line)}
 try{
  const bank=window.tapeVoices,entries=Object.entries(bank);
  const lines=Object.values(STORY.scenes).flat().filter(s=>s.line);
  check(lines.every(s=>bank[s.line]&&['es','en'].every(l=>bank[s.line][l][1]<=s.dur)),'All '+lines.length+' cinematic cues fit both languages');
  check(entries.length===228&&entries.every(([,c])=>c.en&&c.es),'Every caption has both language tracks');
  const ac=new OfflineAudioContext(2,24000*6,24000);
  let lowest=1,highest=0,seconds=0;
  for(const [text,localized] of entries){
   for(const [lang,[data,expected]] of Object.entries(localized)){
    const buffer=await ac.decodeAudioData(Uint8Array.from(atob(data),x=>x.charCodeAt(0)).buffer);
    if(Math.abs(buffer.duration-expected)>.13)throw Error('timing '+text+' '+lang);
    const samples=buffer.getChannelData(0);
    let peak=0;for(const a of samples)peak=Math.max(peak,Math.abs(a));
    if(!(peak>.015&&peak<1.05))throw Error('amplitude '+peak+' '+text+' '+lang);
    // The scream follows the narration at the grate. Nico cries out before the voice-over.
    if(text===STORY.scenes.fall.find(s=>s.cue==='fall').line)
     check(samples.subarray(24000*2.6,24000*2.9).some(v=>Math.abs(v)>.08),'Grate reaction in '+lang);
    if(text===STORY.scenes.taken.find(s=>s.cue==='lift').line)
     check(buffer.duration>4.8&&samples.subarray(24000*4.3).some(v=>Math.abs(v)>.03),'Abduction and narration in '+lang);
    lowest=Math.min(lowest,peak);highest=Math.max(highest,peak);seconds+=buffer.duration;
   }
  }
  check(seconds>1000,'Decoded all '+entries.length*2+' clips with '+seconds.toFixed(1)+' seconds. Peak range '+lowest.toFixed(3)+'–'+highest.toFixed(3));
  for(const lang of ['en','es']){
   const ac=new OfflineAudioContext(2,24000*5,24000),bus=ac.createGain();bus.connect(ac.destination);
   let release,ready=new Promise(r=>release=r);
   const d=createDialogue(ac,bus,bank,on=>{if(on)release()});
   d.play(STORY.aftervoices.window,lang);
   d.play(STORY.aftervoices.monitor,lang);
   await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('did not start')),1500))]);
   const result=await ac.startRendering(),left=result.getChannelData(0),right=result.getChannelData(1);
   let power=0,side=0,after=0;
   for(let i=0;i<left.length;i++){power+=left[i]**2;side+=(left[i]-right[i])**2;if(i>24000*3.5)after+=left[i]**2}
   check(power>1&&side>.1&&after===0,'Rendered one stereo answer in '+lang+' with silence after playback');
  }
 }catch(e){log.push('FAIL '+e.message)}
 const pre=document.createElement('pre');pre.textContent=log.join('\n');document.body.replaceChildren(pre)
})();
