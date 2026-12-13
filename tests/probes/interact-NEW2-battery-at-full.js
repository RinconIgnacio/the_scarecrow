// NEW-2: a battery picked up at full charge is consumed for nothing and still says "Batería +40%".
// game.js:586 takes the battery unconditionally and clamps the charge at 100 %; the bottle pickup two lines
// below refuses a 4th bottle and leaves it on the ground. The probe picks batteries up with real E at
// several charge levels and reads the charge, the item and the message.
// Assertions state what the game SHOULD do, so they FAIL while the defect exists.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const pct=v=>Math.round(v*100)+'%';
function aimAt(o){ for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){ const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);tick(2);if(focus===o)return true } return false }
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 P.tapes=[];startChapter(chapterIndex('harvest'));skipScenes();calm();tick(2);
 const bats=inter.filter(o=>o.kind==='bat'&&o.on);
 log(`chapter 4 starts with the camera battery at ${pct(P.bat)}, night vision ${P.nv?'on':'off'}; ${bats.length} batteries lie around the farm`);
 // 1. untouched state: first battery of the chapter, charge exactly as the game left it
 {const o=bats[0],before=P.bat;if(!aimAt(o))throw Error('cannot focus battery 0');
  const p=$('prompt').textContent;key('keydown','KeyE');key('keyup','KeyE');tick(1);
  const gain=P.bat-before;
  T(gain>0||o.on,'a battery picked up with the charge the chapter starts with either adds charge or stays on the ground',
   `prompt "${p}"; charge ${pct(before)} -> ${pct(P.bat)} (gained ${pct(gain)}); battery ${o.on?'still there':'gone'}; message "${$('msg').textContent}"`)}
 // 2. other charge levels (charge set by the probe, pickup through real E)
 let i=1;
 for(const level of [1,.9,.75,.6,.3]){
  const o=bats[i++];
  if(level<1)P.bat=level;else if(P.bat<.999)throw Error('expected the charge to be full after the first pickup, got '+P.bat); // 100 % is reached by play alone
  tick(1);if(!aimAt(o))throw Error('cannot focus battery '+i);
  const b0=P.bat;key('keydown','KeyE');key('keyup','KeyE');tick(1);const gain=P.bat-b0,said=$('msg').textContent;
  const honest=Math.abs(gain-.4)<.011||!/40/.test(said);
  T((gain>0||o.on)&&honest,`battery picked up at ${pct(level)}${level<1?' (charge set by the probe)':' (right after the first pickup, nothing set by the probe)'}: the message matches what was gained, and nothing is taken for no gain`,
   `charge ${pct(b0)} -> ${pct(P.bat)} (gained ${pct(gain)}); battery ${o.on?'still there':'gone'}; message "${said}"`);
 }
 // 3. reference: the 4th bottle is refused and stays
 {const bs=inter.filter(o=>o.kind==='bottle'&&o.on);P.bottles=3;updObj();const o=bs[0];if(!aimAt(o))throw Error('cannot focus bottle');
  key('keydown','KeyE');key('keyup','KeyE');tick(1);
  T(o.on&&P.bottles===3,'reference: a bottle picked up with 3 already carried stays on the ground and says why',`bottles ${P.bottles}; bottle ${o.on?'still there':'gone'}; message "${$('msg').textContent}"`)}
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
