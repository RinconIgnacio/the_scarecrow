// NEW 1: airborne sight ignores facing and walls (40.8 m); Chapter 4 opens with a hunt 15 s in.
// Run: tests/probe.sh stealth-NEW1-air-sight-ch4-opening   (add 1 for touch emulation)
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
 // ===== NEW 1: from the air it sees all round, through walls, 40.8 m; Chapter 4 opens with a hunt =====
 // Part 1. One frame of sight, creature in the air (8 m up, as on every roam leg after a flyby) or on the ground.
 function scene({px,pz,cx,cz,yaw,air=false,crouch=false}){
  seedRandom(7);chapterStart('harvest');tick(450);
  P.pos.set(px,0,pz);P.yaw=0;P.pitch=0;if(crouch)press('KeyC');
  Object.assign(C,{state:'roam',y:air?8:0,fly:air,aware:0,wait:1e9,flyT:1e9});C.g.visible=true;
  C.pos.set(cx,0,cz);C.tgt.copy(C.pos);C.yaw=yaw??Math.atan2(px-cx,pz-cz);C.pp.copy(P.pos);
  const a=P.pos.clone();collide(a,.35);need(a.distanceTo(P.pos)<1e-6,'player spot free');
  tick();return C.aware>0}
 const radius=(o,air)=>{let lo=0,hi=60;for(let i=0;i<14;i++){const m=(lo+hi)/2;if(scene({...o,cx:o.px-(o.corn?m:0),cz:o.pz-(o.corn?0:m),air}))lo=m;else hi=m}return lo};
 const open={px:.3,pz:30},corn={px:40,pz:60,corn:true};
 info('sight-radius','open standing: ground '+radius(open,false).toFixed(1)+' m, air '+radius(open,true).toFixed(1)+' m ; open crouched: ground '+radius({...open,crouch:true},false).toFixed(1)+' m, air '+radius({...open,crouch:true},true).toFixed(1)+' m ; corn standing: ground '+radius(corn,false).toFixed(1)+' m, air '+radius(corn,true).toFixed(1)+' m ; corn crouched: ground '+radius({...corn,crouch:true},false).toFixed(1)+' m, air '+radius({...corn,crouch:true},true).toFixed(1)+' m');
 // facing away, 30 m, open ground
 const backGround=scene({...open,cx:.3,cz:0,yaw:Math.PI}),backAir=scene({...open,cx:.3,cz:0,yaw:Math.PI,air:true});
 need(!backGround,'on the ground it does not see behind itself');
 check(!backAir,'airborne-creature-facing-away-does-not-see-you','30 m behind its back in the open: '+(backAir?'seen':'not seen')+' from the air (not seen from the ground)');
 // the barn between them: player outdoors behind the barn's back wall, creature 30 m away on the far side
 const barn=blds.find(b=>b.name==='granero');const pb={px:barn.cx-4,pz:barn.cz-barn.d/2-2.5},cb={cx:barn.cx-4,cz:barn.cz+barn.d/2+13.5};
 const wallGround=scene({...pb,...cb});need(!bAt(P.pos)&&blocked(C.pos.x,C.pos.z,P.pos.x,P.pos.z),'player outdoors, barn walls between them');need(!wallGround,'walls block it on the ground');
 const wallAir=scene({...pb,...cb,air:true});
 check(!wallAir,'airborne-creature-does-not-see-through-a-building','player outdoors behind the barn, creature '+Math.hypot(pb.px-cb.cx,pb.pz-cb.cz).toFixed(0)+' m away beyond it: '+(wallAir?'seen':'not seen')+' from 8 m up (the barn is 5 m tall plus roof)');
 const inside=scene({px:barn.cx,pz:barn.cz,cx:barn.cx,cz:barn.cz+20,air:true});check(!inside,'control-player-inside-a-building-is-safe-from-the-air',inside?'seen':'not seen');
 // Part 2. Chapter 4 from its real start: the creature wakes on its own after 9 s. Ten seeded runs per behaviour.
 function opening(name,behave,seconds=60){
  const rows=[],warns=[];let hunted30=0,away=0,air=0;
  for(let s=1;s<=10;s++){
   seedRandom(100+s);startChapter(chapterIndex('harvest'));skipScenes();need(!cut&&S.running&&C.state==='wait','harvest running, creature waiting');
   const st={phase:0};let since=null,hunt=null,d0=0,maxD=0;heardLog.length=0;
   for(let f=1;f<=seconds*30&&!P.dead;f++){
    behave(st);const a0=C.aware,s0=C.state;tick();const pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
    if(!hunt){
     if(C.state!=='hunt'&&C.aware===0)since=null;
     else if(since==null)since={t:S.t-DT,d:pd,y:C.y,fly:C.fly,state:s0};
     if(C.state==='hunt'){hunt={t:S.t,d:pd,y:C.y,fly:C.fly,warn:S.t-since.t,since};d0=pd;if(S.t<=30)hunted30++;if(C.fly||C.y>1.2)air++;warns.push(hunt.warn)}
    }else if(C.state==='hunt'&&S.t-hunt.t<6)maxD=Math.max(maxD,pd);
   }
   release('KeyW');if(P.crouch&&!P.dead)press('KeyC');
   if(hunt&&maxD>d0+10)away++;
   rows.push(hunt?'hunt '+hunt.t.toFixed(1)+'s ('+f2(hunt.warn)+'s after first sight at '+hunt.since.d.toFixed(0)+' m, it was '+(hunt.since.fly?hunt.since.y.toFixed(1)+' m up':'on foot')+')'+(maxD>d0+10?' flew AWAY to '+maxD.toFixed(0)+' m':'')+(P.dead?' dead '+S.t.toFixed(1)+'s':''):'no hunt');
  }
  info('ch4-opening['+name+']',rows.join(' | '));return {hunted30,away,air,rows,warns};
 }
 const walkKeys=on=>on?press('KeyW'):release('KeyW');
 const still=opening('stands still at the truck',()=>{});
 const road=opening('walks north up the road toward the barn',st=>{if(!st.phase){st.phase=1;P.yaw=0;walkKeys(true)}});
 // into the east corn: two steps back past the end of the roadside fence, then east until 14 m in, then stop
 const intoCorn=crouch=>st=>{if(st.phase===0){P.yaw=Math.PI;walkKeys(true);st.phase=1}else if(st.phase===1&&P.pos.z>76.8){P.yaw=-Math.PI/2;st.phase=2}else if(st.phase===2&&P.pos.x>22){walkKeys(false);if(crouch)press('KeyC');st.phase=3;need(inCorn(P.pos),'reached the corn')}};
 const cornStand=opening('walks 22 m into the east corn and stands',intoCorn(false));
 const cornCrouch=opening('walks 22 m into the east corn and crouches',intoCorn(true));
 // T2 decided no grace on the farm flyby (WAIVERS.tsv); T3's on-foot start and >= WARN_CH4 warning replace this line.
 info('ch4-opening-standing-still-is-not-hunted-in-the-first-30s','hunted within 30 s in '+still.hunted30+' of 10 runs');
 check(road.hunted30<=1,'ch4-opening-walking-the-road-is-rarely-hunted-in-the-first-30s','hunted within 30 s in '+road.hunted30+' of 10 runs');
 const WARN_CH4=4.0,all=[still,road,cornStand,cornCrouch],ws=all.flatMap(b=>b.warns);
 check(all.reduce((n,b)=>n+b.air,0)===0,'every-ch4-opening-hunt-starts-on-foot',all.reduce((n,b)=>n+b.air,0)+' of '+ws.length+' hunts began in the air');
 check(ws.every(w=>w>=WARN_CH4),'every-ch4-opening-hunt-had-WARN_CH4(>= '+WARN_CH4+'s)','warnings '+(ws.length?f2(Math.min(...ws))+'-'+f2(Math.max(...ws))+'s':'none')+' over '+ws.length+' hunts');
 info('ch4-opening-in-corn','standing in corn: hunted within 30 s in '+cornStand.hunted30+'/10 ; crouched in corn: '+cornCrouch.hunted30+'/10');
 info('hunt-starts-in-the-air','of '+[still,road,cornStand,cornCrouch].reduce((n,b)=>n+b.rows.filter(r=>r.startsWith('hunt')).length,0)+' hunts, '+[still,road,cornStand,cornCrouch].reduce((n,b)=>n+b.air,0)+' began while it was flying; in '+[still,road,cornStand,cornCrouch].reduce((n,b)=>n+b.away,0)+' of them it then flew more than 10 m AWAY from the player during the first 6 s of the hunt');
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
