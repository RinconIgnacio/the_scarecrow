// Audit finding 4: boarding the house does nothing mechanical. Chapter 3 siege, all six openings boarded, 10 seeded sieges per behaviour.
// Rewritten for T4 (the siege as a mechanic): it enters only through an opening it broke, idle players lose slowly and audibly,
// and hiding alone neither wins nor loses the siege (T4-siege.md section 5).
// Run: tests/probe.sh stealth-4-boarded-house-siege   (add 1 for touch emulation)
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
 // ===== Finding 4: boarding the house does nothing mechanical =====
 // Chapter 3 played from the "board" goal: every opening is boarded with a real E press and the 3 s hold,
 // then the 120 s siege runs with the creature live. Ten seeded sieges per player behaviour.
 const RUNS=10,house=()=>blds.find(b=>b.name==='casa'),frontDoor=()=>doors.entries.find(d=>!d.low&&Math.abs(d.x+32)<.1&&Math.abs(d.z-36)<.1);
 const inHouse=p=>bAt(p)?.name==='casa';
 function useItem(o){                                    // tests/checks.js useItem: stand by the item, look at it, E, wait out the hold
  for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
   const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
   if(!inHouse(P.pos))continue;                          // she boards from inside
   const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
   tick(2);if(focus===o){press('KeyE');if(P.busy){const t=P.busy.left;tick(Math.ceil(t*30)+4)}return true}
  }
  return false}
 function hideIn(o){for(const [x,z] of [[-26.5,25.9],[-26.4,25.8],[-26.6,26],[-26.2,25.6]]){P.pos.set(x,0,z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));tick(2);if(focus===o){press('KeyE');return P.hidden===o}}return false}
 const IDS=['puerta','oeste1','oeste2','este','este2','este3'];
 // behave(): what the player does once the last board is up
 function siege(seed,{behave,before}){
  seedRandom(seed);chapterStart('house');need(Z.farm&&C.state==='wait','house chapter, creature off');
  before?.();
  for(const g of chap().goals){if(g.id==='board')break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}
  P.pos.set(-35.5,0,30.5);advance();need(current().id==='board'&&C.state==='flyby','board goal wakes the creature (state '+C.state+')');
  const order=[...IDS];for(let i=order.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[order[i],order[j]]=[order[j],order[i]]}
  for(const id of order){need(useItem(itemFor(id)),'board '+id);tick(45)}
  need(!P.dead,'alive when the siege starts');need(current()?.id==='siege'&&C.state==='siege','siege running, creature at the boards (state '+C.state+')');
  need(IDS.every(id=>boards_[id].visible),'all six boards visible');
  const door=frontDoor();need(door&&!door.open&&door.t===0&&door.locked,'front door shut and barred when the siege starts');
  const r={start:S.t,cStart:C.pos.clone(),cFly:C.fly,doorOpen:null,entries:[],inside:0,hunts:[],dead:null,doorOpens:0,lockedOpen:0,survived:false,minD:1e9};
  behave(r);
  let was=C.entry,wasOpen=door.open,wasHunt=false;const c0=chap();
  for(let f=0;f<125*30;f++){
   tick();const t=S.t-r.start;
   if(P.dead){r.dead=t;r.deadState=C.state;r.clatters=heardLog.filter(h=>h.cue==='fx:clatter'&&h.t>=r.start).length;break}
   if(cut||chap()!==c0||!current()){r.survived=true;r.end=t;break}
   // an entry is C.entry turning non-null: which opening, its hp then, and where it stood
   if(C.entry&&!was){const b=boards_[C.entry];r.entries.push({t,x:C.pos.x,z:C.pos.z,id:C.entry,hp:b.hp,atIn:C.pos.distanceTo(b.in)<.05,via:Math.abs(C.pos.x+29.65)<1.2&&C.pos.z<25.5?'back crawl gap':C.entry})}
   if(inHouse(C.pos)&&C.y<1.5)r.inside+=DT;was=C.entry;
   if(door.locked&&door.open)r.lockedOpen++;
   if(door.open&&!wasOpen){r.doorOpens++;if(r.doorOpen==null)r.doorOpen=t}wasOpen=door.open;
   if(C.state==='hunt'&&!wasHunt)r.hunts.push(t);wasHunt=C.state==='hunt';
   r.minD=Math.min(r.minD,Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z));
  }
  return r}
 const boards_=boards;
 const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:null};
 function batch(name,opt){
  const rs=[];for(let s=1;s<=RUNS;s++)rs.push(siege(200+s,opt));
  const entered=rs.filter(r=>r.entries.length),opened=rs.filter(r=>r.doorOpen!=null),died=rs.filter(r=>r.dead!=null),via={};
  for(const r of rs)for(const e of r.entries)via[e.via]=(via[e.via]||0)+1;
  info('siege['+name+']','entered the house in '+entered.length+'/'+RUNS+' sieges ('+rs.reduce((n,r)=>n+r.entries.length,0)+' entries: '+(Object.entries(via).map(([k,v])=>v+' by the '+k).join(', ')||'none')+'); first entry at median '+(entered.length?f2(median(entered.map(r=>r.entries[0].t)))+'s (range '+f2(Math.min(...entered.map(r=>r.entries[0].t)))+'-'+f2(Math.max(...entered.map(r=>r.entries[0].t)))+')':'-')+
   '; it opened the front door in '+opened.length+'/'+RUNS+' ('+rs.reduce((n,r)=>n+r.doorOpens,0)+' openings); time inside median '+f2(median(rs.map(r=>r.inside)))+'s; player killed in '+died.length+'/'+RUNS+(died.length?' at median '+f2(median(died.map(r=>r.dead)))+'s (range '+f2(Math.min(...died.map(r=>r.dead)))+'-'+f2(Math.max(...died.map(r=>r.dead)))+')':'')+'; survived the 120 s in '+rs.filter(r=>r.survived).length+'/'+RUNS);
  info('siege['+name+'] runs',rs.map((r,i)=>'#'+(i+1)+' door '+(r.doorOpen==null?'-':r.doorOpen.toFixed(0)+'s')+' in '+(r.entries.length?r.entries.map(e=>e.t.toFixed(0)+'s@'+e.x.toFixed(1)+','+e.z.toFixed(1)).join('+'):'-')+' '+(r.dead!=null?'dead '+r.dead.toFixed(0)+'s':r.survived?'ok':'?')).join(' | '));
  return {rs,entered,opened,died}}
 const stand=batch('boarded, standing in the kitchen',{behave(){P.pos.set(-35.5,0,30.5);P.yaw=Math.PI;P.pitch=0}});
 const corner=batch('boarded, crouched in the far corner',{behave(){P.pos.set(-38.2,0,24.8);P.yaw=Math.PI;P.pitch=0;if(!P.crouch)press('KeyC');need(P.crouch,'crouched')}});
 const ward=batch('boarded, hidden in the wardrobe (first use)',{behave(){need(hideIn(wards[0]),'hid in the wardrobe')}});
 const peek=batch('boarded, hidden in the wardrobe after one calm look inside earlier',{before(){need(hideIn(wards[0]),'calm look inside');tick(30);press('KeyE');need(!P.hidden&&!wards[0].used,'stepped out, a calm look leaves the place unknown (T3 rule 11)')},behave(){need(hideIn(wards[0]),'hid again')}});
 const all=[stand,corner,ward,peek];
 const IDLE_DEATH_MIN=45,IDLE_DEATH_MAX=75;
 const sieges=all.length*RUNS,ents=all.flatMap(b=>b.rs.flatMap(r=>r.entries)),lockedOpen=all.reduce((n,b)=>n+b.rs.reduce((m,r)=>m+r.lockedOpen,0),0);
 check(!ents.some(e=>e.hp>0),'boarded-house-keeps-the-creature-out',ents.filter(e=>e.hp>0).length+' entries through an opening with hp>0 in '+sieges+' sieges ('+ents.length+' entries, all through a broken board)');
 check(ents.every(e=>e.atIn)&&!ents.some(e=>e.via==='back crawl gap'),'control-it-never-comes-through-a-wall-window-or-the-crawl-gap',ents.filter(e=>!e.atIn).length+' of '+ents.length+' entries away from the broken opening\'s inside point, '+ents.filter(e=>e.via==='back crawl gap').length+' by the crawl gap');
 check(lockedOpen===0,'boarded-front-door-stays-shut',lockedOpen+' frames with the barred door open in '+sieges+' sieges');
 const idle=(b,name)=>{const d=b.died.map(r=>r.dead),m=median(d),few=b.died.filter(r=>r.clatters<4).length;
  check(b.died.length>=9&&m>=IDLE_DEATH_MIN&&m<=IDLE_DEATH_MAX&&!few,'idle-loses-slowly-and-visibly('+name+': killed >= 9/10, median '+IDLE_DEATH_MIN+'-'+IDLE_DEATH_MAX+' s, >= 4 clatters before each death)',
   'killed '+b.died.length+'/'+RUNS+', median '+(m==null?'-':f2(m))+' s, '+few+' deaths with fewer than 4 clatters before them')};
 idle(stand,'standing in the kitchen');idle(corner,'crouched in the far corner');
 check(!ward.rs.some(r=>r.survived)&&!ward.died.length,'hiding-alone-does-not-finish-the-siege','unused wardrobe: completed '+ward.rs.filter(r=>r.survived).length+'/'+RUNS+', killed '+ward.died.length+'/'+RUNS);
 check(peek.died.length===0,'one-calm-look-in-the-wardrobe-does-not-doom-the-siege-hide','killed in '+peek.died.length+' of '+RUNS+' sieges (finding 7 in a real scenario); without the earlier look: '+ward.died.length+' of '+RUNS);
 // the player and the boards
 {seedRandom(1);chapterStart('house');for(const g of chap().goals){if(g.id==='board')break;P.done[g.id]=1;for(const i of g.ids||[g.id])P.got[i]=1}P.pos.set(-35.5,0,30.5);advance();
  Object.assign(C,{state:'wait',timer:1e9});C.g.visible=false;
  need(useItem(itemFor('puerta'))&&boards_.puerta.visible,'door boarded');const n0=cols.length,cell=cellIndex(-32,36),wall0=walls[cell];
  const door=frontDoor();P.pos.set(-32,0,34.4);P.yaw=Math.PI;P.pitch=0;tick(3);const f=focus,label=f===door?tr(door.label):'none';press('KeyE');tick(40);
  press('KeyW');tick(60);release('KeyW');
  info('player-and-the-boarded-door','prompt on the boarded door: "'+label+'"'+'; after E the door is '+(door.open?'open':'shut')+'; walking forward for 2 s put the player at z='+f2(P.pos.z)+' ('+(P.pos.z>36.4?'outside, through the boards':'still inside')+'); colliders '+n0+' before and after; nav cell in the doorway is '+(wall0?'a wall':'open'))}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
