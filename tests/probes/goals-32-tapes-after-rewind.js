// Finding 32: a tape found and then lost to a Rewind still counts as saved.
// Real pick-ups (E at the tape), a real death, the real Rewind button, the real chapter menu.
// Assertions state the wanted behaviour: after a Rewind the tapes the run holds and the tapes in the save
// are the same set, and the ending agrees with the save. Either fix (keep tapes across Rewind, or save only
// when a chapter is completed) makes them pass.
// Run: tests/probe.sh goals-32-tapes-after-rewind   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
// A chapter from the menu: with a run saved it takes a second press.
const pick=id=>{const b=[...$('chapterList').querySelectorAll('button')][chapterIndex(id)];if(savedRun())b.click();b.click()};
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
 const saved=()=>stored('tapes',[]).slice().sort().join(',');
 const held=()=>P.tapes.slice().sort().join(',');
 const hud=()=>($('obj').textContent.match(/\d+\/\d+\s*$/)||$('obj').textContent.match(/Cintas[^\d]*(\d+\/\d+)/)||[''])[0];
 // --- A: one tape in Chapter 3, then death
 try{localStorage.removeItem('the-scarecrow.tapes')}catch(e){}
 P.tapes=[];startChapter(chapterIndex('house'));skipScenes();calm();
 const tape=inter.find(o=>o.kind==='tape');if(!tape||!useItem(tape))throw Error('no tape to take in house');
 const a0={held:held(),saved:saved()};
 rewind();
 const again=inter.find(o=>o.kind==='tape'&&o.id===tape.id);
 ok(held()===saved(),'ch3: after a Rewind the run and the save hold the same tapes',
  `after pick-up: run [${a0.held}] save [${a0.saved}]; after death + Rewind: run [${held()}] save [${saved()}]; objective shows "${$('obj').textContent.match(/Cintas[^·]*/)?.[0]?.trim()}"; the tape is back in the world: ${!!again?.on}`);
 // The pause log reads the run, the chapter menu reads the save.
 press('Escape');const logCount=$('tapeCount').textContent;press('Escape');tick();
 store('chapter',chapterIndex('house'));showChapters();$('chapters').onclick();
 pick('house');skipScenes();
 ok(logCount===P.tapes.length+'/'+STORY.tapes.length,'ch3: the pause log before leaving and the chapter menu afterwards show the same tape count',
  `pause log after the Rewind showed ${logCount}; starting the same chapter from the chapter menu gives ${P.tapes.length}/${STORY.tapes.length} (run [${held()}])`);
 if(chapterMenu.open)chapterMenu.close();
 // --- B: the fifth tape, found in Chapter 5 and lost to a death, never picked up again
 store('tapes',[0,1,2,3]);loadTapes();   // as the boot line loads it (T1 change 5)
 store('chapter',chapterIndex('wings'));showChapters();$('chapters').onclick();
 pick('wings');skipScenes();calm();if(chapterMenu.open)chapterMenu.close();
 const b0=held();
 const fifth=inter.find(o=>o.kind==='tape');if(!fifth||!useItem(fifth))throw Error('no tape to take in wings');
 const b1={held:held(),saved:saved()};
 rewind();
 const b2={held:held(),saved:saved()};
 // Finish the campaign without touching the tape again; note every cutscene that plays.
 const scenes=[];
 for(let step=0;step<300&&$('win').classList.contains('hide');step++){
  for(let n=0;cut&&n<20;n++){if(scenes.at(-1)!==cut.name)scenes.push(cut.name);press('Space')}
  if(!$('win').classList.contains('hide'))break;
  const g=current();if(!g){tick();continue}
  playGoal(g);
 }
 const truth=scenes.includes('truth'),allSaved=stored('tapes',[]).length===STORY.tapes.length;
 ok(truth===allSaved,'the secret ending agrees with the save',
  `menu start with run [${b0}]; fifth tape taken: run [${b1.held}] save [${b1.saved}]; after death + Rewind: run [${b2.held}] save [${b2.saved}]; ending scenes: ${scenes.slice(-3).join(' > ')}; truth ending played=${truth}; save holds ${stored('tapes',[]).length}/5; win screen "${$('winT').textContent}", truth line hidden=${$('winTruth').hidden}`);
 $('win').classList.add('hide');
 // Straight afterwards the chapter menu hands all five back.
 $('chapters').onclick();pick('bell');skipScenes();if(chapterMenu.open)chapterMenu.close();
 log(`INFO chapter menu right after that ending starts Chapter 7 with ${P.tapes.length}/5 tapes (from the save)`);
 // --- C (design note): Play starts a run with no tapes but never clears the save
 if(savedRun())$('go').click();$('go').click();skipScenes();
 log(`INFO "Play" starts a new run with run [${held()}] while the save still holds [${saved()}]`);
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
