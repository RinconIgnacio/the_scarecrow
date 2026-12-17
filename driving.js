// Coordinates in metres. The road runs toward -Z. Positive headings turn right.
const Route = (() => {
 const {sin,cos,atan,atan2,abs,exp,hypot,min,max}=Math;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const end=3520, step=1/120;
 const x=s=>23*sin(s/146)-10*sin(s/87)+5*sin(s/61);
 const slope=s=>23/146*cos(s/146)-10/87*cos(s/87)+5/61*cos(s/61);
 const y=s=>3.8*sin(s/184)-1.3*sin(s/73)+.47*cos(s/42);
 const fork=s=>3.55+13.9*clamp((s-end+150)/113,0,1);
 const surface=d=>abs(d)<3.75?'asphalt':abs(d)<5?'gravel':'grass';
 function ground(s,d){
  const r=abs(d);
  if(s>end-165&&d>4.45)return y(s)-.077-.016*sin(s*2+d);
  return y(s)-min(4,r)*.018-.39*clamp((r-4.8)/2,0,1)+clamp((r-7)/6,0,1)*(.47+.25*sin(s*.1))
   +min(1,max(0,(r-5)/2))*(.042*sin(d*4+s*1.6)+.017*cos(s*3.2))
   +min(1,max(0,(r-11)/90))*(2+2*sin(s*.032+d*.054)+1.3*cos(d*.12));
 }
 const arc=[0];
 for(let i=1;i<=end;i++)arc.push(arc[i-1]+hypot(1,x(i)-x(i-1),y(i)-y(i-1)));
 const distance=s=>{const i=clamp(Math.floor(s),0,end-1);return arc[i]+(s-i)*(arc[i+1]-arc[i])};
 const mass=1810, wheelbase=3.04;
 function initial(){
  return {s:0,x:x(0)+1.8,y:ground(0,1.8),yaw:atan(slope(0)),speed:0,side:0,spin:0,steer:0,
   pitch:0,roll:0,pv:0,rv:0,vy:0,wheel:0,acc:0,lateral:0,escaped:0,rpm:780,gear:1,slip:0,time:0};
 }
 function tick(p,input){
  const dt=step,v=p.speed;
  const lane=p.x-x(p.s);
  if(!p.escaped&&input.steer>0&&p.s>end-150&&p.s<end-85&&lane>3.56&&lane>fork(p.s)-3.5)p.escaped=1;
  const d=lane-(p.escaped?fork(p.s):0),u=input.throttle,b=input.brake;
  const mu=p.escaped?.65:surface(d)==='asphalt'?.97:surface(d)==='gravel'?.59:.37;
  const grip=mu*9.81, grade=(y(p.s+1)-y(p.s-1))/2;
  const near=atan(slope(p.s+v*.48)+(p.escaped&&p.s<end-37?.123:0));
  const help=input.assist?clamp((near-p.yaw)*.83+(clamp(d,-2.5,2.5)-d)*.032,-.135,.135):0;
  const steer=input.steer*(.48/(1+v*v*.0074))+help*(1-.94*abs(input.steer));
  p.steer+=(steer-p.steer)*(1-exp(-dt*7));
  // Rear drive and friction circle. Engine power falls off above second gear.
  const drive=min(6900,119000/max(1,v))*u;
  const drag=215+.86*v*v+(1-mu)*mass*(.33+.018*v*v);
  const force=clamp((drive-drag)/mass-9.81*grade-b*9.8,-grip,grip);
  const left=Math.sqrt(max(.1,grip*grip-.87*force*force));
  const desired=v*Math.tan(p.steer)/wheelbase;
  const lateral=clamp(desired*v,-left,left);
  p.spin+=(clamp(desired,-.78,.78)-p.spin)*(1-exp(-dt*(2+mu*6)));
  p.spin=clamp(p.spin,-left*1.17/max(v,1),left*1.17/max(v,1));
  p.side+=dt*(v*p.spin-lateral-clamp(p.side*6,-left,left));
  p.side=clamp(p.side,-v*.29,v*.29);
  p.slip=abs(desired*v-lateral)+abs(p.side);
  p.speed=v===0&&!u?0:clamp(v+dt*force,0,max(36,v-4*dt));p.acc=(p.speed-v)/dt;
  p.yaw=clamp(p.yaw+p.spin*dt,-1.26,1.26);
  p.x+=dt*(sin(p.yaw)*p.speed-cos(p.yaw)*p.side);
  p.s+=dt*(cos(p.yaw)*p.speed+sin(p.yaw)*p.side);
  // The grass bank resists the tyres progressively, then deflects them along the verge.
  const center=x(p.s)+(p.escaped?fork(p.s):0);
  const offset=p.x-center,edge=Math.sign(offset);
  if(p.escaped&&abs(offset)>2.7){
   p.yaw+=(near-edge*.26-p.yaw)*min(1,dt*6);
   p.x=center+edge*2.7;p.speed*=exp(-2.7*dt)
  }else if(abs(offset)>5.9){
   const excess=abs(offset)-5.9;
   p.yaw+=(atan(slope(p.s))-edge*.27-p.yaw)*min(1,excess*dt*max(2,v*.42));
   if(abs(offset)>6.48){p.x=x(p.s)+edge*6.48;p.speed*=exp(-4*dt);p.spin-=edge*dt}
  }
  p.lateral=p.spin*v;
  const road=(ds,a)=>ground(p.s+ds,p.x+a+ds*sin(p.yaw)-x(p.s+ds));
  const front=(road(1.52,-.89)+road(1.52,.89))*.5,rear=(road(-1.52,-.89)+road(-1.52,.89))*.5;
  const bank=(road(0,.89)-road(0,-.89))/1.78;
  p.vy+=((.5*(front+rear)-p.y)*270-25*p.vy)*dt;p.y+=p.vy*dt;
  p.pv+=((atan2(front-rear,wheelbase)+p.acc*.005-p.pitch)*115-15*p.pv)*dt;p.pitch+=p.pv*dt;
  p.rv+=((bank+p.lateral*.006-p.roll)*103-13*p.rv)*dt;p.roll+=p.rv*dt;
  p.wheel+=p.speed*dt/.456;p.time+=dt;
  if(v>p.gear*7.6&&p.gear<5)p.gear++;
  else if(v<(p.gear-1)*7.6-1.8&&p.gear>1)p.gear--;
  p.rpm+=(760+v*410/[1,1,1.56,2.23,2.94,3.64][p.gear]+u*410-p.rpm)*(1-exp(-dt*7));
 }
 function create(chase=null){
  const state=initial(),prev={...state},frame={...state};let remainder=0;
  const enemy={},lastEnemy={};
  function reset(at=0){
   Object.assign(state,initial(),{s:at,x:x(at)+1.8,y:ground(at,1.8),yaw:atan(slope(at)),speed:at?20:0});
   if(chase){chase.reset(state);Object.assign(lastEnemy,chase.truck);Object.assign(enemy,lastEnemy)}
   Object.assign(prev,state);Object.assign(frame,state);remainder=0
  }
  reset();
  function advance(seconds,input){
   remainder+=min(.25,seconds);
   while(remainder+1e-12>=step){
    Object.assign(prev,state);tick(state,input);
    if(chase){Object.assign(lastEnemy,chase.truck);chase.tick(state,input)}
    remainder-=step;
   }
   for(const k in state)frame[k]=prev[k]+(state[k]-prev[k])*remainder/step;
   if(chase)for(const k in lastEnemy)enemy[k]=lastEnemy[k]+(chase.truck[k]-lastEnemy[k])*remainder/step;
   return frame
  }
  return {state,enemy,advance,reset}
 }
 return {create,step,fork,x,y,slope,ground,surface,distance,end,clamp,mass,wheelbase}
})();
if(typeof module!=='undefined')module.exports=Route;
