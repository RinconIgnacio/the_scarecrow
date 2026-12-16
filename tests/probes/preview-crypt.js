{
 const z=zones.crypt,lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const jacket=z.items.find(i=>i.id==='jacket').mesh;
 const stitch=jacket.getObjectByName('stitch'),wake=z.group.getObjectByName('wake');
 check(stitch&&z.stitch?.distanceTo(stitch.getWorldPosition(new THREE.Vector3()))<.001,'recording target lies on the sewn pocket');
 if(stitch){
  const sample=film=>{z.update(.016,.22,camera.position,film);return stitch.material.emissiveIntensity};
  const idle=sample(false);
  check(sample(true)>idle+.5&&sample(false)===idle,'the thread catches the recording light then goes dull');
 }
 check(wake&&z.surfaceAt(wake.position.x,wake.position.z)==='water','the sound from below disturbs a puddle');
 if(wake){
  const rings=t=>{z.update(.016,t,camera.position);return wake.children.filter(r=>r.visible).length};
  check(rings(.18)===1&&rings(.42)===2&&rings(1.19)===0&&rings(1.27)===1&&rings(3)===0,'two quick taps, silence, then one answer');
 }
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
