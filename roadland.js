// Route 9. Batches use world coordinates so neighbouring strips share their edges.
function countryside(scene,assets,compact){
 const T=THREE,{sin,cos,abs,PI}=Math,R=Route;
 let seed=92017;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const texture=name=>{const a=assets[name];a.encoding=T.sRGBEncoding;a.anisotropy=4;return a};
 const soil=texture('soil');soil.wrapS=soil.wrapT=T.RepeatWrapping;
 const colour=hex=>new T.Color(hex).convertSRGBToLinear();
 scene.fog=new T.FogExp2(colour(0xedd4b2),.00315);
 const hemi=new T.HemisphereLight(0xfff4e5,0xb79272,1.01);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffd59c,2.04);
 sun.castShadow=true;sun.shadow.mapSize.setScalar(compact?1024:2048);
 Object.assign(sun.shadow.camera,{left:-39,right:39,top:39,bottom:-39,near:1,far:210});
 sun.shadow.bias=-.00024;sun.shadow.normalBias=.036;
 scene.add(sun,sun.target);
 const sky=new T.Mesh(new T.SphereGeometry(920,48,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{day:{value:1}},
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float day;
  float h(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){
   vec3 d=normalize(dir);float alt=max(d.y,0.);
   float glow=max(dot(d,normalize(vec3(-.46,.11+.31*day,-1.))),0.);
   vec3 horizon=mix(vec3(1.,.51,.20),vec3(.99,.86,.68),day);
   vec3 c=mix(horizon,vec3(.054,.188,.34),1.-exp(-5.8*alt));
   vec2 p=4.*d.xz/(alt+.042);float f=0.,a=.53;
   for(int i=0;i<5;i++){f+=noise(p)*a;p=mat2(1.6,-1.2,1.2,1.6)*p;a*=.5;}
   float cl=smoothstep(.44,.81,f)*smoothstep(0.,.14,alt);
   c=mix(c,mix(vec3(.65,.63,.59),vec3(1.,.94,.84),f),cl*.77);
   c+=vec3(1.,.61,.27)*(.19*pow(glow,10.)+.52*pow(glow,120.));
   c+=vec3(1.,.95,.72)*smoothstep(.99991,.99997,glow);
   gl_FragColor=vec4(c,1.);
   #include <encodings_fragment>
  }`
 }));sky.renderOrder=-3;scene.add(sky);
 const stone=texture("road/asphalt");stone.wrapS=stone.wrapT=T.RepeatWrapping;
 const asphalt=new T.MeshLambertMaterial({map:soil});
 // Continuous UVs in metres, including the shoulder. Weather the paint with the same aggregate as the surface.
 asphalt.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 lane;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n lane=uv;');
  shader.uniforms.stone={value:stone};
  shader.fragmentShader='uniform sampler2D stone; varying vec2 lane;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    float d=abs(lane.x),s=lane.y;
    vec3 grain=texture2D(map,lane*.21).rgb;
    float grit=texture2D(map,lane*1.4).g;
    float n=grain.g-.55,wear=grit+n*.45;
    vec3 road=vec3(.083,.082,.079)*(.65+.72*n+.65*grit);
    road*=1.+.092*sin(4.1*d+.1*sin(s))+.054*sin(.2*s);
    road*=.77+.39*texture2D(map,vec2(d*.77,s*.018)).g;
    float chips=texture2D(map,lane*2.82).r;
    road*=(.63+.4*chips)*(.36+1.56*texture2D(stone,lane*.256).r);
    float paint=smoothstep(.31,.74,wear)*.82;
    float w=.052+.042*n;
    if(abs(d-3.43)<w*1.36)road=mix(road,vec3(.83,.77,.62),paint);
    if(abs(d-.098)<w)road=mix(road,vec3(.89,.49,.08),paint);
    vec3 edge=vec3(.233,.163,.092)*(.55+1.8*n+.65*grit);
    vec3 field=mix(vec3(.215,.172,.064),vec3(.37,.245,.088),.5+.5*sin(.23*s+.15*d));
    field*=.6+1.95*n+.7*grit;
    vec3 base=mix(road,edge,smoothstep(3.69,3.89,d+1.23*n));
    vec3 c=mix(base,field,smoothstep(4.7,5.6,d+n*1.8));
    float fork=3.55+13.9*clamp((s-${R.end-150}.)/113.,0.,1.);
    if(lane.x>2.9&&s>${R.end-150}.){
     float a=abs(lane.x-fork);
     vec3 dirt=mix(edge*1.4,edge*.67,smoothstep(.35,.80,abs(a-1.)));
     c=mix(c,dirt,(1.-smoothstep(2.63,3.18,a+n))*smoothstep(2.9,4.,lane.x));
    }
    diffuseColor.rgb*=c;
  `);
 };
 const wood=new T.MeshLambertMaterial({color:0x3b2a21}),wire=new T.MeshBasicMaterial({color:0x30261e});
 // Tapered blades soften the cutout edges along the gravel.
 const tuftGeo=new T.BufferGeometry(),stems=[];
 for(let i=0;i<44;i++){
  const x=rand()-.5,z=(rand()-.5)*.75;
  stems.push(x-.012,0,z,x+.012,0,z,x+.08*rand(),.35+.67*rand(),z+.08)
 }
 tuftGeo.setAttribute('position',new T.Float32BufferAttribute(stems,3));
 const straw=new T.MeshBasicMaterial({color:colour(0xa8944d),side:T.DoubleSide});
 const blade=new T.PlaneGeometry(1,1);blade.translate(0,.5,0);
 const card=(name,tint)=>new T.MeshBasicMaterial({map:texture(name),color:colour(tint),side:T.DoubleSide,alphaTest:.42});
 const grass=card('meadow',0xc0b57e),corn=card('maize',0xcabe85),branch=card('crown',0xacac82);
 const bark=wood.clone();const bole=new T.CylinderGeometry(.29,.5,1,7);bole.translate(0,.5,0);
 const treeline=['road/tree-ash-m','road/tree-oak-m'].map((key,i)=>{
  const mat=card(key,0xffedca);mat.map.repeat.x=.125;mat.map.offset.x=i*.5;return mat
 });
 const board=new T.BoxGeometry(1,1,1);
 const matrix=new T.Object3D(),groups=[],times=[];
 const shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=96;
 const ctx=shadowTex.getContext('2d'),grad=ctx.createRadialGradient(48,48,1,48,48,47);
 grad.addColorStop(0,'rgba(34,20,15,.74)');grad.addColorStop(.65,'rgba(35,21,13,.32)');grad.addColorStop(1,'rgba(30,20,10,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false});
 const flat=new T.PlaneGeometry(1,1);flat.rotateX(-PI/2);
 for(const mat of [grass,corn,branch]){
  mat.onBeforeCompile=shader=>{
   const clock={value:0};times.push(clock);shader.uniforms.clock=clock;
   shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    transformed.x+=uv.y*uv.y*.029*sin(clock*2.+instanceMatrix[3].x*1.7+instanceMatrix[3].z*.32);`);
  };
 }
 function chunk(start){
  const g=new T.Group();scene.add(g);groups.push({g,start});
  const pos=[],uv=[],ix=[];
  const widths=[-370,-175,-95,-55,-34,-22,-14,-10,-7,-5,-4,0,4,5,7,10,14,22,34,55,95,175,370];
  const n=widths.length;
  for(let i=0;i<=64;i++){
   const s=start+i*2;
   widths.forEach((d,j)=>{
    pos.push(R.x(s)+d,R.ground(s,d),-s);uv.push(d,s);
    const a=i*n+j;
    if(i&&j)ix.push(a-n-1,a-n,a,a-n-1,a,a-1);
   })
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const ground=new T.Mesh(geo,asphalt);ground.receiveShadow=true;g.add(ground);
  const batches=new Map();
  function put(shape,mat,d,s,lift,w,h,depth,rot=0,lean=0,shade=1){
   if(s>R.end-171&&d>4&&d<39&&mat!==wire)return;
   matrix.position.set(R.x(s)+d,R.ground(s,d)+lift,-s);
   matrix.scale.set(w,h,depth);matrix.rotation.set(0,rot,lean,'YXZ');matrix.updateMatrix();
   if(!batches.has(mat))batches.set(mat,{shape,items:[]});
   batches.get(mat).items.push([matrix.matrix.clone(),shade]);
  }
  function tree(d,s,H){
   if(abs(d)>32){
    const mat=treeline[rand()<.5?0:1],a=rand()*PI;
    for(const r of [a,a+PI/2])put(blade,mat,d,s,-.4,H*1.3,H*1.25,1,r,0,.66+rand()*.36);
    return
   }
   const lean=(rand()-.5)*.25;
   put(bole,bark,d,s,-.24,H*.059,H*.79,H*.059,0,lean,.4);
   put(flat,shadow,d,s,.05,H*.98,H*.85,1);
   const many=abs(d)<35?10:5;
   for(let i=0;i<many;i++){
    const a=i*2.399,r=H*(.04+.15*rand());
    const w=H*(.4+rand()*.35);
    put(blade,branch,d+cos(a)*r-H*.56*lean,s+sin(a)*r,H*(.28+rand()*.31),w,w*(.84+rand()*.43),1,a,cos(a)*.55,.56+rand()*.67)
   }
  }
  function line(d,s,z,d2,s2,z2,r,mat){
   const from=new T.Vector3(R.x(s)+d,R.ground(s,d)+z,-s);
   const to=new T.Vector3(R.x(s2)+d2,R.ground(s2,d2)+z2,-s2);
   matrix.position.lerpVectors(from,to,.5);matrix.scale.set(r,r,from.distanceTo(to));
   matrix.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.sub(from).normalize());matrix.updateMatrix();
   if(!batches.has(mat))batches.set(mat,{shape:board,items:[]});
   batches.get(mat).items.push([matrix.matrix.clone(),1]);
  }
  for(const side of [-1,1]){
   for(let i=0;i<32;i++){
    const s=start+i*4,d=side*9.2;
    if(s>R.end-184&&side>0)continue;
    put(board,wood,d,s,.56,.128,1.46,.122,rand()*.5,(rand()-.5)*.15);
    for(const h of [.56,1.07])line(d,s,h,d,s+4,h,.043,wire)
   }
   for(let i=0;i<10;i++){
    const s=start+rand()*128;
    if(s>R.end-184&&side>0)continue;
    tree(side*(12+rand()**2*98),s,6+rand()*10);
   }
   for(let i=0;i<(compact?340:560);i++){
    const s=start+rand()*128,d=side*(4.36+rand()**1.8*4.6);
    put(tuftGeo,straw,d,s,-.045,.65+rand(),.14+rand()*.39,.8,rand()*PI,0,.42+rand()*.94)
   }
   for(let i=0;i<(compact?360:610);i++){
    const s=start+rand()*128,d=side*(4.75+rand()**1.45*7.5);
    put(blade,grass,d,s,-.12,1+rand()*2.3,.26+rand()*.63,1,rand()*PI,0,.63+rand()*.63)
   }
   for(let i=0;i<(compact?290:540);i++){
    const s=start+rand()*128,d=side*(11+rand()**1.5*34);
    if(side>0&&s>R.end-184)continue;
    put(blade,corn,d,s,-.11,2+rand()*1.6,1.8+rand()*.81,1,rand()*PI,0,.65+rand()*.56)
   }
   for(let i=0;i<16;i++){
    const s=start+rand()*128;
    put(blade,branch,side*(95+rand()*128),s,-2,22,13+rand()*13,1,rand()*PI,0,.42)
   }
  }
  for(let s=start;s<start+128;s+=32){
   if(s>R.end-195)continue;
   put(board,wood,7.85,s,4.54,.215,9.7,.23);put(board,wood,7.85,s,8.72,2.9,.14,.19);
   for(const k of [-1.24,1.24]){
    put(board,wire,7.85+k,s,8.9,.11,.39,.12);
    const sag=i=>9.05-.92*sin(i*PI/8);
    for(let i=0;i<8;i++)line(7.85+k,s+4*i,sag(i),7.85+k,s+4*i+4,sag(i+1),.029,wire)
   }
  }
  for(const [mat,{shape,items}] of batches){
   const m=new T.InstancedMesh(shape,mat,items.length);
   items.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,new T.Color().setScalar(c))});
   m.castShadow=mat===wood||mat===bark||mat===branch||(!compact&&mat===corn);
   m.receiveShadow=mat===wood;m.userData.range=mat===straw?42:mat===grass?104:mat===corn?176:455;g.add(m)
  }
 }
 for(let start=-384;start<R.end+490;start+=128)chunk(start);
 function prop(name,s,d,angle){
  const obj=assets[name].clone();obj.position.set(R.x(s)+d,R.ground(s,d),-s);
  obj.rotation.y=angle;obj.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true});scene.add(obj);return obj
 }
 const pump=prop('pumphouse',R.end-8,30,-PI/2-Math.atan(R.slope(R.end-8)));prop('harrow',R.end-28,37,-.7);
 prop('harrow',51,-14,.79);prop('pumphouse',63,-22,1.16);

 // Enamel markers stay outside the drivable shoulder.
 function sign(s,label){
  const face=document.createElement('canvas');face.width=512;face.height=160;
  const c=face.getContext('2d');c.fillStyle='#194338';c.fillRect(0,0,512,160);
  c.strokeStyle=c.fillStyle='#edead6';c.lineWidth=7;c.strokeRect(7,7,498,146);
  c.font='bold 80px sans-serif';c.textAlign='center';c.fillText(label,256,109);
  for(let i=0;i<950;i++){c.fillStyle='rgba(53,27,11,.19)';c.fillRect(rand()*512,rand()*160,rand()*6,rand()*4)}
  const plate=new T.CanvasTexture(face);plate.encoding=T.sRGBEncoding;
  const post=new T.Mesh(new T.BoxGeometry(.13,2.9,.12),wood);
  post.position.set(R.x(s)+7.16,R.ground(s,7.16)+1.4,-s);post.castShadow=true;scene.add(post);
  const m=new T.Mesh(new T.PlaneGeometry(2.48,.775),new T.MeshLambertMaterial({map:plate,side:T.DoubleSide}));
  m.position.copy(post.position);m.position.y+=1.2;m.position.z+=.12;m.rotation.y=-.14;scene.add(m)
 }
 sign(84,'↑   9   ·   N');sign(1150,'↑   9   ·   N');sign(R.end-320,'9B  ·  170 m');sign(R.end-154,'9B    →');
 return {shadow,pump,update(p){
  const day=1-R.clamp((p.s-1050)/2200,0,1);
  sky.material.uniforms.day.value=day;sky.position.set(p.x,p.y,-p.s);
  hemi.intensity=.48+day*.31;sun.intensity=1.38+.42*day;
  sun.target.position.set(p.x,p.y,-p.s-13);
  sun.position.copy(sun.target.position).add(new T.Vector3(-36,9+24*day,-78));
  for(const clock of times)clock.value=p.time;
  for(const {g,start} of groups){
   const dist=abs(start+64-p.s)-64;
   g.visible=dist<460;
   if(g.visible)for(const m of g.children)m.visible=dist<(m.userData.range||460)
  }
 }}
}
