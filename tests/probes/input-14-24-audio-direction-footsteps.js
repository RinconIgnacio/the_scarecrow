// Audit #14 (directional audio is left/right only; indoor player steps use the creature's samples)
// and #24 (footstep surface is wrong outside the farm).
// Run: tests/probe.sh input-14-24-audio-direction-footsteps
// sound.play is wrapped (the real one still runs) so every sample name, level, pan and rate the game asks
// for is recorded. The creature walks through the real frame() loop; the player walks with real keydowns.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>log((ok?'PASS ':'FAIL ')+name+' :: '+val);
const _raf=window.requestAnimationFrame,_render=renderer.render,_delta=clock.getDelta;
const finish=()=>{renderer.render=_render;clock.getDelta=_delta;window.requestAnimationFrame=_raf;S.running=false;
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)};
(async()=>{try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 const go=id=>{P.tapes=[];startChapter(chapterIndex(id),'start');skipScenes();calm();tick(2)};
 const f=(n,d=2)=>Number(n).toFixed(d);
 go('harvest');
 // ---- recorder ----
 const played=[],spatial=[],realPlay=sound.play;
 sound.play=(name,level,o={})=>{played.push({name,level,pan:o.pan??(o.pos?o.pos[0]/Math.hypot(...o.pos):0),back:o.pos?o.pos[2]/Math.hypot(...o.pos):0,rate:o.rate??1,x:P.pos.x,z:P.pos.z,pd:Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z)});const clip=realPlay(name,level,o);if(o.pos)spatial.push(clip);return clip};
 let stereo=0,hrtf=0;const cs=AC.createStereoPanner.bind(AC),cp=AC.createPanner.bind(AC);
 AC.createStereoPanner=()=>{stereo++;return cs()};AC.createPanner=()=>{hrtf++;return cp()};
 const STEP=/^(boots|wood|grass|water|gravel)\d$/,fam=n=>n.replace(/\d$/,'');

 // ================= #14 creature direction =================
 // An open spot: no corn, no collider, no building within 12 m.
 let spot=null;
 for(let x=-100;x<=100&&!spot;x+=4)for(let z=-100;z<=100&&!spot;z+=4){let free=true;
  for(let a=0;a<16&&free;a++)for(const r of [0,4,8,12]){const p=new THREE.Vector3(x+Math.sin(a*Math.PI/8)*r,0,z+Math.cos(a*Math.PI/8)*r),q=p.clone();collide(q,.5);
   if(q.distanceTo(p)>1e-6||cornAt(p.x,p.z)||bAt(p)||Math.abs(p.x)>105||Math.abs(p.z)>105){free=false;break}}
  if(free)spot={x,z}}
 log(`open farm spot for the direction test: (${spot.x},${spot.z})`);
 const dirs={front:[0,-1],behind:[0,1],left:[-1,0],right:[1,0]};// player yaw 0 looks along -z; right is +x
 const heard={};
 for(const [name,[dx,dz]] of Object.entries(dirs)){
  go('harvest');P.pos.set(spot.x,0,spot.z);P.yaw=0;P.pitch=0;tick(1);
  // Walking straight away from the player: it faces away (cannot see her) and stays on the same bearing.
  Object.assign(C,{state:'search',search:30,y:0,fly:false,aware:0,wait:0,check:null,phase:0,flyT:1e9,yaw:Math.atan2(dx,dz)});C.g.visible=true;
  C.pos.set(spot.x+dx*8,0,spot.z+dz*8);C.tgt.set(spot.x+dx*11.5,0,spot.z+dz*11.5);C.last.copy(C.tgt);
  played.length=0;let n=0;while(!played.some(p=>/^boots/.test(p.name))&&n++<60)tick(1);
  const s=played.find(p=>/^boots/.test(p.name));
  heard[name]=s;
  log(`creature ${name.padEnd(6)} of the player: sample=${s?.name} pan=${f(s?.pan,3)} level=${f(s?.level,4)} rate=${s?.rate} distance=${f(s?.pd)} m state=${C.state} dead=${P.dead} (after ${n} frames)`);
 }
 T(heard.left&&heard.left.pan<-.9,'creature on the left pans left',`pan ${f(heard.left?.pan,3)}`);
 T(heard.right&&heard.right.pan>.9,'creature on the right pans right',`pan ${f(heard.right?.pan,3)}`);
 const same=heard.front&&heard.behind&&Math.abs(heard.front.pan-heard.behind.pan)<.05&&Math.abs(heard.front.back-heard.behind.back)<.05&&Math.abs(heard.front.level-heard.behind.level)<.01&&heard.front.rate===heard.behind.rate&&fam(heard.front.name)===fam(heard.behind.name);
 T(!same,'a creature behind sounds different from one in front',`front pan ${f(heard.front?.pan,3)} back ${f(heard.front?.back,2)} level ${f(heard.front?.level,4)} rate ${heard.front?.rate} ${heard.front?.name} | behind pan ${f(heard.behind?.pan,3)} back ${f(heard.behind?.back,2)} level ${f(heard.behind?.level,4)} rate ${heard.behind?.rate} ${heard.behind?.name}`);
 // Exact bearings through the game's own creatureSound(), 8 m away, wings as well as steps.
 go('harvest');P.pos.set(spot.x,0,spot.z);P.yaw=0;C.y=0;const exact={};
 for(const [name,[dx,dz]] of Object.entries(dirs)){C.pos.set(spot.x+dx*8,0,spot.z+dz*8);played.length=0;creatureSound(.14,170,.3);creatureSound(.28,260,.3);
  exact[name]=played.map(p=>`${p.name} pan ${f(p.pan,2)} level ${f(p.level,3)} rate ${p.rate}`).join(' ; ')}
 for(const k in exact)log(`creatureSound at exactly ${k.padEnd(6)}: ${exact[k].replace(/boots\d/,'boots[0-2]')}`);
 // 45 degrees and 2 m: how hard the pan is.
 for(const [label,x,z] of [['front-right 45° at 8 m',5.66,-5.66],['right at 30 m',30,0],['right at 2 m',2,0],['right at 0.5 m',.5,0]]){C.pos.set(spot.x+x,0,spot.z+z);{const q=soundAt(C.pos,C.y+1.2);log(`soundAt ${label}: pan ${f(q[0]/Math.hypot(...q),3)} back ${f(q[2]/Math.hypot(...q),3)}`)}}
 // Let the directional cues decode before the next chapter reset cancels them.
 await Promise.all(spatial);
 T(hrtf>0,'creature cues go through a 3D panner (front/back, distance)',`createPanner calls ${hrtf}, createStereoPanner calls ${stereo}`);
 // A wall between: the barn. Creature inside walking, player outside on the far side of the wall.
 go('harvest');const barn=blds.find(b=>b.name==='granero'),wallZ=barn.cz+barn.d/2;
 P.pos.set(barn.cx-3,0,wallZ+4);collide(P.pos,.35);P.yaw=0;tick(1);
 Object.assign(C,{state:'search',search:30,y:0,fly:false,aware:0,wait:0,check:null,phase:0,flyT:1e9,yaw:Math.PI/2});C.g.visible=true;
 C.pos.set(barn.cx-4,0,barn.cz+1);collide(C.pos,.45);C.tgt.set(barn.cx+1,0,barn.cz+1);C.last.copy(C.tgt);
 played.length=0;let n=0;while(!played.some(p=>/^boots/.test(p.name))&&n++<60)tick(1);
 const w=played.find(p=>/^boots/.test(p.name)),isBlocked=blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z),open=w&&.72*.5*Math.pow(clamp(1-w.pd/35,0,1),2);
 T(w&&isBlocked&&w.level<open*.9,'a wall between muffles the creature\'s steps',`wall between=${isBlocked} distance ${f(w?.pd)} m level ${f(w?.level,4)} vs open-air level at that distance ${f(open,4)}`);

 // ================= #24 / #14 player footsteps per surface =================
 const freeDir=(x,z)=>{for(let a=0;a<8;a++){const yaw=a*Math.PI/4;let ok=true;for(let d=.4;d<=2.6&&ok;d+=.4){const p=new THREE.Vector3(x-Math.sin(yaw)*d,0,z-Math.cos(yaw)*d),q=p.clone();collide(q,.36);if(q.distanceTo(p)>1e-6)ok=false}if(ok)return yaw}return null};
 function step(x,z,yaw){
  P.pos.set(x,0,z);const q=P.pos.clone();collide(P.pos,.35);const moved=q.distanceTo(P.pos);
  if(yaw==null)yaw=freeDir(P.pos.x,P.pos.z);if(yaw==null)return {err:'boxed in'};
  P.yaw=yaw;P.pitch=0;P.step=.93;P.crouch=false;calm();played.length=0;
  key('keydown','KeyW');let n=0;while(!played.some(p=>STEP.test(p.name))&&n++<60)tick(1);key('keyup','KeyW');
  const s=played.find(p=>STEP.test(p.name));return s?{fam:fam(s.name),name:s.name,level:s.level,rate:s.rate,x:s.x,z:s.z,moved}:{err:'no step in 60 frames'};
 }
 const show=(zone,label,r)=>log(`${zone.padEnd(7)} ${label.padEnd(34)} -> ${r.err||r.fam.padEnd(6)+' (sample '+r.name+', level '+f(r.level,3)+', rate '+f(r.rate)+') at ('+f(r.x,1)+','+f(r.z,1)+')'}`);
 // farm
 go('harvest');const res={};
 let corn=null;for(let x=20;x<80&&!corn;x+=3)for(let z=20;z<100&&!corn;z+=3)if(cornAt(x,z)&&cornAt(x,z-3)&&freeDir(x,z)===0)corn={x,z};
 const farmPts=[['road centre',.4,60,0],['east wheel rut x=1.15',1.15,60,0],['west wheel rut x=-1.15',-1.15,60,0],['corn',corn.x,corn.z,0],['open ground',spot.x,spot.z,0],
  ...blds.map(b=>{for(let dx=-b.w/2+1;dx<b.w/2-1;dx+=.5)for(let dz=-b.d/2+1;dz<b.d/2-1;dz+=.5){const p=new THREE.Vector3(b.cx+dx,0,b.cz+dz),q=p.clone();collide(q,.36);
   if(q.distanceTo(p)<1e-6){const yaw=freeDir(p.x,p.z);if(yaw!=null){const e=new THREE.Vector3(p.x-Math.sin(yaw)*.5,0,p.z-Math.cos(yaw)*.5);if(bAt(e)===b)return ['inside '+b.name,p.x,p.z,yaw]}}}return ['inside '+b.name,b.cx,b.cz,null]})];
 for(const [label,x,z,yaw] of farmPts){const r=step(x,z,yaw);res['farm '+label]=r;show('farm',label,r)}
 // crypt: every named point and spawn, plus the puddles
 go('drain');
 const cryptPts=[...Object.entries(Z.spawns).map(([k,p])=>['spawn '+k,p.x,p.z]),...Object.entries(Z.points).map(([k,p])=>['point '+k,p.x,p.z]),['puddle at (23,-26)',23,-26],['puddle at (23,-46)',23,-46]];
 for(const [label,x,z] of cryptPts){const r=step(x,z,null);res['crypt '+label]=r;show('crypt',label,r)}
 // station: street, pavement, puddles, the x=±1.15 strip, each room
 go('station');
 const inRoof=(x,z)=>Z.roofs.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
 const stationPts=[['street asphalt x=20',20,3,0],['street x=1.15 (no rut there)',1.15,3,0],['street x=-1.15 (no rut there)',-1.15,3,0],['street x=3',3,3,0],['street puddle at (9,0.5)',9,.6,0],['street puddle at (18,-4.1)',18,-4,0],['north pavement',20,-6.2,Math.PI/2],
  ...Object.entries(Z.spawns).map(([k,p])=>['spawn '+k+(inRoof(p.x,p.z)?' (roofed)':' (open)'),p.x,p.z,null]),...Object.entries(Z.points).map(([k,p])=>['point '+k+(inRoof(p.x,p.z)?' (roofed)':' (open)'),p.x,p.z,null])];
 for(const [label,x,z,yaw] of stationPts){const r=step(x,z,yaw);res['station '+label]=r;show('station',label,r)}

 // ---- what the footsteps should do ----
 const g=k=>res[k]?.fam;
 T(g('farm road centre')==='gravel'&&g('farm east wheel rut x=1.15')==='water'&&g('farm corn')==='grass'&&g('farm inside casa')==='wood','probe-sanity farm surfaces (road gravel, rut water, corn grass, house wood)',[g('farm road centre'),g('farm east wheel rut x=1.15'),g('farm corn'),g('farm inside casa')].join(','));
 T(g('station street x=1.15 (no rut there)')===g('station street x=3')&&g('station street x=-1.15 (no rut there)')===g('station street x=3'),'station street sounds the same at x=±1.15 as at x=3 (the farm ruts are not there)',`x=1.15 ${g('station street x=1.15 (no rut there)')} | x=-1.15 ${g('station street x=-1.15 (no rut there)')} | x=3 ${g('station street x=3')}`);
 T(g('station street puddle at (9,0.5)')==='water','a station street puddle splashes',`${g('station street puddle at (9,0.5)')} on the puddle at (9,0.5); ${g('station street puddle at (18,-4.1)')} on the puddle at (18,-4.1)`);
 T(g('station street asphalt x=20')!==g('farm road centre')||g('station north pavement')!==g('farm road centre'),'wet asphalt and pavement do not sound like the farm\'s gravel road',`asphalt ${g('station street asphalt x=20')} pavement ${g('station north pavement')} farm road ${g('farm road centre')}`);
 const cryptFams=[...new Set(cryptPts.map(p=>g('crypt '+p[0])).filter(Boolean))],roofed=stationPts.filter(p=>/roofed/.test(p[0])).map(p=>g('station '+p[0])).filter(Boolean);
 T(g('crypt puddle at (23,-26)')==='water','a crypt puddle splashes',`${g('crypt puddle at (23,-26)')} on the puddle at (23,-26)`);
 T(cryptFams.length>1,'the crypt has more than one footstep surface',`${cryptPts.length} places sampled, sample families heard: ${cryptFams.join(',')}`);
 T(!cryptFams.includes('boots'),'player steps in the crypt do not use the creature\'s step samples (boots0-2)',`player crypt families: ${cryptFams.join(',')}; creature steps: ${heard.front?.name.replace(/\d$/,'[0-2]')}`);
 T(roofed.length>0&&!roofed.includes('boots'),'player steps inside the station do not use the creature\'s step samples',`${roofed.length} roofed places: ${[...new Set(roofed)].join(',')}`);
 T(!!g('farm inside capilla')&&g('farm inside capilla')!=='boots','player steps in the farm chapel do not use the creature\'s step samples',`${g('farm inside capilla')}`);
 T(g('farm open ground')!==g('farm road centre'),'farm grass off the road does not sound like the gravel road',`open ground at (${spot.x},${spot.z}) (grass.js grows clumps there) ${g('farm open ground')} | road ${g('farm road centre')} | corn ${g('farm corn')}`);
 const mine=res['crypt spawn start'],its=heard.front;
 log(`in the crypt: player step = ${mine?.name} level ${f(mine?.level,3)} rate ${f(mine?.rate)} (random .91-1.07) | creature step = ${its?.name} rate ${its?.rate}, level .36*(1-d/35)^2 = ${f(.36*Math.pow(1-5/35,2),3)} at 5 m, ${f(.36*Math.pow(1-10/35,2),3)} at 10 m`);
}catch(e){log('THROW '+e.stack)}
finish()})();
}
