// Exercise the porch chair and a shared drum asset without changing the live scene.
{
 const original=THREE.GLTFLoader.prototype.load,requests={},scene=new THREE.Group(),cols=[];
 THREE.GLTFLoader.prototype.load=function(url,ok,progress,fail){
  const n=requests[url]=(requests[url]||0)+1;
  if(url.endsWith('/barrel.glb')||url.endsWith('/rocker.glb')&&n===1){fail?.(Error('503'));return}
  const mesh=new THREE.Mesh(undefined,new THREE.MeshStandardMaterial());mesh.name=url;ok({scene:mesh,scenes:[mesh]});
 };
 buildProps({scene,cols});
 setTimeout(()=>{
  THREE.GLTFLoader.prototype.load=original;
  const pre=document.createElement('pre');
  const check=(ok,label)=>pre.textContent+=(ok?'PASS ':'FAIL ')+label+'\n';
  check(requests['assets/rocker.glb']===2&&scene.getObjectByName('assets/rocker.glb'),'Chair appears after a transient download error');
  check(requests['assets/barrel.glb']===2,'Repeated drums share one retry');
  check(cols.every(c=>scene.children.some(g=>g.position.x>=c.x0&&g.position.x<=c.x1&&g.position.z>=c.z0&&g.position.z<=c.z1&&g.getObjectByProperty('isMesh',true))),'Every blocking prop has a visible model after persistent failure');
  check(requests['assets/crate.glb']===1,'Successful crate load stays shared');
  document.body.replaceChildren(pre);
 },0);
}
