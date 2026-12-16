// Audit finding 11: low cover never blocks sight, even crouched. Named furniture in all three zones plus a sweep of every low collider.
// Run: tests/probe.sh stealth-11-low-cover-sight   (add 1 for touch emulation)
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
 // ===== Finding 11: low cover never blocks sight, even crouched =====
 // The player goes behind one piece of furniture, the creature stands on the far side on the ground,
 // facing the player, with nothing else between them. It should not see a crouched player there.
 function place(c,crouch,wantLowOnly=true){
  for(const [ux,uz] of [[0,1],[0,-1],[1,0],[-1,0]])for(const k of [.5,.25,.75,.1,.9])for(const D of [6,5,4.5,3.5,2.5]){
   const half=ux?(c.x1-c.x0)/2:(c.z1-c.z0)/2,cx=ux?(c.x0+c.x1)/2:c.x0+(c.x1-c.x0)*k,cz=ux?c.z0+(c.z1-c.z0)*k:(c.z0+c.z1)/2;
   const p=V3([cx+ux*(half+.5),0,cz+uz*(half+.5)]),q=V3([p.x-ux*D,0,p.z-uz*D]);
   const a=p.clone(),b=q.clone();collide(a,.35);collide(b,.45);
   if(a.distanceTo(p)>1e-6||b.distanceTo(q)>1e-6||inCorn(p))continue;
   // only low furniture between them (walls would hide the player anyway)
   if(wantLowOnly&&(blocked(q.x,q.z,p.x,p.z)||!blocked(q.x,q.z,p.x,p.z,.01)))continue;   // .01: every low collider blocks (true is the claws since T2 change 5)
   return {p,q,D};
  }
  return null;
 }
 function look(s,crouch){
  P.pos.copy(s.p);P.yaw=0;P.pitch=0;P.hidden=null;if(P.crouch!==crouch)press('KeyC');need(P.crouch===crouch,'crouch state');need(P.raised,'camera raised');
  Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:1e9,flyT:1e9,timer:1e9});C.g.visible=true;
  C.pos.copy(s.q);C.tgt.copy(s.q);C.yaw=Math.atan2(s.p.x-s.q.x,s.p.z-s.q.z);
  let f=0,seen=false;while(f<60&&C.state!=='hunt'){tick();f++;if(C.aware>0)seen=true}
  need(!P.dead,'player alive');
  const r={seen,T:C.state==='hunt'?f*DT:null,D:s.D};Object.assign(C,{state:'roam',aware:0,wait:1e9});tick();return r;
 }
 const colAt=(x,z,top)=>cols.find(c=>c.low&&x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1&&(top===undefined||(c.top==null?top===null:Math.abs(c.top-top)<.02)));
 const NAMED={
  farm:[['chapel-pew-0.9m',-16.8,-70,.9],['barn-hay-bale-0.9m',40,-17,.9],['barn-steel-tank-1.5m',44,-15,1.5],['chapel-altar-1.0m',-14,-80,1],['house-table-0.85m',-36,26,.845]],
  crypt:[['crypt-effigy-table',23,-22,null]],
  station:[['station-desk-0.76m',-7.5,-13,.76],['station-parked-cruiser-1.5m',-19.5,-3.4,1.5],['station-water-cooler-1.05m',-7.55,-7.3,1.05],['station-dumpster-1.25m',6.5,-27.2,null]]};
 // Tall furniture flagged `low` with no `top`: see-through even for a standing player.
 const TALL={farm:[],crypt:[],station:[['station-2.3m-shelving',7.6,-11.2,2.3]]};
 const summary=[];
 for(const [zone,chapter] of [['farm','chapel'],['crypt','drain'],['station','station']]){
  seedRandom(3);chapterStart(chapter);need(Z.id===zone,'zone '+zone);
  if(zone==='crypt')cpRestore({...cpSnap(),g:'larder',got:['torch','recorder']});
  tick(30);
  for(const [name,x,z,top] of NAMED[zone]){
   const c=colAt(x,z,top);need(c,'collider for '+name);const s=place(c,true);need(s,'a clean spot behind '+name);
   const r=look(s,true);
   check(!r.seen,'crouched-behind-'+name+'-not-seen',r.seen?'seen at '+r.D+' m, hunt after '+(r.T==null?'>2':f2(r.T))+'s':'not seen at '+r.D+' m');
  }
  for(const [name,x,z,top] of TALL[zone]){
   const c=colAt(x,z,top);need(c,'collider for '+name);const s=place(c,false);need(s,'a clean spot behind '+name);
   const r=look(s,false);
   check(!r.seen,'standing-behind-'+name+'-not-seen',r.seen?'seen at '+r.D+' m, hunt after '+(r.T==null?'>2':f2(r.T))+'s':'not seen at '+r.D+' m');
  }
  if(zone==='farm'){
   // controls: the probe can tell blocked from seen
   const pew=colAt(-16.8,-70,.9),s=place(pew,false);const r=look(s,false);
   check(r.seen,'control-standing-behind-pew-is-seen',r.seen?'seen at '+r.D+' m':'not seen');
   const wall={p:V3([-38.2,0,30]),q:V3([-44.2,0,30]),D:6};need(blocked(wall.q.x,wall.q.z,wall.p.x,wall.p.z),'house wall between');
   const w=look(wall,true);check(!w.seen,'control-crouched-behind-house-wall-not-seen',w.seen?'seen':'not seen at 6 m');
   const openS={p:V3([.3,0,30]),q:V3([.3,0,24]),D:6};const o=look(openS,true);check(o.seen,'control-crouched-in-the-open-is-seen',o.seen?'seen at 6 m, hunt after '+f2(o.T)+'s':'not seen');
  }
  // every low collider in the zone that allows a clean setup
  let tested=0,seen=0;const byTop={};
  for(const c of cols.filter(c=>c.low)){const s=place(c,true);if(!s)continue;const r=look(s,true);tested++;if(r.seen)seen++;const k=c.top==null?'no top':c.top.toFixed(2)+'m';byTop[k]=byTop[k]||[0,0];byTop[k][0]++;if(r.seen)byTop[k][1]++}
  info('sweep-'+zone,'crouched behind each low collider: seen behind '+seen+' of '+tested+' tested ('+cols.filter(c=>c.low).length+' low colliders; by height: '+Object.entries(byTop).map(([k,v])=>k+' '+v[1]+'/'+v[0]).join(', ')+')');
 }
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
