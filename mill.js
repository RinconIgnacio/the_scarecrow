// The last shift. Follow the clear centre aisle north, or circle the pairs
// of roller mills through the two service aisles. The bays open into the dawn.
function buildMill(ctx){
 const {scene,touch,canvasTex,surface,model,cube,rod,halo}=ctx,pi=Math.PI;
 const group=new THREE.Group();group.name='mill';group.visible=false;scene.add(group);
 const cols=[],hides=[],lights=[],shutters={};
 const points={
  reel:{x:-3.5,y:1.2,z:7.8},relay:{x:3.5,y:1.2,z:-2.1},
  left:{x:-4,y:1.2,z:-13.65},right:{x:4,y:1.2,z:-13.65}
 };
 const add=(p,o,x,y,z)=>{o.position.set(x,y,z);p.add(o);return o};
 const node=(p,x,y,z)=>add(p,new THREE.Group(),x,y,z);
 const col=(x0,x1,z0,z1,extra)=>cols.push({x0,x1,z0,z1,...extra});
 const plane=(p,m,x,y,z,w,h,yaw=0)=>{
  const o=add(p,new THREE.Mesh(new THREE.PlaneGeometry(w,h),m),x,y,z);
  o.rotation.y=yaw;o.receiveShadow=true;return o
 };
 const flat=color=>new THREE.MeshBasicMaterial({color});
 const metal=color=>new THREE.MeshPhongMaterial({color,shininess:32,specular:0x534533});
 const iron=0x302f2c,oxide=0x894629,steel=0x686b68,tar=0x141917,yellow=0xc18a39;
 const dark=metal(iron),brass=metal(yellow),lamp=flat(0xffe4a6),workBulb=lamp.clone();
 let seed=1979;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 // All static structural steel, handrails, pipes and the trusses share two draws.
 const beams=[],pipes=[],workLights=[],pose=new THREE.Object3D();
 function bar(c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.set(w,h,d);pose.updateMatrix();
  beams.push([pose.matrix.clone(),new THREE.Color(c)])
 }
 function pipe(c,x,y,z,r,h,rx=0,rz=0){
  pose.position.set(x,y,z);pose.rotation.set(rx,0,rz);pose.scale.set(r,h,r);pose.updateMatrix();
  pipes.push([pose.matrix.clone(),new THREE.Color(c)])
 }
 function batch(list,geometry){
  const o=new THREE.InstancedMesh(geometry,metal(0xffffff),list.length);
  list.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)});
  o.castShadow=o.receiveShadow=true;o.frustumCulled=false;group.add(o)
 }
 function light(x,y,z,color,intensity,range){
  const l=add(group,new THREE.PointLight(color,intensity,range,1.5),x,y,z);
  lights.push(l);return l
 }
 function shade(x,y,z){
  rod(group,dark,[x,y,z],[x,y+.19,z],.29,.087,12);
  rod(group,y<3?workBulb:lamp,[x,y-.04,z],[x,y+.002,z],.12,.21,12);
  const glow=halo(group,x,y-.06,z,2.4,0xffa650,.75);
  if(y<3)workLights.push(glow)
 }
 // Painted plant markings. Each sign can be relabelled while playing.
 function plate(p,x,y,z,w,h,es,en,bg='#292d28',ink='#f3dcaa'){
  const draw=(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=ink;g.lineWidth=H*.027;
   g.strokeRect(H*.055,H*.055,W-.11*H,H*.89);
   g.font=Math.floor(H*.72)+'px Anton,"Arial Narrow",sans-serif';
   g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
   g.fillText(language.current==='en'?en:es,W/2,H*.55,W*.89);
   for(let i=0;i<W*2;i++){
    g.fillStyle=i%2?'#100c0840':'#b85d351e';g.fillRect(rand()*W,rand()*H,1+rand()*2,rand()*H*.12)
   }
  };
  const map=canvasTex(Math.round(w*(touch?120:216)),Math.round(h*(touch?120:216)),draw);
  map.anisotropy=4;
  if(es!==en)document.addEventListener('localechange',()=>{
   const c=map.image;draw(c.getContext('2d'),c.width,c.height);map.needsUpdate=true
  });
  const m=new THREE.MeshPhongMaterial({map,emissiveMap:map,emissive:0x8f7253,emissiveIntensity:.8});
  return plane(p,m,x,y,z,w,h)
 }
 // Scanned damp concrete, with baked contact shadows at the edges, drainage
 // channels and the paint of the surviving safety lines on a separate UV set.
 const floor=surface('soil',0x979289,7,11);
 floor.shininess=59;floor.specular.setHex(0x8e8881);floor.normalScale.set(.23,.23);
 const slab=plane(group,floor,0,0,-.75,20,33.5);slab.rotation.x=-pi/2;
 slab.geometry.setAttribute('uv2',slab.geometry.attributes.uv);
 const machines=[[-4.15,4.8],[4.15,4.8],[-4.15,-4.62],[4.15,-4.62]];
 floor.aoMap=canvasTex(touch?512:1024,touch?512:1024,(g,w,h)=>{
  g.fillStyle='#f8f8f8';g.fillRect(0,0,w,h);
  g.scale(w/20,h/33.5);g.translate(10,17.5);
  function contact(x,z,w,d){
   for(let i=0;i<12;i++){
    const v=i*i*.009;g.fillStyle='#00000029';g.fillRect(x-v,z-v,w+v*2,d+v*2)
   }
  }
  for(const [x,z] of machines)contact(x-1.84,z-1.91,3.68,3.82);
  for(const x of [-10.6,10])contact(x,-17.5,.6,34);
  contact(-10,16,20,1);contact(-10,-14.75,20,.8);contact(-4.48,6.75,1.99,1)
 });
 const roof=surface('roof',0x9a8b77,8,5),wall=surface('station-cinderblock',0x9b9685,5,1,.007);
 const deck=plane(group,roof,0,7.8,1,20,30);deck.rotation.x=pi/2;
 col(-10.5,-9.78,-14.5,16.5);col(9.78,10.5,-14.5,16.5);
 col(-10,10,15.75,16.3);col(-10,10,-14.5,-13.95);
 const sun=new THREE.DirectionalLight(0xffc078,1.78);
 sun.position.set(20,9,-4);group.add(sun,sun.target);
 if(!touch){
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:12,bottom:-9,near:1,far:48});
  sun.shadow.bias=-.00036;sun.shadow.normalBias=.024
 }
 // A grid of amber panes on the eastern side. The steel mullions and machines
 // shadow the real floor and the actor. Slanted veils catch light in the dust.
 const windowMat=new THREE.MeshBasicMaterial({map:canvasTex(256,256,(g,w,h)=>{
  const sky=g.createLinearGradient(0,0,0,h);
  for(const [t,c] of [[0,'#a79886'],[.51,'#ffdb91'],[.75,'#fff7ca'],[1,'#c97b45']])sky.addColorStop(t,c);
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  for(let i=0;i<220;i++){
   g.fillStyle='rgba(89,50,27,'+rand()*.26+')';g.fillRect(rand()*w,rand()*h,rand()*2,rand()*h*.45)
  }
 })});
 const shaftMap=canvasTex(128,256,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#ffffffe0');grad.addColorStop(1,'#ffffff00');
  g.fillStyle=grad;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,0,w,0);
  for(const [s,a] of [[0,0],[.14,1],[.86,1],[1,0]])fade.addColorStop(s,'rgba(255,255,255,'+a+')');
  g.fillStyle=fade;g.fillRect(0,0,w,h)
 });
 const shaft=new THREE.MeshBasicMaterial({color:0xffb85b,map:shaftMap,transparent:true,opacity:.135,
  side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});
 const windows=[-11,-1.55,8.05];
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const z=-9+10*i;
   plane(group,wall,side*10,1.44,z,10,2.88,-side*pi/2);
   plane(group,roof,side*10,5.34,z,10,4.92,-side*pi/2);
  }
  bar(iron,side*9.91,2.88,1,.18,.22,30);
  bar(oxide,side*9.98,1.39,1,.065,.225,30);
  for(const y of [.25,7.17])bar(iron,side*9.87,y,1,.22,.34,30);
  for(let z=-14;z<=16;z+=5){
   bar(steel,side*9.81,3.88,z,.15,7.76,.18);
   bar(iron,side*9.72,3.88,z,.05,7.76,.33);
   bar(oxide,side*8.82,6.57,z,2.71,.22,.22,side*.785)
  }
 }
 for(const z of windows){
  plane(group,windowMat,9.94,4.66,z,4.28,3.04,-pi/2);
  for(let i=-3;i<=3;i++)bar(iron,9.86,4.66,z+i*.714,.128,3.12,.072);
  for(let i=-2;i<=2;i++)bar(iron,9.85,4.66+i*.758,z,.12,.07,4.37);
  for(let i=0;i<6;i++){
   const o=plane(group,shaft,3.92,2.17,z-.59+.714*i,.76,13.32);
   o.rotation.set(0,.197,-1.15,'YXZ')
  }
  halo(group,9.58,4.45,z,7.5,0xffa252,.57)
 }
 for(let z=-14;z<=16;z+=5){
  bar(iron,0,7.58,z,20,.26,.32);bar(steel,0,6.74,z,20,.16,.19);
  for(let i=-6;i<7;i++)bar(iron,i*1.48,7.14,z,1.69,.087,.097,i%2?.5:-.5)
 }
 // Service gantry over the west aisle, with a traverse to the motor and a
 // fixed ladder. The whole walking route below the bridge stays unobstructed.
 for(const z of [-9,10.5]){
  const end=z<0?-3:6,mid=(end-10)/2,width=10+end;
  bar(iron,mid,4.19,z,width,.19,1.36);
  for(const s of [-1,1]){
   bar(oxide,mid,4.12,z+s*.65,width,.24,.11);
   for(let i=-9;i<=end;i++)bar(steel,i,4.75,z+s*.65,.056,1.07,.056);
   for(const y of [4.75,5.29])bar(yellow,mid,y,z+s*.65,width,.052,.052)
  }
  for(const y of [4.75,5.29])bar(yellow,end,y,z,.052,.052,1.34)
 }
 bar(steel,-9.07,4.15,1,1.6,.26,28);
 for(let i=-13;i<=15;i+=2)bar(iron,-8.24,4.77,i,.07,1.16,.07);
 for(const y of [4.69,5.31])bar(oxide,-8.24,y,1,.078,.072,28);
 for(const x of [-9.58,-9.07,-8.56]){
  pipe(steel,x,3.61,1,.157,29.88,pi/2);
  for(let z=-13;z<16;z+=3)pipe(oxide,x,3.61,z,.203,.12,pi/2)
 }
 for(const z of [9.96,10.64])bar(iron,-9.46,2.08,z,.075,4.16,.073);
 for(let i=0;i<13;i++)bar(steel,-9.46,.24+i*.32,10.3,.064,.048,.736);
 col(-9.8,-9.4,9.92,10.68);
 for(const x of [-4.15,4.15]){
  bar(steel,x,6.49,0,.9,.44,21.9);
  for(const d of [-1,1]){
   bar(iron,x+d*.47,6.75,0,.061,.249,22);
   for(let i=-10;i<=10;i++)bar(oxide,x+d*.48,6.35,i,.065,.69,.096)
  }
 }
 // Loading gate behind the player.
 plane(group,roof,0,3.9,16,20,7.8,pi);
 for(let i=0;i<16;i++)bar(iron,0,.15+i*.26,15.85,5.95,.235,.161);
 for(const x of [-3,3])bar(oxide,x,2.16,15.79,.28,4.36,.31);
 // A genuine open sight line into either bay, hidden by its rolling shutter.
 // The threshold remains the edge of play throughout the final camera move.
 const lift=2.99,sky=new THREE.MeshBasicMaterial({map:windowMat.map,fog:false});
 for(const [x,w] of [[-7.65,4.7],[0,5.4],[7.65,4.7]])plane(group,wall,x,1.5,-14,w,3);
 plane(group,roof,0,5.4,-14,20,4.8);
 bar(iron,0,3.05,-13.91,20,.26,.26);
 const bays={};
 for(const side of ['left','right']){
  const x=points[side].x;
  bays[side]=node(group,x,0,-14.07);
  const shutter=shutters[side]=node(bays[side],0,0,0);shutter.name='gate-'+side;
  plane(group,sky,x,1.67,-17.2,3.08,3.38);
  for(let i=-3;i<=3;i++)bar(iron,x+.4*i,1.6,-17.13,.048,3.2,.05);
  for(const s of [-1,1]){
   plane(group,wall,x+1.3*s,1.52,-15.56,3.2,3.04,-s*pi/2);
   bar(steel,x+1.35*s,1.54,-13.91,.14,3.08,.31);
   for(let i=0;i<6;i++)bar(yellow,x+s*1.35,.27+.45*i,-13.74,.147,.172,.022)
  }
  bar(iron,x,3.04,-15.53,2.67,.15,3.3);
  pipe(steel,x,3.17,-13.75,.21,3.08,0,pi/2);
  bar(oxide,x,3.5,-13.83,.09,.54,.82);
  shade(x,3.32,-13.47);
  if(!touch)light(x,2.51,-12.9,0xffaa58,2.34,5.6);
  const numeral=side==='left'?'01':'02';
  plate(shutter,0,1.58,.109,1.12,.94,numeral,numeral,'#512716','#ffdf97');
  cube(shutter,brass,0,.17,.184,2.54,.062,.025);
  halo(group,x,1.94,-16.85,4.6,0xffc274,.63)
 }
 // The backlit extractor takes up the centre of the far gable. Amber
 // daylight from behind it turns the moving blades into a silhouette.
 const fan=node(group,0,5.14,-13.57);fan.name='extractor';
 add(group,new THREE.Mesh(new THREE.CircleGeometry(1.94,48),sky),0,5.14,-13.86);
 for(const r of [1.86,2.05]){
  add(group,new THREE.Mesh(new THREE.TorusGeometry(r,.125,8,48),dark),0,5.14,-13.66)
 }
 for(let i=0;i<7;i++){
  const blade=node(fan,0,0,0);blade.rotation.z=i*pi*2/7;
  cube(blade,dark,.07,1.06,0,.45,1.5,.098).rotation.set(.051,.51,-.17)
 }
 rod(fan,dark,[0,0,-.18],[0,0,.18],.32,.31,20);
 for(let i=-6;i<=6;i++){
  const d=Math.sqrt(1.93**2-(i*.29)**2)*2;
  bar(tar,0,5.14+i*.29,-13.78,d,.027,.047)
 }
 halo(group,0,5.16,-13.23,9.8,0xff963b,.78);
 halo(group,0,4.35,-13.31,4.9,0xffd28a,.55);
 for(let i=-2;i<=2;i++){
  const ray=plane(group,shaft,.58+i*.543,2.38,-5.76,1.22,16.4);
  ray.rotation.set(-1.235,-.072,0,'YXZ')
 }
 plate(group,0,2.38,-13.9,4.86,.62,'MOLINO   •   SANTA INÉS','SANTA INÉS   •   MILL');
 // Flecks of flour in the shafts move slowly in the draught.
 const dust=new THREE.BufferGeometry();
 dust.setAttribute('position',new THREE.Float32BufferAttribute(
  Array.from({length:touch?240:720},()=>[rand()*18-9,rand()*5.8,windows[Math.floor(rand()*3)]+rand()*4-1]).flat(),3));
 const motes=add(group,new THREE.Points(dust,new THREE.PointsMaterial({
  color:0xffda93,size:.022,opacity:.35,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})),0,0,0);
 // Tape desk and the relay bank. Keep their target points just outside
 // the collision boxes, so E and touch can both reach them.
 for(const [x,z] of machines)col(x-1.92,x+1.92,z-1.94,z+1.94);
 const desk=node(group,-3.5,0,7.51),relay=node(group,3.5,0,-2.67);
 const reels=[-.168,.168].map(x=>node(desk,x,1.329,.236));
 const handle=node(relay,0,1.028,.472);handle.name='mill-cutout';
 col(-4.51,-2.49,6.73,7.98,{low:1,top:.88});
 col(2.91,4.09,-2.72,-2.22);
 cube(group,surface('boards',0xbf9d78,1,1),-3.5,.82,7.36,2.02,.108,1.25);
 for(const side of [-1,1]){
  bar(iron,-3.5+.86*side,.42,7.36,.178,.82,1.06);
  for(let i=0;i<4;i++){
   const h=.915+i*.081,x=-3.5+.654*side+.03*rand(),z=7.32+rand()*.036;
   const n=(side<0?4:8)-i;
   bar(i===2?oxide:steel,x,h,z,.45,.079,.41);
   const map=canvasTex(256,48,(g,w,h)=>{
    g.fillStyle='#d6bf99';g.fillRect(0,0,w,h);
    g.fillStyle='#382713';g.font='italic bold 28px monospace';
    g.fillText('T. IBARRA',13,34);g.fillStyle='#8e3216';g.fillText('0'+n,199,32);
    for(let j=0;j<160;j++){g.fillStyle='#54140220';g.fillRect(w*rand(),h*rand(),4,3)}
   });
   plane(group,new THREE.MeshPhongMaterial({map}),x,h,z+.207,.321,.057)
  }
 }
 plate(desk,0,.76,.495,.9,.146,'TOMÁS IBARRA','TOMÁS IBARRA','#b7945b','#1b120d');
 plate(desk,0,1.986,-.635,1.59,.423,'ARCHIVO','RECORDS');
 plate(relay,0,.924,.486,.593,.117,'RELÉ   01 / 02','RELAY   01 / 02','#b7945b','#1b120d');
 plate(relay,0,2.492,.162,1.36,.355,'RELÉ','RELAY');
 for(const [x,z] of [[-3.5,7.64],[3.5,-1.92]]){
  bar(oxide,x,2.96,z-.37,.081,.092,1.32);
  bar(steel,x,2.94,z+.21,.11,.24,.11);
  shade(x,2.77,z+.21)
 }
 light(-3.49,1.99,8.03,0xffb458,2.36,4.75);
 if(!touch)light(3.56,2.07,-1.7,0xff9a4c,1.97,4.5);
 const pilot=flat(0x451e14),record=flat(0x801c0c);
 cube(desk,record,0,1.131,.249,.074,.012,.004);
 const red=halo(desk,0,1.133,.26,.4,0xff2407,.9);
 for(const x of [-.294,0,.294])rod(relay,pilot,[x,1.658,.451],[x,1.658,.465],.024);
 // Original Blender equipment shares one GLB, one atlas and one load.
 // The recorder mechanisms and each shutter move in their own local frame.
 for(const [x,z] of [[-9.25,5.7],[9.25,1],[-9.25,-6.5],[9.25,-9.9]]){
  const mesh=node(group,x,0,z),yaw=-Math.sign(x)*pi/2;
  mesh.rotation.y=yaw;hides.push({x,z,yaw,kind:'locker',mesh});
  cube(mesh,brass,0,2.065,0,1.29,.067,.8);
  cube(mesh,lamp,0,2.026,.414,.54,.061,.043);
  halo(mesh,0,2.03,.45,1.22,0xffb855,.52)
 }
 model('mill',kit=>{
  const part=(name,p)=>{const o=kit.getObjectByName(name).clone();p.add(o);return o};
  for(const [x,z] of machines)part('separator',group).position.set(x,0,z);
  part('archivist',desk);part('relay',relay);part('cutout',handle);
  for(const r of reels)part('spool',r);
  for(const s of Object.values(shutters))part('shutter',s);
  for(const h of hides)part('locker',h.mesh)
 });
 // Paired drainage slots alongside the safety line, and loose manifests.
 for(const x of [-1.71,1.71]){
  bar(tar,x,.004,1,.22,.007,29);
  for(let i=0;i<145;i++)bar(steel,x,.01,-13.35+.2*i,.229,.012,.048);
  for(let i=0;i<29;i++)if(rand()>.13)bar(yellow,x*.85,.006,-13+i,.069,.008,.84)
 }
 for(let i=0;i<21;i++){
  const x=-4.28+rand()*2.65,z=8.07+rand()*2.9;
  bar(i%3?0xb8a582:0x998c77,x,.008+i*.0005,z,.224,.004,.32,0,0,rand()*pi)
 }
 batch(beams,new THREE.BoxGeometry());batch(pipes,new THREE.CylinderGeometry(1,1,1,8));
 // Reflections of the clerestory and extractor in shallow pools. Intersect
 // the reflected eye ray with the two lit walls instead of rendering a second
 // scene. The same pool ellipses drive wet footsteps and the water mask.
 const pools=[[.03,6.43,1.32,3.81],[-.8,.48,1.95,1.52],[.42,-4.13,.87,3.42],
  [-3.95,-10.92,2.1,.97],[4.13,-10.15,2.14,1.51],[7.6,4.86,1.24,2.39],[-7.88,-1.17,.84,3.34]];
 const wetMask=canvasTex(512,512,(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);
  for(const [x,z,a,b] of pools){
   g.save();g.translate((x+10)*w/20,(z+14)*h/30);g.scale(w*a/20,h*b/30);
   const r=g.createRadialGradient(0,0,.1,0,0,1);
   r.addColorStop(0,'#f5f5f5');r.addColorStop(.81,'#c8c8c8');r.addColorStop(1,'#000');
   g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()
  }
 });
 const water=new THREE.ShaderMaterial({
  uniforms:{mask:{value:wetMask},ripples:{value:floor.normalMap},angle:{value:0}},
  depthWrite:false,transparent:true,
  vertexShader:`varying vec3 point;
   void main(){vec4 p=modelMatrix*vec4(position,1.);point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 point;
   uniform sampler2D mask,ripples;uniform float angle;
   void main(){
    vec2 n=texture2D(ripples,point.xz*vec2(.28,.84)).rg-.5;
    float wet=texture2D(mask,(point.xz+vec2(10.,14.)+n*2.6)/vec2(20.,30.)).r;
    if(wet<.09) discard;
    vec3 ray=point-cameraPosition;ray.y=-ray.y;
    vec3 sky=vec3(.064,.086,.092);
    if(ray.z<-.02){
     vec2 p=point.xy+ray.xy*((point.z+14.)/-ray.z)+n*1.93;
     float d=min(abs(p.x-4.),abs(p.x+4.));
     sky+=vec3(.94,.46,.15)*(1.-smoothstep(0.,.65,length(vec2(d,p.y-3.32))));
     p.y-=5.14;
     float sunlight=1.-smoothstep(1.59,2.1,length(p));
     sky+=vec3(.97,.56,.24)*sunlight*(.46+.37*cos(7.*(atan(p.y,p.x)-angle)));
    }
    if(ray.x>.02){
     vec2 p=point.zy+ray.zy*((10.-point.x)/ray.x)+n*2.45;
     float window=min(abs(p.x+11.),min(abs(p.x+1.55),abs(p.x-8.05)));
     sky+=vec3(.89,.61,.31)*(1.-smoothstep(1.55,2.26,window))*(1.-smoothstep(1.12,1.62,abs(p.y-4.66)));
    }
    gl_FragColor=vec4(sky,.65*wet);
   }`
 });
 const pool=plane(group,water,0,.003,1,20,30);pool.rotation.x=-pi/2;
 let gate=null,liftTime=0,running=false,powered=true,rpm=1;
 const lampLevels=lights.map(l=>l.intensity);

 function playTape(on){
  running=!!on;red.visible=running;record.color.setHex(on?0xff742b:0x801c0c)
 }
 function power(on){
  pilot.color.setHex(on?0xffd270:0x692915);
  powered=!!on;
  if(!powered)playTape(false);
  workBulb.color.setHex(on?0xffe4a6:0x392d1e);
  for(const glow of workLights)glow.visible=powered;
  // Emergency circuits keep the two bay lamps at half power.
  lights.forEach((l,i)=>{l.intensity=lampLevels[i]*(on?1:l.position.z< -10?.5:0)})
 }
 function reset(){
  gate=null;liftTime=0;rpm=1;handle.rotation.x=0;playTape(false);power(true);
  for(const s of Object.values(shutters))s.position.y=0;
  for(const r of reels)r.rotation.z=0
 }
 reset();
 return {
  id:'mill',group,cols,hides,lights,items:[],marks:[],points,
  bounds:{x0:-10,x1:10,z0:-14,z1:16},interior:true,
  fog:{color:0x564a3c,density:.033},ambient:{color:0x99b6cb,intensity:.78},
  creature:{spawn:{x:-8,z:-10},flight:false},spawns:{start:{x:0,z:13,yaw:0}},
  surfaceAt(x,z){return pools.some(([u,v,a,b])=>((x-u)/a)**2+((z-v)/b)**2<1)?'water':'stone'},
  ceilingAt(x,z){return x< -8.25||x< -3&&Math.abs(z+9)<.7||x<6&&Math.abs(z-10.5)<.7?3.43:6.2},
  reset,playTape,power,
  open(side){
   if(gate||!shutters[side])return;
   gate=shutters[side];power(false)
  },
  update(dt,t){
   if(gate){
    liftTime=Math.min(1,liftTime+dt/1.25);
    gate.position.y=lift*THREE.MathUtils.smoothstep(liftTime,0,1)
   }
   if(running){reels[0].rotation.z-=dt*1.37;reels[1].rotation.z-=dt*1.66}
   handle.rotation.x=THREE.MathUtils.damp(handle.rotation.x,powered?0:1.9,13,dt);
   rpm=powered?Math.min(1,rpm+dt):Math.max(0,rpm-dt*.41);
   fan.rotation.z-=dt*.66*rpm;water.uniforms.angle.value=fan.rotation.z;
   motes.position.set(.81*Math.sin(.31*t),.22*Math.sin(.43*t),.47*Math.cos(.17*t))
  }
 }
}
