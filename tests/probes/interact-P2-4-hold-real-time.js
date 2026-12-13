// Play test 2, item 4: holding E for 3.3 s of wall time at the chapter 6 radio (a 3 s hold) did not finish it; 6 s
// did. The game clock is capped at .05 s a frame, so on slow frames a hold ran at game speed, slower than the wall.
// A hold must follow real time, capped per frame so that one stall cannot finish it. And "Lo dejaste a medias."
// stayed up long enough to be read as current: it must be short and gone as soon as a new hold starts.
// The probe drives the real E key at the radio of chapter 6 with a fake clock (clock.getDelta) of 10, 30 and one
// 5 s frame, and reads P.busy, the goal and #msg.
// Run: tests/probe.sh interact-P2-4-hold-real-time
{
const lines=[];
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
let DT=1/30;
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>DT;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const shown=()=>$('msg').style.opacity==='1'?$('msg').textContent:'';
function aimAt(o){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
  const a=k*Math.PI/4;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));
  DT=1/30;tick(2);if(focus===o)return true}
 return false}
function atRadio(){
 startChapter(chapterIndex('station'));skipScenes();calm();
 for(const g of chap().goals){if(g.id==='radio')break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}advance();calm();
 const o=itemFor('radio');if(current()?.id!=='radio'||current().hold!==3||!aimAt(o))throw Error('probe setup: aimed at the radio of the 3 s radio goal');
 sayQ.length=0;return o}
// Hold E for `wall` seconds of frames of `dt`; returns whether the goal finished and the hold left.
function hold(dt,wall){DT=dt;key('keydown','KeyE');let n=Math.round(wall/dt);while(n--&&!P.done.radio){tick(1);calm()}
 const r={done:!!P.done.radio,left:P.busy?.left};key('keyup','KeyE');DT=1/30;tick(1);return r}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 atRadio();let r=hold(.1,3.3);
 T(r.done,'at 10 frames a second, 3.3 s of holding E finishes a 3 s hold',r.done?'finished':'not finished, '+r.left?.toFixed(2)+' s left');
 atRadio();r=hold(1/30,2.9);
 T(!r.done,'at 30 frames a second, 2.9 s of holding E does not finish it yet',r.done?'finished early':'not yet, '+r.left?.toFixed(2)+' s left');
 atRadio();DT=1/30;key('keydown','KeyE');tick(3);DT=5;tick(1);calm();DT=1/30;const stall={done:!!P.done.radio,left:P.busy?.left};key('keyup','KeyE');tick(1);
 T(!stall.done&&stall.left>3-.1-.3,'one stalled 5 s frame does not finish a 3 s hold (it adds at most a quarter second)',stall.done?'finished by the stall':stall.left.toFixed(2)+' s left');
 // Let go half way: the line says so, briefly; a new hold clears it at once.
 atRadio();hold(1/30,1);const said=shown();let n=0;while(shown()===said&&said&&n<300){tick(1);n++}
 T(said==='Lo dejaste a medias.'&&n/30<=1.2,'"Lo dejaste a medias." shows for at most 1.2 s',`"${said}" for ${(n/30).toFixed(2)} s`);
 hold(1/30,1);key('keydown','KeyE');tick(1);const now=$('msg').textContent,busy=!!P.busy;key('keyup','KeyE');
 T(busy&&!now.includes('a medias'),'a new hold takes "Lo dejaste a medias." off the line at once',`holding ${busy}, line "${now}" (opacity ${$('msg').style.opacity})`);
}catch(e){lines.push('ERROR '+e.stack)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
}
