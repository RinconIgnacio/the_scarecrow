// NEW 3: hiding while it looks straight at you is unnoticed unless the chase has already started.
// Run: tests/probe.sh stealth-NEW3-hide-in-plain-view   (add 1 for touch emulation)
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
 // ===== NEW 3: hiding in plain view goes unnoticed unless the chase has already started =====
 // The creature stands inside the house looking straight at the player, clear line, suspicion almost full.
 // The player presses E on the wardrobe. Every hide is a real E keydown.
 // Watch down the east aisle at the same distances. The photo wall blocks the old diagonal.
 const W=()=>wards[0];
 function face(o){const f=o.front.clone().sub(V3([o.pos.x,0,o.pos.z])).normalize();
  for(const [r,s] of [[1.1,0],[1.2,-.5],[1.2,.5],[.95,-.9],[.95,.9],[1.5,0],[1.5,-.6],[1.5,.6]]){
   const p=V3([o.pos.x+f.x*r-f.z*s,0,o.pos.z+f.z*r+f.x*s]),a=p.clone();collide(a,.35);if(a.distanceTo(p)>1e-6)continue;
   P.pos.copy(p);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));tick(2);if(focus===o)return true}
  return false}
 function watched(state,aware,dx,dz){
  seedRandom(11);chapterStart('house');need(face(W()),'wardrobe in focus');
  Object.assign(C,{state,y:0,fly:false,aware,wait:1e9,flyT:1e9,lost:0,sawHide:false,search:30});C.g.visible=true;
  C.pos.set(P.pos.x+dx,0,P.pos.z+dz);const b=C.pos.clone();collide(b,.45);need(b.distanceTo(C.pos)<1e-6,'creature spot free');C.tgt.copy(C.pos);C.last.copy(P.pos);
  C.yaw=Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z);need(sees(),'it sees the player before the hide');
  if(state!=='hunt'){tick(1);need(C.state===state&&C.aware>aware&&C.aware<1,'suspicion rising and one frame short of the hunt: '+f2(C.aware))}
  const d=Math.hypot(dx,dz),a=C.aware;press('KeyE');need(P.hidden===W(),'hidden');
  let reacted=C.sawHide,f=0;while(f<600&&!P.dead){tick();f++;reacted=reacted||C.sawHide||C.state==='hunt'||C.check===W()}
  return {d,a,reacted:reacted||P.dead,dead:P.dead,t:f*DT,state:C.state,after:C.aware}}
 const hunt=watched('hunt',1,-.8,8.34);
 need(hunt.dead,'control: seen hiding during a chase is fatal');
 check(hunt.dead,'control-hiding-in-view-during-a-chase-is-found','killed in the wardrobe '+f2(hunt.t)+'s after hiding ('+f2(hunt.d)+' m away)');
 for(const [name,state,dx,dz] of [['roaming-8m','roam',-.8,8.34],['roaming-3m','roam',-.45,3.08],['searching-8m','search',-.8,8.34]]){
  const r=watched(state,.82,dx,dz);
  check(r.reacted,'hiding-in-plain-view-is-noticed-'+name,'suspicion '+f2(r.a)+' of 1, '+f2(r.d)+' m away, looking at the player as the door shut: '+(r.reacted?(r.dead?'found and killed after '+f2(r.t)+'s':'it reacted'):'it never came; alive after 20 s, state '+r.state+', suspicion '+f2(r.after)));
 }
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
