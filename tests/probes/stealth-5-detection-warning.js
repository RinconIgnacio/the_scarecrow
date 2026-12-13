// Audit finding 5: detection has no warning. Time from first sight to hunt by distance and player mode, cues before the hunt, suspicion decay.
// Run: tests/probe.sh stealth-5-detection-warning   (add 1 for touch emulation)
// Pasted into the game block in place of the final frame(); like tests/checks.js. Each line is PASS/FAIL <name> <measured>;
// an assertion states what the game should do, so FAIL today = the defect is live. INFO lines are measurements.
// "PROBE ERROR" means the probe itself broke: not evidence.
{
const lines=[];const log=t=>lines.push(t);
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' '+val);
const info=(name,val)=>lines.push('INFO '+name+' '+val);
try{
 // ---- harness: the same stubs as tests/checks.js, so frame() ticks at a fixed 1/30 s ----
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const DT=1/30,tick=(n=1)=>{while(n--)frame()};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
 const need=(ok,what)=>{if(!ok)throw Error('probe setup is wrong: '+what)};
 const f2=v=>(+v).toFixed(2);
 // Seeded Math.random: every run of this probe replays the same game.
 let rs=1;const seedRandom=s=>{rs=s>>>0};
 Math.random=()=>{rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 // What the player would hear: every sample the game plays, the hunt score and the whistle (no AudioContext is made).
 const heardLog=[];let huntOn=false,whistleOn=false;
 sound={play:(name,level)=>{heardLog.push({t:S.t,cue:'fx:'+String(name).replace(/\d$/,''),level})},
  hunt:on=>{if(!!on!==huntOn){huntOn=!!on;heardLog.push({t:S.t,cue:'huntMusic:'+(on?'on':'off')})}},
  whistle:on=>{if(!!on!==whistleOn){whistleOn=!!on;heardLog.push({t:S.t,cue:'whistle:'+(on?'on':'off')})}},
  game(){},leave(){},music:()=>Promise.resolve(false)};
 $('start').classList.add('hide');
 const shownMsg=()=>$('msg').style.opacity==='1'?$('msg').textContent:'';
 const shownSub=()=>$('sub').classList.contains('on')?$('sub').textContent:'';
 // Start a chapter the way the game does (no title screen, so no audio context), scenes skipped with Space.
 // newRun(): battery and bottles carry over a chapter start (T1 rule 10), so each start is a fresh run
 function chapterStart(id){newRun();startChapter(chapterIndex(id));skipScenes();need(!cut&&S.running&&chap().id===id&&!P.dead,'chapter '+id+' running');C.timer=1e9}
 // ===== Finding 5: detection has no warning =====
 // Tuning targets the assertions use (the plan can change them; today's values are far below):
 const WARN_MIN=1.0;      // s between the frame it first sees you and the hunt, at 10 m or more in the open
 const DECAY_MAX=4.0;     // s for a near-full glimpse to decay back to zero suspicion
 const MODES={
  'open stand light-on nv-off':{where:'open'},
  'open stand light-on nv-ON':{where:'open',nv:true},
  'open stand light-OFF(camera lowered)':{where:'open',raised:false},
  'open crouch light-on':{where:'open',crouch:true},
  'open crouch light-OFF':{where:'open',crouch:true,raised:false},
  'corn stand light-on':{where:'corn'},
  'corn stand light-on nv-ON':{where:'corn',nv:true},
  'corn stand light-OFF':{where:'corn',raised:false},
  'corn crouch light-on':{where:'corn',crouch:true},
  'corn crouch light-OFF':{where:'corn',crouch:true,raised:false}};
 const hudSig=()=>{const o={body:document.body.className,html:document.documentElement.className,hud:$('hud').className,canvas:renderer.domElement.className};
  for(const el of $('hud').querySelectorAll('*'))if(!['counter','ts','dot','batfill','stamfill','charge','obj','prompt','finder','msg'].includes(el.id)&&!el.closest('#obj'))o[el.id||el.className]=[el.hidden,el.className,el.style.cssText,el.children.length?'':el.textContent].join('|');
  o.siblings=[...document.body.children].map(e=>e.tagName+'#'+e.id+'.'+e.className+(e.hidden?'[hidden]':'')+'{'+e.style.cssText+'}').join(' ');return o};
 // Chapter 4, settled for 15 s so the opening lines are gone, the creature held off stage until placed.
 function scene({d,where='open',crouch=false,raised=true,nv=false,off=0}){
  seedRandom(7);chapterStart('harvest');tick(450);
  const p=where==='corn'?{x:40,z:60}:{x:.3,z:30};
  P.pos.set(p.x,0,p.z);P.yaw=0;P.pitch=0;
  if(crouch)press('KeyC');if(!raised)press('KeyQ');if(nv)press('KeyF');
  const cx=where==='corn'?p.x-d:p.x,cz=where==='corn'?p.z:p.z-d;
  Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:1e9,flyT:1e9});C.g.visible=true;
  C.pos.set(cx,0,cz);C.tgt.copy(C.pos);C.yaw=Math.atan2(p.x-cx,p.z-cz)+off;C.pp.copy(P.pos);
  const a=P.pos.clone(),b=C.pos.clone();collide(a,.35);collide(b,.45);
  need(a.distanceTo(P.pos)<1e-6&&b.distanceTo(C.pos)<1e-6,'player or creature placed inside a collider');
  need(inCorn(P.pos)===(where==='corn'),'corn state '+where);
  need(!blocked(C.pos.x,C.pos.z,P.pos.x,P.pos.z),'clear line between them');
  need(P.crouch===crouch&&P.raised===raised&&P.nv===nv,'player mode crouch/raised/nv');
  tick(0);heardLog.length=0;
 }
 // Tick until the hunt starts. Returns frames from the first frame it sees you, and every cue in between.
 function watch(maxS){
  let first=0,hunt=0,base=null;const cues=new Set(),yaw0=C.yaw;let msg0=shownMsg(),sub0=shownSub(),maxAware=0;
  for(let f=1;f<=maxS*30;f++){
   const before=sees(),n0=heardLog.length;
   if(before&&!first){first=f;base=hudSig()}
   tick();
   if(C.state==='hunt'){hunt=f;break}
   maxAware=Math.max(maxAware,C.aware);
   for(const e of heardLog.slice(n0))cues.add(e.cue);
   if(shownMsg()!==msg0){msg0=shownMsg();if(msg0)cues.add('msg:'+msg0)}
   if(shownSub()!==sub0){sub0=shownSub();if(sub0)cues.add('subtitle')}
   if(Math.abs(camera.position.x-P.pos.x)>1e-9)cues.add('camera-shake');
   if(Math.abs(C.yaw-yaw0)>.05)cues.add('creature-turns-to-you');
   if(base){const s=hudSig();for(const k in s)if(s[k]!==base[k])cues.add('hud:'+k)}
  }
  const atHunt=hunt?{msg:shownMsg(),music:huntOn}:null;
  return {first,hunt,T:hunt&&first?(hunt-first+1)*DT:null,cues,maxAware,atHunt}
 }
 const DIST=[5,10,20,30];
 log('--- time from first sight to hunt (s); "-" = never seen in 8 s. Creature stands on the ground facing the player, clear line ---');
 const table={};
 for(const [name,m] of Object.entries(MODES)){
  let lamp=0;table[name]=DIST.map(d=>{scene({...m,d});const r=watch(8);lamp=beam.intensity;return r.T});
  // largest distance at which one frame of sight registers
  let lo=0,hi=45;for(let i=0;i<14;i++){const mid=(lo+hi)/2;scene({...m,d:mid});tick();if(C.aware>0)lo=mid;else hi=mid}
  info('T['+name+']',DIST.map((d,i)=>d+'m='+(table[name][i]==null?'-':f2(table[name][i]))).join(' ')+'  sight-radius='+lo.toFixed(1)+'m  camera-light='+lamp);
 }
 // light and night vision
 const same=(a,b)=>table[a].every((v,i)=>v===table[b][i]);
 // A8: it notices faster the closer you are (0.6 s point blank .. 6 s at the edge). A `see` that lost sees()' distance
 // (a boolean) fills at the edge rate everywhere: every time would be the same ~6 s.
 {const t=table['open stand light-on nv-off'];
  check(t[0]<2&&t.every((v,i)=>!i||v>t[i-1]),'detection-time-grows-with-distance-open(5m < 2s)',DIST.map((d,i)=>d+'m='+f2(t[i])).join(' '))}
 info('night-vision-changes-detection',same('open stand light-on nv-off','open stand light-on nv-ON')&&same('corn stand light-on','corn stand light-on nv-ON')?'no: identical times with NV on and off':'yes');
 info('camera-light-changes-detection','lowering the camera (light off) only shortens the sight radius; times inside the radius '+(DIST.every((d,i)=>table['open stand light-OFF(camera lowered)'][i]==null||table['open stand light-OFF(camera lowered)'][i]===table['open stand light-on nv-off'][i])?'are identical':'differ'));
 // --- assertions: warning time and a cue of its own, in the open ---
 const cueReport=[];
 for(const d of DIST){
  scene({where:'open',d});const n0=heardLog.length,t0=S.t;const seen=watch(8);   // watch() needs first===1: it sees you on the first tick
  {const r=heardLog.slice(n0).find(e=>e.cue==='fx:roar');
   check(r&&r.t-t0<=2*DT+1e-9,'growl-within-2-frames-of-first-sight-open-'+d+'m',r?'fx:roar '+'on frame '+Math.round((r.t-t0)/DT):'no fx:roar')}
  need(seen.hunt>0&&seen.first===1&&seen.atHunt.msg===tr('¡CORRE!')&&seen.atHunt.music,'the hunt started with ¡CORRE! and the hunt score at '+d+' m');
  scene({where:'open',d,off:Math.PI});const control=watch(seen.hunt/30);   // same scene, it faces away: no sight
  need(!control.first&&!control.hunt&&control.maxAware===0,'control at '+d+' m has no sight');
  const own=[...seen.cues].filter(c=>!control.cues.has(c));
  cueReport.push(d+'m: before hunt ['+[...seen.cues].join(', ')+'] ; same scene unseen ['+[...control.cues].join(', ')+']');
  if(d>=10)check(seen.T>=WARN_MIN,'warning-time-open-'+d+'m(>= '+WARN_MIN+'s)',f2(seen.T)+'s');
  else info('warning-time-open-5m',f2(seen.T)+'s');
  check(own.length>0,'cue-of-its-own-before-hunt-open-'+d+'m','detection-only cues: ['+own.join(', ')+'] ('+(own.length?'':'none; ')+'all cues before hunt: '+([...seen.cues].join(', ')||'none')+')');
 }
 for(const l of cueReport)info('cues',l);
 // The only reaction: it stops and turns its head/body toward you. Seen from 60 degrees off its facing at 20 m:
 {scene({where:'open',d:20,off:1.0});const y0=C.yaw,h0=C.head.rotation.y;const r=watch(8);
  info('creature-reaction-before-hunt-20m-seen-at-57deg','T='+f2(r.T)+'s body turned '+f2(Math.abs(C.yaw-y0)*57.3)+' deg, head turned '+f2(Math.abs(C.head.rotation.y-h0)*57.3)+' deg; cues ['+[...r.cues].join(', ')+']')}
 // --- corn: the fill rate ignores the smaller radius ---
 {scene({where:'corn',d:10.5});const corn=watch(8);scene({where:'open',d:32.5});const open=watch(8);
  need(corn.T&&open.T,'both edge cases are seen');
  check(corn.T>=.9*open.T,'corn-edge-of-sight-fills-as-slowly-as-open-edge','corn 10.5 m of 11 m: '+f2(corn.T)+'s ; open 32.5 m of 34 m: '+f2(open.T)+'s')}
 // --- decay after a glimpse ---
 function glimpse(frames){
  scene({where:'open',d:20});for(let n=0;C.aware<frames&&n<600;n++)tick();const a=C.aware;need(C.state==='roam'&&a>0&&a<1,'glimpse left suspicion below the hunt threshold');
  C.yaw+=Math.PI;                               // it looks away; the player has not moved
  let f=0;while(C.aware>0&&f<3000){tick();f++;need(C.state==='roam','still roaming during decay')}
  return {a,T:f*DT}
 }
 {const g=glimpse(.45),h=glimpse(.2);
  check(g.T<=DECAY_MAX,'glimpse-decays-to-zero(<= '+DECAY_MAX+'s)','suspicion '+f2(g.a)+' -> 0 in '+f2(g.T)+'s');
  info('half-glimpse-decay','suspicion '+f2(h.a)+' -> 0 in '+f2(h.T)+'s (rate '+f2(h.a/h.T)+'/s)');
  // two short glimpses 2 s apart
  scene({where:'open',d:20});tick(7);const a1=C.aware;C.yaw+=Math.PI;tick(60);const a2=C.aware;C.yaw-=Math.PI;const r=watch(8);
  // rule 7: past half-way, losing sight sends it to search where it last saw you
  {scene({where:'open',d:20});for(let n=0;C.aware<.6&&n<600;n++)tick();need(C.state==='roam'&&C.aware>=.6,'filled to 0.6');
   C.yaw+=Math.PI;let f=0;while(f<2&&C.state!=='search'){tick();f++}
   check(C.state==='search'&&C.tgt.distanceTo(P.pos)<1,'rule-7-past-half-way-it-searches-where-it-saw-you','state '+C.state+' after '+f+' frame(s), target '+f2(C.tgt.distanceTo(P.pos))+' m from the player')}
  info('two-glimpses','0.23s glimpse -> '+f2(a1)+', after 2 s unseen '+f2(a2)+', second glimpse reaches hunt in '+f2(r.T)+'s')}
 // --- how far the two proximity cues reach (they fire whether or not it has seen you) ---
 function reach(cue){let lo=2,hi=40;for(let i=0;i<12;i++){const mid=(lo+hi)/2;scene({where:'open',d:mid,off:Math.PI});const r=watch(3);need(!r.first,'unseen');if(r.cues.has(cue))lo=mid;else hi=mid}return lo}
 info('proximity-cues','heartbeat fires within '+reach('fx:heart').toFixed(1)+' m, camera shake within '+reach('camera-shake').toFixed(1)+' m of the creature, seen or not; beyond that nothing fires before the hunt');
 // --- what the hunt start itself gives ---
 {scene({where:'open',d:20});const r=watch(8);info('at-hunt-start','message "'+r.atHunt.msg+'", hunt score '+(r.atHunt.music?'on':'off')+' (both on the same frame the chase begins)')}
 // --- its footsteps are the only approach cue; how loud are they? (sample level the game asks for, 0..1) ---
 {const lv=[];for(const d of [10,20,30]){scene({where:'open',d,off:Math.PI});C.wait=0;C.tgt.set(C.pos.x+12,0,C.pos.z);heardLog.length=0;tick(90);need(C.aware===0&&C.state==='roam','walking, unseen');
   const b=heardLog.filter(e=>e.cue==='fx:boots');lv.push(d+'m: '+b.length+' steps in 3 s at level '+(b.length?f2(Math.max(...b.map(e=>e.level))):'-'))}
  info('creature-footsteps-while-it-walks',lv.join(' ; ')+' (they stop when it stops to look at you)')}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
