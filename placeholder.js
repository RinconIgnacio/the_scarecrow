// Stand-in for a zone file that has not arrived yet (crypt.js, station.js): a lit box room with
// one item or spot per campaign goal and an exit, so every chapter can be played end to end.
// It follows the zone contract in ZONES.md exactly; delete nothing here when the real zone lands.
function buildPlaceholder(ctx,id,goals){
 const {cube,M,halo}=ctx,group=new THREE.Group();group.visible=false;ctx.scene.add(group);
 const W=16,D=16,H=3.2,t=.3,cols=[];
 const wall=(x,z,w,d)=>{cube(group,M.stone,x,H/2,z,w,H,d);cols.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top:H})};
 cube(group,M.wood2,0,-.05,0,W,.1,D);cube(group,M.dark,0,H+.05,0,W,.1,D);
 wall(0,-D/2,W+t,t);wall(0,D/2,W+t,t);wall(-W/2,0,t,D);wall(W/2,0,t,D);
 const lamp=new THREE.PointLight(0xffd9a8,1.3,22,1.4);lamp.position.set(0,2.8,0);group.add(lamp);
 cube(group,new THREE.MeshBasicMaterial({color:0xffe2b0}),0,3.1,0,.3,.1,.3);
 const points={},items=[],ring=[[-5,-5],[0,-6],[5,-5],[6,0],[5,5],[-5,4],[-6,0],[3,-2],[-3,-2]];
 let n=0;
 const box=c=>{const g=new THREE.Group();cube(g,new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.25}),0,.15,0,.3,.3,.3);halo(g,0,.4,0,.5,0xffde90,.6);return g};
 for(const g of goals){
  const ids=g.kind==='collect'?g.ids:[g.item||g.point||g.id];
  for(const key of ids){
   if(points[key]||items.some(i=>i.id===key))continue;
   const [x,z]=ring[n++%ring.length];
   if(g.kind==='reach')points[key]={x,z,r:1.6};
   else if(g.kind==='use'||g.kind==='obj'||g.kind==='collect')items.push({kind:g.kind==='use'?'use':'obj',id:key,label:'Usar',x,y:.6,z,mesh:box(g.kind==='use'?0x5d7fa0:0xa08a4c)});
  }
 }
 items.push({kind:'exit',id:'out',label:'Salir',x:0,y:.6,z:-7.2,mesh:box(0x7da05d)});
 return {id,placeholder:true,group,cols,bounds:{x0:-W/2,x1:W/2,z0:-D/2,z1:D/2},interior:true,
  fog:{color:0x0b0d0e,density:.05},ambient:{color:0x8b97a1,intensity:.5},
  spawns:{start:{x:0,z:5.5,yaw:0}},points,items,hides:[{x:-6.8,z:6.6,yaw:Math.PI/2}],
  creature:{spawn:{x:6,z:-6},flight:false},marks:[{x:7.8,y:1.7,z:2,yaw:-Math.PI/2}]};
}
