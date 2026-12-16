// Finding 26: non-harvest story pickups (kind 'obj') give no on-screen feedback.
// For every 'obj' item of every chapter the probe presses E at the real item twice over:
//   early  = at chapter start, before its goal is the current one (the finding-8 situation)
//   inTurn = when its goal is current
// and records what the player gets: #msg text, #sub text, objective panel change, sound effects asked for.
// Bat / bottle / padkey / harvest parts are measured the same way as the reference ("this is what feedback looks like").
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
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
// The game's own sound hook, replaced by a recorder (audio never starts without a user gesture anyway).
const fxCalls=[];sound={async play(n){fxCalls.push(n)},whistle(){},hunt(){},leave(){},game(){}};
// Press E at the item and report every feedback channel.
function pickup(o){
 if(!aimAt(o))return null;
 sayQ.length=0;sayT=0;subT=0;$('sub').classList.remove('on');$('sub').textContent='';   // quiet start: nothing queued from before
 msgT=0;$('msg').style.opacity=0;$('msg').textContent='';tick(2);
 const obj0=$('obj').innerHTML;fxCalls.length=0;$('obj').classList.remove('on');
 const prompt=$('prompt').textContent;
 tapE();
 const msgNow=msgT>0?$('msg').textContent:'';
 tick(30);                                              // one second: lets a queued radio line appear
 return {prompt,taken:!o.on,msg:msgNow||(msgT>0?$('msg').textContent:''),sub:$('sub').classList.contains('on')?$('sub').textContent:'',
  objChanged:$('obj').innerHTML!==obj0,fx:[...new Set(fxCalls)].join('+')}
}
const short=s=>s.length>52?s.slice(0,50)+'…':s;
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 let objCases=0,objWithMsg=0;
 for(let i=0;i<CAMPAIGN.length;i++){
  P.tapes=[];startChapter(i);skipScenes();calm();
  const c=chap(),ids=inter.filter(o=>o.kind==='obj').map(o=>o.id);
  if(!ids.length)continue;
  log(`== ch${c.chapter} ${c.id} (${Z.id})`);
  for(const id of ids){
   const goal=c.goals.find(g=>g.id===id||g.ids?.includes(id));
   for(const mode of ['early','inTurn']){
    P.tapes=[];startChapter(i);skipScenes();calm();
    if(mode==='inTurn'){if(!goal)continue;finishUpTo(goal.id)}
    else if(current()===goal)continue;                        // already the current goal at chapter start: no "early" case
    if(c.harvest&&id==='correa')P.unlocked=true;
    const o=inter.find(o=>o.id===id&&o.kind==='obj'),r=o&&pickup(o);calm();
    if(!r){log(`  ${id} ${mode}: could not focus`);continue}
    if(id==='recorder'){
     T(r.taken&&cut?.name==='lostTape'&&$('tapePlay').innerText.includes('T. IBARRA')&&!$('tapePlay').hidden,'taking the camcorder shows the named tape instead of the normal HUD',r.prompt);
     skipScenes();
     r.msg=msgT>0?$('msg').textContent:''
    }
    const named=!!r.msg;
    if(!c.harvest){objCases++;if(named)objWithMsg++}
    const line=`${id} ${mode}: prompt "${r.prompt}" taken=${r.taken} msg="${short(r.msg)}" sub="${short(r.sub)}" objPanelChanged=${r.objChanged} fx=${r.fx||'-'}`;
    if(c.harvest)log('  REF '+line);
    else T(named,`ch${c.chapter} ${id} ${mode}: taking it shows a message`,line.slice(line.indexOf('prompt')));
    if(cut){skipScenes();calm()}
   }
  }
 }
 // Reference pickups that do speak.
 P.tapes=[];startChapter(chapterIndex('harvest'));skipScenes();calm();
 for(const kind of ['bat','bottle','padkey','tape']){const o=inter.find(o=>o.kind===kind),r=o&&pickup(o);if(!r){log(`  REF ${kind}: could not focus (waits for its goal)`);continue}log(`  REF ${kind}: msg="${short(r.msg)}" sub="${short(r.sub)}" objPanelChanged=${r.objChanged} fx=${r.fx||'-'}`)}
 {const o=inter.filter(o=>o.kind==='bottle'&&o.on)[0],r=o&&pickup(o);if(r)log(`  REF second bottle: msg="${short(r.msg)}" objPanelChanged=${r.objChanged} fx=${r.fx||'-'}`)}
 log(`SUMMARY non-harvest obj pickups with a #msg: ${objWithMsg}/${objCases}`);
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
