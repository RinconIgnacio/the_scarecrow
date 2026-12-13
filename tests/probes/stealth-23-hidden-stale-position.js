// Audit finding 23: a hidden player keeps the position E was pressed from. Every hiding place in every zone.
// Run: tests/probe.sh stealth-23-hidden-stale-position   (add 1 for touch emulation)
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
 function chapterStart(id){startChapter(chapterIndex(id));skipScenes();need(!cut&&S.running&&chap().id===id&&!P.dead,'chapter '+id+' running');C.timer=1e9}
 // ===== Finding 23: a hidden player keeps the position they pressed E from =====
 // For every hiding place in every zone: find the farthest spot the game accepts E from, hide for real,
 // and compare where the game thinks the player is (P.pos) with where the camera is (inside the hide).
 const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function aimFrom(o,p){P.pos.copy(p);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));tick(2);return focus===o}
 // farthest free spot, anywhere around the hide, from which looking at it puts it in focus
 function farthest(o){let best=null;
  for(let a=0;a<360;a+=10)for(let r=3;r>=.9;r-=.05){
   const p=V3([o.pos.x+Math.sin(a/57.2958)*r,0,o.pos.z+Math.cos(a/57.2958)*r]),q=p.clone();collide(q,.35);if(q.distanceTo(p)>1e-6)continue;
   if(aimFrom(o,p)){if(!best||r>best.r)best={r,p};break}
  }
  return best}
 function creatureSearchesHere(o){Object.assign(C,{state:'hunt',lost:4.6,fly:false,y:0,sawHide:false,aware:1,wait:0});C.g.visible=true;
  C.last.copy(o.front);const f=o.front.clone().sub(V3([o.pos.x,0,o.pos.z])).normalize();
  for(const d of [6,5,4,3]){C.pos.copy(o.front).addScaledVector(f,d);const b=C.pos.clone();collide(b,.45);if(b.distanceTo(C.pos)<1e-6&&!blocked(C.pos.x,C.pos.z,o.front.x,o.front.z,true))break}
  C.yaw=Math.atan2(-f.x,-f.z);C.pp.copy(P.pos)}
 let worst=0,worstJump=0;
 for(const [zone,chapter] of [['farm','house'],['crypt','drain'],['station','station']]){
  seedRandom(5);chapterStart(chapter);need(Z.id===zone,'zone '+zone);
  for(let i=0;i<wards.length;i++){
   seedRandom(5);chapterStart(chapter);const o=wards[i];
   // nothing else may take the prompt in this probe: switch every other item off for the measurement
   for(const it of inter)if(it!==o)it.on=false;
   const far=farthest(o);need(far,'a spot with the hide in focus, '+zone+' '+i);
   need(aimFrom(o,far.p),'focus from the far spot');press('KeyE');need(P.hidden===o,'hidden');tick(30);
   const cam=camera.position.clone(),stale=flat(P.pos,o.pos),toCam=flat(P.pos,cam);worst=Math.max(worst,toCam);
   check(toCam<.6,'hidden-player-is-where-the-camera-is-'+zone+'-'+i,'E pressed '+f2(far.r)+' m from the hide; while hidden P.pos is '+f2(toCam)+' m from the camera ('+f2(stale)+' m from the hide centre, '+f2(flat(P.pos,o.front))+' m from its front spot)');
   // get found there by the real mechanic: step out, hide again (second use), a search begins
   press('KeyE');need(!P.hidden,'out');if(i===0)check(flat(P.pos,o.front)<1e-6,'control-stepping-out-puts-the-player-at-the-front-spot-'+zone,f2(flat(P.pos,o.front))+' m from it');tick(5);need(aimFrom(o,far.p),'focus again');o.used=2;press('KeyE');need(P.hidden===o&&o.used===2,'hidden twice');tick(30);
   const camIn=camera.position.clone();creatureSearchesHere(o);
   let f=0,cBefore=C.pos.clone();while(!P.dead&&f<600){cBefore.copy(C.pos);tick();f++}
   if(!P.dead){info('death-camera-'+zone+'-'+i,'not found within 20 s (creature state '+C.state+'), cannot measure');continue}
   const cJump=flat(cBefore,C.pos);tick();const jump=flat(camIn,camera.position);worstJump=Math.max(worstJump,jump);
   check(jump<.6,'death-camera-stays-in-the-hide-'+zone+'-'+i,'camera moved '+f2(jump)+' m when it opened the door; the creature was moved '+f2(cJump)+' m to face the stale spot');
  }
 }
 info('worst-case','P.pos up to '+f2(worst)+' m from the hidden camera; death camera jump up to '+f2(worstJump)+' m');
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
