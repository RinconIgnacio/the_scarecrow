// Audit #13: touchscreen laptops get the phone controls and no pointer lock.
// Run: tests/probe.sh input-13-touch-detection, which runs it in all three input environments listed in
// RUN.tsv (the page reads the mode once, at load):
//   desktop     pointer:fine, no touch
//   finetouch   pointer:fine + touch events + 10 touch points (touchscreen laptop)
//   touch       pointer:coarse (phone)
// Starts the game with a real click on Play and measures what the page then asks of the device.
// Assertions are written for the device, not for the TOUCH constant: a device whose primary pointer is a
// mouse should get mouse-and-keyboard play; a coarse-pointer device should get the touch controls.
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
 const coarse=matchMedia('(pointer:coarse)').matches,fine=matchMedia('(pointer:fine)').matches,touchEvents='ontouchstart' in window;
 const env=coarse?'phone (pointer:coarse)':touchEvents?'touchscreen laptop (pointer:fine + touch events)':'desktop (pointer:fine, no touch)';
 log(`environment: ${env} | pointer:coarse=${coarse} pointer:fine=${fine} 'ontouchstart' in window=${touchEvents} maxTouchPoints=${navigator.maxTouchPoints} hover=${matchMedia('(hover:hover)').matches}`);
 log(`game: TOUCH=${TOUCH} html.touch=${document.documentElement.classList.contains('touch')} antialias=${renderer.getContext().getContextAttributes().antialias} pixelRatio=${renderer.getPixelRatio()} (devicePixelRatio ${devicePixelRatio}) shadowMap=${moon.shadow.mapSize.x}`);
 let locks=0;const canvas=renderer.domElement;canvas.requestPointerLock=()=>{locks++;return Promise.resolve()};
 $('go').click();const afterPlay=locks;skipScenes();calm();tick(3);
 const vis=el=>{const r=el.getBoundingClientRect();return getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden'&&r.width>0&&r.height>0};
 const tb=[...document.querySelectorAll('#tc .tb'),$('joy')].filter(vis);
 const area=tb.reduce((a,el)=>{const r=el.getBoundingClientRect();return a+r.width*r.height},0);
 canvas.dispatchEvent(new MouseEvent('click',{bubbles:true}));const afterClick=locks;
 log(`after Play: running=${S.running} pointer-lock requests on Play=${afterPlay}, after a click on the view=${afterClick}; #tc display=${getComputedStyle($('tc')).display}; touch buttons on screen=${tb.length} (${tb.map(e=>e.id).join(',')}) covering ${Math.round(area)} px² of ${innerWidth*innerHeight}`);
 log(`HUD: crosshair display=${getComputedStyle($('cross')).display}; controls page shows key list=${getComputedStyle(document.querySelector('#controls .keys')).display!=='none'}, touch paragraph=${getComputedStyle(document.querySelector('#controls .mobile')).display!=='none'}`);
 // mouse look without a lock, keyboard, touch look
 const y0=P.yaw;window.dispatchEvent(new MouseEvent('mousemove',{movementX:300,movementY:0,bubbles:true}));const free=Math.abs(P.yaw-y0);
 window.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));const y1=P.yaw;window.dispatchEvent(new MouseEvent('mousemove',{movementX:300,bubbles:true}));const drag=Math.abs(P.yaw-y1);window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
 const z0=P.pos.clone();key('keydown','KeyW');tick(15);key('keyup','KeyW');const walked=z0.distanceTo(P.pos);
 const y2=P.yaw;let touchLook=0,joyMove=0;
 if(touchEvents){touch(canvas,'touchstart',7,400,300);touch(canvas,'touchmove',7,520,300);touchLook=Math.abs(P.yaw-y2);touch(canvas,'touchend',7,520,300);
  if(vis($('joy'))){const r=$('joy').getBoundingClientRect(),p=P.pos.clone();touch($('joy'),'touchstart',8,r.left+r.width/2,r.top+r.height/2);touch($('joy'),'touchmove',8,r.left+r.width/2,r.top);tick(15);touch($('joy'),'touchend',8,0,0);joyMove=p.distanceTo(P.pos)}}
 log(`look: mouse move with no button and no lock turned ${free.toFixed(3)} rad; mouse drag turned ${drag.toFixed(3)} rad; touch drag on the view turned ${touchLook.toFixed(3)} rad | move: W for 0.5 s = ${walked.toFixed(2)} m; joystick up 0.5 s = ${joyMove.toFixed(2)} m`);
 // iPads with a trackpad can advertise a fine pointer while retaining a mobile GPU budget.
 const tablet=navigator.maxTouchPoints>1&&/Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent);
 const compact=coarse||tablet,antialias=renderer.getContext().getContextAttributes().antialias;
 T(antialias===!compact&&moon.shadow.mapSize.x===(compact?768:1536),'picture quality follows device memory budget',`antialias=${antialias} shadowMap=${moon.shadow.mapSize.x} compact=${compact}`);
 if(!coarse){
  T(afterPlay>0,'mouse-primary device: Play asks for pointer lock',`${afterPlay} requestPointerLock calls on Play (${env})`);
  T(afterClick>afterPlay,'mouse-primary device: clicking the view re-locks the mouse',`${afterClick-afterPlay} calls on click`);
  T(tb.length===0,'mouse-primary device: no touch buttons over the view before any touch',`${tb.length} touch controls visible, ${Math.round(area)} px²`);
  T(getComputedStyle($('cross')).display!=='none','mouse-primary device: crosshair is shown',`#cross display=${getComputedStyle($('cross')).display}`);
  T(getComputedStyle(document.querySelector('#controls .keys')).display!=='none','mouse-primary device: the controls page lists the keys',`.keys display=${getComputedStyle(document.querySelector('#controls .keys')).display}, touch paragraph display=${getComputedStyle(document.querySelector('#controls .mobile')).display}`);
  T(walked>1,'mouse-primary device: keyboard moves her',walked.toFixed(2)+' m');
  if(touchEvents)T(touchLook>.01,'touch-capable device: a finger on the view still turns the camera (keep this when fixing)',touchLook.toFixed(3)+' rad');
  if(touchEvents){// the controls follow the pointer last used; quality never follows the switch
   let exits=0;const exit=document.exitPointerLock;document.exitPointerLock=()=>{exits++};
   const aa=renderer.getContext().getContextAttributes().antialias,locks0=locks;
   canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));
   const tcOn=getComputedStyle($('tc')).display;
   T(TOUCH&&tcOn==='block'&&exits===1&&S.running,'touchscreen laptop: a touch switches to the touch controls and frees the mouse without pausing',`TOUCH=${TOUCH} #tc display=${tcOn} exitPointerLock calls=${exits} running=${S.running}`);
   canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'mouse',bubbles:true}));
   const tcOff=getComputedStyle($('tc')).display;
   T(!TOUCH&&tcOff==='none'&&locks===locks0+1&&S.running,'touchscreen laptop: a mouse press switches back and locks the mouse again without pausing',`TOUCH=${TOUCH} #tc display=${tcOff} new requestPointerLock calls=${locks-locks0} running=${S.running}`);
   T(renderer.getContext().getContextAttributes().antialias===aa,'touchscreen laptop: picture quality does not follow the input switch',`antialias ${aa} -> ${renderer.getContext().getContextAttributes().antialias}`);
   document.exitPointerLock=exit}
 }else{
  T(TOUCH&&tb.length>=9&&getComputedStyle($('tc')).display==='block','coarse-pointer device: touch controls are up after Play',`${tb.length} controls`);
  T(afterPlay===0,'coarse-pointer device: no pointer-lock request',afterPlay+' calls');
  T(touchLook>.01&&joyMove>1,'coarse-pointer device: touch look and joystick work',`look ${touchLook.toFixed(3)} rad, joystick ${joyMove.toFixed(2)} m`);
 }
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
