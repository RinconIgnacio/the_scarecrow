// Planar contacts in road coordinates (x east, s north). Velocity at a
// contact includes angular velocity. Positive yaw turns clockwise.
const Pursuit=(()=>{
 const {abs,cos,sin,min,max,atan,atan2,hypot,sign,exp}=Math;
 const pickup={m:1810,w:1.04,l:2.56},tow={m:5480,w:1.05,l:2.7};
 const invI=b=>3/(b.m*(b.l*b.l+b.w*b.w));
 const clamp=(x,a,b)=>max(a,min(x,b));
 function box(p,spec){
  const c=cos(p.yaw),s=sin(p.yaw);
  return {p,...spec,right:[c,-s],front:[s,c],vx:p.speed*s-p.side*c,vs:p.speed*c+p.side*s}
 }
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 const extent=(b,n)=>abs(dot(b.right,n))*b.w+abs(dot(b.front,n))*b.l;
 function contact(a,b){
  const diff=[b.p.x-a.p.x,b.p.s-a.p.s];
  if(abs(diff[0])>6||abs(diff[1])>6)return;
  let depth=Infinity,n;
  for(const ax of [a.right,a.front,b.right,b.front]){
   const d=dot(diff,ax),pen=extent(a,ax)+extent(b,ax)-abs(d);
   if(pen<=0)return;
   if(pen<depth){depth=pen;n=d<0?[-ax[0],-ax[1]]:ax}
  }
  const t=[-n[1],n[0]],along=dot(diff,t),ra=extent(a,t),rb=extent(b,t);
  const middle=(max(-ra,along-rb)+min(ra,along+rb))*.5;
  const normal=extent(a,n)-depth/2;
  const ar=[normal*n[0]+middle*t[0],normal*n[1]+middle*t[1]];
  const br=[ar[0]-diff[0],ar[1]-diff[1]];
  const arm=(r,u)=>r[1]*u[0]-r[0]*u[1];
  function solve(u,tangentLimit){
   const A=arm(ar,u),B=arm(br,u);
   const rel=dot([b.vx-a.vx,b.vs-a.vs],u)+b.p.spin*B-a.p.spin*A;
   const mass=1/(1/a.m+1/b.m+A*A*invI(a)+B*B*invI(b));
   const j=tangentLimit===undefined?max(0,-1.13*rel*mass):clamp(-rel*mass,-tangentLimit,tangentLimit);
   a.vx-=u[0]*j/a.m;a.vs-=u[1]*j/a.m;b.vx+=u[0]*j/b.m;b.vs+=u[1]*j/b.m;
   a.p.spin-=j*A*invI(a);b.p.spin+=j*B*invI(b);
   return j
  }
  const before=a.p.spin,impulse=solve(n);solve(t,.32*impulse);
  const corr=max(0,depth-.0008)*.84/(1/a.m+1/b.m);
  for(const body of [a,b]){
   const q=body.p,k=body===a?-1:1;
   q.x+=k*n[0]*corr/body.m;q.s+=k*n[1]*corr/body.m;
   q.speed=dot([body.vx,body.vs],body.front);q.side=-dot([body.vx,body.vs],body.right);
   q.spin=clamp(q.spin,-1.25,1.25)
  }
  const side=dot(n,a.right),front=dot(n,a.front),dv=impulse/a.m;
  return {dv,impulse,depth,yaw:a.p.spin-before,front,side,x:a.p.x+ar[0],s:a.p.s+ar[1],
   zone:abs(side)>.65?side<0?'left':'right':front>0?'front':'rear'}
 }
 function create(R){
  const truck={},events=[];
  const {x,y,slope,ground,end,step:dt}=R;
  let target,phase,pass,resetAt,previous,brakeTime,follow;
  function reset(p){
   const s=p.s-158;
   Object.assign(truck,{x:x(s)-1.7,s,y:ground(s,-1.7),yaw:atan(slope(s)),speed:p.speed,side:0,spin:0,wheel:0,steer:0,pitch:0,roll:0});
   Object.assign(p,{damage:0,kick:0,knock:0});
   follow='ram';phase='distant';pass=-1;target=-1.7;resetAt=0;previous=-10;brakeTime=0;events.length=0
  }
  function tick(p,input){
   const q=truck,gap=p.s-q.s,d=q.x-x(q.s),lane=p.x-x(p.s);
   const v=max(0,q.speed);
   brakeTime=input.brake?brakeTime+dt:0;
   const change=(name)=>{phase=name;resetAt=q.s};
   if(p.s>end-166||p.escaped)phase='through';
   if(phase==='distant'&&p.s>385)change('close');
   if(phase==='close'&&gap<22){pass=lane>0?-1:1;change('flank')}
   if(phase==='flank'&&gap<2.7)change('squeeze');
   if((phase==='squeeze'&&(gap< -4||q.s-resetAt>53))||((phase==='squeeze'||phase==='flank'||phase==='ram')&&brakeTime>.35&&gap<10))change('yield');
   if(phase==='yield'&&gap>30)change(follow);
   if(phase==='ram'&&gap<3)change('yield');
   let desired=p.speed;
   switch(phase){
    case 'distant':target=-1.7;desired=p.speed+(gap-143)*.23;break;
    case 'close':target=lane>0?-1.6:1.6;desired=p.speed+min(10,3+gap*.08);break;
    case 'flank':target=lane+pass*3.26;desired=p.speed+4;break;
    case 'squeeze':target=lane+pass*.48;desired=p.speed+.6;break;
    case 'yield':target=pass*2.86;desired=p.speed-7;break;
    case 'ram':target=lane+pass*.63;desired=p.speed+min(7,2+gap*.18);break;
    case 'through':target=-2.1;desired=39;break;
   }
   if(input.brake&&gap>7&&gap<30){target=pass*3.2;desired=min(desired,p.speed+1)}
   if(p.speed<3&&gap<18){target=lane>0?-2.95:2.95;desired=gap>0?7:0}
   target=clamp(target,-3.3,3.3);
   const lead=clamp(5+v*.46,6,24);
   const heading=atan2(x(q.s+lead)+target-q.x,lead);
   const steer=clamp(.39*(heading-q.yaw),-.42,.42);
   q.steer+=(steer-q.steer)*(1-exp(-dt*5.3));
   const grip=abs(d)>3.75?4.1:7.55;
   const spin=clamp(Math.tan(q.steer)*v/3.25,-grip/max(8,v),grip/max(8,v));
   q.spin+=(spin-q.spin)*(1-exp(-dt*9.6));
   q.yaw=clamp(q.yaw+q.spin*dt,-.88,.88);
   const acc=clamp((desired-v)*1.35,-6.8,min(3.05,93/max(1,v)));
   q.speed=clamp(q.speed+acc*dt,0,46);q.side*=exp(-dt*4.7);
   q.x+=dt*(q.speed*sin(q.yaw)-q.side*cos(q.yaw));
   q.s+=dt*(q.speed*cos(q.yaw)+q.side*sin(q.yaw));
   q.x=clamp(q.x,x(q.s)-5.35,x(q.s)+5.35);
   q.y=ground(q.s,q.x-x(q.s));q.wheel+=dt*v/.43;
   q.pitch+=(atan((y(q.s+1)-y(q.s-1))/2)+acc*.004-q.pitch)*dt*8;
   q.roll+=(v*q.spin*.005-q.roll)*dt*9;
   p.kick*=exp(-dt*7);p.knock*=exp(-dt*8);
   if(abs(gap)>7)return;
   const hit=contact(box(p,pickup),box(q,tow));
   if(!hit||hit.dv<.26||p.time-previous<.38)return;
   previous=p.time;
   p.kick=clamp(-hit.side*hit.dv*.018,-.12,.12);p.knock=clamp(hit.front*hit.dv*.013,-.08,.08);
   p.pv+=p.knock*4;p.rv-=p.kick*5;
   p.damage+=min(.59,.012*hit.dv**1.8);
   events.push({...hit,time:p.time,damage:p.damage,phase});
   if(phase!=='through'){
    follow=phase==='ram'?'close':'ram';change('yield')
   }
  }
  return {truck,events,reset,tick,get phase(){return phase}}
 }
 return {create,contact:(a,b)=>contact(box(a,pickup),box(b,tow)),pickup,tow}
})();
if(typeof module!=='undefined')module.exports=Pursuit;
