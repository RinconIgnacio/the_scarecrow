// Finding 8: items for later goals are live from chapter start; taking them early skips those goals' setup.
// For every chapter and every pick-up goal (obj, or collect made of pick-ups) this probe:
//  1. finds every earlier goal state from which the item can be WALKED to (nav grid, without stepping on the
//     current reach spot) and presses E at it there through the real handler;
//  2. then plays the rest of the chapter and records which goals never ran onGoal() and which lines never played.
// Assertions state the wanted behaviour: either the item cannot be taken early, or its goal's lines still play.
// Run: tests/probe.sh goals-8-early-items   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 const realOnGoal=onGoal,realSpeak=speak;let fired=[],spoken=[];
 onGoal=g=>{fired.push(g.id);realOnGoal(g)};
 speak=l=>{spoken.push(...[].concat(l));realSpeak(l)};
 try{
 const seen=new Uint8Array(navCount),q=new Int32Array(navCount);
 const cx=i=>(i%navSize-navMid)/2,cz=i=>(Math.floor(i/navSize)-navMid)/2;
 const discOf=g=>{if(g?.kind!=='reach')return null;const p=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];return {x:p.x,z:p.z,r:(g.r||p.r||2)+.3}};
 const inDisc=(d,x,z)=>d&&Math.hypot(x-d.x,z-d.z)<d.r;
 // Can the player walk from where she stands to within reach of the item without entering `disc`?
 function canWalk(o,disc){
  seen.fill(0);const s=walkableCell(P.pos);if(inDisc(disc,cx(s),cz(s)))return false;let h=0,t=1;q[0]=s;seen[s]=1;
  while(h<t){const n=q[h++];if(Math.hypot(cx(n)-o.pos.x,cz(n)-o.pos.z)<2.2&&!blocked(cx(n),cz(n),o.pos.x,o.pos.z))return true;
   for(const d of [1,-1,navSize,-navSize]){const m=n+d;if(m>=0&&m<navCount&&!walls[m]&&!seen[m]&&!inDisc(disc,cx(m),cz(m))){seen[m]=1;q[t++]=m}}}
  return false;
 }
 // E at the item from a standing spot outside `disc`.
 function take(o,disc){
  for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
   const a=k*Math.PI/4,x=o.pos.x+Math.sin(a)*r,z=o.pos.z+Math.cos(a)*r;if(inDisc(disc,x,z))continue;
   P.hidden=null;P.pos.set(x,0,z);collide(P.pos,.35);if(inDisc(disc,P.pos.x,P.pos.z))continue;
   const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
   tick(2);if(focus===o){press('KeyE');if(P.busy){const t=P.busy.left;tick(Math.ceil(t*30)+4)}return true}
  }
  return false
 }
 const itemOf=id=>inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);
 const has=id=>gotId(id);
 const begin=ci=>{fired=[];spoken=[];P.tapes=[];startChapter(ci);skipScenes();calm()};
 const table=[];let early=0,skippedGoals=0,lostLines=0;
 for(const [ci,c] of CAMPAIGN.entries()){
  // Baseline: the chapter played in order.
  begin(ci);for(let n=0;n<40&&chap()===c&&current()&&!P.won;n++){playGoal(current());skipScenes()}
  $('win').classList.add('hide');
  const baseFired=[...fired].filter(id=>c.goals.some(g=>g.id===id)),baseLines=c.goals.flatMap(g=>[].concat(g.say||[]));
  const missingBase=c.goals.filter(g=>!baseFired.includes(g.id)).map(g=>g.id);
  if(missingBase.length)log(`WARN ${c.id}: played in order, onGoal never ran for ${missingBase.join(',')}`);
  for(const [gi,G] of c.goals.entries()){
   const ids=G.kind==='obj'?[G.id]:G.kind==='collect'?G.ids:null;if(!ids||!gi)continue;
   begin(ci);
   if(!ids.every(id=>{const o=itemOf(id);return o&&['obj','padkey'].includes(o.kind)})){
    // Spots (kind 'use') must refuse an early E. Check one press at chapter start.
    const o=itemOf(ids[0]);const walk=canWalk(o,discOf(current()));useItem(o,false);
    table.push(`ch${c.chapter} ${c.id.padEnd(8)} ${G.id.padEnd(9)} goal ${gi+1}/${c.goals.length} ${G.kind} of 'use' spots: early E refused${walk?'':' (and not walkable yet)'} -> "${$('msg').textContent}" got=${!!P.got[ids[0]]}`);
    continue;
   }
   // Walk the chapter in order; at every earlier goal, grab whatever part of G can be reached.
   const when={};let cutSeen=null;
   for(let k=0;k<gi&&chap()===c;k++){
    const cur=current(),k2=c.goals.indexOf(cur);if(k2>=gi)break;
    const disc=discOf(cur);
    for(const id of ids)if(!has(id)){const o=itemOf(id);calm();
     if(o&&o.on&&canWalk(o,disc)&&take(o,disc)&&has(id)){when[id]=cur.id+' ('+(k2+1)+')';if(cut)cutSeen=cut.name+' while goal='+current()?.id+', objective="'+$('obj').textContent.replace(/Cintas.*$/,'')+'", Nico following='+story.nico.visible;skipScenes()}}
    if(ids.every(has)&&c.goals.indexOf(current())<gi){/* all of G in hand before G is current */}
    if(current()===cur){playGoal(cur);skipScenes()}
   }
   const allEarly=ids.every(id=>when[id]);
   // Finish the chapter.
   for(let n=0;n<40&&chap()===c&&current()&&!P.won;n++){playGoal(current());skipScenes()}
   $('win').classList.add('hide');
   const finishedChapter=chap()!==c||P.won;
   const skipped=c.goals.filter(g=>!fired.includes(g.id));
   const lost=skipped.flatMap(g=>[].concat(g.say||[])).filter(l=>!spoken.includes(l));
   const flags=skipped.map(g=>g.id+'{'+['creature','power','nico','blink'].filter(k=>g[k]!=null).map(k=>k+'='+g[k]).join(',')+'}').join(' ');
   const some=ids.filter(id=>when[id]);
   if(some.length)early+=some.length;
   if(allEarly){skippedGoals+=skipped.length;lostLines+=lost.length}
   table.push(`ch${c.chapter} ${c.id.padEnd(8)} ${G.id.padEnd(9)} goal ${gi+1}/${c.goals.length} ${G.kind}: `+
    (some.length?ids.map(id=>id+(when[id]?' taken while goal was '+when[id]:' NOT takeable early')).join('; '):'cannot be taken before its goal (not walkable or its own reach spot is in the way)')+
    (allEarly?` => goal closed with no setup: skipped onGoal for [${flags}], ${lost.length} line(s) never played${lost.length?': "'+lost.join('" / "')+'"':''}${cutSeen?'; CUTSCENE '+cutSeen:''}; chapter still completes=${finishedChapter}`:some.length?' => goal still starts normally (only part of it was taken)':''));
   if(G.kind==='obj'||allEarly||!some.length){
    const linesOK=[].concat(G.say||[]).every(l=>spoken.includes(l));
    ok(!allEarly||(linesOK&&fired.includes(G.id)&&!cutSeen),`ch${c.chapter} ${c.id}/${G.id}: taken early or not, the goal's setup still runs`,
     allEarly?`all of [${ids.join(',')}] taken before the goal started; onGoal ran=${fired.includes(G.id)}; lines lost=${lost.length}${cutSeen?'; '+cutSeen:''}`:'could not be taken early');
   }
  }
 }
 // Every earlier goal state from which each pick-up can be taken (one fresh run per item and state).
 const states=[];
 for(const [ci,c] of CAMPAIGN.entries())for(const [gi,G] of c.goals.entries()){
  const ids=G.kind==='obj'?[G.id]:G.kind==='collect'?G.ids:[];if(!gi)continue;
  for(const id of ids){
   const yes=[];let kind='';
   for(let k=0;k<gi;k++){
    fired=[];P.tapes=[];playTo(c.id,c.goals[k].id);calm();
    const o=itemOf(id);kind=o?.kind;if(!o||!['obj','padkey'].includes(o.kind))break;
    const disc=discOf(current());
    // The fan belt is chained until the padlock key is taken; take the key first, as a player would have to.
    if(id==='correa'){const key=itemOf('candado');if(canWalk(key,disc))take(key,disc)}
    if(o.on&&canWalk(o,disc)&&take(o,disc)&&has(id)&&!fired.includes(G.id))yes.push((k+1)+':'+c.goals[k].id);
    skipScenes();
   }
   if(['obj','padkey'].includes(kind))states.push(`ch${c.chapter} ${c.id.padEnd(8)} ${id.padEnd(9)} (goal ${gi+1} '${G.id}') can be taken while the current goal is: ${yes.join(', ')||'never'}  [${yes.length}/${gi} earlier goals]`);
  }
 }
 log('');log('STATES in which each pick-up can be taken early');for(const r of states)log(r);
 log('');log('TABLE item / goal / when it can be taken / what is skipped');for(const r of table)log(r);
 log(`INFO ${early} pick-ups can be taken before their goal is current; when a whole goal is taken early ${skippedGoals} goal setups are skipped in total and ${lostLines} lines never play`);
 }finally{onGoal=realOnGoal;speak=realSpeak}
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
