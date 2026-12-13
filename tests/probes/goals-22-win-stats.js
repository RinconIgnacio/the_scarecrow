// Finding 22: the win screen's numbers are wrong.
//  (a) the play clock (campaignT) is never reset, so "Play again" adds the new run on top of the old one;
//  (b) the evidence figure shows only the last chapter's recordings over a fixed "/3".
// The probe plays the whole campaign twice through the real handlers (Play, then Play again), films every
// wall mark with the real camera controls (Z zoom + F night vision, 1.65 s on target) and reads the win screen.
// Run: tests/probe.sh goals-22-win-stats   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const winText=()=>$('winT').textContent;
 const parse=()=>{const m=winText().match(/(\d+)\/(\d+) · \D*(\d+)\/(\d+) · (\d+):(\d+)/);return m&&{ev:+m[1],evMax:+m[2],tapes:+m[3],tapeMax:+m[4],secs:+m[5]*60+ +m[6]}};
 // Film every mark of the current zone: stand in front, raise the camera, zoom, night vision, hold.
 function film(){
  let n=0;calm();if(!P.zoom)press('KeyZ');if(!P.nv)press('KeyF');
  P.pitch=-1.3;tick(2);   // one look at the floor first, as any player has had before finding a mark
  for(const mark of marks){
   if(mark.done)continue;const at=mark.mesh.position,yaw=mark.mesh.rotation.y;
   for(const d of [3,2,1.3]){
    P.hidden=null;P.pos.set(at.x+Math.sin(yaw)*d,0,at.z+Math.cos(yaw)*d);collide(P.pos,.35);
    const h=Math.hypot(P.pos.x-at.x,P.pos.z-at.z);P.yaw=Math.atan2(P.pos.x-at.x,P.pos.z-at.z);P.pitch=Math.atan2(at.y-1.62,h);
    for(let k=0;k<70&&!mark.done;k++){calm();tick()}
    if(mark.done){n++;break}
   }
  }
  if(P.nv)press('KeyF');if(P.zoom)press('KeyZ');return n;
 }
 function campaign(onChapter){
  const seen=[];
  for(let step=0;step<300&&$('win').classList.contains('hide');step++){
   skipScenes();if(!$('win').classList.contains('hide'))break;
   const c=chap(),g=current();
   if(!seen.includes(c.id)){seen.push(c.id);onChapter?.(c)}
   if(!g){tick();continue}
   playGoal(g);
  }
  if($('win').classList.contains('hide'))throw Error('campaign did not reach the win screen; stopped in '+chap().id+' at '+current()?.id);
  return seen;
 }
 try{localStorage.removeItem('the-scarecrow.tapes')}catch(e){}
 const totalMarks=Object.values(zones).reduce((n,z)=>n+z.marks.length,0);
 // ---- run 1: film each zone's marks once (crypt in ch2, farm in ch4, station in ch6), then again where the game lets you
 const filmed={},refilmed={};let distinct=0;
 $('go').click();const startT1=campaignT;
 campaign(c=>{
  if(['drain','harvest','station'].includes(c.id)){filmed[c.id]=film();distinct+=filmed[c.id]}
  if(c.id==='wings')refilmed[c.id]=film();   // the same three farm marks, one chapter later
 });
 const T1=campaignT-startT1,w1=parse();
 log(`INFO run 1: filmed ${JSON.stringify(filmed)} = ${distinct} of the ${totalMarks} marks in the game; win screen "${winText()}"; real play clock ${T1.toFixed(0)}s`);
 ok(w1.ev===distinct,'win screen counts the evidence recorded during the campaign',`recorded ${distinct} distinct marks, win screen shows ${w1.ev}`);
 ok(w1.evMax===totalMarks,'win screen evidence total equals the marks that exist',`marks in the game: farm ${zones.farm.marks.length} + crypt ${zones.crypt.marks.length} + station ${zones.station.marks.length} = ${totalMarks}; win screen shows /${w1.evMax}`);
 ok(!refilmed.wings,'a mark filmed in one chapter is not offered again in the next (a campaign total must not double count)',`the 3 farm marks filmed in ch4 could be filmed again in ch5: ${refilmed.wings} recorded, each +25% battery`);
 ok(Math.abs(w1.secs-Math.floor(T1))<=1,'first win shows the run\'s play time',`clock ${T1.toFixed(0)}s, shown ${w1.secs}s`);
 // ---- run 2: Play again
 $('again').click();const startT2=campaignT;
 ok(startT2<1,'Play again starts the play clock at zero',`campaignT is ${startT2.toFixed(1)}s on the first frame of the second run`);
 // In the last chapter alone the best possible figure is whatever the station's marks allow.
 let last=0;campaign(c=>{if(c.id==='bell')last=film()});
 const T2=campaignT-startT2,w2=parse();
 ok(Math.abs(w2.secs-Math.floor(T2))<=1,'second win shows the second run\'s play time',`second run lasted ${T2.toFixed(0)}s of play, win screen shows ${w2.secs}s (${winText()}); first run was ${T1.toFixed(0)}s`);
 log(`INFO run 2 filmed only in the last chapter: ${last} of the station's ${zones.station.marks.length} marks could be recorded, win screen shows ${w2.ev}/${w2.evMax} (the figure is P.recordings of the last chapter over a fixed 3)`);
 $('win').classList.add('hide');
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
