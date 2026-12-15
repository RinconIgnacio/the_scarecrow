// Dry grass clumps in 8 m cells around the camera. Cells thin out with
// distance and sway in the shared storm wind.
function buildGrass({scene,camera,touch,rnd,bare}){
 const time={value:0};
 const size=8,reach=touch?26:40,per=touch?220:520;
 // A blade ends in a single tip. Only nearby blades need a bend halfway up.
 function bladeMesh(){
  const geo=new THREE.BufferGeometry(),positions=[],colors=[];
  return {geo,add(at,points){
   for(const [t,side] of points){
    positions.push(...at(t,side));colors.push(.07+.36*t,.07+.32*t,.04+.17*t)
   }
  },finish(){
   geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   geo.computeVertexNormals()
  }}
 }
 const close=bladeMesh(),far=bladeMesh();
 for(let b=0;b<9;b++){
  const a=b*2.51+rnd(-.3,.3),h=rnd(.16,.46),lean=rnd(.05,.2),w=rnd(.009,.017);
  const ox=rnd(-.11,.11),oz=rnd(-.11,.11),ca=Math.cos(a),sa=Math.sin(a);
  const at=(t,s)=>{
   const half=w*(1-t)*s,bend=lean*t*t;
   return [ox+ca*bend-sa*half,h*t,oz+sa*bend+ca*half]
  };
  close.add(at,[[0,-1],[0,1],[.5,1],[0,-1],[.5,1],[.5,-1],[.5,-1],[.5,1],[1,0]]);
  far.add(at,[[0,-1],[0,1],[1,0]])
 }
 close.finish();far.finish();
 const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.wind=time;
  shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float gust=wind*2.3+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23;
   float sway=position.y*position.y*(.36+.22*sin(wind*.4+instanceMatrix[3].z*.05));
   transformed.x+=sway*(sin(gust)+.35*sin(gust*2.7));
   transformed.z+=sway*.4*cos(gust*1.3);
  `);
 };
 const cells=[],o=new THREE.Object3D(),tint=new THREE.Color();
 for(let x=-108;x<108;x+=size)for(let z=-108;z<108;z+=size){
  const pts=[];
  for(let i=0;i<per;i++){
   const a=x+rnd(0,size),b=z+rnd(0,size);
   if(!bare(a,b))pts.push([a,b]);
  }
  if(!pts.length)continue;
  const m=new THREE.InstancedMesh(close.geo,mat,pts.length);
  pts.forEach(([a,b],i)=>{
   o.position.set(a,Hollow.height(a,b),b);o.rotation.set(0,rnd(0,6.28),0);o.scale.setScalar(rnd(.7,1.35));
   o.updateMatrix();m.setMatrixAt(i,o.matrix);
   // Each clump is a little greener, drier or darker than its neighbours.
   const dry=rnd(.7,1.15);tint.setRGB(dry*rnd(.92,1.05),dry*rnd(.95,1.12),dry*rnd(.8,1));m.setColorAt(i,tint)
  });
  m.frustumCulled=false;m.castShadow=m.receiveShadow=false;m.visible=false;scene.add(m);
  cells.push({m,full:pts.length,center:new THREE.Vector3(x+size/2,0,z+size/2)});
 }
 const frustum=new THREE.Frustum(),vp=new THREE.Matrix4(),sphere=new THREE.Sphere(new THREE.Vector3(),size*.75);
 function update(t){
  time.value=t;
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const c of cells){
   const d=Math.hypot(c.center.x-camera.position.x,c.center.z-camera.position.z);
   sphere.center.copy(c.center);
   c.m.visible=d<reach&&frustum.intersectsSphere(sphere);
   // Near cells draw every clump, far cells a quarter.
   if(c.m.visible){
    c.m.geometry=d<10?close.geo:far.geo;
    c.m.count=Math.ceil(c.full*(d<reach*.45?1:.25))
   }
  }
 }
 return {cells,update}
}
