// A sound is a single event. A scent is an old patch of ground. Neither
// provides velocity or a live target to a predator that cannot see the player.
function createPredator({C,P,bAt,inCorn,blocked,airObstacles,rnd,msg,fx,soundAt}){
 const {clamp,smoothstep}=THREE.MathUtils;
 const tracks=[];
 let sound=null,stamp=0,sniff=0,cooldown=0,flight=null,warned=false;
 const pulse=document.getElementById('pulse');
 function reset(){
  flight=sound=null;tracks.length=0;stamp=sniff=cooldown=0;warned=false;
  P.fear=0;C.bank=C.dive=0;C.contact=false;C.clue=null;
  pulse.hidden=true;
 }
 function audible(at,radius){
  const range=radius*(blocked(C.pos.x,C.pos.z,at.x,at.z)?.45:1);
  return radius>0&&Math.hypot(C.pos.x-at.x,C.pos.z-at.z,C.y)<=range;
 }
 function noise(at,radius){
  if(C.state==='wait'||(C.state==='flyby'&&C.firstPass)||P.hidden||!audible(at,radius))return;
  // Sample at emission, including footsteps, landings and door slams.
  sound=at.clone();sound.y=0;
 }
 function sense(dt,see,distance){
  cooldown-=dt;stamp-=dt;sniff-=dt;
  for(let i=tracks.length-1;i>=0;i--){
   if((tracks[i].life-=dt)<=0)tracks.splice(i,1);
  }
  const safe=P.hidden||P.crouch&&!P.moving;
  const nearby=Math.hypot(distance,C.y)<16&&!blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z);
  const pressure=see&&C.state==='hunt'?.46:nearby?.24:P.sprint&&C.state!=='wait'?.095:0;
  const calm=P.hidden?.36:safe?.28:P.crouch?.135:!P.moving?.12:.064;
  const exposure=P.hidden||P.crouch&&!see?0:pressure;
  P.fear=clamp(P.fear+dt*(exposure+(P.sprint?.085:0)-calm),0,1);
  const trailing=P.fear>=.68&&!P.hidden&&!P.crouch&&!bAt(P.pos);
  pulse.hidden=P.fear<.28;
  if(!pulse.hidden){
   pulse.style.setProperty('--fear',P.fear);
   pulse.classList.toggle('trailing',trailing);
  }
  if(trailing&&stamp<=0){
   if(!warned&&!flight){msg('Puede oler el miedo. Agáchate y respira.',3.1);warned=true}
   const point=P.pos.clone(),a=rnd(0,Math.PI*2),r=rnd(3.2,6.3);
   point.x+=r*Math.cos(a);point.z+=r*Math.sin(a);point.y=0;
   if(!bAt(point)&&!blocked(P.pos.x,P.pos.z,point.x,point.z))tracks.push({point,life:8});
   stamp=1.85;
  }
  const heard=sound;sound=null;
  if(see||(C.state==='flyby'&&C.firstPass)||flight)return null;
  if(heard)return {point:heard,kind:'sound'};
  // Never smell through walls or inspect a wardrobe on the strength of a scent.
  if(sniff>0||C.state==='hunt'||C.check||bAt(C.pos)||C.y>9)return null;
  for(const mark of tracks){
   const p=mark.point;
   if(mark.life>6.6||C.pos.distanceTo(p)>19||blocked(C.pos.x,C.pos.z,p.x,p.z))continue;
   sniff=13;tracks.length=0;
   return {point:p,kind:'scent'};
  }
  return null;
 }
 function clearRun(a,b){
  if(Math.max(Math.abs(b.x),Math.abs(b.z))>108||blocked(a.x,a.z,b.x,b.z,true))return false;
  const dir=b.clone().sub(a),steps=Math.ceil(dir.length()/1.4);
  for(let i=0;i<=steps;i++){
   const x=a.x+dir.x*i/steps,z=a.z+dir.z*i/steps;
   if(airObstacles.some(o=>Math.abs(x-o.cx)<o.w/2+3&&Math.abs(z-o.cz)<o.d/2+3))return false;
  }
  return true;
 }
 function cancel(){
  flight=null;C.dive=C.bank=0;cooldown=10;
 }
 // A dive is locked to the observed route. The player can sidestep, break
 // sight during the climb or take cover before the strike.
 function attack(dt,see,distance){
  if(flight&&C.state!=='hunt')cancel();
  if(!flight){
   if(!see||C.state!=='hunt'||C.y>16||cooldown>0||distance<12||distance>38||
      inCorn(P.pos)&&P.crouch||!clearRun(C.pos,C.last))return null;
   C.fly=true;C.approach=null;flight={part:'climb',t:0,side:rnd(0,1)<.5?-1:1};
   fx('flap',.32,{rate:.81,pos:soundAt(C.pos,C.y+1.8)});
  }
  const f=flight;
  f.t+=dt;
  if(f.part==='climb'){
   if(!see&&C.lost>.38){cancel();return null}
   if(f.t<1.16){
    C.bank=.31*f.side*Math.sin(f.t*2.71);
    return {goal:C.last,height:8,speed:3.7};
   }
   const aim=C.last.clone().addScaledVector(C.pv.clone().clampLength(0,4),.88);
   const path=aim.clone().sub(C.pos),length=path.length();
   const end=aim.clone().addScaledVector(path.normalize(),6.5);
   if(!see||length<5||!clearRun(C.pos,end)){cancel();return null}
   // Even a close run has a full second of warning before contact.
   Object.assign(f,{part:'dive',t:0,aim,end,length,speed:Math.min(16,length/1.08)});
   msg('¡En picado! Esquiva hacia un lado.',1.38);
   fx('swish',.36,{rate:.65,pos:soundAt(C.pos,C.y+1.8)});
  }
  const remaining=C.pos.distanceTo(f.end);
  if(remaining<.72||f.t>4){
   cancel();C.aware=.25;C.clue='pass';
   C.last.copy(f.aim);C.tgt.copy(f.aim);C.state='search';C.search=6;C.check=null;
   return {goal:f.end,height:4,speed:6};
  }
  C.bank=0;
  const closing=remaining-6.5;
  const rise=1-smoothstep(remaining,.35,6.3);
  const descend=1-smoothstep(closing,.16*f.length,f.length);
  C.dive=descend*(1-rise);
  const height=.24+7.76*(1-descend)+5.2*rise;
  return {goal:f.end,height,speed:closing>0?f.speed:16};
 }
 return {reset,audible,noise,sense,attack,cancel,get locked(){return flight?.part==='dive'}};
}

