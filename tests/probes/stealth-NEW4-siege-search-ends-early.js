// NEW 4: the 120 s siege search is cut to 4 s by the stuck handler (creature wedged beside the door it opened); noise resets it to 9 s.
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
  need(!P.dead&&current()?.id==='siege'&&C.state==='search'&&C.search>110,'siege running with a search of '+f2(C.search)+' s left')}
 const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
 const ends=[],cuts=[],looking=[],near=[],rows=[];
 for(let s=1;s<=10;s++){
  toSiege(200+s);const t0=S.t-(120-C.search);need(hideIn(wards[0]),'hid in the wardrobe');
  let end=null,cut4=null,look=0,nr=0,frames=0;const c0=chap();
  for(let f=0;f<125*30;f++){
   const se0=C.search,st0=C.state,in0=inHouse(C.pos);tick();if(cut||chap()!==c0||P.dead)break;frames++;const t=S.t-t0;
   if(C.state==='search'&&st0==='search'&&se0-C.search>20&&cut4==null)cut4={t,from:se0,to:C.search,inside:in0,x:C.pos.x,z:C.pos.z};
   if((C.state==='search'||C.state==='hunt'))look+=DT;else if(end==null)end=t;
   if(Math.hypot(C.pos.x+32,C.pos.z-30)<25)nr+=DT;
  }
  need(!P.dead,'hidden player survives');
  ends.push(end??120);looking.push(look);near.push(nr);if(cut4)cuts.push(cut4);
  rows.push('#'+s+' search over at '+(end==null?'120':end.toFixed(0))+'s'+(cut4?' (timer cut '+cut4.from.toFixed(0)+'->'+cut4.to.toFixed(0)+' s at '+cut4.t.toFixed(0)+'s, creature '+(cut4.inside?'inside the house':'outside')+' at '+cut4.x.toFixed(1)+','+cut4.z.toFixed(1)+')':'')+', within 25 m of the house for '+nr.toFixed(0)+'s');
 }
 check(median(ends)>=108,'siege-search-lasts-the-siege(>= 90% of 120s)','the search was over at median '+median(ends).toFixed(1)+'s (range '+Math.min(...ends).toFixed(1)+'-'+Math.max(...ends).toFixed(1)+') of 120 s; it was searching or hunting for median '+median(looking).toFixed(1)+'s');
 check(cuts.length===0,'nothing-cuts-the-search-timer','in '+cuts.length+' of 10 sieges the timer dropped to 4 s in one frame ('+cuts.filter(c=>c.inside).length+' while it was inside the house, i.e. the stuck handler at game.js:975)');
 info('creature-near-the-house','within 25 m of the house for median '+median(near).toFixed(0)+'s of the 120 s (range '+Math.min(...near).toFixed(0)+'-'+Math.max(...near).toFixed(0)+')');
 for(const r of rows)info('run',r);
 // Being heard also resets any search to 9 s: sprint for half a second inside while it is still outside and within 12 m.
 {let done=false;
  for(let s=1;s<=10&&!done;s++){toSiege(200+s);P.pos.set(-35.5,0,30.5);P.yaw=0;
   for(let f=0;f<40*30&&!P.dead&&C.state==='search';f++){
    const pd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z);
    if(pd<11&&!inHouse(C.pos)&&C.search>60&&!sees()){const before=C.search;press('ShiftLeft');press('KeyW');tick(15);release('KeyW');release('ShiftLeft');
     info('noise-resets-the-search','seed '+s+': sprinting 0.5 s inside with it '+pd.toFixed(1)+' m away outside the wall: search timer '+f2(before)+' s -> '+f2(C.search)+' s (state '+C.state+')');done=true;break}
    tick()}
  }
  if(!done)info('noise-resets-the-search','no run offered the setup')}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
