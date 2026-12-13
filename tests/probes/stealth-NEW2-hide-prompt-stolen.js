// NEW 2: nearby items take the E prompt in front of a hiding place (house wardrobe: battery, photo wall, board spot).
// Run: tests/probe.sh stealth-NEW2-hide-prompt-stolen   (add 1 for touch emulation)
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
 // ===== NEW 2: other items take the E prompt in front of a hiding place =====
 // The player stands in front of the hiding place and looks straight at its centre. E should hide them.
 const aimAt=(o,p)=>{P.hidden=null;P.pos.copy(p);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));tick(2);return focus};
 const nameOf=f=>!f?'nothing':f.kind==='door'?'door':f.kind+':'+f.id+' "'+tr(f.label||'')+'"';
 // every free spot (0.2 m grid) in front of the hide within E range with a clear line to it
 function floor(o){const f=o.front.clone().sub(V3([o.pos.x,0,o.pos.z])).normalize(),out=[];
  for(let dx=-2.8;dx<=2.8;dx+=.2)for(let dz=-2.8;dz<=2.8;dz+=.2){const p=V3([o.pos.x+dx,0,o.pos.z+dz]),h=Math.hypot(dx,dz);
   if(h>2.7||h<.6||(dx*f.x+dz*f.z)/h<.3)continue;const q=p.clone();collide(q,.35);if(q.distanceTo(p)>1e-6||blocked(p.x,p.z,o.pos.x,o.pos.z))continue;out.push(p)}
  return out}
 function survey(o){const cells=floor(o),thieves={};let ok=0;
  for(const p of cells){const f=aimAt(o,p);if(f===o)ok++;else{const n=nameOf(f);thieves[n]=(thieves[n]||0)+1}}
  return {ok,n:cells.length,thieves:Object.entries(thieves).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' x'+v).join(', ')}}
 const calmC=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false});C.g.visible=false};
 // 1. every chapter, every hiding place, as the chapter starts
 for(const c of CAMPAIGN){
  seedRandom(2);chapterStart(c.id);calmC();
  for(let i=0;i<wards.length;i++){const o=wards[i];if(!inter.includes(o))continue;
   const atFront=aimAt(o,o.front),s=survey(o);calmC();
   const label='ch'+c.chapter+'-'+c.id+'-hide'+i+'('+o.pos.x.toFixed(0)+','+o.pos.z.toFixed(0)+')';
   check(atFront===o,'E-at-the-front-spot-hides-'+label,atFront===o?'prompt is the hiding place':'prompt goes to '+nameOf(atFront));
   check(s.ok>=.9*s.n,'looking-at-the-hide-selects-it-'+label,s.ok+' of '+s.n+' floor spots in reach select the hide'+(s.thieves?'; the rest select: '+s.thieves:''));
  }
 }
 // 2. Chapter 3's house wardrobe at the moment it matters: the siege (all boards up), battery already taken
 {seedRandom(2);chapterStart('house');calmC();const o=wards[0],bat=inter.find(i=>i.kind==='bat'&&Math.hypot(i.pos.x+27,i.pos.z-24.6)<.1);need(bat,'battery by the wardrobe');
  let got=false;for(const [x,z] of [[-27,25.5],[-27.3,25.6],[-26.8,25.6]]){if(aimAt(bat,V3([x,0,z]))===bat){press('KeyE');got=!bat.on;break}}need(got,'battery taken with E');
  for(const g of chap().goals){if(g.id==='siege')break;P.done[g.id]=1;for(const i of g.ids||[g.id]){P.got[i]=1;const it=itemFor(i);if(g.id==='board'&&it){it.on=false;Z.use(i)}}}
  advance();calmC();need(current().id==='siege','siege goal');
  const atFront=aimAt(o,o.front),s=survey(o);
  check(atFront===o,'E-at-the-front-spot-hides-during-the-siege',atFront===o?'prompt is the hiding place':'prompt goes to '+nameOf(atFront));
  check(s.ok>=.9*s.n,'looking-at-the-hide-selects-it-during-the-siege',s.ok+' of '+s.n+' floor spots in reach select the hide'+(s.thieves?'; the rest select: '+s.thieves:''));
  // stepping out drops the player on the front spot; turning round and pressing E again
  let hid=false;for(const p of floor(o))if(aimAt(o,p)===o){press('KeyE');hid=P.hidden===o;break}need(hid,'hid from a working spot');tick(30);press('KeyE');need(!P.hidden,'stepped out');
  const back=aimAt(o,P.pos.clone());info('after-stepping-out','the game leaves the player at the front spot; turning to the wardrobe from there the prompt is '+nameOf(back))}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
