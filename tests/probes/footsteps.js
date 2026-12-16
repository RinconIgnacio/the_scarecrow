// Exercise the real frame, including the warning with sound disabled and
// a checkpoint rewind. Also compare the pressure curve at three frame rates.
{
const out=[],check=(ok,name)=>out.push((ok?'PASS ':'FAIL ')+name);
const raf=window.requestAnimationFrame,draw=renderer.render,delta=clock.getDelta;
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=n=>{while(n--)frame()};
 const start=id=>{
  newRun();startChapter(chapterIndex(id),'start');
  for(let i=0;cut&&i<20;i++)endCut();
  tick(2)
 };
 start('chapel');
 tick(210);
 check(!$('obj').classList.contains('on')&&getComputedStyle($('obj')).opacity>0&&guide.dataset.bearing.includes('↑'),'main objective still visible when inventory fades');
 P.yaw=Math.PI;tick(6);check(guide.dataset.bearing.includes('↓'),'bearing follows a turn');
 P.yaw=0;keys.KeyW=true;tick(50);check(!footsteps.level,'walking does not summon a follower');
 keys.ShiftLeft=true;tick(68);
 check(!P.dead&&footsteps.level>=.32&&pursuer&&!$('footsteps').hidden,'an extra pair of boots before the lethal warning');
 const at=C.pos.clone();P.yaw=Math.PI;
 check(glimpse()&&at.equals(C.pos)&&C.state==='wait','turning reveals the last print without waking the hunter');
 C.g.visible=false;P.yaw=0;
 for(let i=0;i<130&&footsteps.remaining===null;i++)frame();
 check(footsteps.remaining>2.6&&$('footsteps').className==='close','final warning leaves reaction time');
 keys.KeyW=keys.ShiftLeft=false;tick(23);
 check(!P.dead&&!footsteps.level&&!pursuer&&$('footsteps').hidden,'stop to escape');
 start('chapel');keys.KeyW=keys.ShiftLeft=true;tick(260);
 check(P.dead&&deathAt==='steps','uninterrupted sprint is fatal');
 tick(201);$('retry').click();tick(3);
 check(!P.dead&&!footsteps.level&&!pursuer&&$('footsteps').hidden,'rewind clears the follower');
 start('bell');check(!canEcho(),'scripted flight is exempt');
 start('harvest');
 P.done.loft=1;advance();tick(6);
 const belt=itemFor('correa');
 P.pos.copy(belt.pos);P.pos.z+=1;
 check(!guideTo(current()).includes(tr('la correa del ventilador')),'locked belt cannot win nearest target');
 P.unlocked=true;
 check(guideTo(current()).includes(tr('la correa del ventilador')),'the key enables the belt');
 start('drain');check(canEcho(),'the tunnel carries footsteps');
 for(const fps of [20,30,60]){
  const heard=[],mix=createFootsteps((key,vol,opt)=>heard.push([key,opt]));
  let t=0,stride=0;
  while(t<6&&mix.remaining===null){
   stride+=6.4/1.9/fps;t+=1/fps;
   if(stride>=1){stride--;mix.step('wood',true,false,false,false,false,true)}
   mix.tick(1/fps,false,true,true)
  }
  check(t>=2.9&&t<3.4&&heard.some(([key,o])=>key.startsWith('boots')&&o.pos[2]>0)&&heard.some(([key])=>key==='secondBreath'),'wood and rear audio at '+fps+' fps');
  for(let i=0;i<fps;i++)mix.tick(1/fps,true,false,true);
  check(!mix.level&&mix.remaining===null,'crouch breaks the pursuit at '+fps+' fps');
  const radius=(surface,run,low,land)=>mix.step(surface,run,low,land,false,false,false);
  check(radius('water',false,true,false)===0&&radius('water',false,false,false)>radius('grass',false,false,false)&&radius('wood',false,true,true)>20,'quiet crouch, splash and jump at '+fps+' fps');
  for(let i=0;i<25;i++)radius('wood',true,false,false);
  check(radius('wood',true,false,false)>40&&mix.remaining===null,'active hunter gets a larger hearing radius without another threat at '+fps+' fps')
 }
}catch(e){out.push('THROW '+e.stack)}
finally{renderer.render=draw;clock.getDelta=delta;window.requestAnimationFrame=raf;S.running=false}
const pre=document.createElement('pre');pre.textContent=out.join('\n');document.body.replaceChildren(pre)
}
