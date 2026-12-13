// Play test 2, item 8: the chapter 6 intro films the sheriff's cruiser. It first waited where the road leaves the farm,
// behind the edge fence; it is now staged on the station street (story.js `stage`), where the station parks Reyes'
// cruiser. For each cruiser shot at its start, middle and end, rays from the camera to the car's middle, near its roof
// and low on its body must reach the car before any solid thing (transparent rain, mist and halos let light through;
// Reyes, standing at the car, counts as the car).
// Before the first fix: 5 of 6 FAIL, the fence in the way.
// Run: tests/probe.sh world-P2-8-cruiser-in-view
{
const lines=[];(async()=>{
const check=(ok,name,val)=>lines.push((ok?'PASS ':'FAIL ')+name+' :: '+val);
try{
 window.requestAnimationFrame=()=>{};clock.getDelta=()=>1/30;
 document.querySelector('[data-lang=es]').click();
 $('start').classList.add('hide');S.started=S.running=true;
 play('cruiser',()=>{});
 if(Z.id!=='station')throw Error('probe setup: the cruiser intro did not stage in the station');
 const shown=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};// the hidden farm's meshes still answer rays
 const car=Z.cruiser,ray=Object.assign(new THREE.Raycaster(),{camera}),of=o=>{for(;o;o=o.parent)if(o===car||o===story.reyes)return true;return false};
 car.updateMatrixWorld(true);
 const box=new THREE.Box3();car.traverse(o=>{const d=o.isMesh&&new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());if(d&&!o.material.transparent&&d.x*d.z>.01)box.expandByObject(o)});/* not the whip antenna */const mid=box.getCenter(new THREE.Vector3());
 const marks={body:mid.clone(),roof:new THREE.Vector3(mid.x,box.max.y-.15,mid.z),low:new THREE.Vector3(mid.x,box.min.y+.3,mid.z)};
 STORY.scenes.cruiser.forEach((shot,n)=>{for(const k of [0,.5,1]){
  const eye=new THREE.Vector3().lerpVectors(V3(shot.from),V3(shot.to),k),blocked=[];
  for(const [name,p] of Object.entries(marks)){
   ray.set(eye,p.clone().sub(eye).normalize());ray.far=eye.distanceTo(p)+1;
   const hit=ray.intersectObjects(scene.children,true).find(h=>shown(h.object)&&!h.object.isSprite&&!h.object.material?.transparent);
   if(!hit||!of(hit.object))blocked.push(name+' by '+(hit?(hit.object.name||hit.object.geometry?.type||'?')+' at '+hit.distance.toFixed(1)+' m':'nothing'));
  }
  check(!blocked.length,`cruiser shot ${n+1} at ${k*100}%: the camera sees the car's body, roof and lower body`,`eye ${eye.toArray().map(v=>v.toFixed(1))}; ${blocked.join(', ')||'all clear'}`);
 }});
}catch(e){lines.push('ERROR '+e.message)}
document.body.replaceChildren(Object.assign(document.createElement('pre'),{textContent:lines.join('\n')}));
})();
}
