{
 const z=zones.diner,lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 (async()=>{
  try{
   check(z?.id==='diner'&&z.setRinging,'Last Light loaded');
   if(!z?.setRinging)return;
   const prop=id=>z.group.getObjectByName('diner_'+id);
   for(let i=0;i<150&&!prop('receiver');i++)await new Promise(r=>setTimeout(r,100));
   const handset=prop('receiver');
   check(handset&&prop('phone')&&prop('counter')&&prop('booth_0')&&prop('fuel')&&prop('recorder'),'phone, furniture, forecourt and pocket recorder streamed in');
   let triangles=0;
   z.group.traverse(o=>{
    if(o.isMesh)triangles+=(o.geometry.index||o.geometry.attributes.position).count/3*(o.isInstancedMesh?o.count:1);
   });
   check(triangles<60000,'diner budget, '+triangles+' triangles including the sky and all trim');
   check(z.lights.length<=(LOWGFX?2:8),'diner lighting stays within zone budget');
   enterZone('diner');
   for(const [name,p] of Object.entries({...z.spawns,...z.points})){
    const pos=new THREE.Vector3(p.x,0,p.z);
    collide(pos,.35);
    check(pos.distanceTo(new THREE.Vector3(p.x,0,p.z))<.001&&reached[cellIndex(p.x,p.z)],name+' is reachable from the center aisle');
   }
   if(handset){
    z.reset();const rest=handset.rotation.z;
    z.setRinging(true);z.update(.16,.16,camera.position);
    check(Math.abs(handset.rotation.z-rest)>.002,'the receiver rattles on the hook');
    z.setRinging(false);z.update(.2,.36,camera.position);
    check(handset.rotation.z===rest,'the receiver settles after answering');
    z.setRinging(true);z.update(.16,.52,camera.position);z.reset();
    check(handset.rotation.z===rest,'reset silences an unanswered call');
   }
  }catch(e){check(false,String(e))}
  finally{const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)}
 })()
}
