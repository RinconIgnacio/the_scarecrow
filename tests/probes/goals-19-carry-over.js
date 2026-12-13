// Finding 19: bottles and battery reset at every chapter boundary, also the seamless ones.
// For each of the 6 boundaries: start the chapter, pick up real bottles and one real battery (E presses),
// play the chapter to its end through the real handlers, let the next chapter begin, and compare.
// Assertions say what the game SHOULD do (what you carry stays with you), so they fail today.
// Run: tests/probe.sh goals-19-carry-over   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const seamless={drain:'no cutscene between',station:'no cutscene between',house:'only the next chapter\'s intro between'};
 function stock(){
  calm();let n=0;for(const o of inter.filter(o=>o.kind==='bottle')){if(P.bottles>=3)break;if(useItem(o))n++}
  const b=inter.find(o=>o.kind==='bat'&&o.on);if(b)useItem(b);
 }
 function finishChapter(c){for(let n=0;n<40&&chap()===c&&current()&&!P.won;n++){playGoal(current());skipScenes()}}
 for(const c of CAMPAIGN.filter(c=>c.next)){
  P.tapes=[];startChapter(chapterIndex(c.id));skipScenes();stock();
  const before={bottles:P.bottles,bat:P.bat};
  finishChapter(c);tick(2);
  const after={bottles:P.bottles,bat:P.bat},tag=seamless[c.id]?` [${seamless[c.id]}]`:' [cutscene between]';
  if(chap().id!==c.next)throw Error(c.id+' did not lead to '+c.next);
  ok(after.bottles===before.bottles,`ch${c.chapter} ${c.id} -> ch${chap().chapter} ${c.next}${tag}: bottles carried`,`${before.bottles} before -> ${after.bottles} after`);
  ok(Math.abs(after.bat-before.bat)<.02,`ch${c.chapter} ${c.id} -> ch${chap().chapter} ${c.next}${tag}: battery carried`,`${Math.round(before.bat*100)}% before -> ${Math.round(after.bat*100)}% after`);
 }
 // The audit's example the other way round: a nearly flat battery is refilled for free between Chapter 6 and 7.
 playTo('station','generator');calm();
 press('KeyF');const nvOn=P.nv;for(let n=0;n<4000&&P.bat>.2;n++){calm();tick()}press('KeyF');
 const low=P.bat,g=current();playGoal(g);skipScenes();tick(2);
 ok(Math.abs(P.bat-low)<.02,'ch6 station -> ch7 bell [no cutscene between]: a drained battery stays drained',`night vision on=${nvOn}, drained to ${Math.round(low*100)}% by real use, ${Math.round(P.bat*100)}% one frame into '${chap().id}'`);
 // Rewind should give back what the chapter began with (true today because every chapter begins at 0 and 60%;
 // it has to stay true once bottles and battery carry over).
 const began={bottles:P.bottles,bat:P.bat};stock();const held={bottles:P.bottles,bat:P.bat};
 rewind();
 ok(P.bottles===tapeRun.cp.bottles&&Math.abs(P.bat-tapeRun.cp.bat)<.002,'ch7 bell: Rewind restores the bottles and battery held at the checkpoint',
  `began with ${began.bottles} bottles / ${Math.round(began.bat*100)}%, checkpoint ${tapeRun.cp.bottles} / ${Math.round(tapeRun.cp.bat*100)}%, held ${held.bottles} / ${Math.round(held.bat*100)}% at death, after Rewind ${P.bottles} / ${Math.round(P.bat*100)}%`);
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
