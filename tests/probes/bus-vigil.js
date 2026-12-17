// The vigil between the first broken pane and the choice: it reads where Lucía looks.
// Draw calls are skipped. States are forced through coachDir.vigil to test each rule.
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
 let seed=11;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function toVigil(){
  if(S.running){pauseGame();toTitle()}
  newRun();startChapter(chapterIndex('twelve'),'start');
  walk(.1,-3.3);useSpot('dispatch');until(()=>!cut,'dispatch');
  walk(0,3.65);useSpot('board12');until(()=>!cut,'coach');
  until(()=>coachDir.state==='pass','first shadow');
  walk(16.6,-87.6);until(()=>coachDir.people.dani.panic,'Dani leaves his seat');useSpot('dani');
  until(()=>coachDir.state==='vigil','vigil',1800)
 }
 // Put it outside the pane beside a passenger, in the given mode.
 function stage(id,mode){
  const v=coachDir.vigil,p=coachDir.people[id],s=Math.sign(p.fig.position.x-coach.X);
  const pane=coach.windows.filter(w=>!w.front&&w.side===s).sort((a,b)=>Math.abs(a.z-p.fig.position.z)-Math.abs(b.z-p.fig.position.z))[0];
  v.target={id,p,pane};v.mode=mode;v.t=0;v.wait=3;v.spotted=0;C.pos.set(pane.x+pane.side*5,0,pane.z);C.y=0;
  return pane
 }
 const away=pane=>{P.pos.set(coach.X,0,coach.Z0);face(coach.X-(pane.x-coach.X),coach.Z0-(pane.z-coach.Z0)+.01)};
 try{
  toVigil();
  check(!C.g.visible&&coachDir.vigil,'the vigil starts hidden');
  until(()=>coachDir.vigil.mode==='circle','it backs off into the corn',600);
  check(C.pos.distanceTo(P.pos)>15&&!C.g.visible,'circles out of reach without a body');
  // Found in the light: the eyes show and it leaves.
  cameraMode(true,false);setNV(false);P.bat=.8;
  let pane=stage('ines','lurk');P.pos.set(coach.X,0,pane.z);face(C.pos.x,C.pos.z);
  let shone=false;until(()=>{shone=shone||coachDir.vigil.eye>.5;return coachDir.vigil.mode==='flee'},'spotted lurker leaves',120);
  check(shone,'eyeshine answers the camera light');
  check(coachDir.people.ines.alive,'nobody taken while watched');
  // Nobody watching: the first strike is a warning, the second takes someone.
  pane=stage('ines','lurk');away(pane);cameraMode(false,false);
  until(()=>coachDir.vigil.mode==='strike','unwatched lurk turns into a strike',200);
  until(()=>coachDir.vigil.mode!=='strike','strike resolves',200);
  check(coachDir.people.ines.alive&&pane.broken,'first strike only scares and breaks the pane');
  pane=stage('dani','lurk');away(pane);
  until(()=>coachDir.vigil.mode!=='lurk'&&coachDir.vigil.mode!=='strike'&&coachDir.vigil.mode!=='approach','second strike resolves',400);
  check(!coachDir.people.dani.alive&&coachDir.summary().taken.includes('Dani'),'an unguarded window costs a passenger');
  coachDir.vigil.strikes=1;pane=stage('nico','lurk');away(pane);
  until(()=>coachDir.vigil.mode==='flee','strike on Nico resolves',400);
  check(coachDir.people.nico.alive,'Nico is hurt but never taken');
  // Standing at the glass and facing it saves the third.
  pane=stage('ramon','strike');P.pos.set(pane.x-pane.side*1.1,0,pane.z);face(pane.x,pane.z);
  until(()=>coachDir.state==='choose','third strike ends the vigil',200);
  check(coachDir.people.ramon.alive,'defending the pane keeps Ramón');
  check(!C.g.visible,'no full hunter before decision');
  // Outside during the vigil: a warning, then it comes.
  toVigil();P.pos.set(coach.X+7,0,coach.Z0);
  until(()=>P.dead,'outside means a charge',400);
  check(P.dead,'leaving the coach during the vigil is fatal');
 }catch(e){lines.push('FAIL '+e.message+' '+e.stack.split('\n')[1])}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
