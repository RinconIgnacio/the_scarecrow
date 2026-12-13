// T1 rules 5, 6, 7 and 10 (findings 1, F4, 19): checkpoints, Rewind, carry-over, against the built code.
// A: every checkpoint written in a full campaign from Play restores the identical world, twice; every survive goal gets
// one at its start;
//    the tape clock never runs back between chapters; the win reads filmed/7 and clears the saved run.
// B: Rewind after a real death restores bottles, battery, hiding places and taken pick-ups by value; the creature is out.
// D: no checkpoint while hunted, searched for, or later in a survive goal; a death in ch2 `hide` rewinds to its start.
// E: ch6 -> ch7 carries bottles and battery; harvest -> wings carries battery and restocks the battery pick-up.
// C: a reload (only localStorage survives): Continue is offered and resumes the same world.
// G: Menú principal from pause shows the title with Continue ("CAPÍTULO … · title"); Continue returns to the goal.
// H: Reiniciar capítulo asks twice within 3 s; the game-over line names the checkpoint in ES and EN; a foreign or
//    stale save shows no Continue; a missing goal resumes at goal 1; the boot path and a blur on the title write nothing.
// I: a v1 or damaged save offers no Continue and throws nothing; a bad stored tape list loads as its valid tapes.
// J: chapter 7's first checkpoint (Rewind, Restart, Continue) replays its opening; a later one does not.
// K: an armed Restart disarms when the pause closes; with a run saved, Play and a chapter pick take a second press.
// Run: tests/probe.sh goals-1-resume   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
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
 try{localStorage.removeItem('the-scarecrow.run')}catch(e){}
 try{document.querySelector('[data-lang='+lang0+']').click()}catch(e){}
 for(const k in savedStore)try{savedStore[k]==null?localStorage.removeItem('the-scarecrow.'+k):localStorage.setItem('the-scarecrow.'+k,savedStore[k])}catch(e){}
 Math.random=realRandom;renderer.render=realRender;clock.getDelta=realDelta;window.requestAnimationFrame=realRaf;S.running=false;
}
(async()=>{
try{
 setup();
 try{localStorage.removeItem('the-scarecrow.chapter');localStorage.removeItem('the-scarecrow.tapes');localStorage.removeItem('the-scarecrow.run')}catch(e){}
 P.tapes=[];
 let cpCount=0,onTake=null;
 {const real=cpTake;cpTake=function(){real();cpCount++;onTake?.(tapeRun.cp)}}
 {const real=afterIntro;afterIntro=function(){real();onTake?.(tapeRun.cp)}}
 const key=o=>o.kind+':'+o.id;
 const sig=()=>({ch:chap().id,goal:current()?.id,
  done:Object.keys(P.done).sort().join(),got:Object.keys(P.got).sort().join(),unlocked:P.unlocked,padlock:padlock.visible,
  itemsOff:inter.map((o,i)=>o.on||boards[o.id]?null:key(o)+'#'+i).filter(Boolean).join(),
  // board spots' `on` is set every frame by boardStep, like the ward and obj meshes: left out
  meshHidden:inter.map((o,i)=>o.mesh.visible||o.kind==='ward'||o.kind==='obj'?null:key(o)+'#'+i).filter(Boolean).join(),
  boards:Object.keys(boards).filter(k=>boards[k].visible).map(k=>k+':'+boards[k].hp).join(),locked:casaDoor.locked,
  gateNavWall:Z.id==='crypt'?walls[cellIndex(23.25,-54)]:null,
  cols:cols.length,lamp:zones.crypt.lit,lights:zones.station.lights.filter(l=>l.userData.power&&l.intensity>0).length,
  nico:story.nico.visible+'/'+story.nico.userData.near,objective:$('obj').textContent,
  bottles:P.bottles,bat:Math.round(P.bat*1000),hides:wards.map(w=>w.used||0).join(''),filmed:[...filmed].sort().join(),marksDone:marks.map(m=>+m.done).join(''),
  px:P.pos.x,pz:P.pos.z,t:Math.round(campaignT)});
 const POS_TOL=.6;
 const diffKeys=(a,b)=>Object.keys(a).filter(k=>k==='px'||k==='pz'?false:String(a[k])!==String(b[k])).concat(Math.hypot(a.px-b.px,a.pz-b.pz)>POS_TOL?['pos']:[]);
 // ---------- A ----------
 let sigAt=null;const taken=[];onTake=cp=>{sigAt=sig();taken.push({ch:chap().id,cp:JSON.parse(JSON.stringify(cp))})};
 const perChapter={},bad=[];let same=0,total=0;
 function verify(){
  if(!sigAt)return;const a=sigAt;sigAt=null;
  const cp=JSON.parse(JSON.stringify(tapeRun.cp));
  cpRestore(cp);sigAt=null;
  const b=sig(),d=diffKeys(a,b);total++;(perChapter[a.ch]=perChapter[a.ch]||[]).push(cp.g+(cp.got.length?'+'+cp.got.length:''));
  if(d.length)bad.push(a.ch+'/'+cp.g+': '+d.map(k=>k==='pos'?'pos real=('+a.px.toFixed(2)+','+a.pz.toFixed(2)+') restored=('+b.px.toFixed(2)+','+b.pz.toFixed(2)+')':k+' real='+a[k]+' restored='+b[k]).join(' ; '));else same++;
  cpRestore(cp);sigAt=null;const b2=sig(),d2=diffKeys(b,b2);if(d2.length)bad.push(a.ch+'/'+cp.g+' second restore: '+d2.join());
 }
 $('go').click();
 const seen=[];let clockBack=0,lastT=0;
 for(let step=0;step<400&&$('win').classList.contains('hide');step++){
  skipScenes();if(!$('win').classList.contains('hide'))break;
  const c=chap(),g=current();
  if(!seen.includes(c.id)){seen.push(c.id);if(campaignT<lastT-1.5)clockBack++;tick();verify()}
  lastT=Math.max(lastT,campaignT);
  if(!g){tick();continue}
  calm();
  if(g.kind==='collect'){
   const id=g.ids.find(i=>!gotId(i)),o=inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);
   if(!o||!useItem(o))throw Error('cannot take '+id+' in '+c.id);skipScenes();calm();tick();
  }else playGoal(g);
  skipScenes();calm();tick();verify();
 }
 if($('win').classList.contains('hide'))throw Error('campaign did not reach the win screen; stopped in '+chap().id+' at '+current()?.id);
 for(const c of CAMPAIGN)log(`INFO ch${c.chapter} ${c.id}: ${c.goals.length} goals, ${(perChapter[c.id]||[]).length} checkpoints at [${(perChapter[c.id]||[]).join(', ')}]`);
 ok(total>0&&same===total&&!bad.length,'A. every checkpoint written in a full campaign restores the same world, twice, and the campaign completes',`${same}/${total} identical; ${bad.length?bad.slice(0,6).join(' || '):'no differences'}; chapters played: ${seen.join()}`);
 const survAt=taken.filter(t=>CAMPAIGN[chapterIndex(t.ch)].goals.find(g=>g.id===t.cp.g)?.kind==='survive');
 {const want=CAMPAIGN.flatMap(c=>c.goals.filter(g=>g.kind==='survive').map(g=>c.id+'/'+g.id)),got=new Set(survAt.map(t=>t.ch+'/'+t.cp.g));
  ok(want.every(k=>got.has(k)),'A. every survive goal is checkpointed at its start',want.filter(k=>!got.has(k)).join()||'all '+want.length)}
 ok(clockBack===0,'A. the tape clock never runs back between chapters',`${clockBack} backward jumps; tape clock at the win ${campaignT.toFixed(0)} s`);
 ok(MARK_TOTAL===7&&$('winT').textContent.includes(filmed.size+'/'+MARK_TOTAL)&&stored('run',null)===null,'A. the win reads filmed/7 and the saved run is cleared',$('winT').textContent+' ; saved run='+JSON.stringify(stored('run',null)));
 $('win').classList.add('hide');P.won=false;onTake=null;
 // ---------- B ----------
 newRun();startChapter(chapterIndex('station'));skipScenes();calm();
 const bottles=inter.filter(o=>o.kind==='bottle'),bats=inter.filter(o=>o.kind==='bat');
 if(bottles.length<3||!bats.length)throw Error('station has '+bottles.length+' bottles and '+bats.length+' batteries');
 useItem(bottles[0]);useItem(bottles[1]);useItem(bats[0]);
 calm();playGoal(current());calm();tick(2);                       // prisoner -> checkpoint at 'cigarros'
 const cp1=JSON.parse(JSON.stringify(tapeRun.cp)),hides1=wards.map(w=>w.used||0).join('');
 useItem(bottles[2]);press('KeyG');tick(60);calm();useItem(wards[1]);press('KeyE');wards[0].used=2;
 press('KeyF');for(let n=0;n<300;n++){calm();tick()}press('KeyF');
 const atDeath={bottles:P.bottles,bat:P.bat,hides:wards.map(w=>w.used||0).join('')};
 rewind();
 ok(current().id===cp1.g&&P.bottles===cp1.bottles&&Math.abs(P.bat-cp1.bat)<.002&&wards.map(w=>w.used||0).join('')===hides1&&bottles[2].on&&!bottles[0].on&&!bottles[1].on&&!bats[0].on,
  'B. Rewind after a real death restores bottles, battery, used hiding places and pick-ups to the checkpoint',
  `checkpoint at '${cp1.g}': ${cp1.bottles} bottles / ${Math.round(cp1.bat*100)}% / hides ${hides1}; at death ${atDeath.bottles} / ${Math.round(atDeath.bat*100)}% / ${atDeath.hides}; after Rewind ${P.bottles} / ${Math.round(P.bat*100)}% / ${wards.map(w=>w.used||0).join('')}, bottle 3 back=${bottles[2].on}, bottles 1-2 and the battery still gone=${!bottles[0].on&&!bottles[1].on&&!bats[0].on}`);
 ok(C.state==='wait'&&!C.g.visible,'B. right after Rewind the creature is out of the world',`state=${C.state} visible=${C.g.visible} timer=${C.timer}`);
 // ---------- C ----------
 {const before=sig(),json=localStorage.getItem('the-scarecrow.run');
  tapeRun=null;filmed.clear();CH=chapterIndex('harvest');reset(true);applyChapter();   // the boot path of a fresh page
  $('start').classList.remove('hide');$('hud').hidden=true;S.running=S.started=false;showContinue();
  const offered=!$('continue').hidden,label=$('continueAt').textContent;$('continue').click();
  const after=sig(),dC=diffKeys(before,after);
  ok(offered&&!dC.length&&S.running&&$('start').classList.contains('hide'),'C. after a reload Continue is offered and resumes the same world',`Continue offered=${offered} ("${label}"); saved run ${json.length} bytes; differences: ${dC.join()||'none'}; chapter '${chap().id}' goal '${current().id}'`)}
 // ---------- D ----------
 function step(){calm();const g=current();if(!g){tick();return}
  if(g.kind==='collect'){const i=g.ids.find(i=>!gotId(i));useItem(inter.find(o=>i==='candado'?o.kind==='padkey':o.id===i))}else playGoal(g);skipScenes()}
 const playUntil=id=>{for(let n=0;n<80&&current()&&current().id!==id;n++)step()};
 const finishChapter=()=>{const c=chap();for(let n=0;n<80&&chap()===c&&!P.won;n++)step()};
 newRun();startChapter(chapterIndex('drain'));skipScenes();playUntil('junction');
 calm();tick(2);const n0=cpCount,g0=tapeRun.cp.g;
 const hunt=()=>{Object.assign(C,{state:'hunt',aware:1,lost:0,fly:false,y:0,grace:0,hold:0});C.g.visible=true;C.pos.set(P.pos.x-9,0,P.pos.z);C.last.copy(P.pos)};
 const jp=Z.points.junction;P.pos.set(jp.x,0,jp.z);let hunted=0;
 for(let n=0;n<45&&!P.dead;n++){hunt();tick();hunted++}
 const whileHunted=cpCount-n0,gH=current().id,deadH=P.dead;
 calm();tick(2);
 ok(!deadH&&gH==='key'&&whileHunted===0&&cpCount===n0+1&&tapeRun.cp.g==='key','D. a goal finished while hunted writes no checkpoint until the hunt is over',`goal became '${gH}' while hunted for ${hunted} frames (dead=${deadH}): ${whileHunted} written (checkpoint stayed at '${g0}'); 2 frames after the hunt: checkpoint at '${tapeRun.cp.g}'`);
 Object.assign(C,{state:'search',search:20,aware:0});C.g.visible=true;C.pos.set(P.pos.x-9,0,P.pos.z);C.tgt.copy(P.pos);C.last.copy(P.pos);
 const n1=cpCount;cpWant=true;tick(3);const whileSearch=cpCount-n1;calm();cpWant=false;
 ok(whileSearch===0,'D. no checkpoint while it is searching for you',`${whileSearch} written in 3 frames of search`);
 playUntil('lamp');calm();tick(2);const cL=tapeRun.cp.g;
 playGoal(current());calm();tick(2);                                // lamp -> 'hide' (survive 90 s)
 const gS=current().id,cpS=tapeRun.cp;for(let n=0;n<300;n++){calm();tick()}
 ok(cL==='lamp'&&gS==='hide'&&cpS.g==='hide'&&tapeRun.cp===cpS,'D. only the start of a survive goal is checkpointed',`checkpoint before the lamp '${cL}'; current '${gS}'; at its start '${cpS.g}'; after 10 s of it '${tapeRun.cp.g}'${tapeRun.cp===cpS?' (the same one)':' (a newer one)'}`);
 rewind();
 ok(current().id==='hide'&&goalT<1&&zones.crypt.lit===true&&P.got.bidon===1,'D. dying in the hide beat rewinds to its start',`after Rewind: goal '${current().id}', clock ${goalT.toFixed(1)} s, lamp lit=${zones.crypt.lit}, fuel can held=${!!P.got.bidon}`);
 // ---------- E ----------
 newRun();startChapter(chapterIndex('station'));skipScenes();calm();
 useItem(inter.find(o=>o.kind==='bottle'));const sbat=P.bat;
 finishChapter();tick(2);
 ok(chap().id==='bell'&&P.bottles===1&&Math.abs(P.bat-sbat)<.02,'E. station -> bell carries the bottle and the battery',`chapter '${chap().id}', bottles ${P.bottles}, battery ${Math.round(sbat*100)}% -> ${Math.round(P.bat*100)}%`);
 newRun();startChapter(chapterIndex('harvest'));skipScenes();calm();
 const fb=inter.find(o=>o.kind==='bat');P.bat=.3;useItem(fb);const fi=allItems.indexOf(fb),batH=P.bat;
 finishChapter();tick(2);
 ok(chap().id==='wings'&&Math.abs(P.bat-batH)<.02&&allItems[fi].on,'E. harvest -> wings carries the battery and restocks the battery pick-up',`chapter '${chap().id}', battery ${Math.round(batH*100)}% -> ${Math.round(P.bat*100)}%, that battery on=${allItems[fi].on}`);
 // ---------- G ----------
 {calm();tick(2);const g0={ch:chap().id,g:current().id};pauseGame();
  document.querySelector('#pause .toTitle').click();
  const title=!$('start').classList.contains('hide'),hud=$('hud').hidden,cont=!$('continue').hidden,label=$('continueAt').textContent,want=tr('CAPÍTULO '+ROMAN[chap().chapter-1])+' · '+tr(chap().title),foc=document.activeElement?.id;
  $('continue').click();tick(2);
  ok(title&&hud&&cont&&label===want&&foc==='continue'&&chap().id===g0.ch&&current().id===g0.g&&S.running,'G. Menú principal shows the title with Continue; Continue returns to the same chapter and goal',
   `title=${title} hud hidden=${hud} Continue shown=${cont} "${label}" focus #${foc}; after Continue '${chap().id}' goal '${current().id}' (was '${g0.ch}' '${g0.g}') running=${S.running}`)}
 // ---------- H ----------
 {const wait=ms=>new Promise(r=>setTimeout(r,ms));
  newRun();startChapter(chapterIndex('station'));skipScenes();calm();
  const start=JSON.parse(JSON.stringify(tapeRun.start)),tapes=P.tapes.length;
  for(let n=0;n<3;n++){const g=current();playGoal(g);skipScenes();calm()}tick(2);
  useItem(inter.find(o=>o.kind==='bottle'));
  pauseGame();const b=document.querySelector('#pause .restart'),[label,arm]=b.children,g1=current().id;
  b.click();const first={arm:!arm.hidden&&label.hidden,g:current().id,paused:!$('pause').classList.contains('hide')&&!S.running};
  await wait(3100);const kept=!arm.hidden&&label.hidden;
  document.body.click();const disarmed=arm.hidden&&!label.hidden;
  b.click();const rearmed=!arm.hidden&&current().id===g1&&!S.running;
  b.click();tick(1);
  ok(first.arm&&first.g===g1&&first.paused&&kept&&disarmed&&rearmed,'H. Reiniciar capítulo: the first press only arms it ("Pulsa otra vez para reiniciar"); it stays armed (3.1 s later too) until a click lands elsewhere',
   `first press: second span shown=${first.arm}, goal '${first.g}' (was '${g1}'), still paused=${first.paused}; after 3.1 s still armed=${kept}; after a click elsewhere label back=${disarmed}; a press then re-arms=${rearmed}`);
  ok(current().id===start.g&&P.bottles===start.bottles&&Math.abs(P.bat-start.bat)<.002&&!cut&&P.tapes.length===tapes&&S.running&&$('pause').classList.contains('hide'),'H. the second press returns to the chapter\'s first objective with what she held then, no cutscene, tapes kept',
   `goal '${current().id}' (start '${start.g}'), bottles ${P.bottles}/${start.bottles}, battery ${Math.round(P.bat*100)}%/${Math.round(start.bat*100)}%, scene ${cut?.name||'none'}, tapes ${P.tapes.length}/${tapes}, running ${S.running}`);
  // the game-over line, Spanish then English
  const lineFor=()=>{killPlayer();const t=$('overCp').textContent,f=document.activeElement?.id;$('retry').click();tick(2);return [t,f]};
  const want=g=>tr('La cinta vuelve a: «{goal}»').replace('{goal}',tr(chap().goals.find(x=>x.id===g).text));
  calm();tick(2);const gES=tapeRun.cp.g,[es,fES]=lineFor(),okES=es===want(gES)&&es.includes(chap().goals.find(x=>x.id===gES).text);
  document.querySelector('[data-lang=en]').click();calm();tick(2);const gEN=tapeRun.cp.g,[en,fEN]=lineFor(),okEN=en===want(gEN)&&en.startsWith('The tape rewinds to:');
  document.querySelector('[data-lang=es]').click();
  ok(okES&&okEN&&fES==='retry'&&fEN==='retry','H. the game-over line names the checkpoint\'s objective in ES and EN, with REBOBINAR focused',`ES "${es}" focus #${fES}; EN "${en}" focus #${fEN}`);
  // foreign and stale saves
  const good=JSON.parse(localStorage.getItem('the-scarecrow.run'));let threw='';
  try{store('run',{...good,ch:'nope'});showContinue()}catch(e){threw=e.message}
  const noneForNope=$('continue').hidden;
  store('run',{...good,cp:{...good.cp,g:'missing'}});showContinue();const shownMissing=!$('continue').hidden;
  pauseGame();toTitle();$('continue').click();tick(2);
  ok(noneForNope&&!threw&&shownMissing&&chap().id===good.ch&&chap().goals.indexOf(current())===0,'H. a save for an unknown chapter shows no Continue and throws nothing; a missing goal resumes at goal 1',
   `ch 'nope': Continue hidden=${noneForNope}${threw?' THREW '+threw:''}; goal 'missing': Continue shown=${shownMissing}, resumed '${chap().id}' at goal ${chap().goals.indexOf(current())+1} '${current().id}'`);
  // the boot path and a blur on the title write nothing
  calm();tick(2);pauseGame();toTitle();const r0=localStorage.getItem('the-scarecrow.run');
  CH=chapterIndex('harvest');reset(true);applyChapter();showContinue();focusTitle();const r1=localStorage.getItem('the-scarecrow.run');
  window.dispatchEvent(new Event('blur'));const r2=localStorage.getItem('the-scarecrow.run');
  ok(r0&&r0===r1&&r1===r2,'H. loading the page with a run saved, and a blur on the title, leave it byte-identical',`${r0?.length} bytes; boot path ${r0===r1?'same':'CHANGED'}; blur ${r1===r2?'same':'CHANGED'}`)}
 // ---------- I: saves Continue cannot use, and stored tape lists ----------
 {const good=JSON.parse(localStorage.getItem('the-scarecrow.run'));const shown=[];let threw='';
  const bad={'v1':{...good,v:1},'cp without pos':{...good,cp:{...good.cp,pos:undefined}},'start pos a string':{...good,start:{...good.start,pos:'1,2,3'}},
   'cp t null':{...good,cp:{...good.cp,t:null}},'start without bat':{...good,start:{...good.start,bat:undefined}},'cp pos with a NaN':{...good,cp:{...good.cp,pos:[1,null,0]}}};
  for(const [k,r] of Object.entries(bad)){try{store('run',r);showContinue();if(!$('continue').hidden)shown.push(k);$('continue').click()}catch(e){threw+=k+': '+e.message+'; '}}
  store('run',good);showContinue();const goodShown=!$('continue').hidden;
  ok(!shown.length&&!threw&&goodShown,'I. a v1 save, or one whose checkpoint lacks an array pos or a finite t or bat, offers no Continue and throws nothing',
   `Continue shown for: ${shown.join()||'none'}${threw?'; THREW '+threw:''}; the good save still offers it=${goodShown}`);
  const keep=P.tapes;let tThrew='',a,b,c;
  try{localStorage.setItem('the-scarecrow.tapes',JSON.stringify({0:1}));loadTapes();a=JSON.stringify(P.tapes);
   localStorage.setItem('the-scarecrow.tapes',JSON.stringify([1,99,-1,'2',1.5,3,3]));loadTapes();b=JSON.stringify(P.tapes);
   saveTapes();c=localStorage.getItem('the-scarecrow.tapes');calm();tick(1);pauseGame();showLog()}catch(e){tThrew=e.message}
  P.tapes=keep;$('resume').click();tick(1);
  ok(!tThrew&&a==='[]'&&b==='[1,3]'&&c==='[1,3]','I. a stored tape list that is not an array, or holds bad ids, loads as the valid tapes only and the pause log draws',
   `object -> ${a}; [1,99,-1,"2",1.5,3,3] -> ${b}, saved back ${c}${tThrew?'; THREW '+tThrew:''}`)}
 // ---------- J: chapter 7 opens on a hunt; its first checkpoint replays that opening ----------
 {newRun();startChapter(chapterIndex('bell'));skipScenes();
  const sp=Z.creature.spawn,opening=()=>C.g.visible&&C.state==='search'&&C.hold>0&&Math.hypot(C.pos.x-sp.x,C.pos.z-sp.z)<1;
  const fresh=opening();tick(40);rewind();const rw=opening(),rwState=C.state;
  pauseGame();const b=document.querySelector('#pause .restart');b.click();b.click();tick(1);const rs=opening();
  pauseGame();toTitle();$('continue').click();tick(1);const ct=opening();
  calm();C.hold=0;tick(2);cpTake();rewind();const later=C.state==='wait'&&!C.g.visible;
  ok(fresh&&rw&&rs&&ct&&later,'J. chapter 7: Rewind, Restart and Continue to its first checkpoint replay the opening (it stands at its spawn and roars, then searches); a later checkpoint brings it back the usual way',
   `fresh start ${fresh}; Rewind ${rw} (state ${rwState}); Restart ${rs}; Continue ${ct}; later checkpoint: state ${C.state}, visible ${C.g.visible}`)}
 // ---------- K: a second press before the saved run is erased; an armed restart disarms when the pause closes ----------
 {calm();tick(2);pauseGame();const r=document.querySelector('#pause .restart'),[rl,ra]=r.children;
  r.click();const armedR=!ra.hidden;$('resume').click();const disR=ra.hidden&&!rl.hidden&&S.running;
  ok(armedR&&disR,'K. Reiniciar capítulo armed on the pause screen disarms as soon as the pause closes',`armed ${armedR}; after Reanudar its label is back ${disR}`);
  pauseGame();toTitle();const run0=localStorage.getItem('the-scarecrow.run'),go=$('go'),[gl,ga]=go.querySelectorAll(':scope>span');
  go.click();const goArmed=!ga.hidden&&gl.hidden&&!$('start').classList.contains('hide')&&localStorage.getItem('the-scarecrow.run')===run0;const es=ga.textContent;
  document.querySelector('[data-lang=en]').click();const en=ga.textContent;document.querySelector('[data-lang=es]').click();
  $('chapters').click();const cb=[...$('chapterList').querySelectorAll('button')].find(b=>!b.disabled),[cl,ca]=cb.querySelectorAll(':scope>span');
  cb.click();const cbArmed=!ca.hidden&&cl.hidden&&chapterMenu.open&&localStorage.getItem('the-scarecrow.run')===run0;
  cb.click();skipScenes();const cbStarted=!chapterMenu.open&&S.running;
  pauseGame();toTitle();go.click();go.click();skipScenes();const goStarted=CH===0&&S.running;
  ok(goArmed&&cbArmed&&cbStarted&&goStarted&&es==='Pulsa otra vez: borra la partida'&&en==='Press again: your saved run is erased',
   'K. with a run saved, Jugar and a chapter from Capítulos take a second press; the first only shows the warning, in ES and EN',
   `Jugar first press: armed, title still up, run kept ${goArmed} ("${es}" / "${en}"); chapter first press: armed, menu open, run kept ${cbArmed}; second press started it ${cbStarted}; Jugar twice started chapter 1 ${goStarted}`)}
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
})();
}
