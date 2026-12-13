// Finding 10: "hide" survive goals are plain timers; hiding is never required.
// For each of the 7 survive goals: play to it through the real handlers, stand unhidden and upright in the
// open, let most of the timer run, then put the creature in sight of the player in its real 'hunt' state for
// the last seconds. The assertions say what SHOULD happen (the timer waits while it sees and chases you),
// so they fail today. Two more blocks replay each goal 5 times with the creature exactly as the game woke
// it: once standing still where the goal began, once standing in the open somewhere else. Neither hides.
// Run: tests/probe.sh goals-10-survive-timers   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const seen=new Uint8Array(navCount),q=new Int32Array(navCount);
 function connected(a,b){
  seen.fill(0);const s=walkableCell(V3([a.x,0,a.z])),e=walkableCell(V3([b.x,0,b.z]));let h=0,t=1;q[0]=s;seen[s]=1;
  while(h<t){const n=q[h++];if(n===e)return true;for(const d of [1,-1,navSize,-navSize]){const m=n+d;if(m>=0&&m<navCount&&!walls[m]&&!seen[m]){seen[m]=1;q[t++]=m}}}
  return false;
 }
 // The farthest walkable spot from which the creature, facing the player, really sees her (the game's own sees()).
 // Along the road first (north, south), so on the farm it has a straight run and keeps her in sight.
 function seeingSpot(){
  for(const d of [26,22,18,14,11,9,7,5.5])for(let k=0;k<24;k++){
   const a=Math.PI/2+(k%2?-1:1)*Math.ceil(k/2)*Math.PI/12,x=P.pos.x+Math.cos(a)*d,z=P.pos.z+Math.sin(a)*d,cell=cellIndex(x,z);
   if(Math.abs(x)>108||Math.abs(z)>108||walls[cell])continue;
   Object.assign(C,{state:'hunt',fly:false,y:0});C.g.visible=true;C.pos.set(x,0,z);C.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);
   if(sees()&&connected({x,z},P.pos))return {x,z,d};
  }
  return null;
 }
 const where=()=>`${Z.id} (${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}) ${Z.farm?(bAt(P.pos)?'inside '+bAt(P.pos).name:inCorn(P.pos)?'in corn':'open ground'):Z.id==='crypt'?'tunnel':'station'} hidden=${!!P.hidden} crouch=${P.crouch}`;
 const dist=()=>Math.hypot(C.pos.x-P.pos.x,C.pos.z-P.pos.z);
 // [chapter, goal, open spot for the chase test (null = where the goal begins), spot for the "somewhere else" run]
 const GOALS=[['drain','hide',null,[0,-22]],['house','siege',[-32,41],[.4,75]],['harvest','lie',[.4,60],[.4,60]],['wings','hide',[.4,50],[.4,75]],
  ['station','dark',null,[-30,1]],['station','noise',null,[-4.5,-9.5]],['bell','street',null,[14,-12]]];
 for(const [cid,gid,open] of GOALS){
  const g=playTo(cid,gid),c=chap();
  if(open)P.pos.set(open[0],0,open[1]);
  P.hidden=null;P.crouch=false;
  const spot=seeingSpot();calm();
  if(!spot){ok(false,`ch${c.chapter} ${cid}/${gid}: probe could set up a chase`,`no spot from which the creature sees the player at ${where()}`);continue}
  const W=clamp((spot.d-2.5)/5.6,.4,3);
  for(let n=0;n<g.seconds*30+60&&goalT<g.seconds-W&&current()===g&&!P.dead;n++){calm();tick()}
  if(current()!==g||P.dead)throw Error(cid+'/'+gid+' ended during the quiet part');
  const t0=goalT,text=$('obj').textContent.replace(/Cintas.*$/,''),at=where();
  Object.assign(C,{state:'hunt',fly:false,y:0,lost:0,aware:1,sawHide:false,approach:null,check:null});C.g.visible=true;
  C.pos.set(spot.x,0,spot.z);C.yaw=Math.atan2(P.pos.x-spot.x,P.pos.z-spot.z);C.last.copy(P.pos);
  let frames=0,chased=0,gain=0,end='';
  for(let n=0;n<(W+1)*30&&current()===g&&chap()===c&&!P.dead;n++){
   const before=goalT,s=C.state==='hunt'&&sees();tick();frames++;
   if(s){chased++;gain+=current()===g&&chap()===c?goalT-before:1/30}
   end=`'${C.state}' ${dist().toFixed(1)} m away`;
  }
  const completed=chap()!==c||goalDone(g);
  ok(gain<.1,`ch${c.chapter} ${cid}/${gid} (${g.seconds}s "${g.text}"): the timer waits while the creature sees and chases the player`,
   `timer was ${t0.toFixed(1)}s and gained +${gain.toFixed(2)}s during ${chased} frames in which it was in 'hunt' with sees()=true (${frames} frames run); creature started ${spot.d} m away`);
  ok(!completed,`ch${c.chapter} ${cid}/${gid}: the goal does not complete while the player stands unhidden and is being chased`,
   `completed=${completed} dead=${P.dead}; player at ${at}; creature at the last frame ${end}; objective was "${text}"; then ${chap()===c?"goal '"+current()?.id+"'":"chapter '"+chap().id+"' started"}`);
  skipScenes();
 }
 // No hiding at all, with the creature exactly as the game woke it for the goal.
 for(const [label,move] of [['standing still where the goal began',false],['standing in the open somewhere else (placed there as the goal begins)',true]]){
  log('');log(`INFO never hiding, never crouching, ${label}: 5 seeded runs per goal`);
  for(const [cid,gid,,away] of GOALS){
   const out=[];let okN=0,first='',spotText='';
   for(let trial=0;trial<5;trial++){
    seed=7000+trial*131;const g=playTo(cid,gid),c=chap();P.hidden=null;P.crouch=false;
    const from=P.pos.clone();if(move)P.pos.set(away[0],0,away[1]);
    if(!trial){first=`creature at goal start: ${C.state} ${dist().toFixed(0)} m from the player`;spotText=where()+(move?`, ${from.distanceTo(P.pos).toFixed(0)} m from where the goal began`:'')}
    let hunt=0,min=1e9,t=0;
    for(let n=0;n<g.seconds*30+5&&current()===g&&chap()===c&&!P.dead;n++){tick();t+=1/30;if(C.state==='hunt')hunt++;min=Math.min(min,dist())}
    const done=!P.dead&&(chap()!==c||goalDone(g));if(done)okN++;
    out.push(P.dead?`died ${t.toFixed(0)}s in`:done?`completed (closest ${min.toFixed(0)} m, hunted ${(hunt/30).toFixed(0)}s)`:'neither');
    skipScenes();
   }
   log(` ${cid}/${gid}: completed ${okN}/5 :: ${out.join(' | ')} :: ${first}; player ${spotText}`);
  }
 }
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
