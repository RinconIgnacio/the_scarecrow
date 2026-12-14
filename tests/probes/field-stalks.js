{
 const pre=document.createElement('pre'),lines=[];
 (async()=>{
  const names=new Set();
  for(let i=0;i<75&&names.size<3;i++){
   for(let x=33;x<61;x+=9){
    camera.position.set(x,1.6,-46);updateCrops();
    zones.farm.group.traverse(o=>{
     if(!o.isInstancedMesh||!o.visible||!o.geometry.name.startsWith('farm_field_stalk_'))return;
     const a=o.geometry.attributes;
     if(a.uv&&a.color&&a.color.count===a.position.count&&o.material.vertexColors&&o.geometry.index.count<=426)names.add(o.geometry.name);
    });
   }
   if(names.size<3)await new Promise(r=>setTimeout(r,80));
  }
  lines.push((names.size===3?'PASS ':'FAIL ')+names.size+' instanced stalk variants with leaf UVs, tint and at most 142 triangles');
  pre.textContent=lines.join('\n');
 })().catch(e=>pre.textContent='FAIL '+e.stack).finally(()=>document.body.replaceChildren(pre));
}
