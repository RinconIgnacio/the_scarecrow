// Milestone A harness for the road opening: renderer, world, Lucía's pickup, input,
// audio and the fixed-step loop. Debug overlay only with H. Exposes window.ROAD for tests.
(function(){
'use strict';
const qs=new URLSearchParams(location.search);
const TOUCH=matchMedia('(pointer:coarse)').matches||qs.has('touch');
const MOBILE=TOUCH||qs.has('mobile');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||qs.has('reduced');
const renderer=new THREE.WebGLRenderer({antialias:!MOBILE,powerPreference:'high-performance',preserveDrawingBuffer:qs.has('capture')});
renderer.setPixelRatio(Math.min(devicePixelRatio,MOBILE?1.5:2));
renderer.setSize(innerWidth,innerHeight);
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.physicallyCorrectLights=true;
document.body.prepend(renderer.domElement);
if(TOUCH)document.body.classList.add('touchmode');
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(MOBILE?72:66,innerWidth/innerHeight,.05,5200);
const world=RoadWorld.createRoadWorld(THREE,{scene,renderer,mobile:MOBILE,sky:qs.get('sky')||'day'});
renderer.toneMappingExposure=+(qs.get('exp')||(qs.get('sky')==='dusk'?.8:.68));
const car=window.RoadCar?RoadCar.createCar(THREE,{scene,world,camera,mobile:MOBILE,reduced,kind:qs.get('car')||'pickup'}):null;   // ?car=lada once the CGTrader licence is confirmed and assets/lada.glb is committed
const audio=window.RoadAudio?RoadAudio.createAudio():null;
// ---------- input ----------
const keys=new Set();
addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='KeyH')hud.classList.toggle('off');if(e.code==='KeyC'&&car)car.toggleView();if(e.code==='KeyR')input.reverse=!input.reverse});
addEventListener('keyup',e=>keys.delete(e.code));
const input={throttle:0,brake:0,steer:0,handbrake:false,reverse:false,lookYaw:0,lookPitch:0};
let touchSteer=0,touchGas=0,touchBrake=0;
const look={yaw:0,pitch:0};
renderer.domElement.addEventListener('mousedown',()=>{if(!TOUCH&&started)renderer.domElement.requestPointerLock?.()});
addEventListener('mousemove',e=>{if(document.pointerLockElement){look.yaw-=e.movementX*.0022;look.pitch-=e.movementY*.0022}});
function readInput(dt){
 const k=c=>keys.has(c);
 const wantT=k('KeyW')||k('ArrowUp')?1:0,wantB=k('KeyS')||k('ArrowDown')?1:0;
 const steerK=(k('KeyA')||k('ArrowLeft')?1:0)-(k('KeyD')||k('ArrowRight')?1:0);
 // Keys ramp so a tap is a correction, not a jerk.
 input.throttle+=((TOUCH?touchGas:wantT)-input.throttle)*Math.min(1,dt*(wantT||touchGas?4:8));
 input.brake+=((TOUCH?touchBrake:wantB)-input.brake)*Math.min(1,dt*(wantB||touchBrake?6:10));
 const st=TOUCH?touchSteer:steerK;
 input.steer+=(st-input.steer)*Math.min(1,dt*(st?3.2:5));
 input.handbrake=k('Space');
 // S at a standstill engages reverse, W pulls back into drive.
 if(car){const v=car.vehicle.speed;if(wantB&&v<.4&&!input.reverse&&car.vehicle.state.gear>0&&!wantT)input.reverse=true;if(wantT&&input.reverse&&v>-.4)input.reverse=false;
  if(input.reverse){const t=input.throttle;input.throttle=input.brake>.05&&!wantT?input.brake:t;input.brake=wantT?1:0}}
 look.pitch=Math.max(-.9,Math.min(.6,look.pitch));look.yaw=Math.max(-2.2,Math.min(2.2,look.yaw));
 input.lookYaw=look.yaw;input.lookPitch=look.pitch
}
// Touch: left half steers by horizontal drag, pedals on the right, look in the middle.
function bindTouch(){
 const steerPad=document.getElementById('steerPad'),wheelUi=document.querySelector('#wheelUi'),lookPad=document.getElementById('lookPad');
 let steerId=null,sx=0;
 steerPad.addEventListener('touchstart',e=>{const t=e.changedTouches[0];steerId=t.identifier;sx=t.clientX;e.preventDefault()},{passive:false});
 steerPad.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===steerId){touchSteer=Math.max(-1,Math.min(1,-(t.clientX-sx)/90));wheelUi.style.transform=`rotate(${-touchSteer*110}deg)`}e.preventDefault()},{passive:false});
 const endSteer=e=>{for(const t of e.changedTouches)if(t.identifier===steerId){steerId=null;touchSteer=0;wheelUi.style.transform=''}};
 steerPad.addEventListener('touchend',endSteer);steerPad.addEventListener('touchcancel',endSteer);
 for(const [id,set] of [['gas',v=>touchGas=v],['brk',v=>touchBrake=v]]){const el=document.getElementById(id);
  el.addEventListener('touchstart',e=>{set(1);el.style.background='rgba(200,180,130,.35)';e.preventDefault()},{passive:false});
  const up=e=>{set(0);el.style.background=''};el.addEventListener('touchend',up);el.addEventListener('touchcancel',up)}
 let lookId=null,lx=0,ly=0;
 lookPad.addEventListener('touchstart',e=>{const t=e.changedTouches[0];lookId=t.identifier;lx=t.clientX;ly=t.clientY;e.preventDefault()},{passive:false});
 lookPad.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===lookId){look.yaw-=(t.clientX-lx)*.005;look.pitch-=(t.clientY-ly)*.005;lx=t.clientX;ly=t.clientY}e.preventDefault()},{passive:false});
 const endLook=e=>{for(const t of e.changedTouches)if(t.identifier===lookId)lookId=null};lookPad.addEventListener('touchend',endLook);lookPad.addEventListener('touchcancel',endLook)
}
if(TOUCH)bindTouch();
// Look recentres slowly when the player stops looking around.
function relaxLook(dt){if(!document.pointerLockElement&&!TOUCH)return;look.yaw*=1-Math.min(1,dt*.0);}
// ---------- loop ----------
const hud=document.getElementById('hud');
const clock=Driving.createClock();
let last=performance.now(),started=false,frames=0,fpsT=0,fps=0,ft=0;
const stats={frameMs:[],steps:0};
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(window.ROAD&&ROAD.paused){requestAnimationFrame(frame);return}   // recorder drives the sim itself
 readInput(dt);
 if(car){
  const r=clock.advance(dt,()=>{car.step(input);stats.steps++});
  car.render(r.alpha,dt,input);
  audio?.update(car,dt,camera);
  world.update(car.focus,dt);
 }
 renderer.render(scene,camera);
 frames++;fpsT+=dt;ft+=performance.now()-now;
 if(fpsT>.5){fps=frames/fpsT;stats.frameMs.push(ft/frames);if(stats.frameMs.length>120)stats.frameMs.shift();frames=0;fpsT=0;ft=0;
  if(!hud.classList.contains('off')&&car){const s=car.vehicle.state;
   hud.textContent=`${fps.toFixed(0)} fps · ${(car.vehicle.speed*3.6).toFixed(0)} km/h · ${s.gear<0?'R':s.gear} · ${s.rpm|0} rpm · ${s.wheels.map(w=>w.surface[0]).join('')} · s ${world.nearest(s.pos[0],s.pos[2]).s.toFixed(0)} m`}}
 requestAnimationFrame(frame)
}
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
document.getElementById('go').onclick=()=>{
 document.getElementById('start').style.display='none';started=true;
 audio?.start();if(!TOUCH)renderer.domElement.requestPointerLock?.()
};
if(qs.has('autostart'))document.getElementById('start').style.display='none';
// Test hook.
window.ROAD={THREE,renderer,scene,camera,world,car,audio,input,keys,look,clock,stats,step:(n=1)=>{for(let i=0;i<n;i++)car.step(input)},
 render:()=>renderer.render(scene,camera),get fps(){return fps},paused:false,
 // Deterministic frame for recordings: advance the fixed-step sim by dt with the given input, then draw.
 tick(dt,inp){Object.assign(input,inp);const r=clock.advance(dt,()=>car.step(input));car.render(r.alpha,dt,input);world.update(car.focus,dt);renderer.render(scene,camera);return RoadAudio.snapshot(car)}};
if(car)car.reset();
requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame)});
})();
