(async()=>{
 const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
 try{
  $('volume').value=0;startChapter(chapterIndex('harvest'),'start');
  while(cut)endCut();
  const calls=[],record=sound.play;
  sound.play=async(name,level,opts={})=>{calls.push({name,level,...opts})};
  const heard=name=>calls.find(c=>c.name===name);
  P.land=1;footfall(null,false);
  check(heard('sole')&&heard('cloth'),'Landing has weight and fabric movement');
  calls.length=0;
  P.land=0;P.crouch=true;footfall(null,false);
  check(!heard('cloth')&&!heard('slam'),'Crouching does not sound like landing');
  P.crouch=false;P.yaw=0;
  const at=P.pos.clone();at.x+=7;
  const b={mesh:new THREE.Object3D(),at,v:new THREE.Vector3(1,0,0),origin:P.pos.clone()};
  thrown.push(b);smash(b);
  check(heard('glass')?.pos?.[0]>6,'Breaking glass comes from the impact on the right');
  calls.length=0;
  creatureSound(.14,170,.3);creatureSound(.28,260,.3);
  check(heard('sole')?.pos&&heard('downstroke')?.pos,'Both hunter layers follow its position');
  const skip=()=>{while(cut)endCut()};
  calls.length=0;play('prologue',()=>{});tickCut(4.9);tickCut(.2);
  check(heard('downstroke')&&heard('wings')&&calls.filter(c=>c.name==='slam').length===1,'The wings lift and strike the roof only once');
  nextShot();calls.length=0;nextShot();tickCut(2.83);
  check(heard('rev')?.pan<0&&heard('swish')?.pan<0,'Truck rush follows its passing lane');
  skip();play('fall',()=>{});nextShot();nextShot();calls.length=0;
  tickCut(.32);
  check(heard('pipe')?.pos[1]<0&&!heard('chain'),'The open pipe resonates below the camera');
  tickCut(.56);
  check(heard('swish')&&!heard('chain')&&!heard('water0'),'Air rushes past the open lip');
  tickCut(1.33);tickCut(.1);
  check(heard('sole')&&calls.filter(c=>c.name==='water0').length===1,'One wet landing at the bottom of the shaft');
  skip();
  startChapter(chapterIndex('diner'));skip();useGoal('booth');skip();useGoal('phone');skip();
  let door,motor;
  sound.play=(name,...args)=>{
   const clip=record(name,...args);
   if(name==='door')door=clip;
   if(name==='generator')motor=clip;
   return clip
  };
  useGoal('depart');
  check(chap().id==='station'&&(await door)?.buffer,'Diner exit plays across the chapter boundary');
  skip();
  for(const g of chap().goals)if(g.id!=='generator')P.done[g.id]=1;
  advance();useGoal('generator');useGoal('generator');
  check(chap().id==='bell'&&(await motor)?.buffer,'Restored generator plays across the chapter boundary');
  sound.play=record;
  const room=new OfflineAudioContext(2,24000,24000),beds=createSoundscape(room,room.destination);
  const loading=beds.background('idle',.35);
  await beds.background('hum',.2);await loading;
  await beds.background(null);
  const tail=(await room.startRendering()).getChannelData(0);
  check(!tail.slice(12000).some(x=>x!==0),'Leaving a room stops live and decoding ambience');
  const ac=new OfflineAudioContext(2,48000,24000),mix=createSoundscape(ac,ac.destination);
  for(const name of ['chain','pipe','drip','hum','rattle','buzz','downstroke','idle','sole','cloth','servo','cassette','pant','wind','slam']){
   const src=await mix.play(name,.01);
   check(src?.buffer.duration>.05,name+' decodes in the portable game');
   src?.stop(0)
  }
  await mix.play('horn',.4,{delay:1.47});
  const decoding=mix.play('bell',.4,{delay:1.4});
  mix.clearEffects();
  check(!await decoding,'A skipped bell cannot start after decoding');
  mix.space('crypt');
  await mix.play('pipe',.4,{length:.16,delay:.25});
  const out=(await ac.startRendering()).getChannelData(0);
  check(out.slice(6000,9800).some(x=>Math.abs(x)>.005),'Direct metal strike is audible');
  check(out.slice(10800,17500).some(x=>Math.abs(x)>.0001),'Stone reflections outlast the strike');
  // The .16 s strike starts at .25 s and its .94 s impulse ends at 1.35 s.
  check(!out.slice(33600).some(x=>Math.abs(x)>.0001),'Reflections decay and skipped cues stay silent');
 }catch(e){lines.push('FAIL '+e.message)}
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
})();