// The extra footsteps on the tape. Only real footfalls build pressure. Audio
// playback may be muted or still loading, so no game timing depends on it.
function createFootsteps(fx){
 let level,echo,beat,side,still,knocked;
 function reset(){level=beat=still=0;echo=null;side=1;knocked=false}
 reset();
 function step(surface,sprint,crouch,landing,loud,corn,answer){
  const hard=loud||surface==='water'||surface==='wood',soft=surface==='grass'||surface==='straw';
  if(!landing&&crouch)return 0;
  if(!landing&&!sprint)return hard?15:corn?10:soft?6:8;
  level=Math.min(1,level+(landing?.18:hard?.105:soft?.074:.086));
  if(answer&&!knocked&&level>=.32){
   knocked=true;
   fx('pipe',.22,{rate:.62,pan:-.65});
   fx('pipe',.19,{rate:.56,pan:-.59,delay:.21});
   beat=.46
  }
  if(answer&&level===1&&echo===null){
   echo=2.8;beat=0;
   fx('secondBreath',.3,{rate:.74,pan:.66});
  }
  return Math.round((hard?30:soft?21:25)+level*19)
 }
 function tick(dt,quiet,running,answer){
  if(!answer)echo=null;
  if(quiet){
   still+=dt;
   if(echo!==null&&still>=.65){
    fx('cloth',.16,{rate:.58,pan:-.8});reset()
   }
  }else{
   still=0;
   if(echo!==null)echo=Math.max(0,echo-dt)
  }
  if(echo===null)level=Math.max(0,level-dt*(quiet?.55:running?.012:.23));
  if(level<.14)knocked=false;
  if(answer&&level>=.32&&(beat-=dt)<=0){
   // A heavier gait, deliberately off the beat. Close from behind on alternating sides.
   const near=echo===null?level*.5:1-echo/5.6;
   side*=-1;
   fx(side<0?'boots1':'boots2',.19+.32*near,{pos:[side*(1.6-near),-1,7-6*near],rate:.68+.17*near});
   beat=.67-.39*near;
  }
  return echo===0
 }
 return {reset,step,tick,get level(){return level},get remaining(){return echo}}
}
