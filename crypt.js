// Chapter 2, The Drain: irrigation tunnels under the Ibarra chapel. The player lands under the
// drain pipe, crosses a larder of hanging sacks and a chamber of stitched effigies, finds the one
// open way at the junction, lights the generator lamp and climbs the root shaft. The farmhouse
// cellar is a sealed room at the top of that shaft: the 'shaft' exit moves the player to 'cellar'.
// Local axes: +X east, -Z north. One unit is one metre.
function buildCrypt(ctx){
 const {scene,touch,canvasTex,surface,model,M}=ctx;
 const V=THREE.Vector3,pi=Math.PI;
 const group=new THREE.Group();group.visible=false;scene.add(group);
 let seed=1979;const rnd=(a=0,b=1)=>a+(b-a)*((seed=seed*16807%2147483647)-1)/2147483646;
 const noise=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};

 // ---------- plan ----------
 // Walkable rectangles on a half-metre grid: x0,x1,z0,z1, vault peak, wall finish.
 // Walls rise to SPRING, then the vault curves up to the peak within REACH of the wall,
 // so every cell the creature can stand in (0.46 m clear of walls) is at least 2.9 m tall.
 const G=.5,X0=-8,Z0=-64,NX=144,NZ=136,SPRING=2.5,REACH=1.25;
 const rooms=[
  [-2,2,-2,2,3.3,'brick'],        // 0 drain chamber under the pipe
  [-1.5,1,-16,-2,3.2,'brick'],    // 1 tunnel north under the chapel yard
  [-6,6,-28,-16,3.4,'stone'],     // 2 larder
  [6,18,-23.5,-21,3.2,'brick'],   // 3 tunnel east
  [18,28,-30,-14,3.5,'stone'],    // 4 effigy chamber
  [22,24.5,-42,-30,3.2,'brick'],  // 5 tunnel north
  [19,27.5,-50.5,-42,3.4,'stone'],// 6 junction
  [10,19,-47.5,-45,3.2,'brick'],  // 7 west branch, caved in
  [22,24.5,-62,-50.5,3.2,'brick'],// 8 north branch, behind the gate
  [27.5,40,-47.5,-45,3.2,'brick'],// 9 east branch
  [40,48,-52,-40,3.4,'stone'],    // 10 generator room
  [42.5,45,-40,-28,3.2,'brick'],  // 11 tunnel south
  [40,48,-28,-20,3.6,'stone'],    // 12 root chamber
  [56,62,-26,-20,3.05,'cellar']   // 13 farmhouse cellar
 ];
 const pillars=[[-3.5,-2.5,-25.5,-24.5],[2.5,3.5,-25.5,-24.5],[-3.5,-2.5,-19.5,-18.5],[2.5,3.5,-19.5,-18.5]];
 const holes=[[0,0],[44,-24]]; // the drain pipe and the root shaft open the ceiling here
 const cell=new Int8Array(NX*NZ).fill(-1);
 const fill=([x0,x1,z0,z1],k)=>{
  for(let j=Math.round((z0-Z0)/G);j<Math.round((z1-Z0)/G);j++)
   for(let i=Math.round((x0-X0)/G);i<Math.round((x1-X0)/G);i++)cell[i+j*NX]=k};
 for(const [x0,x1,z0,z1] of rooms)if(x0<X0+G||x1>X0+NX*G-G||z0<Z0+G||z1>Z0+NZ*G-G)throw Error('crypt room outside its grid');
 rooms.forEach(fill);pillars.forEach(p=>fill(p,-1));
 const roomAt=(i,j)=>i<0||j<0||i>=NX||j>=NZ?-1:cell[i+j*NX];
 function wallDistance(x,z){
  const ci=Math.floor((x-X0)/G),cj=Math.floor((z-Z0)/G);let best=9;
  for(let j=cj-4;j<=cj+4;j++)for(let i=ci-4;i<=ci+4;i++){
   if(roomAt(i,j)>=0)continue;
   const bx=X0+i*G,bz=Z0+j*G,dx=Math.max(bx-x,0,x-bx-G),dz=Math.max(bz-z,0,z-bz-G);
   best=Math.min(best,Math.hypot(dx,dz))
  }
  return best
 }
 function ceilingAt(x,z){
  let peak=0,flat=false;
  for(const [a,b] of [[-.01,-.01],[.01,-.01],[-.01,.01],[.01,.01]]){
   const k=roomAt(Math.floor((x+a-X0)/G),Math.floor((z+b-Z0)/G));
   if(k<0)continue;peak=Math.max(peak,rooms[k][4]);flat=flat||rooms[k][5]==='cellar'
  }
  if(!peak)return SPRING;
  return flat?peak:SPRING+(peak-SPRING)*Math.sin(Math.min(wallDistance(x,z)/REACH,1)*pi/2)
 }

 // ---------- materials ----------
 // The crypt scans (assets/crypt-CC0.txt) ship their normal maps as <name>_n.webp.
 function scan(name,color,shine=12,spec=0x181818){
  const load=f=>{const t=new THREE.TextureLoader().load('assets/'+f+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
  return new THREE.MeshPhongMaterial({color,map:load(name),normalMap:load(name+'_n'),shininess:shine,specular:spec})
 }
 const flagstone=scan('crypt_floor_wet_flagstone',0x77706a,80,0x4a4a48);
 const finish={
  brick:{tile:1.4,wall:scan('crypt_wall_brick',0xa08a7c,30,0x2a2622),floor:flagstone,ceil:scan('crypt_wall_brick',0x6a5c54,10)},
  stone:{tile:2.4,wall:scan('crypt_wall_stone',0x9a9284,24,0x262420),floor:flagstone,ceil:scan('crypt_wall_block',0x6a655e,10)},
  cellar:{tile:2.4,wall:surface('stone',0xa8a090,1,1),floor:surface('dirt',0x8a7a66,1,1,.01),ceil:surface('boards',0x7d6649,1,1)}
 };
 const plain=c=>new THREE.MeshLambertMaterial({color:c});
 // Hessian: a painted coarse weave with fuzz and damp stains over the scan's normals, kept faint and
 // matte so the cloth never reads as wire mesh under the flashlight.
 function hessian(color,base,rep){
  const n=new THREE.TextureLoader().load('assets/burlap_hessian_n.webp');n.wrapS=n.wrapT=THREE.RepeatWrapping;n.repeat.set(rep*2.5,rep*2.5);
  const S=touch?128:256,map=canvasTex(S,S,(g,w,h)=>{
   g.fillStyle=base;g.fillRect(0,0,w,h);
   // Over-under weave: each 4 px cell shows a warp or a weft float, shaded a little at random.
   for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){const v=noise(x,y,1),warp=((x+y)>>2)%2;
    g.fillStyle=`rgba(${v<.5?'25,15,6':'230,205,160'},${.12+.18*noise(x,y,2)})`;warp?g.fillRect(x+1,y,2,4):g.fillRect(x,y+1,4,2);
    g.fillStyle='rgba(15,8,2,.4)';g.fillRect(x+3,y+3,1,1)}
   g.strokeStyle='rgba(225,200,150,.18)';g.lineWidth=1;
   for(let i=0;i<w*1.5;i++){const x=noise(i,3,4)*w,y=noise(i,5,6)*h,a=noise(i,7,8)*7;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*5,y+Math.sin(a)*5);g.stroke()}
   for(let i=0;i<14;i++){const x=noise(i,9,1)*w,y=noise(i,2,9)*h,r=w*(.05+.12*noise(i,4,4)),q=g.createRadialGradient(x,y,0,x,y,r);
    q.addColorStop(0,'rgba(30,20,10,.32)');q.addColorStop(1,'rgba(30,20,10,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  },rep);
  return new THREE.MeshPhongMaterial({color,map,normalMap:n,normalScale:new THREE.Vector2(.6,.6),shininess:4,specular:0x0c0a08})
 }
 const burlap=hessian(0xd8ccb4,'#8f7b5a',2),sackcloth=hessian(0xa89880,'#6e5c44',3);
 const rope=surface('straw',0x8d7a55,1,4,.004),straw=surface('straw',0xb0965c,1,1,.004);
 const felt=surface('sack',0x2b2724,1,1,.003),thread=plain(0x15110e);
 const iron=new THREE.MeshPhongMaterial({color:0x3a3633,specular:0x4a443c,shininess:24});
 const rusty=new THREE.MeshPhongMaterial({color:0x4d3428,specular:0x2c2016,shininess:12});
 const rubble=surface('stone',0x7a7268,1,1),earth=surface('soil',0x52473c,1,1),wood=M.wood,oldwood=M.wood2;
 const wax=new THREE.MeshLambertMaterial({color:0xd9ceb2,emissive:0x2a1c08});
 const flameMat=new THREE.MeshBasicMaterial({color:0xffb35a});
 const glass=new THREE.MeshPhongMaterial({color:0x4a5a38,specular:0x8a9a80,shininess:60,transparent:true,opacity:.7});
 const puddle=new THREE.MeshPhongMaterial({color:0x1c1f21,specular:0x5a666c,shininess:110,transparent:true,opacity:.55,
  polygonOffset:true,polygonOffsetFactor:-2});
 // Old clothes: canvas weaves over the scanned trouser fabric for relief, then dust and stains.
 const fabric=surface('trousers',0xb4ab9c,2,2,.004);
 function cloth(draw,tint=0xb4ab9c,rep=3){
  const m=fabric.clone();m.color=new THREE.Color(tint);
  m.map=canvasTex(touch?64:128,touch?64:128,(g,w,h)=>{
   g.scale(w/128,h/128);draw(g);
   for(let i=0;i<70;i++){g.fillStyle=i%4?'rgba(40,30,20,.13)':'rgba(230,220,190,.1)';
    g.beginPath();g.arc(rnd(0,128),rnd(0,128),rnd(2,14),0,7);g.fill()}
  },rep);
  return m
 }
 const plaid=(a,b,c)=>cloth(g=>{
  g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;
  for(let k=0;k<128;k+=32){g.fillRect(k,0,14,128);g.fillRect(0,k,128,14)}
  g.fillStyle=c;for(let k=20;k<128;k+=32){g.fillRect(k,0,2,128);g.fillRect(0,k,128,2)}});
 const gingham=(a,b)=>cloth(g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;
  for(let k=0;k<128;k+=16){g.fillRect(k,0,8,128);g.fillRect(0,k,128,8)}},0xb4ab9c,4);
 const floral=(a,colors)=>cloth(g=>{g.fillStyle=a;g.fillRect(0,0,128,128);
  for(let i=0;i<34;i++){const x=rnd(0,128),y=rnd(0,128);g.fillStyle=colors[i%colors.length];
   for(let p=0;p<5;p++){g.beginPath();g.arc(x+3*Math.cos(p*1.26),y+3*Math.sin(p*1.26),2.2,0,7);g.fill()}
   g.fillStyle='#d8c890';g.fillRect(x-1,y-1,2,2)}},0xb4ab9c,2);
 const weave=(a,line)=>cloth(g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.strokeStyle=line;g.lineWidth=1.5;
  for(let k=-128;k<128;k+=5){g.beginPath();g.moveTo(k,128);g.lineTo(k+128,0);g.stroke()}});
 const shirts=[plaid('#6e1f1a','#2a1512','#c9a060'),plaid('#2f4a3a','#1a2338','#b8a070'),plaid('#7a6236','#3a2a1a','#d8c8a0'),
  gingham('#d8d0b8','#5a7898'),weave('#9a8a60','#80704a'),weave('#6a7f99','#58687e'),weave('#cfc6b0','#b8ae98')];
 const dresses=[floral('#24304a',['#b8506a','#d8c070']),floral('#8a6a62',['#e0b8b8','#f0e0c0']),gingham('#c8b070','#7a5a2a')];
 const coats=[surface('duster',0x8b8272,1,1,.004),surface('duster',0x68705f,1,1,.004)];
 const trousers=[surface('trousers',0x8f8f98,1,1,.004),surface('trousers',0x6e5c48,1,1,.004)];
 const denim=weave('#3d5778','#2e4562');denim.color.set(0xc8ccd4);

 // ---------- the shell: floor, vaulted ceiling and walls built cell by cell ----------
 const sheets=new Map();
 function sheet(m){if(!sheets.has(m))sheets.set(m,{m,p:[],u:[],idx:[],keys:new Map()});return sheets.get(m)}
 function vertex(s,key,x,y,z,u,v){
  let n=s.keys.get(key);
  if(n===undefined){
   if(wallDistance(x,z)===0){x+=(noise(x,y,z)-.5)*.09;z+=(noise(z,x,y)-.5)*.09}
   n=s.p.length/3;s.keys.set(key,n);s.p.push(x,y,z);s.u.push(u,v)
  }
  return n
 }
 function face(s,a,b,c,d,nx,ny,nz){
  const p=s.p,A=[p[a*3],p[a*3+1],p[a*3+2]],u=[p[b*3]-A[0],p[b*3+1]-A[1],p[b*3+2]-A[2]],w=[p[c*3]-A[0],p[c*3+1]-A[1],p[c*3+2]-A[2]];
  const dot=(u[1]*w[2]-u[2]*w[1])*nx+(u[2]*w[0]-u[0]*w[2])*ny+(u[0]*w[1]-u[1]*w[0])*nz;
  if(dot>=0)s.idx.push(a,b,c,a,c,d);else s.idx.push(a,c,b,a,d,c)
 }
 const hole=(x,z)=>holes.some(([hx,hz])=>Math.abs(x-hx)<1&&Math.abs(z-hz)<1);
 const runs=[];let run=null;
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  const k=cell[i+j*NX];if(k<0){run=null;continue}
  const f=finish[rooms[k][5]],x=X0+i*G,z=Z0+j*G,corner=[[0,0],[1,0],[1,1],[0,1]];
  const ce=sheet(f.ceil);
  const heights=corner.map(([a,b])=>ceilingAt(x+a*G,z+b*G)),flat=heights.every(h=>h===rooms[k][4]);
  if(flat&&run&&run.k===k&&run.i1===i)run.i1=i+1;// flat vault crowns merge into one strip per row
  else if(!hole(x+G/2,z+G/2)){
   if(flat)runs.push(run={k,j,i0:i,i1:i+1,ce,y:heights[0],tile:f.tile});
   else{run=null;const cv=corner.map(([a,b],n)=>vertex(ce,(i+a)+','+(j+b),x+a*G,heights[n],z+b*G,(x+a*G)/f.tile,(z+b*G)/f.tile));face(ce,...cv,0,-1,0)}
  }
  // A wall quad strip on every side that faces solid ground.
  for(const [di,dj,ax,az,bx,bz] of [[-1,0,0,0,0,1],[1,0,1,0,1,1],[0,-1,0,0,1,0],[0,1,0,1,1,1]]){
   if(roomAt(i+di,j+dj)>=0)continue;
   const s=sheet(f.wall),A=[x+ax*G,z+az*G],B=[x+bx*G,z+bz*G],ta=ceilingAt(...A),tb=ceilingAt(...B),rows=2;
   const along=p=>(di?p[1]:p[0])/f.tile;
   for(let r=0;r<rows;r++){
    const q=[[A,ta,r],[B,tb,r],[B,tb,r+1],[A,ta,r+1]].map(([P,t,row])=>
     vertex(s,'w'+di+dj+':'+P[0]+','+P[1]+','+row,P[0],t*row/rows,P[1],along(P),t*row/rows/f.tile));
    face(s,...q,-di,0,-dj)
   }
  }
 }
 for(const {ce,j,i0,i1,y,tile} of runs){
  const x0=X0+i0*G,x1=X0+i1*G,z0=Z0+j*G,z1=z0+G;
  face(ce,...[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z],n)=>vertex(ce,'r'+x+','+z,x,y,z,x/tile,z/tile)),0,-1,0)
 }
 // Floors are flat: one quad per room, reaching under the walls so jittered wall feet never show a gap.
 rooms.forEach(([x0,x1,z0,z1,,kind],k)=>{
  const s=sheet(finish[kind].floor),c=[[x0-.1,z0-.1],[x1+.1,z0-.1],[x1+.1,z1+.1],[x0-.1,z1+.1]].map(([x,z],n)=>{
   s.p.push(x,0,z);s.u.push(x/2,z/2);return s.p.length/3-1});
  face(s,...c,0,1,0)
 });
 const bounce=new THREE.TextureLoader().load('assets/crypt_light.webp');
 for(const s of sheets.values()){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(s.p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(s.u,2));
  geo.setIndex(s.idx);geo.computeVertexNormals();
  if(s.m===flagstone||s.m===finish.cellar.floor){
   const uv2=[];
   for(let i=0;i<s.p.length;i+=3)uv2.push((s.p[i]+8)/72,(6-s.p[i+2])/72);
   geo.setAttribute('uv2',new THREE.Float32BufferAttribute(uv2,2));
   s.m.lightMap=bounce;s.m.lightMapIntensity=.46;
  }
  group.add(new THREE.Mesh(geo,s.m))
 }

 // ---------- colliders: every solid cell that touches a walkable one, merged into strips ----------
 const cols=[],edge=new Uint8Array(NX*NZ);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  if(cell[i+j*NX]>=0)continue;
  for(let b=-1;b<=1&&!edge[i+j*NX];b++)for(let a=-1;a<=1;a++)if(roomAt(i+a,j+b)>=0){edge[i+j*NX]=1;break}
 }
 const open=new Map();
 for(let j=0;j<=NZ;j++){
  const runs=new Map();
  for(let i=0;i<NX&&j<NZ;i++){if(!edge[i+j*NX])continue;const s=i;while(i+1<NX&&edge[i+1+j*NX])i++;runs.set(s+','+i,[s,i])}
  for(const [key,r] of open){if(runs.has(key)){runs.delete(key);r.j1=j}else{cols.push({x0:X0+r.i0*G,x1:X0+(r.i1+1)*G,z0:Z0+r.j0*G,z1:Z0+(r.j1+1)*G});open.delete(key)}}
  for(const [key,[i0,i1]] of runs)open.set(key,{i0,i1,j0:j,j1:j})
 }
 const block=(x0,x1,z0,z1,low)=>cols.push(low?{x0,x1,z0,z1,low:1}:{x0,x1,z0,z1});

 // ---------- static props, merged into one mesh per material ----------
 const bakes=new Map(),pose=new THREE.Object3D();
 function at(x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx){
  pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,'YXZ');pose.scale.set(sx,sy,sz);pose.updateMatrix();return pose.matrix.clone()
 }
 function put(geo,m,matrix){
  const g=(geo.index?geo.toNonIndexed():geo.clone()).applyMatrix4(matrix);
  if(!bakes.has(m))bakes.set(m,[]);bakes.get(m).push(g)
 }
 const unit={box:new THREE.BoxGeometry(),ball:new THREE.SphereGeometry(1,8,6),
  can:new THREE.CylinderGeometry(1,1,1,touch?7:10),cone:new THREE.ConeGeometry(1,1,4,1,true),
  rock:new THREE.DodecahedronGeometry(1),disc:new THREE.CircleGeometry(1,18)};
 const box=(m,x,y,z,w,h,d,ry=0,rx=0,rz=0,frame)=>put(unit.box,m,frame?frame.clone().multiply(at(x,y,z,ry,rx,rz,w,h,d)):at(x,y,z,ry,rx,rz,w,h,d));
 // A tapered rod between two points, optionally inside a local frame.
 const up=new V(0,1,0),q=new THREE.Quaternion();
 function seg(m,a,b,r,r2=r,frame,n=6){
  const A=new V(...a),B=new V(...b),len=A.distanceTo(B);
  q.setFromUnitVectors(up,B.clone().sub(A).normalize());
  const mat=new THREE.Matrix4().compose(A.clone().lerp(B,.5),q,new V(1,1,1));
  put(new THREE.CylinderGeometry(r2,r,len,n,1,true),m,frame?frame.clone().multiply(mat):mat)
 }
 // Concatenate non-indexed geometries that already sit in their final frame.
 function merge(list){
  const n=list.reduce((s,g)=>s+g.attributes.position.count,0),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);
  let o=0;
  for(const g of list){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('uv',new THREE.BufferAttribute(U,2));
  return geo
 }
 function flush(parent=group){for(const [m,list] of bakes)parent.add(new THREE.Mesh(merge(list),m));bakes.clear()}
 function place(file,x,y,z,ry=0,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);group.add(g);
  model(file,m=>{m.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false});g.add(m)});return g
 }
 // A slatted crate. Stacked crates pass y; only floor crates get a collider.
 function crate(x,z,ry,y=0,s=.8){
  const F=at(x,y,z,ry);
  box(oldwood,0,s*.37,0,s,s*.74,s,0,0,0,F);
  for(const k of [-1,1])for(const h of [.12,.62])box(wood,0,s*h,k*s*.51,s*1.02,s*.11,.02,0,0,0,F),box(wood,k*s*.51,s*h,0,.02,s*.11,s*1.02,0,0,0,F);
  if(!y)block(x-s*.62,x+s*.62,z-s*.62,z+s*.62,true)
 }
 function halo(parent,x,y,z,size,color,opacity){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap,color,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));
  s.position.set(x,y,z);s.scale.set(size,size,1);parent.add(s);return s
 }
 const haloMap=canvasTex(64,64,g=>{const a=g.createRadialGradient(32,32,0,32,32,32);
  for(const [r,v] of [[0,1],[.15,.45],[.45,.1],[1,0]])a.addColorStop(r,'rgba(255,255,255,'+v+')');g.fillStyle=a;g.fillRect(0,0,64,64)});

 // ---------- the drain pipe: faint storm light and rain from the grate ----------
 function shaft(x,z,bottom,top,m){
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,top-bottom,touch?14:22,4,true),m);
  m.side=THREE.BackSide;pipe.position.set(x,(top+bottom)/2,z);group.add(pipe);
  const collar=new THREE.Mesh(new THREE.RingGeometry(1,1.5,24),m.clone());collar.material.side=THREE.DoubleSide;
  collar.rotation.x=pi/2;collar.position.set(x,bottom+.36,z);group.add(collar)
 }
 shaft(0,0,2.95,8,surface('stone',0x4a4440,2,3));
 for(let i=-4;i<=4;i++)box(rusty,i*.22,7.85,0,.05,.06,2.1);
 box(rusty,0,7.85,0,2.1,.06,.06);
 const sky=new THREE.Mesh(new THREE.CircleGeometry(1.05,20),new THREE.MeshBasicMaterial({color:0x22323a,fog:false}));
 sky.rotation.x=pi/2;sky.position.set(0,7.95,0);group.add(sky);
 const beamMap=canvasTex(4,64,g=>{const a=g.createLinearGradient(0,0,0,64);a.addColorStop(0,'rgba(255,255,255,.9)');a.addColorStop(1,'rgba(255,255,255,.12)');g.fillStyle=a;g.fillRect(0,0,4,64)});
 const column=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.25,7.9,18,1,true),
  new THREE.MeshBasicMaterial({map:beamMap,color:0x6f8a99,transparent:true,opacity:.17,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
 column.position.set(0,3.95,0);group.add(column);
 const storm=new THREE.SpotLight(0x8fb0c4,1.9,11,.45,.7,1);storm.position.set(0,7.8,0);storm.target.position.set(0,0,0);group.add(storm,storm.target);
 const drops=touch?50:110,rainPos=new Float32Array(drops*6),rainSpeed=[];
 for(let i=0;i<drops;i++){const a=rnd(0,7),r=Math.sqrt(rnd())*.95;rainPos.set([Math.cos(a)*r,rnd(0,8),Math.sin(a)*r],i*6);rainSpeed.push(rnd(6,9))}
 const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));
 const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0x9fb6c2,transparent:true,opacity:.45}));
 rain.frustumCulled=false;group.add(rain);
 const ripples=[];
 for(let i=0;i<4;i++){const r=halo(group,rnd(-.6,.6),.02,rnd(-.6,.6),.3,0x7f98a6,0);r.material.rotation=0;ripples.push(r)}
 // Puddles on the low spots of the floor.
 const puddles=[[0,0,1.5,1.2],[-.3,-7.5,.9,2.2],[.2,-13,.7,.9],[-4,-21,1.2,.8],[11,-22.2,1.6,.7],[23,-26,1.4,1],[23.3,-36,.8,1.8],[23,-46,1.6,1.3],[34,-46.2,2,.7],[43.6,-34,.7,1.4],[45.2,-23,1.5,1.2]];
 for(const [x,z,w,d] of puddles){
  const p=new THREE.Mesh(unit.disc,puddle);p.rotation.x=-pi/2;p.scale.set(w,d,1);p.position.set(x,.014,z);group.add(p)
 }

 // ---------- roots through the ceiling ----------
 const roots=[];
 function root(x,z,len,r){
  let a=new V(x,ceilingAt(x,z)+.08,z);
  const n=3+Math.floor(rnd(0,3)),step=len/n;
  for(let i=0;i<n;i++){
   const b=a.clone().add(new V(rnd(-.12,.12),-step,rnd(-.12,.12)));
   roots.push([a,b,r*(1-i/n)+.004]);a=b;
  }
 }
 function creeper(x,z,dx,dz,len,r){
  let a=new V(x,ceilingAt(x,z)-.04,z);
  for(let i=0;i<5;i++){
   const nx=a.x+dx*len/5+rnd(-.15,.15),nz=a.z+dz*len/5+rnd(-.15,.15);
   const b=new V(nx,ceilingAt(nx,nz)-.04-rnd(0,.06),nz);roots.push([a,b,r]);a=b;
   if(rnd()<.5)root(nx,nz,rnd(.3,.9),r*.4)
  }
 }
 const rootRooms=[[1,9,.3],[0,3,.2],[2,7,.25],[3,7,.3],[4,3,.15],[5,8,.3],[6,5,.25],[7,6,.35],[8,4,.3],[9,7,.3],[10,4,.25],[11,9,.35],[12,12,.5]];
 for(const [k,count,thick] of rootRooms){
  const [x0,x1,z0,z1]=rooms[k];
  for(let i=0;i<(touch?count/2:count);i++){
   const x=rnd(x0+.3,x1-.3),z=rnd(z0+.3,z1-.3);
   if(rnd()<thick*.6)creeper(x,z,rnd(-1,1),rnd(-1,1),rnd(1.5,3),rnd(.03,.06));
   else root(x,z,rnd(.4,1.3),rnd(.012,.03))
  }
 }
 // Thick roots pour down the root shaft and spill into the cellar hole.
 for(let i=0;i<(touch?8:13);i++){
  const a=rnd(0,7),r=rnd(.75,1),x=44+Math.cos(a)*r,z=-24+Math.sin(a)*r;let top=new V(x,9.4,z);
  for(let y=8.4;y>3.4;y-=1){const b=new V(44+Math.cos(a+rnd(-.2,.2))*rnd(.7,1.02),y,-24+Math.sin(a+rnd(-.2,.2))*rnd(.7,1.02));roots.push([top,b,rnd(.03,.07)]);top=b}
  if(rnd()<.6)roots.push([top,top.clone().add(new V(rnd(-.4,.4),-rnd(.6,1.6),rnd(-.4,.4))),.02]);
 }
 const rootGeo=new THREE.CylinderGeometry(1,.62,1,4,1,true),rootMesh=new THREE.InstancedMesh(rootGeo,surface('dirt',0x4b3a2b,1,3,.006),roots.length);
 roots.forEach(([a,b,r],i)=>{
  q.setFromUnitVectors(up,a.clone().sub(b).normalize());
  rootMesh.setMatrixAt(i,new THREE.Matrix4().compose(a.clone().lerp(b,.5),q,new V(r,a.distanceTo(b),r)))
 });
 rootMesh.frustumCulled=false;group.add(rootMesh);

 // ---------- the larder: wrapped sacks on hooks and chains ----------
 const sackShapes=[1.5,1.65,1.8].map(L=>{
  const prof=[[0,-L],[.12,-L+.04],[.22,-L*.86],[.27,-L*.62],[.25,-L*.38],[.2,-L*.18],[.07,-.12],[.05,-.06],[.09,0]];
  const body=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),9),pos=body.attributes.position;
  // Lumps and a flattened back, so the bundles read as stuffed cloth rather than turned wood.
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=1+.22*(noise(Math.round(x*40),Math.round(y*9),Math.round(z*40))-.5)-(z<0?.18*Math.min(1,-z*5):0);
   if(y<-.13)pos.setXYZ(i,x*k,y,z*k)}
  body.computeVertexNormals();
  return {L,body,
   bands:[.3,.55,.8].map(t=>{const r=.27*Math.sin(pi*(.15+.8*(1-t)))+.02;return [-L*t,r]})}
 });
 const ropeGeo=new THREE.CylinderGeometry(.012,.012,1,5,1,true),linkGeo=new THREE.TorusGeometry(.03,.008,3,6);
 const sacks=[];
 function sack(x,z,hookY,bottom,kind=0,chain=false,swing=1){
  const S=sackShapes[kind],pivot=new THREE.Group();pivot.position.set(x,hookY,z);pivot.rotation.y=rnd(0,6);group.add(pivot);
  const drop=Math.max(.05,hookY-bottom-S.L),body=new THREE.Mesh(S.body,sackcloth);body.position.y=-drop;pivot.add(body);
  // Ropes and iron are merged per sack so each swinging bundle costs three draw calls.
  const cord=[],metal=[],part=(geo,list,m)=>list.push((geo.index?geo.toNonIndexed():geo.clone()).applyMatrix4(m));
  for(const [y,r] of S.bands)part(new THREE.TorusGeometry(r,.014,3,9),cord,at(0,y-drop,0,0,pi/2+rnd(-.2,.2),rnd(-.2,.2)));
  if(chain)for(let y=-.03,i=0;y>-drop;y-=.06,i++)part(linkGeo,metal,at(0,y,0,i%2?pi/2:0));
  else part(ropeGeo,cord,at(0,-drop/2,0,0,0,0,1,drop,1));
  part(new THREE.TorusGeometry(.05,.01,4,8,pi*1.4),metal,at(0,.02,0));
  pivot.add(new THREE.Mesh(merge(cord),rope),new THREE.Mesh(merge(metal),iron));
  sacks.push({pivot,amp:.025*swing+rnd(0,.02),f:rnd(.35,.7),ph:rnd(0,7),twist:false});
  return sacks.at(-1)
 }
 for(const z of [-19,-22,-25])box(wood,0,3.05,z,12,.2,.24);
 for(const [x,z,kind] of [[-5,-19,0],[-1.8,-19,1],[1.2,-19,2],[4.6,-19,0],[-4.6,-22,1],[-2.2,-22,2],[.6,-22,0],[2.6,-22,1],[-4.8,-25,2],[-1.4,-25,0],[1.2,-25,1],[4.6,-25,2]]){
  sack(x,z,2.95,rnd(.85,1.2),kind,rnd()<.3);block(x-.25,x+.25,z-.25,z+.25)
 }
 for(const [x,z] of [[-4.5,-16.9],[4.3,-16.9],[-.2,-27.2],[3.1,-27.2]]){sack(x,z,ceilingAt(x,z),rnd(.9,1.1),Math.floor(rnd(0,3)),true,.6);block(x-.25,x+.25,z-.25,z+.25)}
 sacks[6].twist=true;
 // Sacks dumped along the west wall, and two more hanging out of reach behind the gate.
 for(let i=0;i<5;i++){const S=sackShapes[i%3];put(S.body,sackcloth,at(-5.55+rnd(-.05,.05),.27,-20.4+i*.42-rnd(0,.1),rnd(-.3,.3)+pi/2,0,pi/2+rnd(-.15,.15)))}
 block(-6,-5.2,-20.7,-18.5,true);
 sack(22.8,-58,ceilingAt(22.8,-58),.9,1,true,1.4);sack(23.9,-60.4,ceilingAt(23.9,-60.4),1.1,2,false,1.2);
 crate(5.3,-27.3,.3);crate(-5.3,-16.8,1.1);crate(-5.25,-16.85,.9,.55,.6);

 // ---------- the effigy chamber: scarecrows stitched from decades of clothes ----------
 const candles=[];
 function candle(x,y,z,h,light){
  put(unit.can,wax,at(x,y+h/2,z,0,0,0,.028,h,.028));
  put(unit.can,wax,at(x,y+.004,z,0,0,0,.07,.008,.07));
  const flame=new THREE.Mesh(unit.cone,flameMat);flame.scale.set(.012,.04,.012);flame.position.set(x,y+h+.025,z);group.add(flame);
  const glow=halo(group,x,y+h+.03,z,.55,0xff9a3a,.55);
  let lamp=null;
  if(light&&!touch){lamp=new THREE.PointLight(0xff9a48,.8,6.5,2);lamp.position.set(x,y+h+.15,z);group.add(lamp)}
  candles.push({flame,glow,lamp,ph:rnd(0,9)})
 }
 // Sack heads: a burlap bag stuffed with straw and tied off at the neck. The straw settles low, so the
 // bag bulges at the jaw, its crown sags between the bag's flattened corners, and it slumps to one side.
 // Offsets are absolute (not radius scales) so the corners survive at the crown, where the radius is ~0.
 const sackHeads=[0,1,2].map(v=>{
  const prof=[[.03,-.17],[.08,-.145],[.14,-.095],[.162,-.03],[.155,.04],[.14,.12],[.11,.165],[.055,.19],[0,.195]];
  const geo=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),touch?7:8).rotateY(pi),pos=geo.attributes.position;// lathe seam to the back
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x),top=THREE.MathUtils.smoothstep(y,.04,.19);
   const c=r<1e-4?0:Math.abs(Math.cos(a))**2,corner=top*c;
   let k=1+.24*(1-.75*Math.max(0,Math.sin(a))**3)*(noise(Math.round(x*12)+v*11,Math.round(y*12),Math.round(z*12))-.5);// smoother where the face is stitched
   k*=1-.16*(1-THREE.MathUtils.smoothstep(y,-.17,-.06))*(.5+.5*Math.cos(a*4+v));// pleats gathered at the tie
   const R=r*k+.018*corner,lean=(v-1)*.03*(y+.17)/.36;
   pos.setXYZ(i,r<1e-4?lean:Math.cos(a)*R+lean,y+.012*corner-.035*top*(1-c),r<1e-4?0:Math.sin(a)*R*.93-.015*top)
  }
  geo.computeVertexNormals();
  // The bag's bottom seam runs over the crown from corner to corner: the vertices on the lathe's x axis.
  const seam=[];for(let i=0;i<pos.count;i++)if(Math.abs(pos.getZ(i)+.015*THREE.MathUtils.smoothstep(pos.getY(i),.04,.19))<1e-4&&pos.getY(i)>.1)seam.push([pos.getX(i),pos.getY(i)]);
  geo.userData.seam=seam.sort((p,q)=>p[0]-q[0]).filter((p,k,l)=>!k||p[0]-l[k-1][0]>1e-3);return geo
 });
 // The gathered mouth of the bag hanging below the rope tie.
 const sackNeck=new THREE.CylinderGeometry(.04,.085,.07,6,1,true);
 {const pos=sackNeck.attributes.position;for(let i=0;i<pos.count;i++){const a=Math.atan2(pos.getZ(i),pos.getX(i)),k=1+.22*Math.cos(a*5)*(pos.getY(i)<0?1:0);pos.setX(i,pos.getX(i)*k);pos.setZ(i,pos.getZ(i)*k)}sackNeck.computeVertexNormals()}
 // Local frame: origin on the floor against the wall, +Z out into the room.
 function effigy(wx,wz,ry,n,size=1){
  const F=at(wx,0,wz,ry+(noise(n,7,1)-.5)*.2,0,(noise(n,8,2)-.5)*.1,size),P=(x,y,z,ryy=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>F.clone().multiply(at(x,y,z,ryy,rx,rz,sx,sy,sz));
  const style=n%3,shirt=shirts[n%shirts.length],cz=.24;
  box(oldwood,0,1.12,.1,.09,2.24,.09,0,0,0,F);box(oldwood,0,1.53,.12,1.5,.07,.07,0,0,(noise(n,1,2)-.5)*.1,F);
  // Head: a burlap bag stuffed with straw, stitched shut, sometimes under a hat.
  const tilt=(noise(n,3,4)-.5)*.6,H=P(0,1.83,cz,0,(noise(n,5,6)-.3)*.25,tilt);
  const in_=(x,y,z,ryy=0,rx=0,rz=0,sx=1,sy=sx,sz=sx)=>H.clone().multiply(at(x,y,z,ryy,rx,rz,sx,sy,sz));
  const head=sackHeads[n%3],Hy=in_(0,0,0,(noise(n,9,9)-.5)*.5);put(head,burlap,Hy);
  // The crown seam, corner to corner: short stitches of coarse thread across it.
  head.userData.seam.forEach((p,k,l)=>{if(!k)return;const q=l[k-1];put(unit.box,thread,Hy.clone().multiply(at((p[0]+q[0])/2,(p[1]+q[1])/2+.004,-.015,0,0,Math.atan2(p[1]-q[1],p[0]-q[0]),.006,.006,.04)))});
  // No face: a crooked seam where the sack was cut and sewn shut again, and a patch of other cloth sewn over
  // a tear, both in uneven hand stitches. Depth follows the bag's profile so they sit on the cloth.
  const face=y=>.93*(y<-.03?.14+.022*(y+.095)/.065:y<.04?.162-.007*(y+.03)/.07:.155-.015*(y-.04)/.08)-.003;
  {const x0=(noise(n,4,1)-.5)*.1,lean=(noise(n,4,2)-.5)*.5;
   for(let k=0;k<7;k++){const y=.1-k*.032,x=x0+lean*(y-.03)+(noise(n,k,5)-.5)*.018;
    put(unit.box,thread,in_(x,y,face(y)+.002,0,0,(noise(k,n,6)-.5)*.9,.028+noise(n,k,7)*.012,.005,.005))}
   put(unit.box,burlap,in_(x0+lean*.03,.03,face(.03)-.002,0,0,lean*.15,.008,.22,.008))}
  {const px=(noise(n,6,1)-.5)*.12,py=(noise(n,6,2)-.5)*.1-.01,w=.06+noise(n,6,3)*.03,h=.05+noise(n,6,4)*.03,r=(noise(n,6,5)-.5)*.5,z=face(py)+.003;
   put(unit.box,n%3?shirts[(n+3)%shirts.length]:felt,in_(px,py,z,0,0,r,w,h,.004));
   for(let k=0;k<4;k++){const side=k%2,t=(k<2?-.5:.5);
    for(let i=0;i<3;i++){const u=(i-1)*.33*(side?h:w),ox=side?t*w:u,oy=side?u:t*h;
     put(unit.box,thread,in_(px+ox*Math.cos(r)-oy*Math.sin(r),py+ox*Math.sin(r)+oy*Math.cos(r),z+.003,0,0,r+(side?0:pi/2)+(noise(n,k,i)-.5)*.6,.004,.016,.004))}}}
  if(n%5===0||n%5===3){put(unit.can,felt,in_(0,.2,0,0,0,0,.3,.012,.3));put(unit.can,felt,in_(0,.27,0,0,0,0,.13,.13,.13))}
  put(sackNeck,burlap,P(0,1.645,cz,(noise(n,2,7)-.5)*2));
  put(new THREE.TorusGeometry(.052,.013,3,8),rope,P(0,1.67,cz,0,pi/2));
  for(let i=0;i<3;i++)put(unit.cone,straw,P((i-1)*.03,1.66,cz+.02,0,0,(i-1.5)*.5,.025,.09,.025));
  // Body: a shirt, a coat or a dress over a straw torso, arms tied along the crossbar.
  const top=style===1?coats[n%2]:style===2?dresses[n%dresses.length]:shirt;
  put(unit.can,top,P(0,1.33,cz,0,0,0,.19,.56,.12));
  put(unit.ball,top,P(0,1.58,cz,0,0,0,.2,.06,.12));
  for(const s of [-1,1]){
   // Sleeves sag off the crossbar; on some the rope has given and one arm hangs.
   const loose=n%7===3&&s>0,hand=loose?[s*.24,.98,cz+.03]:[s*.64,1.5-noise(n,s,3)*.5,cz-.05];
   seg(style===2?shirts[(n+2)%shirts.length]:top,[s*.17,1.55,cz],hand,.062,.05,F);
   const dir=new V(hand[0]-s*.17,hand[1]-1.55,0).normalize();
   for(let i=0;i<2;i++)put(unit.cone,straw,P(hand[0]+dir.x*.08,hand[1]+dir.y*.08,hand[2],0,(i-.5)*.6,Math.atan2(-dir.x,dir.y),.03,.13,.03));
  }
  if(style===2){put(new THREE.CylinderGeometry(.17,.33,.86,10,1,true),top,P(0,.66,cz,0,0,0,1,1,.72))}
  else{
   if(style===1)put(new THREE.CylinderGeometry(.2,.26,.62,10,1,true),top,P(0,.82,cz,0,0,0,1,1,.66));
   for(const s of [-1,1]){
    const tr=trousers[(n+s+2)%2];seg(tr,[s*.08,1.07,cz],[s*.1+(noise(n,s,9)-.5)*.1,.3,cz+.02],.075,.06,F);
    for(let i=0;i<2;i++)put(unit.cone,straw,P(s*.1+(i-.5)*.03,.25,cz+.02,0,0,pi,.025,.12,.025))
   }
  }
  put(new THREE.TorusGeometry(.17,.014,3,9),rope,P(0,1.08,cz,0,pi/2,0,1,1,.7));
  // Patches cut from other clothes, stitched on with coarse thread.
  for(let i=0;i<1+n%3;i++){
   const px=(noise(n,i,1)-.5)*.2,py=1.18+noise(i,n,2)*.3,w=.07+noise(n,n,i)*.06;
   put(unit.box,shirts[(n+i+3)%shirts.length],P(px,py,cz+.118,0,0,noise(i,i,n)-.5,w,w,.006));
   for(const [dx,dy,sw,sh] of [[0,w/2,w,.004],[-w/2,0,.004,w]])
    put(unit.box,thread,P(px+dx,py+dy,cz+.123,0,0,noise(i,i,n)-.5,sw,sh,.004));
  }
 }
 const lineup=[];
 for(const z of [-15.4,-17,-18.6,-20.2,-24.4,-26,-27.6,-29.1])lineup.push([18,z,pi/2]);
 for(const z of [-15.4,-17,-18.6,-20.2,-22.4,-24.6,-26.2,-27.8,-29.2])lineup.push([28,z,-pi/2]);
 for(const x of [20.4,22.2,24,25.8])lineup.push([x,-14,pi]);
 for(const x of [19.6,21.1,25.4,26.9])lineup.push([x,-30,0]);
 const jacketIndex=lineup.findIndex(([x,z])=>x===28&&z===-22.4);
 lineup.forEach(([x,z,ry],n)=>{if(n!==jacketIndex)effigy(x,z,ry,n,n===19?.72:1)});
 // Tomás's denim jacket hangs on the fifth effigy of the east wall.
 const jacket=new THREE.Group();jacket.rotation.y=-pi/2;
 {
  const j=new THREE.Mesh(new THREE.CylinderGeometry(.215,.19,.6,12,1,true),denim);j.scale.z=.68;jacket.add(j);
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.12,.035,5,12),denim);collar.rotation.x=pi/2;collar.position.y=.29;collar.scale.set(1.1,.8,1);jacket.add(collar);
  for(const s of [-1,1]){
   const sl=new THREE.Mesh(new THREE.CylinderGeometry(.06,.075,.48,8,1,true),denim);sl.position.set(s*.42,.2,-.04);sl.rotation.z=s*(pi/2+.08);jacket.add(sl);
   const pocket=new THREE.Mesh(new THREE.BoxGeometry(.09,.08,.01),denim);pocket.position.set(s*.08,.12,.15);jacket.add(pocket)
  }
  const brass=new THREE.MeshLambertMaterial({color:0xb08a3a,emissive:0xb08a3a,emissiveIntensity:.15});
  for(let i=0;i<5;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.006,8),brass);b.rotation.x=pi/2;b.position.set(.012,.2-i*.11,.152);jacket.add(b)}
 }
 // A sewing bench in the middle: spools, cut cloth and an unfinished head.
 box(oldwood,23,.84,-22,2.2,.06,.9);
 for(const [x,z] of [[-1,-.38],[1,-.38],[-1,.38],[1,.38]])box(oldwood,23+x,.41,-22+z,.07,.82,.07);
 for(let i=0;i<7;i++){const x=22.2+i*.13;put(unit.can,i%2?wood:shirts[i%shirts.length],at(x,.91,-22.25,0,0,0,.028,.07,.028))}
 for(let i=0;i<5;i++)box(shirts[(i+2)%shirts.length],23.5+rnd(-.05,.05),.9+i*.035,-21.85,.42,.035,.32,rnd(-.2,.2));
 put(sackHeads[1],burlap,at(22.62,1.0,-21.8,0,.3,1.45));
 block(21.85,24.15,-22.5,-21.5,true);
 candle(23.9,.87,-22.3,.09,true);
 for(const [x,z,h] of [[27.4,-22.95,.12],[27.55,-21.85,.06],[27.3,-23.3,.04]])candle(x,0,z,h,h===.12);

 // ---------- the junction: three ways on, two of them shut ----------
 // West: the tunnel has caved in.
 put(new THREE.SphereGeometry(1,12,8,0,pi*2,0,pi/2),earth,at(10.4,0,-46.25,0,0,0,2.2,2.1,1.5));
 for(let i=0;i<(touch?26:44);i++){
  const x=10+Math.pow(rnd(),1.6)*2.8,h=3.2*Math.pow(1-(x-10)/3,.7),s=rnd(.16,.45);
  put(unit.rock,rubble,at(x,rnd(0,h),rnd(-47.3,-45.2),rnd(0,6),rnd(0,6),0,s,s*rnd(.6,1),s))
 }
 for(const [x,y,z,ry,rz] of [[11.4,1.2,-46,.4,.9],[11,2.3,-46.8,-.3,-.5],[12.3,.4,-45.6,1.2,.2]])box(oldwood,x,y,z,2.4,.18,.2,ry,0,rz);
 block(10,12.6,-47.5,-45);
 place('crypt_skull',12.7,.06,-46.7,2.3).rotation.set(.5,2.3,.35,'YXZ');
 // North: an iron gate, chained and padlocked. Its leaf swings open once the key turns up (use('gate')).
 const gate=new THREE.Group();gate.position.set(22.12,0,-54);group.add(gate);
 {const bars=[],links=[],nonIdx=g=>g.index?g.toNonIndexed():g;
  for(let x=0;x<2.33;x+=.13)bars.push(nonIdx(new THREE.CylinderGeometry(.016,.016,2.75,5,1,true)).translate(x,1.375,0));
  for(const y of [.25,1.4,2.7])bars.push(nonIdx(new THREE.BoxGeometry(2.5,.05,.04)).translate(1.13,y,0));
  gate.add(new THREE.Mesh(merge(bars),rusty));
  for(let i=0;i<9;i++)links.push(nonIdx(new THREE.TorusGeometry(.035,.009,4,8)).applyMatrix4(at(1.13+(i-4)*.05,1.38+Math.abs(i-4)*.025,.03,i%2?pi/2:0)));
  links.push(nonIdx(new THREE.BoxGeometry(.1,.12,.05)).translate(1.13,1.22,.07));
  gate.add(gate.lock=new THREE.Mesh(merge(links),iron))}
 for(const x of [22.05,24.45])box(rusty,x,1.45,-54,.09,2.9,.09);
 const gateCol={x0:22,x1:24.5,z0:-54.12,z1:-53.88};cols.push(gateCol);
 let gateOpen=0,gateT=0;
 candle(26.9,0,-50.2,.07,true);
 place('barrel',26.9,0,-42.7,1.3);block(26.6,27.2,-43,-42.4,true);

 // ---------- the generator room ----------
 box(oldwood,46.6,.06,-51,1.7,.08,.12);box(oldwood,46.6,.06,-50.6,1.7,.08,.12);
 const paint=new THREE.MeshPhongMaterial({color:0x3e4a3a,specular:0x2a2a22,shininess:16});
 box(paint,46.2,.42,-50.8,.75,.6,.62);
 put(unit.can,new THREE.MeshPhongMaterial({color:0x6e2a1f,specular:0x2a1a14,shininess:20}),at(46.4,.94,-50.8,0,0,pi/2,.2,.85,.2));
 put(unit.can,iron,at(46.95,.42,-50.8,0,0,pi/2,.29,.08,.29));
 put(unit.can,paint,at(47.2,.36,-50.8,0,0,pi/2,.16,.36,.16));
 seg(iron,[45.9,.75,-51.1],[45.9,2.4,-51.6],.035);
 block(45.75,47.45,-51.5,-50.4);
 const cord=new THREE.Group();
 {const h=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.13,6),new THREE.MeshLambertMaterial({color:0x2a2a2a,emissive:0x111111}));h.rotation.z=pi/2;cord.add(h);
  const c=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.14,4),rope);c.position.set(0,.07,-.02);cord.add(c)}
 // The work lamp in its cage, and a line of bulbs that lead the way to the roots once it runs.
 const bulbs=[],bulbOff=new THREE.MeshBasicMaterial({color:0x1c1a16}),bulbOn=new THREE.MeshBasicMaterial({color:0xffdba0});
 function bulb(x,y,z,size=.05){
  const b=new THREE.Mesh(new THREE.SphereGeometry(size,8,6),bulbOff);b.position.set(x,y,z);group.add(b);
  for(const r of [0,pi/2])put(new THREE.TorusGeometry(size*1.5,.004,3,10),iron,at(x,y,z,r));
  seg(thread,[x,y+size,z],[x,y+.28,z],.006);
  const glow=halo(group,x,y,z,size*30,0xffb060,0);bulbs.push({b,glow});return b
 }
 bulb(45.6,2.3,-51.55,.08);
 for(const z of [-46,-43,-40.6,-37,-34,-31])bulb(z<-40?45.6:44.75,2.35,z);
 bulb(44.8,2.6,-28.4);bulb(47.6,2.6,-21);
 for(const [a,b] of [[[45.6,2.62,-51.6],[45.6,2.62,-40.4]],[[45.6,2.62,-40.4],[44.8,2.62,-40.4]],[[44.8,2.62,-40.4],[44.8,2.85,-28.4]],[[44.8,2.85,-28.4],[47.6,2.9,-21]]])seg(thread,a,b,.008);
 const work=new THREE.PointLight(0xffc27a,0,16,1.6);work.position.set(45.6,2.15,-51.3);group.add(work);
 const deep=touch?null:new THREE.PointLight(0xffb870,0,11,1.8);if(deep){deep.position.set(46.5,2.7,-22.5);group.add(deep)}
 place('barrel',41,0,-51.2,.4);
 block(40.6,42,-51.6,-50.8,true);
 crate(41,-41,.2);crate(41.05,-41,.5,.6,.6);

 // ---------- the root chamber and its ladder ----------
 shaft(44,-24,3.35,9.5,surface('soil',0x3e342b,2,3));
 for(const s of [-1,1])box(oldwood,44+s*.24,4.7,-24.92,.07,9.4,.06);
 for(let y=.3;y<9.3;y+=.32)box(oldwood,44,y,-24.92,.5,.045,.05);
 candle(40.5,0,-20.5,.05,false);

 // ---------- the farmhouse cellar at the top of the shaft ----------
 for(let x=56.3;x<62;x+=.6)box(oldwood,x,2.96,-23,.09,.17,6);
 for(const x of [56.1,56.45])for(const z of [-25.7,-22.5])box(oldwood,x,1.05,z,.05,2.1,.05);
 for(const y of [.35,.95,1.55])box(oldwood,56.27,y,-24.1,.42,.035,3.3);
 for(let i=0;i<14;i++){const y=[.37,.97,1.57][i%3]+.08,z=-25.5+Math.floor(i/3)*.72+rnd(-.1,.1);put(unit.can,glass,at(56.27,y,z,0,0,0,.05,.16,.05));put(unit.can,rusty,at(56.27,y+.085,z,0,0,0,.052,.012,.052))}
 block(56,56.55,-25.8,-22.4);
 // Stairs up to the house, with lamplight leaking round the hatch.
 for(let i=0;i<12;i++)box(oldwood,61.2,.115+i*.23,-22.25-i*.3,1.2,.04,.3);
 for(const x of [60.58,61.82])seg(oldwood,[x,.1,-22.05],[x,2.86,-25.7],.05,.05,null,4);
 block(60.5,61.9,-25.9,-22,true);
 for(const [x,w] of [[60.6,.03],[61.8,.03]])box(new THREE.MeshBasicMaterial({color:0xc89a58}),x,2.99,-25.4,w,.012,1);
 halo(group,61.2,2.9,-25.4,1.6,0xffb060,.35);
 put(unit.disc,new THREE.MeshBasicMaterial({color:0x020202}),at(57.4,.012,-21,0,-pi/2,0,.55,.5,1));
 for(let i=0;i<7;i++){const a=i*.9;box(oldwood,57.4+Math.cos(a)*.6,.04,-21+Math.sin(a)*.55,.5,.03,.1,a+1.2,0,rnd(-.3,.3))}
 for(let i=0;i<(touch?5:10);i++){const a=rnd(0,7);seg(rootMesh.material,[57.4+Math.cos(a)*.4,0,-21+Math.sin(a)*.35],[57.4+Math.cos(a)*rnd(.6,1.1),rnd(.05,.4),-21+Math.sin(a)*rnd(.6,1)],.03,.012)}
 block(56.8,58,-21.6,-20.4,true);
 crate(59.4,-25.4,.1);
 flush();

 // The jacket stays a separate pickup. Keep its original effigy until the close-up loads.
 const mended=new THREE.LOD(),standIn=new THREE.Group(),tendrils=new THREE.LOD();
 const [pegX,pegZ,pegYaw]=lineup[jacketIndex];
 effigy(0,0,0,jacketIndex);flush(standIn);
 mended.position.set(pegX,0,pegZ);mended.rotation.y=pegYaw;
 mended.addLevel(standIn,8);mended.addLevel(new THREE.Group(),14);
 tendrils.position.set(44,0,-24);tendrils.addLevel(new THREE.Group(),8);
 group.add(mended,tendrils);
 model('crypt_stitches',m=>{
  for(const [lod,id] of [[mended,'crypt_chamber_mended'],[tendrils,'crypt_shaft_roots']]){
   const mesh=m.getObjectByName(id);mesh.castShadow=mesh.receiveShadow=false;
   lod.addLevel(mesh,0);
  }
 });

 // ---------- interactables ----------
 const glow=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15});
 function tape(i){const g=new THREE.Group();g.rotation.y=i*1.3;
  const add=(m,x,y,z,w,h,d)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b)};
  add(M.dark,0,.025,0,.19,.05,.12);add(glow(0xd8cfb8),0,.052,0,.12,.004,.06);
  for(const x of [-.035,.035])add(M.metal,x,.053,0,.022,.005,.022);return g}
 function battery(){const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.18,10),glow(0x2b5f2b));c.position.y=.09;g.add(c);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.03,8),glow(0xc08a40));t.position.y=.19;g.add(t);return g}
 const bottleGlass=new THREE.MeshLambertMaterial({color:0x2f5a34,emissive:0x2f5a34,emissiveIntensity:.15,transparent:true,opacity:.86});
 function bottle(){const g=new THREE.Group();
  const a=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.2,8),bottleGlass);a.position.y=.1;g.add(a);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.016,.045,.09,8),bottleGlass);b.position.y=.245;g.add(b);g.rotation.z=pi/2;return g}
 function torchMesh(){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.025,.03,.22,8),M.metal);b.rotation.x=pi/2;g.add(b);
  halo(g,0,0,.12,.7,0xfff2c8,.9);g.rotation.y=2.4;return g}
 function fuelCan(){const g=new THREE.Group(),red=glow(0x8a1a12);
  const b=new THREE.Mesh(new THREE.BoxGeometry(.36,.46,.2),red);b.position.y=.23;g.add(b);
  const h=new THREE.Mesh(new THREE.BoxGeometry(.24,.05,.05),iron);h.position.y=.5;g.add(h);g.rotation.y=.5;return g}
 const items=[
  {kind:'tape',id:1,label:'Escuchar la cinta',x:27.15,y:.05,z:-21.55,mesh:tape(1)},
  {kind:'tape',id:2,label:'Escuchar la cinta',x:25.6,y:.05,z:-29.05,mesh:tape(2)},
  {kind:'obj',id:'jacket',label:'Tomar la chaqueta de Tomás',x:27.76,y:1.32,z:-22.4,mesh:jacket},
  {kind:'bat',id:'b',label:'Tomar batería',x:.55,y:.08,z:-9,mesh:battery()},
  {kind:'bat',id:'b',label:'Tomar batería',x:27.2,y:.08,z:-23.15,mesh:battery()},
  {kind:'bat',id:'b',label:'Tomar batería',x:13.3,y:.08,z:-46.9,mesh:battery()},
  {kind:'bottle',id:'botella',label:'Tomar botella',x:1.8,y:.05,z:-20.4,mesh:bottle()},
  {kind:'bottle',id:'botella',label:'Tomar botella',x:23.6,y:.05,z:-38,mesh:bottle()},
  {kind:'obj',id:'torch',label:'Recoger la linterna',x:.7,y:.04,z:-.9,mesh:torchMesh()},
  {kind:'obj',id:'bidon',label:'Tomar el bidón',x:23.25,y:0,z:-60.6,mesh:fuelCan()},
  {kind:'use',id:'gate',label:'Abrir el candado',x:23.25,y:1.25,z:-53.6,mesh:new THREE.Object3D()},
  {kind:'use',id:'muneco1',label:'Revisar el espantapájaros',x:18.6,y:1.3,z:-18.6,mesh:new THREE.Object3D()},
  {kind:'use',id:'muneco2',label:'Revisar el espantapájaros',x:27.4,y:1.3,z:-27.8,mesh:new THREE.Object3D()},
  {kind:'use',id:'muneco3',label:'Revisar el espantapájaros',x:21.1,y:1.3,z:-29.4,mesh:new THREE.Object3D()},
  {kind:'use',id:'lamp',label:'Arrancar el generador',x:46.4,y:.95,z:-50.25,mesh:cord},
  {kind:'exit',id:'shaft',label:'Trepar por las raíces',x:44,y:1.2,z:-24.5,mesh:new THREE.Object3D()},
  {kind:'exit',id:'upstairs',label:'Subir a la casa',x:61.2,y:.9,z:-21.7,mesh:new THREE.Object3D()}
 ];
 let lit=false;
 function light(on){
  lit=on;work.intensity=on?1.6:0;if(deep)deep.intensity=on?.7:0;
  for(const {b,glow} of bulbs){b.material=on?bulbOn:bulbOff;glow.material.opacity=on?.5:0}
 }
 const rainArr=rainGeo.attributes.position;
 return {
  id:'crypt',group,cols,
  bounds:{x0:X0,x1:X0+NX*G,z0:Z0,z1:Z0+NZ*G},
  interior:true,
  fog:{color:0x050606,density:.11},
  ambient:{color:0x56636e,intensity:.13},
  spawns:{start:{x:0,z:.4,yaw:0},cellar:{x:58.45,z:-22.3,yaw:Math.atan2(-2.75,-.6)}},
  points:{
   drain:{x:0,z:0,r:2},larder:{x:0,z:-22,r:5},effigies:{x:23,z:-24.5,r:4.5},jacket:{x:27.2,z:-22.4,r:1.4},
   junction:{x:23.25,z:-46.25,r:3.2},lamp:{x:46.4,z:-49.7,r:1.8},shaft:{x:44,z:-23.4,r:1.6},
   cellar:{x:58.6,z:-22.6,r:2},upstairs:{x:61.2,z:-21.4,r:1.4}
  },
  items,
  hides:[{x:-4.2,z:-27.45,yaw:0},{x:47.55,z:-44,yaw:-pi/2}],
  creature:{spawn:{x:14,z:-46.25},flight:false},
  marks:[{x:22.02,y:1.75,z:-36,yaw:pi/2},{x:20.6,y:1.75,z:-50.48,yaw:0}],
  ceilingAt,
  surfaceAt(x,z){return puddles.some(([px,pz,w,d])=>((x-px)/w)**2+((z-pz)/d)**2<1)?'water':'stone'},
  // The engine calls this when a 'use' goal fires; the lamp lights the bulbs to the root shaft.
  // Returns true when the colliders changed, so the engine rebuilds the nav grid.
  use(id){if(id==='lamp')light(true);if(id==='gate'){gateOpen=1;if(cols.includes(gateCol))cols.splice(cols.indexOf(gateCol),1);return true}},
  // A new attempt at the chapter: gate shut and locked, lamp dark.
  reset(){light(false);gateOpen=gateT=0;gate.rotation.y=0;gate.lock.visible=true;if(!cols.includes(gateCol))cols.push(gateCol)},
  get lit(){return lit},
  update(dt,t){
   if(gateOpen&&gateT<1){gateT=Math.min(1,gateT+dt*.6);gate.rotation.y=1.75*THREE.MathUtils.smoothstep(gateT,0,1);gate.lock.visible=false}
   for(const s of sacks){
    s.pivot.rotation.z=s.amp*Math.sin(t*s.f+s.ph);s.pivot.rotation.x=s.amp*.7*Math.sin(t*s.f*.83+s.ph*2);
    if(s.twist)s.pivot.rotation.y+=dt*.25*Math.sin(t*.3)
   }
   for(const c of candles){
    let k=.78+.14*Math.sin(t*11+c.ph)*Math.sin(t*6.7+c.ph*2)+.08*(Math.random()-.5);
    if(Math.sin(t*.31+c.ph)>.95)k*=.35;// guttering
    c.flame.scale.y=.04*k;c.glow.material.opacity=.5*k;if(c.lamp)c.lamp.intensity=.8*k
   }
   for(let i=0;i<drops;i++){
    let y=rainArr.getY(i*2)-rainSpeed[i]*dt;if(y<0)y+=8;
    rainArr.setY(i*2,y);rainArr.setY(i*2+1,y+.22);rainArr.setX(i*2+1,rainArr.getX(i*2));rainArr.setZ(i*2+1,rainArr.getZ(i*2))
   }
   rainArr.needsUpdate=true;
   for(const [i,r] of ripples.entries()){const p=(t*.9+i/4)%1;r.scale.set(.1+p*.5,.1+p*.5,1);r.material.opacity=.35*(1-p)}
   if(lit){const k=.92+.08*Math.sin(t*41)*Math.sin(t*3.1)-(Math.sin(t*.7)>.97?.5:0);work.intensity=1.6*k;if(deep)deep.intensity=.7*k}
  }
 }
}
