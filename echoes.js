// The copy is a witness, never a second killer. Its timing must not consume the hunt's random stream.
function buildEchoes({scene,camera,farm,M,canvasTex,P,C,story,blocked,soundAt,fx,caption}){
 const voice=story.double,notes=new Set(),seen=new Set();
 const direction=new THREE.Vector3(),toward=new THREE.Vector3();
 const busLight=new THREE.PointLight(0xffa15c,0,7,1.45);
 busLight.position.set(19,2.62,29.1);scene.add(busLight);
 const bulb=farm.halo(scene,19,2.55,29.1,1.55,0xff983a,.6);
 // A face rises across the frosted inner glass, behind the centre mullion.
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(.79,1.36),new THREE.MeshBasicMaterial({
  map:canvasTex(160,272,g=>{
   g.shadowBlur=8;g.shadowColor='#080a09';g.fillStyle='#060b0c';
   g.beginPath();g.ellipse(81,65,38,53,-.24,0,7);g.fill();
   g.fillRect(65,93,33,34);
   g.beginPath();g.ellipse(80,230,78,111,.01,0,7);g.fill();
   g.fillStyle='#e5c994';g.fillRect(61,65,6,3);g.fillRect(91,58,5,3)
  }),transparent:true,depthWrite:false,side:THREE.DoubleSide
 }));
 shadow.visible=false;shadow.rotation.y=-Math.PI/2;scene.add(shadow);
 const wake=new THREE.Group();scene.add(wake);wake.visible=false;
 const ripple=new THREE.MeshBasicMaterial({color:0xb6dad8,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide});
 for(let i=0;i<3;i++){
  const ring=new THREE.Mesh(new THREE.RingGeometry(.97,1,36),ripple);
  ring.rotation.x=-Math.PI/2;wake.add(ring)
 }
 const fin=new THREE.Mesh(new THREE.SphereGeometry(.32,12,7),M.dark);
 fin.scale.set(.63,.57,2.6);wake.add(fin);
 // Three field markers, leaning closer on a second look.
 const posts=[];
 for(const [x,z] of [[24,37],[32,45],[49,-52]]){
  const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);g.visible=false;
  farm.cube(g,farm.wood,0,1.11,0,.11,2.26,.11);
  farm.cube(g,farm.wood,0,1.69,0,1.88,.08,.09).rotation.z=.11;
  farm.cube(g,M.wood2,0,1.39,0,.61,.84,.28).rotation.z=.1;
  for(const s of [-1,1])farm.cube(g,M.wood2,s*.59,1.68,0,.66,.21,.21).rotation.z=s*-.16;
  const head=new THREE.Mesh(new THREE.SphereGeometry(.2,10,7),farm.surface('sack',0xbc9971));
  head.scale.y=1.3;head.position.y=2.09;g.add(head);
  for(const s of [-1,1])farm.cube(g,M.dark,s*.074,2.11,.18,.062,.038,.032);
  posts.push({g,x,z})
 }
 let seed,beat,next,hush,now,walk,lastNoise,protect,pressure,lastKind;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const near=(x,z)=>Math.hypot(P.pos.x-x,P.pos.z-z);
 const at=(name,x,z,gain=.2,rate=1,delay=0,h=1.6)=>fx(name,gain,{rate,delay,pos:soundAt({x,z},h)});
 const whisper=(x,z)=>{if(!caption('NICO: Lu… aquí.')||!window.tapeVoices)at('callLu',x,z,.34,.94)};
 function clear(){
  voice.visible=shadow.visible=wake.visible=false;beat=null;hush=0;
  if(protect){poseDouble(story.nico,'reset',0);protect=0}
 }
 function reset(saved=[]){
  clear();notes.clear();seen.clear();
  if(Array.isArray(saved))for(const id of saved)if(Object.hasOwn(STORY.finds,id)&&id!=='tower')notes.add(id);
  seed=crypto.getRandomValues(new Uint32Array(1))[0];next=12+random()*6;walk=pressure=0;lastNoise=-10;lastKind='';
  for(const p of posts){p.g.position.set(p.x,0,p.z);p.g.rotation.set(0,0,0);p.g.visible=false;p.watched=false;p.moved=false}
 }
 function read(id){
  if(!Object.hasOwn(STORY.finds,id)||id==='tower')return;
  notes.add(id);
  const [,,x,,z]=STORY.finds[id];
  at('static',x,z,.11,.79);
  if(!window.tapeVoices&&(id==='pumpTape'||id==='busTape'))at('callLu',x,z,.29,id==='busTape'?.91:1,.56);
  if(id==='hooks')at('clatter',x,z,.28,.58);
 }
 function watched(x,z){
  toward.set(x-camera.position.x,0,z-camera.position.z).normalize();
  return direction.dot(toward)
 }
 function fields(){
  for(const p of posts){
   const {g}=p,d=near(p.x,p.z);
   g.visible=d<32;
   if(!g.visible)continue;
   const view=watched(p.x,p.z);
   if(view>.78&&d<14)p.watched=true;
   if(p.watched&&!p.moved&&view<-.15&&d>5&&d<16){
    g.position.x+=(P.pos.x-p.x)*2.55/d;g.position.z+=(P.pos.z-p.z)*2.55/d;
    g.rotation.y=Math.atan2(P.pos.x-p.x,P.pos.z-p.z);g.rotation.z=.14;
    p.moved=true;at('grass0',p.x,p.z,.15,.62)
   }
  }
 }
 function show(x,z,action,t,still,yaw){
  voice.position.set(x,Hollow.bed(x,z),z);
  voice.rotation.y=yaw??Math.atan2(P.pos.x-x,P.pos.z-z);
  poseDouble(voice,action,t,still);voice.visible=true
 }
 function atWindow(z,a,still){
  show(-24.09,z,'window',a,still,-Math.PI/2);
  shadow.visible=true;shadow.position.set(-25.245,1.48+.34*Math.min(1,a*.68),z+.105);
  shadow.material.opacity=.87*Math.min(1,a*2,Math.max(0,(3.5-a)*4));
 }
 function begin(kind,t,x,z){
  beat={kind,t,x,z};lastKind=kind;seen.add(kind);hush=t+2.45;
  if(kind==='window'){
   at('wood1',x,z,.26,.62);at('wood0',x,z,.21,.63,.19);at('wood1',x,z,.19,.54,.86)
  }else if(kind==='roof'){
   for(let i=0;i<5;i++)at('boots'+i%3,x-3+i*1.2,z,.27,.72,.32+i*.53,4.3)
  }else if(kind==='water')at('water2',x,z,.31,.61);
  else if(kind==='rustle'){
   for(let i=0;i<5;i++)at('grass'+i%3,x,z-i*1.5,.17,.89,.26*i)
  }else if(kind==='breath')at('secondBreath',x,z,.34,.82);
  else if(kind==='cry')at('cutCry',x,z,.2,.9);
  else if(kind==='radio'){fx('static',.13,{length:.76});if(!caption('NICO: Lu, sigo abajo.')||!window.tapeVoices)at('callLu',x,z,.27,.81,.46)}
  else if(!STORY.aftervoices[kind])whisper(x,z)
 }
 function animate(t,still){
  const b=beat,a=t-b.t,{kind,x,z}=b;
  // Let the knocks, footsteps or splash happen first. Never queue a
  // location's voice for later when the player has already left.
  if(!b.answered&&STORY.aftervoices[kind]&&a>(kind==='roof'?2.65:1.24)){
   b.answered=true;caption(STORY.aftervoices[kind])
  }
  if(kind==='window'){
   atWindow(z,a,still)
  }else if(kind==='water'){
   const v=z-2.3*a;
   wake.visible=true;wake.position.set(Hollow.creek(v),-.296,v);
   fin.position.y=-.21+.12*Math.sin(a*.95);
   for(let i=0;i<3;i++)wake.children[i].scale.setScalar(.15+(a*.72+i/3)%1);
  }else if(kind==='road'||kind==='bus'||kind==='woods'){
   const s=kind==='bus'?1:-1,face=Math.atan2(P.pos.x-x,P.pos.z-z);
   if(a<1.85){
    const back=1.12*(1-a/1.85);
    show(x-back*Math.sin(face),z-back*Math.cos(face),'stalk',a*1.6/1.85,still,face)
   }else if(a<3.25)show(x,z,'contort',a-1.85,still);
   else if(a<3.9){
    const turn=s*Math.PI/2-face;
    show(x,z,'drop',a-3.25,still,face+Math.atan2(Math.sin(turn),Math.cos(turn))*THREE.MathUtils.smoothstep(a,3.25,3.9))
   }else{
    const k=a-3.9;
    show(x+s*k*3.2,z,'crawl',k,still,s*Math.PI/2);
    if(!b.scrape){at('squelch',x,z,.29,.67);b.scrape=true}
   }
   if(a>1&&watched(x,z)<-.2||near(voice.position.x,voice.position.z)<2.7)return true;
   return a>6.35
  }
  return a>3.55
 }
 function step(t,dt,stress,siege,still,chapter){
  now=t;const {x,z}=P.pos;
  direction.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
  pressure+=(stress-pressure)*Math.min(1,dt*.65);
  if(C.state==='hunt'||stress>.56||pressure>.42||P.hidden||siege||C.firstPass&&C.state==='flyby'){
   clear();next=Math.max(next,t+7);return
  }
  fields();
  // When the viewer crouches, her reflection finally stands on its own.
  if(notes.has('TV')&&!seen.has('monitor')&&P.crouch&&direction.z>.65&&near(-27,35.55)<4.7&&caption(STORY.aftervoices.monitor)){
   seen.add('monitor');next=t+12;at('static',-27,35.55,.12,.6);return
  }
  if(story.nico.visible&&chapter==='harvest'&&!seen.has('warning')){
   seen.add('warning');protect=t;if(!caption('NICO: No contestes.')||!window.tapeVoices)at('callLu',x+4,z-4,.23,.74,.62)
  }
  if(protect){
   if(t-protect>2.6||!story.nico.visible){poseDouble(story.nico,'reset',0);protect=0}
   else poseDouble(story.nico,'protect',t-protect,still)
  }
  if(beat){
   if(animate(t,still)){clear();next=t+14+random()*19}
   return
  }
  const inHouse=Math.abs(x+32)<6.9&&Math.abs(z-30)<5.9;
  if(t>3&&inHouse&&!seen.has('window')&&x>-34&&direction.x>.54){
   begin('window',t,-25,30+2.88*Math.round(Math.max(-1,Math.min(1,(z-30)/2.88))));return
  }
  if(t>5&&inHouse&&!seen.has('roof')){begin('roof',t,x,z);return}
  if(!seen.has('bus')&&Math.abs(x-19)<.8&&z>25&&z<31&&direction.z>.62){
   begin('bus',t,19,34);return
  }
  if(!seen.has('water')&&Math.abs(x+55)<6&&Math.abs(z-30)<1.5&&direction.z<-.46){
   begin('water',t,Hollow.creek(26),26);return
  }
  if(!seen.has('road')&&t>5&&Math.abs(x-roadX(z))<5&&z<59&&z>0&&direction.z<-.64){
   const v=z-17,u=roadX(v)-1;
   if(!blocked(x,z,u,v)){begin('road',t,u,v);return}
  }
  if(!seen.has('woods')&&x<-67&&z>15&&z<28&&direction.z<-.54){
   begin('woods',t,-73,12.6);return
  }
  if(P.moving&&!P.crouch)walk+=dt;
  else if(walk>1.8&&t-lastNoise>24&&t>8){
   lastNoise=t;walk=0;
   for(let i=0;i<2;i++)at('boots'+i,x-direction.x*(4-i),z-direction.z*(4-i),.18,.73,.36+i*.49)
  }else walk=0;
  if(t<next||P.busy||t<8)return;
  if(!seen.has('lead')&&chapter==='harvest'&&!notes.size){
   caption('TOMÁS: El bus al este. La caseta al oeste. Dejó una voz en cada sitio.');
   seen.add('lead');next=t+9;return
  }
  const kinds=['radio','breath','cry','rustle'].filter(k=>k!==lastKind);
  const side=random()<.5?-1:1;
  begin(kinds[Math.floor(random()*kinds.length)],t,x-direction.z*side*5-direction.x*2,z+direction.x*side*5-direction.z*2)
 }
 function lights(t,steady){
  const d=camera.position.distanceToSquared(busLight.position);
  bulb.visible=d<420;
  busLight.intensity=d<420?(steady?1.6:1.64+.12*Math.cos(t*9))*(1-d/420):0
 }
 return {step,reset,read,clear,lights,atWindow,saved:()=>[...notes],knows:()=>notes.has('pumpTape')&&notes.has('busTape'),
  get busy(){return !!beat||!!protect},
  get roadFigure(){return beat?.kind==='road'&&voice.visible?voice.position:null},
  get monitor(){return seen.has('monitor')},
  get hushed(){return !!beat&&now<hush&&beat.kind!=='roof'}}
}

