// Finding 21: every tape subtitle is labelled "CINTA 06" / "TAPE 06".
// Picks up each of Tomás's five tapes with a real E press (keydown handler -> act -> use) in the chapter
// that offers it, and reads the #sub line the game shows. Each assertion states what the game SHOULD do.
// The HUD of the game's own camera reads "CINTA 07" and a wall mark says "La cinta anterior también empezó en
// esta casa", so "06" may be meant as the name of Tomás's whole tape. The assertion therefore does not demand
// the audit's "CINTA 01..05": it only demands that the heading (everything before the dash) tells the five
// tapes apart when each is the first one found. Order dependence and the per-tape number are printed as INFO.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const tapE=()=>{key('keydown','KeyE');key('keyup','KeyE')};
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
// Stand somewhere real next to the item, aim at it, wait for the game's own focus, press E.
function useItem(o){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
  const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
  tick(2);if(focus===o){tapE();return true}
 }
 return false
}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 const where=[['chapel',0],['drain',1],['drain',2],['house',3],['wings',4]];
 const seen={};
 for(const lang of ['es','en']){
  document.querySelector('[data-lang='+lang+']').click();
  const labels=[];
  for(const [chapter,id] of where){
   P.tapes=[];startChapter(chapterIndex(chapter));skipScenes();calm();
   const o=inter.find(o=>o.kind==='tape'&&o.id===id);
   if(!o||!useItem(o)){T(false,lang+' tape '+id+' can be picked up in '+chapter,'no tape item or no focus');continue}
   tick();
   const text=$('sub').textContent,label=text.split(' · ')[0],rest=text.slice(label.length);
   labels.push(text.split(' — ')[0]);
   log(`  [${lang}] tape id ${id} (${chapter}, zone ${Z.id}) -> "${label}"${rest.slice(0,46)}...  sub.on=${$('sub').classList.contains('on')}`);
   log(`  INFO [${lang}] tape ${id}: label "${label}" ${/(\d+)/.exec(label)&&Number(/(\d+)/.exec(label)[1])===id+1?'carries':'does not carry'} its own number (${id+1}), which is the audit's proposed fix`);
  }
  T(new Set(labels).size===where.length,`[${lang}] each tape found first shows a heading that tells it apart from the other four`,`${new Set(labels).size} distinct of ${labels.length}: ${[...new Set(labels)].join(' | ')}`);
  seen[lang]=labels;
 }
 // The number after the label is the count of tapes held, not the tape's identity: same tape, different number by order.
 document.querySelector('[data-lang=es]').click();
 const first={};
 for(const order of [[0,1,2,3,4],[4,3,2,1,0]]){
  P.tapes=[];startChapter(chapterIndex('harvest'));skipScenes();calm();
  const got=[];
  for(const id of order){const o=inter.find(o=>o.kind==='tape'&&o.id===id);if(o&&useItem(o)){tick();got.push(id+':"'+$('sub').textContent.split(' — ')[0]+'"');calm()}}
  log('  harvest pickup order '+order.join(',')+' -> '+got.join('  '));
  first[order.join('')]=got;
 }
 log(`  INFO the number after the label is a found-count, not the tape: tape 0 first found: ${first['01234'][0]} / found last: ${first['43210'][4]}`);
 // Context for the fix: the HUD names the player's own tape; "06" reads as "the tape before this one".
 const hud=[...document.querySelectorAll('[data-en]')].filter(e=>/TAPE 0\d/.test(e.dataset.en)).map(e=>e.textContent.trim()+' / '+e.dataset.en);
 log('  INFO HUD tape labels in index.html: '+hud.join(' ; '));
 log('  INFO wall-mark clue: '+tr('La cinta anterior también empezó en esta casa.'));
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
