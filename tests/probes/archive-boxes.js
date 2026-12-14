{
(async()=>{
 const pre=document.createElement('pre');
 try{
  for(let i=0;i<200&&!scene.getObjectByName('Archivo');i++)await new Promise(r=>setTimeout(r,50));
  const boxes=scene.getObjectByName('Archivo');
  const checks=[
   ['Archive boxes use one instanced batch',boxes?.isInstancedMesh && boxes.count===98],
   ['Archive boxes have a loaded diffuse atlas',boxes?.material.map?.image?.width===1024],
   ['Archive geometry stays at or below 36 triangles per box',boxes?.geometry.index?.count<=108]
  ];
  pre.textContent=checks.map(([label,ok])=>(ok?'PASS ':'FAIL ')+label).join('\n')+'\nBoxes '+boxes?.count;
 }catch(e){pre.textContent='FAIL '+e.stack}
 document.body.replaceChildren(pre);
})();
}
