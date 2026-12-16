{
 const z=zones.crypt,cast=z.group.getObjectByName('crypt-cast');
 const lines=[],check=(ok,text)=>lines.push((ok?'PASS ':'FAIL ')+text);
 (async()=>{
  for(let i=0;i<200&&!cast?.children.length;i++)await new Promise(r=>setTimeout(r,50));
  const names=['West','East','North','Table','Wall'];
  const people=names.map(k=>cast?.getObjectByName(k));
  check(people.every(Boolean),'three shelves, one table and one seated adult');
  let triangles=0;
  people.forEach((person,i)=>{
   const textures=new Set();
   person?.traverse(o=>{
    if(o.material?.map)textures.add(o.material.map);
    if(o.isMesh)triangles+=(o.geometry.index||o.geometry.attributes.position).count/3
   });
   check(textures.size>=6,names[i]+' retains skin, face, hair and work clothes');
   if(i<3){
    const item=z.items.find(a=>a.id==='muneco'+(i+1));
    check(item?.label==='Revisar las pertenencias'&&person?.position.distanceTo(item.mesh.position)<.6,
     names[i]+' belongings are searchable at their original position')
   }
  });
  check(triangles>0&&triangles<51000,'mobile cast budget, '+triangles+' triangles before culling');
  const eye=new THREE.Vector3(23,1.62,-20);
  z.update(.016,.3,eye);
  check(cast?.visible&&people[3]?.visible&&people[4]?.visible,'the table and seated body are visible together');
  check(z.surfaceAt(27.26,-20.34)==='water','water under the seated body');
  z.update(.016,.3,new THREE.Vector3(0,1.62,0));
  check(cast&&!cast.visible,'the cast costs no draw calls in the drain');
  z.update(.016,.3,camera.position)
 })().catch(e=>lines.push('FAIL '+e)).finally(()=>{
  const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
 })
}
