// Audit #25: sprint works backwards and sideways at full speed.
// Run: tests/probe.sh input-25-sprint-direction        (add 1 for the touch joystick + RUN path)
// Holds the real keys (or the real joystick/RUN touch handlers) on open ground and measures metres per
// second, the sprint flag, stamina drain and the sprint FOV kick for each direction.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
 const touch=(el,type,id,x,y)=>{const t=new Touch({identifier:id,target:el,clientX:x,clientY:y});el.dispatchEvent(new TouchEvent(type,{changedTouches:[t],bubbles:true,cancelable:true}))};
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 P.tapes=[];startChapter(chapterIndex('harvest'),'start');skipScenes();calm();tick(2);
 $('steady').checked=false;
 // open ground: no corn, collider or building within 9 m
 let spot=null;
 for(let x=-100;x<=100&&!spot;x+=4)for(let z=-100;z<=100&&!spot;z+=4){let free=true;
  for(let a=0;a<16&&free;a++)for(const r of [0,3,6,9]){const p=new THREE.Vector3(x+Math.sin(a*Math.PI/8)*r,0,z+Math.cos(a*Math.PI/8)*r),q=p.clone();collide(q,.5);
   if(q.distanceTo(p)>1e-6||cornAt(p.x,p.z)||bAt(p)||Math.abs(p.x)>105||Math.abs(p.z)>105){free=false;break}}
  if(free)spot={x,z}}
 const KEYS={forward:['KeyW'],back:['KeyS'],left:['KeyA'],right:['KeyD'],'forward+right':['KeyW','KeyD'],'back+right':['KeyS','KeyD']};
 const JOY={forward:[0,-1],back:[0,1],left:[-1,0],right:[1,0],'forward+right':[.7071,-.7071],'back+right':[.7071,.7071]};
 function run(dir,sprint){
  calm();P.pos.set(spot.x,0,spot.z);P.yaw=0;P.pitch=0;P.stam=1;P.tired=false;P.crouch=false;tick(12);// let the FOV settle
  const from=P.pos.clone(),stam=P.stam,fov0=camera.fov;
  if(TOUCH){const r=$('joy').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,[jx,jy]=JOY[dir];
   touch($('joy'),'touchstart',1,cx,cy);touch($('joy'),'touchmove',1,cx+jx*58,cy+jy*58);if(sprint)touch($('tbRun'),'touchstart',2,5,5)}
  else{for(const k of KEYS[dir])key('keydown',k);if(sprint)key('keydown','ShiftLeft')}
  tick(30);
  const flag=P.sprint,d=P.pos.clone().sub(from),fov=camera.fov;
  if(TOUCH){touch($('joy'),'touchend',1,0,0);if(sprint)touch($('tbRun'),'touchend',2,5,5)}
  else{for(const k of KEYS[dir])key('keyup',k);if(sprint)key('keyup','ShiftLeft')}
  tick(2);
  return {speed:d.length(),fwd:-d.z,side:d.x,flag,drain:stam-P.stam,fovKick:fov-fov0};
 }
 log(`${TOUCH?'touch joystick + RUN':'keyboard'} on open ground at (${spot.x},${spot.z}), 1 s each, facing -z`);
 const R={};
 for(const dir of Object.keys(KEYS))for(const sprint of [false,true]){const r=run(dir,sprint);R[dir+(sprint?'+sprint':'')]=r;
  log(`${(dir+(sprint?' + sprint':'')).padEnd(24)} ${r.speed.toFixed(2)} m/s (forward ${r.fwd.toFixed(2)}, right ${r.side.toFixed(2)})  P.sprint=${r.flag}  stamina -${r.drain.toFixed(3)}  FOV ${r.fovKick>=0?'+':''}${r.fovKick.toFixed(1)}°`)}
 const fs=R['forward+sprint'].speed,fw=R.forward.speed;
 T(Math.abs(fs-6.4)<.05&&Math.abs(fw-3.2)<.05,'probe-sanity forward walk 3.2 m/s and sprint 6.4 m/s',`${fw.toFixed(2)} / ${fs.toFixed(2)}`);
 T(R['back+sprint'].speed<=fs*.76,'holding sprint while backpedalling is slower than a forward sprint',`${R['back+sprint'].speed.toFixed(2)} m/s vs ${fs.toFixed(2)} forward (P.sprint=${R['back+sprint'].flag})`);
 T(!R['back+sprint'].flag,'no sprint state while moving straight back',`P.sprint=${R['back+sprint'].flag}, stamina -${R['back+sprint'].drain.toFixed(3)}/s, FOV kick ${R['back+sprint'].fovKick.toFixed(1)}°`);
 T(R['left+sprint'].speed<=fs*.76&&R['right+sprint'].speed<=fs*.76,'holding sprint while strafing is slower than a forward sprint',`left ${R['left+sprint'].speed.toFixed(2)} right ${R['right+sprint'].speed.toFixed(2)} vs ${fs.toFixed(2)}`);
 T(R['back+right+sprint'].speed<=fs*.76,'holding sprint on a backward diagonal is slower than a forward sprint',`${R['back+right+sprint'].speed.toFixed(2)} vs ${fs.toFixed(2)}`);
 T(R.back.speed<=fw*.85,'backpedal walk is slower than forward walk',`${R.back.speed.toFixed(2)} m/s vs ${fw.toFixed(2)}`);
 T(Math.abs(R['forward+right+sprint'].speed-fs)<.05,'forward diagonal is not faster than straight (input is normalised)',`${R['forward+right+sprint'].speed.toFixed(2)} vs ${fs.toFixed(2)}`);
 // Sprint held against a wall: no travel, but the sprint state, the stamina drain and the 24 m noise all run.
 if(!TOUCH){const b=blds.find(b=>b.name==='granero');P.pos.set(b.cx-5,0,b.cz+b.d/2+.6);collide(P.pos,.35);P.yaw=0;P.stam=1;P.tired=false;tick(12);
  const from=P.pos.clone(),st=P.stam;key('keydown','KeyW');key('keydown','ShiftLeft');tick(30);const flag=P.sprint,trav=from.distanceTo(P.pos),drain=st-P.stam;
  // a creature 20 m off with a clear line and its back to her: does it hear someone running on the spot?
  let at=null;for(let a=0;a<16&&!at;a++){const p=new THREE.Vector3(P.pos.x+Math.sin(a*Math.PI/8)*20,0,P.pos.z+Math.cos(a*Math.PI/8)*20),q=p.clone();collide(q,.5);if(q.distanceTo(p)<1e-6&&!bAt(p)&&!blocked(p.x,p.z,P.pos.x,P.pos.z))at=p}
  const listen=()=>{Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:9,flyT:1e9,yaw:Math.atan2(at.x-P.pos.x,at.z-P.pos.z)});C.g.visible=true;C.pos.copy(at);C.tgt.copy(at);tick(3);return C.state+(sees()?' (saw her)':'')};
  const heard=at?listen():'no clear spot';key('keyup','ShiftLeft');tick(2);const walkHeard=at?listen():'';key('keyup','KeyW');calm();
  T(trav>.5||(!flag&&drain<=0),'sprint held against a wall does not drain stamina or count as sprinting',`moved ${trav.toFixed(2)} m in 1 s, P.sprint=${flag}, stamina -${drain.toFixed(3)}; creature 20 m away with a clear line and its back to her: roam -> ${heard} (same spot, walking into the wall without sprint: roam -> ${walkHeard})`)}
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
