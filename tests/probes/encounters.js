// Sample the real shuffle without forcing a particular seed or an attack.
// The open road supports all five draws. The same walk should see each once
// before a repeat, even if we discover them in a different order every run.
{
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 const start=()=>{
  newRun();startChapter(chapterIndex('chapel'),'start');while(cut)endCut();
  P.pos.set(.4,0,68);P.pitch=P.yaw=0;P.moving=true;focus=null;
 };
 const ticks=n=>{for(let i=0;i<n&&!P.dead;i++){S.t+=1/30;encounters.tick(1/30)}};
 const draw=()=>{
  P.pitch=P.yaw=0;P.crouch=false;cameraMode(true,false);
  P.moving=true;S.t+=31;
  for(let i=0;i<150&&!encounters.active;i++)ticks(1);
  if(!encounters.active)throw Error('No encounter on the open road');
  return encounters.active
 };
 const escape=k=>{
  if(k==='signal')act('KeyQ');
  if(k==='gaze')P.pitch=-1;
  if(k==='swoop')act('KeyC');
  ticks(165)
 };
 const lethal=['gaze','swoop','signal'];
 try{
  start();ticks(450);
  check(!encounters.active,'opening road shadow has priority');
  P.moving=false;ticks(600);check(!encounters.active,'no surprise while standing still');
  const bag=[];
  for(let i=0;i<5;i++){
   const k=draw();bag.push(k);
   check($('omen').hidden!==lethal.includes(k),'only a lethal draw displays a warning '+k);
   ticks(30);escape(k);
   check(!P.dead&&!encounters.active&&$('omen').hidden&&!story.double.visible,'safe response and cleanup '+k);
   ticks(150);check(!encounters.active,'cooldown after '+k)
  }
  check(new Set(bag).size===5,'all five draws before a repeat '+bag.join(','));
  const first=draw();check(first!==bag[4],'no repeat at shuffle boundary');
  P.hidden={};ticks(1);P.hidden=null;check(!encounters.active,'a hiding place interrupts the encounter');
  const deaths=new Set();
  for(let i=0;i<12&&deaths.size<3;i++){
   const k=draw();
   if(!lethal.includes(k)){escape(k);continue}
   ticks(99);check(!P.dead&&!$('omen').hidden,'at least three seconds to react '+k);
   ticks(40);check(P.dead&&deathAt===k&&!!OVER_LINES[k],'ignoring the warning ends the tape '+k);
   deaths.add(k);
   cpRestore(tapeRun.cp);
   check(!P.dead&&!encounters.active&&$('omen').hidden&&!$('hud').classList.contains('interference'),'clean rewind '+k);
   focus=null;P.pos.set(.4,0,68)
  }
  check(deaths.size===3,'all three lethal encounters exercised');
  const previous=draw();encounters.reset();
  check(draw()!==previous,'a fresh draw after a reset does not repeat the last encounter');
  C.state='hunt';ticks(1);check(!encounters.active,'a real hunt takes priority');
  start();P.busy={};ticks(1000);check(!encounters.active,'held interaction protected');P.busy=null;
  draw();play('intro',()=>{});check(!encounters.active&&$('omen').hidden,'cutscene cancels every pending cue')
 }catch(e){lines.push('THROW '+e.stack)}
 S.running=false;const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
