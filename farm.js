// Shared construction tools. All dimensions are in metres, Y is up.
function buildFarm(scene,camera,cols,rnd,canvasTex,touch){
 const V=THREE.Vector3, pi=Math.PI;
 // Photo-scanned surfaces carry a normal map and tile seamlessly; mirroring would flip their normals.
 const scanned=['boards','roof','soil','stone'];
 function surface(name,color,u=1,v=u,bump=.015,turn=0){
  const scan=scanned.includes(name),load=file=>{
   const tex=new THREE.TextureLoader().load('assets/'+file+'.webp');
   tex.wrapS=tex.wrapT=scan?THREE.RepeatWrapping:THREE.MirroredRepeatWrapping;
   tex.repeat.set(u,v);tex.rotation=turn;tex.anisotropy=4;return tex
  };
  const tex=load(name);
  if(!scan)return new THREE.MeshPhongMaterial({color,map:tex,bumpMap:tex,bumpScale:bump,shininess:9,specular:0x181818});
  return new THREE.MeshPhongMaterial({color,map:tex,normalMap:load(name+'-n'),shininess:9,specular:0x181818});
 }
 const plain=color=>new THREE.MeshLambertMaterial({color});
 const lit=color=>new THREE.MeshBasicMaterial({color});
 const wood=surface('boards',0x967956),trim=surface('boards',0xffedcb),
 paint=surface('sack',0x964230,1,1,.002), iron=plain(0x424746), tar=plain(0x181719),
 brass=plain(0xc49655),lamp=lit(0xffd28d),glass=lit(0x101c21);
 function group(parent,x=0,y=0,z=0){
  const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);return g;
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!mat.isMeshBasicMaterial;m.receiveShadow=true;parent.add(m);return m;
 }
 const cube=(p,m,x,y,z,w,h,d)=>mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
 function oval(p,m,x,y,z,w,h,d){
  const o=mesh(p,new THREE.SphereGeometry(1,18,12),m,x,y,z);o.scale.set(w,h,d);return o;
 }
 function rod(p,m,a,b,r,end=r,n=8){
  const start=new V(...a),finish=new V(...b),mid=start.clone().lerp(finish,.5);
  const part=mesh(p,new THREE.CylinderGeometry(end,r,start.distanceTo(finish),n),m,...mid.toArray());
  part.quaternion.setFromUnitVectors(new V(0,1,0),finish.sub(start).normalize());return part;
 }
 function ring(p,m,x,y,z,r,w){
  return mesh(p,new THREE.TorusGeometry(r,w,8,32),m,x,y,z);
 }
 const haloMap=canvasTex(128,128,g=>{
  const a=g.createRadialGradient(64,64,0,64,64,64);
  for(const [r,v] of [[0,1],[.12,.46],[.4,.12],[1,0]])a.addColorStop(r,'rgba(255,255,255,'+v+')');
  g.fillStyle=a;g.fillRect(0,0,128,128);
 });
 function halo(parent,x,y,z,size,color=0xff932e,opacity=.7){
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,color,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  sprite.position.set(x,y,z);sprite.scale.set(size,size,1);parent.add(sprite);return sprite;
 }
 const weather=buildWeather(scene,camera,rnd,canvasTex,mesh,surface,touch);
 const {sky,ground,road,time}=weather;
 // Roadside silhouettes share one tapered branch mesh.
 const crowns=[],branches=[],groves=new Map();
 function limb(a,b,r,t){
  const d=new V().subVectors(b,a),o=new THREE.Object3D();
  o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(new V(0,1,0),d.clone().normalize());
  o.scale.set(r,d.length(),r);o.updateMatrix();branches.push(o.matrix);
  if(t>0)for(let i=0;i<(t===4?4:2);i++){
   const v=d.clone().normalize().add(new V(rnd(-1,1),rnd(-.45,.4),rnd(-1,1))).normalize();
   limb(b,b.clone().addScaledVector(v,d.length()*rnd(.58,.92)),r*.58,t-1);
  }
 }
 function tree(x,z,s){
  crowns.push([x,z,s]);branches.length=0;
  limb(new V(x,0,z),new V(x+rnd(-.55,.55),s,z+rnd(-.55,.55)),s*.09,4);
  const key=Math.floor(x/28)+','+Math.floor(z/28);
  if(!groves.has(key))groves.set(key,[]);
  groves.get(key).push(...branches);
  cols.push({x0:x-.23,x1:x+.23,z0:z-.23,z1:z+.23});
 }
 for(const [x,z] of [[-26,-82],[-4,-84],[-30,-58],[-22,40],[-44,22],[22,-2],[52,-24],[10,92],[-12,96],[-5,-30],[14,-40],[6.5,53],[-7,63],[-6,4],[7,26],[-10,43],[12,8],[-6,-56]])tree(x,z,rnd(3,5));
 for(let i=-110;i<118;i+=9)for(const s of [-1,1])tree(i,s*rnd(109,117),rnd(3,7));
 // r128 uses the geometry's sphere for both shadow and camera culling.
 for(const matrices of groves.values()){
  const geometry=new THREE.CylinderGeometry(.45,1,1,5);
  const grove=new THREE.InstancedMesh(geometry,wood,matrices.length);
  const bounds=new THREE.Box3(),box=new THREE.Box3();
  geometry.computeBoundingBox();
  matrices.forEach((m,i)=>{
   grove.setMatrixAt(i,m);
   bounds.union(box.copy(geometry.boundingBox).applyMatrix4(m))
  });
  geometry.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
  grove.frustumCulled=grove.castShadow=true;scene.add(grove)
 }
 for(let z=-110;z<=110;z+=26){
  rod(scene,wood,[-6,0,z],[-6,8,z],.16,.11);
  cols.push({x0:-6.15,x1:-5.85,z0:z-.15,z1:z+.15});
  cube(scene,wood,-6,7.6,z,2,.15,.15);
  for(const dx of [-.86,-.5,.5,.86]){
   const x=-6+dx;
   rod(scene,iron,[x,7.6,z],[x,7.91,z],.07);
   if(z<98){
    const path=new THREE.QuadraticBezierCurve3(new V(x,7.9,z),new V(x,5.7,z+13),new V(x,7.9,z+26));
    mesh(scene,new THREE.TubeGeometry(path,12,.021,4),tar).castShadow=false;
   }
  }
 }
 // The wind pump from the cover sits beyond the first break in the fence.
 const towerX=16,towerZ=49;
 const mill=group(scene,towerX,0,towerZ);
 const frame=new THREE.InstancedMesh(new THREE.BoxGeometry(),iron,36);
 let section=0;
 function bar(a,b,width){
  const direction=b.clone().sub(a),pose=new THREE.Object3D();
  pose.position.lerpVectors(a,b,.5);pose.scale.set(width,direction.length(),width);
  pose.quaternion.setFromUnitVectors(new V(0,1,0),direction.normalize());
  pose.updateMatrix();frame.setMatrixAt(section++,pose.matrix)
 }
 const corner=(i,h)=>new V(i%3===0?1:-1,0,i<2?1:-1).multiplyScalar(1.12-h*.083).setY(h);
 for(let i=0;i<4;i++){
  const foot=corner(i,0);
  bar(foot,corner(i,11),.12);
  cols.push({x0:towerX+foot.x-.08,x1:towerX+foot.x+.08,z0:towerZ+foot.z-.08,z1:towerZ+foot.z+.08});
  for(let j=0;j<4;j++){
   const next=(i+1)%4,h=2.5+j*2;
   bar(corner(i,h),corner(next,h),.068);
   bar(corner(j%2?next:i,h),corner(j%2?i:next,h+2),.046)
  }
 }
 frame.count=section;frame.castShadow=true;mill.add(frame);
 cube(mill,wood,0,10.5,0,1.66,.14,1.66);
 const pump=group(mill,0,11.5,0);pump.rotation.y=-.23;
 rod(pump,iron,[0,0,.85],[0,0,-3.4],.089);
 cube(pump,paint,0,0,-3,.08,1,1.37);
 const rotor=group(pump,0,0,.78);
 ring(rotor,iron,0,0,0,1.35,.045);ring(rotor,iron,0,0,0,2.48,.04);
 const vanes=new THREE.InstancedMesh(new THREE.BoxGeometry(),surface('dirt',0x8a8372),30);
 const blade=new THREE.Object3D();
 for(let i=0;i<15;i++){
  const a=2*pi*i/15;
  blade.position.set(-Math.sin(a)*1.94,Math.cos(a)*1.94,0);
  blade.rotation.set(0,.44,a,'ZXY');blade.scale.set(.57,1.78,.045);blade.updateMatrix();
  vanes.setMatrixAt(i*2,blade.matrix);
  blade.position.multiplyScalar(.48);blade.rotation.y=0;blade.scale.set(.045,1.88,.04);
  blade.updateMatrix();vanes.setMatrixAt(i*2+1,blade.matrix)
 }
 rotor.add(vanes);oval(rotor,iron,0,0,.07,.28,.28,.21);
 const lampPost=group(scene,-6,5.9,46);
 rod(lampPost,iron,[0,0,0],[1.68,.28,0],.053);
 rod(lampPost,iron,[1.68,.28,0],[1.68,-.1,0],.038);
 mesh(lampPost,new THREE.ConeGeometry(.43,.3,14),iron,1.68,-.13,0);
 oval(lampPost,lamp,1.68,-.32,0,.17,.11,.17);
 halo(lampPost,1.68,-.38,0,3.8,0xffab51,.75);
 const sodium=new THREE.PointLight(0xff8e39,4.4,13,1.4);
 sodium.position.set(1.68,-.58,0);lampPost.add(sodium);
 // Crooked fence runs leave openings at the field paths.
 for(const [x,z,count] of [[-4.9,51,6],[5.4,45,10],[-5.2,-45,7],[5.3,-52,7],[-5.3,-84,4],[5.3,13,5]]){
  for(let i=0;i<=count;i++){
   const p=z+i*3;
   cube(scene,wood,x,.62,p,.17,1.3,.16).rotation.z=rnd(-.13,.13);
   if(i<count)for(const y of [.44,1])cube(scene,trim,x+.07,y,p+1.5,.075,.135,3.07).rotation.x=rnd(-.035,.035);
  }
  cols.push({x0:x-.09,x1:x+.09,z0:z-.1,z1:z+count*3+.1,low:1});
 }
 function sign(x,z,text){
  const p=group(scene,x,0,z);
  rod(p,wood,[0,0,0],[0,2.1,0],.085);
  cube(p,wood,0,1.68,0,2.4,.59,.1);
  const map=canvasTex(512,128,()=>{});
  const drawSign=()=>{
   const g=map.image.getContext('2d');
   g.clearRect(0,0,512,128);
   g.fillStyle='#ffebb8';g.font='bold 66px monospace';g.textAlign='center';g.fillText(language.translate(text),256,88,486);
   g.clearRect(0,68,512,2);map.needsUpdate=true;
  };
  drawSign();
  document.addEventListener('localechange',drawSign);
  const label=mesh(p,new THREE.PlaneGeometry(2.4,.59),new THREE.MeshBasicMaterial({map,transparent:true,opacity:.76}),0,1.68,.056);
  label.rotation.z=-.015;p.rotation.z=.065;p.rotation.y=-Math.sign(x)*.22;
  cols.push({x0:x-.1,x1:x+.1,z0:z-.1,z1:z+.1,low:1});
 }
 sign(-3.8,42,'← CASA');sign(4,4,'GRANERO →');sign(-3.8,-53,'← CAPILLA');
 // Truck body, bed, glazing, wheel hubs and light assemblies.
 const truck=group(scene,2.5,0,80);
 const enamel=surface('dirt',0xbd4a30,1,1,.0015),chrome=surface('dirt',0x918d87,1,1,.002);
 // Sun-faded paint with rust blotches, scratches and road mud thrown up along the bottom.
 enamel.color.setHex(0x9b8f86);
 enamel.map=canvasTex(256,256,g=>{
  g.fillStyle='#a8452e';g.fillRect(0,0,256,256);
  for(let i=0;i<70;i++){g.fillStyle=`rgba(${rnd(90,140)|0},${rnd(40,62)|0},${rnd(22,34)|0},${rnd(.15,.55)})`;
   g.beginPath();g.ellipse(rnd(0,256),rnd(0,256),rnd(2,22),rnd(2,14),rnd(0,pi),0,2*pi);g.fill()}
  for(let i=0;i<90;i++){g.fillStyle=`rgba(210,170,140,${rnd(.05,.2)})`;g.fillRect(rnd(0,256),rnd(0,256),rnd(4,40),1)}
  const mud=g.createLinearGradient(0,256,0,120);mud.addColorStop(0,'rgba(52,40,28,.85)');mud.addColorStop(1,'rgba(52,40,28,0)');
  g.fillStyle=mud;g.fillRect(0,0,256,256)});
 enamel.specular.setHex(0x322a24);chrome.specular.setHex(0x67645e);chrome.shininess=54;
 const windshield=new THREE.MeshPhongMaterial({color:0x0d1921,specular:0x111a21,shininess:21});
 const shade=new THREE.MeshBasicMaterial({map:haloMap,color:0x000000,transparent:true,opacity:.98,depthWrite:false});
 const shadow=mesh(truck,new THREE.PlaneGeometry(5,9),shade,0,.025,0);
 shadow.rotation.x=-pi/2;shadow.renderOrder=1;
 cube(truck,iron,0,.48,0,1.68,.22,5.1);
 cube(truck,enamel,0,.87,-1,2,.72,3.3);
 cube(truck,enamel,0,1.23,-1.9,1.86,.15,1.44);
 const cab=cube(truck,windshield,0,1.59,-.22,1.86,.8,1.53);
 const xyz=cab.geometry.attributes.position;
 for(let i=0;i<xyz.count;i++){
  if(xyz.getZ(i)<0&&xyz.getY(i)>0)xyz.setZ(i,xyz.getZ(i)+.27)
 }
 cab.geometry.computeVertexNormals();
 for(const s of [-1,1]){
  rod(truck,tar,[s*.67,1.34,-.967],[s*.12,1.42,-.936],.019);
  rod(truck,chrome,[s*.65,1.32,-2.59],[s*.65,1.32,-1.16],.013);
  cube(truck,chrome,s*.943,1.245,-.16,.046,.047,1.45);
  cube(truck,tar,s*.958,.86,-.27,.114,.029,1.25);
 }
 rod(truck,iron,[.91,1.25,-1.15],[1.06,2.58,-.95],.012,.004);
 cube(truck,enamel,0,2,-.22,2.02,.09,1.74);
 cube(truck,wood,0,.69,1.63,2,.22,2.04);
 cube(truck,enamel,0,.98,2.56,2,.55,.13);
 for(const s of [-1,1]){
  cube(truck,enamel,.94*s,1.58,.53,.09,.8,.11);
  cube(truck,enamel,.94*s,1.62,-.855,.092,.84,.11).rotation.x=.33;
  cube(truck,enamel,s*.932,.98,1.6,.15,.55,1.94);
  cube(truck,chrome,s*.935,1.26,1.6,.16,.035,2);
  cube(truck,chrome,s*1.01,1.13,.23,.05,.05,.21);
  cube(truck,iron,s*1.07,1.4,-.84,.24,.17,.1);
  cube(truck,lit(0xff3712),s*.81,.98,2.64,.24,.24,.05);
  for(const z of [-1.69,1.78]){
   const r=ring(truck,tar,s,.48,z,.35,.145);r.rotation.y=pi/2;
   const fender=mesh(truck,new THREE.TorusGeometry(.54,.064,6,24,pi),enamel,s*1.01,.48,z);
   fender.rotation.y=pi/2;
   rod(truck,chrome,[s,.48,z],[s*1.12,.48,z],.23,.23,20);
   rod(truck,iron,[s*1.12,.48,z],[s*1.16,.48,z],.125);
  }
  const h=s<0?lamp:iron;
  rod(truck,chrome,[s*.76,1,-2.64],[s*.76,1,-2.71],.19,.19,24);
  rod(truck,h,[s*.76,1,-2.71],[s*.76,1,-2.72],.156,.156,24);
  cube(truck,chrome,0,.53,s*2.68,2.11,.17,.15);
 }
 cube(truck,tar,0,.93,-2.68,1.1,.48,.09);
 for(let i=0;i<6;i++)cube(truck,chrome,0,.73+i*.076,-2.73,1.08,.024,.03);
 halo(truck,-.76,1,-2.8,4.2,0xffb354,.91);
 const license=canvasTex(256,96,g=>{
  g.fillStyle='#b1aa86';g.fillRect(0,0,256,96);g.fillStyle='#262625';g.font='bold 58px monospace';g.fillText('R9  047',8,70)
 });
 const plate=mesh(truck,new THREE.PlaneGeometry(.54,.2),new THREE.MeshLambertMaterial({map:license}),0,.55,-2.78);
 plate.rotation.y=pi;
 cols.push({x0:1.4,x1:3.6,z0:77.2,z1:82.8,low:1});
 const head=new THREE.SpotLight(0xffcd84,3,48,.44,.8,1);
 head.position.set(1.74,1,77.16);head.target.position.set(.8,0,62);scene.add(head,head.target);
 const beam=new THREE.SpotLight(0xffefcf,1.65,19,.61,1,1.4);
 beam.position.set(.14,-.15,0);beam.target.position.set(0,-.16,-1);camera.add(beam,beam.target);scene.add(camera);
 // Folded cloth and patagium surfaces are parametrically sampled grids.
 function patch(parent,mat,nu,nv,point){
  const geo=new THREE.PlaneGeometry(1,1,nu,nv);
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)
   geo.attributes.position.setXYZ(j*(nu+1)+i,...point(i/nu,j/nv));
  geo.computeVertexNormals();mat.side=THREE.DoubleSide;return mesh(parent,geo,mat);
 }
 function creature(C){
  const skin=surface('dirt',0x8a7650,1,1,.014),leather=surface('dirt',0x4a3a2c,1,1,.008);
  skin.specular.setHex(0x191510);skin.shininess=9;
  const cloth=surface('sack',0x352a22,5,4,.008),felt=surface('sack',0x362e2b,1,1,.002);
  const membrane=surface('dirt',0x4f3b2b,2,2,.01);
  // Thin ragged patches transmit the moon behind the wing.
  membrane.alphaMap=canvasTex(256,128,g=>{
   g.fillStyle='white';g.fillRect(0,0,256,128);g.fillStyle='black';
   for(let i=0;i<32;i++){
    g.beginPath();g.ellipse(rnd(14,242),rnd(-4,62),rnd(.6,3.4),rnd(2,12),rnd(-.36,.36),0,2*pi);g.fill()
   }
  });
  membrane.alphaTest=.46;
  const twine=surface('straw',0xb39860,2,1,.003),scarf=surface('sack',0x2c221b,4,1,.006);
  const shirt=surface('sack',0x504434,3,3,.004);
  // A single tapered fibre mesh per joint keeps the torn outline inexpensive.
  function fibres(parent,mat,count,make){
   const xyz=[],uv=[];
   for(let i=0;i<count;i++){
    const [x,y,z,dx,dy,dz,w]=make(i);
    xyz.push(x-w,y,z,x+w,y,z,x+dx,y+dy,z+dz);
    uv.push(0,0,1,0,.5,1)
   }
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   g.computeVertexNormals();mat.side=THREE.DoubleSide;mesh(parent,g,mat)
  }
  C.tor=group(C.g,0,1.15,0);C.tor.scale.x=.88;
  const p=C.tor;
  oval(p,skin,0,.51,0,.27,.42,.16);
  oval(p,leather,0,.06,0,.274,.205,.169);
  rod(p,leather,[0,.12,0],[0,.21,0],.245,.235,22).scale.z=.77;
  const buckle=ring(p,brass,0,.16,.191,.046,.007);buckle.scale.y=.67;
  rod(p,skin,[0,.76,0],[0,1.12,.04],.184,.128,16);
  // Open duster with two irregular layers and raised lapels.
  for(const [length,radius,y] of [[1.82,.395,.91],[.47,.455,.92]]){
   const tear=Array.from({length:121},()=>rnd(0,length*.17));
   const coat=patch(p,cloth,120,14,(u,v)=>{
    const a=.53+u*(2*pi-1.06),r=radius+.032*Math.sin(a*18+v*2)+v*v*.16;
    return [r*Math.sin(a),y-v*length+tear[Math.round(u*120)]*v**7-.09*Math.abs(Math.sin(a)),r*.69*Math.cos(a)-v*v*.18];
   });
   if(length>1){
    // Keep the shoulders pinned as the hem trails behind the pelvis.
    coat.geometry.translate(0,-y,0);coat.position.y=y;C.coat=coat;
   }
  }
  // A buckled work shirt, wound neckerchief and laced opening.
  function shirtPoint(a,v){
   const fold=.015*Math.sin(17*a+9*v)+.009*Math.cos(24*v-3*a);
   const r=.233+.108*Math.sin(pi*v)+fold;
   return [Math.sin(a)*r,.94-v*.77,Math.cos(a)*(.174+.078*Math.sin(pi*v)+fold*.5)]
  }
  patch(p,shirt,64,28,(u,v)=>shirtPoint((u-.5)*2*pi,v));
  for(let j=0;j<3;j++){
   const loop=ring(p,scarf,0,.9+j*.043,.036,.215-j*.013,.05);
   loop.rotation.set(pi/2+.22-j*.08,.14*Math.sin(j*4),.02)
  }
  // Sew the crossed laces into the folds of the shirt in one draw.
  const laces=new THREE.BufferGeometry(),stitches=[],laceUV=[],indices=[];
  for(let row=0;row<14;row++)for(let i=0;i<=8;i++){
   const u=i/8,t=.2+Math.floor(row/2)*.095+u*.08;
   const [x,y,z]=shirtPoint((u-.5)*.29*(row%2?1:-1),t);
   const bow=z+.003+Math.sin(pi*u)*.014,n=stitches.length/3;
   stitches.push(x,y-.004,bow,x,y+.004,bow);laceUV.push(u,0,u,1);
   if(i)indices.push(n-2,n,n-1,n-1,n,n+1)
  }
  laces.setAttribute('position',new THREE.Float32BufferAttribute(stitches,3));
  laces.setAttribute('uv',new THREE.Float32BufferAttribute(laceUV,2));
  laces.setIndex(indices);laces.computeVertexNormals();mesh(p,laces,twine);
  C.tails=group(p,-.147,.92,.194);
  patch(C.tails,scarf,14,19,(u,v)=>[-.17*v+.145*u,.014*Math.sin(13*u)-v*(.55+.03*Math.sin(49*u)),.104*Math.sin(3*v)+.018*Math.cos(13*u+7*v)]);
  C.head=group(p,0,1.12,.083);
  const h=C.head;h.scale.set(1.14,1.24,1.14);
  oval(h,skin,0,.015,-.017,.163,.208,.161);
  const face=surface('face',0xd2c2a6,1,1,.006);
  face.emissiveMap=face.map;face.emissive.setHex(0x0b0806);face.shininess=14;face.specular.setHex(0x31211c);
  const mask=patch(h,face,66,60,(u,v)=>{
   const x=u*2-1,y=1-v*2;
   const bulge=(a,b,w,d)=>Math.exp(-((x-a)**2/w+(y-b)**2/d));
   const width=.173*(1-.36*v**4);
   const z=.164*Math.sqrt(Math.max(0,1-x*x))+.043*bulge(0,.11,.037,.13)
    +.024*bulge(0,-.36,.32,.06)-.025*bulge(Math.sign(x)*.46,.53,.04,.037);
   return [x*width,.196*y,z*(1-.24*y*y)+.017];
  });
  // Raise the painted brow, nose and cheekbones and sink the sockets and mouth so light shapes the face.
  new THREE.ImageLoader().load('assets/face.webp',img=>{
   const n=64,c=document.createElement('canvas');c.width=c.height=n;
   const g=c.getContext('2d');g.filter='blur(1px)';g.drawImage(img,0,0,n,n);
   const d=g.getImageData(0,0,n,n).data,pos=mask.geometry.attributes.position;
   for(let j=0;j<=60;j++)for(let i=0;i<=66;i++){
    const u=i/66,v=j/60,k=(Math.min(n-1,v*n|0)*n+Math.min(n-1,u*n|0))*4;
    const lum=(d[k]+d[k+1]+d[k+2])/765,at=j*67+i;
    pos.setZ(at,pos.getZ(at)+(lum-.4)*.06*Math.sin(pi*u)*Math.sin(pi*v))
   }
   pos.needsUpdate=true;mask.geometry.computeVertexNormals()
  });

  const hat=group(h,0,.158,0);hat.rotation.x=-.09;hat.rotation.z=-.046;
  patch(hat,felt,64,7,(u,v)=>{
   const a=u*2*pi,r=.154+v*.238;
   return [Math.sin(a)*r,v*v*(.038*Math.sin(a)**2-.018*Math.cos(a)),Math.cos(a)*r];
  });
  rod(hat,felt,[0,-.006,0],[0,.18,-.01],.193,.15,36);
  oval(hat,felt,0,.172,-.01,.151,.034,.15);
  rod(hat,leather,[0,.006,0],[0,.055,-.003],.198,.187,36);
  fibres(hat,twine,132,()=>{
   const a=rnd(0,2*pi),r=.386;
   return [Math.sin(a)*r,.038*Math.sin(a)**2-.018*Math.cos(a),Math.cos(a)*r,
    .038*Math.sin(a),rnd(-.035,.023),.038*Math.cos(a),.004]
  });
  for(let j=0;j<2;j++)ring(hat,twine,0,.025+j*.012,0,.197-j*.003,.005).rotation.x=pi/2;
  fibres(h,felt,120,()=>{
   const a=rnd(.96,2*pi-.96);
   return [.177*Math.sin(a),.113,.154*Math.cos(a),rnd(-.061,.061),rnd(-.56,-.21),rnd(-.09,.052),rnd(.002,.013)]
  });
  for(const s of [-1,1]){
   const side=s<0?'L':'R';
   // Let the original painted iris show through the reflected glow.
   halo(h,s*.077,.103,.144,.052,0xff9728,.49);
   oval(h,lamp,s*.077-.003,.106,.141,.0017,.0014,.0016);
   oval(h,skin,s*.16,.03,0,.028,.053,.037);
   fibres(h,leather,38,()=>[s*rnd(.135,.157),rnd(.04,.087),rnd(.065,.094),s*rnd(-.025,.033),rnd(-.31,-.14),rnd(.015,.063),.006]);
   fibres(p,twine,85,()=>[s*rnd(.24,.38),rnd(.79,.92),rnd(-.11,.08),s*rnd(.04,.31),rnd(-.24,.19),rnd(-.16,.14),rnd(.002,.006)]);
   patch(p,cloth,10,26,(u,v)=>[s*(.12+.23*u+.085*Math.sin(v*pi)),1.055-v*.73-u*.11,.09+.117*Math.sin(pi*v)+.087*(1-u)+.015*Math.sin(10*u)]);
   rod(p,cloth,[s*.166,.97,.118],[s*.27,.62,.195],.092,.05);
   const leg=C['l'+side]=group(C.g,s*.147,1.15,0);
   rod(leg,leather,[0,0,0],[0,-.55,0],.141,.096,15);
   const knee=C['k'+side]=group(leg,0,-.52,0);
   rod(knee,leather,[0,0,0],[0,-.50,0],.101,.074,15);
   rod(knee,felt,[0,-.29,0],[0,-.54,0],.109,.094,16);
   const boot=C['boot'+side]=group(knee,0,-.5,0);
   oval(boot,leather,0,-.03,.049,.115,.094,.192);
   oval(boot,tar,0,-.09,.051,.118,.039,.2);
   const arm=C['a'+side]=group(p,s*.35,.763,0);
   oval(arm,cloth,0,0,0,.151,.155,.147);
   patch(arm,cloth,16,16,(u,v)=>{
    const a=u*2*pi,r=.143-.042*v+.012*Math.sin(25*v+3*Math.sin(a))+.006*Math.cos(8*a);
    return [s*.09*v+r*Math.cos(a),-.405*v,r*Math.sin(a)-.06*v]
   });
   const elbow=C['e'+side]=group(arm,s*.09,-.37,-.06);
   fibres(elbow,twine,52,()=>[rnd(-.068,.068),-.38,rnd(.08,.158),s*rnd(-.1,.1),rnd(-.24,-.035),rnd(-.07,.09),.004]);
   patch(elbow,cloth,16,18,(u,v)=>{
    const a=2*pi*u,r=.11-.019*v+.013*Math.sin(v*31-3*Math.sin(a))+.014*v**8;
    return [s*.012*v+r*Math.cos(a),.044-.46*v-.019*Math.sin(7*a)*v**10,.108*v+r*Math.sin(a)]
   });
   for(let k=0;k<5;k++)rod(elbow,cloth,[s*.1,.015,k*.04-.08],[s*rnd(.05,.12),rnd(-.47,-.16),k*.04-.03],.025,.002);
   oval(elbow,skin,s*.009,-.474,.14,.063,.109,.079);
   for(let k=0;k<4;k++){
    const x=s*(-.043+k*.032),y=-.67+Math.abs(k-1)*.019;
    rod(elbow,skin,[x,-.53,.15],[x,y,.172],.021,.013);
    rod(elbow,leather,[x,y,.172],[x,y-.04,.218],.013,.001);
   }
   rod(elbow,skin,[-s*.036,-.45,.173],[-s*.063,-.555,.254],.03,.009);
   const wing=C['w'+side]=group(p,s*.18,.72,-.23);
   const ribs=[[.03,-.91],[.65,-.68],[1.32,-.35],[2.06,.02],[2.82,.61]];
   const root=[s*.76,1,-.21];
   rod(wing,leather,[0,-.24,0],root,.077,.044);
   for(let i=0;i<ribs.length;i++){
    const end=([x,y])=>[s*x,y,-x*.12];
    const a=end(ribs[i]);rod(wing,leather,root,a,.038,.008);
    if(!i)continue;
    const b=end(ribs[i-1]);
    patch(wing,membrane,16,8,(u,v)=>{
     const scallop=Math.sin(pi*u);
     return root.map((r,j)=>r*(1-v)+v*(a[j]*u+b[j]*(1-u))+
       (j===1?(.29*scallop+.04*Math.sin(46*u)*scallop)*v**4:j===2?-.18*scallop*v:0));
    });
   }
  }
 }
 const grime=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(8,128,g=>{
  const r=g.createLinearGradient(0,128,0,0);
  r.addColorStop(0,'rgba(16,12,8,.72)');r.addColorStop(.4,'rgba(16,12,8,.28)');r.addColorStop(1,'rgba(16,12,8,0)');
  g.fillStyle=r;g.fillRect(0,0,8,128)})});
 function decorateBuilding(b,h,rise){
  weather.shelter(b);
  const {cx:x,cz:z,w,d,name}=b,front=z+d/2;
  const barn=name==='granero',chapel=name==='capilla';
  const plank=surface('boards',barn?0xc05438:chapel?0xa49f96:0xfff7dd,Math.round(w/3),1);
  const pitch=Math.atan2(rise,w/2),ridge=h+rise;
  const windows=new THREE.MeshBasicMaterial({map:canvasTex(128,192,g=>{
   const glow=g.createRadialGradient(45,120,4,62,94,120);
   glow.addColorStop(0,'#f6dcaa');glow.addColorStop(.57,chapel?'#b8784a':'#a0643a');glow.addColorStop(1,'#291922');
   g.fillStyle=glow;g.fillRect(0,0,128,192);
   for(let i=0;i<240;i++){
    g.fillStyle='rgba(37,23,15,'+rnd(.04,.18)+')';
    g.fillRect(rnd(0,128),rnd(-45,192),rnd(1,4),rnd(4,72));
   }
   g.fillStyle='#150e0d';
   for(let i=0;i<9;i++){
    const left=i*8;
    g.beginPath();g.moveTo(left,0);g.lineTo(left+4,rnd(3,68));g.lineTo(left+8,0);g.fill();
   }
  })});
  cube(scene,surface('boards',0x967a57,4,4),x,.005,z,w,.046,d);
  // Stone footings and a band of rain-splash grime ground each wall, broken at the two doors.
  const footing=surface('stone',0xa39c90,5,.4),off=w/2+.17,run=(a,b)=>[(a+b)/2,b-a];
  for(const [wz,door,width,turn] of [[front+.17,x,2.4,0],[z-d/2-.17,x+2.35,1.8,pi]])
   for(const [mx,len] of [run(x-off,door-width/2),run(door+width/2,x+off)]){
    cube(scene,footing,mx,.2,wz+Math.sign(wz-z)*.05,len,.4,.14);
    mesh(scene,new THREE.PlaneGeometry(len,1.4),grime,mx,1.1,wz+Math.sign(wz-z)*.01).rotation.y=turn;
   }
  for(const s of [-1,1]){
   cube(scene,footing,x+s*(off+.05),.2,z,.14,.4,d+.48);
   mesh(scene,new THREE.PlaneGeometry(d+.3,1.4),grime,x+s*(off+.01),1.1,z).rotation.y=s*pi/2;
  }
  for(const s of [-1,1]){
   const roof=cube(scene,surface('roof',0x8a7f78,3,4,0,pi/2),x+s*w/4,h+rise/2,z,Math.hypot(w/2,rise)+.96,.21,d+1.15);
   roof.rotation.z=-s*pitch;
   for(const side of [-1,1]){
    const f=z+side*(d/2+.17);
    const gable=new THREE.BufferGeometry();
    gable.setAttribute('position',new THREE.Float32BufferAttribute([-w/2,0,0,w/2,0,0,0,rise,0],3));
    gable.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));gable.computeVertexNormals();
    plank.side=THREE.DoubleSide;
    if(s===1)mesh(scene,gable,plank,x,h,f);
    cube(scene,wood,x+s*w/2,h/2,f,.22,h,.18);
    rod(scene,trim,[x,h+rise,f+side*.3],[x+s*(w/2+.34),h-.26,f+side*.3],.134);
   }
   cube(scene,trim,x+s*1.15,1.35,front+.2,.19,2.7,.25);
   const wx=x+s*w*.296,wy=barn?3:1.85;
   cube(scene,wood,wx,wy,front+.18,1.88,1.82,.15);
   cube(scene,windows,wx,wy,front+.27,1.58,1.52,.05);
   halo(scene,wx,wy,front+.44,4.9,0xff8a36,.15);
   cube(scene,wood,wx,wy,front+.31,.075,1.6,.08);
   cube(scene,wood,wx,wy,front+.31,1.68,.087,.08);
   cube(scene,trim,wx,wy-.91,front+.31,2,.1,.4);
   if(!chapel)cube(scene,wood,wx,wy-.16,front+.43,2.05,.245,.08).rotation.z=s*.24;
   if(!chapel&&!barn){
    cube(scene,trim,x+s*2.16,1.43,front+1.94,.18,2.86,.18);
    cols.push({x0:x+s*2.16-.09,x1:x+s*2.16+.09,z0:front+1.85,z1:front+2.03});
   }
   if(barn)for(let i=0;i<3;i++)
    cube(scene,wood,x+s*(2.1+i*2.8),h/2,front+.25,.16,h,.2);
  }
  cube(scene,trim,x,2.67,front+.19,2.52,.17,.25);
  cube(scene,wood,x,h,front+.22,w+.16,.23,.22);
  if(!barn&&!chapel)cube(scene,wood,x,2.94,front+1,5.25,.15,2.48).rotation.x=.12;
  if(barn){
   cube(scene,wood,x,h+1.7,front+.21,2.7,2.7,.16);
   for(const s of [-1,1])cube(scene,trim,x,h+1.7,front+.32,.16,3.52,.09).rotation.z=s*pi/4;
  }
  if(chapel){
   for(const s of [-1,1])cube(scene,glass,x+s*.49,10.5,front+1.64,.55,1.8,.09);
   cube(scene,wood,x,11.88,front+.4,2.8,.18,2.8);
   cube(scene,wood,x,2.59,z-8.73,.14,2.65,.1);
   cube(scene,wood,x,3.04,z-8.73,1.39,.15,.12);
  }
  // Repeated fittings use room-local instance transforms. Keep floor space
  // free except for existing furniture and the flat chapel runner.
  const fittings=new Map(),pose=new THREE.Object3D(),back=-d/2;
  function plankAt(mat,px,py,pz,width,height,depth,roll=0){
   pose.position.set(px,py,pz);pose.rotation.z=roll;pose.scale.set(width,height,depth);
   pose.updateMatrix();
   if(!fittings.has(mat))fittings.set(mat,[]);
   fittings.get(mat).push(pose.matrix.clone());
  }
  // A roof vent, a stopped clock and a crooked chimney mark the three skylines.
  plankAt(iron,0,ridge+.17,0,.27,.14,d+1.17);
  if(barn){
   plankAt(wood,0,ridge+.67,0,1.9,1.45,1.9);
   for(const s of [-1,1])for(let i=0;i<5;i++){
    plankAt(iron,0,ridge+.46+i*.17,s*.97,1.58,.1,.1);
    plankAt(iron,s*.97,ridge+.46+i*.17,0,.1,.1,1.58);
   }
   mesh(scene,new THREE.ConeGeometry(1.83,1.32,4),iron,x,ridge+2.05,z).rotation.y=pi/4;
   plankAt(iron,0,ridge+3,0,.06,1.36,.06);
   plankAt(iron,.16,ridge+3.39,0,1.25,.065,.05);
   plankAt(paint,.67,ridge+3.39,0,.49,.36,.065);
  }else if(chapel){
   const face=new THREE.MeshBasicMaterial({map:canvasTex(256,256,g=>{
    g.translate(128,128);g.fillStyle='#baa572';g.fillRect(-128,-128,256,256);
    g.fillStyle='#211814';
    for(let i=0;i<12;i++){g.fillRect(-4,-118,8,23);g.rotate(pi/6)}
    g.rotate(47*pi/30);g.fillRect(-4,-91,8,111);
    g.rotate((11+47/60)*pi/6-47*pi/30);g.fillRect(-6,-65,12,83);
   })});
   mesh(scene,new THREE.CircleGeometry(.73,36),face,x,8.38,front+1.62);
   ring(scene,brass,x,8.38,front+1.63,.74,.06);
   for(let i=0;i<8;i++)plankAt(wood,0,9.69+.22*i,d/2+1.7,1.65,.1,.08);
  }else{
   plankAt(paint,-3.5,ridge-.86,-2,.88,2.78,.94,.04);
   plankAt(iron,-3.55,ridge+.51,-2,1.09,.17,1.14,.04);
   plankAt(wood,0,h+1.24,d/2+.21,1.46,1.69,.14);
   plankAt(windows,0,h+1.24,d/2+.3,1.16,1.41,.07);
   for(let i=-2;i<=2;i++)plankAt(wood,0,h+1.24+i*.25,d/2+.38,1.36,.115,.08,.045*i);
  }
  const panes=new THREE.MeshBasicMaterial({map:canvasTex(128,256,g=>{
   // Cool moonlight through cracked, leaded glass.
   const sky=g.createLinearGradient(0,0,0,256);
   sky.addColorStop(0,'#202f39');sky.addColorStop(.65,'#637e82');sky.addColorStop(1,'#1d3238');
   g.fillStyle=sky;g.fillRect(0,0,128,256);
   if(chapel){
    for(let i=-1;i<=5;i++)for(let j=-1;j<=9;j++){
     g.fillStyle=['#795031','#823c30','#295065','#61777a'][(i*7+j*13+32)%4];
     g.beginPath();g.moveTo(32*i,32*j);g.lineTo(32*i+16,32*j+30);
     g.lineTo(32*i,32*j+60);g.lineTo(32*i-16,32*j+30);g.fill();
    }
    g.fillStyle='#c79a59';g.fillRect(55,54,18,155);g.fillRect(20,93,88,17);
   }
   g.strokeStyle='#101817';g.lineWidth=3;
   for(let i=0;i<5;i++){
    g.beginPath();g.moveTo(0,80*i);g.lineTo(128,80*i);g.stroke();
   }
   for(let i=0;i<3500;i++){
    g.fillStyle='rgba(10,14,16,'+rnd(0,.5)+')';
    g.fillRect(rnd(0,128),rnd(0,256),rnd(1,3),rnd(1,7));
   }
  })});
  const windowHeight=chapel?2.5:1.5,windowY=barn?3.3:chapel?2.56:1.8;
  for(const s of [-1,1]){
   const side=s*(w/2-.19);
   plankAt(wood,side,.13,0,.095,.23,d-.32);
   for(const v of [-.24,0,.24]){
    const pz=d*v;
    const outer=s*(w/2+.19);
    plankAt(wood,outer,windowY,pz,.11,windowHeight+.22,1.45);
    plankAt(windows,outer+s*.07,windowY,pz,.055,windowHeight,1.24);
    plankAt(wood,outer+s*.12,windowY,pz,.06,windowHeight,.055);
    plankAt(wood,outer+s*.12,windowY,pz,.06,.08,1.28);
    plankAt(trim,outer+s*.09,windowY-windowHeight/2,pz,.32,.105,1.56);
    plankAt(panes,side,windowY,pz,.085,windowHeight,1.24);
    for(const k of [-1,1]){
     plankAt(wood,side,windowY,pz+k*.66,.15,windowHeight+.16,.1);
     plankAt(wood,side,windowY+k*windowHeight/2,pz,.18,.095,1.41);
    }
    if(!chapel){
     plankAt(iron,side,windowY,pz,.115,windowHeight,.045);
     plankAt(wood,side-s*.08,windowY-.23,pz,.09,.18,1.52);
    }
   }
  }
  for(let pz=back+1;pz<d/2-.6;pz+=3){
   plankAt(wood,0,h-.21,pz,w-.31,.22,.19);
   for(const s of [-1,1]){
    plankAt(wood,s*(w/2-.22),h/2,pz,.16,h-.2,.21);
    if(barn||chapel)plankAt(wood,s*(w/2-1.04),h-.96,pz,2.25,.18,.14,-s*.76);
   }
  }
  if(chapel){
   const carpet=surface('sack',0x8a352f,2,12,.002);
   plankAt(carpet,0,.035,.76,1.59,.01,15.96);
   for(const s of [-1,1]){
    plankAt(brass,s*.722,.042,.76,.026,.006,15.96);
    for(let row=-2;row<=6;row+=2){
     plankAt(wood,s*2.8,.95,row+.24,3.2,.39,.12);
     plankAt(trim,s*2.8,1.146,row+.24,3.2,.05,.14);
    }
   }
   for(const dx of [-.5,.4,.8]){
    plankAt(brass,dx,1.04,-7.6,.13,.06,.13);
    halo(scene,x+dx,1.27,z-7.6,.53,0xffaf49,.81);
   }
  }else if(barn){
   // Rails, loft timbers and a suspended lantern cage.
   for(const s of [-1,1]){
    plankAt(wood,s*(w/2-1.25),3.98,0,2.15,.21,d-.42);
    for(let j=0;j<8;j++)plankAt(wood,s*(w/2-2.28),4.36,j*1.85-6.45,.13,.82,.13);
    plankAt(wood,s*(w/2-2.28),4.72,0,.15,.11,d-.42);
   }
   plankAt(iron,0,4.29,0,.036,1.42,.036);
   for(const k of [-1,1])plankAt(iron,0,3.45+k*.18,0,.34,.05,.34);
   for(const dx of [-.13,.13])for(const dz of [-.13,.13])plankAt(iron,dx,3.45,dz,.025,.36,.025);
   halo(scene,x,3.44,z,2.35,0xffad50,.61);
   for(const dx of [-4.98,-4.54]){
    plankAt(wood,dx,1.82,back+.22,.082,3.61,.11);
   }
   for(let j=1;j<=10;j++)plankAt(trim,-4.76,.32*j,back+.23,.47,.046,.06);
  }else{
   // Pinned missing persons notices above the desk.
   const portrait=new THREE.MeshLambertMaterial({map:canvasTex(96,96,g=>{
    g.fillStyle='#87765c';g.fillRect(0,0,96,96);
    g.fillStyle='#2a211c';g.beginPath();g.ellipse(48,93,40,22,0,0,pi*2);g.fill();
    g.fillRect(38,44,20,36);g.beginPath();g.ellipse(48,41,19,25,0,0,pi*2);g.fill();
    g.fillStyle='#c2aa84';
    for(let k=0;k<800;k++)g.fillRect(rnd(0,96),rnd(0,96),.75,.75);
    g.lineWidth=5;g.strokeStyle='#631f12';g.beginPath();
    g.moveTo(15,18);g.lineTo(74,66);g.moveTo(80,12);g.lineTo(22,75);g.stroke();
   })});
   plankAt(wood,-4,1.91,back+.18,2.44,1.36,.05);
   for(let j=0;j<7;j++){
    const dx=-4.97+j%4*.6,dy=j<4?2.17:1.6,angle=rnd(-.15,.15);
    plankAt(trim,dx,dy,back+.217,.39,.51,.012,angle);
    plankAt(portrait,dx,dy+.044,back+.23,.257,.233,.01,angle);
    plankAt(paint,dx,dy+.217,back+.24,.033,.032,.012);
    for(let line=0;line<3;line++)plankAt(iron,dx,dy-.118-line*.037,back+.23,.235,.012,.007,angle);
   }
   for(let j=0;j<3;j++){
    plankAt(wood,4.4,.2+.305*j,back+.917,1.68,.26,.06);
    plankAt(brass,4.4,.2+.305*j,back+.97,.22,.046,.05);
   }
   plankAt(trim,-4.46,.855,-4,.36,.009,.27);
  }
  // The trail enters the front door and vanishes halfway across the room.
  const dirt=canvasTex(512,512,g=>{
   g.scale(512/w,512/d);
   for(let i=0;i<d*.85;i++){
    g.save();g.translate(w/2+(i%2?.13:-.13)+.42*Math.sin(i*.35),d-.45-i*.61);
    g.rotate(rnd(-.18,.2));g.fillStyle='rgba(20,13,8,'+(.74-i*.035)+')';
    g.beginPath();g.ellipse(0,-.058,.063,.102,0,0,2*pi);g.fill();
    g.fillRect(-.05,.063,.1,.075);
    for(let j=0;j<24;j++)g.fillRect(rnd(-.13,.13),rnd(-.22,.22),.023,.021);
    g.restore();
   }
   for(const s of [-1,1])for(const v of [-.24,0,.24]){
    g.save();g.translate(s===1?0:w,d*(.5+v));g.transform(s,.36,0,1,0,0);
    const tint=g.createLinearGradient(0,0,3.6,0);
    tint.addColorStop(0,chapel?'#e099493b':'#92def538');tint.addColorStop(1,'#92def500');
    g.fillStyle=tint;
    for(const j of [-.62,.04])for(const k of [0,1.81])g.fillRect(k,j,1.68,.57);
    g.restore();
   }
  });
  const tracks=mesh(scene,new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:dirt,transparent:true,depthWrite:false}),x,.052,z);
  tracks.rotation.x=-pi/2;tracks.castShadow=false;
  for(const [mat,poses] of fittings){
   const geo=new THREE.BoxGeometry();
   const bounds=new THREE.Box3(),part=new THREE.Box3();geo.computeBoundingBox();
   for(const m of poses)bounds.union(part.copy(geo.boundingBox).applyMatrix4(m));
   geo.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
   const batch=new THREE.InstancedMesh(geo,mat,poses.length);
   batch.frustumCulled=true;batch.position.set(x,0,z);batch.receiveShadow=true;
   poses.forEach((m,i)=>batch.setMatrixAt(i,m));scene.add(batch);
  }
  // Overhead lighting with a visible fitting and a pool of warm light.
  cube(scene,lamp,x,2.48,front+.34,.31,.13,.25);
  halo(scene,x,2.45,front+.54,3.8);
  const light=new THREE.PointLight(0xffac64,1.6,9,1.4);
  light.position.set(x,2.37,front+1);scene.add(light);
  if(!barn&&!chapel){
   const bulb=new THREE.PointLight(0xffb15d,1.8,11,1.6);
   bulb.position.set(x-3,2.39,z-3);scene.add(bulb);
   rod(scene,iron,[x-3,h,z-3],[x-3,2.65,z-3],.022);
   oval(scene,lamp,x-3,2.55,z-3,.1,.13,.1);
   halo(scene,x-3,2.43,z-3,2);
  }
 }
 // Keep detailed, wind-deformed stalks close to the player. Far rows
 // use one cutout per plant, grouped into separately culled field cells.
 const cells=[];
 function crops(fields,cornAt){
  const positions=[],colors=[],leafUV=[];
  function vertex(v,c,u=0,w=0){
   positions.push(...v);colors.push(c,c*.91,c*.63);leafUV.push(u,w)
  }
  for(let i=0;i<3;i++){
   const a=i*2*pi/3,b=a+2*pi/3;
   const root=t=>[.021*Math.cos(t),0,.021*Math.sin(t)];
   for(const p of [root(a),root(b),[0,2.78,0]])vertex(p,.67);
  }
  for(let i=0;i<13;i++){
   const a=i*2.42,y=.22+i*.18,len=rnd(.6,.94)*(1-i*.024);
   function leaf(t,s){
    const w=.074*s*Math.sin(pi*t)**.6,r=t*len;
    return [r*Math.cos(a)-w*Math.sin(a),y+(.53+i*.018)*t-1.01*t*t+.21*Math.sin(t*pi)+w*.38*Math.sin(8*t+a),r*Math.sin(a)+w*Math.cos(a)];
   }
   for(let k=0;k<5;k++){
    const t=k/5,d=t+.2;
    for(const [u,s] of [[t,-1],[t,1],[d,1],[t,-1],[d,1],[d,-1]])
     vertex(leaf(u,s),(.79+i*.025)*(1+.15*s),u,(1+s)*.5);
   }
  }
  for(let i=0;i<9;i++){
   const a=i*2.4;
   for(const s of [-1,1])vertex([.018*s,2.44,0],.82);
   vertex([.17*Math.cos(a),rnd(2.68,2.91),.17*Math.sin(a)],1);
  }
  const close=new THREE.BufferGeometry();
  close.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  close.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));close.computeVertexNormals();
  close.setAttribute('uv',new THREE.Float32BufferAttribute(leafUV,2));
  const stalk=new THREE.MeshLambertMaterial({map:new THREE.TextureLoader().load('assets/straw.webp'),vertexColors:true,side:THREE.DoubleSide});
  stalk.map.repeat.set(.65,.08);
  stalk.onBeforeCompile=shader=>{
   shader.uniforms.wind=time;
   shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float gust=wind*1.8+instanceMatrix[3].x*.57+instanceMatrix[3].z*.39;
    transformed.x+=position.y*position.y*.017*(sin(gust)+.4*sin(gust*2.6));
   `);
  };
  const cutout=new THREE.TextureLoader().load('assets/maize.webp');
  const far=new THREE.PlaneGeometry(1.82,2.86,1,3);far.translate(0,1.39,0);
  const dry=new THREE.MeshLambertMaterial({map:cutout,alphaTest:.46,side:THREE.DoubleSide});
  dry.onBeforeCompile=stalk.onBeforeCompile;
  const o=new THREE.Object3D();
  for(const [x0,x1,z0,z1] of fields)for(let x=x0;x<x1;x+=10)for(let z=z0;z<z1;z+=10){
   const pts=[];
   for(let i=x;i<Math.min(x+10,x1);i++)for(let j=z;j<Math.min(z+10,z1);j++){
    const a=i+rnd(.1,.9),b=j+rnd(.1,.9);
    if(cornAt(a,b))pts.push([a,b]);
   }
   if(!pts.length)continue;
   const m=new THREE.InstancedMesh(far,dry,pts.length);
   pts.forEach(([a,b],i)=>{
    o.position.set(a,0,b);o.rotation.set(rnd(-.08,.08),rnd(0,pi),rnd(-.08,.08));
    o.scale.set(1,rnd(.76,1.13),1);o.updateMatrix();m.setMatrixAt(i,o.matrix);
   });
   m.frustumCulled=false;m.receiveShadow=true;scene.add(m);
   cells.push({m,center:new V(x+5,1,z+5)});
  }
  const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),sphere=new THREE.Sphere(new V(),8);
  return ()=>{
   camera.updateMatrixWorld();frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const {m,center} of cells){
    const d=center.distanceTo(camera.position);
    sphere.center.copy(center);
    m.visible=d<65&&frustum.intersectsSphere(sphere);
    if(!m.visible)continue;
    const near=d<(touch?11:14);
    m.geometry=near?close:far;m.material=near?stalk:dry;
   }
  };
 }
 const context={scene,camera,cols,group,mesh,cube,rod,ring,halo,canvasTex,surface,wood,iron,tar,brass,touch};
 const landmarks=[buildSilos(context),buildWell(context),buildMemorial(context)];
 const valley=buildValley(context,crowns,time);
 const dust=new THREE.BufferGeometry();
 dust.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:420},()=>[rnd(-15,15),rnd(.1,7),rnd(-15,15)]).flat(),3));
 const motes=new THREE.Points(dust,new THREE.PointsMaterial({color:0xffe9bd,size:.02,transparent:true,opacity:.28,depthWrite:false,map:haloMap}));
 scene.add(motes);
 function update(t,steady){
  motes.position.set(camera.position.x+Math.sin(t*.31)*3,Math.sin(t*.7)*.25,camera.position.z);
  motes.rotation.y=.02*t;
  mill.visible=camera.position.distanceToSquared(mill.position)<95*95;
  rotor.rotation.z=-.47*t+.18*Math.sin(t*.86);
  sodium.intensity=4.4+.19*Math.sin(t*5.1);
  for(const animate of landmarks)animate(t,steady);
  valley.update();
  return weather.update(t,steady);
 }
 // The farm is mostly static. Batch boxes by material within each
 // 25 m cell, keeping animated props and interactables independent.
 function batchScenery(){
  valley.shadeGround(ground);
  const groups=new Map(),unit=new THREE.BoxGeometry();
  for(const child of scene.children){
   if(child.isInstancedMesh||child.geometry?.type!=='BoxGeometry'||child.material.transparent)continue;
   const pos=child.position;
   const key=[child.material.uuid,Math.floor(pos.x/25),Math.floor(pos.z/25),child.castShadow].join('/');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(child);
  }
  const nearby=[];
  for(const m of scene.children){
   if(!m.isInstancedMesh||!m.geometry.boundingSphere)continue;
   if(m.geometry.type==='CylinderGeometry'||m.geometry.type==='BoxGeometry'){
    nearby.push([m,m.geometry.boundingSphere.clone().translate(m.position)]);
   }
  }
  for(const batch of groups.values()){
   if(batch.length<3)continue;
   const first=batch[0],instances=new THREE.InstancedMesh(unit,first.material,batch.length);
   instances.castShadow=first.castShadow;instances.receiveShadow=true;instances.frustumCulled=false;
   const bounds=new THREE.Box3();
   batch.forEach((m,i)=>{
    const {width,height,depth}=m.geometry.parameters;
    m.updateMatrixWorld();bounds.expandByObject(m);
    instances.setMatrixAt(i,m.matrix.clone().scale(new V(width,height,depth)));
    scene.remove(m);
   });
   scene.add(instances);
   nearby.push([instances,bounds.getBoundingSphere(new THREE.Sphere())]);
  }
  for(const child of scene.children){
   if(!child.isMesh||child.isInstancedMesh||child===sky||child===road||child===ground)continue;
   child.updateMatrixWorld();
   nearby.push([child,new THREE.Box3().setFromObject(child).getBoundingSphere(new THREE.Sphere())]);
  }
  const frustum=new THREE.Frustum(),vp=new THREE.Matrix4();
  return function(visibleRange){
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const [m,bounds] of nearby){
    const distance=camera.position.distanceTo(bounds.center)-bounds.radius;
    m.visible=distance<visibleRange&&(distance<30||frustum.intersectsSphere(bounds));
   }
  };
 }
 return {batchScenery,head,beam,creature,crops,decorateBuilding,surface,update,halo,cube,rod,wood,trim,brass,truck};
}
