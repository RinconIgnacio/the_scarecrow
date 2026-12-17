// Run with node tests/driving.cjs. Inputs are applied at whole-second boundaries.
const assert=require('node:assert/strict'),road=require('../driving.js');
function drive(fps){
 const sim=road.create();
 for(let tick=0;tick<fps*18;tick++){
  const sec=Math.floor(tick/fps);
  sim.advance(1/fps,{throttle:+(sec<14),brake:+(sec>=14),steer:sec===5?.31:sec===7?-.28:0,assist:true})
 }
 return sim.state
}
assert.deepEqual(drive(30),drive(120));assert.deepEqual(drive(60),drive(120));
assert.equal(drive(30).speed,0);
const gas={throttle:1,steer:0,brake:0,assist:true};
const sim=road.create();let max=0;
for(let i=0;i<8100&&sim.state.s<road.end;i++){
 const p=sim.advance(1/60,gas);
 max=Math.max(max,Math.abs(p.x-road.x(p.s)));
 assert.ok(Object.values(p).every(Number.isFinite))
}
assert.ok(max<3.75&&sim.state.s>=road.end);
console.log('Full route',road.distance(road.end).toFixed(1),'m in',sim.state.time.toFixed(2),'s');
sim.reset();assert.deepEqual(sim.state,road.create().state);
for(let i=0;i<900;i++)sim.advance(1/60,{...gas,steer:1,assist:false});
assert.ok(Math.abs(sim.state.x-road.x(sim.state.s))<=6.481);
assert.ok(sim.state.speed<20);
const stops=[1.8,4.33,5.38].map(d=>{
 sim.reset();const p=sim.state;p.x=road.x(0)+d;p.speed=15;
 for(let i=0;i<420&&p.speed;i++)sim.advance(1/60,{...gas,throttle:0,brake:1,assist:false});
 assert.equal(p.speed,0);return p.s
});
assert.ok(stops[0]<stops[1]&&stops[1]<stops[2]);console.log('Stopping distances',stops);
