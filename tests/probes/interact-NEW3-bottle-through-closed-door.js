// NEW-3: a closed door does not stop a thrown bottle, at any frame rate.
// updateThrows (game.js:638) tests bottles against `cols` only; door leaves live in doors.js and are never in
// `cols` (the player and the creature are stopped by doors.collide / doors.blocks instead). So this is a
// different cause from finding 9's frame-step tunnelling: a swept test against `cols` would not fix it.
// The probe throws with real G at each closed farm door from outside, at 30, 60 and 144 fps, and the same
// throws at the open door as a control. Assertions state what the game SHOULD do.
{
const lines=[];const log=t=>lines.push(t);
const T=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
let DT=1/30;
window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>DT;
const tick=(n=1)=>{while(n--)frame()};
const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
const skipScenes=()=>{for(let n=0;cut&&n<20;n++)key('keydown','Space')};
const f=(n,d=2)=>Number(n).toFixed(d);
function throwFrom(px,pz,yaw,pitch){
 P.hidden=null;P.crouch=false;P.pos.set(px,0,pz);collide(P.pos,.35);
 if(Math.hypot(P.pos.x-px,P.pos.z-pz)>1e-4)return null;
 P.yaw=yaw;P.pitch=pitch;
 Object.assign(C,{state:'roam',wait:1e9,flyT:1e9,fly:false,y:0,aware:0,lures:0,check:null,approach:null,stuck:0});
 C.g.visible=true;C.pos.set(px-Math.cos(yaw)*20,0,pz+Math.sin(yaw)*20);C.tgt.copy(C.pos);C.yaw=Math.atan2(-Math.cos(yaw),Math.sin(yaw));
 tick(2);if(C.state!=='roam')throw Error('creature left roam before the throw: '+C.state);
 for(const b of thrown)scene.remove(b.mesh);thrown.length=0;P.bottles=1;updObj();
 key('keydown','KeyG');key('keyup','KeyG');const b=thrown[0];if(!b)throw Error('G did not throw');
 for(let n=0;n<3000&&thrown.includes(b);n++)tick();
 if(thrown.includes(b))throw Error('bottle never broke');if(P.dead)throw Error('player died');
 return {end:b.mesh.position.clone(),lured:C.state==='search',tgt:C.tgt.clone()}
}
try{
 $('start').classList.add('hide');$('hud').hidden=false;S.started=S.running=true;
 document.querySelector('[data-lang=es]').click();
 P.tapes=[];startChapter(chapterIndex('harvest'));skipScenes();
 const full=doors.entries.filter(d=>!d.low);
 log(`farm: ${doors.entries.length} doors (${full.length} full height); colliders in cols: ${cols.length}; a door leaf is in cols: ${cols.some(c=>full.some(d=>c.x0<d.x&&c.x1>d.x&&c.z0<d.z&&c.z1>d.z))}`);
 for(const d of full){
  // which side is outside: the side with no building footprint
  const out=bAt(new THREE.Vector3(d.x,0,d.z+1.5))?-1:1,name=(bAt(new THREE.Vector3(d.x,0,d.z-out*1.5))?.name||'?')+' front door';
  const yaw=out>0?0:Math.PI;                                              // looking from outside toward the door
  for(const state of ['closed','open']){
   if(d.open!==(state==='open')){P.pos.set(d.x,0,d.z+out*6);doors.toggle(d,P,false);DT=1/30;tick(90)}
   if(d.open!==(state==='open'))throw Error('could not set the door '+state);
   const seeThrough=!blocked(d.x,d.z+out*1.5,d.x,d.z-out*1.5);
   for(const [dt,label] of [[1/30,'30 fps'],[1/60,'60 fps'],[1/144,'144 fps']]){
    DT=dt;let n=0,through=0,lured=0,deep=[];
    for(const dist of [.5,1,1.5,2,3,4,5,6])for(const pitch of [0,.1]){
     const r=throwFrom(d.x,d.z+out*dist,yaw,pitch);if(!r)continue;n++;
     const past=(d.z-r.end.z)*out;                                         // metres beyond the door plane, inside
     if(past>.2){through++;deep.push(past);if(r.lured&&Math.hypot(r.tgt.x-r.end.x,r.tgt.z-r.end.z)<.01)lured++}
    }
    const val=`${through} of ${n} ended inside, ${deep.length?f(Math.min(...deep),1)+'–'+f(Math.max(...deep),1)+' m past the door':'-'}; lure sent the creature to that point in ${lured}; the game's own line-of-sight test across the door says ${seeThrough?'clear':'blocked'}`;
    if(state==='closed')T(through===0,`${name}, closed, ${label}: a bottle thrown at it breaks on the door`,val);
    else T(through>0,`${name}, open, ${label} (control): a bottle thrown through the doorway goes in`,val);
   }
  }
 }
}catch(e){log('PROBE ERROR '+e.stack)}
S.running=false;
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
