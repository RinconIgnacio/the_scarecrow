// Drive keyboard or touch controls through the bus and the walk to the house.
// Draw calls are skipped. Keep the normal hunter and one reproducible seed per route.
{
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
 function touch(el,type,x,y){
  if(!TOUCH&&el===$('tbRun'))return key('ShiftLeft',type==='start');
  const t=new Touch({identifier:el===$('joy')?1:2,target:el,clientX:x,clientY:y});
  el.dispatchEvent(new TouchEvent('touch'+type,{changedTouches:[t],bubbles:true,cancelable:true}))
 }
 function tap(id){
  if(!TOUCH){
   const code={tbE:'KeyE',tbC:'KeyC',tbZoom:'KeyZ'}[id];key(code,true);key(code,false);return
  }
  const el=$(id),r=el.getBoundingClientRect();
  for(const type of ['start','end'])touch(el,type,r.x+r.width/2,r.y+r.height/2)
 }
 function forward(on){
  if(!TOUCH)return key('KeyW',on);
  const el=$('joy'),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
  touch(el,on?'start':'end',x,y);
  if(on)touch(el,'move',x,y-58)
 }
 function face(x,z){
  if(!TOUCH){P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);return}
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
  while(frames--&&(S.running||cut)&&!condition())frame();
  if(!condition())throw Error(label+' '+status())
 }
 function walk(x,z,r=.15){
  face(x,z);forward(true);
  let count=0;
  until(()=>{
   if(Math.hypot(x-P.pos.x,z-P.pos.z)<r||chap().id==='house')return true;
   if(count++%15===14)face(x,z)
  },'walk '+x+','+z,1200);
  forward(false)
 }
 function useSpot(id){
  const o=itemFor(id);face(o.pos.x,o.pos.z);frame();
  until(()=>focus?.id===id,'prompt '+id,8);tap('tbE');frame()
 }
 for(const [choice,move,initial,stop=true] of [['rear',false,1],['horn',false,2],['rear',true,3],['rear',false,4,false],['rear',true,5]])try{
  let seed=initial;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  lines.push('route '+choice+(move?' walking':' still')+(stop?'':' Dani leaves'));
  if(S.running){pauseGame();toTitle()}
  newRun();startChapter(chapterIndex('twelve'),'start');
  walk(.1,-3.3);useSpot('dispatch');
  until(()=>!cut,'dispatch');
  walk(0,3.65);useSpot('board12');until(()=>!cut,'coach');
  check(Z.farm&&coachDir.state==='settle'&&!C.g.visible,'arrive without a reveal');
  tap('tbZoom');check(P.zoom,'optical zoom at the windshield');
  until(()=>coachDir.state==='pass','first shadow');tap('tbZoom');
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
  until(()=>coachDir.state==='vigil','window break opens the vigil');
  check(!C.g.visible,'vigil keeps the hunter hidden');
  coachDir.skipVigil();
  until(()=>coachDir.state==='choose','vigil ends in the choice');
  check(coachDir.people.dani.alive===stop&&coach.windows.some(w=>w.broken),'Dani only stays if stopped before the window breaks');
  check(!C.g.visible,'no full hunter before decision');
  check(coach.sheltered({x:6.8,z:-68.5})&&!coach.sheltered({x:15,z:-68.5}),'roof covers ditch but leaves road exposed');
  if(choice==='horn'){walk(16.6,-94.6);useSpot('horn');check($('msg').textContent===tr('Ramón se queda. Sal por atrás.'),'horn directs the player back');walk(16.6,-85.15)}
  else{walk(16.6,-85.15);useSpot('rear')}
  check(coachDir.summary().decision===choice&&current()?.id==='house','choose '+choice+' once and show the destination');
  tap('tbC');walk(13,-85.15);walk(3,-70);
  check(C.g.visible&&C.fly,'roof takeoff');
  if(move){
   tap('tbC');touch($('tbRun'),'start',0,0);face(-4,-55);forward(true);
   until(()=>C.state==='hunt','dive warning',900);
   forward(false);touch($('tbRun'),'end',0,0);
   check(!P.dead&&C.last.distanceTo(P.pos)<1,'warn at last perceived position');
   if(initial===5)tap('tbC');
   until(()=>P.dead||C.state!=='hunt','resolve dive');
   check(P.dead===(initial!==5),'crouch dodges the committed pass');
   if(P.dead){until(()=>!$('over').classList.contains('hide'),'game over');$('retry').click();check(!P.dead&&coachDir.state==='settle','retry');}
   continue
  }
  walk(-4,-55);walk(-30,-13);
  let together=false;
  const summary=coachDir.summary;
  coachDir.summary=()=>{
   const result=summary();
   together=Object.values(coachDir.people).filter(p=>result.alive.includes(p.name)).every(p=>p.fig.visible&&p.fig.position.distanceTo(P.pos)<10);
   return result
  };
  try{walk(-37,22,1)}finally{coachDir.summary=summary}
  const r=roll;
  lines.push(JSON.stringify(r));
  const expected=4-Number(move||!stop)-Number(choice==='horn');
  check(!P.won&&chap().id==='house'&&r.alive.length===expected,'reach Chapter IV with the expected passengers');
  const report=rollCall().join(' ');
  check(report.includes('Lucía')&&[...r.alive,...r.stayed,...r.taken].every(name=>report.includes(name)),'Reyes hears every name');
  check(JSON.stringify(savedRun().roll)===JSON.stringify(r),'the survivor list travels with the house checkpoint');
  check(r.stayed.includes('Ramón')===(choice==='horn'),'Ramón stays behind only for the horn');
  check(together,'everyone counted as safe is physically with Lucía');
 }catch(e){lines.push('FAIL '+e.message+' '+e.stack.split('\n')[1])}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
