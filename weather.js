// The same cloud field lights the horizon and reflects in the wheel ruts.
function buildWeather(scene,camera,rnd,canvasTex,mesh,surface,touch){
 const time={value:0},flash={value:0},loader=new THREE.TextureLoader();
 const storm=loader.load('assets/storm.webp');
 const grain=canvasTex(256,256,g=>{
  const pixels=g.createImageData(256,256);
  for(let i=0;i<pixels.data.length;i+=4){
   pixels.data[i]=rnd(0,256);pixels.data[i+1]=rnd(0,256);pixels.data[i+2]=rnd(0,256);pixels.data[i+3]=255
  }
  g.putImageData(pixels,0,0)
 },1);
 const uniforms={clouds:{value:storm},grain:{value:grain},stormTime:time,flash,dawn:{value:0},sunset:{value:0}};
 const skyCode=`
  uniform sampler2D clouds,grain;
  uniform float stormTime,flash,dawn,sunset;
  vec3 stormColor(vec3 v){
   vec3 lightDir=normalize(vec3(.185,.365,-1.));
   float d=distance(v,lightDir);
   float angle=atan(v.x,-v.z)-.30;
   float lon=atan(sin(angle),cos(angle));
   vec2 uv=vec2(.5+sin(lon*.5)*.67,v.y*1.25+.022);
   float back=smoothstep(1.45,2.6,abs(lon));
   uv.x=mix(uv.x,.24+.21*sin(lon),back);
   float veil=texture2D(grain,v.xz*.04+vec2(stormTime*.0006,0.)).r;
   vec3 deck=texture2D(clouds,uv+vec2(.026*sin(.045*stormTime),.012*veil)).rgb;
   float horizon=smoothstep(-.02,.1,v.y);
   vec3 color=deck*vec3(.61,.66,.72)+vec3(.009,.016,.025);
   float lunar=1.-smoothstep(.023,.025,d);
   float maria=texture2D(grain,v.xy*.53).r*.65+texture2D(grain,v.xy*1.9).g*.35;
   float halo=.28*exp(-d*12.)+.22*exp(-d*37.);
   color=mix(color+vec3(.72,.86,1.)*halo,vec3(.8,.89,.98)*(.72+.35*maria),lunar);
   // Layered ridges fade into the same fog as the fields below.
   float line=.066+.022*sin(11.*angle)+.016*sin(5.*angle)+.006*sin(31.*angle);
   float pines=texture2D(grain,vec2(angle/6.283185*18.,.3)).r;
   float ridge=smoothstep(line-.008,line+.004,v.y-.012*pines);
   color+=vec3(.26,.108,.04)*exp(-abs(v.y-.095)*19.)*(.53+.47*sin(angle+1.9));
   color=mix(vec3(.073,.104,.136),color,ridge);
   color+=flash*(.18+deck)*vec3(.6,.78,1.);
   color=mix(vec3(.125,.18,.21)+flash*.11,color,horizon);
   if(sunset>0.){
    // The gap in the cloud deck faces south along the road. The reverse view stays cool.
    vec3 sunDir=normalize(vec3(.27,.164,1.));
    float radius=distance(v,sunDir);
    vec2 bank=vec2(.5+.35*(v.x-.27*v.z),.134+v.y*1.42);
    bank+=vec2(.022*sin(stormTime*.045),.01*veil);
    float gap=texture2D(clouds,bank).b;
    float high=smoothstep(.04,.66,v.y);
    float glow=exp(-radius*2.15);
    vec3 shade=mix(vec3(.56,.49,.45),vec3(.19,.245,.316),high);
    vec3 pearl=mix(vec3(.96,.815,.63),vec3(.55,.64,.70),high);
    vec3 evening=mix(shade,pearl,smoothstep(.09,.88,gap));
    evening=mix(evening,evening.bgr*vec3(.76,.85,.91),smoothstep(.7,1.85,radius));
    evening+=vec3(.27,.12,.037)*glow*(.55+gap);
    evening+=vec3(1.,.71,.38)*(.47*exp(-radius*13.)+1.-smoothstep(.014,.017,radius));
    evening=mix(vec3(.23,.262,.277),evening,ridge);
    color=mix(color,mix(vec3(.53,.483,.423),evening,horizon),sunset);
   }
   if(dawn<.01)return color;
   // Dawn (epilogue): the storm's deck thinned over a pale east, no moon, the ridges dark against it.
   float sun=distance(v,normalize(vec3(.62,.07,.78)));
   vec3 day=mix(vec3(.86,.54,.38),vec3(.3,.36,.47),smoothstep(0.,.42,v.y));
   day=day*(.72+.42*deck.b)+vec3(1.,.72,.48)*(.5*exp(-sun*5.)+.5*exp(-sun*30.));
   day=mix(vec3(.17,.15,.16),day,ridge);
   return mix(color,mix(vec3(.36,.33,.32),day,horizon),dawn);
  }`;
 const sky=mesh(scene,new THREE.SphereGeometry(245,48,24),new THREE.ShaderMaterial({
  uniforms,side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:skyCode+`varying vec3 dir;
   void main(){gl_FragColor=vec4(stormColor(normalize(dir)),1.);}`
 }));
 sky.castShadow=sky.receiveShadow=false;
 const ground=mesh(scene,new THREE.PlaneGeometry(280,280),surface('soil',0x948a7c,90));
 ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 const roadMat=surface('tracks',0xd6d1c6,1,26,.012);
 const lampPosition=new THREE.Vector3(roadX(46)-4.32,5.58,46);
 roadMat.specular.setHex(0x1c2429);roadMat.shininess=19;
 roadMat.transparent=true;
 roadMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.uniforms.lampPosition={value:lampPosition};
  shader.vertexShader='varying vec3 lane; varying float across;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   across=(uv.x-.5)*7.1;
   lane=(modelMatrix*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader=skyCode+'varying vec3 lane; varying float across; uniform vec3 lampPosition;\n'+shader.fragmentShader.replace('#include <envmap_fragment>',`
   vec2 st=lane.xz;
   vec2 variation=texture2D(grain,st*vec2(.009,.0027)).rg;
   float grit=texture2D(grain,st*.054).r;
   float track=abs(abs(across)-1.18+.18*(variation.x-.5));
   float wet=1.-smoothstep(.1,.35,track+.17*grit+.5*(variation.y-.6));
   float water=wet*smoothstep(.29,.66,variation.x);
   vec2 ripple=texture2D(grain,st*.027+vec2(.0,stormTime*.024)).rg-.5;
   vec3 view=normalize(lane-cameraPosition);
   vec3 reflected=reflect(view,normalize(vec3(.037*ripple.x,1.,.044*ripple.y)));
   float fresnel=.14+.78*pow(1.-abs(view.y),3.);
   outgoingLight*=.77+.29*variation.y-.31*water;
   outgoingLight+=stormColor(reflected)*fresnel*(.095+1.14*water);
   vec3 toLamp=lampPosition-lane;
   float glint=pow(max(dot(reflected,normalize(toLamp)),0.),46.);
   outgoingLight+=vec3(1.,.49,.15)*glint*(.11+water)*min(1.,122./dot(toLamp,toLamp));
   diffuseColor.a=1.-smoothstep(2.45,3.46,abs(across)+.32*grit+.35*variation.x);
  `)
 };
 // The dirt texture and water use the original UVs. Only the roadbed bends.
 const bed=new THREE.PlaneGeometry(7.1,260,1,260),verticesRoad=bed.attributes.position;
 for(let i=0;i<verticesRoad.count;i++)verticesRoad.setX(i,verticesRoad.getX(i)+roadX(-verticesRoad.getY(i)));
 const road=mesh(scene,bed,roadMat,0,.018,0);
 road.rotation.x=-Math.PI/2;road.castShadow=false;
 // World-space slanted drops wrap around the moving camera in a single draw.
 const rainGeo=new THREE.BufferGeometry(),seeds=[],ends=[];
 for(let i=0;i<(touch?950:2300);i++){
  const p=[rnd(0,26),rnd(0,11),rnd(0,26)];
  seeds.push(...p,...p);ends.push(0,1)
 }
 rainGeo.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
 rainGeo.setAttribute('tip',new THREE.Float32BufferAttribute(ends,1));
 const roofs=[];
 function shelter({cx,cz,w,d}){
  roofs.push(new THREE.Vector4(cx,cz,w/2+.4,d/2+.4))
 }
 const rain=new THREE.LineSegments(rainGeo,new THREE.ShaderMaterial({
  uniforms:{...uniforms,roofs:{value:roofs}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float tip; varying float alpha; uniform float stormTime,flash,sunset;
   uniform vec4 roofs[5];
   void main(){
    vec3 box=vec3(26.,11.,26.);
    vec3 velocity=vec3(1.6,-10.-position.y*.34,.45);
    vec3 drop=mod(position+stormTime*velocity-cameraPosition+box*.5,box)-box*.5;
    float dist=length(drop);
    drop+=velocity*tip*(.012+.0006*position.x);
    vec3 world=drop+cameraPosition;
    bool inside=false;
    for(int i=0;i<5;i++){
     inside=inside||all(lessThan(abs(world.xz-roofs[i].xy),roofs[i].zw));
    }
    alpha=(inside||world.y<0.)?0.:(.15+flash*.2)*smoothstep(.45,1.65,dist)*(1.-smoothstep(4.,13.,dist))*(1.-tip*.85);
    alpha*=1.-smoothstep(.0,.76,sunset);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`varying float alpha;
   void main(){gl_FragColor=vec4(.63,.78,.9,alpha);}`
 }));
 rain.frustumCulled=false;scene.add(rain);
 // Broken silhouettes at the base of the fence and the edge of the fields.
 const grassGeo=new THREE.BufferGeometry(),vertices=[],colors=[];
 for(let i=0;i<32;i++){
  const x=rnd(-.31,.31),z=rnd(-.34,.34),h=rnd(.09,.56),w=rnd(.005,.021),bend=rnd(-.16,.16);
  vertices.push(x-w,0,z,x+w,0,z,x+bend,h,z+rnd(-.23,.23));
  const v=rnd(.3,.68);colors.push(.09,.07,.04,.12,.09,.06,v,v*.77,v*.4)
 }
 grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
 grassGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 grassGeo.computeVertexNormals();
 const grassMat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});
 grassMat.onBeforeCompile=shader=>{
  shader.uniforms.stormTime=time;
  shader.vertexShader='uniform float stormTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   transformed.x+=position.y*position.y*.45*sin(stormTime*2.4+instanceMatrix[3].z*.9);
  `)
 };
 const pose=new THREE.Object3D(),patches=[];
 for(let z=-120;z<120;z+=20){
  const geo=grassGeo.clone();
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.3,0),16);
  const patch=new THREE.InstancedMesh(geo,grassMat,touch?190:360);
  patch.position.set(roadX(z+10),0,z+10);patch.frustumCulled=true;patch.receiveShadow=true;
  for(let i=0;i<patch.count;i++){
   const side=i%2?1:-1;
   pose.position.set(side*(3.05+Math.pow(Math.random(),1.45)*4.98),0,rnd(-10,10));
   pose.position.x+=roadX(patch.position.z+pose.position.z)-patch.position.x;
   pose.scale.setScalar(rnd(.38,1.36));pose.rotation.y=rnd(0,Math.PI);
   pose.updateMatrix();patch.setMatrixAt(i,pose.matrix)
  }
  scene.add(patch);patches.push(patch)
 }
 // Reuse the roadside blades around the pipe and across the wheel line.
 const verge=new THREE.InstancedMesh(grassGeo,grassMat,touch?80:150);
 for(let i=0;i<verge.count;i++){
  const z=-84+((i*47)%151)*.084;
  const gap=Math.abs(z+76.6)<1.3;
  pose.position.set(-5.3+1.2*Math.sin(i*5.6),0,z);
  pose.scale.set(.98,gap?.38:1.05+.68*Math.sin(i*3.7),1);
  pose.rotation.y=i*2.4;pose.updateMatrix();verge.setMatrixAt(i,pose.matrix)
 }
 scene.add(verge);
 // A band of wind-blown mist hugs the road. One draw for all the wisps.
 const layers=touch?16:31,bankLayers=touch?7:14;
 const mist=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;varying vec3 world;
   void main(){
    st=uv;
    world=instanceMatrix[3].xyz;
    vec2 lateral=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x));
    world.xz+=position.x*lateral*instanceMatrix[0].x;
    world.y+=position.y*instanceMatrix[1].y;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`uniform sampler2D grain;uniform float stormTime,flash,sunset;
   varying vec2 st;varying vec3 world;
   void main(){
    float d=distance(cameraPosition,world);
    vec2 field=vec2(world.x+world.z*.7-stormTime*.7,world.y*3.);
    float n=texture2D(grain,field*.00092).r;
    n+=.48*texture2D(grain,field*.0036+stormTime*.001).g;
    n+=.17*texture2D(grain,field*.011).b;
    float edge=1.-smoothstep(.0,.5,length(st-.5));
    float fog=edge*smoothstep(6.,15.,d)*(1.-smoothstep(31.,58.,d));
    fog*=smoothstep(.05,.74,world.y)*smoothstep(.28,1.36,n);
    gl_FragColor=vec4(mix(vec3(.38,.49,.56)+flash*.28,vec3(.88,.76,.59),sunset),fog*(.32-.17*sunset));
   }`
 }),layers+bankLayers);
 for(let i=0;i<layers;i++){
  pose.rotation.set(0,0,0);
  pose.position.set(rnd(-6,6),.9,-109+i*218/layers);
  pose.position.x+=roadX(pose.position.z);
  pose.scale.set(rnd(22,36),rnd(2.5,4.8),1);
  pose.updateMatrix();mist.setMatrixAt(i,pose.matrix)
 }
 for(let i=0;i<bankLayers;i++){
  const z=-61+108*i/bankLayers;
  pose.position.set(Hollow.creek(z)-5+6*Math.sin(i*3.74),.52,z);
  pose.scale.set(26,2.8+1.3*Math.cos(i),1);
  pose.updateMatrix();mist.setMatrixAt(layers+i,pose.matrix)
 }
 mist.frustumCulled=false;mist.renderOrder=2;scene.add(mist);
 // Visible scattering below a lamp. Its vertical axis stays fixed as the player turns.
 const haze=new THREE.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 st;varying float fade;
   void main(){
    st=uv;vec3 centre=modelMatrix[3].xyz;
    vec2 right=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x));
    vec3 world=centre;
    world.xz+=right*position.x*length(modelMatrix[0].xyz);
    world.y+=position.y*length(modelMatrix[1].xyz);
    float d=distance(centre.xz,cameraPosition.xz);
    fade=smoothstep(.25,1.4,d)*(1.-smoothstep(16.,56.,d));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`uniform sampler2D grain;uniform float stormTime;
   varying vec2 st;varying float fade;
   void main(){
    float h=1.-st.y;
    float radius=abs(st.x-.5)/(.042+.47*h);
    float air=texture2D(grain,st*.044-vec2(stormTime*.005,0.)).r;
    float scatter=(1.-smoothstep(.0,1.,radius))*exp(-h*2.9);
    gl_FragColor=vec4(1.,.58,.23,fade*scatter*(.28+.13*air)*smoothstep(0.,.14,st.y));
   }`
 });
 const plane=new THREE.PlaneGeometry(1,1);
 function lampMist(x,y,z){
  const spill=mesh(scene,plane,haze,x,y*.5,z);
  spill.scale.set(y*1.35,y,1);spill.castShadow=spill.receiveShadow=false;
  spill.renderOrder=3
 }
 const sun=new THREE.Color(0xffcb91),fill=new THREE.Color(0xc8d4e1),bounce=new THREE.Color(0x8f6646);
 const hazeColor=new THREE.Color(.53,.483,.423);
 let night;
 function sunset(amount,amb,moon){
  if(!night&&!amount)return;
  const fog=scene.fog;
  if(!night)night={
   sky:amb.color.clone(),ground:amb.groundColor.clone(),ambient:amb.intensity,
   light:moon.color.clone(),intensity:moon.intensity,offset:moon.position.clone().sub(moon.target.position),
   fog:fog.color.clone(),density:fog.density
  };
  uniforms.sunset.value=amount;
  const lerp=THREE.MathUtils.lerp;
  amb.color.copy(night.sky).lerp(fill,amount);
  amb.groundColor.copy(night.ground).lerp(bounce,amount);
  amb.intensity=lerp(night.ambient,1.04,amount);
  moon.color.copy(night.light).lerp(sun,amount);
  moon.intensity=lerp(night.intensity,1.84,amount);
  if(amount){
   // Guide the existing shadow light around the horizon, never through its target.
   const angle=lerp(.186,2.878,amount);
   moon.position.set(70*Math.sin(angle),26-12*amount,-70*Math.cos(angle)).add(moon.target.position)
  }else moon.position.copy(moon.target.position).add(night.offset);
  fog.color.copy(night.fog).lerp(hazeColor,amount);
  fog.density=lerp(night.density,.018,amount);
  if(!amount)night=null
 }
 function update(t,steady){
  sky.position.copy(camera.position);time.value=t;
  for(const patch of patches){
   const distance=camera.position.distanceTo(patch.position);
   patch.visible=distance<74;
   patch.count=Math.floor(patch.instanceMatrix.count*THREE.MathUtils.clamp((70-distance)/38,.12,1))
  }
  const age=(t+24)%31;
  flash.value=steady?0:Math.exp(-age*4)*Math.min(1,age*20)*(1-uniforms.sunset.value);
  return flash.value
 }
 return {time,dawn:uniforms.dawn,sky,ground,road,update,sunset,shelter,lampMist,lampPosition}
}
