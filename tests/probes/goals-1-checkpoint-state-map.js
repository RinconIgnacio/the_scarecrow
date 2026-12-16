// Finding 1, checkpoint map: what would a "resume at goal N" have to restore, and can today's hooks do it?
// A = state when goal N becomes current after really playing the chapter (real handlers, E presses).
// B = state after a fresh applyChapter() plus replaying, for every earlier goal, only the hooks the game
//     already has (wake, Z.setPower, Z.use, place) and the flags its handlers set (P.done, P.got, item.on).
// PASS means B equals A for every goal-driven field, so a checkpoint only needs the goal index (plus the
// free state listed at the end, which no goal sets). Also reports whether goal N can be walked to from the
// chapter spawn, i.e. whether the checkpoint must store a position.
// Run: tests/probe.sh goals-1-checkpoint-state-map   (add 1 for touch emulation). PASS/FAIL lines: a FAIL is the defect, still present.
{
// Shared harness (same stubs as tests/checks.js): frame() ticks at a fixed 1/30 s, nothing is drawn,
// Math.random is seeded so every run is the same. Input goes through the game's own handlers.
const lines=[];const log=t=>lines.push(t);
const ok=(pass,name,val)=>lines.push((pass?'PASS ':'FAIL ')+name+' :: '+val);
const realRaf=window.requestAnimationFrame,realRender=renderer.render,realDelta=clock.getDelta,realRandom=Math.random;
const savedStore={};for(const k of ['chapter','tapes','run'])savedStore[k]=localStorage.getItem('the-scarecrow.'+k);
let seed=20261212;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
const tick=(n=1)=>{while(n--)frame()};
const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
// Stand next to an item, look at it, and press E through the real keydown handler (holds are waited out).
function useItem(o,hold=true){
 for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
  const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
  const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
  tick(2);if(focus===o){press('KeyE');if(P.busy&&hold){const t=P.busy.left;tick(Math.ceil(t*30)+4)}return true}
 }
 return false
}
// Finish the current goal the way a player would: walk onto the spot, press E at the item, or wait it out.
function playGoal(g,quiet=true){
 if(quiet)calm();
 if(g.kind==='reach'){const t=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];P.pos.set(t.x,0,t.z);tick(2)}
 else if(g.kind==='wait'||g.kind==='survive'){const c=g.hide&&!P.crouch;if(c)press('KeyC');for(let n=Math.ceil(g.seconds*30)+3;n-->0&&!P.dead;){if(quiet)calm();tick()}if(c&&P.crouch)press('KeyC')}
 else if(g.kind==='collect'){for(const id of g.ids)if(!gotId(id)){if(quiet)calm();const o=inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);if(!o||!useItem(o))throw Error('cannot take '+id);skipScenes()}}
 else{const o=inter.find(o=>g.kind==='exit'?o.kind==='exit'&&(!g.item||o.id===g.item):o.id===(g.item||g.id));if(!o||!useItem(o))throw Error('cannot use '+g.id)}
 tick();
}
// Start a chapter from its beginning and play it until `goalId` is the current goal.
// Goals from `wildFrom` on are played without parking the creature.
function playTo(chapterId,goalId,wildFrom){
 startChapter(chapterIndex(chapterId));skipScenes();let wild=false;
 for(let n=0;n<40;n++){
  const g=current();if(!g)throw Error(chapterId+' ended before '+goalId);
  if(g.id===wildFrom)wild=true;
  if(g.id===goalId)return g;
  playGoal(g,!wild);skipScenes();
  if(P.dead)throw Error('died on the way to '+goalId+' at '+g.id);
 }
 throw Error('never reached '+goalId);
}
// The creature catches the player (its real contact kill), the game-over screen comes up, the player clicks Rewind.
function killPlayer(){
 P.hidden=null;Object.assign(C,{state:'hunt',fly:false,y:0,lost:0,sawHide:false,aware:1,approach:null});C.g.visible=true;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,-.7]]){C.pos.set(P.pos.x+dx,0,P.pos.z+dz);if(!blocked(P.pos.x,P.pos.z,C.pos.x,C.pos.z,true))break}
 C.last.copy(P.pos);for(let n=0;n<90&&!P.dead;n++)tick();
 if(!P.dead)throw Error('creature did not kill in '+chap().id);
 for(let n=0;n<400&&$('over').classList.contains('hide');n++)tick();
 if($('over').classList.contains('hide'))throw Error('no game-over screen');
}
function rewind(){killPlayer();$('retry').click();tick(2)}
const lang0=language.current;
function setup(){
 document.querySelector('[data-lang=es]').click();   // the probes read Spanish HUD text
 $('start').classList.add('hide');$('hud').hidden=false;$('over').classList.add('hide');$('win').classList.add('hide');
 S.started=S.running=true;
}
function restore(){
 try{document.querySelector('[data-lang='+lang0+']').click()}catch(e){}
 for(const k in savedStore)try{savedStore[k]==null?localStorage.removeItem('the-scarecrow.'+k):localStorage.setItem('the-scarecrow.'+k,savedStore[k])}catch(e){}
 Math.random=realRandom;renderer.render=realRender;clock.getDelta=realDelta;window.requestAnimationFrame=realRaf;S.running=false;
}
try{
 setup();
 const key=o=>o.kind+':'+o.id;
 function snap(){
  return {
   done:Object.keys(P.done).sort().join(','),got:Object.keys(P.got).sort().join(','),
   unlocked:P.unlocked,padlock:padlock.visible,
   // the six board spots' `on` is re-derived every frame by boardStep (T4 change 6), so they do not count
   itemsOff:inter.map((o,i)=>o.on||boards[o.id]?null:key(o)+'#'+i).filter(Boolean).join(','),
   // ward and obj meshes are re-derived from item.on and distance every frame (game.js world()), so only the other kinds count
   meshHidden:inter.map((o,i)=>o.mesh.visible||o.kind==='ward'||o.kind==='obj'?null:key(o)+'#'+i).filter(Boolean).join(','),
   boards:Object.keys(boards).filter(k=>boards[k].visible).join(','),
   gateCollider:zones.crypt.cols.some(c=>c.x0===22&&c.x1===24.5&&c.z0===-54.12),
   gateNavWall:Z.id==='crypt'?walls[cellIndex(23.25,-54)]:null,
   lampLit:zones.crypt.lit,
   stationLightsOn:zones.station.lights.filter(l=>l.userData.power&&l.intensity>0).length,
   nicoVisible:story.nico.visible,nicoNear:story.nico.userData.near,
   // the survive bar is live (the clock and why it waits, redrawn every frame), so only the goal text counts
   objective:$('obj').textContent.replace(/Cintas.*$/,'').replace(/ [▮▯]{10}( · .*)?$/,'')
  }
 }
 const free=()=>`bottles=${P.bottles} bat=${P.bat.toFixed(2)} tapes=${P.tapes.length} recordings=${P.recordings} wardsUsed=${wards.map(w=>w.used).join('')} marksDone=${marks.filter(m=>m.done).length} lures=${C.lures} S.t=${S.t.toFixed(0)}`;
 // The reference "resume at goal N": nothing here is new game logic, only existing hooks in goal order.
 function rebuild(ci,N){
  CH=ci;const c=chap();reset(true);applyChapter();
  place(spawnPoint(c));wake(c.creature||'off');resumePlay();
  for(const g of c.goals.slice(0,N)){
   if(g.creature)wake(g.creature);
   if(g.power!=null)Z.setPower?.(g.power);
   P.done[g.id]=1;
   for(const id of g.kind==='collect'?g.ids:g.kind==='obj'?[g.id]:[]){
    if(id==='candado'){P.unlocked=true;padlock.visible=false;const k=inter.find(o=>o.kind==='padkey');k.on=false;k.mesh.visible=false;continue}
    P.got[id]=1;const o=itemFor(id);if(!o)continue;o.on=false;
    if(o.kind==='use')Z.use?.(id);else o.mesh.visible=false;
   }
   if(g.kind==='use'){
    const id=g.item||g.id;
    if(Z.use?.(g.id))rebuildZoneNav();if(g.restore)Z.setPower?.(true);
    if(!c.goals.some(x=>x!==g&&!goalDone(x)&&x.kind==='use'&&(x.item||x.id)===id))itemFor(id).on=false;
   }
   if(g.kind==='exit'&&g.spawn)place(Z.spawns[g.spawn]);
  }
  advance();
 }
 // Can the nav grid be walked from a to b right now?
 const seen=new Uint8Array(navCount),q=new Int32Array(navCount);
 // Returns the walk in metres (4-connected half-metre grid, so an upper bound), or false when there is no way.
 const depth=new Int32Array(navCount);
 function walkable(a,b){
  seen.fill(0);const s=walkableCell(V3([a.x,0,a.z])),e=walkableCell(V3([b.x,0,b.z]));let h=0,t=1;q[0]=s;seen[s]=1;depth[s]=0;
  while(h<t){const n=q[h++];if(n===e)return Math.max(1,Math.round(depth[n]/2));for(const d of [1,-1,navSize,-navSize]){const m=n+d;if(m>=0&&m<navCount&&!walls[m]&&!seen[m]){seen[m]=1;depth[m]=depth[n]+1;q[t++]=m}}}
  return false;
 }
 function target(g){
  if(g.kind==='reach')return g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];
  if(g.kind==='collect'){const id=g.ids.find(i=>!gotId(i)),o=inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);return o&&o.pos}
  if(g.kind==='exit'){const o=inter.find(o=>o.kind==='exit'&&(!g.item||o.id===g.item));return o&&o.pos}
  if(g.kind==='use'||g.kind==='obj'){const o=itemFor(g.item||g.id);return o&&o.pos}
  return null;
 }
 const cdesc=()=>`${C.state}${C.g.visible?' visible':' hidden'} ${Math.hypot(C.pos.x-P.pos.x,C.pos.z-P.pos.z).toFixed(0)}m`;
 let total=0,same=0;const differing=new Set(),needPos=[];
 for(const [ci,c] of CAMPAIGN.entries()){
  // A: real play
  const A=[],realC=[],realPos=[],bearings=[];P.tapes=[];startChapter(ci);skipScenes();
  for(let n=0;n<40&&chap()===c&&current()&&!P.won;n++){
   const g=current();A[c.goals.indexOf(g)]=snap();realC[c.goals.indexOf(g)]=cdesc();realPos[c.goals.indexOf(g)]=P.pos.x.toFixed(1)+','+P.pos.z.toFixed(1);
   // Record the actual first hint for each objective at the position where it starts.
   // Survival timers and the final decision intentionally give no direction.
   const hint=guideTo(g),spots=goalSpots(g),directed=g.kind!=='survive'&&!g.choices;
   const close=spots.some(p=>Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<=.35);
   bearings[c.goals.indexOf(g)]=hint;
   ok(directed?spots.length>0&&(close||/[↑↗→↘↓↙←↖] [0-9]+ m/.test(hint)):!hint,
      'compass '+c.id+'/'+g.id, hint||(close?'in reach':'no bearing'));
   playGoal(g);skipScenes();
  }
  $('win').classList.add('hide');
  log(`--- ch${c.chapter} ${c.id} (${c.zone}), ${c.goals.length} goals, chapter creature='${c.creature}'${c.wake?' wake='+c.wake+'s':''}`);
  for(const [N,g] of c.goals.entries()){
   rebuild(ci,N);
   const B=snap(),diff=Object.keys(B).filter(k=>String(A[N]?.[k])!==String(B[k]));
   const tg=target(g),sp=spawnPoint(c),fromSpawn=tg?walkable(sp,tg):null,fromPlaced=tg?walkable(P.pos,tg):null;
   total++;if(!diff.length&&A[N])same++;for(const d of diff)differing.add(d);
   if(tg&&fromSpawn===false)needPos.push(c.id+':'+g.id);
   const flags=['creature','power','nico','blink','restore','hold','spawn','seconds'].filter(k=>g[k]!=null).map(k=>k+'='+g[k]).join(' ');
   log(`${String(N+1).padStart(2)} ${g.id.padEnd(9)} ${g.kind.padEnd(7)} ${flags.padEnd(28)} rebuild=${!A[N]?'NO-REAL-SNAPSHOT':diff.length?'DIFF '+diff.map(k=>k+': real='+A[N][k]+' rebuilt='+B[k]).join(' ; '):'same'} | hint ${bearings[N]||"-"} | began at (${realPos[N]}) | walk to its target from the chapter spawn: ${fromSpawn===null?'-':fromSpawn===false?'NO WAY':'<='+fromSpawn+' m'}${fromPlaced!==fromSpawn?', from the exit spawn: <='+fromPlaced+' m':''} | creature: real play ${realC[N]} / after resume ${cdesc()} timer=${isFinite(C.timer)?C.timer.toFixed(0):C.timer}`);
  }
 }
 ok(same===total,'replaying the existing hooks in goal order rebuilds every goal-driven field at every goal',`${same}/${total} goals identical; fields that differed: ${[...differing].join(',')||'none'}`);
 log('INFO goals whose target cannot be walked to from the chapter spawn (checkpoint must store a position or the exit spawn): '+(needPos.join(', ')||'none'));
 // Free state: set by the player, not by goals. Show it is real, and that a chapter start wipes it.
 startChapter(chapterIndex('station'));skipScenes();calm();
 for(const o of inter.filter(o=>o.kind==='bottle'))useItem(o);
 useItem(inter.find(o=>o.kind==='bat'));const w=wards[0];useItem(w);press('KeyE');
 const f0=free();
 log('INFO free state after taking 3 bottles, 1 battery and using 1 hiding place in ch6: '+f0);
 $('retry').onclick();tick(2);
 log('INFO the same after Rewind (what a checkpoint must carry by value if it is to survive): '+free());
 // Z.use('gate') is not safe to call twice: it splices index -1.
 enterZone('crypt');zones.crypt.reset();const n0=zones.crypt.cols.length;zones.crypt.use('gate');const n1=zones.crypt.cols.length;zones.crypt.use('gate');const n2=zones.crypt.cols.length;zones.crypt.reset();
 ok(n1===n2,'crypt Z.use("gate") can be replayed without removing another collider',`cols ${n0} -> ${n1} after first call -> ${n2} after second call (a restore must call Z.reset() first, once)`);
}catch(e){log("PROBE ERROR "+e.stack)}
finally{restore()}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
