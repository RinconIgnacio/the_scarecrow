// Audit #12: crouch is bound to Left Ctrl, which collides with browser shortcuts.
// Run: tests/probe.sh input-12-ctrl-crouch
// Drives the real keydown/keyup handlers. What cannot be run from page script (or from CDP key events,
// which bypass the browser's accelerators) is the browser acting on Ctrl+W / Ctrl+D itself; the probe
// measures everything on the page's side of that: the binding, toggle-vs-hold, and that the handler
// leaves Ctrl+letter events un-cancelled while a movement key is processed.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=(type,code,o={})=>{const e=new KeyboardEvent(type,Object.assign({code,bubbles:true,cancelable:true},o));window.dispatchEvent(e);return e};
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 let fullscreen=0,kbLock=0;
 const rf=Element.prototype.requestFullscreen;Element.prototype.requestFullscreen=function(...a){fullscreen++;return rf.apply(this,a)};
 if(navigator.keyboard?.lock){const kl=navigator.keyboard.lock.bind(navigator.keyboard);navigator.keyboard.lock=(...a)=>{kbLock++;return kl(...a)}}
 P.tapes=[];startChapter(chapterIndex('harvest'),'start');skipScenes();calm();tick(2);
 log(`platform=${navigator.platform} running=${S.running} crouch=${P.crouch}`);
 // 1. the binding
 key('keydown','ControlLeft',{ctrlKey:true});tick(1);const afterCtrl=P.crouch;
 T(!afterCtrl,'Left Ctrl is not a crouch key','P.crouch after keydown ControlLeft = '+afterCtrl);
 // 2. toggle or hold: release Ctrl, is she still crouched?
 key('keyup','ControlLeft');tick(10);const afterUp=P.crouch;
 log(`after keyup ControlLeft P.crouch=${afterUp} eye=${P.eye.toFixed(2)} (crouch is a toggle: releasing the key does not stand her up)`);
 // key repeat while held must not flip it back and forth
 const before=P.crouch;for(let i=0;i<5;i++)key('keydown','ControlLeft',{ctrlKey:true,repeat:true});
 log(`5 auto-repeat keydowns of ControlLeft: crouch ${before} -> ${P.crouch}`);
 if(P.crouch)key('keydown','KeyC');
 const z0=P.pos.z;key('keydown','KeyC');const cWorks=P.crouch;key('keydown','KeyC');
 T(cWorks&&!P.crouch,'C still toggles crouch','C down -> '+cWorks+', C again -> '+P.crouch);
 key('keydown','ControlRight',{ctrlKey:true});log('ControlRight toggles crouch: '+P.crouch);if(P.crouch)key('keydown','KeyC');
 // 3. Ctrl held as the crouch key while moving: what reaches the browser un-cancelled
 key('keydown','ControlLeft',{ctrlKey:true});
 const combos=[['KeyW','forward','Ctrl+W closes the tab (reserved, a page cannot cancel it)'],['KeyS','back','Ctrl+S save page dialog'],['KeyA','left','Ctrl+A select all'],['KeyD','right','Ctrl+D bookmark dialog'],['KeyE','use','Ctrl+E address-bar search'],['KeyF','night vision','Ctrl+F find bar'],['KeyG','throw','Ctrl+G find next'],['KeyQ','camera','Ctrl+Q (quit on Linux builds)'],['KeyZ','zoom','Ctrl+Z undo']];
 const open=[];
 for(const [code,what,browser] of combos){const e=key('keydown',code,{ctrlKey:true});const acted=code==='KeyW'||code==='KeyS'||code==='KeyA'||code==='KeyD'?!!keys[code]:true;
  log(`  Ctrl+${code.slice(3)} (${what}): game took the key=${acted} defaultPrevented=${e.defaultPrevented}  browser: ${browser}`);if(!e.defaultPrevented)open.push('Ctrl+'+code.slice(3));key('keyup',code)}
 const zc=P.pos.z;key('keydown','KeyW',{ctrlKey:true});tick(15);key('keyup','KeyW');
 log(`  holding Ctrl (crouched=${P.crouch}) + W for 0.5 s moved her ${(zc-P.pos.z).toFixed(2)} m: the game does play with Ctrl+W held`);
 key('keyup','ControlLeft');
 T(open.length===0||!afterCtrl,'while Ctrl is a game key, Ctrl+letter events are cancelled (or Ctrl is not a game key)',`${open.length} of ${combos.length} combos reach the browser un-cancelled: ${open.join(' ')}`);
 T(fullscreen>0&&kbLock>0||!afterCtrl,'if Ctrl stays, the game runs fullscreen with Keyboard Lock',`requestFullscreen calls ${fullscreen}, navigator.keyboard.lock calls ${kbLock}, keyboard.lock available ${!!navigator.keyboard?.lock}`);
 // 4. what a stolen shortcut does next: the window loses focus
 const t0=S.t;window.dispatchEvent(new Event('blur'));tick(3);
 log(`window blur (what a bookmark/save dialog causes): running=${S.running} pause shown=${!$('pause').classList.contains('hide')} clock frozen=${S.t===t0}`);
 // 5. the help screen
 const help=[...document.querySelectorAll('#controls .keys b')].map(b=>b.textContent.trim());
 T(!help.some(t=>/ctrl/i.test(t)),'the controls page does not list Ctrl for crouch','keys listed: '+help.join(' | '));
}catch(e){log('THROW '+e.stack)}
finally{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
