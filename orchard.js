// The farmhouse yard. Dimensions below are local to the centre of the well.
function buildWell({scene,camera,cols,group,mesh,cube,rod,ring,halo,canvasTex,surface,wood,iron,tar,brass,touch}){
 const yard=group(scene,-20,0,33),fixed=new THREE.Group(),pi=Math.PI;
 const stone=surface('dirt',0xa19b89,1,1,.032),rope=surface('straw',0xdbab63);
 const leaf=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
 const flame=new THREE.MeshBasicMaterial({color:0xffdf96});
 const rand=(a,b)=>a+Math.random()*(b-a);
 const barrier=(x,z,w,d,low=1)=>cols.push({x0:-20+x-w/2,x1:-20+x+w/2,z0:33+z-d/2,z1:33+z+d/2,low});

 // Staggered stone courses hide the ground plane inside the shaft.
 rod(fixed,tar,[0,0,0],[0,.92,0],1.02,1.02,32);
 for(let row=0;row<5;row++)for(let i=0;i<18;i++){
  const a=(i+.5*(row%2))*pi/9,r=rand(.91,.94);
  const block=cube(fixed,stone,r*Math.sin(a),.1+row*.204,r*Math.cos(a),
   rand(.34,.363),rand(.192,.207),row===4?.445:rand(.32,.38));
  block.rotation.set(rand(-.04,.04),a,rand(-.025,.025),'YXZ');
 }
 barrier(0,0,2.16,1.32);barrier(0,0,1.54,2.13);
 const waterMap=canvasTex(256,256,g=>{
  g.fillStyle='#273642';g.fillRect(0,0,256,256);
  for(let i=0;i<120;i++){
   g.lineWidth=rand(.4,1.7);g.strokeStyle='rgba(159,202,221,.22)';
   g.beginPath();g.arc(135,131,rand(8,145),i,i+rand(.25,2));g.stroke()
  }
 });
 const water=mesh(yard,new THREE.CircleGeometry(.804,36),new THREE.MeshPhongMaterial({
  map:waterMap,bumpMap:waterMap,bumpScale:.008,shininess:72,specular:0xacc8c7
 }),0,.924,0);
 water.rotation.x=-pi/2;water.castShadow=false;

 // Mossy timber frame and broken overlapping shakes.
 for(const s of [-1,1]){
  cube(fixed,wood,s*1.09,1.46,0,.17,2.92,.194);
  barrier(s*1.09,0,.18,.2,0);
  cube(fixed,wood,s*1.09,2.38,0,.15,.154,2.16);
  for(const z of [-1,1]){
   rod(fixed,wood,[s*1.09,2,0],[s*1.09,2.38,.64*z],.066,.058,4);
   rod(fixed,wood,[s*1.09,3.02,0],[s*1.09,2.31,1.13*z],.09,.072,4)
  }
  for(let j=0;j<4;j++)for(let i=-6;i<=6;i++){
   if((j===3&&i===-4)||(j===2&&i===3&&s<0))continue;
   const shake=cube(fixed,wood,.224*i,3.02-j*.172,s*(.12+j*.291),.228,.054,rand(.38,.48));
   shake.rotation.set(s*rand(.47,.53),rand(-.022,.022),rand(-.047,.047));
  }
 }
 cube(fixed,wood,0,3.12,0,3.05,.127,.15);
 rod(fixed,wood,[-1.22,2.015,0],[1.32,2.015,0],.083,.083,14);
 for(const x of [-1.19,1.19,-.204,.204])
  rod(fixed,iron,[x-.026,2.015,0],[x+.026,2.015,0],.143,.143,16);
 for(let i=-5;i<=5;i++)ring(fixed,rope,i*.032,2.015,0,.098,.017).rotation.y=pi/2;
 rod(fixed,iron,[1.31,2.015,0],[1.31,1.72,.147],.035);
 rod(fixed,wood,[1.31,1.72,.147],[1.58,1.72,.147],.042);
 barrier(1.33,.1,.46,.15);

 // Pivot the whole suspended load together to keep the rope taut.
 const load=group(yard,0,2.015,.098),pail=new THREE.Group();
 rod(pail,rope,[0,0,0],[0,-.43,0],.013);
 ring(pail,iron,0,-.455,0,.032,.008);
 mesh(pail,new THREE.TorusGeometry(.203,.009,5,18,pi),iron,0,-.67,0);
 for(let i=0;i<14;i++){
  const a=i*pi/7;
  cube(pail,wood,.171*Math.sin(a),-.804,.171*Math.cos(a),.081,.301,.023).rotation.set(.108,a,0,'YXZ')
 }
 for(const y of [-.69,-.91]){
  const band=new THREE.CylinderGeometry(y>-.8?.201:.176,y>-.8?.201:.176,.032,16,1,true);
  mesh(pail,band,iron,0,y,0)
 }
 rod(pail,tar,[0,-.949,0],[0,-.93,0],.16,.16,16);

 // A single flame lights the capstones on the road side.
 const wick=new THREE.Vector3(.46,1.202,.818);
 for(const y of [1.07,1.32])rod(fixed,brass,[.46,y-.025,.818],[.46,y+.025,.818],.117,.105,8);
 for(const dx of [-.068,.068])for(const dz of [-.068,.068])
  rod(fixed,iron,[.46+dx,1.09,.818+dz],[.46+dx,1.3,.818+dz],.009);
 rod(fixed,iron,[.46,1.35,.818],[.46,1.42,.818],.132,.035,8);
 ring(fixed,brass,.46,1.46,.818,.046,.008);
 rod(fixed,flame,[.46,1.085,.818],[.46,1.289,.818],.067,.064,8);
 const glow=halo(yard,wick.x,wick.y,wick.z,1.85,0xff8521,.86);

 // A gap between two runs leaves space to escape into the yard.
 for(const [x,n] of [[-3,10],[1.04,11]]){
  const width=n*.254;
  for(const h of [.25,.69])cube(fixed,wood,x+width/2,h,-3,.14,.109,width).rotation.y=pi/2;
  barrier(x+width/2,-3,width+.15,.23);
  for(let i=0;i<=n;i++){
   const a=x+i*.254,post=i===0||i===n;
   const h=post?1.24:i%7===2?.47:rand(.83,1.13);
   cube(fixed,wood,a,h/2,-2.9,post?.145:.182,h,post?.17:.058).rotation.z=rand(-.17,.17);
   if(h>.8)rod(fixed,wood,[a,h-.13,-2.9],[a+.025,h+.094,-2.9],.12,.006,4)
  }
 }
 // Tapered grass, ivy and the last ochre leaves of autumn.
 for(let i=0;i<(touch?35:63);i++){
  const a=i*2.4,r=rand(1.08,1.42),fence=i%2;
  const x=fence?rand(-3.1,3.78):Math.sin(a)*r,z=fence?rand(-3.25,-2.63):Math.cos(a)*r;
  const h=rand(.12,.51);
  for(let j=0;j<6;j++){
   const blade=mesh(fixed,new THREE.ConeGeometry(.031,h,3),leaf,x,h*.38,z);
   blade.rotation.set(rand(-.75,.75),j,rand(-.67,.67));
   blade.scale.z=.19;blade.userData.tint=0x656934
  }
  if(i%3)continue;
  const top=rand(.5,.94);
  rod(fixed,leaf,[x,0,z],[x,top,z],.009,.004,3).userData.tint=0x655d2c;
  for(let j=0;j<9;j++){
   const b=j*2.4;
   const l=mesh(fixed,new THREE.CircleGeometry(.093,5),leaf,x+.063*Math.sin(b),top-j*.054,z+.063*Math.cos(b));
   l.scale.x=.57;l.rotation.set(-1,b,0,'YXZ');l.userData.tint=j===0?0xd79c42:0x597234
  }
 }

 // Bake faces and local lantern spill once, one draw per material per moving part.
 function batch(source,target){
  const sets=new Map(),base=new THREE.Color();
  for(const m of source.children){
   if(!sets.has(m.material))sets.set(m.material,{position:[],normal:[],uv:[],color:[]});
   const dst=sets.get(m.material);
   m.updateMatrix();
   const geo=m.geometry.toNonIndexed().applyMatrix4(m.matrix);
   for(const name of ['position','normal','uv'])dst[name].push(...geo.attributes[name].array);
   base.setHex(m.userData.tint??0xffffff).multiplyScalar(rand(.72,1));
   const warmth=source===fixed?1.42/(.32+m.position.distanceToSquared(wick)*3):0;
   for(let i=0;i<geo.attributes.position.count;i++)
    dst.color.push(base.r+warmth,base.g+warmth*.47,base.b+warmth*.14)
  }
  for(const [material,data] of sets){
   const geo=new THREE.BufferGeometry();
   for(const [name,array] of Object.entries(data))
    geo.setAttribute(name,new THREE.Float32BufferAttribute(array,name==='uv'?2:3));
   const mat=material.clone();mat.vertexColors=true;
   mesh(target,geo,mat)
  }
 }
 batch(fixed,yard);batch(pail,load);
 return (t,steady)=>{
  yard.visible=camera.position.distanceToSquared(yard.position)<72*72;
  if(!yard.visible)return;
  load.rotation.z=steady?0:.053*Math.sin(1.93*t)+.017*Math.sin(3.86*t);
  water.rotation.z=steady?0:.05*Math.sin(t);
  glow.material.opacity=steady?.79:.81+.065*Math.sin(t*5.1)+.032*Math.sin(t*13)
 }
}
