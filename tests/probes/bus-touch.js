// Drive the touch controls through the bus and the walk to the house.
// Draw calls are skipped. Keep the normal hunter and one reproducible seed per route.
{
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 function touch(el,type,x,y){
  const t=new Touch({identifier:el===$('joy')?1:2,target:el,clientX:x,clientY:y});
  el.dispatchEvent(new TouchEvent('touch'+type,{changedTouches:[t],bubbles:true,cancelable:true}))
 }
 function tap(id){
  const el=$(id),r=el.getBoundingClientRect();
  for(const type of ['start','end'])touch(el,type,r.x+r.width/2,r.y+r.height/2)
 }
 function forward(on){
  const el=$('joy'),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  touch(el,on?'start':'end',x,y);
  if(on)touch(el,'move',x,y-58)
 }
 function face(x,z){
  const turn=Math.atan2(P.pos.x-x,P.pos.z-z)-P.yaw;
  const dx=-Math.atan2(Math.sin(turn),Math.cos(turn))/(.000055*aimSensitivity());
  const n=Math.ceil(Math.abs(dx)/(innerWidth*.38)),el=renderer.domElement;
  for(let i=0;i<n;i++){
   touch(el,'start',innerWidth/2,innerHeight/2);
   touch(el,'move',innerWidth/2+dx/n,innerHeight/2);
   touch(el,'end',innerWidth/2+dx/n,innerHeight/2)
  }
 }
 const status=()=>[coachDir.state,current()?.id,focus?.id,P.pos.x.toFixed(2),P.pos.z.toFixed(2),C.state,deathAt].join(' ');
 function until(condition,label,frames=900){
  while(frames--&&S.running&&!P.dead&&!condition())frame();
  if(!condition())throw Error(label+' '+status())
 }
 function walk(x,z,r=.15){
  face(x,z);forward(true);
  let count=0;
  until(()=>{
   if(Math.hypot(x-P.pos.x,z-P.pos.z)<r||P.won)return true;
   if(count++%15===14)face(x,z)
  },'walk '+x+','+z,1200);
  forward(false)
 }
 function useSpot(id){
  const o=itemFor(id);face(o.pos.x,o.pos.z);frame();
  until(()=>focus?.id===id,'prompt '+id,8);tap('tbE');frame()
 }
 for(const [choice,move,initial,stop=true] of [['rear',false,1],['horn',false,2],['rear',true,3],['rear',false,4,false],['horn',false,5]])try{
  let seed=initial;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  lines.push('route '+choice+(move?' walking':' still')+(stop?'':' Dani leaves'));
  if(P.won)$('again').click();else $('busEscape').click();
  until(()=>C.g.visible,'road sighting');
  tap('tbZoom');check(P.zoom,'touch zoom at the windshield');
  until(()=>coachDir.state==='pass','follow road figure');tap('tbZoom');
  walk(16.6,-87.6);
  until(()=>coachDir.people.dani.panic,'Dani leaves his seat');
  check($('msg').textContent===tr('Acércate a Dani y detenlo.'),'warn as Dani gets up');
  if(stop)useSpot('dani');
  else{
   until(()=>coach.door.rotation.y!==0,'Dani opens the front door');
   const gap=new THREE.Vector3(coach.X+coach.W/2-.12,0,coach.front+1.1);
   collide(gap,.35);
   check(gap.x<coach.X+coach.W/2-.3,'Dani cannot lock Lucía outside the front door')
  }
  until(()=>coachDir.state==='window','watch the glass');
  check(current()?.id==='window'&&!offered(itemFor('rear'))&&!offered(itemFor('horn')),'no false exit prompts during the window attack');
  until(()=>coachDir.state==='choose','window break');
  check(coachDir.people.dani.alive===stop&&coach.windows.some(w=>w.broken),'Dani only stays if stopped before the window breaks');
  if(choice==='horn'){walk(16.6,-94.6);useSpot('horn');check($('msg').textContent===tr('Ramón se queda. Sal por atrás.'),'horn directs the player back');walk(16.6,-85.15)}
  else{walk(16.6,-85.15);useSpot('rear')}
  check(coachDir.summary().decision===choice&&current()?.id==='house','choose '+choice+' once and show the destination');
  tap('tbC');walk(13,-85.15);walk(3,-70);
  until(()=>coachDir.state==='over','low pass');
  check($('msg').textContent===tr('Agáchate y no te muevas.'),'show the low pass warning before the dive');
  if(move){tap('tbC');forward(true)}
  check(P.crouch!==move,'crouch toggle at the low pass');
  until(()=>coachDir.state==='escape','let the hunter pass');
  if(move){forward(false);tap('tbC')}
  check(coachDir.summary().taken.includes('Dani')===(!stop||move),'Dani is taken if he leaves or the group walks during the low pass');
  if(initial===5){
   // A short burst is safe. Holding Run within earshot turns it back.
   tap('tbC');face(-4,-55);forward(true);touch($('tbRun'),'start',0,0);
   for(let i=0;i<12;i++)frame();
   check(C.state==='wait','a short dash does not trigger a return');
   until(()=>C.state==='hunt','sprint calls it back',50);
   check(C.fly&&C.g.visible&&C.hold>0&&C.last.distanceTo(P.pos)<1,'warn before a return flight to the noisy spot');
   touch($('tbRun'),'end',0,0);forward(false);
   continue
  }
  walk(-4,-55);walk(-30,-13);walk(-37,22,1);
  const r=coachDir.summary();
  lines.push(JSON.stringify(r));
  const party=Object.values(coachDir.people).filter(p=>r.alive.includes(p.name));
  const expected=4-Number(move||!stop)-Number(choice==='horn');
  check(P.won&&r.alive.length===expected,'reach the lit house with the expected passengers');
  const report=$('winStory').textContent;
  check(report.includes('Lucía')&&r.alive.every(name=>report.includes(name))&&
   (expected===4?report.includes(tr('RAMÓN: Cinco con el chofer.')):report.includes(tr(choice==='horn'?'Se quedó en el autobús':'Desaparecidos'))),'roll call reflects this escape');
  check(r.stayed.includes('Ramón')===(choice==='horn'),'Ramón stays behind only for the horn');
  check(party.every(p=>p.fig.visible&&p.fig.position.distanceTo(P.pos)<10),'everyone counted as safe is physically with Lucía');
 }catch(e){lines.push('FAIL '+e.message+' '+e.stack.split('\n')[1])}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
