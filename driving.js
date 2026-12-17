// Vehicle dynamics for the road opening (docs/ROAD_OPENING_RESET.md §3).
// One rigid body per vehicle, the single source of truth for position, orientation,
// linear and angular velocity, wheels, steering and damage. Rendering only reads it.
// Units: metres, kilograms, seconds, radians. World: y up. Vehicle forward is local -z.
// No THREE dependency, so the same code runs in Node for tests.
(function(root){
'use strict';
const STEP=1/120,SUB=2;              // fixed 120 Hz step, two tyre substeps (240 Hz)
// ---------- small vector helpers on plain arrays, no allocation in the loop ----------
const v3=(x=0,y=0,z=0)=>[x,y,z];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function cross(a,b,o){const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];o[0]=x;o[1]=y;o[2]=z;return o}
function norm(a){const l=Math.hypot(a[0],a[1],a[2])||1;a[0]/=l;a[1]/=l;a[2]/=l;return a}
// quaternion [x,y,z,w]
function qrot(q,v,o){ // o = q * v * q^-1
 const [qx,qy,qz,qw]=q,[x,y,z]=v;
 const ix=qw*x+qy*z-qz*y,iy=qw*y+qz*x-qx*z,iz=qw*z+qx*y-qy*x,iw=-qx*x-qy*y-qz*z;
 o[0]=ix*qw+iw*-qx+iy*-qz-iz*-qy;o[1]=iy*qw+iw*-qy+iz*-qx-ix*-qz;o[2]=iz*qw+iw*-qz+ix*-qy-iy*-qx;return o
}
function qinvrot(q,v,o){return qrot([-q[0],-q[1],-q[2],q[3]],v,o)}
function qintegrate(q,w,dt){ // q += 0.5*[w,0]*q*dt
 const [x,y,z,s]=q,hx=w[0]*dt*.5,hy=w[1]*dt*.5,hz=w[2]*dt*.5;
 q[0]+=hx*s+hy*z-hz*y;q[1]+=hy*s+hz*x-hx*z;q[2]+=hz*s+hx*y-hy*x;q[3]+=-hx*x-hy*y-hz*z;
 const l=Math.hypot(q[0],q[1],q[2],q[3]);q[0]/=l;q[1]/=l;q[2]/=l;q[3]/=l
}
function qyaw(yaw){return [0,Math.sin(yaw/2),0,Math.cos(yaw/2)]}
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// Simplified Pacejka curve, normalised to peak 1.
const magic=(s,B,C,E)=>Math.sin(C*Math.atan(B*s-E*(B*s-Math.atan(B*s))));

// ---------- specs ----------
// Lucía's pickup: a 1960s half-ton (Mint CC0 body, scaled 2.65). Rival work truck
// spec lives next to it for milestone B. Numbers are starting points, tuned by tests.
const PICKUP={
 name:'pickup',mass:1780,inertia:[2900,3600,1050],      // pitch (x), yaw (y), roll (z) about the CoM
 com:[0,-.06,-.1],                                      // CoM offset from the body origin (slightly rearward of centre, low)
 half:[.98,.82,2.58],boxY:.5,                          // collision box half extents, centre raised boxY above the CoM
 wheels:[ // mount (body frame, top of travel), front?, driven?
  {x:-.76,z:-1.59,front:true},{x:.76,z:-1.59,front:true},
  {x:-.76,z:1.40,front:false,drive:true},{x:.76,z:1.40,front:false,drive:true}],
 mountY:-.064,rest:.36,radius:.385,wheelMass:26,
 spring:[52000,46000],damp:[4300,3900],bump:.17,          // front, rear; bump stop travel
 antiroll:[18000,6000],
 grip:.84,B:9.5,C:1.45,E:.25,Blat:7.2,Clat:1.35,         // longitudinal and lateral curve shapes
 steerMax:.58,steerRate:2.1,steerReturn:3.2,
 engine:{idle:650,stall:1900,red:4600,torque:[[600,260],[1500,330],[2500,365],[3400,350],[4200,300],[4800,240]],brake:55,inertia:.22},
 gears:[2.52,1.52,1.0],final:3.73,reverse:2.2,shiftUp:3900,shiftDown:1500,
 brake:7200,handbrake:2600,cdA:1.35,roll:.013
};
// The sedan from the CGTrader "Lada 1200" body: 4.07 m, 2.49 m wheelbase (measured on the model),
// VAZ-2101-like numbers: 1.2 l, 87 N·m at 3400 rpm, 4 speeds, ~1050 kg with a driver. Much lighter
// than the pickup: against a 4-7 t truck that difference is the point of the chase.
const LADA={
 name:'lada',mass:1060,inertia:[1110,1380,425],
 com:[0,-.02,-.05],
 half:[.84,.585,2.03],boxY:.235,                        // ground clearance ~0.17 m
 wheels:[{x:-.673,z:-1.192,front:true},{x:.673,z:-1.192,front:true},
  {x:-.673,z:1.301,front:false,drive:true},{x:.673,z:1.301,front:false,drive:true}],
 mountY:-.012,rest:.3,radius:.3,wheelMass:17,
 spring:[28000,26000],damp:[2700,2400],bump:.12,
 antiroll:[9000,0],                                     // live rear axle, no rear bar
 grip:.82,B:10,C:1.45,E:.2,Blat:8,Clat:1.35,
 steerMax:.6,steerRate:2.4,steerReturn:3.6,
 engine:{idle:750,stall:1500,red:6000,torque:[[700,62],[1500,74],[2500,83],[3400,87],[4500,82],[5600,72],[6100,60]],brake:28,inertia:.12},
 gears:[3.753,2.303,1.493,1.0],final:4.3,reverse:3.65,shiftUp:5200,shiftDown:1900,
 brake:4300,handbrake:1700,cdA:.8,roll:.014
};
const SURFACES={asphalt:{mu:1.0,rough:.0,drag:0},gravel:{mu:.72,rough:.6,drag:.02},grass:{mu:.58,rough:.45,drag:.05},dirt:{mu:.66,rough:.5,drag:.035}};

function createVehicle(spec=PICKUP,{x=0,z=0,yaw=0,y=null}={}){
 const s=spec;
 const st={
  pos:v3(x,0,z),vel:v3(),q:qyaw(yaw),w:v3(),
  prevPos:v3(),prevQ:[0,0,0,1],
  steer:0,gear:1,rpm:s.engine.idle,throttle:0,brake:0,clutch:1,
  accel:v3(),        // CoM acceleration in body frame (for springs on the driver, audio)
  wheels:s.wheels.map(w=>({...w,steer:0,omega:0,angle:0,comp:0,compVel:0,load:0,contact:false,slipRatio:0,slipAngle:0,
   surface:'asphalt',pos:v3(),slide:0,fx:0,fy:0})),
  damage:{front:0,rear:0,left:0,right:0,glass:0},
  contacts:[],t:0,odometer:0,airborne:0
 };
 const inv=s.inertia.map(i=>1/i),cache={r:v3(),pw:v3(),up:v3(),fw:v3(),side:v3(),vc:v3(),tmp:v3(),n:v3(),f:v3(),t:v3(),lw:v3()};
 function place(world,px,pz,yaw_){
  st.q=qyaw(yaw_);st.pos[0]=px;st.pos[2]=pz;
  const g=world.ground(px,pz);st.pos[1]=(y??g.h)+s.radius+s.rest*.55-s.mountY;
  st.vel.fill(0);st.w.fill(0);st.prevPos=st.pos.slice();st.prevQ=st.q.slice();
  for(const w of st.wheels){w.omega=0;w.comp=0;w.compVel=0}
  st.rpm=s.engine.idle;st.gear=1;st.steer=0;st.damage={front:0,rear:0,left:0,right:0,glass:0};st.contacts.length=0
 }
 // world point of a body-frame offset
 function toWorld(local,o){qrot(st.q,local,o);o[0]+=st.pos[0];o[1]+=st.pos[1];o[2]+=st.pos[2];return o}
 function pointVel(p,o){const r=cache.r;r[0]=p[0]-st.pos[0];r[1]=p[1]-st.pos[1];r[2]=p[2]-st.pos[2];cross(st.w,r,o);o[0]+=st.vel[0];o[1]+=st.vel[1];o[2]+=st.vel[2];return o}
 // Apply a world force at a world point (accumulated into F and T).
 const F=v3(),T=v3();
 function force(p,f){F[0]+=f[0];F[1]+=f[1];F[2]+=f[2];const r=cache.r;r[0]=p[0]-st.pos[0];r[1]=p[1]-st.pos[1];r[2]=p[2]-st.pos[2];const t=cross(r,f,cache.t);T[0]+=t[0];T[1]+=t[1];T[2]+=t[2]}
 // World-space inverse inertia applied to a vector.
 function invI(v,o){const l=qinvrot(st.q,v,cache.lw);l[0]*=inv[0];l[1]*=inv[1];l[2]*=inv[2];return qrot(st.q,l,o)}
 // Impulse at a world point (used by contacts).
 function impulse(p,j){
  st.vel[0]+=j[0]/s.mass;st.vel[1]+=j[1]/s.mass;st.vel[2]+=j[2]/s.mass;
  const r=[p[0]-st.pos[0],p[1]-st.pos[1],p[2]-st.pos[2]],t=cross(r,j,v3()),dw=invI(t,v3());
  st.w[0]+=dw[0];st.w[1]+=dw[1];st.w[2]+=dw[2]
 }
 // Effective inverse mass along normal n at world point p.
 function invMassAt(p,n){
  const r=[p[0]-st.pos[0],p[1]-st.pos[1],p[2]-st.pos[2]],rn=cross(r,n,v3()),k=invI(rn,v3());
  return 1/s.mass+dot(cross(k,r,v3()),n)
 }
 function engineTorque(rpm){
  const c=s.engine.torque;if(rpm<=c[0][0])return c[0][1];
  for(let i=1;i<c.length;i++)if(rpm<=c[i][0]){const a=c[i-1],b=c[i],k=(rpm-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*k}
  return Math.max(0,c[c.length-1][1]*(1-(rpm-c[c.length-1][0])/400))
 }
 const prevComp=[0,0,0,0];
 function substep(dt,input,world){
  F[0]=F[1]=F[2]=T[0]=T[1]=T[2]=0;
  const up=qrot(st.q,[0,1,0],cache.up),fwdBody=qrot(st.q,[0,0,-1],v3());
  const speed=dot(st.vel,fwdBody);
  // Steering: rate limited, softer at speed (moderate assist), returns when released.
  const lim=s.steerMax*(input.assist===false?1:1/(1+Math.max(0,Math.abs(speed)-6)*.045));
  const target=clamp(input.steer,-1,1)*lim;
  const rate=(Math.abs(target)<Math.abs(st.steer)&&Math.sign(target)!==-Math.sign(st.steer)?s.steerReturn:s.steerRate)*dt;
  st.steer+=clamp(target-st.steer,-rate,rate);
  // Drivetrain: 3-speed automatic with a torque converter approximation.
  const driven=st.wheels.filter(w=>w.drive);
  const wheelOmega=driven.reduce((a,w)=>a+w.omega,0)/driven.length;
  const wantReverse=input.reverse;
  if(wantReverse&&st.gear>0&&Math.abs(speed)<1.2)st.gear=-1;
  if(!wantReverse&&st.gear<0&&Math.abs(speed)<1.2)st.gear=1;
  const ratio=(st.gear<0?-s.reverse:s.gears[st.gear-1])*s.final;
  const coupled=Math.abs(wheelOmega*ratio)*60/(2*Math.PI);
  const thr=clamp(input.throttle,0,1);
  const stallRpm=s.engine.idle+(s.engine.stall-s.engine.idle)*thr;
  const targetRpm=Math.max(stallRpm*(coupled<stallRpm?1:0),coupled,s.engine.idle);
  st.rpm+=(Math.max(targetRpm,coupled)-st.rpm)*Math.min(1,dt*(coupled>stallRpm?30:6));
  st.rpm=clamp(st.rpm,s.engine.idle*.9,s.engine.red+150);
  if(st.gear>0&&st.gear<s.gears.length&&st.rpm>s.shiftUp*(thr>.8?1.12:.85+.25*thr)&&coupled>s.shiftUp*.7){st.gear++;st.shift=.35}
  if(st.gear>1&&coupled<s.shiftDown*(.8+.5*thr)){st.gear--;st.shift=.3}
  st.shift=Math.max(0,(st.shift||0)-dt);
  const conv=1+1.1*clamp(1-coupled/s.engine.stall,0,1);  // converter multiplication near stall
  const redCut=st.rpm>s.engine.red?0:1;
  let driveT=engineTorque(st.rpm)*thr*redCut*conv*ratio*(st.shift>0?.35:1);
  driveT-=Math.sign(wheelOmega)*s.engine.brake*(1-thr)*Math.abs(ratio)/8*clamp(coupled/1200,0,1); // engine braking
  st.throttle=thr;st.brake=clamp(input.brake,0,1);
  const ground=world.ground;
  for(let i=0;i<st.wheels.length;i++){
   const w=st.wheels[i],front=w.front?0:1;
   w.steer=w.front?st.steer:0;
   const mount=toWorld([w.x,s.mountY,w.z],cache.pw);
   const g=ground(mount[0],mount[2]);
   const n=g.n||[0,1,0];
   // Distance from the mount down along the body's down axis to the ground plane.
   const denom=Math.max(.3,dot(up,n));
   const height=(mount[1]-g.h)*n[1]/denom; // approx along up
   const travel=s.rest+s.radius;
   const comp=travel-height; // >0: wheel in contact; compression of the spring
   w.surface=g.surface||'asphalt';
   const surf=SURFACES[w.surface]||SURFACES.asphalt;
   const cv=(comp-prevComp[i])/dt;prevComp[i]=comp;
   const ext=s.rest-clamp(comp,0,s.rest);   // wheel centre hangs this far below the mount
   w.pos[0]=mount[0]-up[0]*ext;w.pos[1]=mount[1]-up[1]*ext;w.pos[2]=mount[2]-up[2]*ext;
   if(comp<=0){w.contact=false;w.load=0;w.comp=Math.max(0,w.comp-dt*2);w.compVel=0;w.slide=0;
    // free wheel spins with drive and brakes only
    const Iw=.5*s.wheelMass*s.radius*s.radius;
    if(w.drive)w.omega+=driveT/driven.length/Iw*dt*.2;
    w.omega*=1-Math.min(1,(st.brake*8+.05)*dt);
    continue}
   w.contact=true;w.comp=Math.min(comp,s.rest);w.compVel=cv;
   let fs=s.spring[front]*Math.min(comp,s.rest)+s.damp[front]*cv;
   if(comp>s.rest-s.bump)fs+=(comp-(s.rest-s.bump))*s.spring[front]*6; // bump stop
   if(comp>s.rest)fs+=(comp-s.rest)*s.spring[front]*40;
   fs=Math.max(0,fs);
   w.load=fs;
   // Contact point on the ground under the wheel.
   const cp=cache.tmp;cp[0]=mount[0]-up[0]*height;cp[1]=mount[1]-up[1]*height;cp[2]=mount[2]-up[2]*height;
   force(cp,[n[0]*fs,n[1]*fs,n[2]*fs]);
   // Tyre frame on the ground plane.
   const cs=Math.cos(w.steer),sn=Math.sin(w.steer);
   const fl=qrot(st.q,[-sn,0,-cs],cache.fw);       // steered forward
   const k=dot(fl,n);fl[0]-=n[0]*k;fl[1]-=n[1]*k;fl[2]-=n[2]*k;norm(fl);
   const side=cross(n,fl,cache.side);norm(side);  // points to the vehicle's left
   const vc=pointVel(cp,cache.vc);
   const vLong=dot(vc,fl),vLat=dot(vc,side);
   const Iw=.5*s.wheelMass*s.radius*s.radius*1.6; // wheel + driveline share
   // Brakes and drive torque on this wheel.
   let tq=w.drive?driveT/driven.length:0;
   const bT=s.brake*st.brake*(w.front?.62:.38)*2+(input.handbrake&&!w.front?s.handbrake:0);
   // Slip ratio with a low-speed floor to keep the integrator stable.
   const denomV=Math.max(Math.abs(vLong),2.2);
   const slipR=clamp((w.omega*s.radius-vLong)/denomV,-1.5,1.5);
   const slipA=Math.atan2(vLat,Math.max(Math.abs(vLong),1.2));
   const mu=s.grip*surf.mu*(g.mu??1);
   const Fz=fs;
   let fx=mu*Fz*magic(slipR,s.B,s.C,s.E);
   let fy=-mu*Fz*magic(slipA,s.Blat,s.Clat,s.E);
   // Friction ellipse: combined slip trades longitudinal against lateral grip.
   const m2=Math.hypot(fx/(mu*Fz*1.0),fy/(mu*Fz*1.0));
   if(m2>1){fx/=m2;fy/=m2}
   // Rolling resistance and surface drag.
   fx-=Math.sign(vLong)*Fz*(s.roll+surf.drag)*Math.min(1,Math.abs(vLong));
   w.fx=fx;w.fy=fy;w.slipRatio=slipR;w.slipAngle=slipA;
   w.slide=Math.max(Math.abs(slipR)>.12?Math.abs(slipR)*Math.abs(w.omega*s.radius-vLong):0,Math.abs(vLat)>.5?Math.abs(vLat)*Math.min(1,Math.abs(slipA)/.12):0);
   force(cp,[fl[0]*fx+side[0]*fy,fl[1]*fx+side[1]*fy,fl[2]*fx+side[2]*fy]);
   // Wheel spin: drive minus brake minus ground reaction.
   const brakeSign=Math.abs(w.omega)>.5?Math.sign(w.omega):(Math.abs(vLong)>.05?Math.sign(vLong):0);
   let dOmega=(tq-fx*s.radius)/Iw;
   w.omega+=dOmega*dt;
   // Brakes clamp toward zero without overshooting (lock-up allowed when strong).
   const bStep=bT/Iw*dt;
   if(Math.abs(w.omega)<=bStep&&bT>0)w.omega=st.brake>.95||input.handbrake?0:w.omega*.5;else w.omega-=brakeSign*bStep;
   // At very low speed with brakes held, hold the vehicle (static friction).
   if(bT>0&&Math.abs(vLong)<.25){const hold=Math.min(mu*Fz,bT/s.radius);force(cp,[-fl[0]*clamp(vLong*s.mass,-hold,hold)*.25,0,-fl[2]*clamp(vLong*s.mass,-hold,hold)*.25])}
  }
  // Anti-roll bars between left and right of each axle.
  for(const [a,b,kk] of [[0,1,s.antiroll[0]],[2,3,s.antiroll[1]]]){
   const wa=st.wheels[a],wb=st.wheels[b];if(!wa.contact&&!wb.contact)continue;
   const d=(wa.comp-wb.comp)*kk;
   force(toWorld([wa.x,s.mountY,wa.z],v3()),[up[0]*d,up[1]*d,up[2]*d]);
   force(toWorld([wb.x,s.mountY,wb.z],v3()),[-up[0]*d,-up[1]*d,-up[2]*d]);
  }
  // Body corners against the ground (rollover, bottoming out, ditch edges).
  for(const cx of [-1,1])for(const cy of [-1,.6])for(const cz of [-1,1]){
   const p=toWorld([cx*s.half[0]*.95,cy<0?s.boxY-s.half[1]+.02:s.boxY+s.half[1],cz*s.half[2]*.92],v3());
   const g=ground(p[0],p[2]);const pen=g.h-p[1];
   if(pen>0){const pv=pointVel(p,v3()),n=g.n||[0,1,0],vn=dot(pv,n);
    const f=Math.max(0,pen*s.mass*400-vn*s.mass*30);
    force(p,[n[0]*f-pv[0]*s.mass*2,n[1]*f,n[2]*f-pv[2]*s.mass*2]);
    st.scrape=Math.max(st.scrape||0,Math.min(1,Math.hypot(pv[0],pv[2])/8))}
  }
  // Aerodynamic drag and gravity.
  const vv=Math.hypot(st.vel[0],st.vel[1],st.vel[2]),drag=.5*1.2*s.cdA*vv;
  F[0]-=st.vel[0]*drag;F[1]-=st.vel[1]*drag;F[2]-=st.vel[2]*drag;
  F[1]-=9.81*s.mass;
  // Integrate (semi-implicit Euler).
  const ax=F[0]/s.mass,ay=F[1]/s.mass,az=F[2]/s.mass;
  st.vel[0]+=ax*dt;st.vel[1]+=ay*dt;st.vel[2]+=az*dt;
  const dw=invI(T,v3());
  st.w[0]+=dw[0]*dt;st.w[1]+=dw[1]*dt;st.w[2]+=dw[2]*dt;
  // Gyroscopic term ignored; mild angular damping for numerical health.
  const ad=1-Math.min(1,dt*.15);st.w[0]*=ad;st.w[1]*=ad;st.w[2]*=ad;
  st.pos[0]+=st.vel[0]*dt;st.pos[1]+=st.vel[1]*dt;st.pos[2]+=st.vel[2]*dt;
  qintegrate(st.q,st.w,dt);
  for(const w of st.wheels)w.angle+=w.omega*dt;
  // Acceleration felt in the cabin (without gravity), body frame.
  const aw=[ax,ay+9.81,az],ab=qinvrot(st.q,aw,v3());
  for(let i=0;i<3;i++)st.accel[i]+=(ab[i]-st.accel[i])*Math.min(1,dt*25);
  st.odometer+=Math.hypot(st.vel[0],st.vel[2])*dt;
  st.airborne=st.wheels.every(w=>!w.contact)?st.airborne+dt:0;
  st.scrape=Math.max(0,(st.scrape||0)-dt*3);
 }
 function step(input,world){
  st.prevPos[0]=st.pos[0];st.prevPos[1]=st.pos[1];st.prevPos[2]=st.pos[2];
  st.prevQ[0]=st.q[0];st.prevQ[1]=st.q[1];st.prevQ[2]=st.q[2];st.prevQ[3]=st.q[3];
  for(let i=0;i<SUB;i++)substep(STEP/SUB,input,world);
  st.t+=STEP
 }
 const api={spec:s,state:st,place,step,toWorld,pointVel,impulse,invMassAt,
  get speed(){return dot(st.vel,qrot(st.q,[0,0,-1],v3()))},
  get yaw(){const f=qrot(st.q,[0,0,-1],v3());return Math.atan2(-f[0],-f[2])},
  forward(){return qrot(st.q,[0,0,-1],v3())},
  up(){return qrot(st.q,[0,1,0],v3())},
  // Render interpolation between the last two fixed steps.
  lerp(alpha,pos,quat){
   for(let i=0;i<3;i++)pos[i]=st.prevPos[i]+(st.pos[i]-st.prevPos[i])*alpha;
   let a=st.prevQ,b=st.q,d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],sg=d<0?-1:1;
   for(let i=0;i<4;i++)quat[i]=a[i]+(sg*b[i]-a[i])*alpha;
   const l=Math.hypot(...quat);for(let i=0;i<4;i++)quat[i]/=l
  }
 };
 return api
}

// Fixed-step clock: feed it real frame time, it runs whole steps and returns the
// interpolation factor. Long frames are capped so a stall never explodes the sim.
function createClock(){
 let acc=0;
 return {
  advance(dt,stepFn){acc+=Math.min(dt,.1);let n=0;while(acc>=STEP){stepFn(STEP);acc-=STEP;n++}return {steps:n,alpha:acc/STEP}},
  reset(){acc=0},get acc(){return acc}
 }
}

const api={createVehicle,createClock,PICKUP,LADA,SURFACES,STEP,qrot,qinvrot,qyaw};
if(typeof module!=='undefined')module.exports=api;else root.Driving=api;
})(typeof window!=='undefined'?window:globalThis);
