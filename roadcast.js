// Shared joint layout for Nico and the pump operator. +Z is forward.
function roadActor(parts,operator=false){
 const T=THREE;
 const group=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
 const root=new T.Group(),torso=group(root,0,.92,0),head=group(torso,0,.68,0);
 const part=name=>parts.getObjectByName(name).clone();
 const arms=[],legs=[],elbows=[];
 torso.add(part('jacket'),part('seams'),part('gussets'));
 head.add(part(operator?'deputy':'head'),part('mouth'),part('lashes'));
 if(!operator)head.add(part('baseball'));
 for(const side of [-1,1]){
  const arm=group(torso,side*.222,.58,0);arm.scale.x=side;
  arm.add(part('sleeve'));
  const bend=group(arm,.03,-.29,.02),hand=part('hand');
  bend.add(part('forearm'),hand);hand.scale.x=-1;hand.position.set(.025,-.33,.025);
  const leg=group(root,.1*side,.94,0);leg.add(part(side<0?'legL':'legR'));
  arms.push(arm);elbows.push(bend);legs.push(leg)
 }
 root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.material.name==='Hair')o.material.alphaTest=.32}});
 return {root,torso,head,arms,elbows,legs}
}

function roadThreat(scene,models,pose,land){
 const T=THREE,rival=new T.Group(),truck=models.blacktruck;
 truck.rotation.y=Math.PI;rival.add(truck);scene.add(rival);
 truck.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.material.color.multiplyScalar(.39)}});
 // The tow body and its tyres share an atlas. Measure in chassis space.
 const wheelMesh=truck.getObjectByName('Mesh');
 rival.updateMatrixWorld(true);
 const frame=wheelMesh.matrixWorld;
 const wheels=splitRoadMesh(wheelMesh,v=>{
  v.applyMatrix4(frame);
  const rear=v.z>0;
  const radius=Math.hypot(v.y-.43,v.z-(rear?1.42:-1.83));
  return Math.abs(v.x)>.61&&radius<.432?1+(v.x>0?1:0)+(rear?2:0):0
 }).map((tire,i)=>{
  const axle=new T.Group();
  axle.position.set(i%2?.83:-.83,.43,i<2?-1.83:1.42);
  frame.decompose(tire.position,tire.quaternion,tire.scale);
  tire.position.sub(axle.position);tire.castShadow=tire.receiveShadow=true;
  axle.add(tire);rival.add(axle);return axle
 });
 const shadow=new T.Mesh(new T.PlaneGeometry(3.9,7.8),land.shadow);
 shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 const bulb=new T.MeshBasicMaterial({color:0xffdf93});
 for(const side of [-1,1]){
  const lamp=new T.Mesh(new T.CircleGeometry(.113,20),bulb);
  lamp.position.set(side*.73,.98,-2.64);lamp.rotation.y=Math.PI;rival.add(lamp)
 }
 const nico=roadActor(models['double-face']);pose.cab.add(nico.root);
 nico.root.position.set(.462,-1.60,.26);nico.root.rotation.y=Math.PI+.32;nico.root.scale.setScalar(.9);
 for(const l of nico.legs)l.rotation.x=-1.5;
 for(const a of nico.arms)a.rotation.x=-.25;
 for(const e of nico.elbows)e.rotation.x=-1.15;
 const belt=new T.Mesh(new T.BoxGeometry(.054,.795,.016),new T.MeshLambertMaterial({color:0x090807}));
 belt.position.set(.02,.30,.187);belt.rotation.z=.56;nico.torso.add(belt);
 const pos=pose.pickup.geometry.attributes.position,base=pos.array.slice();
 const shards=[],cracks=new T.Group();pose.cab.add(cracks);
 const chip=new T.BoxGeometry(.052,.028,.011),metal=new T.MeshLambertMaterial({color:0x71645b});
 for(let i=0;i<22;i++){const m=new T.Mesh(chip,metal);m.visible=false;shards.push(m);scene.add(m)}
 const crackMaterial=new T.LineBasicMaterial({color:0xe3f4ee,transparent:true,opacity:.63});
 let last=null;
 function reset(){
  pos.array.set(base);pos.needsUpdate=true;last=null;
  for(const l of cracks.children)l.geometry.dispose();cracks.clear();
  shards.forEach(m=>m.visible=false)
 }
 function impact(hit,p){
  last=hit;
  const dx=hit.x-p.x,ds=hit.s-p.s;
  const x=dx*Math.cos(p.yaw)-ds*Math.sin(p.yaw),z=-ds*Math.cos(p.yaw)-dx*Math.sin(p.yaw);
  for(let i=0;i<pos.count;i++){
   const dist=Math.hypot(-pos.getX(i)*2.7-x,pos.getY(i)*2.7+.14,-pos.getZ(i)*2.7-z);
   const dent=Math.min(.13,hit.dv*.018)*Math.max(0,1-dist/1.64)**2;
   pos.setXYZ(i,pos.getX(i)+hit.side*dent,pos.getY(i)+dent*.29,pos.getZ(i)-hit.front*dent)
  }
  pos.needsUpdate=true;
  if(hit.dv<3.5||cracks.children.length>=3)return;
  const segments=[];
  for(let i=0;i<14;i++){
   const a=i*2.4;let x=hit.side>0?.57:-.68,y=.13;
   for(let j=0;j<6;j++){
    segments.push(x,y,-.58);
    x+=.035*Math.cos(a+.31*Math.sin(j));y+=.018*Math.sin(a+.33*Math.cos(j));segments.push(x,y,-.58)
   }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(segments,3));
  cracks.add(new T.LineSegments(geom,crackMaterial))
 }
 function update(p,q,steady){
  const gap=p.s-q.s;
  rival.visible=shadow.visible=Math.abs(gap)<119;
  rival.position.set(q.x,q.y,-q.s);rival.rotation.set(q.pitch,-q.yaw,q.roll,'YXZ');
  shadow.position.set(q.x,q.y+.049,-q.s);
  shadow.rotation.set(-Math.PI/2+q.pitch,-q.yaw,0,'YXZ');
  wheels.forEach((wheel,i)=>wheel.rotation.set(-q.wheel,i<2?-q.steer:0,0,'YXZ'));
  const near=Math.max(0,1-Math.abs(gap)/26);
  const lean=steady?0:p.kick;
  nico.torso.rotation.set(.06+Math.sin(p.time*2.2)*.009+(steady?0:p.knock*2),near*.47,lean*2.4);
  nico.head.rotation.set(-.11+Math.sin(p.time)*.025,.37+near*.69,lean);
  if(last)shards.forEach((m,i)=>{
   const t=p.time-last.time;
   m.visible=t<.72&&i<last.dv*5;
   if(m.visible){
    m.position.set(last.x+t*Math.cos(i*2.4)*4,p.y+1+t*(i%5)-9*t*t,-last.s+t*Math.sin(i)*6);
    m.rotation.set(i+t*12,i-t*6,t*4);if(m.position.y<p.y)m.visible=false
   }
  })
 }
 return {reset,impact,update,rival,shadow,nico}
}
