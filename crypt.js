// Chapter 2, The Drain: irrigation tunnels under the Ibarra chapel. The player lands under the
// drain pipe, crosses a larder of hanging sacks and the burial chamber, finds the one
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
  [18,28,-30,-14,3.5,'stone'],    // 4 burial chamber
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
  const load=f=>{const t=new SurfaceLoader().load('assets/'+f+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
  return new THREE.MeshPhongMaterial({color,map:load(name),normalMap:load(name+'_n'),shininess:shine,specular:spec})
 }
 const flagstone=scan('crypt_floor_wet_flagstone',0x88837a,58,0x68757a);
 const finish={
  brick:{tile:1.4,wall:scan('crypt_wall_brick',0xa08a7c,30,0x2a2622),floor:flagstone,ceil:scan('crypt_wall_brick',0x6a5c54,10)},
  stone:{tile:2.4,wall:scan('crypt_wall_stone',0x9a9284,24,0x262420),floor:flagstone,ceil:scan('crypt_wall_block',0x6a655e,10)},
  cellar:{tile:2.4,wall:surface('stone',0xa8a090,1,1),floor:surface('dirt',0x8a7a66,1,1,.01),ceil:surface('boards',0x7d6649,1,1)}
 };
 const plain=c=>new THREE.MeshLambertMaterial({color:c});
 // Hessian: a painted coarse weave with fuzz and damp stains over the scan's normals, kept faint and
 // matte so the cloth never reads as wire mesh under the flashlight.
 function hessian(color,base,rep){
  const n=new SurfaceLoader().load('assets/burlap_hessian_n.webp');n.wrapS=n.wrapT=THREE.RepeatWrapping;n.repeat.set(rep*2.5,rep*2.5);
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
 const sackcloth=hessian(0xa89880,'#6e5c44',3);
 const rope=surface('straw',0x8d7a55,1,4,.004);
 const felt=surface('sack',0x2b2724,1,1,.003),thread=plain(0x15110e);
 const iron=new THREE.MeshPhongMaterial({color:0x3a3633,specular:0x4a443c,shininess:24});
 const rusty=new THREE.MeshPhongMaterial({color:0x4d3428,specular:0x2c2016,shininess:12});
 const rubble=surface('stone',0x7a7268,1,1),earth=surface('soil',0x52473c,1,1),wood=M.wood,oldwood=M.wood2;
 const wax=new THREE.MeshLambertMaterial({color:0xd9ceb2,emissive:0x2a1c08});
 const flameMat=new THREE.MeshBasicMaterial({color:0xffb35a});
 const glass=new THREE.MeshPhongMaterial({color:0x4a5a38,specular:0x8a9a80,shininess:60,transparent:true,opacity:.7});
 const puddle=new THREE.MeshPhongMaterial({color:0x182126,emissive:0x05090a,specular:0x97a6ad,shininess:94,
  normalMap:flagstone.normalMap,normalScale:new THREE.Vector2(.12,.12),transparent:true,opacity:.6,depthWrite:false});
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
 for(const s of sheets.values()){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(s.p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(s.u,2));
  // Dark waterline on the masonry, broken up by damp streaks between stones.
  if(s.m===finish.brick.wall||s.m===finish.stone.wall){
   const tint=[];
   for(let i=0;i<s.p.length;i+=3){
    const y=s.p[i+1],v=noise(s.p[i],7,s.p[i+2]),k=y===0?.32+.28*v:y<2?.81+.19*v:.64+.23*v;
    tint.push(k*(y?.99:.72),k,k*(y?1:1.08))
   }
   s.m.vertexColors=true;geo.setAttribute('color',new THREE.Float32BufferAttribute(tint,3))
  }
  geo.setIndex(s.idx);geo.computeVertexNormals();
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
 const unit={box:new THREE.BoxGeometry(),patch:new THREE.PlaneGeometry(),ball:new THREE.SphereGeometry(1,8,6),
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
 function flush(){for(const [m,list] of bakes)group.add(new THREE.Mesh(merge(list),m))}
 const props=[];
 function place(file,x,y,z,ry=0,s=1){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);group.add(g);props.push(g);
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
 const shadow=new THREE.MeshBasicMaterial({map:haloMap,color:0x040300,transparent:true,opacity:.94,depthWrite:false});

 // ---------- the drain pipe: faint storm light and rain through the open mouth ----------
 function shaft(x,z,bottom,top,m){
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,top-bottom,touch?14:22,4,true),m);
  m.side=THREE.BackSide;pipe.position.set(x,(top+bottom)/2,z);group.add(pipe);
  const collar=new THREE.Mesh(new THREE.RingGeometry(1,1.5,24),m.clone());collar.material.side=THREE.DoubleSide;
  collar.rotation.x=pi/2;collar.position.set(x,bottom+.36,z);group.add(collar)
 }
 shaft(0,0,2.95,8,surface('stone',0x4a4440,2,3));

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
 const pool=[26.22,-22.33,1.11,.84];puddles.push(pool,[27.26,-20.34,.83,.59],[22.55,-21.48,1.46,.54],[20.23,-29.06,1.42,.66]);
 for(const [x,z,w,d] of puddles){
  const geo=unit.disc.clone(),p=geo.attributes.position;
  for(let i=1;i<p.count;i++){
   const k=.82+.29*noise(x,z,(i-1)%18);
   p.setXY(i,p.getX(i)*k,p.getY(i)*k)
  }
  put(geo,puddle,at(x,.014,z,0,-pi/2,0,w,d,1))
 }
 // The family knock, answered from beneath the flagstones at Tomás's feet.
 const wake=new THREE.Group();wake.name='wake';wake.position.set(pool[0],.018,pool[1]);group.add(wake);
 const crest=new THREE.RingGeometry(.965,1,touch?20:32);
 for(const delay of [.15,.39,1.23]){
  const ring=new THREE.Mesh(crest,new THREE.MeshBasicMaterial({color:0xb7cbc8,transparent:true,depthWrite:false}));
  ring.userData.delay=delay;ring.rotation.x=-pi/2;ring.visible=false;wake.add(ring)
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
 // Roots prise the joints apart above the pipe and wind down behind the shelves.
 for(const [x,z,side] of [[-1.5,-4.7,1],[1,-12.2,-1],[28,-21.3,-1],[28,-23.55,-1],[18,-26.7,1],[45,-31.5,-1]]){
  let a=new V(x+side*.62,ceilingAt(x+side*.62,z)+.04,z);
  for(let i=0;i<9;i++){
   const b=new V(x+side*(.06+.08*noise(x,z,i)),2.6-.33*i,z+.31*Math.sin(i*.94+z));
   roots.push([a,b,.09-.008*i]);
   if(i%2===1){
    const c=b.clone().add(new V(0,-.28,i%4===1?.24:-.24));
    roots.push([b,c,.024],[c,c.clone().add(new V(-side*.07,-.32,.08)),.012])
   }
   a=b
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
 // The old water main leads out of the drain, held to the brick by heavy couplings.
 for(const [x,z0,z1,wall] of [[-1.35,-15.65,-2.3,-1.6],[22.15,-41.6,-30.35,21.9],[44.85,-39.6,-28.35,45.1]]){
  seg(rusty,[x,2.16,z0],[x,2.16,z1],.085,.085,null,8);
  for(const z of [z0,z1]){
   put(unit.rock,iron,at(x,2.16,z,0,0,0,.11));
   seg(rusty,[x,2.16,z],[wall,2.16,z],.085,.085,null,8)
  }
  for(let z=z0+.65;z<z1;z+=2.8){
   seg(iron,[x,2.16,z-.064],[x,2.16,z+.064],.115,.115,null,8);
   box(rusty,x,2.16,z,.34,.05,.085)
  }
 }
 // A broken valve and a drained outlet just inside the first turn.
 seg(rusty,[-1.35,2.16,-6.8],[-1.35,.3,-6.8],.076);
 seg(iron,[-1.35,1.38,-6.8],[-1.22,1.38,-6.8],.025);
 put(new THREE.TorusGeometry(.138,.014,4,12),rusty,at(-1.22,1.38,-6.8,pi/2));
 for(const tilt of [.25,1.82])box(iron,-1.22,1.38,-6.8,.021,.26,.018,0,tilt);

 // The water main's inspection shelf is also the fixed viewpoint of the tape.
 box(iron,-1.28,.87,-6.78,.62,.065,.62);
 for(const z of [-6.99,-6.57])seg(rusty,[-1.47,.51,z],[-1.02,.84,z],.027);
 const recorder=ctx.camcorder(group);
 recorder.rotation.y=-.24;
 halo(recorder,.046,.018,.13,.26,0xff2915,.96);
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

 // ---------- the burial chamber ----------
 const candles=[];
 function candle(x,y,z,h,light,brightness=.8){
  put(unit.can,wax,at(x,y+h/2,z,0,0,0,.028,h,.028));
  put(unit.can,wax,at(x,y+.004,z,0,0,0,.07,.008,.07));
  const flame=new THREE.Mesh(unit.cone,flameMat);flame.scale.set(.012,.04,.012);flame.position.set(x,y+h+.025,z);group.add(flame);
  const glow=halo(group,x,y+h+.03,z,.55,0xff9a3a,.55);
  let lamp=null;
  if(light&&!touch){lamp=new THREE.PointLight(0xff9a48,.8,6.5,2);lamp.position.set(x,y+h+.15,z);group.add(lamp)}
  candles.push({flame,glow,lamp,brightness,ph:rnd(0,9)})
 }
 // The cast is in room coordinates. The old shelves have no collision
 // boxes, so keep the walkable floor and every search target unchanged.
 const cast=new THREE.Group();cast.name='crypt-cast';group.add(cast);
 model('crypt-cast',root=>{
  root.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material;
   if(m.map)m.map.encoding=THREE.LinearEncoding;
   m.alphaTest=.32;m.side=THREE.DoubleSide;
   m.specular.setHex(0x050506);
   o.castShadow=o.receiveShadow=false
  });
  for(const actor of [...root.children])cast.add(actor);
  // The lower shelves are covered, with the same linen in different light.
  for(const [x,z,ry,w] of [[27.588,-27.8,pi/2,.92],[20.912,-29.588,pi,.99],
     [18.412,-25.57,pi/2,1],[27.588,-24.55,-pi/2,.96],[24.3,-14.412,0,.93]]){
   const cover=cast.getObjectByName('Linen').clone();
   cover.position.set(x,.355,z);cover.rotation.y=ry;cover.scale.x=w;cast.add(cover)
  }
 });
 // Tag numbers track the belongings left above each body.
 const tagPaper=number=>new THREE.MeshLambertMaterial({map:canvasTex(128,64,(g,w,h)=>{
  g.fillStyle='#c7baa0';g.fillRect(0,0,w,h);g.fillStyle='#342e23';g.font='bold 48px monospace';
  g.fillText(number,28,50);g.fillStyle='#725d49';g.fillRect(8,6,112,2);
  for(let i=0;i<340;i++)g.fillRect(noise(i,3,9)*w,noise(i,1,7)*h,1,1)
 })});
 const paper=plain(0x998d77),leather=surface('duster',0x614332,1,1,.004);
 // Wallets, watches and wire spectacles stay beside the folded clothes.
 function effects(F,tag){
  const P=(...a)=>F.clone().multiply(at(...a));
  box(leather,-.04,.025,0,.23,.045,.134,-.14,0,0,F);
  box(paper,-.026,.04,-.006,.21,.009,.142,-.16,0,0,F);
  box(leather,-.044,.054,0,.223,.016,.141,-.12,0,0,F);
  box(rusty,.036,.062,.001,.029,.005,.038,-.12,0,0,F);
  put(unit.patch,tag,P(-.061,.067,.004,-.14,-pi/2,0,.122,.061,1));
  for(const s of [-1,1]){
   put(new THREE.TorusGeometry(.032,.0028,4,12),iron,P(.206+s*.036,.012,.023,0,-pi/2,0,1,.79,1));
   seg(iron,[.206+s*.069,.014,.024],[.206+s*.057,.02,-.074],.0026,.002,F)
  }
  box(iron,.206,.015,.024,.021,.006,.004,0,0,0,F);
  box(felt,-.267,.008,.003,.032,.013,.194,.13,0,0,F);
  box(rusty,-.277,.014,-.077,.044,.012,.028,.13,0,0,F);
  put(unit.can,iron,P(-.267,.023,0,0,0,0,.032,.017,.032));
  put(unit.disc,wax,P(-.267,.032,0,0,-pi/2,0,.026,.026,1));
  box(thread,-.259,.034,-.007,.004,.002,.022,-.84,0,0,F);
  box(thread,-.267,.034,.012,.003,.002,.024,0,0,0,F)
 }
 function rack(x,z,ry,number){
  const F=at(x,0,z,ry),P=(...a)=>F.clone().multiply(at(...a));
  const plank=(mat,x,y,z,w,h,d)=>box(mat,x,y,z,w,h,d,0,0,0,F);
  for(const s of [-1,1]){
   for(const depth of [-.306,.31]){
    plank(rusty,s*1.085,1.013,depth,.048,2.025,.05);
    for(const y of [.302,1.024,1.692])plank(iron,s*1.085,y,depth,.067,.092,.062)
   }
   seg(iron,[s*1.078,.718,-.31],[s*1.078,1,.31],.016,.016,F)
  }
  for(const y of [.355,1.076,1.74]){
   for(let i=-1;i<=1;i++)plank(i?oldwood:wood,0,y-.033,i*.237,2.19,.066,.232);
   plank(rusty,0,y-.058,.353,2.19,.034,.012);
   if(y<1.2)put(unit.patch,shadow,P(0,y+.004,0,0,-pi/2,0,2.44,.87,1))
  }
  put(unit.patch,shadow,P(0,1.08,-.325,0,0,0,3.95,3.6,1));
  put(unit.patch,shadow,P(0,.02,.02,0,-pi/2,0,3.15,1.61,1));
  if(number){
   // A narrow lip for the effects sits in front of the drape.
   plank(oldwood,.061,1.22,.41,.73,.038,.224);
   for(const s of [-1,1])seg(rusty,[s*.263,1.02,.33],[s*.263,1.207,.481],.012,.012,F);
   const tag=tagPaper(number);
   effects(P(.061,1.239,.419),tag);
   put(unit.patch,tag,P(-.752,1.021,.365,0,0,0,.184,.089,1));
   const lamp=new V(-.851,1.076,.266).applyMatrix4(F);
   candle(lamp.x,lamp.y,lamp.z,.103,false)
  }
  for(let i=0;i<(number?3:1);i++){
   const off=i*.551-.621;
   box(i?leather:felt,off,1.789,.039,.402,.098,.289,.067*i,0,0,F);
   box(i?oldwood:leather,off+.015,1.867,.035,.384,.061,.27,-.08,0,0,F);
   plank(rope,off+.066,1.822,.035,.014,.17,.326)
  }
 }
 rack(18.412,-18.6,pi/2,'017');
 rack(27.588,-27.8,-pi/2,'046');
 rack(20.912,-29.588,0,'061');
 rack(18.412,-25.57,pi/2);
 rack(27.588,-24.55,-pi/2);
 rack(24.3,-14.412,pi);
 // A coat hook beside the seated body. The hanger remains after pickup.
 box(oldwood,27.915,1.769,-22.4,.088,.14,1.03);
 seg(iron,[27.911,1.745,-22.4],[27.727,1.745,-22.4],.015);
 seg(iron,[27.727,1.745,-22.4],[27.727,1.807,-22.4],.015);
 for(const s of [-1,1]){
  seg(wood,[27.76,1.696,-22.4],[27.76,1.503,-22.4+s*.223],.021);
  put(unit.can,iron,at(27.863,1.772,-22.4+s*.442,0,0,pi/2,.021,.023,.021))
 }
 seg(iron,[27.76,1.696,-22.4],[27.76,1.756,-22.4],.009);
 seg(wood,[27.76,1.503,-22.623],[27.76,1.503,-22.177],.014);
 put(unit.patch,shadow,at(27.92,1.294,-22.4,-pi/2,0,0,1.9,2.3,1));
 put(unit.patch,shadow,at(27.264,.025,-20.6,-pi/2,-pi/2,0,1.91,1.96,1));
 // Worn indigo twill, pale along the raised folds.
 const denim=surface('trousers',0xb2becc,2,2,.004);denim.side=THREE.DoubleSide;
 denim.map=canvasTex(256,256,g=>{
  const fade=g.createLinearGradient(0,0,0,256);
  for(const [u,tint] of [[0,'#36516e'],[.14,'#6687a0'],[.6,'#486884'],[.88,'#3e5c76'],[1,'#293443']])fade.addColorStop(u,tint);
  g.fillStyle=fade;g.fillRect(0,0,256,256);
  for(let i=-256;i<256;i+=3){
   g.strokeStyle='rgba(15,24,43,.34)';g.beginPath();g.moveTo(i,256);g.lineTo(i+256,0);g.stroke()
  }
  for(let i=0;i<8500;i++){
   g.fillStyle=i%3?'rgba(15,28,40,.17)':'rgba(234,233,219,.28)';
   g.fillRect(noise(i,3,8)*256,noise(i,1,2)*256,1,noise(i,8,1)*4)
  }
 });
 const jacket=new THREE.Group();jacket.rotation.y=-pi/2;
 // Reflective repairs share the wall glyph but never count as a third mark.
 const reflectiveThread=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(256,320,g=>{
  g.strokeStyle='#faf8de';g.lineWidth=5;g.setLineDash([9,5]);
  for(const sign of [-1,1]){
   g.beginPath();g.moveTo(128+sign*49,6);g.lineTo(128+sign*107,42);
   g.lineTo(128+sign*97,294);g.lineTo(128+sign*12,299);g.stroke()
  }
  g.font='bold 48px monospace';g.fillStyle='#fff6d3';g.fillText('79',152,113);
 })});
 const seam=new THREE.Mesh(new THREE.PlaneGeometry(.38,.59),reflectiveThread);
 seam.position.set(0,0,.162);jacket.add(seam);
 const insignia=new THREE.Mesh(new THREE.PlaneGeometry(.145,.16),
  new THREE.MeshBasicMaterial({map:ctx.markMap,transparent:true,depthWrite:false}));
 insignia.position.set(-.081,.116,.164);jacket.add(insignia);
 seam.visible=insignia.visible=false;
 const embroidery=new THREE.MeshLambertMaterial({color:0xc4b594,emissive:0xffefd0,emissiveIntensity:.03});
 const stitches=[];
 // A hand-mended split across the pocket. Keep the exposure point on the thread.
 for(let i=-4;i<=4;i++){
  const x=.009*i,y=.47*x+.002*Math.sin(i*2);
  stitches.push(unit.patch.toNonIndexed().applyMatrix4(at(x,y,0,0,0,.22+.23*Math.cos(i),.003,.014+.003*Math.sin(i),1)))
 }
 const mark=new THREE.Mesh(merge(stitches),embroidery);
 mark.name='stitch';mark.position.set(.09,.106,.162);jacket.add(mark);
 const ribbon=new THREE.Mesh(new THREE.PlaneGeometry(.103,.026),new THREE.MeshLambertMaterial({
  map:canvasTex(256,64,(g,w,h)=>{
   g.fillStyle='#ada383';g.fillRect(0,0,w,h);
   g.fillStyle='#26242a';g.font='italic bold 49px serif';g.fillText('T. Ibarra',28,48);
   for(let k=0;k<2;k++)for(let i=3;i<w-6;i+=10){g.fillStyle='#6d6654';g.fillRect(i,k?58:4,5,2)}
  })
 }));
 ribbon.position.set(-.09,.111,.163);ribbon.rotation.z=.045;jacket.add(ribbon);
 {
  const panels=[],trim=[],lining=[];
  // A loose, empty shell around the sloping hanger. Each ring narrows
  // down the sleeves, bunches at the elbows, then falls into the cuff.
  function drape(s){
   const g=new THREE.CylinderGeometry(1,1,1,s?12:22,18,true),p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),t=.5-p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
    const ripple=.006*Math.sin(5*a+3*t)+.004*Math.cos(9*a+7*t);
    if(s){
     const shoulder=THREE.MathUtils.smoothstep(t,0,.115);
     const radius=.022+shoulder*(.057-.028*t)+ripple+.006*Math.sin(t*41+a*2)*Math.sin(pi*t);
     p.setXYZ(i,s*(.189+.079*Math.sin(t*2.5)+t*s*.018)+x*radius,
       .247-(.63-.028*s)*t+.01*Math.sin(a*2+12*t),.055+z*radius-.087*t+.018*Math.sin(4*t+s))
    }else{
     const neck=1-THREE.MathUtils.smoothstep(t,0,.17);
     const chest=.213-.135*neck-.019*Math.sin(4*t)+ripple;
     const front=.091+.035*Math.cos(t*5)-neck*.047;
     p.setXYZ(i,x*chest,.322-.68*t-.024*x+.014*Math.sin(3*a)*t,
       .024+z*(front+ripple)+.008*Math.sin(7*x+14*t))
    }
   }
   g.computeVertexNormals();panels.push(g.toNonIndexed())
  }
  drape(0);
  for(const s of [-1,1]){
   drape(s);
   const collar=new THREE.PlaneGeometry(.102,.144,2,2);
   const p=collar.attributes.position;
   for(let i=0;i<p.count;i++){
    const t=.5-p.getY(i)/.144;
    p.setXYZ(i,s*(.088+p.getX(i)-.045*t*t),.342-.143*t+s*.006,.047+.112*t+.026*Math.sin(pi*t))
   }
   collar.computeVertexNormals();panels.push(collar.toNonIndexed());
   panels.push(new THREE.BoxGeometry(.105,.111,.012).translate(s*.09,.108,.151).toNonIndexed());
   panels.push(new THREE.BoxGeometry(.115,.033,.013).rotateZ(-s*.054).translate(s*.09,.159,.157).toNonIndexed());
   for(const k of [-1,1])trim.push(unit.patch.toNonIndexed().applyMatrix4(at(s*.09+k*.048,.104,.158,0,0,0,.0018,.095,1)));
   trim.push(unit.patch.toNonIndexed().applyMatrix4(at(s*.09,.057,.158,0,0,0,.099,.0018,1)));
   lining.push(unit.patch.toNonIndexed().applyMatrix4(at(s*.09,.139,.158,0,0,0,.102,.01,1)))
  }
  lining.push(unit.patch.toNonIndexed().applyMatrix4(at(.09,.106,.16,0,0,.44,.09,.006,1)));
  // Faded centre placket and small pewter snaps follow the fabric.
  const seam=new THREE.PlaneGeometry(.033,.561,1,16);
  const placket=t=>.028+.091+.035*Math.cos(t*5)+.008*Math.sin(14*t);
  const p=seam.attributes.position;
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)-.064,t=(.322-y)/.68;
   p.setXYZ(i,p.getX(i)+.004*Math.sin(9*t),y,placket(t))
  }
  seam.computeVertexNormals();panels.push(seam.toNonIndexed());
  for(let i=0;i<6;i++){
   const y=.176-i*.097,t=(.322-y)/.68;
   trim.push(new THREE.CylinderGeometry(.008,.008,.004,8).rotateX(pi/2).translate(.004*Math.sin(9*t),y,placket(t)+.003).toNonIndexed())
  }
  jacket.add(new THREE.Mesh(merge(panels),denim),new THREE.Mesh(merge(trim),plain(0x887e68)),new THREE.Mesh(merge(lining),thread))
 }
 // A body on the centre table, still in work clothes.
 box(oldwood,23,.84,-22,2.2,.06,.9);
 for(const [x,z] of [[-1,-.38],[1,-.38],[-1,.38],[1,.38]])box(oldwood,23+x,.41,-22+z,.07,.82,.07);
 put(unit.patch,shadow,at(23,.874,-22,0,-pi/2,0,2.82,.91,1));
 effects(at(23.29,.875,-22.32,.02),tagPaper('074'));
 // A snapshot with one sibling cut out, like the family pictures upstairs.
 const print=canvasTex(128,144,g=>{
  g.fillStyle='#d6cbab';g.fillRect(0,0,128,144);
  const sky=g.createLinearGradient(0,8,0,119);
  sky.addColorStop(0,'#817967');sky.addColorStop(.64,'#c3a671');sky.addColorStop(.66,'#564935');sky.addColorStop(1,'#281f15');
  g.fillStyle=sky;g.fillRect(7,7,114,112);
  for(const [x,y] of [[30,53],[99,64],[64,42]]){
   g.fillStyle=x===64?'#17110b':'#3e3025';
   g.beginPath();g.arc(x,y,12,0,7);g.fill();
   g.beginPath();g.moveTo(x-16,119);g.lineTo(x-15,y+17);g.lineTo(x,y+9);g.lineTo(x+15,y+17);g.lineTo(x+17,119);g.fill()
  }
  g.fillStyle='#584128';g.font='italic 15px serif';g.fillText('2014',79,137);
  for(let i=0;i<300;i++){g.fillStyle='rgba(237,221,178,.21)';g.fillRect(noise(i,2,3)*128,noise(i,4,2)*144,2,1)}
 });
 put(unit.patch,new THREE.MeshLambertMaterial({map:print}),at(23.16,.88,-21.658,1.31,-pi/2,0,.21,.236,1));
 put(unit.patch,shadow,at(23,.011,-22,0,-pi/2,0,4.2,2.35,1));
 block(21.85,24.15,-22.5,-21.5,true);
 candle(23.9,.87,-22.3,.09,false);
 candle(22.107,.87,-21.666,.127,true,.48);
 candle(22.041,.87,-21.775,.059,false);
 const reflected=new THREE.PointLight(0x98bfd8,.49,8.3,1.7);
 reflected.position.set(24.5,2.42,-22.68);group.add(reflected);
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
 // North: a heavy plank door, barred by a latch on the tunnel side (use('gate')).
 // Somebody keeps a lamp behind it: warm light leaks along the floor under the boards.
 const gate=new THREE.Group();gate.position.set(22.12,0,-54);group.add(gate);
 {const planks=[],straps=[],nonIdx=g=>g.index?g.toNonIndexed():g;
  for(let i=0,x=0;x<2.3;i++,x+=.288)planks.push(nonIdx(new THREE.BoxGeometry(.276,2.62-.03*(i%3),.075)).translate(x+.144,1.31+.06,0));
  gate.add(new THREE.Mesh(merge(planks),oldwood));
  for(const y of [.42,1.55,2.4])straps.push(nonIdx(new THREE.BoxGeometry(2.36,.075,.02)).translate(1.17,y,.048));
  for(const y of [.42,1.55,2.4])for(const x of [.15,.6,1.17,1.74,2.2])straps.push(nonIdx(new THREE.SphereGeometry(.016,5,4)).translate(x,y,.06));
  gate.add(new THREE.Mesh(merge(straps),iron));
  const bolt=[nonIdx(new THREE.BoxGeometry(.34,.05,.05)).translate(2.1,1.22,.085),nonIdx(new THREE.BoxGeometry(.04,.13,.04)).translate(2.0,1.29,.085),
   nonIdx(new THREE.BoxGeometry(.1,.12,.03)).translate(2.3,1.22,.07)];
  gate.add(gate.lock=new THREE.Mesh(merge(bolt),iron))}
 // A soft spill: brightest at the gap under the boards, gone half a metre out.
 const spill=document.createElement('canvas');spill.width=64;spill.height=32;
 {const g=spill.getContext('2d'),q=g.createLinearGradient(0,0,0,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.35,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=q;g.fillRect(0,0,64,32);const e=g.createLinearGradient(0,0,64,0);e.addColorStop(0,'rgba(0,0,0,1)');e.addColorStop(.12,'rgba(0,0,0,0)');e.addColorStop(.88,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(0,0,0,1)');
  g.globalCompositeOperation='destination-out';g.fillStyle=e;g.fillRect(0,0,64,32)}
 const leak=new THREE.Mesh(new THREE.PlaneGeometry(2.2,.55),new THREE.MeshBasicMaterial({color:0xd8a16b,map:new THREE.CanvasTexture(spill),transparent:true,opacity:.3,blending:THREE.AdditiveBlending,depthWrite:false}));
 leak.rotation.x=-pi/2;leak.position.set(23.27,.012,-53.77);group.add(leak);
 const behind=new THREE.PointLight(0xd8a16b,.55,6,2);behind.position.set(23.25,.9,-56.4);group.add(behind);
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
  {kind:'obj',id:'recorder',label:'Recoger la cámara de Tomás',x:-1.12,y:.963,z:-6.74,mesh:recorder},
  {kind:'obj',id:'torch',label:'Recoger la linterna',x:.7,y:.04,z:-.9,mesh:torchMesh()},
  {kind:'obj',id:'bidon',label:'Tomar el bidón',x:23.25,y:0,z:-60.6,mesh:fuelCan()},
  {kind:'use',id:'gate',label:'Levantar el pestillo',x:23.25,y:1.25,z:-53.6,mesh:new THREE.Object3D()},
  {kind:'use',id:'muneco1',label:'Revisar las pertenencias',x:18.6,y:1.3,z:-18.6,mesh:new THREE.Object3D()},
  {kind:'use',id:'muneco2',label:'Revisar las pertenencias',x:27.4,y:1.3,z:-27.8,mesh:new THREE.Object3D()},
  {kind:'use',id:'muneco3',label:'Revisar las pertenencias',x:21.1,y:1.3,z:-29.4,mesh:new THREE.Object3D()},
  {kind:'use',id:'lamp',label:'Arrancar el generador',x:46.4,y:.95,z:-50.25,mesh:cord},
  {kind:'exit',id:'shaft',label:'Trepar por las raíces',x:44,y:1.2,z:-24.5,mesh:new THREE.Object3D()},
  {kind:'exit',id:'upstairs',label:'Subir a la casa',x:61.2,y:.9,z:-21.7,mesh:new THREE.Object3D()}
 ];
 const coat=items.find(i=>i.id==='jacket');
 jacket.position.set(coat.x,coat.y,coat.z);
 const stitch=mark.getWorldPosition(new V());
 let lit=false;
 function light(on){
  lit=on;work.intensity=on?1.6:0;if(deep)deep.intensity=on?.7:0;
  for(const {b,glow} of bulbs){b.material=on?bulbOn:bulbOff;glow.material.opacity=on?.5:0}
 }
 const rainArr=rainGeo.attributes.position;
 return {
  id:'crypt',group,cols,stitch,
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
  nightVision(on){seam.visible=insignia.visible=!!on;denim.emissive.setHex(on?0x354741:0)},
  marks:[{x:22.02,y:1.75,z:-36,yaw:pi/2,clue:'El mismo hilo que en la chaqueta de Tomás. La cosecha del 79.'},{x:20.6,y:1.75,z:-50.48,yaw:0}],
  ceilingAt,
  surfaceAt(x,z){return puddles.some(([px,pz,w,d])=>((x-px)/w)**2+((z-pz)/d)**2<1)?'water':'stone'},
  // The engine calls this when a 'use' goal fires; the lamp lights the bulbs to the root shaft.
  // Returns true when the colliders changed, so the engine rebuilds the nav grid.
  use(id){if(id==='lamp')light(true);if(id==='gate'){gateOpen=1;if(cols.includes(gateCol))cols.splice(cols.indexOf(gateCol),1);return true}},
  // A new attempt at the chapter: gate shut and locked, lamp dark.
  reset(){light(false);gateOpen=gateT=0;gate.rotation.y=0;gate.lock.position.x=0;leak.material.opacity=.3;if(!cols.includes(gateCol))cols.push(gateCol)},
  get lit(){return lit},
  update(dt,t,eye,filming=false){
   if(eye){
    cast.visible=eye.x>8&&eye.x<37&&eye.z>-39&&eye.z<-5;
    if(cast.visible)for(const o of cast.children)o.visible=o.position.distanceToSquared(eye)<(touch?121:169);
    // The tunnel turns keep the cave-in and barrels out of sight from the shelves.
    for(const o of props)o.visible=o.position.distanceToSquared(eye)<18*18
   }
   embroidery.emissiveIntensity=filming?1.05+.22*Math.sin(t*5):.03;
   for(let i=0;i<wake.children.length;i++){
    const r=wake.children[i],p=(t%5.4-r.userData.delay)/.77;
    r.visible=p>=0&&p<1;
    if(r.visible){const radius=.07+.57*p;r.scale.set(radius,radius,1);r.material.opacity=(i===2?.67:.39)*(1-p)}
   }
   if(gateOpen&&gateT<1){gateT=Math.min(1,gateT+dt*.6);gate.rotation.y=1.75*THREE.MathUtils.smoothstep(gateT,0,1);gate.lock.position.x=-.2*Math.min(1,gateT*4);leak.material.opacity=.3*(1-gateT)}
   for(const s of sacks){
    if(eye)s.pivot.visible=s.pivot.position.distanceToSquared(eye)<17*17;
    s.pivot.rotation.z=s.amp*Math.sin(t*s.f+s.ph);s.pivot.rotation.x=s.amp*.7*Math.sin(t*s.f*.83+s.ph*2);
    if(s.twist)s.pivot.rotation.y+=dt*.25*Math.sin(t*.3)
   }
   for(const c of candles){
    let k=.78+.14*Math.sin(t*11+c.ph)*Math.sin(t*6.7+c.ph*2)+.08*(Math.random()-.5);
    if(Math.sin(t*.31+c.ph)>.95)k*=.35;// guttering
    c.flame.scale.y=.04*k;c.glow.material.opacity=.5*k;if(c.lamp)c.lamp.intensity=c.brightness*k
   }
   for(let i=0;i<drops;i++){
    let y=rainArr.getY(i*2)-rainSpeed[i]*dt;if(y<0)y+=8;
    rainArr.setY(i*2,y);rainArr.setY(i*2+1,y+.22);rainArr.setX(i*2+1,rainArr.getX(i*2));rainArr.setZ(i*2+1,rainArr.getZ(i*2))
   }
   rainArr.needsUpdate=true;
   for(let i=0;i<ripples.length;i++){const r=ripples[i],p=(t*.9+i/4)%1;r.scale.set(.1+p*.5,.1+p*.5,1);r.material.opacity=.35*(1-p)}
   if(lit){const k=.92+.08*Math.sin(t*41)*Math.sin(t*3.1)-(Math.sin(t*.7)>.97?.5:0);work.intensity=1.6*k;if(deep)deep.intensity=.7*k}
  }
 }
}
