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
 const uniforms={clouds:{value:storm},grain:{value:grain},stormTime:time,flash};
 const skyCode=`
  uniform sampler2D clouds,grain;
  uniform float stormTime,flash;
  vec3 stormColor(vec3 v){
   vec3 lightDir=normalize(vec3(.31,.34,-1.));
   float d=distance(v,lightDir);
   float angle=atan(v.x,-v.z)-.30;
   float lon=atan(sin(angle),cos(angle));
   vec2 uv=vec2(.5+sin(lon*.5)*.67,v.y*1.25+.022);
   float back=smoothstep(1.45,2.6,abs(lon));
   uv.x=mix(uv.x,.24+.21*sin(lon),back);
   float veil=texture2D(grain,v.xz*.04+vec2(stormTime*.0006,0.)).r;
   vec3 deck=texture2D(clouds,uv+vec2(.026*sin(.045*stormTime),.012*veil)).rgb;
   float horizon=smoothstep(0.,.16,v.y);
   vec3 color=deck*vec3(.61,.66,.72)+vec3(.009,.016,.025);
   float lunar=1.-smoothstep(.023,.025,d);
   color+=vec3(.79,.89,.97)*(.25*exp(-d*14.)+lunar*(.83+.21*veil));
   color+=flash*(.18+deck)*vec3(.6,.78,1.);
   return mix(vec3(.125,.18,.21)+flash*.11,color,horizon);
  }`;
 const sky=mesh(scene,new THREE.SphereGeometry(245,48,24),new THREE.ShaderMaterial({
  uniforms,side:THREE.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:skyCode+`varying vec3 dir;
   void main(){gl_FragColor=vec4(stormColor(normalize(dir)),1.);}`
 }));
 sky.castShadow=sky.receiveShadow=false;
 const ground=mesh(scene,new THREE.PlaneGeometry(280,280),surface('straw',0x95836c,68));
 ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 const roadMat=surface('tracks',0xd6d1c6,1,26,.012);
 roadMat.specular.setHex(0x1c2429);roadMat.shininess=19;
 roadMat.transparent=true;
 roadMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 lane;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   lane=(modelMatrix*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader=skyCode+'varying vec3 lane;\n'+shader.fragmentShader.replace('#include <envmap_fragment>',`
   vec2 st=lane.xz;
   vec2 variation=texture2D(grain,st*vec2(.009,.0027)).rg;
   float grit=texture2D(grain,st*.054).r;
   float track=abs(abs(st.x)-1.18+.18*(variation.x-.5));
   float wet=1.-smoothstep(.1,.35,track+.17*grit+.5*(variation.y-.6));
   float water=wet*smoothstep(.29,.66,variation.x);
   vec2 ripple=texture2D(grain,st*.027+vec2(.0,stormTime*.024)).rg-.5;
   vec3 view=normalize(lane-cameraPosition);
   vec3 reflected=reflect(view,normalize(vec3(.037*ripple.x,1.,.044*ripple.y)));
   float fresnel=.14+.78*pow(1.-abs(view.y),3.);
   outgoingLight*=.77+.29*variation.y-.31*water;
   outgoingLight+=stormColor(reflected)*fresnel*(.075+.97*water);
   diffuseColor.a=1.-smoothstep(2.45,3.46,abs(st.x)+.32*grit+.35*variation.x);
  `)
 };
 const road=mesh(scene,new THREE.PlaneGeometry(7.1,260),roadMat,0,.018,0);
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
  vertexShader:`attribute float tip; varying float alpha; uniform float stormTime,flash;
   uniform vec4 roofs[3];
   void main(){
    vec3 box=vec3(26.,11.,26.);
    vec3 velocity=vec3(1.6,-10.-position.y*.34,.45);
    vec3 drop=mod(position+stormTime*velocity-cameraPosition+box*.5,box)-box*.5;
    float dist=length(drop);
    drop+=velocity*tip*(.012+.0006*position.x);
    vec3 world=drop+cameraPosition;
    bool inside=false;
    for(int i=0;i<3;i++){
     inside=inside||all(lessThan(abs(world.xz-roofs[i].xy),roofs[i].zw));
    }
    alpha=(inside||world.y<0.)?0.:(.15+flash*.2)*smoothstep(.45,1.65,dist)*(1.-smoothstep(4.,13.,dist))*(1.-tip*.85);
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
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.3,0),14);
  const patch=new THREE.InstancedMesh(geo,grassMat,touch?190:360);
  patch.position.z=z+10;patch.frustumCulled=true;patch.receiveShadow=true;
  for(let i=0;i<patch.count;i++){
   const side=i%2?1:-1;
   pose.position.set(side*(3.05+Math.pow(Math.random(),1.45)*4.98),0,rnd(-10,10));
   pose.scale.setScalar(rnd(.38,1.36));pose.rotation.y=rnd(0,Math.PI);
   pose.updateMatrix();patch.setMatrixAt(i,pose.matrix)
  }
  scene.add(patch);patches.push(patch)
 }
 function update(t,steady){
  sky.position.copy(camera.position);time.value=t;
  for(const patch of patches){
   const distance=camera.position.distanceTo(patch.position);
   patch.visible=distance<74;
   patch.count=Math.floor(patch.instanceMatrix.count*THREE.MathUtils.clamp((70-distance)/38,.12,1))
  }
  const age=(t+24)%31;
  flash.value=steady?0:Math.exp(-age*4)*Math.min(1,age*20);
  return flash.value
 }
 return {time,sky,ground,road,update,shelter}
}
