// All four installations sit against existing walls. The local +Z axis points into the room.
function buildPlaces({scene,farm,M,canvasTex,touch,camera}){
 const pi=Math.PI,{dark,metal,wood,wood2}=M,{brass,trim}=farm;
 const shed=wall(-69.22,8,-pi/2),tv=wall(-26.98,35.84,pi);
 const packing=wall(39.42,-11.5,-pi/2),chapel=wall(-18.84,-64.8,pi/2);
 function wall(x,z,angle){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=angle;
  g.visible=false;scene.add(g);return g
 }
 const basic=color=>new THREE.MeshBasicMaterial({color});
 const amber=basic(0xffac4e),red=basic(0xef3d1a),enamel=new THREE.MeshPhongMaterial({color:0x78756a,shininess:35});
 // Batch the shelf contents and cabinet trim by room and material.
 const boxes=new Map(),pose=new THREE.Object3D(),unit=new THREE.BoxGeometry();
 function box(room,mat,x,y,z,w,h,d,roll=0){
  if(!boxes.has(room))boxes.set(room,new Map());
  const group=boxes.get(room);
  if(!group.has(mat))group.set(mat,[]);
  pose.position.set(x,y,z);pose.rotation.set(0,0,roll);pose.scale.set(w,h,d);pose.updateMatrix();
  group.get(mat).push(pose.matrix.clone())
 }
 function instances(parent,geo,mat,poses){
  const mesh=new THREE.InstancedMesh(geo,mat,poses.length);
  poses.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
  mesh.frustumCulled=false;mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 function face(room,mat,x,y,z,w,h){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  m.position.set(x,y,z);room.add(m);return m
 }
 function print(w,h,draw){
  return new THREE.MeshLambertMaterial({map:canvasTex(w,h,draw),emissive:0x161007})
 }
 let seed=347;
 const noise=()=>((seed=seed*16807%2147483647)/2147483647);
 function patina(g,w,h){
  for(let i=0;i<w*h/13;i++){
   g.fillStyle=noise()<.4?'#ffefb63d':'#190e0847';
   g.fillRect(noise()*w,noise()*h,noise()*4,noise()*1.3)
  }
 }
 // Under the storm braces, a bank of numbered recordings surrounds a single lit deck.
 box(shed,wood2,0,1.39,.002,4.45,2.65,.1);
 for(const x of [-2.16,-.62,.62,2.16])box(shed,wood,x,1.4,.14,.079,2.68,.229);
 for(const y of [.15,.6,1.05,1.62,2.07,2.52])box(shed,wood,0,y,.151,4.42,.052,.23);
 for(const s of [-1,1]){
  for(let row=0;row<5;row++){
   const base=[.18,.63,1.08,1.65,2.1][row];
   for(let i=0;i<22;i++){
    if(noise()<.14)continue;
    const x=s*(.704+i*.065),z=.146+noise()*.022,h=.278+noise()*.065;
    box(shed,noise()<.3?metal:dark,x,base+h/2,z,.06,h,.176);
    box(shed,noise()<.73?trim:wood,x,base+h*.57,z+.09,.044,h*.56,.009);
    box(shed,noise()<.8?dark:brass,x,base+h*.31,z+.096,.04,.016,.005);
   }
  }
  box(shed,metal,s*.32,.6,.145,.59,.83,.2);
  for(let j=0;j<6;j++)box(shed,dark,s*.32,.68+j*.042,.249,.42,.011,.008);
  box(shed,brass,s*.32,.48,.256,.21,.04,.022);
  box(shed,dark,s*.32,1.84,.14,.59,.35,.2);
  box(shed,enamel,s*.32,1.88,.248,.47,.19,.021);
  box(shed,dark,s*.32,1.88,.265,.009,.15,.008,s*.38);
  box(shed,amber,s*.32,1.713,.251,.036,.018,.005);
 }
 box(shed,metal,0,1.33,.15,1.13,.46,.23);
 box(shed,dark,-.105,1.39,.268,.74,.127,.021);
 box(shed,trim,-.105,1.386,.279,.59,.077,.01);
 box(shed,red,.403,1.4,.281,.064,.041,.014);
 for(let i=0;i<8;i++)box(shed,i===2?brass:dark,-.424+i*.12,1.201,.268,.092,.07,.042);
 farm.halo(shed,.4,1.4,.3,.43,0xff3111,.56);
 const refuge=print(512,128,g=>{
  g.fillStyle='#172931';g.fillRect(0,0,512,128);g.strokeStyle='#ecdab9';g.lineWidth=4;g.strokeRect(6,6,500,116);
  g.fillStyle='#ecdab9';
  for(let i=0;i<7;i++)g.fillRect(24+4*i+Math.sin(i)*7,25+i*12,88-i*11,7);
  g.font='bold 62px monospace';g.fillText('IBARRA 09',135,84);
  patina(g,512,128)
 });
 face(shed,refuge,0,2.298,.24,1.15,.32);
 const tapeLabel=print(256,32,g=>{
  g.fillStyle='#eacb8d';g.fillRect(0,0,256,32);
  g.font='italic bold 25px serif';g.fillStyle='#351b11';g.fillText('Lucía     /      23:47',12,25);
  patina(g,256,32)
 });
 face(shed,tapeLabel,-.105,1.39,.286,.574,.072);
 // A battered wall monitor. Draw a monochrome view from a fixed lens above it.
 // The feed projects the player's actual head, feet and camera into the same perspective as the walls.
 box(tv,wood2,0,1.73,.118,1.71,1.28,.235);
 box(tv,dark,0,1.73,.241,1.61,1.174,.062);
 box(tv,metal,.626,1.72,.276,.285,1.106,.03);
 for(let i=0;i<12;i++)box(tv,dark,.625,1.343+i*.036,.294,.21,.019,.014);
 for(const y of [1.922,2.115])farm.rod(tv,dark,[.626,y,.29],[.626,y,.331],.08,.068,14);
 box(tv,red,.625,1.246,.294,.038,.021,.012);
 for(const y of [1.12,2.33])box(tv,wood,0,y,.17,1.804,.081,.3);
 for(let i=0;i<2;i++)box(tv,metal,-.73+i*.09,.567,.07,.024,1.13,.04);
 const view=new THREE.PerspectiveCamera(92,4/3,.05,30);
 view.position.set(-26.65,3.01,35.68);view.lookAt(-28.6,.75,31.2);view.updateMatrixWorld();
 const world=new THREE.Vector3();
 function project(x,y,z){
  world.set(x,y,z).project(view);
  return [128+128*world.x,96-96*world.y]
 }
 function shape(g,fill,...pts){
  g.fillStyle=fill;g.beginPath();for(const p of pts)g.lineTo(...p);g.closePath();g.fill()
 }
 const background=canvasTex(256,192,g=>{
  g.fillStyle='#37413e';g.fillRect(0,0,256,192);
  for(let i=0;i<29;i++){
   const x=-39+i*.5;
   shape(g,i%2?'#58635c':'#515d57',project(x,0,24),project(x+.47,0,24),project(x+.47,0,35.4),project(x,0,35.4));
  }
  const wall=(x,z,a,b,h,c)=>shape(g,c,project(x,0,z),project(x,h,z),project(a,h,b),project(a,0,b));
  wall(-39,24,-25,24,3.1,'#313d38');wall(-25,24,-25,35.7,3.1,'#2f3935');
  for(const z of [27.12,30,32.88]){
   shape(g,'#bbcabb',project(-25,1,z-.57),project(-25,2.6,z-.57),project(-25,2.6,z+.57),project(-25,1,z+.57));
   shape(g,'#829285',project(-25,0,z-.6),project(-25,0,z+.6),project(-30,0,z+2),project(-30,0,z+.8));
  }
  wall(-30.78,26.63,-27.34,26.63,3.1,'#687a6e');
  wall(-33.25,24,-33.25,26.54,3.1,'#1e2b26');
  wall(-28.76,34.7,-28.76,35.9,3.1,'#1d2623');
  for(const x of [-30.52,-29.79,-29.06,-28.33])wall(x,26.67,x+.58,26.67,2.25,'#36423b');
  patina(g,256,192)
 });
 const signal=canvasTex(256,192,()=>{}),ctx=signal.image.getContext('2d');
 signal.minFilter=signal.magFilter=THREE.LinearFilter;signal.generateMipmaps=false;
 face(tv,new THREE.MeshBasicMaterial({map:signal}),-.152,1.747,.281,1.204,.903);
 farm.halo(tv,-.15,1.7,.344,2.4,0x9fc8aa,.16);
 function feed(t,eye,steady,intruder,rise){
  const g=ctx;
  g.drawImage(background.image,0,0);
  function figure(x,z,h,other){
   const [u,v]=project(x,h,z),[a,b]=project(x,0,z),s=Math.max(4,Math.hypot(a-u,b-v));
   g.save();g.translate(u,v);g.rotate(Math.atan2(u-a,b-v));g.scale(s,s);
   const ink=other?'#101513':'#202d28';
   shape(g,ink,[-.09,.51],[-.005,.51],[-.01,1],[-.098,1]);
   shape(g,ink,[.01,.51],[.09,.51],[.11,.95],[.04,.96]);
   shape(g,ink,[-.17,.2],[-.04,.123],[.08,.14],[.175,.214],[.14,.64],[-.125,.64]);
   g.fillStyle=ink;g.beginPath();g.ellipse(0,.084,.078,.108,0,0,7);g.fill();
   if(other){
    g.fillRect(-.165,.028,.33,.03);
    g.fillRect(-.191,.21,.042,.571);g.fillRect(.146,.21,.045,.555)
   }else{
    g.rotate(-camera.rotation.y+pi);
    g.fillStyle='#cddac8';g.fillRect(-.084,-.084,.12,.066);
    g.fillStyle='#75847c';g.fillRect(-.071,-.06,.041,.038)
   }
   g.restore()
  }
  if(eye.z<35.48){
   if(intruder){
    const height=eye.y+.18;
    figure(eye.x-.8,eye.z-1.67+.98*rise,height+(2.06-height)*rise,true)
   }
   figure(eye.x,eye.z,eye.y+.14,false)
  }
  g.fillStyle='#12211b59';for(let y=0;y<192;y+=3)g.fillRect(0,y,256,1);
  if(!steady){
   g.fillStyle='#e1f8dc25';g.fillRect(0,t*37%192,256,3);
   for(let i=0;i<320;i++)g.fillRect(noise()*256,noise()*192,noise()*4,1)
  }
  g.fillStyle='#d8e7cd';g.font='bold 12px monospace';g.fillText('CAM 09',10,18);
  g.fillText('23:47:'+String(Math.floor(t)%60).padStart(2,'0'),182,180);
  signal.needsUpdate=true
 }
 // The packing line still has its numbered carriers, ceramic lining and strip drain.
 const tiles=farm.surface('station-dirtytile',0xb7baac,2,1,.006);
 box(packing,tiles,0,1.57,.071,4.91,3.03,.056);
 box(packing,metal,0,3.15,.16,5.11,.18,.23);
 for(const y of [.24,2.93])box(packing,metal,0,y,.11,4.92,.077,.073);
 for(const x of [-2.31,2.31]){
  box(packing,metal,x,1.66,.144,.116,3.18,.118);
  box(packing,enamel,x,3.14,.259,.24,.23,.09)
 }
 box(packing,dark,0,.04,.52,4.75,.015,.31);
 for(let i=0;i<56;i++)box(packing,metal,(i-27.5)*.084,.051,.52,.036,.014,.28);
 const link=new THREE.TorusGeometry(1,.20,touch?4:6,touch?8:12);
 const chains=[];
 for(const [i,count] of [12,16,13,15,12].entries()){
  const x=(i-2)*.96;
  box(packing,metal,x,3.16,.279,.2,.23,.155);
  const chain=new THREE.Group();chain.position.set(x,3.09,.283);packing.add(chain);
  const rings=[];
  for(let j=0;j<count;j++){
   pose.position.set(0,-.104*j,0);pose.rotation.set(0,j%2?1.22:-.35,0);
   pose.scale.set(.042,.071,.054);pose.updateMatrix();rings.push(pose.matrix.clone());
  }
  instances(chain,link,enamel,rings);
  chains.push(chain);
  if(i===2){
   const band=new THREE.Mesh(new THREE.TorusGeometry(.071,.009,5,18),trim);
   band.position.set(0,-1.378,.015);band.scale.y=1.23;chain.add(band);
   const wrist=print(256,80,g=>{
    const day=new Date();day.setDate(day.getDate()+1);
    const date=[day.getDate(),day.getMonth()+1,day.getFullYear()].map(n=>String(n).padStart(2,'0')).join('.');
    g.fillStyle='#eee8d9';g.fillRect(0,0,256,80);
    g.fillStyle='#8c2922';g.fillRect(0,0,256,7);
    g.font='bold 29px monospace';g.fillText('LUCÍA',12,40);
    g.fillStyle='#211f19';g.font='bold 20px monospace';g.fillText('ING. '+date,12,68);
    for(let x=116;x<245;x+=5)g.fillRect(x,15,1+noise()*3,27);
    patina(g,256,80)
   });
   wrist.side=THREE.DoubleSide;
   face(chain,wrist,0,-1.415,.035,.195,.061).rotation.z=.088;
   continue
  }
  const tag=print(64,64,g=>{
   g.fillStyle='#e1d2a4';g.fillRect(0,0,64,64);
   g.fillStyle='#482116';g.font='bold 39px monospace';g.fillText(String(75+i),8,51);g.fillRect(28,3,8,7);patina(g,64,64)
  });
  tag.side=THREE.DoubleSide;
  face(chain,tag,0,-.104*count-.038,.006,.173,.173);
 }
 const stain=canvasTex(512,256,g=>{
  for(let i=0;i<125;i++){
   const x=noise()*512,h=(30+95*Math.pow(noise(),3))*(.55+.45*Math.sin(x/63));
   g.fillStyle='#55221567';g.fillRect(x,256-h,1+noise()*5,h)
  }
  for(let i=0;i<950;i++){
   const x=noise()*512;g.fillStyle='#2a180c53';g.fillRect(x,noise()*256,1+noise()*2,noise()*6)
  }
 });
 face(packing,new THREE.MeshBasicMaterial({map:stain,transparent:true,depthWrite:false}),0,1.58,.104,4.85,3.01);
 const silhouette=canvasTex(128,256,g=>{
  g.fillStyle='#100e0d';
  g.beginPath();g.ellipse(62,43,15,25,.16,0,7);g.fill();
  shape(g,'#100e0d',[30,41],[92,30],[86,37],[40,47]);
  shape(g,'#100e0d',[52,55],[78,60],[105,79],[115,181],[101,175],[90,114],[100,233],[37,244],[28,157],[24,202],[10,187],[20,82])
 });
 const shade=face(packing,new THREE.MeshBasicMaterial({map:silhouette,transparent:true,depthWrite:false}),0,1.57,.11,1.17,2.86);
 // One shelf in the chapel for things that were never claimed.
 box(chapel,wood2,0,1.58,.087,1.57,2.57,.105);
 box(chapel,wood,0,.92,.164,1.73,.089,.265);
 for(const s of [-1,1]){
  box(chapel,wood,s*.788,1.64,.151,.091,2.67,.11);
  box(chapel,brass,s*.727,1.65,.153,.014,2.35,.024);
  box(chapel,wood,s*.589,.736,.18,.08,.311,.139)
 }
 box(chapel,wood,0,2.71,.156,1.71,.131,.18);
 box(chapel,brass,0,2.46,.163,.037,.323,.032);
 box(chapel,brass,0,2.523,.163,.217,.036,.032);
 const names=print(512,512,g=>{
  g.fillStyle='#372820';g.fillRect(0,0,512,512);
  for(const [i,name] of ['ALBA R.','LINO S.','IRIS M.','TOMÁS','NICO'].entries()){
   g.save();g.translate(255,50+i*100);g.rotate(noise()*.066-.033);
   const plaque=g.createLinearGradient(0,-42,0,42);
   plaque.addColorStop(0,'#a87e54');plaque.addColorStop(.34,'#ead3a0');plaque.addColorStop(1,'#af8556');
   g.fillStyle=plaque;g.fillRect(-229,-40,458,80);g.fillStyle='#402f24';
   g.font='bold 48px serif';g.fillText(name,-167,18);
   for(const s of [-1,1])g.fillRect(s*205,-6,10,10);
   if(i>2)for(let j=0;j<12;j++){
    g.fillStyle=noise()<.5?'#4e2b1b':'#36221d';g.rotate(noise()*.07-.034);
    g.fillRect(35+noise()*24,-26+noise()*44,96+noise()*43,3+noise()*7)
   }
   g.restore()
  }
  patina(g,512,512)
 });
 face(chapel,names,0,1.73,.145,1.18,1.1);
 // Nico's cap rests above the rosary. Pale stitches catch the light along the split brim.
 const felt=new THREE.MeshLambertMaterial({color:0x4a1e1a});
 function cap(x,y,z,w,h,d,crown=false){
  const piece=new THREE.Mesh(new THREE.SphereGeometry(1,14,7,0,2*pi,0,crown?pi/2:pi),felt);
  piece.position.set(x,y,z);piece.scale.set(w,h,d);chapel.add(piece)
 }
 cap(-.223,.966,.252,.112,.097,.114,true);
 cap(-.223,.976,.35,.09,.012,.075);
 cap(-.223,1.063,.252,.014,.008,.014);
 for(let i=0;i<6;i++)box(chapel,trim,-.247+i*.008,.979,.422+i*.0005,.003,.012,.004,-.32);
 // A stopped watch, its broken strap, and a rosary left dangling from the lip.
 box(chapel,dark,.203,.986,.178,.404,.041,.077);
 box(chapel,brass,.227,1.026,.187,.153,.116,.092);
 box(chapel,trim,.227,1.036,.237,.109,.086,.008);
 box(chapel,dark,.22,1.04,.244,.014,.057,.008,.57);
 for(let j=0;j<21;j++){
  const a=j*pi/20;
  box(chapel,brass,-.223+.131*Math.cos(a),.937-.334*Math.sin(a),.307,.029,.026,.026,a)
 }
 box(chapel,brass,-.223,.513,.31,.023,.17,.023);
 box(chapel,brass,-.223,.558,.31,.103,.026,.023);
 const flames=[];
 for(const [x,h] of [[-.633,.31],[-.504,.183],[.566,.239]]){
  farm.rod(chapel,trim,[x,.956,.22],[x,.956+h,.22],.047);
  const tip=farm.rod(chapel,amber,[x,.956+h,.22],[x,1.035+h,.22],.025,.002,6);
  flames.push([tip,farm.halo(chapel,x,1.01+h,.26,.88,0xff9728,.54)])
 }
 for(const [parent,materials] of boxes)for(const [mat,poses] of materials)instances(parent,unit,mat,poses);
 let last=-1,watching=-1,swing=-8,standing=-1;
 return function update(t,eye,steady,playing,answered){
  shed.visible=Math.abs(eye.x+73)<12&&Math.abs(eye.z-8)<14;
  chapel.visible=Math.abs(eye.x+14)<6&&Math.abs(eye.z+72)<14;
  if(chapel.visible)for(let i=0;i<flames.length;i++){
   const [tip,halo]=flames[i],pulse=steady?0:.11*Math.sin(t*8+i)+.08*Math.sin(t*16+i*2);
   tip.scale.y=1+pulse;halo.material.opacity=.54+pulse*.55
  }
  tv.visible=Math.abs(eye.x+32)<7.5&&Math.abs(eye.z-30)<6.3;
  const near=playing&&tv.visible&&Math.hypot(eye.x+27,eye.z-35.55)<4.7;
  if(!answered)standing=-1;
  else if(standing<0)standing=t;
  if(!near)watching=-1;
  else if(watching<0||t<watching)watching=t;
  if(tv.visible&&(t<last||t-last>1/(touch?6:10))){
   const age=t-watching;
   const rise=standing<0?0:steady?1:THREE.MathUtils.smoothstep(t-standing,.7,2.45);
   feed(t,eye,steady,near&&(age>2||answered),rise);last=t
  }
  packing.visible=Math.abs(eye.x-36)<10&&Math.abs(eye.z+12)<12;
  if(!packing.visible||t<swing)swing=-8;
  if(!packing.visible)return;
  if(playing&&swing<0&&Math.hypot(eye.x-39.12,eye.z+11.5)<5.3)swing=t;
  const age=t-swing;
  for(let i=0;i<chains.length;i++){
   const u=Math.max(0,age-i*.17);
   chains[i].rotation.z=steady?0:.015*Math.sin(t*1.7+i)+.29*Math.sin(3.1*u)*Math.exp(-u*.83)
  }
  shade.visible=playing&&age<3.4;
  if(shade.visible){
   shade.position.x=steady?0:1.58*Math.cos(age*.922);
   shade.material.opacity=.84*Math.min(1,age*2,(3.4-age)*2)
  }
 }
}
