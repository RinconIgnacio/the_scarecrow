// A second finger does not generate a click. With pointer lock the canvas gets all clicks.
{
 const lines=[],check=(ok,msg)=>lines.push((ok?'PASS ':'FAIL ')+msg);
 const canvas=renderer.domElement;
 const finger=(el,type,id)=>{
  const t=new Touch({identifier:id,target:el,clientX:100,clientY:100});
  return el.dispatchEvent(new TouchEvent(type,{changedTouches:[t],bubbles:true,cancelable:true}));
 };
 const tap=el=>{
  const allowClick=finger(el,'touchstart',2);
  finger(el,'touchend',2);
  check(!allowClick,'Touch consumes the follow-up click on '+el.id);
 };
 try{
  $('volume').value=0;newRun();startChapter(0,'start');
  const lens=$('roadLens'),start=camera.fov;
  if(TOUCH){
   finger(canvas,'touchstart',1);tap(lens);
  }else{
   Object.defineProperty(document,'pointerLockElement',{configurable:true,value:canvas});
   canvas.click();
  }
  tickCut(.2);
  check(camera.fov<start-5&&lens.getAttribute('aria-pressed')==='true','Zoom during the drive while aiming');
  if(TOUCH){
   tap(lens);finger(canvas,'touchend',1);
  }else{
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ'}));
   window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyZ'}));
   delete document.pointerLockElement;
  }
  tickCut(.2);
  check(camera.fov===start&&lens.getAttribute('aria-pressed')==='false','Return to the wide shot');
  lens.click();check(cut.lens.zoom,'The visible button still works with a free pointer');
  while(cut)endCut();
  if(TOUCH){
   finger($('joy'),'touchstart',1);
   tap($('tbZoom'));updateTape(.2);
   check(P.zoom&&joy.id===1&&finder.textContent.includes('2×')&&camera.fov<Number($('fov').value),'Zoom in without releasing the joystick');
   tap($('tbZoom'));updateTape(.2);
   check(!P.zoom&&joy.id===1&&camera.fov===Number($('fov').value),'Zoom out without releasing the joystick');
   finger($('joy'),'touchend',1);
  }
 }catch(e){lines.push('PROBE ERROR '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
