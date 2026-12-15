// Survey coordinates in metres. The crop renderer, stealth checks and paper map use the same cuts.
const Hollow=(()=>{
 const chain=(...points)=>points.slice(1).map((p,i)=>[...points[i],...p]);
 const paths=[[8,40,60,40],[60,40,55,74],[-8,-10,-60,-10],[-60,-10,-62,-42],[8,-62,50,-62],[-8,74,-50,80],
  ...chain([8,-92.2],[14,-93],[38,-90],[56,-96],[70,-97.5])];
 const trails=[
  [19,26,19,40],[-66,43,-74,47],
  ...chain([-39,36],[-45,30],[-70,30],[-76,24],[-73,17],[-73,-2],[-68,-10],[-60,-10]),
  ...chain([-76,24],[-84,13],[-83,-9],[-74,-25],[-62,-42],[-49,-54],[-30,-58]),
  ...chain([-30,24],[-32,14],[-26,4],[-34,-10],[-38,-26],[-27,-39],[-30,-58]),
  ...chain([-70,30],[-66,43],[-46,47],[-47,69],[-50,80]),
  ...chain([35,-20],[38,-34],[53,-42],[50,-62],[39,-74],[38,-90]),
  ...chain([36,1],[42,14],[38,24],[48,34],[48,40]),
  ...chain([55,74],[39,66],[34,53],[20,40])
 ];
 const creek=z=>-55+3*Math.sin((z-30)*.105)+1.45*Math.sin((z-30)*.25);
 const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 const bank=z=>smooth(-79,-66,z)*(1-smooth(44,53,z));
 function bed(x,z){
  if(x>=-43||x<=-96||z<-79||z>68)return 0;
  const d=Math.abs(x-creek(z));
  const valley=(-.82+.24*smooth(9,1,Math.abs(z+10)))*(1-smooth(1.4,6.5,d));
  const ridge=smooth(5,10,Math.max(Math.abs(x+73),Math.abs(z-8)))*smooth(-66,-82,x)*smooth(-96,-86,x)*(1-smooth(18,26,z));
  return bank(z)*(valley+ridge*(1.48+.53*Math.sin(z*.17)+.25*Math.sin(x*.47)))
 }
 const deck=x=>.06+.35*Math.cos((x+55)*Math.PI/14);
 const bridge=(x,z)=>Math.abs(x+55)<=7&&Math.abs(z-30)<1.65;
 const height=(x,z)=>bridge(x,z)?deck(x):bed(x,z);
 const surface=(x,z)=>bridge(x,z)?'wood':bed(x,z)<-.315?'water':null;
 function edges([l,r,n,s],z){
  const u=Math.max(0,Math.min(z-n,s-z));
  const taper=Math.max(0,8-u)*.68;
  const left=l+2.3+2.2*Math.sin(z*.19)+1.5*Math.sin(z*.079)+taper;
  const right=r-3.5+2.9*Math.sin(z*.15+2)+1.7*Math.sin(z*.41)-taper;
  return [l<0?Math.max(left,-89+46*bank(z)):Math.max(l,left,roadX(z)+4.85),Math.min(r,right)]
 }
 function planted(field,x,z){
  const [l,r,n,s]=field;
  if(x<=l||x>=r||z<=n||z>=s)return false;
  const [a,b]=edges(field,z);
  return x>a&&x<b
 }
 return {paths,trails,creek,bed,deck,height,surface,edges,planted}
})();

