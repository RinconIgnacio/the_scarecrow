// NEW-2: "reach" goals are a flat distance check, so they fire through walls.
// For every reach goal: play to it, list the walkable cells inside its radius from which a wall stands between
// the player and the goal spot (the game's own blocked() test; on the farm also "not in the same building"),
// then really stand on the farthest such cell and tick. The goal SHOULD not complete from behind a wall.
// Run: tests/probe.sh goals-NEW5-reach-through-walls   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const cx=i=>(i%navSize-navMid)/2,cz=i=>(Math.floor(i/navSize)-navMid)/2;
 let through=0,total=0;
 for(const c of CAMPAIGN)for(const g of c.goals.filter(g=>g.kind==='reach')){
  playTo(c.id,g.id);calm();
  const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point],r=g.r||p.r||2,room=bAt(p);
  let cells=0,behind=[],clear=[];
  for(let dz=-Math.ceil(r*2);dz<=r*2;dz++)for(let dx=-Math.ceil(r*2);dx<=r*2;dx++){
   const x=Math.round(p.x*2)/2+dx/2,z=Math.round(p.z*2)/2+dz/2,d=Math.hypot(x-p.x,z-p.z);
   if(d>=r-.05||walls[cellIndex(x,z)])continue;cells++;
   const wall=blocked(x+.01,z+.01,p.x,p.z)&&(!Z.farm||bAt({x,z})!==room);
   if(wall)behind.push({x,z,d});else if(!blocked(x,z,p.x,p.z))clear.push({x,z,d});
  }
  total++;
  // The goal still completes from the clear cell nearest the spot.
  const completesClear=()=>{clear.sort((a,b)=>a.d-b.d);const s=clear[0];if(!s)return ok(false,`ch${c.chapter} ${c.id}/${g.id}: has a clear cell in range`,'none');
   P.hidden=null;P.pos.set(s.x,0,s.z);tick(2);if(g.scene&&cut?.name===g.scene)skipScenes();const fired=chap()!==c||goalDone(g);
   ok(fired,`ch${c.chapter} ${c.id}/${g.id} "${g.text}": still completes from a clear cell inside its radius`,`stood at (${s.x},${s.z}), ${s.d.toFixed(1)} m from the spot: completed=${fired}`);skipScenes()};
  if(!behind.length){log(`ok   ch${c.chapter} ${c.id}/${g.id} r=${r} at (${p.x},${p.z})${room?' inside '+room.name:''}: all ${cells} walkable cells in range have a clear line to the spot`);completesClear();continue}
  behind.sort((a,b)=>b.d-a.d);const s=behind[0];
  P.hidden=null;P.pos.set(s.x,0,s.z);const before=current().id;tick(2);
  const fired=chap()!==c||goalDone(g)||!!g.scene&&cut?.name===g.scene;if(fired)through++;
  ok(!fired,`ch${c.chapter} ${c.id}/${g.id} "${g.text}": does not complete from behind a wall`,
   `r=${r} m around (${p.x},${p.z})${room?' inside '+room.name:''}; ${behind.length} of ${cells} walkable cells in range are behind a wall; stood at (${s.x},${s.z})${Z.farm?(bAt(s)?' inside '+bAt(s).name:' outdoors'):''}, ${s.d.toFixed(1)} m away with a wall between: goal '${before}' completed=${fired}`);
  skipScenes();
  if(!fired)completesClear();
 }
 log(`INFO ${through} of ${total} reach goals complete with a wall between the player and the spot`);
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
