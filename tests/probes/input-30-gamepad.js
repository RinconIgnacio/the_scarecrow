// Audit #30: no gamepad support.
// Run: tests/probe.sh input-30-gamepad
// Gives the page a connected standard-mapping pad (left stick pushed forward, A held, right stick right,
// Start pressed) through navigator.getGamepads, fires gamepadconnected, and ticks the real frame() loop.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 const btn=(pressed=false)=>({pressed,touched:pressed,value:pressed?1:0});
 const pad={id:'Probe pad (STANDARD GAMEPAD)',index:0,connected:true,mapping:'standard',timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:17},()=>btn())};
 let polls=0;
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{polls++;pad.timestamp++;return [pad,null,null,null]}});
 P.tapes=[];startChapter(chapterIndex('harvest'),'start');skipScenes();calm();tick(2);
 window.dispatchEvent(new Event('gamepadconnected'));
 // sanity: the same loop does move her with the keyboard
 const k0=P.pos.z;key('keydown','KeyW');tick(30);key('keyup','KeyW');const byKey=k0-P.pos.z;
 T(byKey>3,'probe-sanity keyboard W moves her in this loop',byKey.toFixed(2)+' m in 1 s');
 polls=0;
 const p0=P.pos.clone(),yaw0=P.yaw;
 pad.axes=[0,-1,1,0];tick(30);
 const moved=p0.distanceTo(P.pos),turned=Math.abs(P.yaw-yaw0);
 T(polls>0,'the game polls navigator.getGamepads() while playing',polls+' calls in 30 frames');
 T(moved>1,'left stick forward moves the player',moved.toFixed(2)+' m in 1 s');
 T(turned>.05,'right stick turns the view',turned.toFixed(3)+' rad in 1 s');
 pad.axes=[0,0,0,0];pad.buttons[0]=btn(true);tick(4);
 T(P.airTime>0||P.altitude>0,'A (button 0) jumps',`airTime=${P.airTime} altitude=${P.altitude}`);
 pad.buttons[0]=btn();pad.buttons[9]=btn(true);tick(4);
 T(!S.running&&!$('pause').classList.contains('hide'),'Start (button 9) pauses',`running=${S.running}`);
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
