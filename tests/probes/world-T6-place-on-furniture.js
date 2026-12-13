// T6 new probe: a player put down on top of furniture at ground level (a checkpoint, a landing) leaves it by its nearest
// side that is clear of walls, never through a wall, in one collide() call. Run: tests/probe.sh world-T6-place-on-furniture
{const L=[],T=(ok,n,v)=>L.push((ok?'PASS ':'FAIL ')+n+' :: '+v);try{
const R=.35,deep=(x,z)=>cols.filter(o=>!o.gap&&(x-clamp(x,o.x0,o.x1))**2+(z-clamp(z,o.z0,o.z1))**2<R*R-4e-3);
for(const id of ['farm','crypt','station']){enterZone(id);if(Z.farm)for(const d of doors.entries)d.open=true;
 let n=0;const bad=[];
 for(const c of cols.filter(c=>c.low)){
  for(const [fx,fz] of [[.5,.5],[.15,.5],[.85,.5],[.5,.15],[.5,.85]]){
   const x=c.x0+(c.x1-c.x0)*fx,z=c.z0+(c.z1-c.z0)*fz;
   if(deep(x,z).some(o=>!o.low))continue;// a body is never this close to a wall: walls push it off every frame, in the air too
   Object.assign(P,{altitude:0,airTime:0,crouch:false});P.pos.set(x,0,z);collide(P.pos,R);n++;
   const crossed=blocked(x,z,P.pos.x,P.pos.z),hit=deep(P.pos.x,P.pos.z).filter(o=>!o.low);
   if(crossed||hit.length)bad.push(`(${x.toFixed(2)},${z.toFixed(2)})->(${P.pos.x.toFixed(2)},${P.pos.z.toFixed(2)})${crossed?' through a wall':''}${hit.length?' inside a wall':''}`)
  }}
 T(!bad.length,`${id}: standing on furniture at ground level ends beside it, not in or through a wall`,`${bad.length} of ${n} spots on ${cols.filter(c=>c.low).length} low colliders; ${bad.slice(0,6).join('; ')}`)}
enterZone('farm');if(doors)doors.reset();
}catch(e){L.push('ERROR '+e.stack)}
const pre=document.createElement('pre');pre.textContent=L.join('\n');document.body.replaceChildren(pre)}
