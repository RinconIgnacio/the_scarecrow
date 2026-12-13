// Finding 9: thrown bottles pass through walls and roofs.
// The player is stood facing a wall at many distances, G is pressed through the real keydown handler
// (act -> throwBottle), and frame() is ticked at 1/20 (the game's dt cap), 1/30, 1/60 and 1/144 s until
// updateThrows breaks the bottle. The creature is parked in 'roam' 20 m to the side, facing away, so the
// real lure() fires and its target (C.tgt) can be read. Each assertion is what the game SHOULD do.
// Outcome letters, one per distance:  = broke on the wall   T passed through below 3 m (frame-step tunnelling)
//   H passed through between 3 m and the wall top (no wall test above 3 m)   O went over the eave and came down
//   inside the building (no roof)   o went over and landed past the building   . hit the ground short   x could not stand there
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
let DT=1/30;
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>DT;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const f=(n,d=2)=>Number(n).toFixed(d),xyz=p=>`(${f(p.x,1)}, ${f(p.y,1)}, ${f(p.z,1)})`;
const RATES=[[1/20,'20 fps'],[1/30,'30 fps'],[1/60,'60 fps'],[1/144,'144 fps']];
let cases=0;
// Can the creature walk to a lure point from where it normally starts in this zone? Asks the game's own nav().
let HOME=null;
function reachable(p){
 const keep=C.pos.clone();C.pos.copy(HOME);
 const goal=new THREE.Vector3(p.x,0,p.z),start=walkableCell(C.pos);nav(goal);
 const ok=walkableCell(goal)===start||!!nextCell[start];C.pos.copy(keep);return ok
}
// One real throw. Returns the flight and what the lure did.
function throwFrom(px,pz,yaw,pitch){
 P.hidden=null;P.crouch=false;P.pos.set(px,0,pz);collide(P.pos,.35);
 if(Math.hypot(P.pos.x-px,P.pos.z-pz)>1e-4)return null;                 // not a place the player can stand
 P.yaw=yaw;P.pitch=pitch;
 const side={x:-Math.cos(yaw),z:Math.sin(yaw)};                           // 20 m to the player's left
 Object.assign(C,{state:'roam',wait:1e9,flyT:1e9,fly:false,y:0,aware:0,lures:0,check:null,approach:null,stuck:0});
 C.g.visible=true;C.pos.set(px+side.x*20,0,pz+side.z*20);C.tgt.copy(C.pos);C.yaw=Math.atan2(side.x,side.z); // facing away
 tick(2);
 if(C.state!=='roam')throw Error('creature left roam before the throw: '+C.state);
 for(const b of thrown)scene.remove(b.mesh);thrown.length=0;
 P.bottles=1;updObj();
 key('keydown','KeyG');key('keyup','KeyG');
 const b=thrown[0];if(!b)throw Error('G did not throw');
 const path=[b.mesh.position.clone()];let maxY=b.mesh.position.y;
 for(let n=0;n<2000&&thrown.includes(b);n++){tick();path.push(b.mesh.position.clone());maxY=Math.max(maxY,b.mesh.position.y)}
 if(thrown.includes(b))throw Error('bottle never broke');
 if(P.dead)throw Error('player died during a throw');
 cases++;const end=path.at(-1),lured=C.state==='search';
 return {path,end,maxY,frames:path.length-1,lured,tgt:C.tgt.clone(),onTarget:lured&&Math.hypot(C.tgt.x-end.x,C.tgt.z-end.z)<.01}
}
// After a real throw, leave the creature alone for `secs` and report what the lure made it do.
function follow(name,px,pz,yaw,pitch,cx,cz,secs=16){
 DT=1/30;
 P.hidden=null;P.crouch=false;P.pos.set(px,0,pz);collide(P.pos,.35);P.yaw=yaw;P.pitch=pitch;
 Object.assign(C,{state:'roam',wait:1e9,flyT:1e9,fly:false,y:0,aware:0,lures:0,check:null,approach:null,stuck:0});
 C.g.visible=true;C.pos.set(cx,0,cz);C.tgt.copy(C.pos);C.yaw=Math.atan2(cx-px,cz-pz);tick(2);
 if(C.state!=='roam'){log(`   ${name}: creature noticed the player before the throw (${C.state}); not measured`);return}
 for(const b of thrown)scene.remove(b.mesh);thrown.length=0;P.bottles=1;updObj();
 key('keydown','KeyG');key('keyup','KeyG');const b=thrown[0];
 for(let n=0;n<2000&&thrown.includes(b);n++)tick();
 const end=b.mesh.position.clone(),lured=C.state==='search',tgt=C.tgt.clone(),from=C.pos.clone();
 if(!lured){log(`   ${name}: lure did not fire (${C.state})`);return}
 P.pos.set(.7,0,-2);                                                    // the player walks off to the crypt entrance, out of sight
 let best=1e9,bestAt=0,left=null,arrived=null,states=[C.state],stuckMax=0,flew=false;
 for(let n=1;n<=secs*30;n++){tick();const d=Math.hypot(C.pos.x-end.x,C.pos.z-end.z);
  if(d<best){best=d;bestAt=n/30}if(arrived===null&&d<1.3)arrived=n/30;
  if(C.state!==states.at(-1)){states.push(C.state);if(left===null)left=n/30}
  stuckMax=Math.max(stuckMax,C.stuck);if(C.fly)flew=true}
 if(P.dead)throw Error('player died during the follow test');
 T(arrived!==null,`${name}: the lured creature reaches the place the bottle broke`,
  `bottle broke at ${xyz(end)} (nav cell ${walls[cellIndex(end.x,end.z)]?'WALL':'walkable'}, ${reachable(end)?'path exists':'no path'}), ${f(Math.hypot(end.x-px,end.z-pz),1)} m from the player; creature started ${f(Math.hypot(from.x-end.x,from.z-end.z),1)} m from it; `
  +(arrived!==null?`arrived (within 1.3 m) after ${f(arrived,1)} s`:`never got closer than ${f(best,1)} m (at ${f(bestAt,1)} s)`)
  +`; states ${states.join(' > ')}${left!==null?' (left search after '+f(left,1)+' s of a 10 s lure)':' (still searching after '+secs+' s)'}; ended at ${xyz(C.pos)}, ${f(Math.hypot(C.pos.x-px,C.pos.z-pz),1)} m from where the bottle was thrown; stuck timer peaked ${f(stuckMax,1)} s${flew?'; it took off':''}`);
}
// A wall scenario: `axis` is the coordinate the throw travels along, `near`/`far` the wall's two faces on it,
// `line` the other coordinate, `top` the visible wall height, `inside` the footprint behind it (or null).
function wallRun(w){
 const s=Math.sign(w.far-w.near),yaw=w.axis==='x'?-s*Math.PI/2:(s<0?0:Math.PI);
 const at=(d)=>w.axis==='x'?[w.near-s*d,w.line]:[w.line,w.near-s*d];
 const coord=p=>w.axis==='x'?p.x:p.z;
 const dists=[];for(let d=.36;d<=w.maxD+1e-9;d+=.25)dists.push(+d.toFixed(2));
 log(`-- ${w.name}: wall ${f(Math.abs(w.far-w.near))} m thick, ${w.top} m tall; ${dists.length} distances ${dists[0]}–${dists.at(-1)} m, pitches ${w.pitches.join(', ')} rad`);
 const sum={},examples={},land={n:0,lured:0,inside:0,wallCell:0,noPath:0},what=w.what||'wall';
 for(const [dt,label] of RATES){
  DT=dt;const c=sum[label]={low:0,T:0,high:0,H:0,over:0,O:0,Tdist:[],beyond:[]};
  for(const pitch of w.pitches){
   let row='';
   for(const d of dists){
    const [px,pz]=at(d);
    if(blocked(px,pz,...(w.axis==='x'?[w.near-s*.01,w.line]:[w.line,w.near-s*.01]))){row+='x';continue}
    const r=throwFrom(px,pz,yaw,pitch);if(!r){row+='x';continue}
    // Height where the flight meets the near face (linear between the two frames around it).
    const cross=face=>{for(let i=1;i<r.path.length;i++){const a=coord(r.path[i-1]),b=coord(r.path[i]);if((a-face)*s<0&&(b-face)*s>=0)return r.path[i-1].y+(r.path[i].y-r.path[i-1].y)*(face-a)/(b-a)}return null};
    const yWall=cross(w.near),yFar=cross(w.far);
    const e=coord(r.end),past=(e-w.far)*s;                               // metres beyond the far face
    const yIn=Math.max(yWall??r.path[0].y,yFar??-9);                    // highest point while inside the wall's thickness
    const inside=!!w.inside&&r.end.x>w.inside.x0&&r.end.x<w.inside.x1&&r.end.z>w.inside.z0&&r.end.z<w.inside.z1;
    let code;
    if(past<=1e-6)code=(e-w.near)*s>=-1e-6?'=':'.';
    else if(yIn<3)code='T';
    else if(yIn<w.top)code='H';
    else code=inside?'O':'o';
    if(code==='T'||code==='='&&(yWall===null||yWall<3)){c.low++;if(code==='T'){c.T++;c.Tdist.push(d);c.beyond.push(past)}}
    else if(code==='H'||code==='='&&yWall<w.top){c.high++;if(code==='H')c.H++}
    else if(code!=='.'){c.over++;if(code==='O')c.O++}
    row+=code;
    if('THO'.includes(code)){
     land.n++;if(r.lured)land.lured++;if(inside)land.inside++;if(walls[cellIndex(r.end.x,r.end.z)])land.wallCell++;if(!reachable(r.end))land.noPath++;
     examples[code+label]??={label,pitch,d,code,yWall,r,past};
    }
   }
   log(`   ${label.padEnd(7)} pitch ${String(pitch).padStart(5)}  ${row}`);
  }
 }
 for(const [,label] of RATES){
  const c=sum[label];
  if(c.low)T(c.T===0,`${w.name} @ ${label}: a bottle meeting the ${what} below 3 m breaks on it`,`${c.T} of ${c.low} went through`+(c.T?`, landing ${f(Math.min(...c.beyond))}–${f(Math.max(...c.beyond))} m past the far face; thrown from ${c.Tdist.slice(0,8).join(', ')}${c.Tdist.length>8?', …':''} m`:''));
 }
 const all=Object.values(sum),H=all.reduce((n,c)=>n+c.H,0),high=all.reduce((n,c)=>n+c.high,0),O=all.reduce((n,c)=>n+c.O,0),over=all.reduce((n,c)=>n+c.over,0);
 if(high)T(H===0,`${w.name}: a bottle meeting the ${what} ${w.top>50?'above 3 m':'between 3 m and its '+w.top+' m top'} breaks on it (all rates)`,`${H} of ${high} went through`);
 if(over)T(O===0,`${w.name}: a bottle lobbed over the eave breaks on the roof, not inside (all rates)`,`${O} of ${over} came down inside the building`);
 // Where they break and where the lure lands: first example of each kind at 30 and 60 fps.
 for(const code of 'THO')for(const label of ['30 fps','60 fps']){
  const x=examples[code+label];if(!x)continue;
  log(`   e.g. ${code} @ ${label}: from ${x.d} m, pitch ${x.pitch}: ${x.yWall===null?'left the hand already inside the '+what:'crossed the near face at y '+f(x.yWall)+' m'}, broke at ${xyz(x.r.end)} = ${f(x.past)} m past the far face after ${x.r.frames} frames; lure ${x.r.lured?'sent the creature to ('+f(x.r.tgt.x,1)+', '+f(x.r.tgt.z,1)+')'+(x.r.onTarget?' = the break point':''):'did not fire'}; nav cell there is ${walls[cellIndex(x.r.end.x,x.r.end.z)]?'a WALL cell':'walkable'}`);
 }
 if(land.n)log(`   where the ${land.n} bottles that got through ended: ${land.inside} inside the building behind the wall, ${land.n-land.inside} elsewhere; ${land.wallCell} in a nav WALL cell; ${land.noPath} where nav() finds no path from the creature's start at (${f(HOME.x,1)}, ${f(HOME.z,1)}); the lure fired for ${land.lured}/${land.n}`);
 return sum
}
// An upward throw indoors: the bottle should stop at the ceiling.
function ceilingRun(name,px,pz,yaw,pitch,ceiling,room){
 DT=1/30;const r=throwFrom(px,pz,yaw,pitch);if(!r)return log(`   ${name}: cannot stand at ${px},${pz}`);
 const inRoom=r.end.x>room.x0&&r.end.x<room.x1&&r.end.z>room.z0&&r.end.z<room.z1;
 T(r.maxY<=ceiling+.15,`${name}: a bottle thrown up indoors breaks on the ${ceiling} m ceiling`,
  `rose to ${f(r.maxY)} m, broke at ${xyz(r.end)} which is ${inRoom?'inside the room':'OUTSIDE the room'}, ${f(Math.hypot(r.end.x-px,r.end.z-pz),1)} m away; lure ${r.lured?'-> ('+f(r.tgt.x,1)+', '+f(r.tgt.z,1)+')':'did not fire'}; nav cell ${walls[cellIndex(r.end.x,r.end.z)]?'WALL':'walkable'}`)
}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 const P3=[0,.15,.3,.5];
 // ---------------- farm ----------------
 P.tapes=[];startChapter(chapterIndex('harvest'));skipScenes();HOME=new THREE.Vector3(.4,0,46);     // where the bell wakes it, on the road
 log('FARM (chapter 4). Building walls are 0.3 m thick colliders; a bottle leaves the hand at 14 m/s (+3.2 up): '+f(14/20)+' m per frame at 20 fps, '+f(14/30)+' at 30, '+f(14/60)+' at 60, '+f(14/144)+' at 144.');
 wallRun({name:'house west wall, from outside',axis:'x',near:-39.15,far:-38.85,line:30,top:3.2,maxD:12,pitches:P3,inside:{x0:-39,x1:-25,z0:24,z1:36}});
 wallRun({name:'house west wall, from inside',axis:'x',near:-38.85,far:-39.15,line:30,top:3.2,maxD:6,pitches:[0,.15],inside:null});
 wallRun({name:'barn west wall, from outside',axis:'x',near:26.85,far:27.15,line:-12,top:5,maxD:12,pitches:P3,inside:{x0:27,x1:45,z0:-19,z1:-5}});
 wallRun({name:'chapel west wall, from outside',axis:'x',near:-19.15,far:-18.85,line:-72,top:5,maxD:12,pitches:P3,inside:{x0:-19,x1:-9,z0:-81,z1:-63}});
 // The closed front door of the house is not in `cols` at all.
 const door=doors.entries.find(d=>d.x===-32&&!d.low);
 log(`   house front door: open=${door.open} t=${door.t}; blocked() across it=${blocked(-32,38,-32,34)}`);
 wallRun({name:'house front door, closed, from outside',what:'closed door',axis:'z',near:36.05,far:35.95,line:-32,top:2.56,maxD:8,pitches:[0,.1],inside:{x0:-39,x1:-25,z0:24,z1:36}});
 log('   upward throws indoors (30 fps):');
 ceilingRun('barn',36,-12,0,1.0,5,{x0:27,x1:45,z0:-19,z1:-5});
 ceilingRun('house',-32,31,Math.PI/2,.6,3.2,{x0:-39,x1:-25,z0:24,z1:36});
 ceilingRun('chapel',-14,-70,Math.PI,.9,5,{x0:-19,x1:-9,z0:-81,z1:-63});
 // ---------------- crypt ----------------
 P.tapes=[];startChapter(chapterIndex('drain'));skipScenes();HOME=new THREE.Vector3(Z.creature.spawn.x,0,Z.creature.spawn.z);
 log('CRYPT (chapter 2). Tunnel walls are a 0.5 m ring of collider cells with nothing behind them; the gate collider is 0.24 m.');
 wallRun({name:'crypt tunnel-1 east wall',what:'tunnel wall',axis:'x',near:1,far:1.5,line:-9,top:99,maxD:2.1,pitches:[0,.3,.6],inside:null});
 wallRun({name:'crypt north gate, locked',what:'gate',axis:'z',near:-53.88,far:-54.12,line:23.25,top:99,maxD:9.6,pitches:[0,.1],inside:null});
 log('   upward throws indoors (30 fps):');
 ceilingRun('crypt tunnel 1, thrown north along it',-.25,-4,0,.35,3.2,{x0:-1.5,x1:1,z0:-16,z1:-2});
 ceilingRun('crypt east tunnel, thrown east along it',7,-22.25,-Math.PI/2,.35,3.2,{x0:6,x1:18,z0:-23.5,z1:-21});
 log('   what the creature does with a lure it cannot reach (30 fps, creature starts at its crypt spawn):');
 follow('crypt control, bottle thrown at the floor in front of the gate',23.25,-48,0,-.45,HOME.x,HOME.z);
 follow('crypt, bottle thrown through the locked gate from 0.36 m',23.25,-53.52,0,0,HOME.x,HOME.z);
 // ---------------- station ----------------
 P.tapes=[];startChapter(chapterIndex('station'));skipScenes();HOME=new THREE.Vector3(Z.creature.spawn.x,0,Z.creature.spawn.z);
 log('STATION (chapter 6). Walls are 0.3 m thick colliders; rooms are 3.2 m tall, the false front 4.4 m.');
 wallRun({name:'station front wall, from the street',axis:'z',near:-7.85,far:-8.15,line:5,top:4.4,maxD:12,pitches:P3,inside:{x0:-12,x1:12,z0:-26,z1:-8}});
 wallRun({name:'station office|records wall, indoors',axis:'x',near:3.85,far:4.15,line:-9.5,top:3.2,maxD:7,pitches:[0,.15],inside:{x0:4,x1:12,z0:-15,z1:-8}});
 log('   upward throws indoors (30 fps):');
 ceilingRun('station office',-1.5,-12.5,Math.PI/2,.7,3.2,{x0:-12,x1:4,z0:-15,z1:-8});
 ceilingRun('station interview room',-.9,-20.2,Math.PI,.8,3.2,{x0:-4,x1:2,z0:-26,z1:-17.5});
 log('real throws made: '+cases);
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
