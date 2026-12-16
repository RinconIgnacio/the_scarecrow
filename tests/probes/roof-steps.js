{
const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};
 S.started=true;
 const step=()=>{S.t+=1/30;cUpdate(1/30)};
 const sounds=[],record=(name,volume,opts)=>sounds.push({name,volume,...opts});
 startChapter(chapterIndex('house'),'start');while(cut)endCut();
 const playSound=sound.play;sound.play=record;
 P.yaw=0;camera.position.y=1.62;
 for(let n=0;n<84;n++)step();
 check(roofDust.visible&&roofDust.position.y<houseRoof.h&&dustPosition.getY(0)<0,'Plaster falls below the first step');
 for(let n=84;n<300;n++)step();
 check(!roofDust.visible,'The ceiling clears during silence');
 const boots=()=>sounds.filter(o=>o.name.startsWith('boots'));
 const kitchen=boots();
 check(kitchen.length===9&&kitchen.every(o=>o.pos[1]>2&&o.muffle&&o.volume>0),'Nine muffled boot impacts above the kitchen');
 check(kitchen[0].pos[0]<0&&kitchen.at(-1).pos[0]>0,'Boots move from left to right across the room');
 check(sounds.filter(o=>o.name.startsWith('wood')).length===9&&sounds.some(o=>o.name==='rattle'),'Each step loads the roof and loose fittings respond');
 check(C.state==='wait'&&!P.dead,'The first crossing leaves the phone objective safe');
 const setup=()=>{
  startChapter(chapterIndex('harvest'),'start');while(cut)endCut();
  P.pos.set(-30,0,30);P.hidden=null;P.yaw=0;
  Object.assign(C,{state:'roam',fly:true,firstPass:false,aware:0,grace:0,awayT:0,y:6.94});
  C.g.visible=true;C.pos.set(-32,0,35.65);
  C.roost={phase:'watch',ridge:ridges.find(r=>r.b===houseRoof&&r.side===1),time:2.24};
  sounds.length=0;step();
 };
 const random=Math.random;
 function cross(roll,sprint=false,leave=false){
  setup();P.sprint=sprint;
  if(leave)P.pos.set(-32,0,42);
  for(let n=0;n<330&&C.roofWalk;n++){
   Math.random=()=>roll;step();Math.random=random
  }
  P.sprint=false
 }
 try{
  cross(.7);
  check(!C.raid&&C.fly&&boots().length>=6,'A quiet roof crossing can end in a flyaway');
  cross(.7,true);
  check(C.raid&&C.pos.distanceTo(C.raid.b.out)<.01&&C.y===0,'Running during that crossing provokes a visit at the chosen pane');
  check(!cpSafe(),'An attack at the sill cannot become a checkpoint');
  cross(.1,false,true);
  check(!C.raid&&C.fly,'Leaving before it reaches the edge avoids the break-in');
  cross(.1);
  check(!!C.raid,'A quiet player can still draw a break-in');
  for(let n=0;n<36;n++)step();
  check(C.raid?.b.shattered&&sounds.some(o=>o.name==='glass'),'The crossing leads to a real shatter');
  setup();startChapter(chapterIndex('drain'));while(cut)endCut();
  check(!C.roofWalk&&!C.raid,'A chapter change clears the crossing')
 }finally{Math.random=random;sound.play=playSound}
}catch(e){lines.push('THROW '+e.stack)}
S.running=false;const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
