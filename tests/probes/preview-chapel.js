{
 const lines=[],check=(ok,label)=>lines.push((ok?'PASS ':'FAIL ')+label);
 const chapel=blds.find(b=>b.name==='capilla'),spire=scene.getObjectByName('chapel-spire');
 const bounds=new THREE.Box3();
 if(spire)bounds.setFromObject(spire);
 check(bounds.max.y>18&&bounds.max.y<20&&bounds.min.y>story.bell.position.y,
       'the steeple rises above the bell within the flight ceiling');
 const eye=new THREE.Vector3(roadX(-42),1.6,-42);
 const aim=new THREE.Vector3(chapel.cx,16,-62.6).sub(eye).normalize();
 check(spire&&new THREE.Raycaster(eye,aim).intersectObject(spire).length,
       'the spire has a solid profile from Route 9');
 check(story.drain.position.distanceTo(new THREE.Vector3(-8.3,0,-76))<.01&&
       wallFree(-7.7,-76,.35)&&wallFree(chapel.cx,-63,.35),
       'the drain approach and the chapel threshold stay clear');
 const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
