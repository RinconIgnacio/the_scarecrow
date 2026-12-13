// NEW-1 (found while verifying finding 27): in the crypt and behind the station the creature abandons a search
// within seconds, because it picks search points it cannot walk to.
//   tests/probe.sh perf-NEW-1-search-gives-up
// Inside a zone's bounds every cell that is not a collider counts as free, including the ground outside the
// rooms. game.js:943 picks the next search point as C.last +/- 7 m with no reachability check, and predict()
// (game.js:923) only rejects wall cells. An unreachable point makes nav() fail (finding 27), the creature walks
// into a wall, and after 1.3 s the stuck handler (game.js:977) zeroes C.search: the search is over.
// A "survive" goal asks for a search as long as the goal: onGoal() calls searchAt(P.pos,g.seconds) (game.js:1228).
// Every PASS/FAIL line states what the game SHOULD do. Game logic only, dt 1/30 s, Math.random seeded.
// Everything goes through the game's own code: advance()/onGoal() start the beat, frame() runs it, cUpdate() and
// predict() make the picks. The probe only decides whether a picked point can be walked to (a flood of the walls grid).
{
const lines=[];const log=t=>lines.push(t);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>{clock.elapsedTime+=1/30;return 1/30};
 const f=(v,d=1)=>v.toFixed(d);
 const realRandom=Math.random;
 const seed=s=>{Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const check=(ok,name,value)=>log((ok?'PASS ':'FAIL ')+name+' '+value);
 let first=true;
 function chapter(id){P.tapes=[];startChapter(chapterIndex(id),first?'start':undefined);first=false;for(let n=0;cut&&n<20;n++)press('Space');if(cut||!S.running)throw Error('chapter '+id+' did not start')}
 function goTo(id,at){
  Object.assign(C,{state:'wait',timer:1e9,fly:false});C.g.visible=false;
  for(const g of chap().goals){if(g.id===id)break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}
  if(at){P.pos.set(at.x,0,at.z);collide(P.pos,.35)}
  advance();if(current()?.id!==id)throw Error('goal '+id+' did not start, current '+current()?.id)}
 function hideNearest(){
  const w=inter.filter(o=>o.kind==='ward').sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0];
  for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8&&!P.hidden;k++){
   const a=k*Math.PI/4;P.pos.set(w.pos.x+Math.sin(a)*r,0,w.pos.z+Math.cos(a)*r);collide(P.pos,.35);
   P.yaw=Math.atan2(P.pos.x-w.pos.x,P.pos.z-w.pos.z);P.pitch=Math.atan2(w.pos.y-1.62,Math.hypot(P.pos.x-w.pos.x,P.pos.z-w.pos.z));
   frame();frame();if(focus===w)press('KeyE')}
  if(!P.hidden)throw Error('could not hide')}
 // Cells the creature can walk to from where it stands.
 const reach=new Uint8Array(navCount),q=new Int32Array(navCount);
 function flood(from){reach.fill(0);const s=walkableCell(from);if(!(s>=0&&s<navCount)||walls[s])throw Error('flood start is off the nav grid or in a wall');let h=0,t=1;q[0]=s;reach[s]=1;while(h<t){const n=q[h++];for(const d of steps){const m=n+d;if(!walls[m]&&!reach[m]){reach[m]=1;q[t++]=m}}}return t}
 const canWalkTo=p=>{const c=walkableCell(p);return !walls[c]&&reach[c]===1};

 // ---- 1. the four "hide until it leaves" beats: how long does it really search?
 const beats=[
  ['drain','hide',90,z=>z.points.lamp,()=>{Z.use('gate');rebuildZoneNav()}],
  ['station','noise',45,z=>z.points.generator,null],
  ['station','dark',70,()=>inter.find(o=>o.id==='linterna')?.pos,null],
  ['harvest','lie',45,()=>({x:-17,z:-75}),null]];
 for(const [ch,goal,seconds,at,pre] of beats){
  const held=[],rows=[];let stuckAborts=0,unreachableAborts=0,bad=0;
  for(let s=1;s<=5;s++){
   seed(100+s);chapter(ch);pre?.();goTo(goal,at(Z));
   if(C.state!=='search'||Math.abs(C.search-seconds)>.01)throw Error(`${ch} ${goal}: expected a ${seconds} s search, got ${C.state} ${C.search}`);
   flood(Z.farm?P.pos:C.pos);hideNearest();        // on the farm it arrives by air, so start from the search spot
   let left=null,why='',total=0,ended='';
   for(let i=0;i<seconds*30-40;i++){
    const st0=C.stuck,state0=C.state,search0=C.search,tgt0=C.tgt.clone();
    frame();
    if(P.dead||cut||!S.running){bad++;ended=' STOPPED: player died or play ended';break}
    if(C.state==='search')total++;
    if(left===null&&state0==='search'&&st0>1.2&&C.stuck===0&&C.search===0){
     stuckAborts++;const ok=canWalkTo(tgt0);if(!ok)unreachableAborts++;
     why=` stuck against a wall heading for (${f(tgt0.x)},${f(tgt0.z)}), which it ${ok?'can':'cannot'} walk to, with ${f(search0)} s of search left`}
    if(left===null&&C.state!=='search')left=(i+1)/30;   // keep running: does it come back to search later?
   }
   total=left===null?seconds:total/30;
   held.push(total);rows.push(`seed ${s}: ${left===null?'searched the whole beat':'gave up after '+f(left)+' s'}${why}${left===null?'':`; searching for ${f(total)} s of the whole beat, then ${C.state}`}${ended}`)}
  log(`[1] ${ch} "${goal}" (survive ${seconds} s, player hidden in the nearest hiding place):`);for(const row of rows)log('    '+row);
  held.sort((a,b)=>a-b);
  check(bad===0,`setup-beat-ran-${ch}-${goal}`,`${bad} of 5 runs ended early`);
  const LEAVE_LEAD=12;   // the search ends on purpose LEAVE_LEAD s before the goal (sendAway)
  check(held[2]>=seconds-LEAVE_LEAD-1,`search-lasts-the-beat-${ch}-${goal}`,`searching for a median ${f(held[2])} s of ${seconds} s (min ${f(held[0])}, max ${f(held[4])}); first ended by the stuck handler in ${stuckAborts}/5 runs, ${unreachableAborts} of them heading for a point it cannot walk to`)}

 // ---- 2. how often are the picks unreachable? 4000 samples per zone through the real code:
 // the searching creature is stood on its search point and the real cUpdate() picks the next one (game.js:943);
 // the real predict() moves the last-known position. The player is hidden in a wardrobe, silent and unseen.
 function sample(label,spot){
  hideNearest();
  flood(Z.farm?V3([.4,0,60]):V3([Z.creature.spawn.x,0,Z.creature.spawn.z]));
  const cells=[];for(let n=0;n<navCount;n++)if(reach[n])cells.push(n);
  const N=4000;seed(7);
  let wander=0,wanderN=0,wanderSpot=0,spotN=0,predRun=0,predWalk=0;
  const realPick=(at,last)=>{
   Object.assign(C,{state:'search',check:null,search:1e9,aware:0,stuck:0,fly:false,y:0,approach:null,wait:0});
   C.pos.copy(at);C.last.copy(last);const t=C.tgt=at.clone();
   cUpdate(1/30);
   return C.state==='search'&&C.tgt!==t?C.tgt:null};
  for(let i=0;i<N;i++){
   const from=cellPoint(cells[Math.random()*cells.length|0]);
   let p=realPick(from,from);if(p){wanderN++;if(!canWalkTo(p))wander++}
   if(spot){p=realPick(from,spot);if(p){spotN++;if(!canWalkTo(p))wanderSpot++}}
   for(const [speed,run] of [[6.4,true],[3.2,false]]){
    const a=Math.random()*6.283;C.last.copy(from);C.pv.set(Math.cos(a)*speed,0,Math.sin(a)*speed);
    predict();
    if(!C.last.equals(from)&&!canWalkTo(C.last))run?predRun++:predWalk++}
  }
  Object.assign(C,{state:'wait',timer:1e9});
  const pc=(n,d)=>d?f(100*n/d):'n/a';
  log(`[2] ${label}: next search point unreachable in ${pc(wander,wanderN)}% of ${wanderN} real picks made from anywhere the creature can stand`+(spot?`, ${pc(wanderSpot,spotN)}% of ${spotN} around the beat's own spot`:'')+`; predict() moved the last-known position to a place the creature cannot walk to in ${f(100*predRun/N)}% of sprinting cases and ${f(100*predWalk/N)}% of walking cases`);
  check(wanderN>=N*.9&&!P.dead,`setup-real-picks-sampled-${label}`,`${wanderN} of ${N} calls to cUpdate() picked a new search point, player dead ${P.dead}`);
  check(wander===0,`search-points-are-reachable-${label}`,`${pc(wander,wanderN)}% of ${wanderN} picks unreachable`);
  check(predRun+predWalk===0,`predicted-position-is-reachable-${label}`,`${f(100*predRun/N)}% sprinting, ${f(100*predWalk/N)}% walking`)}
 chapter('drain');Z.use('gate');rebuildZoneNav();sample('crypt',V3([Z.points.lamp.x,0,Z.points.lamp.z]));
 chapter('station');sample('station',V3([Z.points.generator.x,0,Z.points.generator.z]));
 chapter('harvest');sample('farm',null);
 Math.random=realRandom;
}catch(e){log('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
