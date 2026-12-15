// The recording room below the intake. Local floor y=0, open shaft above the ladder.
function buildCellar({scene,farm,canvasTex,M,touch}){
 const room=new THREE.Group();room.visible=false;scene.add(room);
 const {dark,metal,wood,wood2}=M,{brass,trim}=farm;
 const pi=Math.PI,V=THREE.Vector3;
 let seed=2397;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const lit=color=>new THREE.MeshBasicMaterial({color});
 const red=lit(0xff3612),dial=lit(0xffbc61),tube=lit(0xffdb9f);
 const steel=new THREE.MeshPhongMaterial({color:0x968d79,specular:0x999182,shininess:38});
 const rust=farm.surface('station-peeling',0x914528,2,1,.01);
 const block=farm.surface('station-cinderblock',0x9ba6a4,3,1.3,.014);
 const floor=farm.surface('crypt_floor_wet_flagstone',0x5a6769,3.5,3.5,.035);
 floor.specular.setHex(0x6a8a91);floor.shininess=26;
 function group(x,y,z,turn=0){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=turn;room.add(g);return g
 }
 function mesh(parent,geo,mat,x,y,z){
  const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);o.receiveShadow=true;return o
 }
 const boxGeo=new THREE.BoxGeometry(),batches=new Map(),pose=new THREE.Object3D();
 function box(p,m,x,y,z,w,h,d,roll=0){
  if(!batches.has(p))batches.set(p,new Map());
  const items=batches.get(p);
  if(!items.has(m))items.set(m,[]);
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.z=roll;pose.updateMatrix();
  items.get(m).push(pose.matrix.clone())
 }
 const face=(p,m,x,y,z,w,h)=>mesh(p,new THREE.PlaneGeometry(w,h),m,x,y,z);
 function wire(points,r=.017,m=dark){
  const path=new THREE.CatmullRomCurve3(points.map(a=>new V(...a)));
  mesh(room,new THREE.TubeGeometry(path,points.length*(touch?2:4),r,touch?4:6,false),m,0,0,0)
 }
 function scuff(g,w,h){
  for(let i=0;i<w*h/17;i++){
   g.fillStyle=rand()<.48?'#00000030':'#ffede034';
   g.fillRect(rand()*w,rand()*h,1+4*rand(),1+rand())
  }
 }
 box(room,floor,0,-.079,0,7.6,.158,8.05);
 for(const s of [-1,1]){
  box(room,block,0,1.66,4*s,7.68,3.34,.23);
  box(room,block,3.72*s,1.66,0,.22,3.34,7.88);
  box(room,rust,s*3.58,.14,0,.091,.28,7.88);
  box(room,block,s*2.31,3.36,0,2.99,.22,8);
  for(const z of [-3.54,-1.2,1.17,3.66])box(room,block,s*3.52,1.65,z,.24,3.3,.36);
 }
 for(const z of [-3.54,-1.2,1.17,3.66])box(room,block,0,3.16,z,7.1,.21,.34);
 box(room,block,0,3.36,-1.27,1.64,.22,5.46);
 box(room,block,0,3.36,3.63,1.64,.22,.74);
 const shaft=group(0,0,2.35);
 for(const s of [-1,1]){
  box(shaft,block,s*.884,3.98,0,.14,1.27,1.95);
  box(shaft,block,0,3.98,s*.975,1.68,1.27,.13);
  box(shaft,wood,s*.4,2.27,.72,.103,4.54,.12);
 }
 for(let i=0;i<14;i++)if(i!==2){
  box(shaft,i%4?wood:wood2,0,.25+i*.307,.72,.9,.083,.132,(rand()-.5)*.068);
  for(const x of [-.38,.38])box(shaft,metal,x,.25+i*.307,.65,.05,.046,.02)
 }
 box(shaft,lit(0x526677),0,4.61,0,1.79,.02,1.94);
 for(let j=-3;j<=3;j++)box(shaft,dark,j*.23,4.56,0,.042,.068,1.94);
 // Damp stripes, copper lines and a leaking return along the ceiling.
 const seep=canvasTex(512,256,g=>{
  for(let i=0;i<180;i++){
   const x=rand()*512,h=rand()*rand()*215;
   const stain=g.createLinearGradient(0,0,0,h);
   stain.addColorStop(0,'#100e0bd0');stain.addColorStop(1,'#423b2400');g.fillStyle=stain;
   g.fillRect(x,0,2+rand()*12,h)
  }
  const line=g.createLinearGradient(0,170,0,256);line.addColorStop(0,'#070b0c00');line.addColorStop(1,'#0a1012cf');
  g.fillStyle=line;g.fillRect(0,170,512,86)
 });
 const stains=new THREE.MeshBasicMaterial({map:seep,transparent:true,depthWrite:false});
 face(room,stains,0,1.624,-3.876,7.25,3.245);
 for(const s of [-1,1]){
  face(room,stains,s*3.602,1.624,0,7.8,3.245).rotation.y=-s*pi/2;
  wire([[s*2.33,.08,-3.57],[s*2.33,2.56,-3.57],[s*2.33,2.86,-3.42],[s*2.33,2.96,-3.1],[s*2.33,2.96,3.86]],.085,rust);
  for(let j=0;j<5;j++)box(room,metal,s*2.33,2.979,j*1.38-3.02,.207,.216,.067);
 }
 for(let i=0;i<4;i++)wire([[-3.6,2.79,-2.44],[-2.2,2.45+i*.091,-2.41],[.84,3.04,-2.36],[2.19,2.59+i*.081,-2.21],[3.64,2.93,-2.09]],.012+i*.003);
 // Labels are painted from the date on the camera rather than a fixed release date.
 const tomorrow=new Date();tomorrow.setDate(tomorrow.getDate()+1);
 const date=[tomorrow.getDate(),tomorrow.getMonth()+1,tomorrow.getFullYear()].map(n=>String(n).padStart(2,'0')).join('.');
 const roll=canvasTex(1024,256,g=>{
  g.fillStyle='#2f251f';g.fillRect(0,0,1024,256);
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
   const name=['ALBA R.','LINO S.','IRIS M.','TOMÁS','NICO','LUCÍA'][j*3+i];
   g.save();g.translate(171+341*i,63+j*128);g.rotate((rand()-.5)*.036);
   g.fillStyle=i===2&&j?'#e2ba8c':'#c9bea0';g.fillRect(-156,-54,312,108);
   g.fillStyle='#2e2620';g.font='bold 55px serif';g.textAlign='center';g.fillText(name,0,4);
   g.fillStyle='#72311f';g.font='bold 26px monospace';
   g.fillText(j===1&&i?date:'09 · 1979',0,40);
   g.fillRect(-6,-54,12,9);
   if(!j){g.fillRect(-134,-25,266,9);g.fillRect(-72,1,205,4)}
   g.restore()
  }
  scuff(g,1024,256)
 });
 const register=new THREE.MeshLambertMaterial({map:roll,emissive:0x1b1108});
 box(room,wood2,.32,2.31,-3.81,3.88,1.01,.116);
 face(room,register,.32,2.31,-3.743,3.77,.926);
 box(room,metal,.32,2.91,-3.56,3.68,.144,.457);
 box(room,tube,.32,2.83,-3.42,3.31,.06,.055);
 for(const x of [-.77,.36,1.5])farm.halo(room,x,2.79,-3.39,1.52,0xffb055,.23);
 const strip=canvasTex(512,80,g=>{
  g.fillStyle='#d9cfb3';g.fillRect(0,0,512,80);g.font='bold 44px monospace';g.textAlign='center';
  g.fillStyle='#723025';g.fillText(date,256,56);g.strokeStyle='#804035';g.lineWidth=4;g.strokeRect(6,5,500,69);scuff(g,512,80)
 });
 const dates=new THREE.MeshLambertMaterial({map:strip,emissive:0x1e110b});
 for(const [x,z,angle] of [[-2.48,-3.51,0],[3.15,-1.46,-pi/2],[-3.12,-.64,pi/2]]){
  const shelf=group(x,0,z,angle);
  box(shelf,dark,0,1.43,-.172,1.61,2.76,.083);
  for(const s of [-1,1])box(shelf,rust,s*.798,1.42,0,.063,2.84,.44);
  for(let k=0;k<7;k++){
   const y=.119+k*.434;
   box(shelf,wood,0,y,0,1.63,.044,.41);
   if(k===6)continue;
   for(let j=0;j<22;j++){
    if(rand()<.09)continue;
    const x=(j-10.5)*.069,h=.274+.08*rand(),z=.086+.026*rand();
    box(shelf,rand()<.78?dark:metal,x,y+h/2+.023,z,.066,h,.201);
    box(shelf,rand()<.9?trim:wood,x,y+h*.63,z+.103,.042,h*.63,.007)
   }
   for(const x of [-.51,0,.51])box(shelf,k%2?brass:wood,x,y+.168,.224,.47,.022,.02,(rand()-.5)*.097)
  }
  face(shelf,dates,0,2.586,.237,1.31,.215)
 }
 // The two reels share a tape speed. Their different winding radii set their rotation rates.
 const desk=group(.66,0,-3.29);
 box(desk,wood,0,.857,0,2.72,.118,.926);
 for(const x of [-1.24,1.24])for(const z of [-.352,.352])box(desk,wood2,x,.405,z,.119,.81,.119);
 box(desk,wood2,0,.32,-.321,2.48,.134,.102);
 box(desk,metal,.2,1.313,-.063,1.32,.81,.456);
 box(desk,steel,.2,1.312,.179,1.23,.775,.048);
 box(desk,dark,.2,1.456,.212,1.14,.466,.035);
 const reels=[];
 for(const [i,x] of [-.09,.49].entries()){
  const radius=i?.122:.169;
  farm.rod(desk,wood2,[x,1.457,.224],[x,1.457,.27],radius,radius,32);
  const reel=group(.66+x,1.457,-3.008);
  mesh(reel,new THREE.TorusGeometry(.204,.011,6,32),steel,0,0,0);
  for(let j=0;j<3;j++){
   const a=j*pi*2/3;
   box(reel,steel,.109*Math.cos(a),.109*Math.sin(a),0,.19,.047,.021,a)
  }
  farm.rod(reel,steel,[0,0,-.02],[0,0,.015],.063,.063,20);
  box(reel,dark,0,0,.026,.063,.017,.021);
  reels.push([reel,radius]);
  box(desk,dark,x,1.093,.207,.287,.169,.052);
  box(desk,dial,x,1.112,.236,.242,.099,.012);
  box(desk,dark,x,1.112,.244,.007,.097,.007,i?.22:-.47);
  for(const y of [1.057,1.146])box(desk,metal,x+.199,y,.237,.05,.051,.058);
 }
 box(desk,red,-.31,1.082,.225,.054,.053,.027);
 const pilot=farm.halo(desk,-.31,1.082,.249,.75,0xff4414,.69);
 box(desk,metal,-.555,.946,.218,.29,.054,.254);
 farm.rod(desk,steel,[-.555,.961,.218],[-.555,1.309,.317],.022);
 box(desk,steel,-.555,1.436,.317,.176,.277,.145);
 for(let i=0;i<9;i++)box(desk,dark,-.555,1.352+i*.023,.396,.142,.013,.016);
 wire([[.105,1.305,-2.973],[-.04,1.058,-2.937],[-.052,.92,-2.782],[.193,.032,-2.631],[1.45,.024,-2.43],[2.62,.037,-1.783],[3.26,.27,-1.06]],.013);
 wire([[-3.14,.09,-.7],[-2.42,.03,-1.91],[-.63,.021,-2.38],[.45,.03,-2.2],[.71,.68,-3.29]]);
 // An empty chair, turned towards the sound from the hatch.
 const chair=group(1.57,0,-1.08,-.52);
 for(const s of [-1,1]){
  box(chair,metal,s*.246,.48,-.229,.042,.94,.043);
  box(chair,metal,s*.246,.23,.209,.042,.46,.043);
  box(chair,metal,s*.246,.211,0,.035,.037,.462)
 }
 box(chair,wood,0,.469,0,.558,.077,.504);
 for(const y of [.73,.89])box(chair,wood,0,y,-.227,.581,.141,.056);
 const shadow=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(128,128,g=>{
  const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'#000000ef');a.addColorStop(1,'#00000000');
  g.fillStyle=a;g.fillRect(0,0,128,128)
 })});
 for(const [x,z,w,d] of [[-.6,-1,1.34,.71],[1.57,-1.08,1.39,1.21],[.66,-3.29,4.13,1.72],[-2.46,-3.48,2.5,1.3]])
  face(room,shadow,x,.008,z,w,d).rotation.x=-pi/2;
 for(const [parent,materials] of batches)for(const [mat,poses] of materials){
  const batch=new THREE.InstancedMesh(boxGeo,mat,poses.length);
  batch.frustumCulled=false;batch.receiveShadow=true;
  poses.forEach((m,i)=>batch.setMatrixAt(i,m));parent.add(batch)
 }
 return {room,update(t,steady){
  for(const [reel,r] of reels)reel.rotation.z=steady?0:-.224*t/r;
  pilot.material.opacity=steady?.68:.68+.075*Math.sin(t*13)
 }}
}
