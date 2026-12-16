// One context for the title and gameplay. The offline build supplies data URIs.
function createSoundscape(ac,master){
 const buffers=new Map();
 const bus=ac.createGain(),rain=ac.createGain(),filter=ac.createBiquadFilter();
 bus.gain.value=0;bus.connect(master);
 const weather=ac.createGain();
 rain.gain.value=0;filter.connect(rain).connect(weather).connect(master);
 // Keep clues, direct impacts and danger cues clear of the dialogue duck.
 const details=ac.createGain();
 details.connect(master);
 function duck(talking){
  weather.gain.setTargetAtTime(talking?.38:1,ac.currentTime,talking?.045:.32);
  details.gain.setTargetAtTime(talking?.6:1,ac.currentTime,talking?.035:.23)
 }
 // One shared stereo tail. The direct signal retains its bearing. Use local
 // noise so the room never changes the game's random sequence.
 const send=ac.createGain(),reverb=ac.createConvolver();
 send.gain.value=0;send.connect(reverb).connect(weather);
 function space(place){
  const wet=place==='crypt'?.39:place==='mill'?.26:place==='room'?.13:0;
  if(wet&&!reverb.buffer){
   const hz=ac.sampleRate,ir=ac.createBuffer(2,Math.ceil(.94*hz),hz);
   let seed=701;
   for(let side=0;side<2;side++){
    const data=ir.getChannelData(side);
    let low=0;
    for(let i=Math.round((.018+side*.006)*hz);i<data.length;i++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     low+=.43*(seed/2147483648-1-low);
     data[i]=low*Math.exp(-7*i/hz)
    }
   }
   reverb.buffer=ir
  }
  send.gain.setTargetAtTime(wet,ac.currentTime,.045)
 }
 let bed=null;
 async function background(name,level){
  if(name===bed?.name)return;
  const now=ac.currentTime;
  if(bed){
   bed.gain.gain.setTargetAtTime(0,now,.065);
   bed.source?.stop(now+.42);
   bed=null
  }
  if(!name)return;
  const entry=bed={name,gain:ac.createGain()};
  const buffer=await load(name);
  if(entry!==bed||!buffer)return;
  const source=entry.source=ac.createBufferSource();
  source.buffer=buffer;source.loop=true;
  entry.gain.gain.value=0;
  entry.gain.gain.setTargetAtTime(level,ac.currentTime,.17);
  source.connect(entry.gain).connect(weather);source.start()
 }
 let track=null,wanted=false,loaded=false;
 // The voice on the tape is synthesized once. A separate noise stream keeps it
 // identical across recordings without consuming any of the hunt's randomness.
 function voice(name){
  const call=name==='callLu',cry=name==='cutCry',hz=24000,tau=2*Math.PI;
  const duration=call?1.43:cry ? .56 : 1.16;
  const buffer=ac.createBuffer(1,Math.round(hz*duration),hz),samples=buffer.getChannelData(0);
  let seed=7369,phase=0,peak=0;
  function formant(width){
   const r=Math.exp(-Math.PI*width/hz);
   let x1=0,x2=0,y1=0,y2=0;
   return (x,f)=>{
    const y=(1-r)*(x-x2)+2*r*Math.cos(tau*f/hz)*y1-r*r*y2;
    x2=x1;x1=x;y2=y1;y1=y;
    return y
   }
  }
  const low=formant(128),mid=formant(195),high=formant(380),air=formant(880);
  const ramp=x=>Math.min(1,Math.max(0,x));
  const n=call?Math.round(.61*hz):samples.length;
  for(let i=0;i<n;i++){
   const t=i/hz,left=(n-1-i)/hz;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;
   let y;
   if(call){
    // Brief voiced L, then the upper resonances drop as the lips round to U.
    const u=ramp((t-.087)/.104),vowel=u*u*(3-2*u);
    phase+=tau/hz*(242+45*Math.sin(6.6*t)+4*Math.sin(34*t)+noise*8);
    const throat=Math.sin(phase)+.47*Math.sin(2*phase)+.23*Math.sin(3*phase);
    const x=noise+.23*throat*ramp(left/.26);
    y=(low(x,421-69*vowel)+.67*mid(x,1520-629*vowel)
       +.29*high(x,3260-534*vowel)+.17*air(noise,4540))*
       ramp(t/.054)*(.48+.52*vowel)*ramp(left/.296)
   }else if(cry){
    // Pitch breaks at the top. Cut the tape mid-vowel with a short anti-click fade.
    phase+=tau/hz*(326+241*Math.sin(4.6*t)-88*ramp((t-.31)/.014)+13*Math.sin(56*t)+noise*16);
    const x=Math.sin(phase)+.51*Math.sin(2*phase)+.32*Math.sin(3*phase)+.69*noise;
    y=(low(x,790+172*Math.sin(6*t))+.96*mid(x,1550+248*Math.sin(9*t))
       +.52*high(x,3150))*ramp(t/.081)*ramp(left/.006)
   }else{
    // A close inhale spliced into a lower exhale with a missing strip of tape.
    const inhale=t<.48;
    const envelope=inhale?ramp(t/.32)*ramp((.48-t)/.018):ramp((t-.555)/.026)*ramp(left/.45);
    y=(low(noise,inhale?805:404)+.81*mid(noise,inhale?1690:1080)
       +.48*high(noise,2690)+.29*air(noise,4110))*envelope*(.9+.1*Math.sin(41*t))
   }
   samples[i]=y;peak=Math.max(peak,Math.abs(y))
  }
  for(let i=0;i<n;i++)samples[i]*=.8/peak;
  if(call)samples.copyWithin(Math.round(.82*hz),0,n);
  return buffer
 }
 // A spoon bouncing against a cup, a twin-gong ringer, and the mill siren.
 // Freeze the two cup impacts into one buffer. Its timing gives the copy away.
 function resonance(name){
  const hz=24000,ring=name==='payphone',cup=name==='cup';
  const buffer=ac.createBuffer(1,hz*(ring?1.25:cup?1:4),hz),samples=buffer.getChannelData(0);
  if(name==='millSiren'){
   let phase=0;
   for(let i=0;i<samples.length;i++){
    const t=i/hz;
    phase+=Math.PI*2/hz*(192+68*(1-Math.exp(-t*3))-19*Math.max(0,t-1.8)**2);
    samples[i]=(.49*Math.sin(phase)+.23*Math.sin(phase*2.012)+.09*Math.sin(phase*4.03))*Math.sin(Math.PI*t/4)**2
   }
  }else{
   const partials=ring?[[1,.28,.08],[1.47,.18,.054],[2.54,.14,.044]]:[[1,.49,.146],[1.64,.25,.091],[2.48,.12,.05],[3.17,.08,.03]];
   for(let n=0;n<(ring?12:2);n++){
    const at=ring?n*.07:n*.138,f=ring?(n%2?1231:998):1577,start=Math.round(hz*at);
    for(let i=start;i<samples.length;i++){
     const t=(i-start)/hz;
     for(const [ratio,gain,fall] of partials)samples[i]+=(cup&&n?.51:1)*gain*Math.sin(2*Math.PI*f*ratio*t)*Math.exp(-t/fall)
    }
   }
  }
  return buffer
 }
 function load(name){
  if(buffers.has(name))return buffers.get(name);
  if(name==='cup'||name==='payphone'||name==='millSiren'){
   buffers.set(name,Promise.resolve(resonance(name)));
  }else if(name==='callLu'||name==='cutCry'||name==='secondBreath'){
   buffers.set(name,Promise.resolve(voice(name)));
  }else{
   const url=window.embeddedAudio?.[name]||'assets/audio/'+name+'.mp3';
   buffers.set(name,fetch(url).then(r=>{
    if(!r.ok)throw Error(r.status);
    return r.arrayBuffer();
   }).then(bytes=>ac.decodeAudioData(bytes)).catch(error=>{
    console.warn('Audio unavailable',name,error.message);return null;
   }));
  }
  return buffers.get(name);
 }
 // pos ([x right, y up, z behind] from soundAt) places a sound with HRTF; behind it loses its top octave, through a wall more.
 const OPEN_HZ=20000,REAR_HZ=4000,MUFFLE_HZ=700;
 const cutoff=(pos,muffle)=>{const rear=Math.max(0,pos[2]/(Math.hypot(pos[0],pos[1],pos[2])||1));return Math.min(muffle?MUFFLE_HZ:OPEN_HZ,OPEN_HZ-(OPEN_HZ-REAR_HZ)*rear)};
 // The game keeps its own distance curves (rolloffFactor 0): the panner only places the sound.
 function panner(){const p=ac.createPanner();p.panningModel='HRTF';p.rolloffFactor=0;return p}
 // A skip can land between a cue being requested and its first decode.
 const playing=new Set();
 let generation=0;
 function clearEffects(){
  generation++;
  for(const source of playing)source.stop(ac.currentTime+.012);
  playing.clear()
 }
 async function play(name,level,{rate=1,delay=0,pan=0,pos,muffle=false,length,loop=false,target=master,detail=false}={}){
  if(level<.001)return;
  const when=ac.currentTime+delay,ticket=generation;
  const buffer=await load(name);
  if(!buffer||(!loop&&(ticket!==generation||ac.currentTime-when>.8)))return;
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
  gain.gain.value=level;source.connect(gain);
  let out=gain;
  if(pos){
   const lp=ac.createBiquadFilter();lp.frequency.value=cutoff(pos,muffle);out.connect(lp);out=lp;
   if(ac.createPanner){const p=panner();
    if(p.positionX){p.positionX.value=pos[0];p.positionY.value=pos[1];p.positionZ.value=pos[2]}else p.setPosition(pos[0],pos[1],pos[2]);
    out.connect(p);out=p}
   else pan=pos[0]/(Math.hypot(pos[0],pos[1],pos[2])||1);
  }
  if(pan&&ac.createStereoPanner){const stereo=ac.createStereoPanner();stereo.pan.value=Math.min(1,Math.max(-1,pan));out.connect(stereo);out=stereo}
  out.connect(detail?details:target);
  if(!loop&&target===master&&!['cup','payphone','heart','static','secondBreath','callLu','cutCry'].includes(name))out.connect(send);
  const start=Math.max(when,ac.currentTime);
  if(!loop){playing.add(source);source.onended=()=>playing.delete(source)}
  source.start(start);
  if(length){
   gain.gain.setValueAtTime(level,start+length*.76);
   gain.gain.linearRampToValueAtTime(0,start+length);
   source.stop(start+length);
  }
  return source;
 }
 function game(){
  if(loaded)return;
  loaded=true;
  play('rain',1,{target:filter,loop:true});
  for(const key of ['engine','flap','music/hunt','whistle','roar','bite2','bite3','bell','thunder','caw','swish','sole','cloth','downstroke','servo','cassette','slam'])load(key);
 }
 function fade(value,seconds){
  const g=bus.gain,t=ac.currentTime;
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
  else{const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t)}
  g.linearRampToValueAtTime(value,t+seconds);
 }
 async function music(on,level){
  wanted=on;
  if(!on){fade(0,1.25);return}
  if(!track){
   track=play('music/hunt',1,{target:bus,loop:true});
   if(!await track){track=null;return false}
   if(wanted)fade(level,6);
  }else fade(level,.65);
  return true;
 }
 function leave(){
  wanted=false;fade(0,1.4);
  track?.then(s=>s?.stop(ac.currentTime+1.5));
  game();
 }
 // The film mix keeps the original stereo image and shares the decoded song.
 // A skipped shot may end before decode finishes.
 const filmBus=ac.createGain();filmBus.gain.value=0;filmBus.connect(master);
 let film=null,filmId=0;
 async function tension(level){
  const id=++filmId;
  if(!level){
   filmBus.gain.setTargetAtTime(0,ac.currentTime,.28);
   if(film)film.stop(ac.currentTime+1.5);
   film=null;return
  }
  const buffer=await load('music/hunt');
  if(id!==filmId||!buffer)return;
  if(!film){
   film=ac.createBufferSource();film.buffer=buffer;
   film.connect(filmBus);film.start(0,3.75%buffer.duration)
  }
  filmBus.gain.setTargetAtTime(level,ac.currentTime,1.15)
 }
 // Separate buses let capture silence the chase without affecting the roar.
 function channel(name,loop,offset=0){
  const gain=ac.createGain(),lp=ac.createBiquadFilter(),pan=ac.createPanner?panner():ac.createStereoPanner();
  gain.gain.value=0;lp.frequency.value=OPEN_HZ;
  gain.connect(lp).connect(pan).connect(master);
  let source=null,revision=0;
  function stop(seconds){
   revision++;
   gain.gain.setTargetAtTime(0,ac.currentTime,seconds/5);
   if(source)source.stop(ac.currentTime+seconds);
   source=null;
  }
  async function start(){
   const id=++revision,buffer=await load(name);
   if(!buffer||id!==revision)return;
   source=ac.createBufferSource();
   source.buffer=buffer;source.loop=loop;
   source.connect(gain);source.start(0,offset);
  }
  return {start,stop,level(value,lag){gain.gain.setTargetAtTime(value,ac.currentTime,lag)},
   position(pos,muffled){const t=ac.currentTime;lp.frequency.setTargetAtTime(cutoff(pos,muffled),t,.045);
    if(pan.pan){pan.pan.setTargetAtTime(Math.min(1,Math.max(-1,pos[0]/(Math.hypot(pos[0],pos[1],pos[2])||1))),t,.045);return}
    if(pan.positionX){pan.positionX.setTargetAtTime(pos[0],t,.045);pan.positionY.setTargetAtTime(pos[1],t,.045);pan.positionZ.setTargetAtTime(pos[2],t,.045)}
    else pan.setPosition(pos[0],pos[1],pos[2])}};
 }
 const score=channel('music/hunt',true,3.75),call=channel('whistle',false);
 let pursuing=false,whistling=false;
 function hunt(on,abrupt=false){
  if(on===pursuing&&!abrupt)return;
  pursuing=on;
  if(on){score.start();score.level(.49,.38)}
  else score.stop(abrupt?.12:1.75);
 }
 function whistle(on,level=0,pos=[0,0,-1],muffled=false){
  if(on&&!whistling)call.start();
  if(!on&&whistling)call.stop(.09);
  whistling=on;
  if(on){call.level(level,.045);call.position(pos,muffled)}
 }
 return {play,clearEffects,space,background,game,music,leave,tension,filter,rain,hunt,whistle,duck};
}

