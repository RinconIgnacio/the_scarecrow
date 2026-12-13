// Perf baseline: cost of zone changes, nav rebuilds, chapter starts and the work at the end of a cutscene.
//   tests/probe.sh perf-27-zone-switch
// Real renderer. "cold" = the first time this page load draws that place (shader compile, geometry and texture
// upload land in that frame); "warm" = every later visit. CPU-side ms on this Mac; GPU time is not measured.
// performance.now() is clamped to 0.1 ms, so single calls are repeated and averaged.
{
const lines=[];const log=t=>lines.push(t);
const fin=()=>{const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)};
(async()=>{
try{
 let loaded=false;{const prev=THREE.DefaultLoadingManager.onLoad;THREE.DefaultLoadingManager.onLoad=()=>{prev?.();loaded=true}}   // chained: the game's title warm-up runs on it
 for(let i=0;i<120&&!loaded;i++)await new Promise(r=>setTimeout(r,500));
 await new Promise(r=>setTimeout(r,1500));for(let i=0;i<60&&warmQ.length;i++)await new Promise(r=>setTimeout(r,250));log('warm-up queue left '+warmQ.length);
 const now=()=>performance.now(),f=(v,d=2)=>v.toFixed(d);
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>{clock.elapsedTime+=1/30;return 1/30};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const time=fn=>{const a=now();fn();return now()-a};
 const st=a=>{const s=[...a].sort((x,y)=>x-y);return `mean ${f(a.reduce((x,y)=>x+y,0)/a.length)} max ${f(s[s.length-1])} (n=${a.length})`};
 const check=(ok,name,value)=>log((ok?'PASS ':'FAIL ')+name+' '+value);
 const info=()=>`programs ${renderer.info.programs.length} geometries ${renderer.info.memory.geometries} textures ${renderer.info.memory.textures}`;
 const frames=n=>{const t=[];for(let i=0;i<n;i++)t.push(time(frame));return t};
 const show=t=>t.map(v=>f(v,1)).join(' ');

 // ---- A. cold: the very first frames of a new game (prologue), then first gameplay frames on the farm
 log('before first render: '+info());
 let t=time(()=>{P.tapes=[];startChapter(0,'start')});
 if(cut?.name!=='prologue')throw Error('prologue did not start');
 let ft=frames(5);const coldFarm=ft[0];
 log(`[A] new game: startChapter(chapel) ${f(t)} ms; first 5 prologue frames ${show(ft)} ms; ${info()}`);
 const ends=[];while(cut)ends.push(time(()=>press('Space')));
 ft=frames(5);
 log(`[A] skipping the 3 intro scenes (Space → endCut → next scene / afterIntro): ${show(ends)} ms; first 5 gameplay frames ${show(ft)} ms; ${info()}`);
 if(!S.running||Z.id!=='farm')throw Error('chapter 1 did not hand over to play');
 // First time the creature is drawn in a place: stand it 6 m in front of the camera, on the ground.
 const showCreature=()=>{appear('hunt');C.state='wait';C.timer=1e9;C.g.visible=true;C.y=0;C.pos.set(P.pos.x-Math.sin(P.yaw)*6,0,P.pos.z-Math.cos(P.yaw)*6);
  C.g.position.copy(C.pos);const t=frames(4);C.g.visible=false;return t};
 const creatureCold={};
 ft=showCreature();creatureCold.farm=ft[0];log(`[A] first time the creature is drawn (farm): 4 frames ${show(ft)} ms; ${info()}`);
 // ---- B. cold crypt
 t=time(()=>startChapter(chapterIndex('drain')));ft=frames(5);const coldCrypt=ft[0];
 log(`[B] first visit to the crypt: startChapter(drain) ${f(t)} ms; first 5 frames ${show(ft)} ms; ${info()}`);
 if(Z.id!=='crypt'||!S.running)throw Error('crypt did not start');
 ft=showCreature();creatureCold.crypt=ft[0];log(`[B] first time the creature is drawn in the crypt: 4 frames ${show(ft)} ms; ${info()}`);
 // ---- C. cold station (its intro "cruiser" plays on the farm set first)
 t=time(()=>startChapter(chapterIndex('station')));const cutFrames=frames(3);
 const end=time(()=>press('Space'));ft=frames(5);const coldStation=ft[0];
 log(`[C] first visit to the station: startChapter(station) ${f(t)} ms; 3 cruiser frames ${show(cutFrames)} ms; Space → endCut+afterIntro ${f(end)} ms; first 5 frames ${show(ft)} ms; ${info()}`);
 if(Z.id!=='station'||!S.running||cut)throw Error('station did not start');
 ft=showCreature();creatureCold.station=ft[0];log(`[C] first time the creature is drawn in the station: 4 frames ${show(ft)} ms; ${info()}`);

 // ---- D. warm: the same transitions again, 10 rounds
 const W={};const add=(k,v)=>(W[k]=W[k]||[]).push(v);
 for(let round=0;round<10;round++)for(const id of ['harvest','drain','station']){
  add(id+' startChapter',time(()=>startChapter(chapterIndex(id))));
  if(cut){add(id+' first cutscene frame',time(frame));add(id+' Space→endCut+afterIntro',time(()=>press('Space')))}
  if(cut||!S.running)throw Error(id+' did not reach play');
  const g=frames(3);add(id+' 1st frame after',g[0]);add(id+' 2nd frame after',g[1]);add(id+' 3rd frame after',g[2]);
 }
 for(const k in W)log(`[D] warm ${k}: ${st(W[k])} ms`);
 // ---- E. the pieces: enterZone and rebuildNav alone (no rendering)
 const E={};
 for(let round=0;round<20;round++)for(const id of ['farm','crypt','station']){(E['enterZone '+id]=E['enterZone '+id]||[]).push(time(()=>enterZone(id)))}
 for(const id of ['farm','crypt','station']){enterZone(id);const a=[];for(let i=0;i<50;i++)a.push(time(rebuildZoneNav));E['rebuildZoneNav '+id+` (${cols.length} colliders)`]=a}
 for(const k in E)log(`[E] ${k}: ${st(E[k])} ms`);
 // endCut alone, with nothing to hand over to: what every scene end pays even when the zone does not change
 const EC={farm:[],station:[]};
 for(let round=0;round<20;round++)for(const [id,z] of [['harvest','farm'],['station','station']]){
  startChapter(chapterIndex(id));while(cut)press('Space');
  play('intro',()=>{});EC[z].push(time(endCut))}
 log(`[E] endCut() alone after a scene, farm chapter: ${st(EC.farm)} ms; station chapter: ${st(EC.station)} ms`);
 // ---- F. Retry (Rewind) in the station
 startChapter(chapterIndex('station'));while(cut)press('Space');
 const R=[];for(let i=0;i<10;i++)R.push(time(()=>$('retry').onclick()));
 log(`[F] Retry in the station (startChapter with retry): ${st(R)} ms`);
 // ---- budgets (the plan's "must not regress" lines); cold frames are one-off hitches worth removing
 const mean=k=>W[k].reduce((x,y)=>x+y,0)/W[k].length;
 log(`cold first frame: farm ${f(coldFarm,0)} ms, crypt ${f(coldCrypt,0)} ms, station ${f(coldStation,0)} ms`);
 check(coldCrypt<50,'no-hitch-first-crypt-frame',`${f(coldCrypt,0)} ms (one 60 Hz frame is 16.7 ms)`);
 check(coldStation<50,'no-hitch-first-station-frame',`${f(coldStation,0)} ms`);
 check(coldFarm<50,'no-hitch-first-farm-frame',`${f(coldFarm,0)} ms`);
 for(const z in creatureCold)check(creatureCold[z]<17,'no-hitch-first-creature-frame-'+z,`${f(creatureCold[z],0)} ms`);
 check(mean('station Space→endCut+afterIntro')<4,'scene-end-under-4ms-station',`${f(mean('station Space→endCut+afterIntro'))} ms mean`);
 check(mean('station 1st frame after')<8,'warm-first-frame-under-8ms-station',`${f(mean('station 1st frame after'))} ms mean`);
 check(mean('drain 1st frame after')<8,'warm-first-frame-under-8ms-crypt',`${f(mean('drain 1st frame after'))} ms mean`);
 check(mean('harvest 1st frame after')<8,'warm-first-frame-under-8ms-farm',`${f(mean('harvest 1st frame after'))} ms mean`);
}catch(e){log('PROBE ERROR '+e.stack)}
fin();
})();
}
