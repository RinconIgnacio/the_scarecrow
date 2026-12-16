// Perf baseline: CPU-side time of frame() per zone (farm, crypt, station) and creature state (off, calm, search, hunt).
//   tests/probe.sh perf-baseline-frame      (add 1 for touch emulation)
// JS rows: renderer.render stubbed. GL rows: the real renderer.render. These are CPU-side numbers on this Mac:
// a render call here is the scene walk plus GL command submission; the GPU executes the commands later, so
// GPU time is NOT measured. The GLFIN rows add gl.finish() after each frame as a rough hint only.
// dt is fixed at 1/30 s and clock.elapsedTime advances, so the 24 Hz film grain runs as in play.
// performance.now() is clamped to 0.1 ms in this browser: per-frame p50/p95/max are multiples of 0.1 ms,
// means are not quantised, and "block" figures are means over 30 consecutive frames (3 µs resolution).
// States are held by a fix-up between frames, outside the timed region (see hold()). The player walks a
// 5 m circle at the chapter spawn with the camera raised. Audio node creation is async and not in frame().
// Each zone is drawn for 300 frames first so cold shader compiles and uploads (see perf-27-zone-switch.js) are
// not in the baseline. BUDGET turns the baseline into a regression check.
{
const lines=[];const log=t=>lines.push(t);
const fin=()=>{const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)};
(async()=>{
try{
 // Models and textures load after this block runs; wait so draw calls and triangles are the real ones.
 let loaded=false;THREE.DefaultLoadingManager.onLoad=()=>{loaded=true};
 for(let i=0;i<120&&!loaded;i++)await new Promise(r=>setTimeout(r,500));
 await new Promise(r=>setTimeout(r,1500));
 const now=()=>performance.now();
 const JS_FRAMES=1800,GL_FRAMES=600,DT=1/30;
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>{clock.elapsedTime+=DT;return DT};
 const realRender=renderer.render,gl=renderer.getContext();
 const acc={p:0,c:0,w:0,nav:0,r:0,navCalls:0,floods:0,calls:0,tris:0};
 const _p=pUpdate,_c=cUpdate,_w=world,_n=nav;
 pUpdate=function(dt){const a=now();const v=_p(dt);acc.p+=now()-a;return v};
 cUpdate=function(dt){const a=now();const v=_c(dt);acc.c+=now()-a;return v};
 world=function(dt,T){const a=now();const v=_w(dt,T);acc.w+=now()-a;return v};
 nav=function(g){acc.navCalls++;const a=now();const v=_n(g);acc.nav+=now()-a;return v};
 nextCell.fill=function(...a){acc.floods++;return Int32Array.prototype.fill.apply(this,a)};
 const glRender=function(s,c){const a=now();realRender.call(renderer,s,c);acc.r+=now()-a;acc.calls+=renderer.info.render.calls;acc.tris+=renderer.info.render.triangles};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const CHAPTER={farm:'harvest',crypt:'drain',station:'station'};
 let first=true;
 function setup(zone){
  P.tapes=[];startChapter(chapterIndex(CHAPTER[zone]),first?'start':undefined);first=false;
  for(let n=0;cut&&n<20;n++)press('Space');
  if(cut||!S.running||Z.id!==zone)throw Error('setup '+zone+' failed: cut '+!!cut+' running '+S.running+' zone '+Z.id);
 }
 // Keeps the creature in one state for the whole run. Runs between frames, never inside the timed region.
 function hold(state,ctx){
  // A long wait can now call a second attacker. Hold the same short grace
  // period as a rewind so the 'off' row actually measures an empty scene.
  if(state==='off'){
   if(C.state!=='wait'){wake('off');ctx.fix++}
   C.timer=CP_GRACE;return
  }
  if(state==='calm'){C.aware=0;C.flyT=Infinity;if(C.state!=='roam'){C.state='roam';C.tgt=roamPick();ctx.fix++}}
  if(state==='search'){C.aware=0;if(C.state!=='search'){searchAt(ctx.anchor,1e9);ctx.fix++}}
  if(state==='hunt'&&C.state!=='hunt'){Object.assign(C,{state:'hunt',lost:0,aware:1});C.last.copy(P.pos);ctx.fix++}
  if(Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z)<4){C.pos.copy(ctx.home);C.y=0;C.fly=false;C.approach=null;C.stuck=0;ctx.replaced++}
 }
 const stat=a=>{const s=Float64Array.from(a).sort(),n=s.length;return {mean:a.reduce((x,y)=>x+y,0)/n,p50:s[n>>1],p95:s[Math.floor(n*.95)],max:s[n-1],min:s[0]}};
 const f=(v,d=3)=>v.toFixed(d);
 const results={};
 function run(zone,state,mode,frames,quiet){
  setup(zone);
  const real=mode!=='JS';
  renderer.render=real?glRender:()=>{};
  const p0=P.pos.clone();
  const home=Z.farm?cellPoint(walkableCell(V3([p0.x-30,0,p0.z]))):V3([Z.creature.spawn.x,0,Z.creature.spawn.z]);
  const spots=Z.farm?[cellPoint(walkableCell(V3([p0.x+12,0,p0.z])))]:Z.roam.filter(r=>r.distanceTo(p0)>=10).sort((a,b)=>a.distanceTo(p0)-b.distanceTo(p0));
  const ctx={fix:0,replaced:0,home,anchor:spots[0]||home};
  if(state==='off')wake('off');else{appear('hunt');C.pos.copy(home);C.y=0;C.g.visible=true;C.flyT=Infinity;
   if(state==='calm'){C.state='roam';C.tgt=roamPick()}if(state==='search')searchAt(ctx.anchor,1e9)}
  press('KeyW');
  if(real&&!quiet)for(let i=0;i<30;i++){hold(state,ctx);P.yaw+=.6*DT;frame()}
  const T={frame:[],p:[],c:[],w:[],r:[],calls:[],tris:[],block:[]};
  let navCalls=0,floods=0,navMs=0,bad=0,states={},over=0,uploads=0,worstUpload=0,blockStart=0;
  let progs=renderer.info.programs.length,tex=renderer.info.memory.textures,geo=renderer.info.memory.geometries;
  const t0=S.t,walked0=P.pos.clone();let path=0;
  for(let i=0;i<frames;i++){
   if(i%30===0)blockStart=now();
   hold(state,ctx);P.yaw+=.6*DT;
   for(const k in acc)acc[k]=0;
   const a=now();frame();if(mode==='GLFIN')gl.finish();const b=now();
   T.frame.push(b-a);T.p.push(acc.p);T.c.push(acc.c);T.w.push(acc.w);T.r.push(acc.r);T.calls.push(acc.calls);T.tris.push(acc.tris);
   if(i%30===29)T.block.push((b-blockStart)/30);
   navCalls+=acc.navCalls;floods+=acc.floods;navMs+=acc.nav;
   states[C.state]=(states[C.state]||0)+1;
   if(b-a>16.7)over++;
   const pr=renderer.info.programs.length,tx=renderer.info.memory.textures,ge=renderer.info.memory.geometries;
   if(pr!==progs||tx!==tex||ge!==geo){uploads++;worstUpload=Math.max(worstUpload,b-a);progs=pr;tex=tx;geo=ge}
   path+=walked0.distanceTo(P.pos);walked0.copy(P.pos);
   if(!S.running||P.dead||cut||!$('over').classList.contains('hide'))bad++;
  }
  release('KeyW');
  if(quiet)return;
  const s={};for(const k in T)s[k]=stat(T[k]);
  const rest=s.frame.mean-s.p.mean-s.c.mean-s.w.mean-s.r.mean;
  const key=mode+' '+zone+' '+state;
  results[key]={mean:s.frame.mean,calls:s.calls.max,tris:s.tris.max};
  log(`${mode.padEnd(5)} ${zone.padEnd(7)} ${state.padEnd(6)} n=${frames} frame mean ${f(s.frame.mean)} ms | block p50 ${f(s.block.p50)} p95 ${f(s.block.p95)} | per-frame p50 ${f(s.frame.p50,1)} p95 ${f(s.frame.p95,1)} max ${f(s.frame.max,1)} | pUpdate ${f(s.p.mean)} cUpdate ${f(s.c.mean)} (nav ${f(navMs/frames)}, ${f(navCalls/frames,2)} calls/f, ${f(floods/frames,2)} floods/f) world ${f(s.w.mean)} rest ${f(rest)}`+
   (real?` | render mean ${f(s.r.mean)} p50 ${f(s.r.p50,1)} p95 ${f(s.r.p95,1)} | draw calls mean ${f(s.calls.mean,0)} min ${s.calls.min} max ${s.calls.max} | triangles mean ${f(s.tris.mean,0)} min ${s.tris.min} max ${s.tris.max} | frames over 16.7 ms: ${over}; frames that compiled or uploaded: ${uploads} (worst ${f(worstUpload,1)} ms)`:'')+
   ` | held: fixes ${ctx.fix} re-placed ${ctx.replaced} states ${JSON.stringify(states)}`);
  const lived=Math.abs(S.t-t0-frames*DT)<1e-6&&path>frames*DT*1.5;
  log((bad||!lived?'FAIL':'PASS')+` harness ${key}: frames outside live play ${bad}, game clock +${f(S.t-t0,1)} s, walked ${f(path,0)} m`);
 }
 log(`touch ${TOUCH} canvas ${renderer.domElement.width}x${renderer.domElement.height} pixelRatio ${renderer.getPixelRatio()} antialias ${gl.getContextAttributes().antialias} timer step ${(()=>{let m=1,p=now();for(let i=0;i<50000;i++){const t=now();if(t!==p){m=Math.min(m,t-p);p=t}}return f(m,3)})()} ms`);
 const ZONES=['farm','crypt','station'],STATES=['off','calm','search','hunt'];
 for(const zone of ZONES)run(zone,'hunt','GL',300,true);            // warm every zone with the creature on screen
 for(const zone of ZONES)for(const state of STATES)run(zone,state,'JS',JS_FRAMES);
 // Film grain share: the same farm run with the Film grain setting off.
 $('grain').checked=false;$('grain').onchange();run('farm','off','JS',JS_FRAMES);const noGrain=results['JS farm off'].mean;
 $('grain').checked=true;$('grain').onchange();run('farm','off','JS',JS_FRAMES);
 log(`film grain: farm off frame mean ${f(results['JS farm off'].mean)} ms with grain, ${f(noGrain)} ms without`);
 for(const zone of ZONES)for(const state of STATES)run(zone,state,'GL',GL_FRAMES);
 for(const zone of ZONES)run(zone,'calm','GLFIN',300);
 // Scene inventory (what the renderer can be asked to draw).
 const tri=o=>{let meshes=0,t=0;o.traverse(m=>{if(m.isMesh||m.isPoints||m.isLine){meshes++;const g=m.geometry;let n=(g.index?g.index.count:g.attributes.position?.count||0)/3;if(m.isInstancedMesh)n*=m.count;t+=n}});return `${meshes} meshes, ${Math.round(t)} triangles`};
 const lights=o=>{const L={};o.traverse(m=>{if(m.isLight){const k=m.type+(m.castShadow?'+shadow':'');L[k]=(L[k]||0)+1}});return JSON.stringify(L)};
 log(`inventory: creature ${tri(C.g)} | farm ${tri(farmRoot)} lights ${lights(farmRoot)} | crypt ${tri(zones.crypt.group)} lights ${lights(zones.crypt.group)} | station ${tri(zones.station.group)} lights ${lights(zones.station.group)} | programs ${renderer.info.programs.length} geometries ${renderer.info.memory.geometries} textures ${renderer.info.memory.textures}`);
 // Budgets: [mean ms per frame, max draw calls, max triangles], desktop only. Set on 2026-12-12 from six runs
 // (see ../verify-perf.md): time budgets are about 2.5x the slowest run, because run-to-run noise is +/-25%;
 // draw-call and triangle budgets are the measured maxima plus a few percent (they are exact in the zones).
 // 2026-12-13: the creature's distance LOD (farm.js LODS) cut the calm/search/hunt triangle maxima; those budgets were
 // lowered to two runs' maxima plus about 3% (farm 380332, crypt 80484, station 74001), so new props must claim the room.
 // Same day: the farm hunt maximum is the one frame the creature closes inside 4 m at full detail, 379k-405k over
 // six runs, so farm live is that worst frame (405148) plus 3%: 418000. Crypt effigy seams and patches added 3.8k
 // (live 84288, off 63356). The station's desk, chairs, racks, cabinets, bunk and sky dome added 45k (off 98433 tris
 // and 251 calls, live 119365 and 418).
 const BUDGET=TOUCH?null:{
  'JS farm off':[.12],'JS farm calm':[.12],'JS farm search':[.12],'JS farm hunt':[.12],
  'JS crypt off':[.08],'JS crypt calm':[.08],'JS crypt search':[.12],'JS crypt hunt':[.08],
  'JS station off':[.08],'JS station calm':[.08],'JS station search':[.08],'JS station hunt':[.08],
  'GL farm off':[2.5,500,340000],'GL farm calm':[2.5,680,418000],'GL farm search':[2.5,680,418000],'GL farm hunt':[2.5,680,418000],
  'GL crypt off':[1.2,230,65000],'GL crypt calm':[1.2,400,87000],'GL crypt search':[1.2,400,87000],'GL crypt hunt':[1.2,400,87000],
  'GL station off':[1,256,101000],'GL station calm':[1,428,123000],'GL station search':[1,428,123000],'GL station hunt':[1,428,123000]};
 if(BUDGET)for(const k in BUDGET){const r=results[k],[ms,calls,tris]=BUDGET[k];if(!r){log('FAIL budget '+k+' was not measured');continue}
  log((r.mean<=ms?'PASS':'FAIL')+` budget ${k} frame mean ${f(r.mean)} ms (budget ${ms})`);
  if(calls)log((r.calls<=calls?'PASS':'FAIL')+` budget ${k} draw calls max ${r.calls} (budget ${calls})`);
  if(tris)log((r.tris<=tris?'PASS':'FAIL')+` budget ${k} triangles max ${r.tris} (budget ${tris})`)}
 renderer.render=realRender;
}catch(e){log('PROBE ERROR '+e.stack)}
fin();
})();
}
