// Play test 2, item 8: the chapter 6 intro films the sheriff's cruiser waiting where the road leaves the farm
// (z -110), but the farm's edge fence (z -105.4) crossed the road, and its rails ran across the car in both shots,
// with a tree of the edge belt growing out of the road behind it. The road now passes the fence through a gateway.
// For each cruiser shot at its start, middle and end, rays from the camera to the car's middle, near its roof and
// low on its body must reach the car before any solid thing (transparent rain, mist and halos let light through).
// Before the fix: 5 of 6 FAIL, the fence in the way.
// Run: tests/probe.sh world-P2-8-cruiser-in-view
{
const lines=[];(async()=>{
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
try{
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>1/30;
 document.querySelector('[data-lang=es]').click();
 $('start').classList.add('hide');S.started=S.running=true;
 play('cruiser',()=>{});
 const model=()=>{let ok=false;story.cruiser.traverse(o=>{if(o.isMesh&&!o.material.transparent)ok=true});return ok};
 for(let n=0;!model()&&n<120;n++)await new Promise(r=>setTimeout(r,250));
 if(!model())throw Error('probe setup: the cruiser model did not load in 30 s');
 const car=story.cruiser,ray=Object.assign(new THREE.Raycaster(),{camera}),of=o=>{for(;o;o=o.parent)if(o===car)return true;return false};
 car.updateMatrixWorld(true);
 const box=new THREE.Box3();car.traverse(o=>{if(o.isMesh&&!o.material.transparent)box.expandByObject(o)});const mid=box.getCenter(new THREE.Vector3());
 const marks={body:mid.clone(),roof:new THREE.Vector3(mid.x,box.max.y-.25,mid.z),low:new THREE.Vector3(mid.x,box.min.y+.3,mid.z)};
 STORY.scenes.cruiser.forEach((shot,n)=>{for(const k of [0,.5,1]){
  const eye=new THREE.Vector3().lerpVectors(V3(shot.from),V3(shot.to),k),blocked=[];
  for(const [name,p] of Object.entries(marks)){
   ray.set(eye,p.clone().sub(eye).normalize());ray.far=eye.distanceTo(p)+1;
   const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.visible&&!h.object.isSprite&&!h.object.material?.transparent);
   if(!hit||!of(hit.object))blocked.push(name+' by '+(hit?(hit.object.name||hit.object.geometry?.type||'?')+' at '+hit.distance.toFixed(1)+' m':'nothing'));
  }
  check(!blocked.length,`cruiser shot ${n+1} at ${k*100}%: the camera sees the car's body, roof and lower body`,`eye ${eye.toArray().map(v=>v.toFixed(1))}; ${blocked.join(', ')||'all clear'}`);
 }});
}catch(e){lines.push('ERROR '+e.message)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
})();
}
