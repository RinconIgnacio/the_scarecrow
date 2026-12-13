// Finding 31: losing focus during a chain of cutscenes is forgotten.
// A real window 'blur' event (the game's own pauseGame handler) is sent while a scene plays; the scenes are
// then left to play out frame by frame (nobody presses Skip). When control comes back the game SHOULD be
// paused. Cases: each scene of the 3-scene Chapter 1 intro, a single-scene intro (control), an outro that is
// followed by the next chapter's intro (ch5 -> ch6), and an outro with no intro after it (ch1 -> ch2, control).
// Run: tests/probe.sh goals-31-blur-during-intro   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const blur=()=>window.dispatchEvent(new Event('blur'));
 const paused=()=>!S.running&&!$('pause').classList.contains('hide');
 const unpause=()=>{$('pause').classList.add('hide');S.running=true};
 const playOut=()=>{let n=0;for(;cut&&n<6000;n++)tick();return n};
 function report(name,scene,expectNote){
  const frames=playOut(),was=paused(),t0=S.t;
  // If it was not paused, the game keeps running with nobody at the keyboard.
  if(!was)tick(300);
  ok(was,name,`blur sent during '${scene}'; scenes then ran ${frames} frames (${(frames/30).toFixed(1)}s) to the end; when control returned: paused=${was}, S.running=${S.running}, away flag=${away}${was?'':`; the game then ran on unattended: play clock ${t0.toFixed(1)} -> ${S.t.toFixed(1)}s in 300 frames, chapter '${chap().id}', goal '${current()?.id}'`}${expectNote||''}`);
  if(paused())unpause();
 }
 // Chapter 1 intro: prologue, chapelSighting, ditch. Blur one second into each scene in turn.
 const intro=[].concat(CAMPAIGN[0].intro);
 for(const [k,name] of intro.entries()){
  if(savedRun())$('go').click();$('go').click();   // with a run saved, Play takes a second press
  for(let n=0;n<4000&&cut?.name!==name;n++)tick();
  if(cut?.name!==name)throw Error('never reached scene '+name);
  tick(30);blur();
  report(`ch1 intro, focus lost in scene ${k+1}/${intro.length} '${name}': paused when the intro ends`,name,k===intro.length-1?' (last scene: nothing clears the flag)':'');
 }
 // Control: single-scene intro (Chapter 4).
 startChapter(chapterIndex('harvest'),'start');if(cut?.name!=='intro')throw Error('harvest intro did not start');
 tick(30);blur();report(`ch4 single-scene intro: paused when the intro ends`,'intro');
 // Outro followed by the next chapter's intro: ch5 'roof' then ch6 'cruiser'.
 {const g=playTo('wings','truck');playGoal(g);if(cut?.name!=='roof')throw Error('roof outro did not start, cut='+cut?.name);
  tick(30);blur();report(`ch5 outro 'roof' + ch6 intro 'cruiser', focus lost in the outro: paused when play resumes`,'roof')}
 // Control: outro with no intro after it: ch1 'fall' then ch2 starts directly.
 {const g=playTo('chapel','look');playGoal(g);if(cut?.name!=='fall')throw Error('fall outro did not start, cut='+cut?.name);
  tick(30);blur();report(`ch1 outro 'fall', no intro after it: paused when play resumes`,'fall')}
 // The player's own Skip presses do not help: pressing Space through the remaining scenes also drops the pause.
 if(savedRun())$('go').click();$('go').click();tick(30);blur();skipScenes();
 ok(paused(),'ch1 intro, focus lost in scene 1 then every scene skipped with Space: paused when the intro ends',`paused=${paused()} S.running=${S.running}`);
 if(paused())unpause();
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
