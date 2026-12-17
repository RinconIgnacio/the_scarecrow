// Node: node tests/driving/physics.js  — vehicle dynamics sanity and determinism.
const D=require('../../driving.js');
const flat={ground:(x,z)=>({h:0,n:[0,1,0],surface:'asphalt'})};
const gravel={ground:(x,z)=>({h:0,n:[0,1,0],surface:'gravel'})};
const out=[];let fails=0;const check=(ok,name,extra='')=>{out.push((ok?'PASS ':'FAIL ')+name+(extra?'  '+extra:''));if(!ok)fails++};
function run(world,secs,input,{fps=0,setup}={}){
 const v=D.createVehicle();v.place(world,0,0,0);setup?.(v);
 const clock=D.createClock();let t=0;
 const frame=fps?1/fps:D.STEP;
 const log=[];
 while(t<secs-1e-9){const inp=typeof input==='function'?input(v,t):input;clock.advance(frame,()=>v.step(inp,world));t+=frame;log.push({t,speed:v.speed,pos:v.state.pos.slice()})}
 return {v,log}
}
// settle
{const {v}=run(flat,2,{throttle:0,brake:0,steer:0});const st=v.state;
 check(Math.abs(st.vel[1])<.02&&st.wheels.every(w=>w.contact),'settles on four wheels',`y=${st.pos[1].toFixed(3)} comp=${st.wheels.map(w=>w.comp.toFixed(3)).join(',')}`)}
// 0-100
{let t100=null;const {v,log}=run(flat,20,(v,t)=>({throttle:t>1?1:0,brake:0,steer:0}));
 for(const l of log)if(t100==null&&l.speed>=100/3.6)t100=l.t-1;
 check(t100>7&&t100<16,'0-100 km/h like a 1960s V8 pickup',`${t100?.toFixed(1)} s, gear ${v.state.gear}, rpm ${v.state.rpm|0}, 20s ${(v.speed*3.6).toFixed(0)} km/h`)}
// braking 90 -> 0
for(const [w,name,lo,hi] of [[flat,'asphalt',30,60],[gravel,'gravel',42,95]]){
 let start=null,stop=null;
 const {log}=run(w,40,(v,t)=>{if(start==null&&v.speed>=90/3.6)start={t,z:v.state.pos[2]};return start?{throttle:0,brake:1,steer:0}:{throttle:1,brake:0,steer:0}});
 for(const l of log)if(start&&l.t>start.t&&stop==null&&Math.abs(l.speed)<.3)stop=l;
 const d=stop?Math.abs(stop.pos[2]-start.z):NaN;
 check(d>lo&&d<hi,'90-0 km/h braking on '+name,`${d.toFixed(1)} m`)}
// steady cornering at ~60 km/h
{const {v,log}=run(flat,25,(v,t)=>({throttle:clampT(v.speed,60/3.6),brake:0,steer:t>8?.35:0}));
 const st=v.state,lat=Math.abs(st.accel[0]);
 check(lat>2&&lat<9&&Math.abs(st.w[1])>.05,'holds a corner at 60 km/h',`lat ${lat.toFixed(2)} m/s² yawrate ${st.w[1].toFixed(2)} roll-ish comp ${st.wheels.map(w=>w.comp.toFixed(2)).join(',')}`);
 check(Math.abs(st.q[0])<.15&&Math.abs(st.q[2])<.15,'no rollover in steady corner')}
function clampT(s,target){return Math.max(0,Math.min(1,(target-s)*.6))}
// braking pitch: front compresses more than rear
{let comp=null;run(flat,14,(v,t)=>{if(t>10.3&&!comp)comp=v.state.wheels.map(w=>w.comp);return t>10?{throttle:0,brake:1,steer:0}:{throttle:1,brake:0,steer:0}});
 check(comp[0]>comp[2]+.02,'nose dives under braking',comp.map(c=>c.toFixed(3)).join(','))}
// determinism across render frame rates
{const inp=(v)=>{const t=v.state.t;return {throttle:t<6?1:0,brake:t>6?.6:0,steer:t>3&&t<7?.4*Math.sin(t*2):0}};
 const at=f=>{const v=D.createVehicle();v.place(flat,0,0,0);const c=D.createClock();while(v.state.t<10-1e-9)c.advance(1/f,()=>{if(v.state.t<10-1e-9)v.step(inp(v),flat)});return v.state.pos.slice()};
 const r=[30,60,120,144].map(at);
 const spread=Math.max(...r.map(p=>Math.hypot(p[0]-r[2][0],p[2]-r[2][2])));
 check(spread<1e-6,'identical state at the same simulated time for 30/60/120/144 fps render',`spread ${spread.toExponential(1)} m`);
 const inpF=(v,t)=>({throttle:t<6?1:0,brake:t>6?.6:0,steer:t>3&&t<7?.4*Math.sin(t*2):0});
 const rf=[30,60,120,144].map(f=>run(flat,10,inpF,{fps:f}).v.state.pos.slice());
 const sf=Math.max(...rf.map(p=>Math.hypot(p[0]-rf[2][0],p[2]-rf[2][2])));
 check(sf<1.2,'input sampled per render frame stays within a frame of travel',`spread ${sf.toFixed(2)} m over ~${Math.hypot(rf[2][0],rf[2][2]).toFixed(0)} m`)}
console.log(out.join('\n'));process.exit(fails?1:0)
