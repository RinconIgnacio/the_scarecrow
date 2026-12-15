// The windows share a clear lane during the siege. The service passage
// behind the family pictures gives a second way out of the back room.
function buildRooms({scene,cols,farm,M,canvasTex,touch}){
 const {wood,wood2,dark,metal}=M,{trim,brass}=farm;
 const plank=(...args)=>farm.cube(scene,...args);
 const stain=farm.surface('station-peeling',0xeee0c8,1,1,.008);
 const linen=farm.surface('sack',0xded0a8,2,2,.003);
 const red=farm.surface('sack',0x9e4539,2,1,.003);
 let seed=1979;
 const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 function partition(x,z,w,d,height,material){
  cols.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,top:height});
  plank(material,x,height/2,z,w,height,d);
  const alongX=w>d;
  for(const s of [-1,1])plank(wood2,x+(alongX?s*(w/2-.1):0),height/2,z+(alongX?0:s*(d/2-.1)),.225,height,.225);
  for(const y of [.12,1.02,height-.24])plank(wood,x,y,z,w+.04,.126,d+.04);
  if(material===stain){
   plank(wood,x,.54,z,w+.02,.85,d+.02);
   for(const y of [.21,1.1])plank(trim,x,y,z,w+.07,.034,d+.07);
  }
 }
 partition(-33.25,25.33,.18,2.42,3.1,stain);
 partition(-29.06,26.54,3.44,.18,3.1,stain);
 for(const x of [-35.24,-28.76]){
  partition(x,35.3,.18,1.2,3.1,stain);
  plank(wood2,x,2.82,33.89,.22,.33,1.78);
  plank(trim,x,2.63,33.89,.26,.048,1.78);
 }
 // A hand-inked survey of the disappearances over the folding cot.
 const survey=new THREE.MeshLambertMaterial({map:canvasTex(384,256,g=>{
  g.fillStyle='#eac998';g.fillRect(0,0,384,256);
  for(let i=0;i<14;i++){
   g.strokeStyle='#99734788';g.beginPath();g.moveTo(-2,i*20);
   for(let j=1;j<10;j++)g.lineTo(j*43,i*20+rand()*22);
   g.stroke();
  }
  g.fillStyle='#44301c';g.font='bold 24px monospace';g.fillText('RUTA 9',18,35);
  const route=[[0,229],[54,210],[88,152],[156,146],[218,67],[289,62],[335,29],[384,24]];
  g.strokeStyle='#574636';g.lineWidth=5;g.beginPath();
  for(const p of route)g.lineTo(...p);
  g.stroke();
  g.strokeStyle='#93291b';g.lineWidth=6;
  for(const [x,y] of route.slice(1,6)){
   g.beginPath();g.moveTo(x-8,y-12);g.lineTo(x+9,y+14);g.moveTo(x-8,y+7);g.lineTo(x+10,y-11);g.stroke();
  }
  g.beginPath();g.arc(289,62,23,0,Math.PI*2);g.stroke();
  for(let i=0;i<4800;i++){g.fillStyle=rand()<.45?'#61300f40':'#ffffea55';g.fillRect(rand()*384,rand()*256,rand()*3,rand()*3)}
 })});
 plank(wood2,-37.91,1.68,24.19,1.34,.93,.072);
 plank(survey,-37.91,1.68,24.235,1.22,.81,.024).rotation.z=.031;
 for(const x of [-38.43,-37.39])plank(brass,x,2.03,24.26,.021,.021,.025);
 // The cot folds against the wall, clear of both the kitchen telephone and desk.
 plank(wood2,-38.73,.84,25.36,.19,1.58,2.25);
 plank(linen,-38.59,.83,25.36,.12,1.43,2.16);
 for(const z of [24.56,26.14])plank(wood,-38.5,.83,z,.055,1.44,.08);
 for(const x of [-37.4,-34.1,-28,-26.1]){
  plank(wood2,x,2.62,35.77,.085,.067,.16);
  plank(brass,x,2.53,35.69,.026,.17,.035);
 }
 // A row of photographs. One of the people has been cut from every print.
 const portraits=new THREE.MeshLambertMaterial({map:canvasTex(512,256,g=>{
  g.fillStyle='#281913';g.fillRect(0,0,512,256);
  for(let i=0;i<4;i++){
   g.save();g.translate(66+i*127,126+rand()*25);g.rotate((rand()-.5)*.19);
   g.fillStyle='#e7d5ad';g.fillRect(-56,-84,112,158);
   const sky=g.createLinearGradient(0,-78,0,54);
   sky.addColorStop(0,'#665545');sky.addColorStop(.55,'#efddb1');sky.addColorStop(1,'#6c5c4e');
   g.fillStyle=sky;g.fillRect(-49,-77,98,126);
   for(let j=0;j<3;j++){
    const x=j*30-29,y=j===2?0:-22+rand()*16;
    g.fillStyle=j===i%3?'#1a1511':'#65513b';
    g.beginPath();g.ellipse(x,y,10,14,0,0,7);g.fill();
    g.beginPath();g.moveTo(x-15,49);g.lineTo(x-12,y+17);g.lineTo(x,y+10);g.lineTo(x+12,y+17);g.lineTo(x+15,49);g.fill();
    if(j!==i%3){
     g.fillStyle='#d2b587';g.beginPath();g.ellipse(x,y+3,8,10,0,0,7);g.fill();
     g.fillStyle='#44342a';g.fillRect(x-6,y,12,2);
    }
   }
   g.fillStyle='#733124';g.fillRect(-4,-80,8,8);
   g.restore();
  }
  for(let i=0;i<5200;i++){g.fillStyle=rand()<.5?'#2c221183':'#ede9d44f';g.fillRect(rand()*512,rand()*256,2,2)}
 })});
 plank(wood,-29.06,1.8,26.672,2.15,1.11,.062);
 plank(portraits,-29.06,1.8,26.72,2.05,1.01,.036);
 // A second print beside the actual inspection spot, just north of the window frame.
 plank(portraits,-25.21,1.55,26.04,.048,.33,.65);
 // The kitchen door lintel still carries the nails and paint of a torn curtain.
 plank(wood2,-35.99,2.84,28.94,5.74,.29,.15);
 for(let i=0;i<18;i++){
  const x=-38.62+i*.31,h=.063+rand()*.18;
  plank(i%4?linen:red,x,2.7-h/2,28.94,.094+rand()*.16,h,.05).rotation.z=rand()*.33-.16;
 }
 // The clock stopped at the time stamped on the tape. Only the bob moves.
 const face=new THREE.MeshLambertMaterial({map:canvasTex(192,192,g=>{
  g.fillStyle='#3f3022';g.fillRect(0,0,192,192);
  g.translate(96,96);
  const dial=g.createRadialGradient(-14,-3,1,0,0,94);
  dial.addColorStop(0,'#efdeb3');dial.addColorStop(.89,'#be9a6c');dial.addColorStop(1,'#543117');
  g.fillStyle=dial;g.beginPath();g.arc(0,0,93,0,7);g.fill();
  g.fillStyle='#291b0b';
  for(let i=0;i<60;i++){
   g.fillRect(i%5?-1:-3,-86,i%5?2:6,i%5?6:17);
   g.rotate(Math.PI/30);
  }
  g.rotate(47*Math.PI/30);g.fillRect(-3,-77,6,93);
  g.rotate((11+47/60)*Math.PI/6-47*Math.PI/30);g.fillRect(-4,-55,8,71);
 })});
 plank(wood2,-36.82,1.73,35.76,.63,1.65,.17);
 plank(dark,-36.82,1.39,35.665,.47,.8,.036);
 plank(face,-36.82,2.16,35.632,.54,.54,.098);
 for(const y of [.93,1.85,2.49])plank(wood,-36.82,y,35.694,.72,.081,.26);
 const bob=new THREE.Group();bob.position.set(-36.82,1.84,35.601);scene.add(bob);
 farm.rod(bob,brass,[0,0,0],[0,-.63,0],.013);
 farm.rod(bob,brass,[0,-.62,-.02],[0,-.62,.02],.121,.121,20);
 // Barn. Two stalls flank the hayloft aisle. The back and front cuts
 // stay wide enough to lead a pursuit around either pen.
 partition(33.31,-13.9,.18,4.7,3.4,wood2);
 partition(31.6,-11.64,3.6,.18,3.4,wood);
 partition(39.52,-11.23,.18,5.86,3.4,wood2);
 partition(40.88,-14.07,2.9,.18,3.4,wood);
 for(const [x,z,len,side] of [[33.31,-13.9,4.7,1],[39.52,-11.23,5.86,-1]]){
  for(let i=0;i<3;i++){
   const f=z+(i-1)*(len*.5-.1);
   plank(wood,x,3.46,f,.23,2.87,.24);
   plank(wood2,x+side*.56,3.99,f,.15,1.64,.17).rotation.z=-side*.76;
   for(const y of [.38,2.17]){
    plank(metal,x+side*.127,y,f,.036,.17,.235);
    plank(brass,x+side*.15,y,f,.027,.042,.042);
   }
  }
  for(let i=0;i<9;i++)plank(wood,x,4.05,z+len*(i-4)/10,.09,1.33,.093);
  for(const y of [1.14,2.62])plank(wood,x+side*.11,y,z,.085,.17,len);
  for(const s of [-1,1])plank(wood,x+side*.112,1.88,z+s*len/4,.081,.121,Math.hypot(len/2-.18,1.43)).rotation.x=s*Math.atan2(1.43,len/2-.18);
 }
 // The farmer counted seasons by carving into an old feed-board.
 const tally=new THREE.MeshLambertMaterial({map:canvasTex(256,128,g=>{
  g.fillStyle='#543a24';g.fillRect(0,0,256,128);
  for(let i=0;i<300;i++){g.fillStyle=rand()<.5?'#31150343':'#dbbd8d2a';g.fillRect(rand()*256,rand()*128,rand()*105,.9)}
  g.lineWidth=3;g.strokeStyle='#eacca0';
  for(let i=0;i<19;i++){
   const x=19+Math.floor(i/5)*58,y=37+rand()*8;
   g.beginPath();g.moveTo(x+(i%5===4?0:i%5*11),i%5===4?77:y);g.lineTo(x+(i%5===4?41:i%5*11-4),i%5===4?54:y+43+rand()*13);g.stroke();
  }
 })});
 plank(tally,40.87,1.81,-13.94,1.28,.64,.09).rotation.z=.059;
 // Empty canvas drying bags. Pleats taper into the tied neck and catch
 // the light like shoulders. Wind travels down the rail.
 const bags=new THREE.Group();scene.add(bags);
 const hanging=[];
 plank(wood,31.54,3.39,-11.23,3.76,.17,.16);
 for(const x of [29.93,33.15])plank(metal,x,3.36,-11.41,.095,.22,.56);
 for(let i=0;i<3;i++){
  const hook=new THREE.Group();hook.position.set(30.32+1.2*i,3.33,-11.23);bags.add(hook);
  const drop=[.64,.44,.73][i];
  farm.rod(hook,metal,[0,0,0],[0,-drop,0],.015);
  const geo=new THREE.CylinderGeometry(.25,.3,1.8,touch?16:32,12,true);
  const v=geo.attributes.position;
  for(let j=0;j<v.count;j++){
   const x=v.getX(j),z=v.getZ(j),a=Math.atan2(x,z),b=(.9-v.getY(j))/1.8;
   const r=(.89+.16*Math.sin(a*9+2*b)+.07*Math.sin(5*a-4*b))*(b<.1?.24:b<.2?.72:1);
   v.setXYZ(j,x*r+.041*Math.sin(5*b),v.getY(j)+(b>.95?.13*Math.sin(a*4):0),z*r*.41);
  }
  geo.computeVertexNormals();
  const wrap=new THREE.Mesh(geo,i===1?red:linen);wrap.position.y=-drop-.9;wrap.castShadow=wrap.receiveShadow=true;hook.add(wrap);
  farm.rod(hook,wood2,[0,-drop-.16,0],[0,-drop-.21,0],.078);
  hanging.push(hook);
 }
 const bulb=new THREE.MeshBasicMaterial({color:0xffb45d});
 for(const [x,z,y] of [[31.51,-11.93,2.49],[-36.1,35.51,2.32]]){
  const wall=z<0?-11.73:35.85;
  plank(metal,x,y+.29,(z+wall)/2,.09,.065,wall-z+.08);
  plank(metal,x,y+.22,z,.11,.23,.13);
  plank(bulb,x,y+.06,z,.093,.14,.093);
  farm.halo(scene,x,y+.02,z,.94,0xff9d49,.61);
 }
 let struck=-10,armed=true;
 return (t,eye,steady,playing,emit)=>{
  bob.visible=Math.abs(eye.x+37)<18&&Math.abs(eye.z-35)<17;
  if(bob.visible)bob.rotation.z=steady?0:.148*Math.sin(t*3.93);
  bags.visible=Math.abs(eye.x-31)<20&&Math.abs(eye.z+11)<20;
  if(!bags.visible||t<struck)armed=true;
  if(!bags.visible)return;
  if(playing&&armed&&Math.hypot(eye.x-31.52,eye.z+11.23)<5.8){
   struck=t;armed=false;
   emit('clatter',.3,31.52,-11.23,.65,0)
  }
  const age=t-struck;
  const jerk=age>=0&&age<3?.33*Math.sin(age*7)*Math.exp(-age*1.6):0;
  for(let i=0;i<hanging.length;i++){
   const hook=hanging[i];
   const u=t-i*.24,wind=.18+.82*Math.pow(Math.max(0,Math.sin(u*.46)),7);
   hook.rotation.z=steady?0:wind*.118*Math.sin(2.1*u)+(i===1?jerk:0);
   hook.rotation.y=steady?0:wind*.37*Math.sin(1.67*u);
  }
 };
}
