// T3 unit D: survive goals fill only while you are safe, and the objective says so. For the 6 survive goals other than
// the siege (its line is T4's): (a) ten cells that fill while hidden and unseen; (b) "Te persigue" and a stopped count
// the frame it hunts you, "Te vio" while its meter is up; (c) the four `hide` goals never finish for a player standing
// unseen in the open, and say "Escóndete o agáchate"; (d) the goal ends with "Se alejó." and the creature not
// searching; (e) the objective stays on screen on every frame of the goal. Plus NEW-4 for every other search: in the
// crypt `hide`, a sprint it hears and a forced stuck event never lower C.search.
// Run: tests/probe.sh stealth-T3-survive-hud
{
const lines=[];const log=t=>lines.push(t);
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' '+val);
const info=(name,val)=>lines.push('INFO '+name+' '+val);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 let seed=20261213;Math.random=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const release=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}));
 const skipScenes=()=>{for(let n=0;cut&&n<20;n++)press('Space')};
 const need=(ok,what)=>{if(!ok)throw Error('probe setup is wrong: '+what)};
 const calm=()=>{Object.assign(C,{state:'wait',timer:1e9,fly:false,aware:0});C.g.visible=false};
 document.querySelector('[data-lang=es]').click();
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 // Every frame of the goal under test records whether the objective is on screen.
 let watchGoal=null,objOff=0,objFrames=0;
 const tick=(n=1)=>{while(n--){frame();if(watchGoal&&current()===watchGoal){objFrames++;if(!$('obj').classList.contains('on'))objOff++}}};
 const objText=()=>$('obj').textContent.replace(/Cintas.*$/,'');
 const cells=()=>{const t=objText();return {full:(t.match(/▮/g)||[]).length,all:(t.match(/[▮▯]/g)||[]).length}};
 const shownMsg=()=>$('msg').style.opacity==='1'?$('msg').textContent:'';
 function useItem(o){
  for(const r of [1.2,1.8,.7,2.4])for(let k=0;k<8;k++){
   const a=k*Math.PI/4;P.hidden=null;P.pos.set(o.pos.x+Math.sin(a)*r,0,o.pos.z+Math.cos(a)*r);collide(P.pos,.35);
   const d=Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);P.pitch=Math.atan2(o.pos.y-1.62,d);
   tick(2);if(focus===o){press('KeyE');if(P.busy){const t=P.busy.left;tick(Math.ceil(t*30)+4)}return true}}
  return false}
 function playGoal(g){
  calm();
  if(g.kind==='reach'){const t=g.at?{x:g.at[0],z:g.at[1]}:Z.points[g.point];P.pos.set(t.x,0,t.z);tick(2)}
  else if(g.kind==='wait'||g.kind==='survive'){for(let n=Math.ceil(g.seconds*30)+3;n-->0&&!P.dead&&current()===g;){calm();tick()}}
  else if(g.kind==='collect'){for(const id of g.ids)if(!gotId(id)){calm();const o=inter.find(o=>id==='candado'?o.kind==='padkey':o.id===id);need(o&&useItem(o),'take '+id);skipScenes()}}
  else{const o=inter.find(o=>g.kind==='exit'?o.kind==='exit'&&(!g.item||o.id===g.item):o.id===(g.item||g.id));need(o&&useItem(o),'use '+g.id)}
  tick()}
 function playTo(cid,gid){
  watchGoal=null;startChapter(chapterIndex(cid));skipScenes();
  for(let n=0;n<40;n++){const g=current();need(g,cid+' ended before '+gid);if(g.id===gid){calm();return g}playGoal(g);skipScenes();need(!P.dead,'died on the way to '+gid+' at '+g.id)}
  throw Error('never reached '+gid)}
 // Into the nearest hiding place by the real E key.
 function hide(){const w=[...wards].sort((a,b)=>a.front.distanceTo(P.pos)-b.front.distanceTo(P.pos))[0];need(w,'a hiding place in '+Z.id);
  P.hidden=null;P.crouch=false;P.pos.copy(w.front);P.yaw=w.camYaw+Math.PI;P.pitch=0;calm();tick(2);press('KeyE');tick(1);need(P.hidden===w,'hidden by E in '+Z.id);return w}
 // A spot 5-20 m off with a clear line, from which the creature facing the player sees her.
 function seeingSpot(){for(const d of [20,16,12,9,7,5])for(let k=0;k<24;k++){const a=k*Math.PI/12,x=P.pos.x+Math.cos(a)*d,z=P.pos.z+Math.sin(a)*d;
   if(Math.abs(x)>108||Math.abs(z)>108||walls[cellIndex(x,z)])continue;Object.assign(C,{state:'roam',fly:false,y:0});C.g.visible=true;C.pos.set(x,0,z);C.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);if(sees())return {x,z}}
  return null}
 const GOALS=[['drain','hide'],['harvest','lie'],['wings','hide'],['station','dark'],['station','noise'],['bell','street']];
 for(const [cid,gid] of GOALS){
  const name=cid+'/'+gid;
  // (a) hidden and unseen: ten cells, the count rises
  let g=playTo(cid,gid);watchGoal=g;objOff=objFrames=0;hide();
  const c0=cells();for(let n=0;n<Math.ceil(g.seconds*.3*30)&&current()===g;n++){calm();tick()}const c1=cells();
  check(c0.all===10&&c1.all===10&&c1.full>c0.full,'(a)-ten-cells-fill-while-hidden-'+name,c0.full+' -> '+c1.full+' of '+c1.all+' cells: "'+objText()+'"');
  // (b) in sight and hunting: the count stops the next frame, "Te persigue"; meter up in roam: "Te vio"
  press('KeyE');tick(1);need(!P.hidden,'stepped out in '+name);
  const s=seeingSpot();
  if(!s)check(false,'(b)-hunt-stops-the-count-'+name,'no spot from which it sees the player');
  else{Object.assign(C,{state:'hunt',aware:1,lost:0,sawHide:false,check:null});C.last.copy(P.pos);tick(1);const t0=goalT;tick(1);
   check(goalT===t0&&objText().includes('Te persigue'),'(b)-hunt-stops-the-count-'+name,'clock '+t0.toFixed(2)+' -> '+goalT.toFixed(2)+' s, "'+objText()+'"');
   Object.assign(C,{state:'roam',aware:.4,wait:1e9,flyT:1e9});C.pos.set(P.pos.x+60,0,P.pos.z+60);C.yaw=0;tick(1);
   check(objText().includes('Te vio'),'(b)-meter-up-says-te-vio-'+name,'aware '+C.aware.toFixed(2)+', "'+objText()+'"')}
  // (c) the hide goals: standing unseen in the open never finishes
  if(g.hide){g=playTo(cid,gid);watchGoal=g;P.crouch=false;P.hidden=null;
   for(let n=0;n<(g.seconds+5)*30&&current()===g&&!P.dead;n++){calm();tick()}
   check(current()===g&&!goalDone(g)&&objText().includes('Escóndete o agáchate'),'(c)-standing-in-the-open-never-finishes-'+name,(current()===g?'still running':'finished')+' after '+(g.seconds+5)+' s, "'+objText()+'"')}
  // (d) the end: "Se alejó." and the creature not searching
  g=playTo(cid,gid);watchGoal=g;hide();goalT=g.seconds-.1;
  Object.assign(C,{state:'search',search:60,aware:0,check:null,wait:0,y:0,fly:false,grace:0});C.g.visible=true;
  {const w=P.hidden,far=[...Z.roam||[]].sort((a,b)=>b.distanceTo(w.front)-a.distanceTo(w.front))[0]||V3([w.front.x+40,0,w.front.z]);C.pos.copy(far);C.tgt.copy(far);C.last.copy(far)}
  let msgAt='';for(let n=0;n<30&&current()===g;n++){tick();msgAt=shownMsg()}
  tick();   // the zeroed search lets go on its next step
  check(current()!==g&&msgAt.includes('Se alejó.')&&C.state!=='search','(d)-the-end-says-se-alejo-and-it-stops-searching-'+name,'goal '+(current()===g?'running':'done')+', message "'+msgAt+'", creature '+C.state);
  // (e) every frame of the goal above
  check(objOff===0&&objFrames>0,'(e)-objective-on-screen-every-frame-'+name,objOff+' of '+objFrames+' frames without it');
  watchGoal=null;
 }
 // NEW-4, every other search: in the crypt `hide`, being heard and getting stuck never cut a search short.
 {const g=playTo('drain','hide');need(current()===g,'crypt hide');P.hidden=null;P.crouch=false;
  // the creature searches 10 m from the player with its back turned, the player sprints behind it for 0.5 s
  let spot=null;for(let k=0;k<24&&!spot;k++){const a=k*Math.PI/12,x=P.pos.x+Math.cos(a)*10,z=P.pos.z+Math.sin(a)*10;if(walls[cellIndex(x,z)]||!reached[cellIndex(x,z)]||blocked(P.pos.x,P.pos.z,x,z))continue;spot={x,z}}
  need(spot,'a clear spot 10 m off in the crypt');
  Object.assign(C,{state:'search',search:30,aware:0,check:null,wait:0,y:0,fly:false,grace:0,stuck:0});C.g.visible=true;C.pos.set(spot.x,0,spot.z);C.tgt.copy(C.pos);
  const back=Math.atan2(spot.x-P.pos.x,spot.z-P.pos.z);
  let low=Infinity;const before=C.search;P.yaw=back+Math.PI/2;press('KeyW');press('ShiftLeft');
  for(let n=0;n<15;n++){C.yaw=Math.atan2(C.pos.x-P.pos.x,C.pos.z-P.pos.z);tick();low=Math.min(low,C.search+(n+1)/30)}
  release('KeyW');release('ShiftLeft');
  check(C.state==='search'&&low>=before-1e-6,'NEW-4-a-heard-sprint-never-shortens-a-search','search '+before.toFixed(2)+' s before, never below that less the time passed (lowest '+low.toFixed(2)+'), state '+C.state+', '+(C.last.distanceTo(P.pos)<2?'it heard the sprint':'it did not hear the sprint'));
  // forced stuck: one frame its step is undone, with the stuck clock already past 1.3 s
  const real=collide,s0=C.search,at=C.pos.clone();C.stuck=1.4;C.tgt.set(C.pos.x+8,0,C.pos.z);
  collide=function(p,r){if(r===.45)p.copy(at);return real.apply(this,arguments)};tick();collide=real;
  check(C.state==='search'&&C.search>=s0-1/30-1e-6,'NEW-4-b-getting-stuck-never-shortens-a-search','search '+s0.toFixed(2)+' -> '+C.search.toFixed(2)+' s, stuck '+C.stuck.toFixed(2)+', state '+C.state)}
}catch(e){lines.push('PROBE ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
