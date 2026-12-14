// Continuous route runs: a scripted player walks the farm with the real input
// handlers, opens doors, collects the parts and returns to the truck while the
// creature runs its normal AI. Drawing is skipped. Injected by tests/route.py.
// In the campaign it plays The Harvest (Chapter 4): Nico to the loft, the parts and the padlock key, the bell,
// the hide-out on the road, then the truck. The chapter ending counts as an escape.
// The bot reacts only to what a player could see: a hunting creature nearby
// sends it to the closest wardrobe. Results are not a human success rate.
function runRoutes(runs,seed0){
 const raf=window.requestAnimationFrame,render=renderer.render,delta=clock.getDelta,random=Math.random;
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const press=code=>{window.dispatchEvent(new KeyboardEvent('keydown',{code}));window.dispatchEvent(new KeyboardEvent('keyup',{code}))};
 const tap=id=>{const el=$(id),t=new Touch({identifier:9,target:el,clientX:5,clientY:5});
  el.dispatchEvent(new TouchEvent('touchstart',{changedTouches:[t],bubbles:true,cancelable:true}));
  el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[t],bubbles:true,cancelable:true}))};
 const useKey=()=>TOUCH?tap('tbE'):press('KeyE');
 function drive(on,run){
  if(TOUCH){joy.id=on?1:null;joy.x=0;joy.y=on?-1:0;tRun=on&&run}
  else{keys.KeyW=on;keys.ShiftLeft=on&&run}
 }
 // Breadth-first search over the static grid the creature also uses.
 const prev=new Int32Array(navCount),q=new Int32Array(navCount);
 function route(from,to){
  const a=walkableCell(from),b=walkableCell(to);prev.fill(-1);prev[a]=a;
  let h=0,t=1;q[0]=a;
  while(h<t&&prev[b]<0){const n=q[h++];for(const s of steps){const m=n+s;if(walls[m]||prev[m]>=0)continue;prev[m]=n;q[t++]=m}}
  if(prev[b]<0)return null;
  const path=[];for(let n=b;n!==a;n=prev[n])path.push(n);return path.reverse().map(cellPoint);
 }
 const clear=(p,g)=>{for(let i=1;i<=20;i++)if(walls[cellIndex(p.x+(g.x-p.x)*i/20,p.z+(g.z-p.z)*i/20)])return false;return true};
 function aimAt(o){P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);
  P.pitch=Math.atan2(o.pos.y-1.62,Math.max(.2,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z)))}
 const find=f=>inter.find(f);
 const lines=[],tally={win:0,death:0,stuck:0,timeout:0};
 try{
  for(let r=0;r<runs;r++){
   let s=(seed0+r*7919)>>>0;
   Math.random=()=>{s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296};
   CH=chapterIndex('harvest');applyChapter();reset(true);
   S.started=S.running=true;reset(false);$('hud').hidden=false;
   // The loft goal walks Nico to the barn: a scripted escort, not a route, so it is taken as done.
   P.pos.set(31,0,-9.5);frame();frame();P.pos.set(.4,0,75);P.yaw=0;
   const plan=[find(o=>o.id==='llaves'),find(o=>o.id==='gasolina'),find(o=>o.kind==='padkey'),find(o=>o.id==='correa'),find(o=>o.kind==='truck')];
   let seenParts=0,seenT=0;
   let path=null,repath=0,stuckT=0,anchor=P.pos.clone(),doorT=0,hideT=0,calmT=0,shelter=null,hides=0,doorsOpened=0,outcome='timeout',note='';
   for(let f=0;f<30*900;f++){
    if(cut){endCut();continue}
    if(P.dead){outcome='death';note=(C.clue||C.state)+' at '+P.pos.x.toFixed(0)+','+P.pos.z.toFixed(0)+(shelter?' running to a wardrobe':'');break}
    if(P.won){outcome='win';break}
    if(chap().id!=='harvest'){outcome='win';break}
    seenParts=cnt();seenT=S.t;   // the next chapter resets both
    // The hide-out: crouch off the road until the goal is done (the bot hides from what it can see as before).
    if(current()?.kind==='survive'){drive(false);if(!P.crouch&&!P.hidden)press('KeyC');frame();continue}
    if(P.crouch&&!P.hidden)press('KeyC');
    const goal=plan.find(o=>o.on&&(o.kind!=='truck'||cnt()===3))||plan[4];
    const cd=Math.hypot(P.pos.x-C.pos.x,P.pos.z-C.pos.z),hunted=C.state==='hunt'&&C.g.visible&&cd<20;
    if(P.hidden){drive(false);hideT+=1/30;calmT=hunted||cd<14||C.state==='search'&&cd<25?0:calmT+1/30;
     if(calmT>4||hideT>45){useKey();shelter=null}frame();continue}
    // Run for a wardrobe when hunted and one is close; otherwise keep going.
    if(hunted&&!shelter){const w=wards.filter(w=>w.pos.distanceTo(P.pos)<16).sort((a,b)=>a.pos.distanceTo(P.pos)-b.pos.distanceTo(P.pos))[0];if(w){shelter=w;path=null}}
    if(shelter&&!hunted&&C.state!=='search')shelter=null;
    const target=shelter||goal,dest=shelter?shelter.front:target.pos,near=Math.hypot(P.pos.x-dest.x,P.pos.z-dest.z);
    if(near<(shelter?.5:1.6)){
     drive(false);aimAt(target);frame();
     if(focus===target){useKey();if(shelter){hides++;hideT=calmT=0}path=null}
     else if(focus&&focus.kind!=='door'&&focus.kind!=='ward'){useKey()}
     else if(++stuckT>150){outcome='stuck';note='cannot use '+(target.id??target.kind);break}
     continue;
    }
    if(!path||(repath-=1/30)<0){path=route(P.pos,dest);repath=1;if(!path){outcome='stuck';note='no route to '+(target.id??target.kind);break}}
    while(path.length>1&&Math.hypot(path[0].x-P.pos.x,path[0].z-P.pos.z)<.6)path.shift();
    let wp=path[0];for(let i=Math.min(path.length-1,10);i>0;i--)if(clear(P.pos,path[i])){wp=path[i];break}
    P.yaw=Math.atan2(P.pos.x-wp.x,P.pos.z-wp.z);P.pitch=0;
    drive(true,hunted||C.state==='search'&&cd<25);
    frame();
    if(focus?.kind==='door'&&!focus.open&&(doorT-=1/30)<0){useKey();doorT=1;doorsOpened++}
    if(P.pos.distanceTo(anchor)>.8){anchor.copy(P.pos);stuckT=0}
    else if((stuckT+=1/30)>4){if(stuckT<4.04)press('Space');if(stuckT>25){outcome='stuck';note='at '+P.pos.x.toFixed(1)+','+P.pos.z.toFixed(1)+' heading for '+(target.id??target.kind);break}}
   }
   drive(false);tally[outcome]++;
   lines.push(`run ${r+1} seed ${(seed0+r*7919)>>>0}: ${outcome}${note?' ('+note+')':''} · parts ${seenParts}/3 · ${(seenT/60|0)}:${String(seenT%60|0).padStart(2,'0')} · hides ${hides} · doors ${doorsOpened}`);
  }
  return (TOUCH?'Touch':'Desktop')+` route: ${runs} runs · ${tally.win} escaped · ${tally.death} caught · ${tally.stuck} stuck · ${tally.timeout} timed out\n`+lines.join('\n');
 }finally{Math.random=random;renderer.render=render;clock.getDelta=delta;window.requestAnimationFrame=raf;drive(false);S.running=false}
}
const routeResult=document.createElement('pre');
async function verifyRoutes(){
 const q=new URLSearchParams(location.search);
 try{await assetsReady;await C.detailReady;routeResult.textContent=runRoutes(+q.get('runs')||4,+q.get('seed')||1)}
 catch(error){routeResult.textContent=error.stack;console.error(error)}
 document.body.replaceChildren(routeResult);
}
verifyRoutes();
