// NEW-1: in chapter 3 (LA CASA) the "board the door" spot sits 1 m inside the house front door and is live
// from the start of the chapter, long before its goal. Any focusable item beats doors.focus() (game.js:1380),
// so from inside the house the front door's own [E] prompt is replaced by "[E] Atrancar la puerta" and E answers
// "Todavía no." instead of opening the door. The probe walks the player to the door with real key events,
// presses real E, and also samples every standing pose where the door itself would offer its prompt.
// Assertions state what the game SHOULD do, so they FAIL while the defect exists.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
const finishUpTo=id=>{calm();for(const g of chap().goals){if(g.id===id)break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}advance();calm()};
const f=(n,d=2)=>Number(n).toFixed(d);
const prompt=()=>$('prompt').textContent,note=()=>$('msg').textContent;
const pressE=()=>{key('keydown','KeyE');key('keyup','KeyE')};
let door,puerta,initial='';
const shut=()=>{if(door.open){doors.toggle(door,P,false)}tick(90);if(door.open||door.t)throw Error('could not close the door for the next sample')};
const swing=()=>{if(!door.open){doors.toggle(door,P,false)}tick(90);if(!door.open)throw Error('could not open the door')};
function begin(goal){
 P.tapes=[];startChapter(chapterIndex('house'));skipScenes();if(goal)finishUpTo(goal);calm();tick(2);
 door=doors.entries.find(d=>!d.low&&Math.abs(d.x+32)<.2&&Math.abs(d.z-36)<.2);puerta=inter.find(o=>o.id==='puerta');
 if(!door||!puerta)throw Error('front door or board spot not found');
 initial=`as the chapter starts the front door is ${door.open?'open':'closed'} and the player is at (${f(P.pos.x,1)}, ${f(P.pos.z,1)}) inside the house`;
 P.hidden=null;P.pos.set(-32,0,32);tick(2);shut();
}
// Every pose on a grid where the door would offer its prompt; view straight at the door centre.
function sample(side,goal){
 const r={offers:0,doorPrompt:0,spotPrompt:0,other:0,opened:0,texts:new Set(),msgs:new Set(),ok:[],bad:[]};
 const zs=side==='inside'?[33.8,34,34.2,34.4,34.6,34.8,35,35.2,35.4,35.6]:[36.4,36.6,36.8,37,37.2,37.4,37.6,37.8,38];
 for(const z of zs)for(let x=-33.2;x<=-30.79;x+=.2){
  P.pos.set(x,0,z);collide(P.pos,.35);if(Math.hypot(P.pos.x-x,P.pos.z-z)>1e-3)continue;
  P.yaw=Math.atan2(P.pos.x-door.x,P.pos.z-door.z);P.pitch=0;tick(2);
  if(doors.focus()!==door)continue;
  r.offers++;const was=door.open,p=prompt();r.texts.add(p);
  if(focus===door)r.doorPrompt++;else if(focus===puerta)r.spotPrompt++;else r.other++;
  pressE();tick(1);
  if(door.open!==was||door.speed){r.opened++;r.ok.push(`(${f(x,1)}, ${f(z,1)})`);tick(90);was?swing():shut();P.busy=null}
  else{r.msgs.add(note());r.bad.push(`(${f(x,1)}, ${f(z,1)})`);if(P.busy){P.busy=null}}
 }
 return r
}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();

 // ---- 1. the real walk: chapter 3 at the "find a fuse" goal, which is outside the house ----
 begin('fuse');
 log(`chapter 3, goal now: "${tr(current().text)}" (its three places are the barn, the windmill and the truck, all outside)`);
 log(initial);
 log(`front door at (${f(door.x,1)}, ${f(door.z,1)}), closed=${!door.open}; board spot "${tr(puerta.label)}" at (${f(puerta.pos.x,1)}, ${f(puerta.pos.y,1)}, ${f(puerta.pos.z,1)}), live=${puerta.on}, ${f(Math.hypot(puerta.pos.x-door.x,puerta.pos.z-door.z))} m inside the door; its goal "${tr(chap().goals.find(g=>g.ids?.includes('puerta')).text)}" is ${chap().goals.findIndex(g=>g.ids?.includes('puerta'))-chap().goals.indexOf(current())} goals later`);
 P.pos.set(-32,0,31.5);P.yaw=Math.PI;P.pitch=0;tick(2);
 const seen=[];let opened=false,presses=0,answers=new Set(),last='';
 key('keydown','KeyW');
 for(let n=0;n<240&&!opened;n++){
  tick(1);const p=prompt();
  if(p!==last){seen.push(`z ${f(P.pos.z,1)}: ${p||'(no prompt)'}`);last=p}
  if(p&&n%6===0){presses++;pressE();tick(1);if(door.open||door.speed)opened=true;else if(note())answers.add(note())}
 }
 key('keyup','KeyW');
 log('   walking straight at the door from the hallway (W held, level camera), prompts seen: '+seen.join('  |  '));
 T(opened,'ch3 fuse goal: walking up to the closed front door from inside and pressing E opens it',
  `${presses} presses of E, door ${opened?'opened':'stayed shut'}; stopped at z ${f(P.pos.z,2)} against the door; the game answered: ${[...answers].map(a=>'"'+a+'"').join(', ')||'-'}`);

 // ---- 2. every pose where the door offers its prompt, inside, door closed ----
 for(const goal of [null,'fuse','call']){
  begin(goal);const r=sample('inside',goal);
  T(r.spotPrompt===0&&r.opened===r.offers,`ch3 goal "${current().id}", inside, door closed: where the door is in reach and faced, [E] opens it`,
   `${r.offers} poses in reach of the door: door prompt ${r.doorPrompt}, board-spot prompt ${r.spotPrompt}, other ${r.other}; E opened the door from ${r.opened}; prompts: ${[...r.texts].map(a=>'"'+a+'"').join(', ')}; answers when it did not open: ${[...r.msgs].map(a=>'"'+a+'"').join(', ')||'-'}; door opens only from: ${r.ok.join(' ')||'nowhere'}`);
 }
 // ---- 3. looking down or crouching as a way out ----
 begin('fuse');
 {const out=[];
  for(const [name,crouched] of [['standing',false],['crouched',true]]){
   if(P.crouch!==crouched){key('keydown','KeyC');key('keyup','KeyC')}tick(45);
   for(const z of [34,34.6,35.2]){
    P.pos.set(-32,0,z);P.yaw=Math.PI;let got=null;
    for(let pitch=0;pitch>=-1.4;pitch-=.1){P.pitch=pitch;tick(2);if(focus===door){got=pitch;break}}
    out.push(`${name} at z ${z}: ${got===null?'never the door, at any pitch':'door prompt once looking '+Math.round(-got*180/Math.PI)+'° down'}`)
   }
  }
  if(P.crouch){key('keydown','KeyC');key('keyup','KeyC');tick(45)}
  log('   facing the door on its centre line, tilting the view down in 0.1 rad steps: '+out.join('; '))}
 // ---- 4. from outside ----
 begin('call');
 {const r=sample('outside','call');
  T(r.spotPrompt===0&&r.opened===r.offers,'ch3 goal "call", outside, door closed: [E] opens it',`${r.offers} poses: door prompt ${r.doorPrompt}, board-spot prompt ${r.spotPrompt}; E opened it from ${r.opened}`)}
 begin('call');swing();
 {const r=sample('outside','call');
  T(r.spotPrompt===0&&r.opened===r.offers,'ch3 goal "call", outside, door open: [E] closes it',`${r.offers} poses: door prompt ${r.doorPrompt}, board-spot prompt ${r.spotPrompt}; E moved the door from ${r.opened}; prompts: ${[...r.texts].map(a=>'"'+a+'"').join(', ')}; answers: ${[...r.msgs].map(a=>'"'+a+'"').join(', ')||'-'}`)}
 begin('call');swing();
 {const r=sample('inside','call');
  T(r.spotPrompt===0&&r.opened===r.offers,'ch3 goal "call", inside, door open ("Entra. Cierra la puerta."): [E] closes it',`${r.offers} poses: door prompt ${r.doorPrompt}, board-spot prompt ${r.spotPrompt}; E moved the door from ${r.opened}; answers: ${[...r.msgs].map(a=>'"'+a+'"').join(', ')||'-'}`)}
 // ---- 5. reference: the same door in chapter 4, where no board spot exists ----
 P.tapes=[];startChapter(chapterIndex('harvest'));skipScenes();calm();tick(2);
 door=doors.entries.find(d=>!d.low&&Math.abs(d.x+32)<.2&&Math.abs(d.z-36)<.2);puerta=inter.find(o=>o.id==='puerta')||{};
 P.pos.set(-32,0,32);tick(2);shut();
 {const r=sample('inside','harvest');
  T(r.opened===r.offers&&r.offers>0,'reference, chapter 4 (no board spot), inside, door closed: [E] opens it',`${r.offers} poses: door prompt ${r.doorPrompt}; E opened it from ${r.opened}; prompts: ${[...r.texts].map(a=>'"'+a+'"').join(', ')}`)}
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
