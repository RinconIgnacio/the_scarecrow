// Finding 1: no checkpoints inside a chapter. Death or a reload replays the whole chapter.
// For every chapter: play to the LAST goal through the real handlers, let the creature kill the player
// (real contact kill), wait for the game-over screen, click Rewind, and see which goal comes back.
// Each assertion states what the game SHOULD do, so it fails today and passes once checkpoints exist.
// Run: tests/probe.sh goals-1-no-checkpoint   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const keys=()=>Object.keys(localStorage).filter(k=>k.startsWith('the-scarecrow.')).sort();
 const progress=()=>JSON.stringify(['chapter','tapes','checkpoint','save','goal','progress'].map(k=>localStorage.getItem('the-scarecrow.'+k)))+'|'+keys().filter(k=>!/\.(fov|language|brightness|grain|showObjectives|resolution|steady|volume|invert|shadows|reticle|musicVolume|sensitivity)$/.test(k)).map(k=>k+'='+localStorage.getItem(k)).join(';');
 try{localStorage.removeItem('the-scarecrow.chapter');localStorage.removeItem('the-scarecrow.tapes');localStorage.removeItem('the-scarecrow.run')}catch(e){}
 P.tapes=[];
 let lostTimers=0,lostGoals=0;
 for(const c of CAMPAIGN){
  const last=c.goals.at(-1),n=c.goals.length;
  playTo(c.id,last.id);
  const at=c.goals.indexOf(current()),got=Object.keys(P.got).length+(P.unlocked?1:0),doneN=Object.keys(P.done).length,simT=S.t;
  const timers=c.goals.slice(0,at).reduce((t,g)=>t+(g.seconds||0)+(g.hold||0)*(g.ids?g.ids.length:1),0);
  rewind();
  const back=c.goals.indexOf(current());
  lostTimers+=timers;lostGoals+=at;
  ok(chap().id===c.id&&back>=at-1,`ch${c.chapter} ${c.id}: Rewind after dying at the last goal resumes inside the chapter`,
   `died at goal ${at+1}/${n} '${last.id}' with ${doneN} goals done, ${got} items held, ${timers}s of fixed timers behind; Rewind put the player at goal ${back+1}/${n} '${current()?.id}', done=${Object.keys(P.done).length}, got=${Object.keys(P.got).length}`);
 }
 log(`INFO totals over the 7 chapters: a death at each last goal throws away ${lostGoals} finished goals and ${lostTimers}s of wait/survive/hold timers (walking not counted)`);
 // The audit's own example: Chapter 6, 14 goals, death at 'generator'.
 const g=playTo('station','generator');
 const before={i:chap().goals.indexOf(g),got:Object.keys(P.got).sort().join(','),done:Object.keys(P.done).length,power:zones.station.lights.filter(l=>l.userData.power&&l.intensity>0).length};
 rewind();
 ok(chap().goals.indexOf(current())>=before.i-1,'station: Rewind at the final generator pull returns to that part of the chapter',
  `before: goal ${before.i+1}/14 'generator', P.got={${before.got}}, ${before.done} goals done, station lights on=${before.power}; after Rewind: goal ${chap().goals.indexOf(current())+1}/14 '${current().id}', P.got={${Object.keys(P.got).join(',')}}, lights on=${zones.station.lights.filter(l=>l.userData.power&&l.intensity>0).length}`);
 // Reload: the only thing that survives a closed tab is localStorage. Play 9 goals into Chapter 6 and compare.
 startChapter(chapterIndex('station'));skipScenes();
 const s0=progress();
 playTo('station','breaker');
 const s1=progress();
 ok(s0!==s1,'station: reaching goal 10/14 writes progress to storage (something a reload could resume from)',
  `storage before the chapter: ${s0} ; after 9 goals: ${s1} ; all keys: ${keys().map(k=>k.replace('the-scarecrow.','')).join(',')}`);
 // What the title screen offers after a reload: Play (prologue) or the chapter menu. Use the real menu.
 const furthest=stored('chapter',0);
 store('chapter',chapterIndex('station'));showChapters();$('chapters').onclick();
 const btn=[...$('chapterList').querySelectorAll('button')][chapterIndex('station')];btn.click();skipScenes();tick(2);
 ok(chap().id==='station'&&chap().goals.indexOf(current())>=8,'station: after a reload the chapter menu (or a Continue) resumes at the goal reached',
  `chapter menu started '${chap().id}' at goal ${chap().goals.indexOf(current())+1}/14 '${current().id}'; stored chapter before the test was ${furthest}`);
 if(chapterMenu.open)chapterMenu.close();
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
