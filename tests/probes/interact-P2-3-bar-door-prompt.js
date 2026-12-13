// Play test 2, item 3: standing inside, in the open front doorway, the board goal offered "[Mantén E] Atrancar la
// puerta"; after the whole hold it answered "Párate adentro, frente a la puerta.". The prompt must be offered only
// where barring works, and a hold that is offered must bar the door; with the door open, barring shuts it.
// In chapter 3's board goal, the front door is opened from inside, the player stands on a line through the doorway
// (outside on the porch, in the doorway, just inside, in the room), looks at the door's board spot, and if the
// game offers that spot, holds the real E key for the hold time and reads P.got, the door and #msg.
// Run: tests/probe.sh interact-P2-3-bar-door-prompt
{
const lines=[];
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
function atBoardGoal(open=true){
 startChapter(chapterIndex('house'));skipScenes();calm();
 for(const g of chap().goals){if(g.id==='board')break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}advance();calm();tick(2);
 if(current()?.id!=='board')throw Error('probe setup: chapter 3 at the board goal');
 P.pos.set(-32,0,34.2);P.yaw=Math.PI;tick(2);if(open)doors.toggle(casaDoor,P);for(let n=0;n<60&&casaDoor.speed;n++)tick(1);
 if(casaDoor.open!==open||casaDoor.t!==+open)throw Error('probe setup: the front door is '+(open?'open':'shut'));sayQ.length=0}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 const res=[];
 for(const [z,open] of [[37.8,1],[36.9,1],[36.2,1],[35.9,1],[35.6,1],[35.3,1],[34.8,1],[34,1],[37.8,0],[35.6,0],[34.5,0]]){
  atBoardGoal(!!open);const o=itemFor('puerta');P.pos.set(-32,0,z);collide(P.pos,.35);
  const h=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,h);calm();tick(2);
  const offered=focus===o,prompt=$('prompt').textContent;let barred=false,said='',shut=false;
  if(offered){key('keydown','KeyE');for(let n=0;n<Math.ceil(3.3*30)&&!P.got.puerta;n++){tick(1);calm()}said=$('msg').style.opacity==='1'?$('msg').textContent:'';key('keyup','KeyE');
   for(let n=0;n<60;n++)tick(1);barred=!!P.got.puerta&&casaDoor.locked;shut=!casaDoor.open&&casaDoor.t===0}
  res.push({z,open,at:P.pos.z,offered,barred,shut,said,prompt,other:focus?.kind==="door"?"door "+focus.label:focus?.id||"nothing"});
 }
 const row=r=>`door ${r.open?'open':'shut'}, z ${r.z} (stood at ${r.at.toFixed(2)}): ${r.offered?`offered "${r.prompt}", ${r.barred?'barred':'NOT barred'}, door ${r.shut?'shut':'still open'}${r.said?`, said "${r.said}"`:''}`:`no bar prompt (focus: ${r.other}, "${r.prompt}")`}`;
 const broken=res.filter(r=>r.offered&&!(r.barred&&r.shut));
 T(!broken.length,'wherever the door\'s board spot is offered, holding E bars the door and shuts it',broken.map(row).join('; ')||res.filter(r=>r.offered).length+' offered poses, all barred');
 const out=res.filter(r=>r.z>36.5);
 T(out.every(r=>!r.offered),'outside on the porch the door\'s board spot is not offered',out.map(row).join('; '));
 const inside=res.filter(r=>r.open&&r.z<=34.8);
 T(inside.every(r=>r.offered&&r.barred&&r.shut),'just inside, with the door open, the bar prompt is offered and the hold shuts and bars the door',inside.map(row).join('; '));
 const shut=res.filter(r=>!r.open&&r.z<36);
 T(shut.every(r=>r.offered&&r.barred&&r.shut),'inside, with the door shut, the bar prompt is offered and the hold bars it',shut.map(row).join('; '));
 for(const r of res)lines.push('INFO '+row(r));
}catch(e){lines.push('ERROR '+e.stack)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
}
