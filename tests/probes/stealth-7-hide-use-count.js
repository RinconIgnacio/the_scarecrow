// Audit finding 7: a hiding place is used up by every entry. Also: hiding while watched, hiding twice, leaving with it in front.
// Run: tests/probe.sh stealth-7-hide-use-count   (add 1 for touch emulation)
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
 // ===== Finding 7: a hiding place is "used" on every entry, even when nothing is hunting =====
 // Chapter 3 (the house, creature off at the start). Every hide and exit is a real E keydown.
 // Watch down the east aisle at the same distances. The photo wall blocks the old diagonal.
 const W=()=>wards[0];                                  // the house wardrobe
 // Stand in front of the hiding place and look at it. Other items nearby can take the prompt
 // (see the NEW focus probe), so try a few spots until the hiding place itself is in focus.
 function face(o){const f=o.front.clone().sub(V3([o.pos.x,0,o.pos.z])).normalize();
  for(const [r,s] of [[1.1,0],[1.2,-.5],[1.2,.5],[.95,-.9],[.95,.9],[1.5,0],[1.5,-.6],[1.5,.6]]){
   const p=V3([o.pos.x+f.x*r-f.z*s,0,o.pos.z+f.z*r+f.x*s]),a=p.clone();collide(a,.35);if(a.distanceTo(p)>1e-6)continue;
   P.pos.copy(p);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));tick(2);if(focus===o)return true}
  return false}
 function hide(o,d){need(face(o,d),'wardrobe in focus');press('KeyE');need(P.hidden===o,'hidden after E')}
 function leave(){need(P.hidden,'hidden before leaving');press('KeyE');need(!P.hidden,'out after E')}
 const calmNow=()=>C.state==='wait'&&!C.g.visible;
 // The game's own test (tests/checks.js "hiding place used N times") brings the creature like this:
 // it has just lost a chase 6 m from the wardrobe and starts a search there.
 function creatureSearchesHere(o){Object.assign(C,{state:'hunt',lost:4.6,fly:false,y:0,sawHide:false,aware:1,wait:0});C.g.visible=true;
  C.last.copy(o.front);C.pos.copy(o.front).add(V3([0,0,6]));collide(C.pos,.45);C.yaw=Math.PI;}
 function wait(seconds,stop){let f=0;while(f<seconds*30&&!P.dead&&!(stop&&stop())){tick();f++}return f*DT}
 const start=()=>{seedRandom(11);chapterStart('house');need(Z.farm&&calmNow()&&W().used===0,'house chapter, creature off, wardrobe unused')};

 // 7a. Two calm entries, then one search.
 start();hide(W());need(calmNow(),'nothing hunting at the first entry');const used1=W().used;tick(30);leave();tick(30);
 hide(W());need(calmNow(),'nothing hunting at the second entry');const used2=W().used,warn=shownMsg();
 check(used2<=1,'calm-entries-do-not-spend-the-hiding-place','used='+used1+' after the first calm entry, '+used2+' after the second (creature state "'+C.state+'", not on the map)');
 info('second-entry-message','"'+warn+'"');
 creatureSearchesHere(W());const tA=wait(20);
 check(!P.dead,'search-after-two-calm-entries-is-survivable',P.dead?'killed inside the wardrobe '+f2(tA)+'s after the search began (creature walked 6 m)':'alive after 20 s');
 // control: one calm entry, then the same search
 start();hide(W());creatureSearchesHere(W());const tB=wait(20);
 check(!P.dead&&!C.check,'control-first-use-survives-the-check',P.dead?'killed after '+f2(tB)+'s':'alive after 20 s, the creature checked the wardrobe and moved on (state '+C.state+')');
 // 7b. Peek out and back in while it is searching: the second entry is under threat, the game means this one.
 start();hide(W());creatureSearchesHere(W());wait(20,()=>C.state==='search'&&!C.check);need(!P.dead&&C.state==='search','it checked and went on searching');
 wait(3);leave();tick(2);need(!P.dead,'alive after stepping out during the search');
 hide(W());const m2=shownMsg(),u2=W().used;const t1=wait(30);
 info('hide-twice-in-the-same-search','used='+u2+', message "'+m2+'"; '+(P.dead?'killed '+f2(t1)+'s later':'not checked again: alive after 30 s (state '+C.state+')'));
 if(!P.dead){creatureSearchesHere(W());const t2=wait(20);info('hide-twice-then-the-next-search',P.dead?'killed inside the wardrobe '+f2(t2)+'s after the next search began':'alive after 20 s')}

 // ---- hiding while it watches ----
 // It stands 8 m away inside the house, facing the player, clear line. `aware` is its suspicion (hunt at 1).
 function watcher(state,aware){const o=W();need(face(o),'wardrobe in focus');
  Object.assign(C,{state,y:0,fly:false,aware,wait:1e9,flyT:1e9,lost:0,sawHide:false});C.g.visible=true;
  C.pos.set(P.pos.x-.8,0,P.pos.z+8.34);const b=C.pos.clone();collide(b,.45);need(b.distanceTo(C.pos)<1e-6,'creature spot free');C.tgt.copy(C.pos);C.last.copy(P.pos);
  C.yaw=Math.atan2(P.pos.x-C.pos.x,P.pos.z-C.pos.z);need(sees(),'it sees the player before the hide');}
 start();watcher('hunt',1);press('KeyE');need(P.hidden===W(),'hidden');const sawHunt=C.sawHide,tH=wait(20);
 info('hide-while-hunted-and-watched','sawHide='+sawHunt+'; '+(P.dead?'killed in the wardrobe after '+f2(tH)+'s':'alive after 20 s'));
 start();watcher('roam',.95);tick(1);need(C.state==='roam'&&C.aware>.9&&C.aware<1,'one frame short of the hunt, suspicion '+f2(C.aware));
 const awareAtHide=C.aware;press('KeyE');need(P.hidden===W(),'hidden');
 let noticed=C.sawHide;const tR=wait(20,()=>{noticed=noticed||C.sawHide||C.state==='hunt'||C.check===W();return false});
 info('hide-while-it-watches-but-has-not-started-the-chase','suspicion '+f2(awareAtHide)+' at 8.4 m, looking straight at the player when the door shut: '+(noticed||P.dead?'it reacted':'it never came (state '+C.state+', suspicion back to '+f2(C.aware)+', alive after 20 s)')+'  [asserted in stealth-NEW3-hide-in-plain-view.js]');
 start();watcher('search',.85);C.search=30;tick(1);const stS=C.state;press('KeyE');
 if(P.hidden){let n2=C.sawHide;const tS=wait(20,()=>{n2=n2||C.sawHide||C.state==='hunt'||C.check===W();return false});
  info('hide-while-it-searches-and-watches','state at the hide "'+stS+'", suspicion '+f2(C.aware)+' after: '+(P.dead?'killed after '+f2(tS)+'s':n2?'it reacted':'never noticed, alive after 20 s (state '+C.state+')'))}

 // ---- leaving the hide while it stands in front ----
 start();hide(W());creatureSearchesHere(W());wait(20,()=>C.state==='search'&&!C.check);need(!P.dead&&P.hidden,'it reached the wardrobe and the player is still hidden');
 const gap=C.pos.distanceTo(W().front),prompt=$('prompt').textContent;press('KeyE');const out=!P.hidden,dOut=C.pos.distanceTo(P.pos);const tL=wait(5);
 info('leave-while-it-stands-in-front','it stood '+f2(gap)+' m from the wardrobe front; prompt "'+prompt+'"; E put the player '+f2(dOut)+' m from it; '+(P.dead?'dead '+f2(tL)+'s ('+Math.round(tL*30)+' frame) later':'alive after 5 s'));
 start();hide(W());Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:1e9,flyT:1e9});C.g.visible=true;C.pos.copy(W().front).add(V3([0,0,3.5]));C.tgt.copy(C.pos);C.yaw=0;tick(30);
 need(!P.dead&&P.hidden&&C.aware===0,'hidden and unseen with it 3.5 m away, back turned');press('KeyE');let tHunt=null;const tL2=wait(8,()=>{if(C.state==='hunt'&&tHunt==null)tHunt=S.t;return false});
 info('leave-with-it-3.5m-away-back-turned',(P.dead?'hunt, then dead '+f2(tL2)+'s after stepping out':'alive after 8 s, state '+C.state));

 // ---- T3 rules 12-15: known places, the check, no stepping out into it ----
 {start();Object.assign(C,{state:'search',search:60,y:0,fly:false,aware:0,wait:0});C.g.visible=true;C.pos.set(W().front.x,0,W().front.z+30);collide(C.pos,.45);C.tgt.copy(C.pos);
  hide(W());check(W().used===1,'T3-entry-during-a-search-marks-it-known','used='+W().used);
  let rattle=0,msgSeen='';creatureSearchesHere(W());const tA=wait(20,()=>{if(C.wait>0)rattle++;const m=shownMsg();if(m.includes('Sacudi'))msgSeen=m;return false});
  check(!P.dead&&W().used===2&&msgSeen,'T3-first-check-is-survived',(P.dead?'dead':'alive')+', used='+W().used+', rattle '+f2(rattle*DT)+'s, message "'+msgSeen+'"');
  creatureSearchesHere(W());const tB=wait(20);check(P.dead&&tB<=4.5,'T3-second-check-opens-it',P.dead?'dead after '+f2(tB)+'s':'alive');
  start();hide(W());Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:1e9,flyT:1e9});C.g.visible=true;C.pos.copy(W().front).add(V3([0,0,2]));collide(C.pos,.45);C.tgt.copy(C.pos);tick(1);
  const g=C.pos.distanceTo(W().front);press('KeyE');check(P.hidden===W()&&shownMsg().includes('justo afuera'),'T3-no-stepping-out-into-it','gap '+f2(g)+' m, hidden '+!!P.hidden+', msg "'+shownMsg()+'"');
  C.pos.copy(W().front).add(V3([0,0,6]));collide(C.pos,.45);tick(1);press('KeyE');check(!P.hidden,'T3-can-leave-when-it-is-farther','gap '+f2(C.pos.distanceTo(W().front))+' m')}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
