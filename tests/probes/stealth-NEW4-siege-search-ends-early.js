// NEW 4: the 120 s siege search is cut to 4 s by the stuck handler (creature wedged beside the door it opened); noise resets it to 9 s.
// Rewritten for T4: the siege is its own state (`siege`), so it must keep working the house for the whole goal,
// never drift to roam or flyby, stay inside for a real visit, and noise must not turn it into a search (T4-siege.md section 5).
// Run: tests/probe.sh stealth-NEW4-siege-search-ends-early   (add 1 for touch emulation)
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
 // ===== NEW 4: the 120 s siege search ends after about 20 s =====
 // Chapter 3 from the "board" goal, every opening boarded for real, the player hidden in the (unused) wardrobe:
 // the one behaviour that survives. The survive goal starts a 120 s search (game.js onGoal: searchAt(P.pos,g.seconds)).
 const inHouse=p=>bAt(p)?.name==='casa';
 function useItem(o){for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);if(!inHouse(P.pos))continue;
   const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);tick(2);if(focus===o){press('KeyE');if(P.busy){const t=P.busy.left;tick(Math.ceil(t*30)+4)}return true}}return false}
 function hideIn(o){for(const [x,z] of [[-26.5,25.9],[-26.4,25.8],[-26.6,26],[-26.2,25.6]]){P.pos.set(x,0,z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));tick(2);if(focus===o){press('KeyE');return P.hidden===o}}return false}
 const IDS=['puerta','oeste1','oeste2','este','este2','este3'];
 function toSiege(seed){
  seedRandom(seed);chapterStart('house');
  for(const g of chap().goals){if(g.id==='board')break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}
  P.pos.set(-35.5,0,30.5);advance();need(current().id==='board'&&C.state==='flyby','board goal wakes the creature');
  const order=[...IDS];for(let i=order.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[order[i],order[j]]=[order[j],order[i]]}
  for(const id of order){need(useItem(itemFor(id)),'board '+id);tick(45)}
  need(!P.dead&&current()?.id==='siege'&&C.state==='siege','siege running, creature at the boards (state '+C.state+')');return S.t-goalT}   // t0: the frame the goal started
 const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
 const SIEGE_BUSY_MIN=108,IN_VISIT_MIN=9;
 const busy=[],drift=[],visits=[],rows=[];
 for(let s=1;s<=10;s++){
  const t0=toSiege(200+s);need(hideIn(wards[0]),'hid in the wardrobe');
  let work=0,bad=null,inAt=null,was=null;const c0=chap(),vs=[];
  for(let f=0;f<125*30;f++){
   tick();if(cut||chap()!==c0||P.dead)break;const t=S.t-t0;
   if(t<=120&&(C.state==='siege'||C.state==='search'||C.state==='hunt')&&Math.hypot(C.pos.x+32,C.pos.z-30)<25)work+=DT;
   if(current()?.siege&&(C.state==='roam'||C.state==='flyby')&&!bad)bad={t,state:C.state};
   if(C.entry&&!was)inAt=t;if(!C.entry&&was&&inAt!=null){vs.push(t-inAt);inAt=null}was=C.entry;
  }
  need(!P.dead,'hidden player survives');
  busy.push(work);if(bad)drift.push(bad);visits.push(...vs);
  rows.push('#'+s+' working the house for '+work.toFixed(1)+' s of the first 120'+(bad?', '+bad.state+' at '+bad.t.toFixed(0)+' s':'')+'; inside visits '+(vs.map(v=>v.toFixed(1)).join(', ')||'none'));
 }
 check(busy.every(w=>w>=SIEGE_BUSY_MIN),'siege-keeps-working-the-house(>= '+SIEGE_BUSY_MIN+' s of the first 120 s, 10/10)',busy.filter(w=>w>=SIEGE_BUSY_MIN).length+'/10 sieges; in siege, search or hunt within 25 m of the house for '+Math.min(...busy).toFixed(1)+'-'+Math.max(...busy).toFixed(1)+' s (median '+median(busy).toFixed(1)+')');
 check(!drift.length,'nothing-cuts-the-siege.never-roam-or-flyby',drift.length+' of 10 sieges had a frame in roam or flyby during the siege goal'+(drift.length?' (first: '+drift[0].state+' at '+drift[0].t.toFixed(0)+' s)':''));
 check(visits.length&&visits.every(v=>v>=IN_VISIT_MIN),'nothing-cuts-the-siege.inside-visits-last(>= '+IN_VISIT_MIN+' s)',visits.length+' inside visits, shortest '+(visits.length?Math.min(...visits).toFixed(1):'-')+' s, '+visits.filter(v=>v<IN_VISIT_MIN).length+' shorter than '+IN_VISIT_MIN+' s');
 for(const r of rows)info('run',r);
 // Being heard must not turn the siege into a search: sprint for half a second inside while it is outside and within 12 m.
 {let done=false;
  for(let s=1;s<=10&&!done;s++){toSiege(200+s);P.pos.set(-35.5,0,30.5);P.yaw=0;
   for(let f=0;f<40*30&&!P.dead&&C.state==='siege';f++){
    const pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
    if(pd<11&&!inHouse(C.pos)&&!C.entry&&!sees()){const a0=C.attack;press('ShiftLeft');press('KeyW');tick(15);release('KeyW');release('ShiftLeft');
     check(C.state==='siege'&&C.attack===a0,'noise-does-not-break-the-siege','seed '+s+': sprinting 0.5 s inside with it '+pd.toFixed(1)+' m away outside the wall: state '+C.state+', attack '+a0+' -> '+C.attack);done=true;break}
    tick()}
  }
  if(!done)check(false,'noise-does-not-break-the-siege','no run offered the setup')}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
