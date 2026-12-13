// Finding 27: nav() repeats the same failed breadth-first search every frame while its target is unreachable.
//   tests/probe.sh perf-27-nav-reflood
// A "repeat search" is a nav() call that refills nextCell and floods again although the creature's cell and the
// goal's cell are both the same as in the previous call: nothing changed, so the answer cannot have changed.
// Every PASS/FAIL line states what the game SHOULD do; the repeat-search lines fail today and pass once nav()
// remembers a failed goal cell (or unreachable cells stop being offered as goals).
// Game logic only (renderer.render stubbed), dt 1/30 s, Math.random seeded, so the counts are exact.
// The [3] timings are CPU-side on this Mac; each is the mean of 200 forced searches (timer step 0.1 ms).
{
const lines=[];const log=t=>lines.push(t);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>{clock.elapsedTime+=1/30;return 1/30};
 const now=()=>performance.now(),f=(v,d=3)=>v.toFixed(d);
 const realRandom=Math.random;
 const seed=s=>{Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const check=(ok,name,value)=>log((ok?'PASS ':'FAIL ')+name+' '+value);
 // ---- instrumentation: count floods, and floods that repeat an identical search
 let floods=0,rec=null,prevSt=-1,prevEn=-1;
 nextCell.fill=function(...a){floods++;return Int32Array.prototype.fill.apply(this,a)};
 const _nav=nav,_rebuild=rebuildNav;
 rebuildNav=function(b){prevSt=prevEn=-1;return _rebuild(b)};
 nav=function(goal){
  const st=walkableCell(C.pos),en=walkableCell(goal),f0=floods,v=_nav(goal);
  if(rec){rec.calls++;if(floods>f0){rec.floods++;if(st!==en&&!nextCell[st])rec.failed++;if(st===prevSt&&en===prevEn){rec.repeat++;rec.hit=true}}}
  prevSt=st;prevEn=en;return v};
 function track(frames){
  const r={frames:0,calls:0,floods:0,failed:0,repeat:0,hit:false,run:0,maxRun:0,states:{}};rec=r;
  for(let i=0;i<frames;i++){
   r.hit=false;frame();r.frames++;
   if(r.hit){if(++r.run>r.maxRun)r.maxRun=r.run}else r.run=0;
   r.states[C.state]=(r.states[C.state]||0)+1;
   if(P.dead||cut||!S.running){r.stopped=`dead ${P.dead} cut ${!!cut} running ${S.running} at frame ${i}`;break}
  }
  rec=null;return r}
 const sum=r=>`frames ${r.frames}, nav calls ${r.calls}, floods ${r.floods}, failed floods ${r.failed}, repeat searches ${r.repeat}, longest run ${r.maxRun} frames (${f(r.maxRun/30,1)} s), states ${JSON.stringify(r.states)}${r.stopped?' STOPPED '+r.stopped:''}`;
 let first=true;
 function chapter(id){P.tapes=[];startChapter(chapterIndex(id),first?'start':undefined);first=false;for(let n=0;cut&&n<20;n++)press('Space');if(cut||!S.running)throw Error('chapter '+id+' did not start')}
 // Marks every goal before `id` done, with the player standing where the previous goal ends, then lets the real
 // advance()/onGoal() start goal `id` (the same shortcut tests/checks.js uses).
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

 // ---- 1. the constructed case: the closed crypt gate between the creature and its target
 seed(1);chapter('drain');
 check(walls[cellIndex(23.25,-54)]===1,'setup-gate-closed','gate cell is a wall');
 appear('roam');P.pos.set(23.25,0,-57);camera.position.set(23.25,1.62,-57);
 searchAt(P.pos,30);                                   // what a heard noise or a broken bottle does
 let r=track(300);
 log('[1a] crypt, search target behind the closed gate: '+sum(r));
 check(r.repeat===0,'nav-no-repeat-search-gate-search',`${r.repeat} repeat searches in ${r.frames} frames, longest run ${r.maxRun} frames`);
 // Hunt: the player walks into the gate from behind (heard through it at under 3.5 m), the creature stands in front.
 seed(2);chapter('drain');
 P.pos.set(23.25,0,-55);P.yaw=Math.PI;appear('hunt');C.pos.set(23.25,0,-53);C.last.copy(P.pos);
 press('KeyW');r=track(600);release('KeyW');
 log('[1b] crypt, hunting a player it hears behind the closed gate: '+sum(r));
 log(`INFO setup-gate-hunt-held hunt frames ${r.states.hunt||0}/${r.frames} (a hunt behind the sealed gate drops to search by design)`);
 check(r.repeat===0,'nav-no-repeat-search-gate-hunt',`${r.repeat} repeat searches in ${r.frames} frames, longest run ${r.maxRun} frames`);

 // ---- 2. how often in play? The four "hide" beats, five seeds each, the player in a hiding place.
 const beats=[
  ['drain','hide',90,z=>z.points.lamp,()=>{Z.use('gate');rebuildZoneNav()}],
  ['station','dark',70,()=>inter.find(o=>o.id==='linterna')?.pos,null],
  ['station','noise',45,z=>z.points.generator,null],
  ['harvest','lie',45,()=>({x:-17,z:-75}),null]];
 for(const [ch,goal,seconds,at,pre] of beats){
  const rows=[];let repeat=0,frames=0,worst=0,stopped=0;
  for(let s=1;s<=5;s++){
   seed(100+s);chapter(ch);pre?.();goTo(goal,at(Z));
   if(C.state!=='search')throw Error(ch+' '+goal+' did not start a search: '+C.state);
   hideNearest();r=track(seconds*30-40);
   rows.push(`seed ${s}: floods ${r.floods}, failed ${r.failed}, repeat ${r.repeat}, longest run ${r.maxRun}${r.stopped?' STOPPED '+r.stopped:''}`);
   repeat+=r.repeat;frames+=r.frames;worst=Math.max(worst,r.maxRun);if(r.stopped)stopped++}
  log(`[2] ${ch} "${goal}" (survive ${seconds} s, player hidden): `+rows.join(' | '));
  check(stopped===0,`setup-beat-ran-${ch}-${goal}`,`${stopped} of 5 runs stopped early`);
  check(repeat===0,`nav-no-repeat-search-${ch}-${goal}`,`${repeat} repeat searches in ${frames} frames (${f(100*repeat/frames,1)}% of frames), longest run ${worst} frames`)}
 // The farmhouse cellar is its own island: after the root shaft the player is where the creature cannot walk.
 seed(21);chapter('drain');Z.use('gate');rebuildZoneNav();goTo('upstairs',Z.spawns.cellar);
 appear('roam');C.pos.set(47.3,0,-22.5);press('KeyW');press('ShiftLeft');
 rec=null;r=(()=>{const R={frames:0,calls:0,floods:0,failed:0,repeat:0,hit:false,run:0,maxRun:0,states:{}};rec=R;
  for(let i=0;i<300;i++){P.yaw+=.12;P.stam=1;R.hit=false;frame();R.frames++;if(R.hit){if(++R.run>R.maxRun)R.maxRun=R.run}else R.run=0;R.states[C.state]=(R.states[C.state]||0)+1;if(P.dead||cut||!S.running){R.stopped='stopped at '+i;break}}
  rec=null;return R})();
 release('KeyW');release('ShiftLeft');
 log('[2] crypt, player sprinting in the cellar, creature 11 m away in the root chamber: '+sum(r));
 check(r.repeat===0,'nav-no-repeat-search-crypt-cellar',`${r.repeat} repeat searches in ${r.frames} frames, longest run ${r.maxRun} frames`);

 // ---- 3. where can the player stand so that nav() has no route? (the audit's "pocket behind low furniture")
 // Player cells on a 0.25 m grid, flooded from the spawns: walking, crouching through gaps, and hopping the low
 // colliders a jump clears (top <= 0.95 m). A spot counts when its nav cell is cut off from the creature.
 const comp=new Uint8Array(navCount),q=new Int32Array(navCount);
 const PS=950,PM=475,PC=PS*PS,pw=new Uint8Array(PC),pr=new Uint8Array(PC),pq=new Int32Array(PC);
 function pockets(label,spawns,from){
  comp.fill(0);let h=0,t=1;const s=walkableCell(V3([from.x,0,from.z]));q[0]=s;comp[s]=1;
  while(h<t){const n=q[h++];for(const d of steps){const m=n+d;if(!walls[m]&&!comp[m]){comp[m]=1;q[t++]=m}}}
  let free=0;for(let n=0;n<navCount;n++)if(!walls[n])free++;
  pw.fill(0);pr.fill(0);for(let n=0;n<PS;n++)pw[n]=pw[PC-1-n]=pw[n*PS]=pw[n*PS+PS-1]=1;
  for(const c of cols){if(c.gap||(c.low&&c.top!=null&&c.top<=.95))continue;
   for(let z=Math.ceil((c.z0-.35)*4);z<=(c.z1+.35)*4;z++)for(let x=Math.ceil((c.x0-.35)*4);x<=(c.x1+.35)*4;x++){const i=(z+PM)*PS+x+PM;if(i>=0&&i<PC)pw[i]=1}}
  if(!Z.farm){const b=Z.bounds;for(let n=0;n<PC;n++){const x=(n%PS-PM)*.25,z=(Math.floor(n/PS)-PM)*.25;if(x<=b.x0||x>=b.x1||z<=b.z0||z>=b.z1)pw[n]=1}}
  h=t=0;for(const p of spawns){const i=(Math.round(p.z*4)+PM)*PS+Math.round(p.x*4)+PM;if(!pw[i]&&!pr[i]){pr[i]=1;pq[t++]=i}}
  const st=[1,-1,PS,-PS];while(h<t){const n=pq[h++];for(const d of st){const m=n+d;if(!pw[m]&&!pr[m]){pr[m]=1;pq[t++]=m}}}
  let bad=0,eg='';for(let n=0;n<PC;n++){if(!pr[n])continue;const x=(n%PS-PM)*.25,z=(Math.floor(n/PS)-PM)*.25,e=walkableCell(V3([x,0,z]));if(walls[e]||!comp[e]){bad++;eg=eg||`(${x},${z})`}}
  let reach=0;for(let n=0;n<navCount;n++)if(comp[n])reach++;
  log(`[3] ${label}: nav grid ${free} free cells, ${reach} reachable by the creature, ${free-reach} free but cut off; player can reach ${f(t*.0625,0)} m2, of which ${f(bad*.0625,2)} m2 has no nav route${eg?' e.g. '+eg:''}`);
  check(bad===0,`no-player-spot-without-route-${label.replace(/ /g,'-')}`,`${f(bad*.0625,2)} m2${eg?' at '+eg:''}`);
  log(`INFO no-free-cells-cut-off-${label.replace(/ /g,'-')} ${free-reach} free nav cells the creature cannot reach (cut off by design; nothing targets them)`)}
 chapter('harvest');pockets('farm',CAMPAIGN.filter(c=>c.zone==='farm').map(c=>c.spawn),{x:.4,z:60});
 chapter('drain');pockets('crypt gate closed',[Z.spawns.start],Z.creature.spawn);
 Z.use('gate');rebuildZoneNav();pockets('crypt gate open',Object.values(Z.spawns),Z.creature.spawn);
 chapter('station');pockets('station',Object.values(Z.spawns),Z.creature.spawn);

 // ---- 4. cost of one nav() call (ms), 200 forced searches each
 let counterBroken='';
 function cost(label,from,to,n=200){
  C.pos.set(from.x,0,from.z);const goal=V3([to.x,0,to.z]);
  destination=-1;_nav(goal);let cells=0;for(let i=0;i<navCount;i++)if(nextCell[i])cells++;
  const st=walkableCell(C.pos),en=walkableCell(goal),failed=st!==en&&!nextCell[st];
  const f0=floods;let a=now();for(let i=0;i<n;i++){destination=-1;_nav(goal)}const forced=(now()-a)/n;
  const unreach=!reached[st]||!reached[en];             // the probe counts a search by its nextCell.fill()
  if(unreach?floods-f0>0:floods-f0<n)counterBroken=label+(unreach?': unreachable target still searched':': forced searches not counted');
  a=now();for(let i=0;i<n*20;i++)_nav(goal);const again=(now()-a)/(n*20);
  log(`[4] ${label}: ${failed?'UNREACHABLE':'reachable'}, cells flooded ${cells}, first call ${f(forced,4)} ms, next call same target ${f(again,4)} ms${failed?' (repeats in full)':' (cached)'}`);
  return {forced,again,failed}}
 Math.random=realRandom;
 chapter('harvest');
 cost('farm 5 m',{x:.4,z:70},{x:.4,z:75});
 cost('farm 30 m',{x:-29.6,z:75},{x:.4,z:75});
 cost('farm corner to corner (worst single flood)',{x:-110,z:-110},{x:110,z:110});
 chapter('drain');
 cost('crypt spawn to player start',Z.creature.spawn,Z.spawns.start);
 const gate=cost('crypt, target behind closed gate',Z.creature.spawn,{x:23.25,z:-57});
 cost('crypt, target in the cellar',Z.creature.spawn,Z.spawns.cellar);
 const voidc=cost('crypt, target in the void outside the tunnels',Z.creature.spawn,{x:10,z:-10});
 chapter('station');
 cost('station spawn to arrival',Z.creature.spawn,Z.spawns.arrival);
 cost('station, target outside the fence',Z.creature.spawn,{x:-38,z:-38});
 check(!counterBroken,'setup-search-counter-works',counterBroken?`(${counterBroken}): nav() search counting is off, so the repeat-search lines above are void`:'unreachable target: nav returns before any nextCell.fill; every reachable forced search was counted');
 check(gate.again<.01,'nav-unreachable-second-call-is-cheap-gate',`second call ${f(gate.again,4)} ms vs first ${f(gate.forced,4)} ms`);
 check(voidc.again<.01,'nav-unreachable-second-call-is-cheap-void',`second call ${f(voidc.again,4)} ms vs first ${f(voidc.forced,4)} ms`);
 Math.random=realRandom;
}catch(e){log('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
