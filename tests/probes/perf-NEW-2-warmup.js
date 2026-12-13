// verify-perf NEW-2 (T7 change 20): with the title's warm-up done, no frame of the chapel intro, of a death or of
// the first visit to each zone stalls on shader builds. GPU forced to finish after every timed frame, so deferred
// work lands on the frame that caused it. Warm pass times are logged only (hardware-bound).
// Run: tests/probe.sh perf-NEW-2-warmup   (solo row in RUN.tsv)
{
const lines=[];const log=t=>lines.push(t);
const fin=()=>{const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)};
const INTRO_MAX_MS=50,DEATH_MAX_MS=50,ZONE_MAX_MS=50,CREATURE_MAX_MS=17;
const cost=[];{const _w=warm;warm=id=>{const had=warmed[id],a=performance.now();_w(id);if(!had)cost.push(`${id} ${(performance.now()-a).toFixed(0)} ms`)}}
(async()=>{
try{
 let loaded=false;{const prev=THREE.DefaultLoadingManager.onLoad;THREE.DefaultLoadingManager.onLoad=()=>{prev?.();loaded=true}}
 for(let i=0;i<120&&!loaded;i++)await new Promise(r=>setTimeout(r,500));
 await new Promise(r=>setTimeout(r,1500));
 for(let i=0;i<60&&warmQ.length;i++)await new Promise(r=>setTimeout(r,250));
 const check=(ok,name,value)=>log((ok?'PASS ':'FAIL ')+name+' :: '+value);
 check(!warmQ.length&&['farm','truck','rest','crypt','station'].every(id=>warmed[id]),'probe-sanity the title warm-up finished',`queue left ${warmQ.length}; passes: ${cost.join(' | ')}`);
 const now=()=>performance.now(),f=(v,d=1)=>v.toFixed(d);
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>{clock.elapsedTime+=1/30;return 1/30};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const gl=renderer.getContext(),px=new Uint8Array(4);
 const sync=()=>{gl.finish();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)};
 const time=fn=>{const a=now();fn();sync();return now()-a};
 const progs=()=>renderer.info.programs.length;
 const frames=n=>{const t=[];for(let i=0;i<n;i++)t.push(time(frame));return t};
 const show=t=>t.map(v=>f(v)).join(' ');
 log(`after warm-up: programs ${progs()} TOUCH=${TOUCH} size=${innerWidth}x${innerHeight}`);
 // the whole chapel intro, every frame
 P.tapes=[];startChapter(0,'start');
 if(cut?.name!=='prologue')throw Error('prologue did not start');
 {const over=[];let n=0,worst=0;
  while(cut&&n<6000){const p0=progs(),c=cut.name,d=time(frame);n++;worst=Math.max(worst,d);if(d>INTRO_MAX_MS)over.push(`${c} frame ${n}: ${f(d)} ms (+${progs()-p0} programs)`)}
  check(over.length===0,`no frame of the chapel intro over ${INTRO_MAX_MS} ms`,`${n} frames, worst ${f(worst)} ms${over.length?': '+over.join(' ; '):''}`)}
 const showCreature=()=>{appear('hunt');C.state='wait';C.timer=1e9;C.g.visible=true;C.y=0;C.pos.set(P.pos.x-Math.sin(P.yaw)*6,0,P.pos.z-Math.cos(P.yaw)*6);
  C.g.position.copy(C.pos);const t=frames(4);C.g.visible=false;return t};
 const zone=(name,first,creature)=>{
  check(first[0]<ZONE_MAX_MS,`first frame in ${name} under ${ZONE_MAX_MS} ms`,show(first));
  check(creature[0]<CREATURE_MAX_MS,`creature's first frame in ${name} under ${CREATURE_MAX_MS} ms`,show(creature))};
 zone('farm',frames(5),showCreature());
 startChapter(chapterIndex('drain'));zone('crypt',frames(5),showCreature());
 startChapter(chapterIndex('station'));frames(3);while(cut)press('Space');zone('station',frames(5),showCreature());
 {Object.assign(C,{state:'wait',timer:1e9});C.pos.set(P.pos.x,0,P.pos.z+1);C.g.visible=true;die();
  let worst=0,n=0;while($('over').classList.contains('hide')&&n<400){worst=Math.max(worst,time(frame));n++}
  check(worst<DEATH_MAX_MS,`worst frame of a death under ${DEATH_MAX_MS} ms`,`${f(worst)} ms over ${n} frames`)}
 {$('retry').click();while(cut)press('Space');frames(3);
  check(C.g.parent===scene,'after Rewind the creature is back in the scene',`parent is scene ${C.g.parent===scene}, running ${S.running}, zone ${Z.id}`)}
}catch(e){log('PROBE ERROR '+e.stack)}
fin();
})();
}
