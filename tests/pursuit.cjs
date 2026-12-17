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
