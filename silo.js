// Twin grain bins east of the road. Local +Z faces the open yard.
function buildSilos({scene,camera,cols,group,mesh,halo,canvasTex,iron,touch}){
 const yard=group(scene,24,0,1),deck=16.1,pi=Math.PI;
 const sides=touch?32:52,metal=0x585149,rust=0x713825;
 const parts=[],pose=new THREE.Object3D();
 function bar(x,y,z,w,h,d,color=metal,roll=0,yaw=0){
  pose.position.set(x,y,z);pose.scale.set(w,h,d);
  pose.rotation.set(0,yaw,roll,'YXZ');pose.updateMatrix();
  parts.push([pose.matrix.clone(),new THREE.Color(color)]);
 }
 // A single wrap per bin keeps the running rust, seams and stencils aligned.
 function siding(number){
  const size=touch?512:1024;
  const map=canvasTex(size,size,g=>{
   g.scale(size/1024,size/1024);
   const shade=g.createLinearGradient(0,0,0,1024);
   for(const [y,color] of [[0,'#45372c'],[.05,'#898477'],[.47,'#acaa9c'],[.89,'#746e5f'],[1,'#372d22']])
    shade.addColorStop(y,color);
   g.fillStyle=shade;g.fillRect(0,0,1024,1024);
   g.font='bold 194px monospace';g.fillStyle='#48261dcc';g.textAlign='center';g.fillText(number,512,401);
   for(let x=0;x<1024;x+=128){
    g.fillStyle='#21161065';g.fillRect(x,0,3,1024);
    for(let y=0;y<1024;y+=128){
     g.fillStyle='#1d120eb0';g.fillRect(x,y,128,4);
     for(let i=5;i<128;i+=16){
      const length=Math.random()**4*152+(y===0?95:0);
      const stain=g.createLinearGradient(0,y,0,y+length+1);
      stain.addColorStop(0,'#783515bd');stain.addColorStop(1,'#74261400');
      g.fillStyle=stain;g.fillRect(x+i-2,y,2+Math.random()*7,length);
      g.fillStyle='#332a23';g.fillRect(x+i,y+6,3,3);
     }
    }
   }
   for(let i=0;i<9500;i++){
    g.fillStyle=i%3?'#46230f35':'#ece3cd37';
    g.fillRect(Math.random()*1024,Math.random()*1024,Math.random()*5,Math.random()*9)
   }
   for(let y=0;y<1024;y+=8){
    g.fillStyle='#f5f3e434';g.fillRect(0,y,1024,2);
    g.fillStyle='#130c0a54';g.fillRect(0,y+5,1024,2)
   }
  });
  map.anisotropy=touch?1:4;
  return new THREE.MeshPhongMaterial({map,normalMap:ribs,color:0xa39a8c,shininess:22,specular:0x332e26,
   emissiveMap:spill,emissive:0x964218})
 }
 // Photo-scanned corrugation, turned to run in rings around each bin.
 const ribs=new THREE.TextureLoader().load('assets/roof-n.webp');
 ribs.wrapS=ribs.wrapT=THREE.RepeatWrapping;ribs.repeat.set(6,10);ribs.rotation=pi/2;
 // Bake the light spill into the cladding instead of adding lights to every crop shader.
 const spill=canvasTex(256,256,g=>{
  g.fillStyle='#000';g.fillRect(0,0,256,256);
  g.translate(143,207);g.scale(.53,1);
  const falloff=g.createRadialGradient(0,0,1,0,0,45);
  falloff.addColorStop(0,'#fff');falloff.addColorStop(.49,'#555');falloff.addColorStop(1,'#000');
  g.fillStyle=falloff;g.fillRect(-45,-8,90,53)
 });
 const lid=new THREE.MeshPhongMaterial({color:0x57473d,specular:0x473c30,shininess:18});
 const bulb=new THREE.MeshBasicMaterial({color:0xffdea4});
 for(const sign of [-1,1]){
  const x=sign*4.4,h=sign<0?13.8:12.9;
  // The navigation grid consumes rectangles. Thin strips follow the round foundations.
  for(let i=-4;i<=4;i++){
   const dz=i*.71,r=Math.sqrt(3.21**2-dz*dz);
   cols.push({x0:24+x-r,x1:24+x+r,z0:1+dz-.355,z1:1+dz+.355})
  }
  mesh(yard,new THREE.CylinderGeometry(3.2,3.2,.47,sides),iron,x,.235,0);
  mesh(yard,new THREE.CylinderGeometry(3.05,3.05,h-.43,sides,1,true,-pi-.76),siding(sign<0?'07':'09'),x,h/2+.215,0);
  mesh(yard,new THREE.CylinderGeometry(.54,3.24,deck-h,sides),lid,x,(h+deck)/2,0);
  // Galvanized stiffeners and rolled roof seams.
  for(let j=0;j<12;j++){
   const a=j*pi/6,dx=Math.sin(a),dz=Math.cos(a);
   bar(x+dx*3.06,h/2,dz*3.06,.068,h,.081,metal,0,a);
   bar(x+dx*1.89,(deck+h)/2+.022,dz*1.89,Math.hypot(2.7,deck-h),.056,.051,metal,-Math.atan2(deck-h,2.7),a-pi/2)
  }
  // The ladder turns onto a railed service gallery above the cone.
  for(const side of [-1,1]){
   bar(x+side*.34,(deck+1)/2,3.36,.058,deck+1,.075,rust);
   bar(x+side*.53,deck+.97,2,.049,.05,2.9);
   for(const z of [.58,2.04,3.44])bar(x+side*.53,deck+.47,z,.05,1,.05)
  }
  for(let y=.42;y<deck;y+=.34)bar(x,y,3.36,.73,.043,.053,0x998269);
  for(let y=1.3;y<deck;y+=2.5)bar(x,y,3.16,.082,.085,.49);
  for(let y=3;y<deck;y+=1.5){
   for(const side of [-1,1])bar(x+side*.43,y,3.76,.04,.04,.87);
   bar(x,y,4.18,.89,.04,.04)
  }
  for(const side of [-1,1])bar(x+side*.43,9.75,4.18,.034,13.55,.034);
  bar(x,deck,1.96,1.1,.14,3);
  // Downturned sodium fittings above the two access hatches.
  bar(x-1.17,1.13,2.85,1.26,1.89,.13,0x39302a,0,-.39);
  bar(x-1.4,3.38,3,.095,.095,1.05);
  mesh(yard,new THREE.ConeGeometry(.28,.22,10),iron,x-1.4,3.27,3.5);
  mesh(yard,new THREE.SphereGeometry(.11,10,6),bulb,x-1.4,3.14,3.5);
  halo(yard,x-1.4,3.1,3.5,3.6,0xff8a31,.87)
 }
 bar(0,deck,0,10,.17,1.14);
 for(const side of [-1,1]){
  const z=side*.55;
  for(const y of [.48,1])bar(0,deck+y,z,9.95,.05,.05,rust);
  for(let i=-5;i<=5;i++)bar(i,deck+.5,z,.05,1,.05);
  for(let i=-2;i<2;i++)bar(2*i+1,deck-.46,z,2.18,.085,.08,metal,Math.sign(i+.5)*.41);
  bar(0,deck-.89,z,8,.09,.08)
 }
 // Elevator headhouse, rain cap and aerial.
 bar(-4.4,deck+1.04,0,1.78,2.08,1.48,rust);
 bar(-4.4,deck+2.1,0,2.1,.16,1.85);
 for(let i=0;i<5;i++)bar(-4.4,deck+1.08+i*.15,.76,1.08,.078,.09,0x211b16);
 bar(-4.4,deck+3.15,0,.084,2.16,.084);
 const steel=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshLambertMaterial(),parts.length);
 parts.forEach(([matrix,color],i)=>{steel.setMatrixAt(i,matrix);steel.setColorAt(i,color)});
 steel.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,10,0),14);
 steel.frustumCulled=true;
 steel.castShadow=steel.receiveShadow=true;yard.add(steel);
 const signal=new THREE.MeshBasicMaterial({color:0xff3420,fog:false});
 mesh(yard,new THREE.SphereGeometry(.14,10,6),signal,-4.4,deck+4.3,0);
 const glow=halo(yard,-4.4,deck+4.3,0,4.8,0xff230b,.8);
 glow.material.fog=false;
 return (t,steady)=>{
  const distance=Math.hypot(camera.position.x-24,camera.position.z-1);
  yard.visible=distance<110;
  const pulse=steady?.63:.08+.92*(.5+.5*Math.cos(t*1.8))**5;
  const power=pulse*(1-THREE.MathUtils.smoothstep(distance,70,110));
  glow.material.opacity=power;
  signal.color.setRGB(power,power*.18,power*.06)
 };
}
