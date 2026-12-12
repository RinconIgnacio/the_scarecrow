// One context for the title and gameplay. The offline build supplies data URIs.
function createSoundscape(ac,master){
 const buffers=new Map();
 const bus=ac.createGain(),rain=ac.createGain(),filter=ac.createBiquadFilter();
 bus.gain.value=0;bus.connect(master);
 rain.gain.value=0;filter.connect(rain).connect(master);
 let track=null,wanted=false,loaded=false;
 function load(name){
  if(!buffers.has(name)){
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
 async function play(name,level,{rate=1,delay=0,pan=0,length,loop=false,target=master}={}){
  if(level<.001)return;
  const when=ac.currentTime+delay;
  const buffer=await load(name);
  if(!buffer||(!loop&&ac.currentTime-when>.8))return;
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=buffer;source.loop=loop;source.playbackRate.value=rate;
  gain.gain.value=level;source.connect(gain);
  if(pan&&ac.createStereoPanner){
   const stereo=ac.createStereoPanner();stereo.pan.value=Math.min(1,Math.max(-1,pan));
   gain.connect(stereo).connect(target);
  }else gain.connect(target);
  const start=Math.max(when,ac.currentTime);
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
  for(const key of ['engine','flap','music/hunt','whistle','roar','bite2','bite3','bell','thunder','caw','swish'])load(key);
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
 // Separate buses let capture silence the chase without affecting the roar.
 function channel(name,loop,offset=0){
  const gain=ac.createGain(),pan=ac.createStereoPanner();
  gain.gain.value=0;
  gain.connect(pan).connect(master);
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
   position(value){pan.pan.setTargetAtTime(value,ac.currentTime,.045)}};
 }
 const score=channel('music/hunt',true,3.75),call=channel('whistle',false);
 let pursuing=false,whistling=false;
 function hunt(on,abrupt=false){
  if(on===pursuing&&!abrupt)return;
  pursuing=on;
  if(on){score.start();score.level(.49,.38)}
  else score.stop(abrupt?.12:1.75);
 }
 function whistle(on,level=0,pan=0){
  if(on&&!whistling)call.start();
  if(!on&&whistling)call.stop(.09);
  whistling=on;
  if(on){call.level(level,.045);call.position(pan)}
 }
 return {play,game,music,leave,filter,rain,hunt,whistle};
}
