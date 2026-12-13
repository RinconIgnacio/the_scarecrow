// NEW-1 (input cluster): a key that is already down when control comes back is dead until it is released
// and pressed again. The keydown handler returns before `keys[code]=true` while a scene plays or the game
// is paused, pause clears every key, and auto-repeat keydowns (e.repeat) are thrown away.
// Run: tests/probe.sh input-NEW1-held-keys-ignored
// Each case sends what a keyboard sends for a key that stays down: one keydown, then repeat keydowns.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=(type,code,repeat=false)=>window.dispatchEvent(new KeyboardEvent(type,{code,repeat,bubbles:true,cancelable:true}));
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 // hold: the OS repeats the most recently pressed key about 30 times a second
 const held=(code,frames)=>{let d=0;const p=P.pos.clone();for(let i=0;i<frames;i++){key('keydown',code,true);tick(1)}return p.distanceTo(P.pos)};
 const fresh=()=>{P.tapes=[];startChapter(chapterIndex('harvest'),'start');for(let n=0;cut&&n<20;n++)key('keydown','Space');calm();tick(2);P.pos.set(.4,0,70);P.yaw=0;for(const k of ['KeyW','ShiftLeft'])key('keyup',k)};
 // 0. sanity: a normal press moves her
 fresh();key('keydown','KeyW');const normal=held('KeyW',30);key('keyup','KeyW');
 T(normal>3,'probe-sanity a fresh W press walks',normal.toFixed(2)+' m in 1 s');
 // 1. W held, pause with Esc, resume with Esc, W never released
 fresh();key('keydown','KeyW');held('KeyW',10);key('keydown','Escape');const paused=!S.running;key('keydown','Escape');const resumed=S.running;
 const afterPause=held('KeyW',30);key('keyup','KeyW');
 T(afterPause>3,'W held across pause and resume keeps walking',`paused=${paused} resumed=${resumed}; moved ${afterPause.toFixed(2)} m in the 1 s after resume with W still down (keys.KeyW=${!!keys.KeyW})`);
 // 2. W pressed while paused (just before resuming), still down after resume
 fresh();key('keydown','Escape');key('keydown','KeyW');key('keydown','Escape');const pressedInPause=held('KeyW',30);key('keyup','KeyW');
 T(pressedInPause>3,'W pressed on the pause screen and held walks once resumed',`moved ${pressedInPause.toFixed(2)} m in 1 s`);
 // 3. W pressed during a cutscene, held as the scene ends
 P.tapes=[];startChapter(chapterIndex('harvest'),'start');const inScene=cut?.name;key('keydown','KeyW');for(let n=0;cut&&n<20;n++)key('keydown','Space');calm();P.pos.set(.4,0,70);P.yaw=0;
 const afterScene=held('KeyW',30);key('keyup','KeyW');
 T(afterScene>3,'W pressed during a scene and held walks when the scene ends',`scene "${inScene}" skipped; moved ${afterScene.toFixed(2)} m in 1 s`);
 // 4. Shift held across a pause: sprint
 fresh();key('keydown','ShiftLeft');key('keydown','KeyW');held('KeyW',5);key('keydown','Escape');key('keydown','Escape');key('keyup','KeyW');key('keydown','KeyW');
 const sprintAfter=held('KeyW',30),flag=P.sprint;key('keyup','KeyW');key('keyup','ShiftLeft');
 T(flag&&sprintAfter>6,'Shift held across a pause still sprints when W is pressed again',`P.sprint=${flag}, ${sprintAfter.toFixed(2)} m in 1 s (Shift is not the last key pressed, so it never auto-repeats)`);
 // 5. after dying and Rewind
 fresh();C.pos.set(P.pos.x,0,P.pos.z+1);die();for(let n=0;$('over').classList.contains('hide')&&n<400;n++)tick(1);
 key('keydown','KeyW');$('retry').click();calm();const afterRetry=held('KeyW',30);key('keyup','KeyW');
 T(afterRetry>3,'W held while clicking Rewind walks in the new attempt',`moved ${afterRetry.toFixed(2)} m in 1 s`);
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
