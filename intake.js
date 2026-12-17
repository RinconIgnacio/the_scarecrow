// Everything at Intake 9B is in the pump house's own frame. +Z faces the road.
function intake(scene,camera,land,assets){
 const T=THREE,{sin,cos,PI,max,min}=Math,clamp=Route.clamp;
 const yard=new T.Group();yard.position.copy(land.pump.position);yard.quaternion.copy(land.pump.quaternion);scene.add(yard);yard.updateMatrixWorld();
 const local=(x,y,z)=>yard.localToWorld(new T.Vector3(x,y,z));
 const floor=(x,z)=>{const p=local(x,0,z);return Route.ground(-p.z,p.x-Route.x(-p.z))-yard.position.y};
 const grey=new T.MeshStandardMaterial({color:0x141310,roughness:.77});
 const metal=new T.MeshStandardMaterial({color:0x72624b,roughness:.55,metalness:.42});
 const enamel=new T.MeshStandardMaterial({color:0x82350e,roughness:.43});
 const lamp=new T.MeshBasicMaterial({color:0xff8b18});
 const add=(parent,geo,mat,x,y,z)=>{
  const o=new T.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);parent.add(o);return o
 };
 const box=(p,m,x,y,z,w,h,d)=>add(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const group=(parent,x,y,z)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
 const plank=assets.boards;plank.encoding=T.sRGBEncoding;
 const timber=new T.MeshLambertMaterial({map:plank,color:0x936f4f});
 const door=group(yard,-1.43,0,3.09);
 for(let i=0;i<8;i++)box(door,timber,.18+.355*i,1.52,0,.35,3.04,.085);
 for(const y of [.22,1.43,2.79])box(door,grey,1.42,y,.067,2.86,.082,.045);
 add(door,new T.TorusGeometry(.084,.016,8,20),metal,2.63,1.43,.14);
 const table=group(yard,2.48,floor(2.48,3.74),3.74);
 for(const side of [-1,1]){
  for(const z of [-.245,.245])box(table,timber,side*.63,.43,z,.106,.92,.106);
  box(table,timber,0,.85,side*.193,1.65,.11,.378)
 }
 const radio=group(table,-.13,1.087,0);radio.rotation.y=-.49;
 box(radio,enamel,0,0,0,.57,.369,.197);
 box(radio,grey,0,.004,.103,.525,.316,.014);
 for(let i=0;i<19;i++)box(radio,metal,-.233+i*.014,0,.119,.005,.247,.009);
 box(radio,lamp,.139,.078,.12,.192,.044,.012);
 for(let i=0;i<13;i++)box(radio,grey,.054+.014*i,.074,.128,.004,i%3?.011:.027,.004);
 for(const x of [.088,.19])add(radio,new T.CylinderGeometry(.041,.044,.039,20),metal,x,-.057,.136).rotation.x=PI/2;
 box(radio,grey,0,.28,0,.352,.045,.04);
 for(const x of [-.15,.15])box(radio,grey,x,.221,0,.032,.127,.035);
 add(radio,new T.CylinderGeometry(.004,.009,.78,8),metal,-.33,.536,0).rotation.z=.24;
 const light=new T.PointLight(0xff9638,1.13,2.7);light.position.set(0,.43,.36);radio.add(light);
 const crate=assets.crate;
 const bounds=new T.Box3().setFromObject(crate),sz=bounds.getSize(new T.Vector3());
 crate.scale.setScalar(.72/sz.y);crate.position.set(-4.95,floor(-4.95,1.55)-bounds.min.y*crate.scale.y,1.55);yard.add(crate);
 // A dry field with a gap around the operator's path.
 const stalks=new T.PlaneGeometry(1,1);stalks.translate(0,.5,0);
 const corn=new T.MeshBasicMaterial({map:assets.maize,side:T.DoubleSide,alphaTest:.44,color:0xb8a47c});
 const wind={value:0};
 corn.onBeforeCompile=s=>{
  s.uniforms.wind=wind;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  vec3 transformed=position;
  transformed.x+=.064*uv.y*uv.y*sin(wind*2.4+instanceMatrix[3].x+instanceMatrix[3].z*.62);`)
 };
 const field=new T.InstancedMesh(stalks,corn,960),tmp=new T.Object3D();yard.add(field);
 let seed=641;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<field.count;i++){
  const x=8.4+rand()*35,z=-11+rand()*17+sin(x*.9)*.84;
  tmp.position.set(x,floor(x,z)-.11,z);tmp.rotation.y=rand()*PI;
  tmp.scale.set(1.55+rand(),1.14+.68*rand(),1);tmp.updateMatrix();
  field.setMatrixAt(i,tmp.matrix);field.setColorAt(i,new T.Color().setScalar(.55+rand()*.54))
 }
 const weeds=new T.InstancedMesh(stalks,new T.MeshBasicMaterial({map:assets.meadow,alphaTest:.49,side:T.DoubleSide,color:0xb99362}),590);
 yard.add(weeds);
 for(let i=0;i<weeds.count;i++){
  const a=rand()*PI*2,r=4+rand()**2*13,x=cos(a)*r,z=sin(a)*r;
  const clearing=z>3&&z<14&&x>-3&&x<4;
  tmp.position.set(x,floor(x,z)-.11,z);tmp.rotation.y=rand()*PI;
  tmp.scale.set(1.3+rand()*.8,clearing?.14:.27+rand()*.63,1);tmp.updateMatrix();
  weeds.setMatrixAt(i,tmp.matrix);weeds.setColorAt(i,new T.Color().setScalar(.64+rand()*.56))
 }
 const worker=roadActor(assets['double-face'],true);yard.add(worker.root);
 const beast=assets.hunter;yard.add(beast);
 beast.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});
 for(const [suffix,k] of [['L',-1],['R',1]]){
  const w=beast.getObjectByName('Wing_'+suffix);
  w.scale.set(.1036,.1092,1);w.rotation.set(0,k*1.28,-k*.98,'YXZ');
  beast.getObjectByName('UpperArm_'+suffix).rotation.z=-k*.291
 }
 const skull=beast.getObjectByName('Head'),coat=beast.getObjectByName('Duster');
 function hunter(x,z,time,angle){
  beast.position.set(x,floor(x,z),z);beast.rotation.y=angle;
  skull.rotation.y=sin(time*.46)*.21;skull.rotation.z=.14;
  coat.rotation.x=.054*sin(time*1.86);
  beast.getObjectByName('Spine').rotation.x=.08+.009*sin(time*2.7)
 }
 const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
 function intro(time,steady){
  const t=time;wind.value=Math.min(17,t);
  light.intensity=.74+.26*sin(t*6)+.21*cos(t*21);
  const run=smooth(t,38,42.9),inside=smooth(t,42.6,45.7);
  const x=2.47-2.37*run,z=4.74-1.02*run-5.3*inside;
  const stride=sin(10*t)*(smooth(t,38,39)-smooth(t,45,46));
  worker.root.visible=t<45.68;worker.root.position.set(x,floor(x,z)+.042*Math.abs(stride),z);
  worker.root.rotation.y=PI-.4-1.08*smooth(t,13,17)+2.72*smooth(t,35.5,39)-1.23*smooth(t,40,43);
  worker.head.rotation.y=.12*sin(t*1.1)-.48*smooth(t,11,14)+.7*smooth(t,32,36);
  worker.head.rotation.x=.28-.32*smooth(t,9,14);
  worker.torso.rotation.x=.13+.17*Math.abs(stride);
  for(let i=0;i<2;i++){
   const swing=(i?1:-1)*stride;
   worker.legs[i].rotation.x=swing*.63;
   worker.arms[i].rotation.x=-swing*.65-.18-(i?.68:0)*(1-smooth(t,9,13));
   worker.elbows[i].rotation.x=-.32-.8*Math.abs(stride)
  }
  door.rotation.y=1.57*smooth(t,39.5,42.5);
  beast.visible=t>=16&&t<26||t>=45.8&&t<49;
  if(t<26)hunter(8.18,4.37,t,-1.45);else hunter(4.26,3.29,t,-.81);
  const shot=(origin,focus,drift)=>{
   camera.position.copy(local(...origin));if(!steady)camera.position.y+=drift;
   camera.lookAt(local(...focus))
  };
  if(t<8)shot([-6+t*.47,2.08,14-t*.59],[1.7,1.75,3.1],0);
  else if(t<15)shot([1.29,1.35,4.44],[2.36,1.12+.46*smooth(t,10,15),3.98],0);
  else if(t<25.9)shot([.92+.53*smooth(t,15,26),1.66,5.52],[8.18,1.74,4.37],.013*sin(t));
  else if(t<31)shot([4.21,1.63,5.38],[2.45,1.67,4.74],0);
  else if(t<36)shot([1.45,1.66,5.52],[8.18,1.74,4.37],0);
  else if(t<45.7)shot([-2.4+.16*(t-36),1.49,10-.4*(t-36)],[x,1.2,max(2.4,z)],.023*sin(t*7));
  else if(t<51)shot([-.4,1.5,8.4],[3.75,1.61,3.35],0);
  else shot([3.88-.09*(t-51),1.39,4.69],[1.93,1.16,3.94],0)
 }
 return {yard,worker,beast,hunter,wind,light,door,local,floor,radio,table,intro}
}