// Sample a short window of the actual take, independent of master volume.
function jawOpening(buffer,t){
 const samples=buffer.getChannelData(0),rate=buffer.sampleRate;
 const first=Math.max(0,Math.floor((t-.025)*rate)),last=Math.min(samples.length,Math.floor((t+.06)*rate));
 if(last<=first)return 0;
 let energy=0;
 for(let i=first;i<last;i++)energy+=samples[i]*samples[i];
 return THREE.MathUtils.smoothstep(Math.sqrt(energy/(last-first)),.009,.155)
}
// The opening lines and offline build carry base64. Fetch other takes as needed.
function createDialogue(ac,master,bank,duck=()=>{}){
 let revision=0,active=null;
 const clips=new Map();
 async function download(url){
  for(let attempt=0;attempt<2;attempt++){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
   try{
    const response=await fetch(url,{signal:controller.signal});
    if(response.ok)return await response.arrayBuffer();
    if(response.status===404)break
   }catch{}finally{clearTimeout(timer)}
  }
  return null
 }
 function load(url){
  if(clips.has(url))return clips.get(url);
  const request=download(url).then(bytes=>{
   if(!bytes&&clips.get(url)===request)clips.delete(url);
   return bytes
  });
  // Keep the current line and a short lookahead, even after a long session.
  if(clips.size>=6)clips.delete(clips.keys().next().value);
  clips.set(url,request);
  return request
 }
 function prefetch(lines,locale){
  for(const line of lines){
   const url=bank[line]?.[locale]?.[0];
   if(url?.startsWith('assets/voices/'))load(url)
  }
 }
 function stop(){
  revision++;
  if(!active)return;
  active.gain.gain.setTargetAtTime(0,ac.currentTime,.009);
  active.source.stop(ac.currentTime+.05);
  active=null;duck(false)
 }
 function play(line,locale){
  stop();
  const clip=bank[line]?.[locale];
  if(!clip)return 0;
  const [data,duration]=clip,ticket=revision,at=ac.currentTime;
  function decode(bytes){
   if(ticket!==revision||!bytes)return;
   ac.decodeAudioData(bytes).then(buffer=>{
    if(ticket!==revision||ac.currentTime-at>=duration)return;
    const source=ac.createBufferSource(),gain=ac.createGain();
    source.buffer=buffer;source.connect(gain);gain.connect(master);
    source.onended=()=>{if(ticket===revision){active=null;duck(false)}};
    source.start();active={source,gain,start:ac.currentTime};duck(true)
   }).catch(()=>{}); // Captions still work without audio.
  }
  // decodeAudioData detaches its input. Keep the cached bytes for replays.
  if(data.startsWith('assets/voices/'))load(data).then(bytes=>decode(bytes?.slice(0)));
  else decode(Uint8Array.from(atob(data),ch=>ch.charCodeAt(0)).buffer);
  return duration
 }
 return {play,stop,prefetch,jaw:()=>active?jawOpening(active.source.buffer,ac.currentTime-active.start):0}
}
