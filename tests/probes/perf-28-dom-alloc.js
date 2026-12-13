// Finding 28: per-frame DOM writes and allocations.
//   tests/probe.sh perf-28-dom-alloc
// Counts, per frame of live play: (1) writes the game makes to DOM properties, and how many of them set the value
// the property already has ("redundant"); (2) what actually changes in the DOM (MutationObserver records);
// (3) getElementById lookups; (4) THREE.Vector3 objects the game code creates (new + clone), by phase.
// It also times the seven unconditional HUD writes (game.js:1383, 1390, 1431, 1437, 469) in a tight loop to put a cost on them.
// Every PASS/FAIL line states what the game SHOULD do; the redundant-write and Vector3 lines fail today.
// Counts are exact (Math.random seeded, dt 1/30 s, renderer.render stubbed). The cost is CPU-side on this Mac,
// with no style recalculation or layout behind it (an automation tab never paints), so it is a lower bound.
{
const lines=[];const log=t=>lines.push(t);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>{clock.elapsedTime+=1/30;return 1/30};
 const now=()=>performance.now(),f=(v,d=2)=>v.toFixed(d);
 const seed=s=>{Math.random=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const realRandom=Math.random;
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const check=(ok,name,value)=>log((ok?'PASS ':'FAIL ')+name+' '+value);
 let first=true;
 function chapter(id){P.tapes=[];startChapter(chapterIndex(id),first?'start':undefined);first=false;for(let n=0;cut&&n<20;n++)press('Space');if(cut||!S.running)throw Error('chapter '+id+' did not start')}

 // ---- cost of the six unconditional HUD writes, before any instrumentation is installed
 chapter('harvest');for(let i=0;i<5;i++)frame();
 {const N=200000,T=clock.elapsedTime;
  let a=now();
  for(let i=0;i<N;i++){
   $('prompt').textContent='';$('stamfill').style.width=P.stam*100+'%';$('stam').style.opacity=P.stam<.99?1:0;
   $('dot').style.visibility=(T%1.2)<.7?'visible':'hidden';$('batfill').style.width=P.bat*100+'%';$('batfill').style.background=P.bat<.2?'var(--rec)':'#fff';
   $('mic').hidden=!(P.zoom&&P.bat)}
  const unguarded=(now()-a)/N*1000;
  let lp,lw,lo,lv,lb,lc,lm;a=now();
  for(let i=0;i<N;i++){
   const p='',w=P.stam*100+'%',o=P.stam<.99?1:0,v=(T%1.2)<.7?'visible':'hidden',b=P.bat*100+'%',c=P.bat<.2?'var(--rec)':'#fff',m=!(P.zoom&&P.bat);
   if(p!==lp)$('prompt').textContent=lp=p;if(w!==lw)$('stamfill').style.width=lw=w;if(o!==lo)$('stam').style.opacity=lo=o;
   if(v!==lv)$('dot').style.visibility=lv=v;if(b!==lb)$('batfill').style.width=lb=b;if(c!==lc)$('batfill').style.background=lc=c;if(m!==lm)$('mic').hidden=lm=m}
  const guarded=(now()-a)/N*1000;
  log(`[cost] the seven unconditional HUD writes of frame() and updateTape() with unchanged values: ${f(unguarded,2)} µs per frame; written only on change: ${f(guarded,2)} µs per frame (${N} iterations each)`);
  check(true,'info-hud-write-cost',`${f(unguarded-guarded,2)} µs per frame saved by writing on change = ${f((unguarded-guarded)/16667*100,3)}% of a 60 Hz frame`)}

 // ---- instrumentation
 const W={};let redundantFrame=0,writesFrame=0;
 const note=(key,changed)=>{const w=W[key]=W[key]||{n:0,red:0};w.n++;writesFrame++;if(!changed){w.red++;redundantFrame++}};
 const wrapAccessor=(el,proto,prop)=>{const d=Object.getOwnPropertyDescriptor(proto,prop);
  Object.defineProperty(el,prop,{configurable:true,get(){return d.get.call(this)},set(v){const b=d.get.call(this);d.set.call(this,v);note(el.id+'.'+prop,d.get.call(this)!==b)}})};
 for(const el of [...document.querySelectorAll('[id]'),document.body]){
  if(!el.id)el.id='body';
  wrapAccessor(el,Node.prototype,'textContent');wrapAccessor(el,Element.prototype,'innerHTML');wrapAccessor(el,HTMLElement.prototype,'hidden');
  const style=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'style').get.call(el);
  const sp=new Proxy(style,{
   set(t,p,v){const b=t[p];t[p]=v;note(el.id+'.style.'+String(p),t[p]!==b);return true},
   get(t,p){const v=t[p];if(p==='setProperty')return (k,val,pr)=>{const b=t.getPropertyValue(k);t.setProperty(k,val,pr);note(el.id+'.style.'+k,t.getPropertyValue(k)!==b)};return typeof v==='function'?v.bind(t):v}});
  Object.defineProperty(el,'style',{configurable:true,get(){return sp}});
  const cl=Object.getOwnPropertyDescriptor(Element.prototype,'classList').get.call(el);
  const cp=new Proxy(cl,{get(t,p){const v=t[p];if(p==='add'||p==='remove'||p==='toggle')return (...a)=>{const b=el.className,r=v.apply(t,a);note(el.id+'.classList.'+p+'('+a[0]+')',el.className!==b);return r};return typeof v==='function'?v.bind(t):v}});
  Object.defineProperty(el,'classList',{configurable:true,get(){return cp}});
 }
 let lookups=0;const gebi=document.getElementById.bind(document);document.getElementById=id=>{lookups++;return gebi(id)};
 let canvasWrites=0;const put=nctx.putImageData.bind(nctx);nctx.putImageData=(...a)=>{canvasWrites++;return put(...a)};
 const M={};const mo=new MutationObserver(()=>{});mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,characterData:true});
 const drain=()=>{for(const r of mo.takeRecords()){const k=r.type+' '+(r.target.id||r.target.parentNode?.id||r.target.nodeName)+(r.attributeName?'@'+r.attributeName:'');M[k]=(M[k]||0)+1}};
 // Vector3 created by game code, by phase
 let phase='rest';const V={p:0,c:0,w:0,rest:0};
 const RealV=THREE.Vector3,clone=RealV.prototype.clone;
 THREE.Vector3=function(x,y,z){V[phase]++;return new RealV(x,y,z)};THREE.Vector3.prototype=RealV.prototype;
 RealV.prototype.clone=function(){V[phase]++;return clone.call(this)};
 const _p=pUpdate,_c=cUpdate,_w=world;
 pUpdate=function(dt){phase='p';try{return _p(dt)}finally{phase='rest'}};
 cUpdate=function(dt){phase='c';try{return _c(dt)}finally{phase='rest'}};
 world=function(dt,T){phase='w';try{return _w(dt,T)}finally{phase='rest'}};
 // Other garbage world() creates: an array that .includes() is called on, or a callback handed to traverse(),
 // that was never seen before is a fresh object (the item loop at game.js:1371 makes one of each per item per frame).
 const seenA=new WeakSet(),seenF=new WeakSet();let freshA=0,freshF=0;
 const inc=Array.prototype.includes,trav=THREE.Object3D.prototype.traverse;
 Array.prototype.includes=function(...a){if(phase==='w'&&!seenA.has(this)){seenA.add(this);freshA++}return inc.apply(this,a)};
 THREE.Object3D.prototype.traverse=function(cb){if(phase==='w'&&!seenF.has(cb)){seenF.add(cb);freshF++}return trav.call(this,cb)};

 function hold(state,ctx){
  if(state==='off'){if(C.state!=='wait')wake('off');return}
  if(state==='calm'){C.aware=0;C.flyT=Infinity;if(C.state!=='roam'){C.state='roam';C.tgt=roamPick()}}
  if(state==='hunt'&&C.state!=='hunt'){Object.assign(C,{state:'hunt',lost:0,aware:1});C.last.copy(P.pos)}
  if(Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z)<4){C.pos.copy(ctx.home);C.y=0;C.fly=false;C.approach=null;C.stuck=0}
 }
 const FR=300,CH_OF={farm:'harvest',crypt:'drain',station:'station'};
 const totals={red:0,frames:0,vp:0,vc:0};
 for(const zone of ['farm','crypt','station'])for(const state of ['off','calm','hunt']){
  seed(7);chapter(CH_OF[zone]);
  const p0=P.pos.clone(),home=Z.farm?cellPoint(walkableCell(V3([p0.x-30,0,p0.z]))):V3([Z.creature.spawn.x,0,Z.creature.spawn.z]),ctx={home};
  if(state==='off')wake('off');else{appear('hunt');C.pos.copy(home);C.y=0;C.flyT=Infinity;if(state==='calm'){C.state='roam';C.tgt=roamPick()}}
  press('KeyW');for(let i=0;i<10;i++){hold(state,ctx);P.yaw+=.02;frame()}
  for(const k in W)delete W[k];for(const k in M)delete M[k];drain();for(const k in M)delete M[k];
  lookups=canvasWrites=0;V.p=V.c=V.w=V.rest=0;let red=0,writes=0,bad=0;
  freshA=freshF=0;
  for(let i=0;i<FR;i++){hold(state,ctx);P.yaw+=.02;redundantFrame=writesFrame=0;const v0=V.rest;frame();red+=redundantFrame;writes+=writesFrame;drain();if(!S.running||P.dead||cut)bad++}
  release('KeyW');
  const muts=Object.values(M).reduce((a,b)=>a+b,0);
  const top=Object.entries(W).filter(([k,w])=>w.n>=FR*.5).sort((a,b)=>b[1].n-a[1].n).map(([k,w])=>`${k} ${f(w.n/FR,2)}/f (${f(w.red/FR,2)} redundant)`).join('; ');
  log(`[${zone} ${state}] DOM property writes ${f(writes/FR)}/frame, redundant ${f(red/FR)}/frame; real DOM mutations ${f(muts/FR)}/frame; getElementById ${f(lookups/FR,1)}/frame; grain putImageData ${f(canvasWrites/FR)}/frame`);
  log(`    every-frame writes: ${top}`);
  log(`    mutations: ${Object.entries(M).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>k+' '+f(n/FR)+'/f').join('; ')||'none'}`);
  log(`    Vector3 created per frame: pUpdate ${f(V.p/FR)} cUpdate ${f(V.c/FR)} world ${f(V.w/FR)} rest of frame ${f(V.rest/FR)}; other garbage world() creates per frame: ${f(freshA/FR,1)} fresh arrays + ${f(freshF/FR,1)} fresh closures (live items: ${inter.length})`);
  check(bad===0,`harness-${zone}-${state}`,`frames outside live play ${bad}`);
  check(red===0,`no-redundant-dom-writes-${zone}-${state}`,`${f(red/FR)} redundant writes per frame of ${f(writes/FR)} writes`);
  check(V.p===0,`no-vector3-alloc-pUpdate-${zone}-${state}`,`${f(V.p/FR)} per frame`);
  if(state!=='off')check(V.c===0,`no-vector3-alloc-cUpdate-${zone}-${state}`,`${f(V.c/FR)} per frame`);
  check(freshA+freshF<FR*.5,`no-per-item-garbage-in-world-${zone}-${state}`,`${f(freshA/FR,1)} fresh arrays + ${f(freshF/FR,1)} fresh closures per frame`);
 }
 Math.random=realRandom;THREE.Vector3=RealV;RealV.prototype.clone=clone;Array.prototype.includes=inc;THREE.Object3D.prototype.traverse=trav;
 log(`heap: performance.memory.usedJSHeapSize is bucketed in this browser (${performance.memory?.usedJSHeapSize} before and after), so bytes per frame cannot be read in-page`);
}catch(e){log('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
