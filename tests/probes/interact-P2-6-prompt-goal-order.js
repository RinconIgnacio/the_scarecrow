// Play test 2, item 6: in chapter 3 the radio offered "Usar la radio" while the goal was the phone, then answered
// "Todavía no.". A use spot must offer its prompt only while its goal is current. A later goal's spot may still offer
// itself when that goal has an `early` line that says why not yet (the locked gate, the dry generator), and the
// optional look items are not use spots. For every chapter and every goal in turn (earlier goals marked done, as
// tests/checks.js does), every live use spot is looked at from 8 sides at 1.2 and 1.8 m with one real frame each; the
// probe reads the game's focus (what [E] acts on). One line per chapter, and one for the radio itself.
// Run: tests/probe.sh interact-P2-6-prompt-goal-order
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const skipScenes=()=>{for(let n=0;cut&&n<40;n++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
// Every pose that looks at o from where it is in reach; returns [poses tried, poses where o took the prompt].
function looks(o){let tried=0,got=0;
 for(const r of [1.2,1.8])for(let k=0;k<8;k++){const a=k*Math.PI/4;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  const h=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,h);
  camera.position.set(P.pos.x,P.eye,P.pos.z);camera.rotation.set(P.pitch,P.yaw,0);camera.updateMatrixWorld();camera.getWorldDirection(facing);
  if(aimOff(o)<0)continue;calm();frame();tried++;if(focus===o&&$('prompt').textContent)got++}
 return [tried,got]}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 let radio=null;
 for(let i=0;i<CAMPAIGN.length;i++){
  const bad=[],good=[];let quiet=0,offers=0;
  for(let k=0;k<CAMPAIGN[i].goals.length;k++){
   P.tapes=[];startChapter(i);skipScenes();calm();
   const gs=chap().goals;for(const g of gs.slice(0,k)){P.done[g.id]=1;for(const id of g.ids||[g.id])P.got[id]=1}advance();skipScenes();calm();
   const cur=current();if(!cur||cur.siege)continue;
   for(const o of inter.filter(o=>o.kind==='use'&&o.on)){
    const g=goalAt(o.id),mute=!(g&&(g===cur||g.early));const [tried,got]=looks(o);if(!tried)continue;
    if(mute){quiet++;if(got)bad.push(`${o.id} offered during ${cur.id} (its goal: ${g?.id||'none'}) from ${got}/${tried} looks`)}
    else if(g===cur){offers++;if(!got)good.push(`${o.id} gave no prompt during its own goal ${cur.id}`)}
    if(CAMPAIGN[i].id==='house'&&o.id==='radio'&&cur.id==='phone')radio={tried,got,label:labelOf(o)};
   }
  }
  T(!bad.length,`ch${CAMPAIGN[i].chapter} ${CAMPAIGN[i].id}: no use spot offers its prompt before its goal (${quiet} early spot-goal cases looked at)`,bad.slice(0,4).join('; ')||'none offered');
  T(!good.length,`ch${CAMPAIGN[i].chapter} ${CAMPAIGN[i].id}: every use spot offers its prompt during its own goal (${offers} cases)`,good.slice(0,4).join('; ')||'all offered');
 }
 T(radio&&!radio.got,'ch3: the radio offers nothing while the goal is the phone',radio?`"${radio.label}" from ${radio.got}/${radio.tried} looks`:'the radio was not looked at');
}catch(e){lines.push('ERROR '+e.stack)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
}
