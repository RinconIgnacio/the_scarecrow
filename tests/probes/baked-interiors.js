{
 const pre=document.createElement('pre'),rows=[];
 const check=(ok,text)=>rows.push((ok?'PASS ':'FAIL ')+text);
 (async()=>{
  const maps={};
  for(const id of ['station','crypt','farm']){
   const parts=maps[id]=[];
   zones[id].group.traverse(o=>{if(o.material?.lightMap)parts.push(o)});
   check(parts.length>=({station:8,crypt:2,farm:3})[id],id+' mapped shells');
   check(parts.length&&parts.every(o=>{const uv=o.geometry.getAttribute('uv2');return uv?.count===o.geometry.getAttribute('position').count&&uv.array.every(x=>x>=0&&x<=1)}),id+' UV2 in bounds');
   const atlas=new Set(parts.map(o=>o.material.lightMap));
   check(atlas.size===1&&[...atlas][0].image?.width>=512,id+' shares one loaded light atlas');
  }
  const power=on=>{zones.station.setPower(on);return maps.station.every(o=>on?o.material.lightMapIntensity>0:o.material.lightMapIntensity===0)};
  check(maps.station.length&&power(false)&&power(true),'blackout cuts and restores baked tubes');
  pre.textContent=rows.join('\n');
 })().catch(e=>pre.textContent='FAIL '+e.stack).finally(()=>document.body.replaceChildren(pre));
}
