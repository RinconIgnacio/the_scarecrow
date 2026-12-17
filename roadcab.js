 // Split the indexed triangles once. All parts retain their atlas, UVs and normals.
 function splitRoadMesh(m,part){
  const T=THREE;
  const geom=m.geometry,idx=geom.index.array,pos=geom.attributes.position,sets=[[]];
  const a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<idx.length;i+=3){
   a.set(0,0,0);for(let j=0;j<3;j++)a.add(b.fromBufferAttribute(pos,idx[i+j]));
   const n=part(a.multiplyScalar(1/3));
   (sets[n]??=[]).push(idx[i],idx[i+1],idx[i+2])
  }
  geom.setIndex(sets[0]);
  return sets.slice(1).map(indices=>{const g=geom.clone();g.setIndex(indices);return new T.Mesh(g,m.material)})
 }

function roadCab(scene,camera,renderer,models,land,compact){
 const T=THREE,{PI,abs,sin,cos}=Math;
 const group=parent=>{const a=new T.Group();parent.add(a);return a};
 const car=group(scene),cab=group(car),body=group(car),wheels=[];
 const mesh=(parent,shape,mat,x,y,z)=>{
  const m=new T.Mesh(shape,mat);parent.add(m);m.position.set(x,y,z);return m
 };
 const contact=mesh(scene,new T.PlaneGeometry(3.8,7.6),land.shadow,0,0,0);
 contact.rotation.order='YXZ';
 const inside=models.farm_pickup_cab;
 inside.rotation.y=PI;cab.add(inside);inside.getObjectByName('Rain').visible=false;
 const shell=inside.getObjectByName('farm_pickup_cab');
 const exterior=models.pickup;exterior.scale.setScalar(2.7);exterior.rotation.y=PI;
 exterior.position.y=1.256;body.add(exterior);
 shell.material.color.multiplyScalar(.44);
 // The dark footwell and lower dash close the gap below the instrument panel.
 const vinyl=new T.MeshLambertMaterial({color:0x080808});
 mesh(cab,new T.BoxGeometry(1.84,.67,.31),vinyl,0,-.65,-.665);
 mesh(cab,new T.BoxGeometry(1.91,.08,1.94),vinyl,0,-.74,-.05);
 mesh(cab,new T.BoxGeometry(1.89,1.5,.09),vinyl,0,-.35,.68);
 const pickup=exterior.getObjectByName('Mesh');
 const [steering]=splitRoadMesh(shell,v=>+(v.x>.25&&v.x<.70&&v.y>-.49&&v.y<-.07&&v.z>.33&&v.z<.52));
 const hub=group(cab);hub.position.set(-.478,-.277,-.426);hub.rotation.x=-.385;
 const rim=group(hub);rim.add(steering);
 steering.rotation.set(.385,PI,0,'XYZ');
 steering.position.copy(hub.position).negate().applyAxisAngle(new T.Vector3(1,0,0),.385);
 const tires=splitRoadMesh(pickup,v=>{
  const x=-v.x*2.7,z=-v.z*2.7,y=v.y*2.7+1.256;
  return abs(x)>.65&&Math.hypot(y-.453,z-(z<0?-1.62:1.43))<.448?1+(x>0?1:0)+(z>0?2:0):0
 });
 // The sealed exterior has no inner tyre walls. Close the section with a rounded tread.
 const tireProfile=[[.216,-.15],[.359,-.174],[.432,-.151],[.455,-.111],[.46,.11],[.431,.151],[.36,.174],[.216,.15]];
 const tread=new T.LatheGeometry(tireProfile.map(([x,y])=>new T.Vector2(x,y)),56);
 tread.rotateZ(PI/2);
 const rubber=new T.MeshStandardMaterial({color:0x10100e,roughness:.96,side:T.DoubleSide});
 tires.forEach((m,i)=>{
  const axle=group(body);axle.position.set(i%2?.88:-.88,.453,i<2?-1.62:1.43);
  axle.add(m);m.scale.setScalar(2.7);m.rotation.y=PI;m.position.copy(axle.position).negate();m.position.y+=1.256;
  mesh(axle,tread,rubber,0,0,0);
  wheels.push(axle)
 });
 body.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
 const dash=new T.PointLight(0xffdda4,.12,2.1);dash.position.set(-.2,.19,-.14);cab.add(dash);
 const grips=[];
 const fabric=new T.MeshStandardMaterial({color:0x0c1218,roughness:.91,side:T.DoubleSide});
 for(const side of [-1,1]){
  const code=side<0?'L':'R',arm=models.hands.getObjectByName('Arm'+code);
  arm.add(models.hands.getObjectByName('Hand'+code));
  arm.traverse(o=>{
   if(o.isMesh){o.frustumCulled=false;o.material=new T.MeshPhongMaterial({color:0xb78776,vertexColors:true,skinning:true,side:T.DoubleSide,shininess:10})}
  });
  for(const name of ['f_index','f_middle','f_ring','f_pinky','thumb']){
   const [base,mid,tip]=[1,2,3].map(n=>arm.getObjectByName(code+'_'+name+'0'+n));
   if(name==='thumb'){
    base.rotation.set(-.38,-side*.32,side*.51);mid.rotation.set(-.36,-side*.3,0);tip.rotation.x=-.5
   }else{base.rotation.x=-.96;mid.rotation.x=-1.26;tip.rotation.x=-.67}
  }
  arm.position.set(side*.228,.052,.066);arm.rotation.set(.46,-side*.08,-side*1.36,'YXZ');
  rim.add(arm);
  const shape=new T.CylinderGeometry(.05,.083,1,24,32,true),pos=shape.attributes.position;
  for(let i=0;i<pos.count;i++){
   const f=1+.055*sin(51*pos.getY(i)+pos.getX(i)*20)+.036*cos(pos.getZ(i)*94);
   pos.setXYZ(i,pos.getX(i)*f,pos.getY(i),pos.getZ(i)*f)
  }
  shape.computeVertexNormals();
  const sleeve=mesh(cab,shape,fabric,0,0,0);
  const cuff=mesh(cab,new T.CylinderGeometry(.052,.053,.048,20),fabric,0,0,0);
  grips.push({cuff,arm,sleeve,elbow:new T.Vector3(-.47+side*.275,-.45,.11)})
 }
 // Instrument needle and odometer sit on the existing instrument panel.
 const dial=document.createElement('canvas');dial.width=dial.height=256;
 const g=dial.getContext('2d'),map=new T.CanvasTexture(dial);map.encoding=T.sRGBEncoding;
 const speedo=mesh(cab,new T.CircleGeometry(.071,48),new T.MeshBasicMaterial({map}),-.478,-.20,-.573);
 speedo.rotation.x=0;
 let last=-1;
 function speed(kmh){
  if(kmh===last)return;last=kmh;
  g.fillStyle='#151819';g.fillRect(0,0,256,256);g.save();g.translate(128,128);
  g.textAlign='center';g.fillStyle='#eee5c8';g.font='bold 19px monospace';
  for(let i=0;i<=32;i++){
   const a=2.39+i*.145;g.save();g.rotate(a);g.fillRect(101,-1,i%4?7:15,3);g.restore();
   if(i%4===0)g.fillText(i*5,cos(a)*82,sin(a)*82+6)
  }
  g.font='15px monospace';g.fillText('km/h',0,43);
  g.font='bold 27px monospace';g.fillText(kmh,0,78);
  g.rotate(2.39+kmh*.029);g.fillStyle='#ff6535';g.fillRect(-17,-3,116,6);g.restore();map.needsUpdate=true
 }
 const reflection=new T.WebGLRenderTarget(compact?256:512,compact?80:160);
 const rear=new T.PerspectiveCamera(23,3.2,.3,1200);
 const mirror=mesh(cab,new T.PlaneGeometry(.214,.069),new T.MeshBasicMaterial({map:reflection.texture}),.0,.17,-.623);
 const glass=mirror.geometry.attributes.uv;
 for(let i=0;i<4;i++)glass.setX(i,1-glass.getX(i));
 const sideMirror=mesh(cab,new T.PlaneGeometry(.155,.202),mirror.material,-1.02,.018,-.564);
 const crop=sideMirror.geometry.attributes.uv;
 for(let i=0;i<4;i++)crop.setX(i,.84-.244*crop.getX(i));
 // Shoulder belt at the left pillar and ribbed cuffs in the driver's peripheral view.
 const belt=mesh(cab,new T.BoxGeometry(.054,.85,.018),fabric,-.755,-.21,.046);
 belt.rotation.z=-.33;
 const wrist=new T.Vector3(),up=new T.Vector3(0,1,0);
 let mirrorTime=-1;
 function pose(p,look,steady,view){
  const ext=view!==0;
  car.position.set(p.x,p.y,-p.s);car.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ');
  body.visible=ext;cab.visible=!ext;cab.position.set(0,1.77,-.35);
  contact.position.set(p.x,Route.ground(p.s,p.x-Route.x(p.s))+.038,-p.s);
  contact.rotation.set(-PI/2+Math.atan((Route.y(p.s+1)-Route.y(p.s-1))/2),-p.yaw,0);
  rim.rotation.z=-p.steer*3.15;
  car.updateMatrixWorld(true);
  if(ext){
   for(let i=0;i<4;i++){
    const axle=wheels[i],pt=axle.position;
    const s=p.s-pt.z*cos(p.yaw)-pt.x*sin(p.yaw);
    const d=p.x+pt.x*cos(p.yaw)-pt.z*sin(p.yaw)-Route.x(s);
    const travel=Route.ground(s,d)-p.y+pt.z*p.pitch-pt.x*p.roll;
    pt.y=.456+Route.clamp(travel,-.17,.17);
    axle.rotation.set(-p.wheel,i<2?-p.steer:0,0,'YXZ')
   }
   if(view===3){
    camera.position.set(4.4,1.33,1.75).applyAxisAngle(up,-p.yaw+look.yaw).add(car.position);
    camera.lookAt(p.x-20,p.y+3.7,-p.s-37);return
   }
   const side=view===2?1:-1;
   camera.position.set(side*4.55,view===2?1.55:2.28,view===2?-7.9:7.3);
   camera.position.applyAxisAngle(up,-p.yaw+look.yaw).add(car.position);
   camera.lookAt(p.x,p.y+1.23,-p.s+(view===2?2:-2));return
  }
  speed(Math.round(p.speed*3.6));
  for(const {sleeve,cuff,arm,elbow} of grips){
   wrist.set(0,0,.025);arm.localToWorld(wrist);cab.worldToLocal(wrist);
   sleeve.scale.y=wrist.distanceTo(elbow)+.025;sleeve.position.lerpVectors(wrist,elbow,.5);
   cuff.position.lerpVectors(wrist,elbow,.09);
   sleeve.quaternion.setFromUnitVectors(up,wrist.sub(elbow).normalize());cuff.quaternion.copy(sleeve.quaternion)
  }
  const motion=steady?0:1;
  camera.position.set(-.441-motion*(.003*p.lateral-(p.kick||0)),-.009+motion*.0011*sin(p.time*41),.134+motion*(.003*p.acc+(p.knock||0)));
  cab.localToWorld(camera.position);
  camera.rotation.set(-.058+look.pitch,look.yaw,0,'YXZ');camera.quaternion.premultiply(car.quaternion);
  if(p.time<mirrorTime||p.time-mirrorTime>(compact?.125:.067)){
   mirrorTime=p.time;rear.position.set(0,1.89,.48);car.localToWorld(rear.position);
   rear.rotation.set(-.07,PI,0,'YXZ');rear.quaternion.premultiply(car.quaternion);
   cab.visible=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(reflection);
   renderer.render(scene,rear);renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=true;cab.visible=true
  }
 }
 return Object.assign(pose,{body,cab,car,pickup,contact})
}
