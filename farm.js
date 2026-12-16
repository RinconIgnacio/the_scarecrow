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
 for(const [x,z] of [[-26,-82],[-4,-84],[-30,-58],[-22,40],[-44,22],[22,-2],[52,-24],[10,92],[-12,96],[-7.5,-30],[14,-40],[7.2,53],[-7,63],[-6,4],[7,26],[-10,43],[12,8],[-6,-56]])tree(Math.abs(x)<=10?x+roadX(z):x,z,rnd(3,5));
 // The road runs on out of the farm north and south: the belt leaves it clear.
 for(let i=-110;i<118;i+=9)for(const s of [-1,1]){tree(Math.abs(i-roadX(s*110))<6?roadX(s*110)+Math.sign(i-roadX(s*110))*6.5:i,s*rnd(109,117),rnd(3,7));tree(s*rnd(109,117),i+4.5,rnd(3,7))}
 // The farm ends at a rail fence just inside that tree belt. Its inner face holds a player (radius .35) to +-105 m,
 // where the creature's world ends (EDGE in game.js). The road leaves north and south through an open gateway
 // (no post or rails over it); the collider stays across it,
 // and game.js eases her to a stop there with a line (GATE_EASE).
 const FENCE=105.44,spans=70,span=2*FENCE/spans,pose=new THREE.Object3D();
 const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.17,1.3,.16),wood,4*(spans+1)),rails=new THREE.InstancedMesh(new THREE.BoxGeometry(.075,.135,span+.07),trim,8*spans);
 let nPost=0,nRail=0;
 const put=(m,i,x,y,z,turn,tilt)=>{pose.position.set(x,y,z);pose.rotation.set(tilt,turn,turn?0:tilt);pose.updateMatrix();m.setMatrixAt(i,pose.matrix)};
 for(const [alongX,s] of [[0,-1],[0,1],[1,-1],[1,1]]){
  const at=t=>alongX?[t,s*FENCE]:[s*FENCE,t];
  for(let i=0;i<=spans;i++){
   const t=-FENCE+i*span,[x,z]=at(t),gate=u=>alongX&&Math.abs(u-roadX(s*FENCE))<span*.9,tilt=rnd(-.13,.13);if(!gate(t))put(posts,nPost++,x,.62,z,0,tilt);
   if(i<spans)for(const y of [.44,1]){const [x,z]=at(t+span/2),lean=rnd(-.035,.035);if(!gate(t+span/2))put(rails,nRail++,x,y,z,alongX?pi/2:0,lean)}
  }
  // Full height for the player and the creature; a bottle flies over the rails.
  cols.push(alongX?{x0:-FENCE,x1:FENCE,z0:s*FENCE-.09,z1:s*FENCE+.09,top:1.3}:{x0:s*FENCE-.09,x1:s*FENCE+.09,z0:-FENCE,z1:FENCE,top:1.3});
 }
 posts.count=nPost;rails.count=nRail;
 for(const m of [posts,rails]){m.frustumCulled=false;m.castShadow=m.receiveShadow=true;scene.add(m)}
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
 const poleX=z=>roadX(z)-(z===-32?7:6);
 for(let z=-110;z<=110;z+=26){
  const pole=poleX(z);
  rod(scene,wood,[pole,0,z],[pole,8,z],.16,.11);
  cols.push({x0:pole-.15,x1:pole+.15,z0:z-.15,z1:z+.15});
  cube(scene,wood,pole,7.6,z,2,.15,.15);
  for(const dx of [-.86,-.5,.5,.86]){
   const x=pole+dx;
   rod(scene,iron,[x,7.6,z],[x,7.91,z],.07);
   if(z<98){
    const next=poleX(z+26)+dx;
    const path=new THREE.QuadraticBezierCurve3(new V(x,7.9,z),new V((x+next)*.5,5.7,z+13),new V(next,7.9,z+26));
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
 const lampPost=group(scene,poleX(46),5.9,46);
 rod(lampPost,iron,[0,0,0],[1.68,.28,0],.053);
 rod(lampPost,iron,[1.68,.28,0],[1.68,-.1,0],.038);
 mesh(lampPost,new THREE.ConeGeometry(.43,.3,14),iron,1.68,-.13,0);
 oval(lampPost,lamp,1.68,-.32,0,.17,.11,.17);
 halo(lampPost,1.68,-.38,0,6,0xffab51,.9);
 weather.lampMist(...weather.lampPosition.toArray());
 const sodium=new THREE.PointLight(0xff8e39,4.4,13,1.4);
 sodium.position.set(1.68,-.58,0);lampPost.add(sodium);
 // Crooked fence runs leave openings at the field paths.
 for(const [offset,z,count] of [[-4.9,51,6],[5.4,45,10],[-5.2,-45,7],[5.3,-52,7],[-5.3,-84,4],[5.7,13,5]]){
  for(let i=0;i<=count;i++){
   const p=z+i*3,x=offset+roadX(p);
   cube(scene,wood,x,.62,p,.17,1.3,.16).rotation.z=rnd(-.13,.13);
   if(i===count)break;
   const end=offset+roadX(p+3),dx=end-x;
   for(const y of [.44,1]){
    const rail=cube(scene,trim,x+.07+dx*.5,y,p+1.5,.075,.135,Math.hypot(dx,3)+.07);
    rail.rotation.set(rnd(-.035,.035),Math.atan2(dx,3),0,'YXZ')
   }
   cols.push({x0:Math.min(x,end)-.09,x1:Math.max(x,end)+.09,z0:p-.1,z1:p+3.1,low:1});
  }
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
 sign(roadX(42)-6.1,42,'← CASA');sign(roadX(4)+4,4,'GRANERO →');sign(roadX(-53)-4.4,-53,'← CAPILLA');
 // Truck: the body is a CC0 model placed by props.js; the ground shadow and the one working headlamp stay here.
 const truck=group(scene,2.5,0,80);
 const shade=new THREE.MeshBasicMaterial({map:haloMap,color:0x000000,transparent:true,opacity:.98,depthWrite:false});
 const shadow=mesh(truck,new THREE.PlaneGeometry(5,9),shade,0,.025,0);
 shadow.rotation.x=-pi/2;shadow.renderOrder=1;truck.shadow=shadow;
 halo(truck,-.72,.96,-2.62,3.6,0xffb354,.91);
 cols.push({x0:1.4,x1:3.6,z0:77.2,z1:82.8,low:1});
 const head=new THREE.SpotLight(0xffcd84,3,48,.44,.8,1);
 head.position.set(1.78,.96,77.3);head.target.position.set(.8,0,62);scene.add(head,head.target);
 const beam=new THREE.SpotLight(0xffefcf,1.65,19,.61,1,1.4);
 beam.position.set(.14,-.15,0);beam.target.position.set(0,-.16,-1);camera.add(beam,beam.target);scene.add(camera);
 // Rippled, rain-streaked glass. Bake the leading into the emissive canvas
 // shared by the six chapel windows so it stays visible in long shots.
 function chapelGlass(g){
  let seed=172;
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  g.fillStyle='#211712';g.fillRect(0,0,256,512);
  const glow=g.createRadialGradient(117,231,16,124,265,300);
  glow.addColorStop(0,'#ffe7af');glow.addColorStop(.65,'#c28a57');glow.addColorStop(1,'#462c25');
  g.fillStyle=glow;g.fillRect(5,5,246,502);
  g.lineWidth=2;
  for(let i=-1;i<=9;i++)for(let j=0;j<6;j++){
   const x=j*56+(i%2)*28,y=i*62;
   g.beginPath();g.moveTo(x,y-62);g.lineTo(x-28,y);g.lineTo(x,y+62);g.lineTo(x+28,y);g.closePath();
   g.fillStyle=roll()<.6?'#46140721':'#fcdc9916';g.fill();
   g.strokeStyle='#3a261db0';g.stroke()
  }
  for(let i=0;i<3;i++){
   g.lineWidth=i===1?7:3;g.strokeStyle=['#201415','#6e3020','#42291d'][i];
   const a=10+i*5;g.strokeRect(a,a,256-2*a,512-2*a)
  }
  for(let i=0;i<510;i++){
   const x=256*roll(),y=550*roll()-66,len=roll()*95;
   g.fillStyle=roll()>.65?'#fff0b829':'#351f1a1f';
   g.fillRect(x,y,.4+roll()*2,len);
   g.fillStyle='#ffe6b44d';g.fillRect(x,y+len,1.4,2)
  }
  for(let i=0;i<4200;i++){
   g.fillStyle=roll()>.4?'#0c0e123d':'#f6e2c549';
   g.fillRect(256*roll(),512*roll(),1+roll()*1.4,1+roll()*2)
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
  const windows=new THREE.MeshBasicMaterial({map:chapel?canvasTex(256,512,chapelGlass):canvasTex(128,192,g=>{
   const glow=g.createRadialGradient(45,120,4,62,94,120);
   glow.addColorStop(0,'#f6dcaa');glow.addColorStop(.57,'#a0643a');glow.addColorStop(1,'#291922');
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
   if(chapel){
    // Tracery in the existing emissive pane, with no extra geometry.
    g.fillStyle='#18130f';g.beginPath();g.moveTo(0,0);g.lineTo(128,0);g.lineTo(128,98);
    g.quadraticCurveTo(122,40,64,9);g.quadraticCurveTo(6,40,0,98);g.fill();
    g.strokeStyle='#281d15';g.lineWidth=5;
    for(const x of [32,96]){
     g.beginPath();g.moveTo(x,192);g.lineTo(x,87);g.quadraticCurveTo(x,57,64,34);g.stroke()
    }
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
   cube(scene,wood,x,2.59,z-8.73,.14,2.65,.1);
   cube(scene,wood,x,3.04,z-8.73,1.39,.15,.12);
  }
  // Repeated fittings use room-local instance transforms. Keep floor space
  // free except for existing furniture and the flat chapel runner.
  const fittings=new Map(),pose=new THREE.Object3D(),back=-d/2;
  function plankAt(mat,px,py,pz,width,height,depth,roll=0,tilt=0){
   pose.position.set(px,py,pz);pose.rotation.set(tilt,0,roll);pose.scale.set(width,height,depth);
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
   // Leave the front bay clear for the swinging bell in storyprops.
   const tower=d/2+.4,slate=surface('roof',0x60656a,4,3,0,pi/2);
   cube(scene,plank,x,7.22,z+tower,2.4,4.44,2.4);
   for(const [y,width,thickness] of [[5,2.9,.28],[7.26,2.57,.13],[9.37,2.83,.24],[11.98,2.86,.23],[12.18,3.19,.17]]){
    plankAt(wood,0,y,tower,width,thickness,width);
    plankAt(trim,0,y+thickness/2,tower,width+.08,.055,width+.08);
   }
   for(const s of [-1,1]){
    for(const k of [-1,1]){
     plankAt(wood,s*1.13,8.52,tower+k*1.13,.32,6.96,.32);
     plankAt(trim,s*1.24,8.5,tower+k*1.24,.13,6.94,.13);
     plankAt(wood,s*1.31,12.48,tower+k*1.31,.22,.65,.22);
     plankAt(iron,s*1.31,13.05,tower+k*1.31,.085,.76,.085);
     plankAt(trim,s*.5,11.53,tower+k*1.15,1.38,.18,.18,-s*.71);
     plankAt(trim,s*1.15,11.53,tower+k*.5,.18,.18,1.38,0,k*.71);
    }
    plankAt(glass,s*1.21,6.25,tower,.06,1.38,.57);
    for(let i=0;i<6;i++)plankAt(wood,s*1.27,5.72+i*.21,tower,.12,.086,.71);
   }
   const skirt=mesh(scene,new THREE.CylinderGeometry(1.54,2.38,.95,4),slate,x,12.71,z+tower);
   skirt.rotation.y=pi/4;
   const spire=mesh(scene,new THREE.ConeGeometry(1.2,5.37,8),slate,x,15.83,z+tower);
   spire.name='chapel-spire';spire.rotation.y=pi/8;
   plankAt(iron,0,18.96,tower,.115,1.73,.115,-.084);
   plankAt(iron,.024,19.24,tower,1.16,.112,.12,-.084);
   plankAt(brass,.023,19.24,tower,.23,.23,.23,.7);
   const face=new THREE.MeshBasicMaterial({map:canvasTex(256,256,g=>{
    g.translate(128,128);g.fillStyle='#baa572';g.fillRect(-128,-128,256,256);
    g.fillStyle='#211814';
    for(let i=0;i<12;i++){g.fillRect(-4,-118,8,23);g.rotate(pi/6)}
    g.rotate(47*pi/30);g.fillRect(-4,-91,8,111);
    g.rotate((11+47/60)*pi/6-47*pi/30);g.fillRect(-6,-65,12,83);
   })});
   mesh(scene,new THREE.CircleGeometry(.73,36),face,x,8.38,front+1.62);
   ring(scene,brass,x,8.38,front+1.63,.74,.06);
   // Traceried heads sit above the lit panes, leaving the sighting backlight intact.
   const tracery=new THREE.MeshBasicMaterial({alphaTest:.5,map:canvasTex(256,256,g=>{
    g.beginPath();g.moveTo(6,256);g.quadraticCurveTo(6,124,128,8);
    g.quadraticCurveTo(250,124,250,256);g.closePath();
    const glow=g.createLinearGradient(0,0,0,256);
    glow.addColorStop(0,'#381e1b');glow.addColorStop(.8,'#c17740');glow.addColorStop(1,'#efbf84');
    g.fillStyle=glow;g.fill();g.clip();
    g.strokeStyle='#46302a';g.lineWidth=32;g.stroke();
    g.lineWidth=12;g.strokeStyle='#150e0d';
    for(const cx of [72,184]){
     g.beginPath();g.moveTo(cx-56,256);g.quadraticCurveTo(cx-50,197,cx,156);
     g.quadraticCurveTo(cx+50,197,cx+56,256);g.stroke();
    }
    g.beginPath();g.arc(128,118,43,0,2*pi);g.stroke();
    for(let i=0;i<96;i++){
     g.fillStyle='rgba(43,21,12,.19)';
     g.fillRect((i*67)%256,(i*103)%256,1+i%5,18+i%81);
    }
   })});
   plankAt(tracery,0,3.64,d/2+.28,2.37,1.8,.004);
   for(const s of [-1,1]){
    plankAt(tracery,s*w*.296,3.24,d/2+.3,1.88,1.22,.004);
    plankAt(trim,s*1.39,2.42,d/2+.25,.14,4.88,.22);
    plankAt(wood,s*1.4,3.98,d/2+.37,.18,2.6,.14);
    plankAt(wood,s*1.35,4.19,d/2+.96,.17,2,.16,0,.78);
    plankAt(iron,s*(w/2+.32),4.56,0,.14,.15,d+1.11);
    for(const v of [-.24,0,.24])
     plankAt(tracery,s*(w/2+.29),4.22,d*v,.004,.88,1.45);
    for(const pz of [-8.72,-6.48,-2.16,2.16,6.48,8.72]){
     const px=s*(w/2+.23);
     plankAt(wood,px,2.36,pz,.19,4.48,.23);
     plankAt(trim,px,1.03,pz,.27,1.47,.33);
     for(const y of [.41,1.78,4.32])plankAt(wood,px,y,pz,.34,.12,.44);
    }
   }
   // Iron collars, gutter shoe and a scuffed stone apron behind the drain.
   plankAt(iron,w/2+.32,4.37,-5.24,.27,.29,.32);
   plankAt(iron,w/2+.35,2.72,-5.24,.11,3.12,.13);
   plankAt(iron,w/2+.35,.88,-4.72,.11,1.24,.13,0,-1.04);
   plankAt(iron,w/2+.35,.45,-4.2,.13,.31,.15);
   for(const y of [1.46,3.72,4.24])
    plankAt(iron,w/2+.29,y,-5.24,.31,.06,.21);
   plankAt(footing,w/2+.22,.67,-4,.22,.76,1.68);
   plankAt(iron,w/2+.26,1.05,-4,.26,.065,1.78);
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
  weather.lampMist(x,2.45,front+.54);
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
  // bend: per vertex, the across-leaf direction its normal leans toward, so a flat ribbon shades like a folded blade.
  const positions=[],colors=[],leafUV=[],bend=[];
  function vertex(v,c,u=.3,w=.5,b=[0,0,0]){
   positions.push(...v);colors.push(c,c*.91,c*.63);leafUV.push(u,w);bend.push(...b)
  }
  for(let i=0;i<3;i++){
   const a=i*2*pi/3,b=a+2*pi/3;
   const root=t=>[.021*Math.cos(t),0,.021*Math.sin(t)];
   for(const p of [root(a),root(b),[0,2.78,0]])vertex(p,.67);
  }
  for(let i=0;i<13;i++){
   const a=i*2.42,y=.22+i*.18,len=rnd(.6,.94)*(1-i*.024);
   function leaf(t,s){
    const w=.085*s*Math.sin(pi*t)**.6,r=t*len;
    return [r*Math.cos(a)-w*Math.sin(a),y+(.53+i*.018)*t-1.01*t*t+.21*Math.sin(t*pi)+w*.38*Math.sin(8*t+a),r*Math.sin(a)+w*Math.cos(a)];
   }
   for(let k=0;k<5;k++){
    const t=k/5,d=t+.2;
    for(const [u,s] of [[t,-1],[t,1],[d,1],[t,-1],[d,1],[d,-1]])
     vertex(leaf(u,s),(.79+i*.025)*(1+.15*s),u,(1+s)*.5,[-s*Math.sin(a)*.7,0,s*Math.cos(a)*.7]);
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
  {const n=close.attributes.normal,v=new V();for(let k=0;k<n.count;k++){v.fromBufferAttribute(n,k);v.add(new V(bend[3*k],bend[3*k+1],bend[3*k+2])).normalize();n.setXYZ(k,v.x,v.y,v.z)}}
  close.setAttribute('uv',new THREE.Float32BufferAttribute(leafUV,2));
  // A dry blade drawn along u: parallel veins, a pale midrib, spotting, and a ragged, split edge that alphaTest cuts.
  const blade=canvasTex(256,64,(g,w,h)=>{
   let seed=91;const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   g.fillStyle='#898173';g.beginPath();g.moveTo(0,h*.08);
   for(let x=0;x<=w;x+=4){const t=x/w,half=h*(.46-.3*t**3)*(1-.12*r()*(t>.6)),y=h/2-half;g.lineTo(x,y+(r()<.08?h*.12*r():0))}
   for(let x=w;x>=0;x-=4){const t=x/w,half=h*(.46-.3*t**3)*(1-.12*r()*(t>.6)),y=h/2+half;g.lineTo(x,y-(r()<.08?h*.12*r():0))}
   g.closePath();g.fill();
   g.globalCompositeOperation='source-atop';
   for(let i=0;i<22;i++){const y=h*(.08+.84*r());g.strokeStyle=`rgba(${r()<.5?'60,50,34':'155,149,136'},${.25+.3*r()})`;g.lineWidth=.6+r();g.beginPath();g.moveTo(0,y);g.lineTo(w,y+(r()-.5)*4);g.stroke()}
   g.strokeStyle='rgba(158,153,141,.7)';g.lineWidth=2.5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();
   for(let i=0;i<40;i++){g.fillStyle=`rgba(70,50,30,${.15+.35*r()})`;g.beginPath();g.ellipse(w*r(),h*(.2+.6*r()),1+4*r(),1+2*r(),0,0,7);g.fill()}
   const tip=g.createLinearGradient(w*.55,0,w,0);tip.addColorStop(0,'rgba(60,42,24,0)');tip.addColorStop(1,'rgba(60,42,24,.55)');g.fillStyle=tip;g.fillRect(0,0,w,h);
   g.globalCompositeOperation='destination-out';
   for(let i=0;i<5;i++){const x=w*(.62+.36*r()),y=h*(.2+.6*r());g.strokeStyle="#000";g.lineWidth=1.5;g.beginPath();g.moveTo(x,y);g.lineTo(w,y+(r()-.5)*6);g.stroke()}// splits at the tip
  });
  const stalk=new THREE.MeshLambertMaterial({map:blade,vertexColors:true,side:THREE.DoubleSide,alphaTest:.5});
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
    o.position.set(a,Hollow.height(a,b),b);o.rotation.set(rnd(-.08,.08),rnd(0,pi),rnd(-.08,.08));
    o.scale.set(1,rnd(.76,1.13),1);o.updateMatrix();m.setMatrixAt(i,o.matrix);
   });
   m.frustumCulled=false;m.receiveShadow=true;scene.add(m);
   cells.push({m,center:new V(x+5,1,z+5)});
  }
  // Never shown: the title warm-up draws it, so the near-corn program is built before the first frame near corn.
  {const w=new THREE.InstancedMesh(close,stalk,1);w.visible=false;w.receiveShadow=true;scene.add(w)}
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
 return {sunset:weather.sunset,dawn:weather.dawn,sky,ground,shelter:weather.shelter,batchScenery,head,beam,crops,decorateBuilding,surface,update,halo,cube,rod,wood,trim,brass,truck};
}
