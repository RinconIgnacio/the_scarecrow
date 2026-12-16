// NEW-1: can every wall mark ("evidence") actually be filmed?
// For each zone's marks: count the walkable cells within the 13 m recording range from which the game's own
// line-of-sight test (blocked()) reaches the mark, then film it from the best cell with the real camera
// controls (Z, F, 1.65 s on target). A mark with no such cell can never be recorded.
// Run: tests/probe.sh goals-NEW1-unfilmable-mark   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 let all=0,good=0;
 for(const [cid,zone] of [['harvest','farm'],['drain','crypt'],['station','station']]){
  if(cid==='drain')playTo('drain','larder');else startChapter(chapterIndex(cid));
  skipScenes();calm();tick(2);
  for(const [i,mark] of marks.entries()){
   if(mark===pocket){playTo('drain','jacket');skipScenes();calm()}
   const at=mark.mesh.position;let cells=0,clear=0,best=null,bd=1e9;
   for(let dz=-24;dz<=24;dz++)for(let dx=-24;dx<=24;dx++){
    const x=at.x+dx/2+.01,z=at.z+dz/2+.01,d=Math.hypot(x-at.x,z-at.z);
    if(d>12||d<.6||walls[cellIndex(x,z)])continue;cells++;
    if(blocked(x,z,at.x,at.z))continue;clear++;if(Math.abs(d-2.5)<bd){bd=Math.abs(d-2.5);best={x,z}}
   }
   // which collider contains the mark's own position?
   const inside=cols.filter(c=>!c.low&&at.x>=c.x0&&at.x<=c.x1&&at.z>=c.z0&&at.z<=c.z1).map(c=>`x ${c.x0}..${c.x1}, z ${c.z0}..${c.z1}`);
   let filmed=false;
   if(!P.zoom)press('KeyZ');if(!P.nv)press('KeyF');P.pitch=-1.3;tick(2);
   const spot=best||{x:at.x+Math.sin(mark.mesh.rotation.y)*2.5+.01,z:at.z+Math.cos(mark.mesh.rotation.y)*2.5+.01};
   P.pos.set(spot.x,0,spot.z);const h=Math.hypot(P.pos.x-at.x,P.pos.z-at.z);P.yaw=Math.atan2(P.pos.x-at.x,P.pos.z-at.z);P.pitch=Math.atan2(at.y-1.62,h);
   let hint='';for(let k=0;k<70&&!mark.done;k++){calm();tick();hint=$('finder').textContent||hint}
   filmed=!!mark.done;if(P.nv)press('KeyF');if(P.zoom)press('KeyZ');
   all++;if(filmed)good++;
   ok(filmed,`${zone} mark ${i+1} at (${at.x}, ${at.y}, ${at.z}) can be filmed`,
    `${clear} of ${cells} walkable cells within 12 m have line of sight; filmed from (${spot.x.toFixed(1)},${spot.z.toFixed(1)}): ${filmed}; viewfinder "${hint}"${inside.length?'; the mark sits inside a wall collider: '+inside.join(' / '):''}`);
  }
 }
 // The jacket points to the first crypt mark. Its note survives checkpoint
 // restore without becoming a sixth tape or making powered optics mandatory.
 startChapter(chapterIndex('drain'));skipScenes();calm();tick(2);
 const count=P.tapes.length;
 cpRestore(cpSnap());showLog();
 ok(marks[0].done&&$('log').textContent.includes(marks[0].clue)&&P.tapes.length===count,
    'crypt thread clue persists on rewind without a tape', $('tapeCount').textContent);
 for(let step=0;step<20&&chap().id==='drain';step++){
  P.bat=0;setNV(false);calm();
  const g=current();if(!g)break;
  playGoal(g);skipScenes()
 }
 ok(chap().id==='house','crypt can be completed without camera power',chap().id);
 log(`INFO ${good} of ${all} marks can be recorded`);
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