// The radio exchange branches only after both recordings and the rescue.
function doubleCues({story,park,cellar,cineLamp,fx,scene,steady}){
 const n=story.nico,d=story.double;
 const knocks=()=>{for(const delay of [.15,.39,1.23])fx('wood0',.27,{delay,rate:.77})};
 function light(x,y,z){cineLamp.position.set(x,y,z);cineLamp.intensity=.86}
 function beside(){park(n,-1.72,77.25,2.95);light(-1.05,2.1,75.9);cineLamp.intensity=.39}
 function copy(t,x,z,yaw){
  const a=Math.max(0,t-2.05);
  park(d,x+Math.sin(yaw)*a*3.2,z+Math.cos(yaw)*a*3.2,yaw);
  if(t<1.4){
   poseDouble(d,'contort',t,steady());
   // Hold the gaze in the mirror, then release into the existing fall.
   const release=THREE.MathUtils.smoothstep(t,.96,1.4);
   d.head.rotation.z*=.065+.935*release
  }
  else if(t<2.05)poseDouble(d,'drop',t-1.4,steady());
  else poseDouble(d,'crawl',a,steady())
 }
 return {
  ladder:{start(){for(const delay of [0,.48,.96,1.44,1.92])fx('boots0',.21,{delay,rate:.81})}},
  farVoice:{start(){scene.fog.density=.011;park(d,-2,77,-1.98);fx('callLu',.23);light(-4,2.8,76);cineLamp.intensity=.42}},
  farDrop:{start(){scene.fog.density=.009;fx('swish',.35,{delay:1.4,rate:.48})},tick(dt,t){copy(t,-2,77,-2.47)}},
  beside:{start:beside},
  silence:{start(){beside();fx('static',.15,{length:.84})},
   tick(dt,t){poseDouble(n,'protect',t,steady())}},
  code:{start(){n.visible=false;light(-70.8,2.1,8.3);fx('static',.13);knocks();if(!window.tapeVoices)fx('callLu',.33,{delay:1.65})}},
  under:{start(){light(-73,1.8,8.7);knocks()}},
  reels:{start(){cellar.room.visible=true;light(.58,-17.92,-2.1);fx('static',.17,{length:1.9})},
   tick(dt,t){cellar.update(t,steady())}},
  rescue:{start(){park(n,-.6,-1,.15);n.position.y=cellar.room.position.y;fx('secondBreath',.28);light(.57,-17.79,-.05)},
   tick(dt,t){cellar.update(t+2.6,steady());poseDouble(n,'protect',t,steady())}},
  grin:{start(){light(-1.23,1.68,76.64);cineLamp.intensity=.58},tick(dt,t){copy(t,-2,77,2.79)}},
  mirror:{start(){light(-1,1.56,75.4);fx('cutCry',.25,{delay:.56})},tick(dt,t){copy(t+.96,-2,77,2.79)}}
 }
}
