// Finding 15: radio/dialogue lines overwrite tape transcripts (and each other) in the single #sub line.
// Every scenario is driven with the real handlers: goals are completed by E presses or by standing in the
// goal's radius, tapes are taken with E, and the probe only watches #sub frame by frame (1/30 s).
// Each assertion states what the game SHOULD do, so it FAILS while the defect exists.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
const DT=1/30;
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>DT;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const tapE=()=>{key('keydown','KeyE');key('keyup','KeyE')};
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const finishUpTo=id=>{calm();for(const g of chap().goals){if(g.id===id)break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}advance();calm()};
function aimAt(o){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
  const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
  tick(2);if(focus===o)return true
 }
 return false
}
// Timeline of what #sub shows: one segment per distinct visible text.
let clockT=0,segs=[];
const sub=()=>$('sub').classList.contains('on')?$('sub').textContent:'';
function watch(seconds){
 for(let n=Math.round(seconds/DT);n--;){
  tick();calm();clockT+=DT;const s=sub(),last=segs.at(-1);
  if(last&&last.text===s)last.t1=clockT;else segs.push({t0:clockT-DT,t1:clockT,text:s})
 }
}
const startWatch=()=>{clockT=0;segs=[{t0:0,t1:0,text:sub()}]};
// Setup only: run until nothing is queued and nothing is on screen, so a scenario starts from silence.
function settle(){for(let n=0;n<3000&&(sayQ.length||sub());n++){tick();calm()}if(sayQ.length||sub())throw Error('subtitles never settled')}
const shown=text=>segs.filter(s=>s.text===text).reduce((t,s)=>t+s.t1-s.t0,0);
const brief=s=>s?(s.length>44?s.slice(0,42)+'…':s):'(empty)';
const dump=()=>{for(const s of segs)if(s.t1-s.t0>1e-6)log(`     ${s.t0.toFixed(2).padStart(6)}–${s.t1.toFixed(2).padStart(6)} s  ${(s.t1-s.t0).toFixed(2)} s  ${brief(s.text)}`)};
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();

 // ---- A. Crypt: take Tomás's jacket (its goal queues two lines), then the tape lying 1 m from it. ----
 log('A. crypt: E on the jacket, then E on tape 1 beside it after a delay');
 const tapeShown=[];
 for(const delay of [.5,1.5,3,4]){
  P.tapes=[];startChapter(chapterIndex('drain'));skipScenes();finishUpTo('jacket');
  settle();                                                    // every line queued by the setup has played out
  const jacket=inter.find(o=>o.id==='jacket'),tape=inter.find(o=>o.kind==='tape'&&o.id===1);
  if(!aimAt(jacket))throw Error('no focus on jacket');
  tapE();startWatch();watch(delay);
  const queued=sayQ.length;
  if(!aimAt(tape))throw Error('no focus on tape');             // 2 frames
  clockT+=2*DT;tapE();const tapeText=sub(),t0=clockT;
  watch(14);
  const vis=shown(tapeText);tapeShown.push(vis);
  log(`   delay ${delay} s: tape taken at ${t0.toFixed(2)} s with ${queued} line(s) still queued; transcript visible ${vis.toFixed(2)} s of 9`);
  if(delay===1.5)dump();
  T(vis>=8.9,`A tape transcript stays up its full 9 s (taken ${delay} s after the jacket)`,`visible ${vis.toFixed(2)} s, replaced by "${brief(segs.find(s=>s.t0>=t0-1e-6&&s.text!==tapeText)?.text)}"`);
 }
 log(`   transcript visible min ${Math.min(...tapeShown).toFixed(2)} s, max ${Math.max(...tapeShown).toFixed(2)} s`);

 // ---- B. Chapel: reach the chapel (goal 2 queues three lines), then take tape 0 behind it. ----
 log('B. farm ch1: stand in the walkBack radius (3 lines queue), take tape 0 six seconds later');
 P.tapes=[];startChapter(chapterIndex('chapel'));skipScenes();calm();
 settle();                                                     // the opening three radio lines finish
 P.pos.set(-4,0,-62);startWatch();watch(6);
 const tape0=inter.find(o=>o.kind==='tape'&&o.id===0);
 if(current().id!=='ruts')throw Error('walkBack did not finish: '+current().id);
 const left=sayQ.length;
 if(!aimAt(tape0))throw Error('no focus on tape 0');
 clockT+=2*DT;tapE();const text0=sub(),tB=clockT;watch(14);dump();
 T(shown(text0)>=8.9,'B tape transcript stays up its full 9 s with radio lines queued',`visible ${shown(text0).toFixed(2)} s; ${left} radio line(s) were queued at pickup`);

 // ---- C. Dialogue cuts dialogue: finishing a goal while a line is up drops that line after <=0.6 s. ----
 log('C. crypt opening: two lines queue at chapter start; E on the torch (1.5 m from spawn) after 1 s');
 P.tapes=[];startChapter(chapterIndex('drain'));skipScenes();calm();startWatch();watch(1);
 const torch=inter.find(o=>o.id==='torch');
 if(!aimAt(torch))throw Error('no focus on torch');
 clockT+=2*DT;tapE();const tC=clockT;watch(16);dump();
 const said=[].concat(CAMPAIGN[chapterIndex('drain')].goals[0].say,CAMPAIGN[chapterIndex('drain')].goals[1].say).map(tr);
 for(const [i,l] of said.entries()){const floor=i<said.length-1?readT(l,true):readT(l);T(shown(l)>=floor-.1,`C dialogue line ${i+1} stays up its reading time (${floor.toFixed(2)} s)`,`"${brief(l)}" ${l.length} chars visible ${shown(l).toFixed(2)} s`)}
 const lastStart=segs.find(s=>s.text===said.at(-1))?.t0??NaN;
 const waitMax=said.slice(0,-1).reduce((t,l)=>t+readT(l,true)+SUB_GAP,0)-1+.2;T(lastStart-tC<=waitMax,'C the new goal\'s line appears once the lines ahead of it have had their short reading time ('+waitMax.toFixed(2)+' s)',`appeared ${(lastStart-tC).toFixed(2)} s after the torch was taken (waits behind the old queue)`);

 // ---- D. Every line gets the same 4 s whatever its length. ----
 log('D. reading speed at the fixed 4 s (longest lines; 20 characters per second is the usual ceiling)');
 for(const lang of ['es','en']){
  document.querySelector('[data-lang='+lang+']').click();
  const all=CAMPAIGN.flatMap(c=>c.goals.flatMap(g=>[].concat(g.say||[]).map(l=>({c:c.id,g:g.id,l:tr(l)}))));
  const fast=all.filter(x=>x.l.length/readT(x.l)>20||x.l.length/readT(x.l,true)>20).sort((a,b)=>b.l.length-a.l.length),short=all.reduce((m,x)=>Math.min(m,x.l.length),1e9);
  T(!fast.length,`D [${lang}] no dialogue line needs more than 20 chars/s`,`${fast.length} of ${all.length} lines exceed it; longest ${fast[0]?.l.length} chars = ${(fast[0]?.l.length/4).toFixed(1)} cps (${fast[0]?.c}/${fast[0]?.g}); shortest ${short} chars = ${(short/4).toFixed(1)} cps`);
 }
 document.querySelector('[data-lang=es]').click();
 // Measured, not assumed: a 24-character line and a 102-character line both stay up 4.0 s.
 P.tapes=[];startChapter(chapterIndex('chapel'));skipScenes();calm();startWatch();watch(16);
 const ch1=CAMPAIGN[0].goals[0].say.map(tr);
 log('   measured in ch1 opening: '+ch1.map(l=>`${l.length} chars -> ${shown(l).toFixed(2)} s`).join(' ; '));
 T(new Set(ch1.map(l=>shown(l).toFixed(1))).size>1||ch1.every(l=>l.length/shown(l)<=20),'D a longer line stays up longer than a shorter one',ch1.map(l=>`${l.length}c/${shown(l).toFixed(1)}s`).join(' '));

 // ---- E. A callout (priority 2, fixed 2.5 s) cuts into a tape; the tape comes back whole. ----
 {P.tapes=[];startChapter(chapterIndex('chapel'));skipScenes();calm();settle();
  const tape0=inter.find(o=>o.kind==='tape'&&o.id===0);if(!aimAt(tape0))throw Error('no focus on tape 0');
  tapE();const tapeText=sub();startWatch();watch(2);speak('NICO: ¡Arrancó las tablas! ¡Escóndete!',2,2.5);tick(1);const callNow=sub();watch(16);
  const call=tr('NICO: ¡Arrancó las tablas! ¡Escóndete!'),back=segs.filter(s=>s.text===tapeText&&s.t0>2.5);
  T(callNow===call,'E a callout replaces a tape on screen at once',`on screen 1 frame after the callout: "${brief(callNow)}"`);
  T(Math.abs(shown(call)-2.5)<.1,'E the callout stays its fixed 2.5 s',`visible ${shown(call).toFixed(2)} s`);
  T(back.reduce((t,s)=>t+s.t1-s.t0,0)>=8.9,'E the tape comes back after the callout and stays its full time',`after the callout the transcript was visible ${back.reduce((t,s)=>t+s.t1-s.t0,0).toFixed(2)} s`)}
 // ---- F. A scene that starts while a line is up: the line plays again when control returns. ----
 {P.tapes=[];startChapter(chapterIndex('chapel'));skipScenes();calm();startWatch();watch(1);const first=sub();
  play('fall',()=>resumePlay());skipScenes();calm();startWatch();watch(8);
  T(!!first&&shown(first)>=readT(first,true)-.1,'F a line cut off by a scene plays again after it',`"${brief(first)}" visible ${shown(first).toFixed(2)} s after the scene`)}
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
