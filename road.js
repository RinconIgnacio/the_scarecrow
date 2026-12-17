(async()=>{
 const $=id=>document.getElementById(id),T=THREE;
 const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
 let en=false,status='loading',view=0,raf,last=0,look={yaw:0,pitch:0},pose,land;
 const sim=Route.create(),keys=new Set(),pointers=new Map();
 const t=(es,eng)=>en?eng:es;
 $('steady').checked=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const input={throttle:0,brake:0,steer:0,assist:true};
 function labels(){
  document.documentElement.lang=en?'en':'es';$('lang').textContent=en?'ES':'EN';
  $('chapter').textContent=status==='miss'?t('Pasaste la estación','Missed the stop'):status==='end'?t('Ruta 9 · Fin de la prueba','Route 9 · End of preview'):t('Ruta 9','Route 9');
  $('play').textContent=({loading:t('Cargando…','Loading…'),ready:t('Conducir','Drive'),pause:t('Seguir','Resume'),miss:t('Reintentar','Retry'),end:t('Volver a conducir','Drive again'),error:t('Reintentar','Retry')})[status];
  $('instructions').textContent=status==='error'?t('No se pudo cargar la carretera.','The road could not load.'):
   status==='miss'?t('Frena antes, junto a la caseta de la derecha.','Brake earlier, beside the shed on the right.'):
   status==='end'?t('Llegaste a la estación de bombeo. Aquí termina el tramo de prueba.','You reached the pumping station. The test drive ends here.'):
   mobile?t('Usa las flechas y los pedales. Arrastra para mirar.','Use the arrows and pedals. Drag to look around.'):
   t('W / S  Acelerar y frenar   ·   A / D  Girar   ·   Arrastra para mirar   ·   C  Cámara   ·   H  Ocultar HUD   ·   Esc  Pausa','W / S  Gas and brake   ·   A / D  Steer   ·   Drag to look   ·   C  View   ·   H  Hide HUD   ·   Esc  Pause');
  $('options').textContent=t('Ajustes','Settings');$('reduce').textContent=t('Reducir movimiento','Reduce motion');
  $('assistance').textContent=t('Asistencia de dirección','Steering assist');
  $('sensitivity').textContent=t('Sensibilidad','Look sensitivity');$('volume').textContent=t('Volumen','Volume');
  $('restart').textContent=t('Reiniciar','Restart');$('restart').hidden=status!=='pause';$('brake').textContent=t('Freno','Brake');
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
   ac=new (window.AudioContext||window.webkitAudioContext)();
   noise=ac.createBufferSource();filter=ac.createBiquadFilter();gain=ac.createGain();
   const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),a=buf.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
   noise.buffer=buf;noise.loop=true;noise.connect(filter).connect(gain).connect(ac.destination);gain.gain.value=0;noise.start()
  }
  ac.resume();idle.volume=0;idle.play().catch(()=>{})
 }
 function sound(p){
  const kind=Route.surface(p.x-Route.x(p.s)),rough=kind==='asphalt'?.52:kind==='grass'?1.5:2;
  const vol=$('level').value/100;
  idle.volume=vol*(.47+.23*input.throttle);idle.playbackRate=.62+p.rpm/3200;
  filter.frequency.setTargetAtTime(320+rough*p.speed*21,ac.currentTime,.06);
  gain.gain.setTargetAtTime(vol*Math.min(.62,rough*p.speed*.008+p.slip*.025),ac.currentTime,.05)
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
  if(reset||status!=='pause'){sim.reset();view=0;idle.currentTime=0;look={yaw:0,pitch:0}}
  status='drive';$('drive').classList.remove('clean');$('cover').hidden=true;$('drive').hidden=false;document.querySelector('details').open=false;
  try{engine()}catch(e){ac=null}last=performance.now();raf=requestAnimationFrame(frame)
 }
 $('play').onclick=()=>play(false);$('restart').onclick=()=>play(true);
 $('pause').onclick=()=>pause();$('view').onclick=()=>{view=(view+1)%4};
 window.addEventListener('blur',()=>pause());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='Escape'){if(status==='pause')play(false);else pause();return}
  if(status!=='drive')return;
  if(e.code==='KeyC')$('view').click();
  if(e.code==='KeyH')$('drive').classList.toggle('clean');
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
  look.yaw=Route.clamp(look.yaw+(e.clientX-v.x)*f,-1.23,1.23);
  look.pitch=Route.clamp(look.pitch+(e.clientY-v.y)*f,-.46,.36);v.x=e.clientX;v.y=e.clientY
 };
 const pressed=(k,a)=>+(keys.has(k)||keys.has(a)||[...pointers.values()].some(v=>v.key===k));
 function frame(now){
  if(status!=='drive')return;
  const dt=Route.clamp((now-last)/1000,0,.2);last=now;
  input.throttle=pressed('KeyW','ArrowUp');input.brake=pressed('KeyS','ArrowDown');
  input.steer=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft');input.assist=$('help').checked;
  const p=sim.advance(dt,input);
  if(![...pointers.values()].some(v=>!v.key)){look.yaw*=Math.exp(-dt*5);look.pitch*=Math.exp(-dt*5)}
  land.update(p);pose(p,look,$('steady').checked,view);renderer.render(scene,camera);if(ac)sound(p);
  const left=Route.distance(Route.end)-Route.distance(p.s);
  $('speed').textContent=Math.round(p.speed*3.6)+' km/h';
  $('caption').textContent=left<195?t('Detente junto a la caseta','Stop by the pump house')+(left>32?' · '+Math.ceil(left/5)*5+' m':t(' · Frena',' · Brake')):
   p.time<7?t('Sigue la Ruta 9 hasta la estación de bombeo.','Follow Route 9 to the pumping station.'):'';
  if(left< -37){pause('miss');return}
  if(left<32&&p.speed<.1){pause('end');return}
  raf=requestAnimationFrame(frame)
 }
 try{
  renderer=new T.WebGLRenderer({canvas:$('world'),antialias:!mobile,powerPreference:'high-performance'});
  renderer.outputEncoding=T.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  resize();window.addEventListener('resize',resize);
  const loader=new T.GLTFLoader(),textures=new T.TextureLoader(),assets={};
  await Promise.all(['soil','crown','maize','meadow','pickup','farm_pickup_cab','hands','pumphouse','harrow','blacktruck'].map(async(name,i)=>{
   const url='assets/'+name+(i<4?'.webp':'.glb');
   assets[name]=i<4?await textures.loadAsync(url):(await loader.loadAsync(url)).scene
  }));
  land=countryside(scene,assets,mobile);pose=roadCab(scene,camera,renderer,assets,land,mobile);
  land.update(sim.state);pose(sim.state,look,true,0);renderer.render(scene,camera);status='ready'
 }catch(e){console.error(e);status='error'}
 labels();$('play').disabled=false;
})();
