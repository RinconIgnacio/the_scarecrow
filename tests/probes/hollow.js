{
 const out=[],check=(pass,name)=>out.push((pass?'PASS ':'FAIL ')+name);
 check(typeof Hollow==='object','west creek and woodland route exist');
 if(typeof Hollow==='object'){
  const clear=(x,z,r)=>{const p=new THREE.Vector3(x,0,z);collide(p,r);return Math.hypot(x-p.x,z-p.z)<.001};
  const line=(a,b,r)=>Array.from({length:101},(_,i)=>a.map((v,j)=>v+(b[j]-v)*i/100)).every(([x,z])=>clear(x,z,r)&&!cornAt(x,z));
  for(const r of [.35,.45]){
   check(line([-43,30],[-70,30],r),'cross the bridge r='+r);
   check(line([-73,17],[-73,-2],r),'pass through the pump shed r='+r);
   check(!clear(-69.1,8,r)&&!clear(51,35,r),'shed wall and tractor are solid r='+r);
   check(Array.from({length:209},(_,i)=>i-104).every(z=>clear(roadX(z),z,r)),'follow Route 9 r='+r)
  }
  const sounds=[],step=(x,z,t)=>{
   camera.position.set(x,1.6,z);updateHollow(t,true,false,(...a)=>sounds.push(a),story.watcher)
  };
  step(-55,30,10);step(-56,30,10.2);
  check(sounds.length===3&&sounds.every(a=>a[0].startsWith('wood')&&a[5]>0),'three delayed steps per crossing');
  step(-73,19,13);
  check(story.watcher.visible&&sounds[3]?.[0]==='shut','sighting at the pump house');
  step(-73,15,15);
  check(!story.watcher.visible,'the figure leaves before the player enters');
  check(inter.some(o=>o.id==='registro'&&o.kind==='look'&&o.note),'read the pump log');
  C.pos.set(-32,0,30);C.y=16;C.fly=true;siegeStart();
  check(C.state==='siege'&&C.pos.equals(boards.puerta.out),'a flyby above the roof stays outside');
  check(Hollow.height(-55,30)>.2&&Hollow.height(Hollow.creek(14),14)<-.4,'deck rises above ford');
  check(Hollow.surface(-55,30)==='wood'&&Hollow.surface(Hollow.creek(14),14)==='water','wood and water footfalls');
  check(Hollow.trails.every(([x,z,a,b])=>!cornAt((x+a)/2,(z+b)/2)),'trail clears stealth and visible corn together');
  check(Math.max(...Array.from({length:140},(_,i)=>Math.abs(roadX(i-70))))>1,'road bends');
 }
 const pre=document.createElement('pre');pre.textContent=out.join('\n');document.body.replaceChildren(pre)
}
