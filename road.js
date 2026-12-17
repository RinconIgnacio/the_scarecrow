(async()=>{
 const $=id=>document.getElementById(id),T=THREE;
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
 let en=false,status='loading',view=0,raf,last=0,look={yaw:0,pitch:0},pose,land;
 let threat,mix,hitCount=0,checkpoint=0,line='',lineUntil=0;
 const cues=new Set();
 const chase=Pursuit.create(Route),sim=Route.create(chase),keys=new Set(),pointers=new Map();
 const t=(es,eng)=>en?eng:es;
 $('steady').checked=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const input={throttle:0,brake:0,steer:0,assist:true};
 const saveKey='the-scarecrow.route9.intake.v1';
 let set,phase='intro',elapsed=0,walk,recorded=false,scare=0;
 const caption=$('caption'),action=$('action');
 function saved(){
  try{
   const entry=JSON.parse(localStorage.getItem(saveKey));
   if(Number.isFinite(entry?.s)&&Math.abs(Route.end-entry.s)<=38&&Number.isFinite(entry.lane)&&Math.abs(entry.lane-17.45)<3.1)return entry
  }catch{}
 }
 function stage(name){
  $('gas').textContent=name==='foot'?'↑':'GAS';$('brake').textContent=name==='foot'?'↓':t('Freno','Brake');
  phase=name;elapsed=0;release();$('drive').dataset.phase=name;
  action.hidden=true;caption.textContent='';$('titleCard').hidden=true;
  line='';lineUntil=0;cues.clear();look.yaw=look.pitch=0;
  set.yard.visible=name!=='road';
  set.worker.root.visible=set.beast.visible=false;
  pose.car.visible=pose.contact.visible=name!=='intro';
  set.door.rotation.y=name==='intro'?0:1.57;
  $('drive').classList.remove('clean');
  threat.rival.visible=threat.shadow.visible=false;
  if(name!=='road'){idle.pause();if(gain){gain.gain.cancelScheduledValues(ac.currentTime);gain.gain.value=0}}
  else idle.play().catch(()=>{})
 }
 function startDrive(){
  mix?.reset();stage('road');
  set.wind.value=18;set.light.intensity=1.4;
 }
 function beforeRoad(dt){
  elapsed+=dt;
  const at=(s,fn)=>{if(elapsed>=s&&elapsed-dt<s)fn()};
  at(.52,()=>{mix?.play('wind',.72,0,1,16);mix?.play('generator',.44,-.3,1,16)});
  at(4,()=>mix?.play('pipe',.43,.4));
  at(9,()=>say('state',elapsed));
  at(14,()=>mix?.play('static',.34,.3,1,2.6));
  at(24,()=>mix?.play('pipe',.42,-.5,.67));
  at(30,()=>mix?.play('grass1',.9,.7,.79));
  at(37,()=>mix?.play('wings',.73,.6));
  at(39.8,()=>mix?.play('door',.8));
  at(45.5,()=>mix?.play('rattle',.54,-.4,.66));
  at(51,()=>mix?.play('static',.36,.26,1,7));
  at(53,()=>mix?.play('pipe',.82,.32));
  at(53.48,()=>mix?.play('pipe',.82,.32));
  at(55,()=>mix?.play('pipe',.96,.32));
  at(57.5,()=>mix?.play('music/hunt',.28,0,1,4.5));
  const yard=set.yard.position;
  land.update({x:yard.x,y:yard.y,s:-yard.z,time:Math.min(17,elapsed)});
  set.intro(elapsed,$('steady').checked);
  caption.textContent=line&&elapsed<lineUntil?roadLines[line][+en]:'';
  $('titleCard').hidden=elapsed<57.5;
  if(elapsed>=62){startDrive();return}
  renderer.render(scene,camera)
 }
 function park(resuming=false){
  const p=sim.state;
  p.speed=p.side=p.spin=0;stage('park');mix?.reset();
  land.update(p);pose(p,look,true,0);
  $('speed').textContent='0 km/h';
  action.textContent=t('Salir','Get out')+(mobile?'':'  [E]');action.hidden=false;
  caption.textContent=t('La radio sigue encendida.','The radio is still on.');
  if(!resuming)try{localStorage.setItem(saveKey,JSON.stringify({s:p.s,lane:p.x-Route.x(p.s)}))}catch{}
  renderer.render(scene,camera)
 }
 function exitTruck(){
  stage('foot');const p=sim.state;
  pose(p,look,true,1);
  walk={x:p.x+2.14,s:p.s,yaw:0,tilt:-.08,step:0};
  const point=set.local(2.35,1.09,3.84);
  walk.yaw=Math.atan2(point.x-walk.x,-point.z-walk.s);
  mix?.play('door',.76);mix?.play('wind',.58,0,1,0,true);mix?.play('static',.2,.42,1,0,true);
  recorded=false;scare=0;say('stay',0)
 }
 function interact(){
  if(status!=='drive'||action.hidden)return;
  if(phase==='park')exitTruck();
  else if(phase==='foot'){
   if(recorded){
    const entry=saved();
    if(entry)try{localStorage.setItem(saveKey,JSON.stringify({...entry,tape:true}))}catch{}
    pause('end');return
   }
   recorded=true;scare=elapsed;mix?.play('cassette',.93);say('tape',elapsed);
   action.hidden=true
  }
 }
 action.onclick=interact;
 function onFoot(dt){
  elapsed+=dt;
  const p=sim.state,w=walk,step=input.throttle-input.brake,old=w.step;
  w.yaw+=input.steer*dt*1.86;
  const nx=w.x+dt*step*2.8*Math.sin(w.yaw),ns=w.s+dt*step*2.8*Math.cos(w.yaw);
  const pos=set.yard.worldToLocal(new T.Vector3(nx,0,-ns));
  const dx=nx-p.x,ds=ns-p.s;
  const blocked=Math.abs(dx*Math.cos(p.yaw)-ds*Math.sin(p.yaw))<1.46&&Math.abs(ds*Math.cos(p.yaw)+dx*Math.sin(p.yaw))<2.99;
  if(!blocked&&Math.abs(pos.x)<61&&pos.z>3.12&&pos.z<25&&nx-Route.x(ns)>7&&!(Math.abs(pos.x-2.5)<1.08&&pos.z<4.45)){
   w.x=nx;w.s=ns;w.step+=Math.abs(step)*dt*2.73
  }
  if(Math.floor(w.step)!==Math.floor(old))mix?.play('grass'+(Math.floor(w.step)%2),.57);
  const target=set.local(2.35,1.09,3.84),distance=Math.hypot(w.x-target.x,w.s+target.z);
  const angle=Math.atan2(target.x-w.x,-target.z-w.s)-w.yaw;
  const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
  const can=distance<2.45&&Math.abs(bearing)<1.08;
  if(distance<6&&!recorded&&!cues.has('signal')&&elapsed>lineUntil)say('signal',elapsed);
  const since=elapsed-scare;
  if(recorded){
   for(const [i,when] of [4.9,5.38,6.9].entries())if(since>=when&&since-dt<when)mix?.play('pipe',.81,i===2?-.67:.2,.88);
   if(since>=7.65&&!cues.has('answer'))say('answer',elapsed)
  }
  set.beast.visible=distance<10&&distance>4.6&&!recorded;
  set.hunter(-.48,2.18,elapsed,.16);
  set.wind.value=elapsed;set.light.intensity=1.8+Math.sin(elapsed*9)*.59;
  camera.position.set(w.x,Route.ground(w.s,w.x-Route.x(w.s))+1.62+($('steady').checked?0:.019*Math.sin(w.step*Math.PI)),-w.s);
  camera.rotation.set(w.tilt,-w.yaw,0,'YXZ');
  action.hidden=recorded?since<10:!can;
  action.textContent=(recorded?t('Guardar la cinta','Keep the tape'):t('Grabar la radio','Record radio'))+(mobile?'':'  [E]');
  $('speed').textContent=recorded?'● REC':(Math.abs(bearing)<.24?'↑':bearing>0?'→':'←')+' '+Math.ceil(distance)+' m';
  caption.textContent=line&&elapsed<lineUntil?roadLines[line][+en]:
   recorded?t('Dos golpes. Luego uno. La señal de Tomás viene de debajo del suelo.','Two knocks. Then one. Tomás’s signal is coming from below.'):
   t('Busca la luz de la radio','Find the radio light')+(mobile?'':'  ·  W/S  ·  A/D');
  renderer.render(scene,camera)
 }

 function labels(){
  $('fresh').hidden=status!=='ready'||!saved();
  $('fresh').textContent=t('Nueva partida','New game');
  document.documentElement.lang=en?'en':'es';$('lang').textContent=en?'ES':'EN';
  $('chapter').textContent=status==='wreck'?t('Motor averiado','Engine failure'):status==='miss'?t('Pasaste la salida','Missed the turn'):status==='end'?t('Ruta 9 · Fin de la prueba','Route 9 · End of preview'):t('Ruta 9','Route 9');
  $('play').textContent=({loading:t('Cargando…','Loading…'),ready:saved()?t('Continuar · 9B','Continue · 9B'):t('Jugar','Play'),pause:t('Seguir','Resume'),wreck:t('Reintentar','Retry'),miss:t('Reintentar','Retry'),end:t('Volver a conducir','Drive again'),error:t('Reintentar','Retry')})[status];
  $('instructions').textContent=status==='error'?t('No se pudo cargar la carretera.','The road could not load.'):
   status==='wreck'?t('Frena cuando se ponga a tu lado.','Brake when it pulls alongside.'):
   status==='miss'?t('Gira a la derecha después del letrero 9B. Sigue el camino de tierra.','Turn right after the 9B sign. Stay on the dirt track.'):

   status==='end'?(saved()?.tape?t('Cinta guardada · ','Tape saved · '):'')+t('La señal de Tomás viene de debajo de la caseta.','The signal from Tomás came from under the pump house.'):
   mobile?t('Usa las flechas y los pedales. Arrastra para mirar.','Use the arrows and pedals. Drag to look around.'):
   t('W / S  Acelerar y frenar   ·   A / D  Girar   ·   Arrastra para mirar   ·   C  Cámara   ·   H  Ocultar HUD   ·   Esc  Pausa','W / S  Gas and brake   ·   A / D  Steer   ·   Drag to look   ·   C  View   ·   H  Hide HUD   ·   Esc  Pause');
  $('options').textContent=t('Ajustes','Settings');$('reduce').textContent=t('Reducir movimiento','Reduce motion');
  $('assistance').textContent=t('Asistencia de dirección','Steering assist');
  $('sensitivity').textContent=t('Sensibilidad','Look sensitivity');$('volume').textContent=t('Volumen','Volume');
  $('restart').textContent=t('Reiniciar','Restart');$('restart').hidden=status!=='pause';if(phase!=='foot')$('brake').textContent=t('Freno','Brake');
 }
 labels();$('lang').onclick=()=>{en=!en;labels()};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.032,1200);
 let renderer;
 function resize(){
  const w=innerWidth,h=innerHeight;camera.aspect=w/h;camera.fov=Math.min(88,Math.max(57,80/camera.aspect));
  camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((mobile?920000:1800000)/(w*h))));
  renderer.setSize(w,h,false)
 }
 const idle=new Audio(window.roadIdle||'assets/audio/idle.mp3');idle.loop=true;idle.preservesPitch=false;
 let ac,noise,filter,gain;
 function engine(){
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)();mix=roadMix(ac);
   noise=ac.createBufferSource();filter=ac.createBiquadFilter();gain=ac.createGain();
   const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),a=buf.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   noise.buffer=buf;noise.loop=true;noise.connect(filter).connect(gain).connect(ac.destination);gain.gain.value=0;noise.start()
  }
  ac.resume();idle.volume=0;idle.play().catch(()=>{})
 }
 function sound(p){
  const kind=p.escaped?'gravel':Route.surface(p.x-Route.x(p.s)),rough=kind==='asphalt'?.52:kind==='grass'?1.5:2;
  mix?.update(p,sim.enemy,$('level').value/100,!view);
  const vol=$('level').value/100;
  idle.volume=vol*(.47+.23*input.throttle);idle.playbackRate=.62+p.rpm/3200;
  const skid=Math.min(1,p.slip*.14);
  filter.type='bandpass';
  filter.frequency.setTargetAtTime(320+rough*p.speed*21+skid*1300,ac.currentTime,.06);
  gain.gain.setTargetAtTime(vol*Math.min(.62,rough*p.speed*.008+skid*.28),ac.currentTime,.05)
 }
 function release(){
  keys.clear();pointers.clear();for(const b of document.querySelectorAll('.down'))b.classList.remove('down')
 }
 function pause(next='pause'){
  if(status!=='drive')return;
  status=next;cancelAnimationFrame(raf);release();idle.pause();ac?.suspend();
  $('drive').hidden=true;$('cover').hidden=false;$('cover').classList.add('paused');labels();$('play').focus()
 }
 function play(reset){
  if(status==='error'){location.reload();return}
  if(status==='loading'||status==='drive')return;
  if(reset||status!=='pause'){
   if(reset||status==='end')checkpoint=0;
   sim.reset(checkpoint);threat.reset();mix?.reset();hitCount=0;line='';lineUntil=0;cues.clear();
   view=0;idle.currentTime=0;look={yaw:0,pitch:0}}
  const from=status;status='drive';$('drive').classList.remove('clean');$('cover').hidden=true;$('drive').hidden=false;document.querySelector('details').open=false;
  try{engine()}catch(e){ac=null}
  if(!reset&&from==='pause'){
   if(phase!=='road')idle.pause()
  }else if(!reset&&from==='ready'&&saved()){
   const entry=saved();sim.reset(entry.s);const p=sim.state;
   p.x=Route.x(p.s)+entry.lane;p.y=Route.ground(p.s,entry.lane);p.escaped=1;park(true);exitTruck()
  }else if(from==='ready'||from==='end'||reset&&phase==='intro'){
   stage('intro')
  }else startDrive();
  last=performance.now();raf=requestAnimationFrame(frame)
 }
 $('fresh').onclick=()=>play(true);$('play').onclick=()=>play(false);$('restart').onclick=()=>play(true);
 $('pause').onclick=()=>pause();$('view').onclick=()=>{view=(view+1)%4};
 window.addEventListener('blur',()=>pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='Escape'){if(status==='pause')play(false);else pause();return}
  if(status!=='drive')return;
  if(e.code==='KeyE')interact();
  if(e.code==='KeyC'&&phase==='road')$('view').click();
  if(e.code==='KeyH'&&phase==='road')$('drive').classList.toggle('clean');
  keys.add(e.code)
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 for(const el of [...document.querySelectorAll('[data-key]'),$('world')]){
  el.onpointerdown=e=>{
   if(status!=='drive')return;
   el.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{el,key:el.dataset.key,x:e.clientX,y:e.clientY});
   el.classList.add('down')
  };
  el.onlostpointercapture=e=>{
   pointers.delete(e.pointerId);if(![...pointers.values()].some(v=>v.el===el))el.classList.remove('down')
  }
 }
 $('world').onpointermove=e=>{
  const v=pointers.get(e.pointerId);if(!v)return;
  const f=$('sense').value*.00004;
  if(phase==='foot'){walk.yaw-=(e.clientX-v.x)*f;walk.tilt=Route.clamp(walk.tilt+(e.clientY-v.y)*f,-1.22,.83);v.x=e.clientX;v.y=e.clientY;return}
  look.yaw=Route.clamp(look.yaw+(e.clientX-v.x)*f,-1.23,1.23);
  look.pitch=Route.clamp(look.pitch+(e.clientY-v.y)*f,-.46,.36);v.x=e.clientX;v.y=e.clientY
 };
 const pressed=(k,a)=>+(keys.has(k)||keys.has(a)||[...pointers.values()].some(v=>v.key===k));
 function say(id,time){
  cues.add(id);line=id;lineUntil=time+(mix?.say(id,en)||3.1)
 }
 function frame(now){
  if(status!=='drive')return;
  const dt=Route.clamp((now-last)/1000,0,.2);last=now;
  input.throttle=pressed('KeyW','ArrowUp');input.brake=pressed('KeyS','ArrowDown');
  input.steer=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');input.assist=$('help').checked;
  if(phase!=='road'){
   if(mix)mix.master.gain.value=$('level').value/100;
   if(phase==='intro')beforeRoad(dt);
   if(phase==='foot')onFoot(dt);
   raf=requestAnimationFrame(frame);return
  }
  const p=sim.advance(dt,input);
  if(![...pointers.values()].some(v=>!v.key)){look.yaw*=Math.exp(-dt*5);look.pitch*=Math.exp(-dt*5)}
  set.yard.visible=p.s>Route.end-270;
  threat.update(p,sim.enemy,$('steady').checked);
  while(hitCount<chase.events.length){
   const h=chase.events[hitCount++];threat.impact(h,p);mix?.impact(h);
   if(!cues.has('drive'))say('drive',p.time)
  }
  land.update(p);pose(p,look,$('steady').checked,view);renderer.render(scene,camera);if(ac)sound(p);
  const left=Route.distance(Route.end)-Route.distance(p.s);
  if(p.s>320&&checkpoint===0)checkpoint=320;
  if(p.s>Route.end-400)checkpoint=Route.end-400;
  const gap=p.s-sim.enemy.s;
  if(!checkpoint&&p.time>1&&!cues.has('trip'))say('trip',p.time);
  else if(!checkpoint&&p.time>6&&!cues.has('belt'))say('belt',p.time);
  else if(gap<123&&!cues.has('radio'))say('radio',p.time);
  else if(gap<43&&!cues.has('plate')){say('plate',p.time);mix?.play('horn',.64)}
  $('speed').textContent=Math.round(p.speed*3.6)+' km/h'+(p.damage>.45?'  ⚠':'');
  const turn=Route.end-150-p.s;
  $('caption').textContent=p.escaped?t('Frena junto a la caseta','Brake by the pump house')+(left>31?' · '+Math.ceil(left/5)*5+' m':''):
   turn<0?t('¡Gira a la derecha!  →','Turn right now!  →'):
   turn<275?t('Salida 9B a la derecha','Exit 9B on the right')+' · '+Math.ceil(turn/5)*5+' m':
   line&&p.time<lineUntil?roadLines[line][+en]:
   p.s<75?t('Sigue la Ruta 9 hasta la salida 9B.','Follow Route 9 to exit 9B.'):
   gap<6&&Math.abs(gap)<18&&!cues.has('drive')?t('Frena para que te adelante.','Brake to let him pass.'):'';
  if(p.damage>=1){pause('wreck');return}
  if(left< -37||(!p.escaped&&turn< -66)){pause('miss');return}
  if(p.escaped&&left<32&&p.speed<.1)park();
  raf=requestAnimationFrame(frame)
 }
 try{
  renderer=new T.WebGLRenderer({canvas:$('world'),antialias:!mobile,powerPreference:'high-performance'});
  renderer.outputEncoding=T.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  resize();window.addEventListener('resize',resize);
  const loader=new T.GLTFLoader(),textures=new T.TextureLoader(),assets={};
  const maps=['soil','crown','maize','meadow','boards','road/asphalt','road/tree-oak-m','road/tree-ash-m'];
  const models=['pickup','farm_pickup_cab','hands','pumphouse','harrow','blacktruck','double-face','crate','creeper-mobile'];
  await Promise.all([
   ...maps.map(async name=>{assets[name]=await textures.loadAsync('assets/'+name+'.webp')}),
   ...models.map(async name=>{assets[name==='creeper-mobile'?'hunter':name]=(await loader.loadAsync('assets/'+name+'.glb')).scene})
  ]);
  land=countryside(scene,assets,mobile);pose=roadCab(scene,camera,renderer,assets,land,mobile);
  threat=roadThreat(scene,assets,pose,land,mobile);threat.update(sim.state,sim.enemy,true);
  set=intake(scene,camera,land,assets);set.yard.visible=false;
  land.update(sim.state);pose(sim.state,look,true,0);renderer.render(scene,camera);status='ready'
 }catch(e){console.error(e);status='error'}
 labels();$('play').disabled=false;
})();
