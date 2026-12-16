// The shadow of spread wings sliding over the ground. Used where the creature
// itself must stay unseen: the intro and its first pass over the player.
// Only the shadow and a distant wingbeat give it away.
function createWingShadow(scene){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const g=c.getContext('2d');
 g.filter='blur(5px)';g.fillStyle='#000';
 // Head toward the top of the canvas. The plane is 10.4 m across: the low
 // moon stretches the shadow beyond the real wingspan.
 for(const s of [-1,1]){
  const x=v=>256+s*v;
  g.beginPath();g.moveTo(x(10),104);
  // Leading edge: shoulder, wrist, then the long outer finger to the tip.
  g.quadraticCurveTo(x(70),64,x(128),74);g.quadraticCurveTo(x(190),58,x(238),86);
  // Trailing edge: membrane scallops between the finger bones.
  const fingers=[[238,86],[214,150],[168,168],[118,176],[64,170],[16,160]];
  for(let i=1;i<fingers.length;i++){
   const [ax,ay]=fingers[i-1],[bx,by]=fingers[i];
   g.quadraticCurveTo(x((ax+bx)/2+4),(ay+by)/2-16,x(bx),by);
  }
  g.closePath();g.fill();
 }
 // A narrow body, a long coat and a wide brim: a shape, not a portrait.
 g.beginPath();g.ellipse(256,140,15,64,0,0,Math.PI*2);g.fill();
 g.beginPath();g.ellipse(256,66,23,19,0,0,Math.PI*2);g.fill();
 const tex=new THREE.CanvasTexture(c);
 const mat=new THREE.MeshBasicMaterial({map:tex,color:0x000000,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(10.4,5.2,24,4),mat);
 // Pin the torso. The wrist leads the distal membrane on each recovery.
 const vertices=plane.geometry.attributes.position;
 const rest=vertices.array.slice();
 vertices.setUsage(THREE.DynamicDrawUsage);
 plane.frustumCulled=false;
 plane.rotation.x=-Math.PI/2;plane.renderOrder=2;
 const group=new THREE.Group();group.add(plane);group.visible=false;scene.add(group);
 return {
  get visible(){return group.visible},
  // x,z on the ground, yaw of travel, wing phase in radians, darkness 0..1.
  // Raise it (y) over tall grass so the blades do not swallow the shape.
  // size scales the whole shape: the true wingspan when the light is overhead.
  show(x,z,yaw,phase,alpha,y=.07,size=1,glide=0){
   group.visible=alpha>.01;group.position.set(x,y,z);group.rotation.y=yaw;
   for(let i=0;i<vertices.count;i++){
    const x=rest[i*3],y0=rest[i*3+1],span=Math.max(0,(Math.abs(x)-.5)/4.7);
    const lag=phase-span*1.1,fold=(.5+.5*Math.cos(lag))*(1-glide);
    vertices.setXY(i,x*(1-.32*span*fold),y0-span*(.8*fold+.22*Math.sin(lag)))
   }
   vertices.needsUpdate=true;
   plane.scale.setScalar(size);
   mat.opacity=Math.max(0,Math.min(1,alpha))*(.77-.09*Math.cos(phase));
  },
  hide(){group.visible=false;mat.opacity=0}
 };
}
