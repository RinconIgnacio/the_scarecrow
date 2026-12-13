// Brief item: settings persist across a reload (sensitivity, invert, steady camera, language), and take effect.
// Run: tests/probe.sh input-settings-persistence
//   The runner gives each run an origin of its own, so no other probe sees these settings, and its wait
//   loop survives the reload.
// Load 1 changes every setting through the real input/change/click handlers, then calls location.reload().
// Load 2 reads the controls back, checks each setting's effect on the running game, restores what was there.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const KEY='probe.settings-persistence',K='the-scarecrow.';
const WANT={sensitivity:'137',fov:'82',volume:'55',musicVolume:'20',brightness:'120',resolution:'75',invert:true,steady:true,grain:false,shadows:false,showObjectives:false,reticle:false};
const phase=sessionStorage.getItem(KEY);
if(!phase){
 // ---------- load 1 ----------
 const before={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(K))before[k]=localStorage.getItem(k)}
 const defaults={};for(const id of Object.keys(WANT)){const el=$(id);defaults[id]=el.type==='checkbox'?el.defaultChecked:el.defaultValue}
 for(const [id,v] of Object.entries(WANT)){const el=$(id);
  if(el.type==='checkbox'){if(el.checked!==v)el.click()}// click fires the real change event
  else{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}}
 document.querySelector('#settings [data-lang=en]').click();
 sessionStorage.setItem(KEY,JSON.stringify({before,defaults,langBefore:before[K+'language']||null}));
 location.reload();
}else{
 // ---------- load 2 ----------
 const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
 const {before,defaults}=JSON.parse(phase);sessionStorage.removeItem(KEY);
 try{
  window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
  const tick=(n=1)=>{while(n--)frame()};
  const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
  const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
  const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
  log(`origin ${location.origin}; defaults were ${JSON.stringify(defaults)}; set before the reload: ${JSON.stringify(WANT)} + language en`);
  for(const [id,v] of Object.entries(WANT)){const el=$(id),got=el.type==='checkbox'?el.checked:el.value;
   T(got===v,`after reload: ${id} keeps its value`,`${got} (default ${defaults[id]}, stored "${localStorage.getItem(K+id)}")`)}
  T(language.current==='en'&&document.documentElement.lang==='en'&&$('go').querySelector('span').textContent.trim()==='Play','after reload: language is still English',`language.current=${language.current} <html lang=${document.documentElement.lang}> Play button="${$('go').querySelector('span').textContent.trim()}"`);
  // effects, measured in play
  P.tapes=[];startChapter(chapterIndex('harvest'),'start');skipScenes();calm();tick(2);
  const out=id=>$(id).nextElementSibling.value;
  window.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));
  const y0=P.yaw,p0=P.pitch;window.dispatchEvent(new MouseEvent('mousemove',{movementX:100,movementY:100,bubbles:true}));const dyaw=y0-P.yaw,dpitch=P.pitch-p0;
  window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
  T(Math.abs(dyaw-100*.000022*137)<1e-6&&out('sensitivity')==='137%','effect: look sensitivity 137% scales the mouse',`100 px turned ${dyaw.toFixed(4)} rad (100% would be ${(100*.000022*100).toFixed(4)}), read-out ${out('sensitivity')}`);
  T(dpitch>0,'effect: inverted Y, mouse down looks up',`100 px down changed pitch by ${dpitch>0?'+':''}${dpitch.toFixed(4)} rad`);
  P.yaw=0;P.pitch=0;P.pos.set(.4,0,60);tick(8);let sway=0;key('keydown','KeyW');for(let i=0;i<30;i++){tick(1);sway=Math.max(sway,Math.abs(camera.position.x-P.pos.x),Math.abs(camera.position.y-P.eye-P.altitude))}key('keyup','KeyW');
  T(sway<1e-9,'effect: reduced camera motion removes the walk bob',`largest camera offset from the head while walking 1 s: ${sway.toExponential(2)} m`);
  T(Math.abs(camera.fov-82)<.2,'effect: field of view 82°',`camera.fov=${camera.fov.toFixed(1)} read-out ${out('fov')}`);
  T(Math.abs(renderer.getPixelRatio()-Math.min(devicePixelRatio,TOUCH?1:1.35)*.75)<1e-6,'effect: render scale 75%',`pixel ratio ${renderer.getPixelRatio()} (devicePixelRatio ${devicePixelRatio})`);
  T(getComputedStyle(document.body).getPropertyValue('--light').trim()==='1.2','effect: brightness 120%',`--light=${getComputedStyle(document.body).getPropertyValue('--light')}`);
  T(master&&Math.abs(master.gain.value-.55)<1e-6,'effect: master volume 55%',`master gain ${master?.gain.value}`);
  T($('noise').hidden&&!renderer.shadowMap.enabled&&$('obj').hidden&&$('cross').hidden,'effect: grain, shadows, objectives and crosshair are off',`noise hidden=${$('noise').hidden} shadows=${renderer.shadowMap.enabled} objectives hidden=${$('obj').hidden} crosshair hidden=${$('cross').hidden}`);
  T(/^Take |^Find |^Get /.test($('obj').textContent)||/Tomás’s tapes/.test($('obj').textContent),'effect: the HUD is in English',`objective "${$('obj').textContent.slice(0,60)}"`);
  // what is NOT a setting: the title's music mute button
  log(`not stored: title music on/off (#musicToggle aria-pressed=${$('musicToggle').getAttribute('aria-pressed')}); stored keys now: ${Object.keys(localStorage).filter(k=>k.startsWith(K)).map(k=>k.slice(K.length)).sort().join(', ')}`);
 }catch(e){log('THROW '+e.stack)}
 finally{
  // put the origin's storage back exactly as it was before load 1
  for(const k of Object.keys(localStorage))if(k.startsWith(K))localStorage.removeItem(k);
  for(const [k,v] of Object.entries(before))localStorage.setItem(k,v);
  renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
}
