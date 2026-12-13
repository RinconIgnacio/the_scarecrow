// NEW: the camcorder clock restarts at every chapter. The HUD timestamp is 23:47:00 + S.t and reset() sets
// S.t=0 on every chapter start, so the found-footage clock jumps back at each boundary, including the two
// with no cutscene between (ch2 -> ch3, ch6 -> ch7). The clock SHOULD never run backwards inside one run.
// The last clock value of a chapter is sampled inside the game's own per-frame goal step, so it is the value
// of the final frame before the next chapter began.
// Run: tests/probe.sh goals-NEW3-tape-clock-restarts   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
{
// Shared harness (same stubs as tests/checks.js): frame() ticks at a fixed 1/30 s, nothing is drawn,
// Math.random is seeded so every run is the same. Input goes through the game's own handlers.
const lines=[];const log=t=>lines.push(t);
const ok=(pass,name,val)=>lines.push((pass?'PASS ':'FAIL ')+name+' :: '+val);
const realRaf=window.requestAnimationFrame,realRender=renderer.render,realDelta=clock.getDelta,realRandom=Math.random;
const savedStore={};for(const k of ['chapter','tapes','run'])savedStore[k]=localStorage.getItem('the-scarecrow.'+k);
let seed=20261212;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
// Stand next to an item, look at it, and press E through the real keydown handler (holds are waited out).
function useItem(o,hold=true){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
  const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
  tick(2);if(focus===o){press('KeyE');if(P.busy&&hold){const t=P.busy.left;tick(Math.ceil(t*30)+4)}return true}
 }
 return false
}
// Finish the current goal the way a player would: walk onto the spot, press E at the item, or wait it out.
function playGoal(g,quiet=true){
 if(quiet)calm();
 if(g.kind==='reach'){const t=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];P.pos.set(t.x,0,t.z);tick(2)}
 else if(g.kind==='wait'||g.kind==='survive'){const c=g.hide&&!P.crouch;if(c)press('KeyC');for(let n=Math.ceil(g.seconds*30)+3;n-->0&&!P.dead;){if(quiet)calm();tick()}if(c&&P.crouch)press('KeyC')}
 else if(g.kind==='collect'){for(const id of g.ids)if(!gotId(id)){if(quiet)calm();const o=inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);if(!o||!useItem(o))throw Error('cannot take '+id);skipScenes()}}
 else{const o=inter.find(o=>g.kind==='exit'?o.kind==='exit'&&(!g.item||o.id===g.item):o.id===(g.item||g.id));if(!o||!useItem(o))throw Error('cannot use '+g.id)}
 tick();
}
// Start a chapter from its beginning and play it until `goalId` is the current goal.
// Goals from `wildFrom` on are played without parking the creature.
function playTo(chapterId,goalId,wildFrom){
 startChapter(chapterIndex(chapterId));skipScenes();let wild=false;
 for(let n=0;n<40;n++){
  const g=current();if(!g)throw Error(chapterId+' ended before '+goalId);
  if(g.id===wildFrom)wild=true;
  if(g.id===goalId)return g;
  playGoal(g,!wild);skipScenes();
  if(P.dead)throw Error('died on the way to '+goalId+' at '+g.id);
 }
 throw Error('never reached '+goalId);
}
// The creature catches the player (its real contact kill), the game-over screen comes up, the player clicks Rewind.
function killPlayer(){
 P.hidden=null;Object.assign(C,{state:'hunt',fly:false,y:0,lost:0,sawHide:false,aware:1,approach:null});C.g.visible=true;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,-.7]]){C.pos.set(P.pos.x+dx,0,P.pos.z+dz);if(!blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z,true))break}
 C.last.copy(P.pos);for(let n=0;n<90&&!P.dead;n++)tick();
 if(!P.dead)throw Error('creature did not kill in '+chap().id);
 for(let n=0;n<400&&$('over').classList.contains('hide');n++)tick();
 if($('over').classList.contains('hide'))throw Error('no game-over screen');
}
function rewind(){killPlayer();$('retry').click();tick(2)}
const lang0=language.current;
function setup(){
 document.querySelector('[data-lang=es]').click();   // the probes read Spanish HUD text
 $('start').classList.add('hide');$('hud').hidden=false;$('over').classList.add('hide');$('win').classList.add('hide');
 S.started=S.running=true;
}
function restore(){
 try{document.querySelector('[data-lang='+lang0+']').click()}catch(e){}
 for(const k in savedStore)try{savedStore[k]==null?localStorage.removeItem('the-scarecrow.'+k):localStorage.setItem('the-scarecrow.'+k,savedStore[k])}catch(e){}
 Math.random=realRandom;renderer.render=realRender;clock.getDelta=realDelta;window.requestAnimationFrame=realRaf;S.running=false;
}
try{
 setup();
 const realStep=stepGoals,lastOf={};
 stepGoals=dt=>{lastOf[chap().id]={t:campaignT,counter:timecode(campaignT),chapter:chap().id};realStep(dt)};
 try{
 const wall=t=>{const gt=(23*3600+47*60+t)%86400;return [gt/3600|0,(gt%3600)/60|0,gt%60|0].map(n=>String(n).padStart(2,'0')).join(':')};
 P.tapes=[];$('go').click();
 const seen=[];let boundaries=0,back=0;
 for(let step=0;step<300&&$('win').classList.contains('hide');step++){
  skipScenes();if(!$('win').classList.contains('hide'))break;
  const c=chap(),g=current();
  if(!seen.includes(c.id)){
   seen.push(c.id);
   const prev=CAMPAIGN[chapterIndex(c.id)-1],prevEnd=prev&&lastOf[prev.id];
   if(prevEnd){
    calm();tick(31);boundaries++;const cutBetween=!!(prev.outro||c.intro);
    if(campaignT<prevEnd.t)back++;
    ok($('counter').textContent===timecode(campaignT),`ch${c.chapter} ${c.id}: one second in, the HUD counter reads the tape clock`,`counter ${$('counter').textContent}, tape clock ${timecode(campaignT)}`);
    ok(campaignT>=prevEnd.t,`ch${prev.chapter} ${prev.id} -> ch${c.chapter} ${c.id}${cutBetween?'':' [no cutscene between]'}: the tape clock does not run backwards`,
     `last frame of '${prevEnd.chapter}': clock ${wall(prevEnd.t)}, counter ${prevEnd.counter}; one second into '${c.id}' the HUD reads ${$('ts').textContent.slice(0,8)}, counter ${$('counter').textContent}`)}
  }
  if(!g){tick();continue}
  playGoal(g);
 }
 $('win').classList.add('hide');
 log(`INFO the clock jumped back at ${back} of ${boundaries} chapter boundaries; every chapter starts at 23:47:00`);
 // Rewind does the same inside a chapter.
 playTo('station','generator');calm();tick(31);const t0=$('ts').textContent.slice(0,8);rewind();tick(31);
 log(`INFO Rewind in Chapter 6: HUD clock ${t0} before the death, ${$('ts').textContent.slice(0,8)} one second after Rewind`);
 }finally{stepGoals=realStep}
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
