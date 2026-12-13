// T5 prompt rules: (1) while it hunts a hiding place in the cone takes E over the item under the crosshair, outside
// a hunt the item does; (2) touch prompts carry no key tag and hold spots read "Mantén · ...", desktop prompts start
// "[E] " or "[Mantén E] "; (3) nothing behind or beside the player is ever picked; (4) the spots name what the
// objective asks for; (5) pausing during a hold cancels it silently.
// Run: tests/probe.sh interact-T5-prompt-rules both. PASS/FAIL lines: a FAIL is the defect.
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

const aimAt=(o,r=1.2,k=0)=>{for(const rr of [r,1.8,.8,2.4])for(let j=0;j<8;j++){const a=(k+j)*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*rr,0,o.pos.z+Math.cos(a)*rr);collide(P.pos,.35);
  const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);tick(2);if(focus===o)return true}return false};
const promptOf=()=>$('prompt').textContent;
try{
 setup();
 // 1. While it hunts, a hiding place in the cone takes E (ch3 house, creature state forced, movement stubbed).
 if(!TOUCH){const realC=cUpdate;cUpdate=()=>{};try{
  startChapter(chapterIndex('house'));skipScenes();C.g.visible=true;C.pos.set(-60,0,60);
  const w=wards.find(o=>inter.includes(o)&&Math.hypot(o.pos.x+26,o.pos.z-24.7)<.2),bat=inter.find(o=>o.kind==='bat'&&Math.hypot(o.pos.x+27,o.pos.z-24.6)<.1);
  if(!w||!bat)throw Error('setup: no wardrobe or battery at the house spot');
  for(const state of ['wait','roam','search','hunt']){C.state=state;let n=0,ward=0,batW=0;
   for(let dx=-2.6;dx<=2.6;dx+=.2)for(let dz=-2.6;dz<=2.6;dz+=.2){const x=bat.pos.x+dx,z=bat.pos.z+dz,q=V3([x,0,z]);collide(q,.35);if(q.distanceTo(V3([x,0,z]))>1e-6||Math.hypot(dx,dz)<.6)continue;
    P.hidden=null;P.pos.set(x,0,z);P.yaw=Math.atan2(x-bat.pos.x,z-bat.pos.z);P.pitch=Math.atan2(bat.pos.y-1.62,Math.hypot(x-bat.pos.x,z-bat.pos.z));tick(1);
    camera.getWorldDirection(facing);if(aimOff(bat)<0||focus!==bat&&focus!==w)continue;
    bat.on=false;tick(1);const wardThere=focus===w;bat.on=true;tick(1);if(!wardThere)continue;
    n++;if(focus===w)ward++;else if(focus===bat)batW++}
   log(`INFO creature ${state}: crosshair on the battery, wardrobe also in reach: ${n} poses, E goes to the wardrobe ${ward}, the battery ${batW}`);
   if(state==='hunt')ok(ward===n&&n>0,'while it hunts, a hiding place in reach and in the cone takes E even with the crosshair on the battery',`${ward} of ${n}`);
   else ok(batW===n&&n>0,`creature ${state}: the battery under the crosshair takes E`,`${batW} of ${n}`)}
 }finally{cUpdate=realC}}
 // 2 and 3. Prompt key tags, and nothing behind or beside is ever picked, in every chapter.
 let tagged=0,tagBad=[],behind=0,poses=0;
 for(const c of CAMPAIGN){
  startChapter(chapterIndex(c.id));skipScenes();calm();
  for(const o of inter.filter(o=>o.on)){
   if(aimOff&&aimAt(o)){tagged++;const p=promptOf(),hold=holdOf(o)>0;
    const good=TOUCH?!p.includes('[')&&(!hold||p.startsWith(tr('Mantén')+' · ')):hold?p.startsWith('[Mantén E] '):p.startsWith('[E] ');
    if(!good)tagBad.push(`${c.id}/${o.id}: "${p}"`)}
   for(let dx=-2.4;dx<=2.4;dx+=.6)for(let dz=-2.4;dz<=2.4;dz+=.6)for(let k=0;k<4;k++){
    P.hidden=null;P.pos.set(o.pos.x+dx,0,o.pos.z+dz);collide(P.pos,.35);P.yaw=k*Math.PI/2+.3;P.pitch=0;calm();tick(2);   // the camera turns at the end of a frame, so the pick sees it one frame later
    const f=focus;if(!f||f.kind==='door')continue;poses++;
    const hx=f.pos.x-P.pos.x,hz=f.pos.z-P.pos.z,h=Math.hypot(hx,hz);
    if(h>=FEET&&(-hx*Math.sin(P.yaw)-hz*Math.cos(P.yaw))/h<Math.cos(CONE)-1e-3){behind++;if(behind<4)log(`INFO behind: ${c.id}/${f.id} picked from (${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}) yaw ${P.yaw.toFixed(2)}`)}}
  }
  $('win').classList.add('hide');
 }
 ok(!tagBad.length&&tagged>0,TOUCH?'touch: no prompt shows a key tag; a hold spot reads "Mantén · …"':'desktop: prompts start "[E] " or "[Mantén E] "',`${tagged} interactables aimed at; wrong: ${tagBad.slice(0,4).join(' | ')||'none'}`);
 ok(behind===0&&poses>0,'nothing behind or beside the player is ever picked',`${behind} of ${poses} picked poses had the item more than ${(CONE*180/Math.PI).toFixed(1)}° off the facing`);
 // 4. Wording (desktop prompts; touch drops the key tag).
 const want=(s,hold)=>(TOUCH?(hold?'Mantén · ':''):hold?'[Mantén E] ':'[E] ')+s;
 const say=(g,id,text,hold)=>{const o=inter.find(o=>o.id===id);calm();const seen=o&&aimAt(o)?promptOf():'(could not focus)';ok(seen===want(text,hold),`${chap().id}/${g}: the ${id} prompt reads "${want(text,hold)}"`,`"${seen}"`);return o};
 playTo('chapel','pry');say('pry','drain','Hacer palanca en la reja',true);
 playTo('chapel','nico');const drain=say('nico','drain','Revisar el desagüe',false);press('KeyE');   // a goal's own label waits for its goal; E says why
 ok($('msg').textContent==='Primero ve por Nico.','chapel/nico: E at the drain answers "Primero ve por Nico."',`"${$('msg').textContent}"`);
 playTo('drain','lamp');say('lamp','lamp','Encender la lámpara',true);
 playTo('house','call');say('call','radio','Pedir ayuda por la radio',false);
 playTo('station','story2');say('story2','prisoner','Darle los cigarros',false);
 playTo('station','story3');say('story3','prisoner','Darle las llaves',false);
 // 5. Pausing during a hold cancels it silently.
 playTo('chapel','pry');const d=inter.find(o=>o.id==='drain');calm();aimAt(d);keys.KeyE=true;press('KeyE');tick(3);const busy=!!P.busy;
 $('msg').textContent='';pauseGame();begin('pause');tick(2);keys.KeyE=false;
 ok(busy&&!P.busy&&!/medias/.test($('msg').textContent),'pausing during a hold cancels it with no message',`busy before ${busy}, after ${!!P.busy}, message "${$('msg').textContent}"`);
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
