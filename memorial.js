// The gate faces the approach from the south. Gaps in the walls keep the graveyard traversable.
function buildMemorial({scene,camera,cols,group,halo,canvasTex,surface,touch}){
 const yard=group(scene),pi=Math.PI;
 const stone=surface('dirt',0xffffff,1,1,.01);
 const metal=new THREE.MeshPhongMaterial({color:0x343431,specular:0x706659,shininess:18});
 const petals=new THREE.MeshLambertMaterial(),fire=new THREE.MeshBasicMaterial();
 const block=new THREE.BoxGeometry(),tip=new THREE.ConeGeometry(1,1,4);
 const flower=new THREE.IcosahedronGeometry(1,0),jar=new THREE.CylinderGeometry(1,1,1,10);
 const hoop=new THREE.TorusGeometry(1,.045,5,32),plane=new THREE.PlaneGeometry();
 const batches=new Map(),pose=new THREE.Object3D();
 function place(geo,mat,color,x,y,z,w,h,d,roll=0,pitch=0){
  pose.position.set(x,y,z);pose.rotation.set(pitch,0,roll);pose.scale.set(w,h,d);pose.updateMatrix();
  const key=geo.id+'/'+mat.id;
  if(!batches.has(key))batches.set(key,{geo,mat,parts:[]});
  batches.get(key).parts.push([pose.matrix.clone(),new THREE.Color(color)]);
 }
 function masonry(x,z,n,side=false){
  const dx=side?0:n,dz=side?-n:0;
  cols.push({x0:x-.16,x1:x+dx+.16,z0:z+dz-.16,z1:z+.16,low:1});
  for(let j=0;j<3;j++){
   const count=Math.ceil(n/.86)+j%2;
   for(let i=0;i<count;i++){
    const u=(i+.5)/count,w=n/count-.014;
    if(j===2&&Math.sin(i*17+x+z)<-.54)continue;
    place(block,stone,j===2?0x848076:0xaba89e,x+dx*u,.118+j*.255,z+dz*u,
     side?.33:w,.246,side?w:.33,.021*Math.sin(i*2+j+x))
   }
  }
 }
 const gateZ=-58.85;
 masonry(-31,gateZ,2.8);masonry(-24.2,gateZ,2.8);
 masonry(-31,gateZ,7,true);masonry(-31,-69,9.5,true);
 masonry(-31,-78.5,6.9);masonry(-21.4,-65,5.4,true);masonry(-21.4,-74,4.5,true);
 for(const s of [-1,1]){
  const x=-26.2+2*s;
  cols.push({x0:x-.29,x1:x+.29,z0:gateZ-.29,z1:gateZ+.29});
  for(let i=0;i<8;i++)place(block,stone,i%2?0xafaea2:0x988e81,x,.15+i*.3,gateZ,.52,.293,.52);
  for(const y of [.15,2.27,2.44])place(block,stone,0xc6bca5,x,y,gateZ,.68,.13,.68);
  place(tip,stone,0xcab999,x,2.7,gateZ,.45,.39,.45);
  for(const y of [.85,1.36])place(block,metal,0xffffff,x+s*1.4,y,gateZ,2.9,.048,.055);
  for(let i=0;i<12;i++){
   const px=x+s*(.35+i*.214),h=i===4||i===8?1.12:1.64+.16*Math.cos(i*.43);
   place(block,metal,0xffffff,px,(h+.48)/2,gateZ,.028,h-.48,.028,i===4?s*.28:0);
   place(tip,metal,0xffffff,px+(i===4?-s*.09:0),h+.075,gateZ,.062,.185,.062);
  }
 }
 // Curved double arch with a little wheel of brass in the centre.
 for(const r of [1.76,2.07]){
  const arch=new THREE.TorusGeometry(r,.04,6,32,pi);
  place(arch,metal,0xffffff,-26.2,2.13,gateZ,1,.72,1);
 }
 for(let i=1;i<18;i++){
  const a=i*pi/18;
  place(block,metal,0xffffff,-26.2+1.91*Math.cos(a),2.13+1.38*Math.sin(a),gateZ,.028,.3,.035,a-pi/2);
 }
 const gold=0xc39a51;
 place(hoop,petals,gold,-26.2,3,gateZ,.39,.39,.39);
 place(block,petals,gold,-26.2,2.99,gateZ,.064,1.02,.067);
 place(block,petals,gold,-26.2,3.09,gateZ,.65,.054,.072);
 const wash=canvasTex(128,128,g=>{
  const light=g.createRadialGradient(64,64,1,64,64,64);
  light.addColorStop(0,'#ff9a3eeb');light.addColorStop(.36,'#f7531552');light.addColorStop(1,'#a8300000');
  g.fillStyle=light;g.fillRect(0,0,128,128)
 });
 const spill=new THREE.MeshBasicMaterial({map:wash,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 const lights=[];
 function votive(x,y,z){
  place(jar,fire,0xa22b0c,x,y+.067,z,.058,.134,.058);
  place(jar,fire,0xff9739,x,y+.135,z,.055,.014,.055);
  place(flower,fire,0xffefba,x,y+.17,z,.022,.053,.022);
  place(plane,spill,0xffffff,x,y+.009,z,1.5,1.5,1,0,-pi/2);
  lights.push(halo(yard,x,y+.17,z,1.02,0xff7229,.7));
 }
 // Raised, chipped limestone and long plots of freshly turned earth.
 const outline=new THREE.Shape();
 outline.moveTo(-.29,0);outline.lineTo(-.29,.75);outline.lineTo(-.24,.78);
 outline.absarc(0,.78,.24,pi,0,true);outline.lineTo(.29,.75);outline.lineTo(.29,0);
 const tablet=new THREE.ExtrudeGeometry(outline,{depth:.16,bevelThickness:.012,bevelSize:.013,bevelSegments:1,curveSegments:8});
 for(let i=0;i<14;i++){
  const x=-24-(i%3)*2.2,z=-62-Math.floor(i/3)*3.4,lean=Math.sin(i*8)*.094,h=.9+.17*Math.cos(i*3.5);
  place(block,stone,0x584332,x,.004,z+.84,.78,.045,1.87);
  place(block,stone,0x99918a,x,.094,z,.74,.18,.35);
  if(i%4===1){
   place(block,stone,0xd8d5bd,x,.78,z,.16,1.27,.16,lean);
   place(block,stone,0xd8d5bd,x-.26*lean,1.04,z,.68,.15,.16,lean)
  }else{
   place(tablet,stone,i%2?0xbab6a4:0xdad6c1,x,.14,z-.08,1,h,1,lean);
   place(block,metal,0xffffff,x-.66*h*lean,.14+.66*h,z+.099,.036,.34,.018,lean);
   place(block,metal,0xffffff,x-.72*h*lean,.14+.72*h,z+.1,.22,.035,.018,lean);
   for(let k=0;k<3;k++)place(block,metal,0xffffff,x-.3*lean,.38+k*.052,z+.1,.32-.05*k,.011,.011,lean);
  }
  if(i%3===1||i===0||i===2){
   votive(x+.14,.03,z+.32);
   place(plane,spill,0xffffff,x+.1,.355,z+.125,.63,.64,1);
   for(let j=0;j<(touch?6:13);j++){
    const px=x-.13+.12*Math.cos(j*2.4),pz=z+.3+.1*Math.sin(j*2.4),y=.19+.15*Math.sin(j*.37)**2;
    place(block,petals,0x58672a,px,y/2,pz,.013,y,.013);
    place(flower,petals,j%3===0?0xffb526:0xdb4a0c,px,y,pz,.064,.056,.06,j);
   }
  }
 }
 for(const s of [-1,1])votive(-26.2+s*2,.004,gateZ+.44);
 // r128 uses the geometry sphere for every instance in a batch.
 for(const {geo,mat,parts} of batches.values()){
  const geometry=geo.clone();
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(-26.2,1.8,-68.5),12);
  const batch=new THREE.InstancedMesh(geometry,mat,parts.length);
  batch.receiveShadow=batch.castShadow=mat===metal||mat===stone;
  batch.frustumCulled=true;
  parts.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
  if(geo===tablet)batch.name='farm_cemetery_tablet';
  yard.add(batch)
 }
 return (t,steady)=>{
  yard.visible=(camera.position.x+26.2)**2+(camera.position.z+68.5)**2<90**2;
  if(!yard.visible)return;
  const flicker=steady?0:.07*Math.sin(13*t)+.055*Math.sin(21*t);
  spill.opacity=.69+flicker;
  lights.forEach((light,i)=>light.material.opacity=.74+flicker+(steady?0:.095*Math.sin(t*17+i*5)));
 }
}
