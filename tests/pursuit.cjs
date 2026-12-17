const assert=require('node:assert/strict'),R=require('../driving'),P=require('../pursuit');
function hit(closing,offset){
 const a={x:0,s:0,yaw:0,spin:0,side:0,speed:19},b={...a,x:offset,s:-5.23,speed:19+closing};
 const h=P.contact(a,b);
 assert.ok(Math.abs(1810*(a.speed-19)+5480*(b.speed-19-closing))<1e-6);
 return h
}
assert.ok(hit(8,0).dv>hit(2,0).dv*3.9);
assert.ok(Math.abs(hit(8,.92).yaw)>Math.abs(hit(8,0).yaw));
function run(fps){
 const chase=P.create(R),sim=R.create(chase),p=sim.state;
 for(let i=0;i<95*fps;i++){
  sim.advance(1/fps,{throttle:1,steer:0,brake:0,assist:true});
  assert.ok(Number.isFinite(p.x+p.yaw+p.s+chase.truck.x));
 }
 const recorded=chase.events.map(h=>[h.time,h.zone,h.dv,h.yaw,h.depth,h.damage]);
 assert.ok(recorded.some(h=>h[1]==='rear')&&recorded.some(h=>['left','right'].includes(h[1])));
 assert.ok(recorded.every(h=>h[4]<.12));
 sim.reset();assert.equal(sim.state.damage,0);assert.equal(chase.events.length,0);
 return recorded
}
const log=run(120);assert.deepEqual(log,run(30));assert.deepEqual(log,run(60));
console.log('time (s) / contact / delta-v (m/s) / yaw change (rad/s) / overlap (m) / damage');
for(const row of log)console.log(...row.map(v=>typeof v==='string'?v:v.toFixed(3)));

// Drive the actual approach from launch and both recovery points.
function approach(at,letPass,turnRight=true){
 const chase=P.create(R),sim=R.create(chase),p=sim.state;
 sim.reset(at);
 let turn=0,brake=0;
 for(let frame=0;frame<60*150;frame++){
  if(!turn&&p.s>R.end-150)turn=p.time;
  if(letPass&&!brake&&chase.phase==='flank'&&p.s-chase.truck.s<9)brake=p.time;
  const slow=(brake&&p.time-brake<.8)||p.s>=R.end-39;
  sim.advance(1/60,{assist:true,steer:+(turnRight&&turn&&p.time-turn<.91),throttle:+!slow,brake:+!!slow});
  if(p.speed<.1&&turn)break
 }
 assert.equal(p.escaped,+turnRight);
 assert.ok(p.s>R.end-32&&p.s<R.end+37&&p.speed<.1&&p.damage<1);
 if(turnRight)assert.ok(Math.abs(p.x-R.x(p.s)-17.45)<3.1);
 return {hits:chase.events.length,damage:p.damage}
}
const straight=approach(0,false),defensive=approach(0,true);
assert.ok(defensive.hits<straight.hits&&defensive.damage<straight.damage);
approach(320,true);
approach(R.end-400,false,false);
approach(R.end-400,false);
console.log('9B and retries OK. Full throttle vs braking:',straight,defensive);
