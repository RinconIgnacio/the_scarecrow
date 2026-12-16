// Walk toward the actual viewfinder diamond. No teleports, clipping or
// direct goal completion between the ditch and the fall.
{
 const out=[],check=(ok,name)=>out.push((ok?'PASS ':'FAIL ')+name);
 const tick=(n=1)=>{while(n--)frame()};
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 try{
  encounters.tick=()=>{}; // random lethal detours have a separate probe
  newRun();startChapter(chapterIndex('chapel'),'start');while(cut)endCut();tick(6);
  check(trailPoint===signal.pos&&!trail.hidden&&guide.dataset.bearing.includes('15 m'),'first landmark in sight');
  cameraMode(false,false);tick();
  check(getComputedStyle($('obj')).display!=='none','directions with camera lowered');
  $('showObjectives').click();tick();check(trail.hidden,'objective setting hides diamond');$('showObjectives').click();
  cameraMode(true,false);
  const walk=()=>{
   const p=trailPoint;
   if(!p)throw Error('Missing target at '+current()?.id);
   P.yaw=Math.atan2(P.pos.x-p.x,P.pos.z-p.z);
   P.pitch=0;
   keys.KeyW=true;tick(3);keys.KeyW=false
  };
  for(let i=0;i<80&&focus!==signal;i++)walk();
  check(heardBox&&focus===signal,'knocks, then a prompt');
  use();tick(8);
  check(P.got.signal&&!signal.on&&current().id==='walkBack','answer leaves road open');
  const cp=cpSnap();cpRestore(cp);tick(8);
  check(P.got.signal&&!signal.on&&!signal.mesh.visible&&trailPoint!==signal.pos,'answer survives rewind');
  for(let i=0;i<90&&!echoes.roadFigure;i++)walk();
  if(echoes.roadFigure){
   const f=echoes.roadFigure;
   P.yaw=Math.atan2(P.pos.x-f.x,P.pos.z-f.z);
   cameraMode(true,true);tick(24);cameraMode(true,false);tick(6)
  }
  check(P.got.roadFilm&&!echoes.roadFigure,'film the moving figure');
  for(const goal of chap().goals){
   let prev='';
   for(let n=0;n<800&&current()===goal&&!P.dead&&!cut;n++){
    const p=trailPoint,key=[p?.x,p?.z].join(',');
    if(prev!==key){out.push(goal.id+' '+key+' '+guide.dataset.bearing);prev=key}
    if(focus&&((focus.pos===p&&focus!==signal)||(focus.kind==='door'&&!focus.open&&p.x===-14&&p.z===-63))){
     keys.KeyE=true;use();tick(P.busy?Math.ceil(P.busy.hold*30)+4:31);keys.KeyE=false;tick(6);
    }else walk()
   }
   check(P.done[goal.id]||cut?.name==='fall','walk to '+goal.id);
   if(current()===goal&&!cut){out.push('obstacles '+JSON.stringify(cols.filter(c=>c.x0<P.pos.x+1&&c.x1>P.pos.x-1&&c.z0<P.pos.z+1&&c.z1>P.pos.z-1).map(c=>[c.x0,c.x1,c.z0,c.z1])));out.push('stopped '+[P.pos.x,P.pos.z,focus?.id,focus?.kind,trailPoint?.x,trailPoint?.z,cut?.name]);break}
  }
  check(cut?.name==='fall','walk the chapter through to the fall')
 }catch(e){out.push('THROW '+e.stack)}
 const pre=document.createElement('pre');pre.textContent=out.join('\n');document.body.replaceChildren(pre)
}
