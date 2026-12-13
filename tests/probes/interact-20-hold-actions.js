// Finding 20: "hold" actions start on one tap of E, do not need E held, and keep running while the player walks.
// Run it twice:  tests/probe.sh interact-20-hold-actions      (keyboard + mouse)
//                tests/probe.sh interact-20-hold-actions 1    (touch: E button, joystick, look drag)
// Every hold goal of the campaign is set up the way tests/checks.js does (earlier goals marked done), then the
// real handlers are driven: keydown/keyup on window, touchstart/touchend on #tbE, the joystick, the look drag.
// Assertions state what the game SHOULD do (hold to act, release or walk to cancel), so they FAIL today.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
const DT=1/30;
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>DT;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const touch=(el,type,id=1,x=10,y=10)=>{const t=new Touch({identifier:id,target:el,clientX:x,clientY:y});el.dispatchEvent(new TouchEvent(type,{changedTouches:[t],bubbles:true,cancelable:true}))};
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const finishUpTo=id=>{calm();for(const g of chap().goals){if(g.id===id)break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}advance();calm()};
// ---- inputs, through the game's own listeners ----
const E={down(){TOUCH?touch($('tbE'),'touchstart',9):key('keydown','KeyE')},up(){TOUCH?touch($('tbE'),'touchend',9):key('keyup','KeyE')}};
const button=k=>TOUCH?touch($(k==='Space'?'tbJump':'tb'+k.slice(3)),'touchstart',8):key('keydown',k);
const DIR={W:[0,-1],S:[0,1],A:[-1,0],D:[1,0]};
const move={
 start(d){if(!TOUCH)return key('keydown','Key'+d);const r=$('joy').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  touch($('joy'),'touchstart',1,cx,cy);touch($('joy'),'touchmove',1,cx+DIR[d][0]*58,cy+DIR[d][1]*58)},
 stop(d){if(!TOUCH)return key('keyup','Key'+d);touch($('joy'),'touchend',1)}
};
// Turn the view by `rad` with a real mouse drag or a real look-touch drag.
function turn(rad){
 const before=P.yaw,sens=aimSensitivity();
 if(TOUCH){const c=renderer.domElement,dx=-rad/(.000055*sens);touch(c,'touchstart',5,600,300);touch(c,'touchmove',5,600+dx,300);touch(c,'touchend',5,600+dx,300)}
 else{window.dispatchEvent(new MouseEvent('mousedown'));window.dispatchEvent(new MouseEvent('mousemove',{movementX:-rad/(.000022*sens)}));window.dispatchEvent(new MouseEvent('mouseup'))}
 return P.yaw-before
}
const fxCalls=[];sound={play:n=>fxCalls.push(n),whistle(){},hunt(){},leave(){},game(){}};
const aimYaw=o=>Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z),aimPitch=o=>Math.atan2(o.pos.y-camera.position.y,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));
function aimAt(o){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
  const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  P.yaw=aimYaw(o);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));
  tick(2);if(focus===o)return true
 }
 return false
}
function setup(chapter,goalId,spotId){
 P.tapes=[];startChapter(chapterIndex(chapter));skipScenes();finishUpTo(goalId);
 const g=current();if(g?.id!==goalId)throw Error('setup: current goal is '+g?.id+', wanted '+goalId);
 const o=inter.find(o=>o.id===spotId&&o.kind==='use');
 if(!o||!aimAt(o))throw Error('setup: no focus on '+spotId);
 sayQ.length=0;msgT=0;$('msg').style.opacity=0;$('msg').textContent='';fxCalls.length=0;
 const c=chap();
 // The last goal of a chapter starts the next one (P.done is wiped), so a chapter change or a cutscene counts as done too.
 return {g,o,id:spotId,hold:g.hold,done:()=>chap()!==c||!!cut||(g.kind==='collect'?!!P.got[spotId]:goalDone(g))}
}
// Tick until the action completes, is cancelled, or `seconds` pass. `each` runs before every frame.
function run(s,seconds,each){
 let t=0,path=0;const prompts=[];
 for(let n=Math.round(seconds/DT);n--;){
  each?.();const x=P.pos.x,z=P.pos.z,fx0=fxCalls.length;tick();t+=DT;
  if(s.done()){if(cut)skipScenes();calm();return {end:'done',t,path,prompts,fx:fxCalls.slice(fx0).join('+'),msg:msgT>0?$('msg').textContent:''}}
  calm();path+=Math.hypot(P.pos.x-x,P.pos.z-z);
  if(prompts.at(-1)!==$('prompt').textContent)prompts.push($('prompt').textContent);
  if(!P.busy)return {end:'cancel',t,path,prompts,msg:msgT>0?$('msg').textContent:''};
 }
 return {end:'running',t,path,prompts}
}
const show=r=>r.end+' '+r.t.toFixed(2)+' s'+(r.path>.01?', walked '+r.path.toFixed(2)+' m':'');
const SPOTS=[['chapel','bar',['banca','pila','sacristia']],['chapel','pry',['drain']],
 ['drain','key',['muneco1','muneco2','muneco3']],['drain','gate',['gate']],['drain','lamp',['lamp']],
 ['house','fuse',['caja','molino','guantera']],['house','board',['puerta','oeste1','oeste2','este','este2','este3']],
 ['station','radio',['radio']],['station','pull',['generator']],['station','generator',['generator']]];
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 log((TOUCH?'TOUCH':'DESKTOP')+' run. Hold goals in the campaign: '+CAMPAIGN.flatMap(c=>c.goals.filter(g=>g.hold).map(g=>c.id+'/'+g.id+' '+g.hold+' s')).join(', '));
 const listed=CAMPAIGN.flatMap(c=>c.goals.filter(g=>g.hold).map(g=>c.id+'/'+g.id)).sort().join(),covered=SPOTS.map(s=>s[0]+'/'+s[1]).sort().join();
 if(listed!==covered)log('PROBE WARNING: hold goals changed; probe covers '+covered+' but campaign has '+listed);
 let tapDone=0,walkDone=0,n=0;
 for(const [chapter,goal,ids] of SPOTS)for(const id of ids){
  n++;const tag=`${chapter}/${goal}/${id}`;
  // 1. Tap: press and release at once, then touch nothing.
  let s=setup(chapter,goal,id);const before=$('prompt').textContent;
  fxCalls.length=0;E.down();E.up();const started=!!P.busy,fxStart=fxCalls.join('+');
  const tap=run(s,s.hold*1.5+1);if(tap.end==='done')tapDone++;
  // 2. Held: E stays down for the whole time.
  s=setup(chapter,goal,id);E.down();const held=run(s,s.hold*1.5+1);E.up();
  // 3. Tap, then strafe for the whole hold while keeping the crosshair on the spot (aim re-set each frame,
  //    as a player tracking with the mouse would).
  //    Both strafe directions are tried; the one that gets furthest is reported.
  let walk=null;
  for(const d of ['A','D']){
   s=setup(chapter,goal,id);E.down();E.up();move.start(d);
   const w=run(s,s.hold*1.5+1,()=>{P.yaw=aimYaw(s.o);P.pitch=aimPitch(s.o)});move.stop(d);w.dir=d;
   if(!walk||(w.end==='done')>(walk.end==='done')||((w.end==='done')===(walk.end==='done')&&w.path>walk.path))walk=w;
  }
  if(walk.end==='done')walkDone++;
  {s=setup(chapter,goal,id);E.down();move.start('D');const hw=run(s,s.hold*1.5+1);move.stop('D');E.up();
   T(hw.end==='cancel'&&hw.path<.4,`${tag}: walking with E held cancels within 0.4 m`,show(hw))}
  log(`${tag} hold ${s.hold} s: tap+release -> ${show(tap)} | E held -> ${show(held)} | tap then strafe ${walk.dir}, tracking -> ${show(walk)}`);
  T(started&&tap.end!=='done',`${tag}: releasing E stops the action`,`tap ${show(tap)}; busy after the tap=${started}`);
  T(held.end==='done'&&Math.abs(held.t-s.hold)<.2,`${tag}: holding E for the hold time completes it`,show(held));
  T(walk.end!=='done'||walk.path<.5,`${tag}: walking away cancels the action`,show(walk));
  if(id!==ids[0])continue;
  // ---- one spot per goal: what the player sees, and everything that might cancel ----
  log(`   sees: before "${before}" -> during ${tap.prompts.slice(0,3).map(p=>'"'+p+'"').join(' , ')} … (${tap.prompts.length} prompt states) ; sound at the tap: ${fxStart||'-'} ; in the finishing frame: ${tap.fx||'-'} ; then msg "${tap.msg||''}"`);
  const r={};
  s=setup(chapter,goal,id);E.down();E.up();move.start('D');r.strafe=run(s,s.hold*1.5+1);move.stop('D');
  s=setup(chapter,goal,id);E.down();E.up();move.start('S');r.back=run(s,s.hold*1.5+1);move.stop('S');
  s=setup(chapter,goal,id);E.down();E.up();move.start('W');r.fwd=run(s,s.hold*1.5+1);move.stop('W');
  s=setup(chapter,goal,id);E.down();E.up();run(s,.5);const turned=turn(1.2);r.look=run(s,s.hold*1.5+1);
  s=setup(chapter,goal,id);E.down();E.up();run(s,.5);const left0=P.busy?.left;E.down();E.up();const left1=P.busy?.left;r.again=run(s,s.hold*1.5+1);
  s=setup(chapter,goal,id);E.down();E.up();run(s,.3);button('Space');const air=P.airTime>0;r.jump=run(s,s.hold*1.5+1);
  s=setup(chapter,goal,id);E.down();E.up();run(s,.3);button('KeyC');const crouched=P.crouch;r.crouch=run(s,s.hold*1.5+1);if(P.crouch)button('KeyC');
  s=setup(chapter,goal,id);E.down();E.up();run(s,.3);button('KeyF');r.nv=run(s,s.hold*1.5+1);
  log(`   strafe (no re-aim) -> ${show(r.strafe)} | walk back -> ${show(r.back)} | walk forward -> ${show(r.fwd)}`);
  log(`   look away ${turned.toFixed(2)} rad -> ${show(r.look)} msg "${r.look.msg||''}" | E again mid-hold (left ${left0?.toFixed(2)} -> ${left1?.toFixed(2)}) -> ${show(r.again)} | jump (airborne=${air}) -> ${show(r.jump)} | crouch (${crouched}) -> ${show(r.crouch)} | NV toggle -> ${show(r.nv)}`);
  T(r.look.end==='cancel'&&Math.abs(turned)>1,`${tag}: looking away cancels (kept behaviour)`,show(r.look)+' after a real '+(TOUCH?'look-drag':'mouse-drag')+' of '+turned.toFixed(2)+' rad');
 }
 log(`SUMMARY ${TOUCH?'touch':'desktop'}: tap-and-release completed ${tapDone}/${n} hold spots; strafing the whole hold while tracking the spot completed ${walkDone}/${n}`);
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
