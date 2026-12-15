// Ground contact, tree canopies and roadside flowers share the same wind clock.
function buildValley({scene,camera,cols,canvasTex,touch},crowns,time){
 const group=new THREE.Group();
 scene.add(group);
 const loader=new THREE.TextureLoader(),pose=new THREE.Object3D();
 // Repeat the same wildflower drifts on each visit.
 const rand=THREE.MathUtils.seededRandom;
 const range=(a,b)=>a+(b-a)*rand();
 function foliage(asset,placements,sway,limit){
  const map=loader.load('assets/'+asset+'.webp');
  const material=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,alphaTest:.39});
  material.customProgramCacheKey=()=>asset;
  // The meadow cards sit among the grass blades, so match their dusk tone and cut the dense lower mass.
  if(asset==='meadow'){material.color.setHex(0x7a6e5c);material.alphaTest=.56}
  material.onBeforeCompile=shader=>{
   shader.uniforms.weatherTime=time;
   shader.uniforms.sway={value:sway};
   shader.vertexShader='uniform float weatherTime,sway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float gust=weatherTime*1.85+instanceMatrix[3].x*.57+instanceMatrix[3].z*.39;
    transformed.x+=uv.y*uv.y*sway*(sin(gust)+.28*sin(3.7*gust+uv.x));
   `)
  };
  const geometry=new THREE.PlaneGeometry(1,1,1,3);
  geometry.translate(0,.5,0);
  const cells=new Map();
  for(const point of placements){
   const key=Math.floor(point[0]/22)+','+Math.floor(point[2]/22);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(point)
  }
  const clusters=[];
  for(const points of cells.values()){
   const g=geometry.clone(),batch=new THREE.InstancedMesh(g,material,points.length);
   const bounds=new THREE.Box3();
   points.forEach(([x,y,z,w,h,yaw,lean,shade],i)=>{
    pose.position.set(x,y,z);pose.scale.set(w,h,1);pose.rotation.set(0,yaw,lean,'YXZ');pose.updateMatrix();
    batch.setMatrixAt(i,pose.matrix);
    batch.setColorAt(i,new THREE.Color().setScalar(shade));
    bounds.expandByPoint(pose.position)
   });
   g.boundingSphere=bounds.getBoundingSphere(new THREE.Sphere());
   g.boundingSphere.radius+=asset==='crown'?8:1.8;
   batch.frustumCulled=batch.receiveShadow=true;
   batch.castShadow=asset==='crown'&&!touch;
   group.add(batch);clusters.push(batch);
  }
  return ()=>{
   for(const m of clusters){
    const sphere=m.geometry.boundingSphere;
    m.visible=sphere.center.distanceTo(camera.position)<limit+sphere.radius
   }
  }
 }
 const limbs=[],herbs=[];
 for(const [x,z,h] of crowns){
  const n=touch?6:10;
  for(let j=0;j<n;j++){
   const a=j*2.4,w=range(3.2,5.6),r=range(.08,.87);
   limbs.push([x+Math.cos(a)*r,h*range(.78,1.35),z-Math.sin(a)*r,w,w*range(.73,1.05),a,-range(.08,1.21),range(.36,.84)])
  }
 }
 function drift(x,z,size){
  for(let n=0;n<(touch?3:5);n++){
   const w=range(.7,1.45)*size;
   const a=x+range(-.66,.66),b=z+range(-.7,.7);
   const card=[a,Hollow.height(a,b)-.025,b,w,w*range(.46,.8),range(0,Math.PI),range(-.13,.13),range(.68,1.22)];
   // Clear the opening without reseeding the rest of the meadow.
   if(Math.abs(a+8.3)>1.45||Math.abs(b+76.47)>1.97)herbs.push(card)
  }
 }
 for(let z=-106;z<109;z+=1.65)for(const s of [-1,1]){
  drift(roadX(z)+s*range(3.5,6.5),z,range(.6,1.33))
 }
 for(const [x,z,w,d] of [[-32,30,14,12],[36,-12,18,14],[-14,-72,10,18]]){
  for(const s of [-1,1]){
   for(let i=-d/2;i<=d/2;i+=1.6)drift(x+s*(w/2+.83),z+i,1.08);
   for(let i=3;i<w/2;i+=1.12)drift(x+s*i,z+d/2+.94,.87)
  }
 }
 for(const [x,z] of crowns)drift(x,z,1.42);
 for(const [x,z] of [[-30,-61],[-22,-68],[-24,-72],[-28,-63],[-18,31],[-20,34],[15,47],[27,4],[17,2]])drift(x,z,1);
 const canopy=foliage('crown',limbs,.039,63),flowers=foliage('meadow',herbs,.105,touch?31:44);
 // Bake soft contact shadows and paths once, projected in world space onto the soil.
 function shadeGround(ground){
  const mask=canvasTex(1024,1024,g=>{
   g.fillStyle='#ffffff';g.fillRect(0,0,1024,1024);
   g.translate(512,512);g.scale(4,4);
   g.lineCap='round';
   for(const [x,z,tx,tz] of [[roadX(39),39,-32,38],[roadX(6),6,36,-2],[roadX(-53),-53,-14,-61],[-14,-61,-26,-59],...Hollow.paths,...Hollow.trails]){
    g.beginPath();g.moveTo(x,z);g.lineTo(tx,tz);
    for(let w=4;w>=1;w-=.35){g.lineWidth=w;g.strokeStyle='rgba(108,87,64,.075)';g.stroke()}
   }
   for(const c of cols){
    const w=c.x1-c.x0,d=c.z1-c.z0;
    g.fillStyle='rgba(12,12,15,.2)';
    for(const r of [.12,.32,.58,1])g.fillRect(c.x0-r,c.z0-r,w+2*r,d+2*r);
   }
  });
  ground.material.onBeforeCompile=shader=>{
   shader.uniforms.soilMask={value:mask};
   shader.vertexShader='varying vec2 terrainUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    terrainUV=vec2(.5)+position.xy/256.;`);
   shader.fragmentShader='uniform sampler2D soilMask; varying vec2 terrainUV;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    // Open the soil inside the chapel drain, just inside the masonry.
    if(distance((terrainUV-.5)*256.,vec2(-8.3,76.))<.485)discard;
    // Two more samples at unrelated scales hide the tiling and lay dry and bare patches over the field.
    vec3 broad=texture2D(map,vUv*.21+vec2(.31,.17)).rgb;
    float patchy=smoothstep(.3,.62,dot(texture2D(map,terrainUV*2.3+vec2(.13,.41)).rgb,vec3(.333)));
    diffuseColor.rgb*=mix(vec3(1.),broad*1.75,.45)*mix(vec3(.6,.53,.45),vec3(1.1,1.03,.9),patchy);
    vec3 tint=texture2D(soilMask,terrainUV).rgb;
    diffuseColor.rgb*=mix(vec3(.88,1.,.85),vec3(.70,.53,.39),1.-tint.r)*tint;`)
  }
 }
 return {shadeGround,update(){canopy();flowers()}}
}
