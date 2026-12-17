// Existing bilingual takes. The captions remain available with sound disabled.
const roadLines={
 trip:['NICO: Un año esta noche. ¿Crees que sigue por aquí?','NICO: A year tonight. Think it’s still around?'],
 belt:['LUCÍA: Guarda eso, Nico. Y ponte el cinturón.','LUCÍA: Put that away, Nico. And buckle up.'],
 radio:['NICO: Lu. Apaga la radio.','NICO: Lu. Turn off the radio.'],
 plate:['Sin placa. Las ventanas pintadas de negro.','No plates. The windows painted black.'],
 drive:['NICO: Arranca, Lu. ¡Arranca!','NICO: Drive, Lu. Drive!'],
 door:['NICO: ¡La puerta!','NICO: The door!'],
 stay:['NICO: Yo me quedo aquí. Si veo algo, grito.','NICO: I’ll stay here. If I see anything, I’ll yell.'],
 signal:['La señal venía del suelo de la caseta.','The signal was coming from under the shed floor.'],
 tape:['TOMÁS (cinta): Dos golpes. Luego uno. Hasta dormido lo reconozco.','TOMÁS (tape): Two knocks. Then one. I know it in my sleep.'],
 answer:['NICO: No contestes.','NICO: Don’t answer.'],
 state:['ESTATAL (radio): El río se llevó el puente. Llegamos al amanecer.','STATE POLICE (radio): The river took the bridge. We’ll be there at dawn.']
};
function roadMix(ac){
 const master=ac.createGain(),clips={},live=new Set();master.connect(ac.destination);
 const dialogue=createDialogue(ac,master,window.tapeVoices);
 for(const id of ['rev','horn','rattle','slam','glass','pant','clatter','generator','wind','static','camera','pipe','cassette','door','grass0','grass1','wings','music/hunt']){
  const url='assets/audio/'+id+'.mp3';
  fetch(window.roadFiles?.[url]||url).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>clips[id]=b).catch(()=>{})
 }
 function play(id,level=1,pan=0,rate=1,duration=0,loop=false){
  if(!clips[id])return;
  const source=ac.createBufferSource(),gain=ac.createGain(),stereo=ac.createStereoPanner();
  source.buffer=clips[id];source.loop=loop;source.playbackRate.value=rate;
  source.connect(stereo).connect(gain).connect(master);
  gain.gain.value=level;stereo.pan.value=pan;source.start();
  if(duration)source.stop(ac.currentTime+duration);
  live.add(source);source.onended=()=>live.delete(source);
  return {source,gain:gain.gain,pan:stereo.pan}
 }
 let motor,duck=0;
 function update(p,q,volume,inside){
  master.gain.setTargetAtTime(volume,ac.currentTime,.03);
  const dx=q.x-p.x,ds=q.s-p.s,near=1/(1+Math.hypot(dx,ds)/21);
  if(!motor)motor=play('rev',0,0,1,0,true);
  if(!motor)return;
  motor.gain.setTargetAtTime(ac.currentTime<duck?0:near*(inside?.95:1.28),ac.currentTime,.07);
  motor.pan.setTargetAtTime(Route.clamp((dx-ds*Route.slope(p.s))/6,-.91,.91),ac.currentTime,.06);
  motor.source.playbackRate.setTargetAtTime(.65+.017*q.speed,ac.currentTime,.15)
 }
 function impact(h){
  const strength=Math.min(1,h.dv/4),pan=h.side*.88;
  play('slam',strength,pan,.86+.28*strength);play('rattle',.56*strength,pan);
  play('clatter',strength*.52,pan,1,.42+strength*.4);
  if(h.dv>3.5)play('glass',.6,pan);
  if(h.dv>2){duck=ac.currentTime+.62;play('pant',.51)}
 }
 function reset(){master.gain.cancelScheduledValues(ac.currentTime);dialogue.stop();for(const s of live)s.stop();live.clear();motor=null;duck=0}
 return {play,update,impact,reset,master,say:(id,en)=>dialogue.play(roadLines[id][0],en?'en':'es')}
}