function buildHollow({scene,farm,props,cols,camera,touch,dSeg}){
 const {bed,deck,creek}=Hollow;
 // Refine the strip where the creek cuts the ground, leaving the rest of the plane coarse.
 const grid=new THREE.PlaneGeometry(280,280,58,150);
 const pos=grid.attributes.position,uv=grid.attributes.uv;
 for(let i=0;i<pos.count;i++){
  const j=i%59,k=Math.floor(i/59);
  const x=j===0?-140:j===58?140:-98+j,z=k===0?-140:k===150?140:k-81;
  pos.setXYZ(i,x,-z,bed(x,z));uv.setXY(i,x/280+.5,.5-z/280)
 }
 grid.computeVertexNormals();farm.ground.geometry.dispose();farm.ground.geometry=grid;
 const grove=new THREE.Group();scene.add(grove);
 function model(file,x,z){
  const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
  props.model(file,m=>group.add(m));return group
 }
 const bus=model('schoolbus',19,27),tower=model('lofttower',-74,43);
 farm.shelter({cx:19,cz:27,w:3,d:10});
 const pump=model('pumphouse',-73,8),tractor=model('harrow',51,35);
 farm.shelter({cx:-73,cz:8,w:8,d:6});
 const wall=(x0,x1,z0,z1,low=0)=>cols.push({x0,x1,z0,z1,low});
 wall(17.5,20.5,22,24.85);
 wall(17.5,18.3,24.85,32);wall(19.7,20.5,24.85,32);
 wall(-76.32,-71.68,40.68,45.32);
 for(const x of [-76.91,-69.09])wall(x-.1,x+.1,5,11);
 for(const z of [5.09,10.91]){
  wall(-77,-74.5,z-.1,z+.1);wall(-71.5,-69,z-.1,z+.1)
 }
 wall(-76.85,-75.15,6.15,9.85);wall(49.75,52.25,33,37);
 const water=new THREE.PlaneGeometry(9,144,1,144),wp=water.attributes.position;
 for(let i=0;i<wp.count;i++){
  const z=Math.floor(i/2)-77;
  wp.setXYZ(i,creek(z)+(i%2?4.5:-4.5),-.315,z)
 }
 water.computeVertexNormals();
 const ripple=new THREE.ShaderMaterial({
  uniforms:{flow:{value:0},mist:{value:scene.fog.color},density:{value:.032}},
  vertexShader:`varying vec3 world;
   void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
  fragmentShader:`varying vec3 world;
   uniform float flow,density;
   uniform vec3 mist;
   void main(){
    vec2 p=world.xz;
    vec3 v=normalize(cameraPosition-world);
    float d=distance(cameraPosition,world);
    float a=sin(p.x*8.+sin(p.y*5.+flow))+sin(4.*p.y+flow);
    float w=sin(p.y*22.+a*2.+flow*2.)*.45+sin(p.x*17.+a*4.-flow)*.24;
    vec3 n=normalize(vec3(a*.046,1.,w*.28));
    float sky=pow(1.-max(dot(n,v),0.),3.);
    vec3 r=reflect(-v,n);
    float l=pow(max(dot(r,normalize(vec3(.18,.32,-.93))),0.),36.);
    vec3 lamp=vec3(-61.,2.48,29.09)-world;
    float amber=pow(max(dot(r,normalize(lamp)),0.),23.)/(1.+dot(lamp,lamp)*.03);
    vec3 col=mix(vec3(.025,.063,.058),vec3(.19,.31,.37),sky*.84)+l*vec3(.4,.54,.65);
    col*=.78+.13*sin(p.x*2.+sin(p.y*.34))+.07*sin(p.x*5.+w);
    col*=.52+.48*smoothstep(1.2,2.8,abs(p.y-30.));
    col+=amber*vec3(.98,.48,.12);
    gl_FragColor=vec4(mix(col,mist,1.-exp(-d*d*density*density)),1.);
   }`
 });
 const stream=new THREE.Mesh(water,ripple);grove.add(stream);
 let seed=7319;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 // Wet sleepers and paired rails, with wire sagging between the uprights.
 const oak=farm.surface('boards',0x896b50,.23,2.1);oak.shininess=24;oak.specular.setHex(0x344046);
 const iron=new THREE.MeshLambertMaterial({color:0x342b22});
 for(let i=0;i<46;i++){
  const x=-62+(i+.5)*14/46;
  const plank=farm.cube(scene,oak,x,deck(x)-.08,30+(rand()-.5)*.11,.296,.16,3.38+rand()*.23);
  plank.rotation.z=deck(x+.5)-deck(x-.5);plank.rotation.x=(rand()-.5)*.019;
 }
 for(const s of [-1,1]){
  const z=30+s*1.58;
  wall(-61.2,-48.8,z-.08,z+.08,1);
  farm.cube(scene,farm.wood,-55,-.08,z,14,.38,.24);
  for(let i=-3;i<=3;i++){
   const x=-55+i*2;
   farm.cube(scene,farm.wood,x,deck(x)-.4,z,.22,3.04,.22).rotation.x=.06*(rand()-.5);
   farm.cube(scene,iron,x,deck(x)+.9,z,.24,.11,.24);
   if(i===3)continue;
   const dy=deck(x+2)-deck(x);
   farm.cube(scene,farm.wood,x+1,deck(x)+dy*.5+.97,z,2.08,.11,.14).rotation.z=Math.atan(dy*.5);
   if(i!==-1||s<0)farm.cube(scene,farm.wood,x+1,deck(x)+dy*.5+.48,z,2.05,.1,.068).rotation.z=Math.atan(dy*.5)+.05;
  }
 }
 const pole=-61;
 farm.cube(scene,farm.wood,pole,1.38,28.42,.18,3,.18);
 farm.cube(scene,iron,pole,2.71,28.8,.1,.09,.9);
 const lightMat=new THREE.MeshBasicMaterial({color:0xffc367});
 function lamp(parent,x,y,z){
  farm.cube(parent,iron,x,y+.18,z,.34,.08,.32);
  farm.cube(parent,lightMat,x,y,z,.15,.3,.15);
  farm.cube(parent,iron,x,y-.18,z,.23,.08,.23);
  return farm.halo(parent,x,y,z,3.9,0xff973a,.75)
 }
 lamp(grove,pole,2.48,29.09);
 const lantern=new THREE.Group();pump.add(lantern);lamp(lantern,0,2.84,3.16);
 // Both lanterns share a light. Keep the pool on the nearest one to limit shader variants.
 const glow=new THREE.PointLight(0xff963c,0,10,1.35);scene.add(glow);
 const bark=farm.surface('boards',0x453d31,1,3);
 const leaf=new THREE.MeshLambertMaterial({map:new THREE.TextureLoader().load('assets/crown.webp'),alphaTest:.41,side:THREE.DoubleSide,color:0x566457});
 const matrix=new THREE.Object3D(),logs=[],crowns=[],stones=[],rushes=[];
 function add(batch,x,y,z,w,h,d,rx,ry,rz){
  matrix.position.set(x,y,z);matrix.rotation.set(rx,ry,rz,'YXZ');matrix.scale.set(w,h,d);matrix.updateMatrix();
  batch.push(matrix.matrix.clone())
 }
 function batch(geo,mat,items,cast=false){
  const m=new THREE.InstancedMesh(geo,mat,items.length);
  items.forEach((v,i)=>m.setMatrixAt(i,v));m.castShadow=cast;m.receiveShadow=true;m.frustumCulled=false;
  grove.add(m);return m
 }
 const trunks=[[-65,34],[-68,26],[-75,31],[-79,18],[-66,14],[-81,3],[-85,22],[-78,-6],[-68,-17],[-61,-31],[-43,-39],[-49,22],[-46,37],[-46,16],[-47,4]];
 for(let i=0;i<(touch?70:120);i++){
  const x=-94+rand()*32,z=-62+rand()*116;
  if(Math.hypot(x+74,z-43)<6||x>-80&&Math.abs(z-8)<7||Math.abs(z-30)<4||Math.abs(x-creek(z))<5||
     [...Hollow.paths,...Hollow.trails].some(p=>dSeg(x,z,...p)<2.8)||trunks.some(([a,b])=>Math.hypot(a-x,b-z)<3.4))continue;
  // Leave a line of sight from the lookout deck to the truck.
  if(x>-78&&Math.abs(z-(44.6+(x+71.4)*.47))<4.5)continue;
  trunks.push([x,z])
 }
 for(const [x,z] of trunks){
  const y=bed(x,z),h=6+rand()*9,r=.22+rand()*.25;
  wall(x-r*.78,x+r*.78,z-r*.78,z+r*.78);
  add(logs,x,y+h*.5-.2,z,r,h+.6,r,0,rand()*6,.06*(rand()-.5));
  for(let j=0;j<5;j++){
   const a=j*2.4+x,l=1.6+rand()*2.3;
   // A fork below the crown, angled out from the end of the main bough.
   if(j<3){
    const b=a+.8;
    add(logs,x+Math.sin(a)*l*.71+Math.sin(b)*.34,y+h*(.4+j*.105)+l*.17+.39,z+Math.cos(a)*l*.71+Math.cos(b)*.34,.18*r,1.2,.18*r,.68,b,0)
   }
   add(logs,x+Math.sin(a)*l*.42,y+h*(.4+j*.105),z+Math.cos(a)*l*.42,.38*r,l,.38*r,1.03,a,0);
   if(j>1&&rand()>.14)add(crowns,x+Math.sin(a)*l*.8,y+h*(.52+j*.105),z+Math.cos(a)*l*.8,7,6,1,-.45,a,rand())
  }
 }
 batch(new THREE.CylinderGeometry(.42,1,1,7,1,true),bark,logs,true);
 batch(new THREE.PlaneGeometry(1,1),leaf,crowns);
 for(let i=0;i<(touch?300:600);i++){
  const z=-68+rand()*125,x=creek(z)+(rand()<.5?-1:1)*(2.1+rand()*3.8),y=bed(x,z);
  if(Math.abs(z-30)<2||Math.abs(z+10)<2)continue;
  const r=.06+rand()*.35;
  add(stones,x,y,z,r*1.5,r*.78,r,rand(),rand()*5,rand());
  if(y<-.5)continue;
  for(let j=0;j<5;j++)add(rushes,x+rand()*.4,y+.22,z+rand()*.4,.027,.5+rand()*.68,.027,rand()-.5,rand()*6,rand()-.5)
 }
 const rocks=batch(new THREE.IcosahedronGeometry(1,0),farm.surface('stone',0x736e63),stones);
 const reeds=batch(new THREE.ConeGeometry(1,1,3),new THREE.MeshLambertMaterial({color:0x766a40}),rushes);
 let echo=false,shut=false,blackout=-10;
 return function update(t,play,steady,emit,watcher){
  const {x,z}=camera.position;
  bus.visible=Math.hypot(x-19,z-27)<1.48/scene.fog.density;
  tower.visible=Math.hypot(x+74,z-43)<2/scene.fog.density;
  tractor.visible=Math.hypot(x-51,z-35)<63;
  pump.visible=Math.hypot(x+73,z-8)<72;
  const distance=Math.hypot(Math.max(0,x+43),Math.max(0,z-53,-79-z));
  grove.visible=distance<1.8/scene.fog.density;
  rocks.visible=reeds.visible=distance<1/scene.fog.density;
  watcher.visible=false;
  if(!grove.visible){glow.intensity=0;echo=shut=false;return}
  ripple.uniforms.flow.value=t;ripple.uniforms.density.value=scene.fog.density;
  const near=Math.hypot(x+73,z-11);
  if(play&&Hollow.surface(x,z)==='wood'&&!echo){
   echo=true;
   emit('wood1',.23,-49,30,.65,.55);emit('wood0',.2,-51,30,.63,1.18);emit('wood2',.16,-53,30,.6,1.79)
  }
  if(play&&near<9&&z>11&&!shut){
   shut=true;blackout=t;
   emit('shut',.44,-73,5,.74,0);emit('swish',.24,-73,6,.55,.44)
  }
  if(near>21||t<blackout)shut=false;
  if(Math.hypot(x+55,z-30)>26)echo=false;
  const dark=shut&&t-blackout<3.2;
  lantern.visible=!dark;
  // A second set of footsteps has arrived first. Retreat behind the jamb before the player enters.
  const age=t-blackout;
  if(play&&dark&&z>10.9&&age<1.65){
   const retreat=Math.min(1,Math.max(0,(age-.88)/.77,(14-z)/3));
   watcher.visible=true;
   watcher.position.set(-73+2.2*retreat*retreat,0,4.42);
   watcher.head.rotation.z=steady?0:-.53*Math.min(1,age*2);
   watcher.upper.rotation.z=-.16*retreat
  }
  const shed=near<13;
  glow.position.set(shed?-73:pole,shed?2.66:2.38,shed?11.72:29.45);
  const fade=Math.min(1,Math.abs(near-13)/2);
  glow.intensity=shed&&dark?0:fade*(3.4+(steady?0:.14*Math.sin(t*6)));
 }
}
