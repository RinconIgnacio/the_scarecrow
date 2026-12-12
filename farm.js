// Shared construction tools. All dimensions are in metres, Y is up.
function buildFarm(scene,camera,cols,rnd,canvasTex){
 const V=THREE.Vector3, pi=Math.PI;
 function surface(name,color,u=1,v=u,bump=.015){
  const tex=new THREE.TextureLoader().load('assets/'+name+'.webp');
  tex.wrapS=tex.wrapT=THREE.MirroredRepeatWrapping;
  tex.repeat.set(u,v);tex.anisotropy=4;
  return new THREE.MeshPhongMaterial({color,map:tex,bumpMap:tex,bumpScale:bump,shininess:9,specular:0x181818});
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
 // Seamless multiscale noise for the moving cloud deck.
 const clouds=canvasTex(512,512,g=>{
  const layer=document.createElement('canvas');
  for(let n=4;n<=512;n*=2){
   layer.width=layer.height=n;
   const ctx=layer.getContext('2d'),pixels=ctx.createImageData(n,n);
   for(let i=0;i<pixels.data.length;i+=4){
    const k=rnd(0,255);pixels.data.set([k,k,k,255],i);
   }
   ctx.putImageData(pixels,0,0);g.globalAlpha=n===4?1:.54/Math.pow(n/8,.42);
   g.drawImage(layer,0,0,512,512);
  }
 },1);
 const time={value:0};
 const sky=mesh(scene,new THREE.SphereGeometry(240,40,28),new THREE.ShaderMaterial({
  uniforms:{noiseMap:{value:clouds},time},side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;
   uniform sampler2D noiseMap;uniform float time;
   void main(){
    vec3 v=normalize(dir);
    vec2 p=v.xz/(max(v.y,0.)+.14)*.23;
    p.x+=time*.003;
    float a=texture2D(noiseMap,p).r*.74+texture2D(noiseMap,p*3.7).r*.26;
    float d=distance(v,normalize(vec3(.31,.33,-1.)));
    float cloud=smoothstep(.38,.59,a);
    float glow=.005/(.018+d*d);
    vec3 c=mix(vec3(.012,.027,.045),vec3(.095,.16,.225),cloud)*(.68+glow*1.65);
    c+=vec3(.48,.73,.78)*(glow*(1.-cloud*.86)+.25*exp(-d*12.));
    c+=vec3(.95,.96,.91)*(1.-smoothstep(.038,.041,d))*(texture2D(noiseMap,v.xy*12.).r+.56)*(1.-cloud*.31);
    c=mix(vec3(.096,.16,.18),c,smoothstep(-.02,.18,v.y));
    gl_FragColor=vec4(c,1.);
   }`
 }));
 sky.castShadow=sky.receiveShadow=false;
 const ground=mesh(scene,new THREE.PlaneGeometry(280,280),surface('straw',0xaa997b,85));
 ground.rotation.x=-pi/2;ground.castShadow=false;
 const roadMat=surface('dirt',0xfff3d9,2,65,.05);
 roadMat.map.offset.x=.5;roadMat.specular.setHex(0x51504b);
 roadMat.alphaMap=canvasTex(256,256,(g,w,h)=>{
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=Math.min(i,w-i)*11+rnd(-65,55);
   g.fillStyle='rgb('+k+','+k+','+k+')';g.fillRect(i,j,1,1);
  }
 },1);roadMat.alphaMap.repeat.set(1,30);roadMat.transparent=true;
 const road=mesh(scene,new THREE.PlaneGeometry(8.5,260),roadMat,0,.012,0);
 road.castShadow=false;road.rotation.x=-pi/2;
 // Roadside silhouettes share one tapered branch mesh.
 const branches=[],groves=new Map();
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
  branches.length=0;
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
 const enamel=plain(0x9d402a),chrome=new THREE.MeshPhongMaterial({color:0x89918a,specular:0xeeeeee});
 cube(truck,iron,0,.48,0,1.68,.22,5.1);
 cube(truck,enamel,0,.87,-1,2,.72,3.3);
 cube(truck,enamel,0,1.23,-1.9,1.86,.15,1.44);
 cube(truck,glass,0,1.59,-.22,1.86,.8,1.53);
 cube(truck,enamel,0,2,-.22,2.02,.09,1.74);
 cube(truck,wood,0,.69,1.63,2,.22,2.04);
 cube(truck,enamel,0,.98,2.56,2,.55,.13);
 for(const s of [-1,1]){
  for(const z of [.53,-.99])cube(truck,enamel,.94*s,1.58,z,.09,.8,.11);
  cube(truck,enamel,s*.932,.98,1.6,.15,.55,1.94);
  cube(truck,chrome,s*.935,1.26,1.6,.16,.035,2);
  cube(truck,chrome,s*1.01,1.13,.23,.05,.05,.21);
  cube(truck,iron,s*1.07,1.4,-.84,.24,.17,.1);
  cube(truck,lit(0xff3712),s*.81,.98,2.64,.24,.24,.05);
  for(const z of [-1.69,1.78]){
   const r=ring(truck,tar,s,.48,z,.35,.145);r.rotation.y=pi/2;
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
 halo(truck,-.76,1,-2.8,2.5);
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
  const skin=surface('dirt',0xae8958,1,1,.012),leather=surface('dirt',0x594537,1,1,.007);
  skin.specular.setHex(0x191510);skin.shininess=9;
  const cloth=surface('sack',0x493c34,5,4,.006),felt=surface('sack',0x362e2b,1,1,.002);
  const membrane=surface('sack',0x683d30,2,2,.004);
  // Thin ragged patches transmit the moon behind the wing.
  membrane.alphaMap=canvasTex(256,128,g=>{
   g.fillStyle='white';g.fillRect(0,0,256,128);g.fillStyle='black';
   for(let i=0;i<32;i++){
    g.beginPath();g.ellipse(rnd(14,242),rnd(-4,62),rnd(.6,3.4),rnd(2,12),rnd(-.36,.36),0,2*pi);g.fill()
   }
  });
  membrane.alphaTest=.46;
  const twine=surface('straw',0xb39860,2,1,.003),scarf=surface('sack',0x671f16,4,1,.006);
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
  C.tor=group(C.g,0,1.15,0);
  const p=C.tor;
  oval(p,skin,0,.51,0,.335,.49,.195);
  oval(p,leather,0,.06,0,.263,.22,.177);
  rod(p,leather,[0,.12,0],[0,.21,0],.245,.235,22).scale.z=.77;
  cube(p,brass,0,.16,.19,.094,.06,.014);
  rod(p,skin,[0,.76,0],[0,1.12,.04],.184,.128,16);
  // Open duster with two irregular layers and raised lapels.
  for(const [length,radius,y] of [[1.82,.395,.91],[.47,.455,.92]]){
   const tear=Array.from({length:121},()=>rnd(0,length*.17));
   const coat=patch(p,cloth,120,14,(u,v)=>{
    const a=.53+u*(2*pi-1.06),r=radius+.032*Math.sin(a*18+v*2)+v*v*.16;
    return [r*Math.sin(a),y-v*length+tear[Math.round(u*120)]*v**7-.09*Math.abs(Math.sin(a)),r*.69*Math.cos(a)-v*v*.18];
   });
   if(length>1)C.coat=coat;
  }
  // A buckled work shirt, wound neckerchief and laced opening.
  patch(p,shirt,40,26,(u,v)=>{
   const a=(u-.5)*2*pi,r=.225+.115*Math.sin(pi*v)+.012*Math.sin(19*a+9*v);
   return [Math.sin(a)*r,.94-v*.77,Math.cos(a)*r*.735]
  });
  for(let j=0;j<3;j++){
   const loop=ring(p,scarf,0,.9+j*.043,.036,.215-j*.013,.05);
   loop.rotation.set(pi/2+.22-j*.08,.14*Math.sin(j*4),.02)
  }
  for(let i=0;i<7;i++){
   const y=.35+i*.063,z=.233+.03*Math.sin(i*.55);
   rod(p,twine,[-.052,y,z],[.052,y+.032,z],.004);
   rod(p,twine,[.052,y,z],[-.052,y+.032,z],.004)
  }
  C.tails=group(p,-.147,.92,.194);
  patch(C.tails,scarf,14,19,(u,v)=>[-.17*v+.145*u,.014*Math.sin(13*u)-v*(.55+.03*Math.sin(49*u)),.104*Math.sin(3*v)+.018*Math.cos(13*u+7*v)]);
  C.head=group(p,0,1.12,.083);
  const h=C.head;
  oval(h,skin,0,.015,-.017,.163,.208,.161);
  const face=surface('face',0xffffff,1,1,.006);
  face.emissiveMap=face.map;face.emissive.setHex(0x2f241a);face.shininess=25;face.specular.setHex(0x31211c);
  patch(h,face,66,60,(u,v)=>{
   const x=u*2-1,y=1-v*2;
   const bulge=(a,b,w,d)=>Math.exp(-((x-a)**2/w+(y-b)**2/d));
   const width=.173*(1-.36*v**4);
   const z=.164*Math.sqrt(Math.max(0,1-x*x))+.043*bulge(0,.11,.037,.13)
    +.024*bulge(0,-.36,.32,.06)-.025*bulge(Math.sign(x)*.46,.53,.04,.037);
   return [x*width,.196*y,z*(1-.24*y*y)+.017];
  });
  const eye=lit(0xffb53c);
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
   oval(h,eye,s*.077,.103,.139,.009,.007,.005);
   oval(h,tar,s*.077,.103,.144,.004,.005,.002);
   oval(h,lamp,s*.074,.106,.146,.0018,.0018,.001);
   halo(h,s*.077,.103,.15,.064,0xff6a16,.58);
   oval(h,skin,s*.16,.03,0,.028,.053,.037);
   fibres(h,leather,38,()=>[s*rnd(.135,.157),rnd(.04,.087),rnd(.065,.094),s*rnd(-.025,.033),rnd(-.31,-.14),rnd(.015,.063),.006]);
   fibres(p,twine,85,()=>[s*rnd(.24,.38),rnd(.79,.92),rnd(-.11,.08),s*rnd(.04,.31),rnd(-.24,.19),rnd(-.16,.14),rnd(.002,.006)]);
   patch(p,cloth,10,26,(u,v)=>[s*(.12+.23*u+.085*Math.sin(v*pi)),1.055-v*.73-u*.11,.09+.117*Math.sin(pi*v)+.087*(1-u)+.015*Math.sin(10*u)]);
   rod(p,cloth,[s*.166,.97,.118],[s*.27,.62,.195],.092,.05);
   const leg=C['l'+side]=group(C.g,s*.147,1.15,0);
   rod(leg,leather,[0,0,0],[0,-.55,.045],.141,.096,15);
   const knee=C['k'+side]=group(leg,0,-.52,.045);
   rod(knee,leather,[0,0,0],[0,-.49,-.046],.101,.074,15);
   rod(knee,felt,[0,-.29,-.03],[0,-.56,-.04],.109,.094,16);
   oval(knee,leather,0,-.53,.017,.115,.094,.192);
   oval(knee,tar,0,-.59,.019,.118,.039,.2);
   const arm=C['a'+side]=group(p,s*.35,.763,0);
   oval(arm,cloth,0,0,0,.151,.155,.147);
   rod(arm,cloth,[0,0,0],[s*.09,-.385,-.06],.135,.106,14);
   const elbow=C['e'+side]=group(arm,s*.09,-.37,-.06);
   fibres(elbow,twine,52,()=>[rnd(-.068,.068),-.38,rnd(.08,.158),s*rnd(-.1,.1),rnd(-.24,-.035),rnd(-.07,.09),.004]);
   rod(elbow,cloth,[0,0,0],[s*.012,-.41,.115],.107,.093,14);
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
 function decorateBuilding(b,h,rise){
  const {cx:x,cz:z,w,d,name}=b,front=z+d/2;
  const barn=name==='granero',chapel=name==='capilla';
  const plank=surface('boards',barn?0xc05438:chapel?0xa49f96:0xfff7dd,Math.round(w/3),1);
  const pitch=Math.atan2(rise,w/2),ridge=h+rise;
  const windows=new THREE.MeshBasicMaterial({map:canvasTex(128,192,g=>{
   const glow=g.createRadialGradient(45,120,4,62,94,120);
   glow.addColorStop(0,'#ffe4a7');glow.addColorStop(.57,chapel?'#d58344':'#bc6126');glow.addColorStop(1,'#291922');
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
  for(const s of [-1,1]){
   const roof=cube(scene,surface('boards',0x4b4944,3,2),x+s*w/4,h+rise/2,z,Math.hypot(w/2,rise)+.96,.21,d+1.15);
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
   halo(scene,wx,wy,front+.44,4.9,0xff8a36,.26);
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
  const positions=[],colors=[];
  function vertex(v,c){positions.push(...v);colors.push(c,c*.76,c*.37)}
  for(let i=0;i<3;i++){
   const a=i*2*pi/3,b=a+2*pi/3;
   const root=t=>[.021*Math.cos(t),0,.021*Math.sin(t)];
   for(const p of [root(a),root(b),[0,2.78,0]])vertex(p,.67);
  }
  for(let i=0;i<13;i++){
   const a=i*2.42,y=.22+i*.18,len=rnd(.6,.94)*(1-i*.024);
   function leaf(t,s){
    const w=.072*s*Math.sin(pi*t)**.6,r=t*len;
    return [r*Math.cos(a)-w*Math.sin(a),y+(.53+i*.018)*t-1.01*t*t+.21*Math.sin(t*pi),r*Math.sin(a)+w*Math.cos(a)];
   }
   for(let k=0;k<5;k++){
    const t=k/5,d=t+.2;
    for(const [u,s] of [[t,-1],[t,1],[d,1],[t,-1],[d,1],[d,-1]])
     vertex(leaf(u,s),(.42+i*.028)*(1+.14*s));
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
  const stalk=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  stalk.onBeforeCompile=shader=>{
   shader.uniforms.wind=time;
   shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float gust=wind*1.8+instanceMatrix[3].x*.57+instanceMatrix[3].z*.39;
    transformed.x+=position.y*position.y*.017*(sin(gust)+.4*sin(gust*2.6));
   `);
  };
  const cutout=canvasTex(128,256,g=>{
   g.fillStyle='#ac8547';g.fillRect(62,15,4,241);
   for(let i=0;i<15;i++){
    const x=64+(i%2?1:-1)*rnd(38,64),y=240-i*14;
    g.fillStyle=i%2?'#856033':'#b49654';g.beginPath();g.moveTo(64,y);
    g.quadraticCurveTo(x,y-56,x,y+32);g.quadraticCurveTo(x,y-31,64,y+5);g.fill();
   }
   for(let i=0;i<8;i++){g.fillRect(60+i,5,2,30);g.translate(1,0)}
  });
  const far=new THREE.PlaneGeometry(1.44,2.78);far.translate(0,1.39,0);
  const dry=new THREE.MeshLambertMaterial({map:cutout,alphaTest:.43,side:THREE.DoubleSide});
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
    m.geometry=d<22?close:far;m.material=d<22?stalk:dry;
   }
  };
 }
 const dust=new THREE.BufferGeometry();
 dust.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({length:1100},()=>[rnd(-15,15),rnd(.1,7),rnd(-15,15)]).flat(),3));
 const motes=new THREE.Points(dust,new THREE.PointsMaterial({color:0xffe9bd,size:.027,transparent:true,opacity:.42,depthWrite:false,map:haloMap}));
 scene.add(motes);
 function update(t){
  sky.position.copy(camera.position);time.value=t;
  motes.position.set(camera.position.x+Math.sin(t*.31)*3,Math.sin(t*.7)*.25,camera.position.z);
  motes.rotation.y=.02*t;
 }
 // The farm is mostly static. Batch boxes by material within each
 // 25 m cell, keeping animated props and interactables independent.
 function batchScenery(){
  const groups=new Map(),unit=new THREE.BoxGeometry();
  for(const child of scene.children){
   if(child.geometry?.type!=='BoxGeometry'||child.material.transparent)continue;
   const pos=child.position;
   const key=[child.material.uuid,Math.floor(pos.x/25),Math.floor(pos.z/25),child.castShadow].join('/');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(child);
  }
  const nearby=[];
  for(const m of scene.children){
   if(m.isInstancedMesh&&m.geometry.type==='CylinderGeometry')nearby.push([m,m.geometry.boundingSphere]);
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
 return {batchScenery,head,beam,creature,crops,decorateBuilding,surface,update,halo,cube,rod,wood,trim,brass};
}
