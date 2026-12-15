// Mill routes, sight lines, hiding near the relay, blackout and both rescue shutters.
{
 const lines=[],check=(ok,title)=>lines.push((ok?'PASS ':'FAIL ')+title);
 const z=zones.mill;
 check(z?.group.name==='mill','the real mill built');
 if(z?.group.name==='mill'){
  enterZone('mill');
  const clear=(x,z)=>!!reached[cellIndex(x,z)];
  check(clear(z.spawns.start.x,z.spawns.start.z),'hunter and player share one walkable floor');
  for(const [name,p] of Object.entries(z.points)){
   const x=p.x,s=p.z+1.25;
   check(clear(x,s)&&!blocked(x,s,p.x,p.z),'clear approach to '+name);
  }
  check(z.wards.length>=3&&z.wards.every(w=>clear(w.front.x,w.front.z)),'all locker exits reachable');
  check(z.wards.some(w=>Math.hypot(w.front.x-3.5,w.front.z+1)<7),'shelter within a short sprint of the relay');
  check(blocked(-8,-10,0,0)&&!blocked(0,13,0,-12),'machinery blocks sight from the side aisle but leaves the main aisle clear');
  const fan=z.group.getObjectByName('extractor'),handle=z.group.getObjectByName('mill-cutout');
  z.power(false);z.update(.25,1);
  const angle=fan.rotation.z;
  z.update(.25,1.25);
  check(handle.rotation.x>1.8&&fan.rotation.z<angle,'the lever falls and the fan coasts');
  z.update(3,4.25);const stopped=fan.rotation.z;z.update(.5,4.75);
  check(fan.rotation.z===stopped,'the mill stops after the power cut');
  z.reset();z.update(.1,5);
  check(!handle.rotation.x&&fan.rotation.z<stopped,'rewind restores power');
  const gate=side=>z.group.getObjectByName('gate-'+side).position.y;
  for(const side of ['left','right']){
   z.reset();z.power(false);z.open(side);z.update(.55,1);
   const partial=gate(side);z.update(.81,2);
   check(partial>0&&partial<2.3&&gate(side)>2.5&&gate(side==='left'?'right':'left')===0,side+' shutter lifts alone');
  }
  z.reset();z.update(.3,3);
  check(!gate('left')&&!gate('right'),'rewind closes both shutters');
  check(z.surfaceAt(0,6)==='water'&&z.surfaceAt(0,13)==='stone','wet footsteps follow the pools');
 }
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
