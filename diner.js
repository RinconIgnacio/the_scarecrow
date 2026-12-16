// Last Light. The glass front faces +Z. The forecourt is scenery, seen from the
// booths and the arrival shot. The only way out is the chapter's front door.
function buildDiner(ctx){
 const {scene,touch,canvasTex,surface,model,rod,halo}=ctx,pi=Math.PI;
 const group=new THREE.Group();group.name='Last Light';group.visible=false;scene.add(group);
 const cols=[],fixtures=new Map(),lights=[];
 const col=(x0,x1,z0,z1,top)=>cols.push({x0,x1,z0,z1,low:!!top,top});
 const finish=(color,shine=22,specular=0x232222)=>new THREE.MeshPhongMaterial({color,shininess:shine,specular});
 const lit=color=>new THREE.MeshBasicMaterial({color});
 const nickel=finish(0x848e8d,62,0x777974),enamel=finish(0x235558),ruby=finish(0x91261f);
 const rubber=finish(0x181719),cream=finish(0xdbc7a0),aged=surface('boards',0x966543,5,1);
 const coral=lit(0xff4e41),ice=lit(0x94eeff),tube=lit(0xffe5af);
 const booths=[-2.57,0,2.57],time={value:0};
 // The many strips of trim, louvers and mullions share one draw per finish.
 function trim(mat,x,y,z,w,h,d){
  if(!fixtures.has(mat))fixtures.set(mat,[]);
  fixtures.get(mat).push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
 }
 function pane(mat,x,y,z,w,h,yaw=0,tilt=0){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  m.position.set(x,y,z);m.rotation.set(tilt,yaw,0,'YXZ');group.add(m);return m;
 }
 function light(color,intensity,distance,x,y,z){
  const l=new THREE.PointLight(color,intensity,distance,1.65);
  l.position.set(x,y,z);lights.push(l);group.add(l);
 }
 const bounds={x0:-3.47,x1:3.47,z0:-4.93,z1:4.93};
 col(-3.69,-3.47,-5.1,5.1);col(3.47,3.69,-5.1,5.1);
 col(-3.69,3.69,-5.1,-4.93);col(-3.69,3.69,4.93,5.1);
 col(-3.47,-1.79,-3.79,3.79,1.27);
 col(.84,3.47,-3.74,3.74,1.1);
 col(2.75,3.47,-3.97,3.97,1.6);
 col(-.23,.73,-4.94,-4.27,2.16);
 col(-1.61,-1.14,-.79,-.43,1.78); // Nico stands at the end of the middle booth.
 let receiver;
 model('diner',root=>{
  receiver=root.getObjectByName('diner_receiver');
  root.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material=o.material.clone();
   // props.model keeps the atlas and vertex paint. Match the farm's unencoded scans.
   m.map.encoding=THREE.LinearEncoding;m.map.anisotropy=4;
   m.shininess=48;m.specular.setHex(0x44403b);
   if(o.name==='diner_fuel')m.emissive.setHex(0x10242b);
  });
  group.add(root);
 });

 // Floor, tiled service wall and nicotine-stained acoustic ceiling.
 const floor=surface('station-checker',0xeedbc3,4,6,.003);
 floor.shininess=55;floor.specular.setHex(0x484139);
 pane(floor,0,0,0,7.32,10.25,0,-pi/2).receiveShadow=true;
 const wall=surface('station-dirtytile',0xc8c4ae,4,1.3,.002);
 trim(wall,0,1.547,-5.035,7.26,3.096,.21);
 trim(wall,3.573,1.547,0,.21,3.096,10.09);
 const ceiling=finish(0xdec8a2);
 ceiling.map=canvasTex(128,128,(g,w,h)=>{
  g.fillStyle='#dcd5bd';g.fillRect(0,0,w,h);
  g.fillStyle='#827568';g.fillRect(0,0,2,h);g.fillRect(0,0,w,2);
  g.fillStyle='rgba(76,53,24,.21)';
  for(let i=0;i<1400;i++)g.fillRect(Math.random()*w,Math.random()*h,1,1);
 },6);ceiling.map.repeat.y=10;
 trim(ceiling,0,3.17,0,7.6,.17,10.64);
 for(const [m,y,h] of [[rubber,.089,.176],[enamel,.557,.777],[nickel,.994,.126],[ruby,1.077,.06],[enamel,2.867,.43],[nickel,2.643,.085]]){
  trim(m,0,y,-4.914,7,h,.065);trim(m,3.45,y,0,.066,h,9.89);
 }
 for(const [m,y,h] of [[enamel,.398,.796],[nickel,.809,.049],[enamel,2.911,.458],[nickel,2.695,.076]]){
  trim(m,-3.567,y,0,.197,h,10.12);
  for(const s of [-1,1])trim(m,s*2.23,y,5.04,2.8,h,.217);
 }
 for(let i=0;i<7;i++){
  trim(nickel,-3.671,.096+i*.101,0,.023,.02,10.031);
  for(const s of [-1,1])trim(nickel,s*2.232,.096+i*.101,5.15,2.79,.02,.021);
 }
 for(let i=-4;i<=4;i++){
  trim(nickel,-3.536,1.753,i*1.238,.137,1.851,.068);
  trim(rubber,-3.488,1.753,i*1.238,.048,1.855,.026);
 }
 for(const s of [-1,1]){
  for(const x of [.843,2.201,3.546])trim(nickel,s*x,1.69,5.01,.078,2.07,.172);
  trim(aged,s*2.228,.823,4.919,2.756,.06,.242);
  trim(nickel,s*.819,1.312,4.936,.09,2.625,.162);
  trim(nickel,s*.395,.279,4.959,.789,.55,.11);
  trim(nickel,s*.395,1.068,4.947,.785,.08,.166);
  trim(rubber,s*.395,1.069,4.862,.663,.028,.056);
  trim(nickel,s*.044,1.54,4.949,.069,2.095,.147);
 }
 trim(nickel,0,2.58,4.979,1.669,.183,.187);
 trim(rubber,0,2.864,4.994,1.68,.413,.173);
 trim(aged,-3.432,.827,0,.214,.052,9.898);
 trim(nickel,-3.524,2.407,0,.125,.048,9.89);
 trim(nickel,0,2.421,5.01,7.1,.067,.098);
 // A half-drawn blind above the seats, with worn cotton pull cords.
 for(let i=0;i<6;i++)trim(cream,-3.412,2.613-i*.052,0,.084,.022,9.817);
 for(const z of [-4.5,-1.3,1.3,4.5])trim(cream,-3.39,2.48,z,.012,.353,.009);
 for(const z of booths){
  rod(group,tube,[-2.62,2.049,z],[-2.62,2.074,z],.209,.233,24).castShadow=false;
  halo(group,-2.62,2.034,z,1.65,0xffaf4d,.45);
  trim(nickel,1.512,2.927,z,.44,.088,1.99);
  for(const x of [1.407,1.617])trim(tube,x,2.871,z,.077,.047,1.866);
 }
 for(const [m,y] of [[coral,2.86],[ice,3.019]]){
  trim(m,-3.435,y,0,.017,.024,9.86);
  trim(m,-3.718,y,0,.031,.038,10.19);
  trim(m,0,y,5.198,7.47,.037,.024);
 }
 light(0xffc887,touch?2.1:1.6,touch?8.6:6.5,-.973,2.238,.448);
 light(0xffd4a4,touch?1.77:1.35,5.8,.442,2.486,-3.515);
 if(!touch){
  light(0xffddb8,1.35,6.1,1.445,2.497,2.667);
  light(0xff593c,.93,3.62,-2.598,2.143,-2.503);
  light(0xfe744d,.925,4.275,-2.234,2.317,2.829);
  light(0x94e2ff,2.8,10.3,-9.612,3.658,2.56);
  light(0xff8450,2.21,7.05,-.43,2.986,6.339);
 }
 // Paint contact shadows once, including the foot bolts of each stool.
 const shade=canvasTex(256,512,(g,w,h)=>{
  g.scale(w/7,h/10);g.translate(3.5,5);
  const pool=(x,z,sx,sz,a)=>{
   g.save();g.translate(x,z);g.scale(sx,sz);
   const r=g.createRadialGradient(0,0,0,0,0,1);
   r.addColorStop(0,'rgba(23,12,7,'+a+')');r.addColorStop(1,'rgba(24,13,8,0)');
   g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();
  };
  for(let i=-3;i<=3;i++){pool(1.052,i*1.04,.44,.37,.85);pool(1.83,i*1.04,1.119,1.84,.71)}
  for(const z of booths)for(const s of [-1,1])pool(-2.635,z+s*.86,1.665,.783,.92);
  for(const x of [-3.42,3.42])pool(x,0,.81,11,.87);
  pool(.31,-4.89,3.48,.675,.78);pool(-1.37,-.61,.511,.374,.65);
 });
 pane(new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.004,0,7,10,0,-pi/2);

 // A coffee ring and the shadows of the two cups and the recorder.
 const table=canvasTex(touch?256:512,touch?128:256,(g,w,h)=>{
  g.scale(w/1.54,h/.817);g.translate(2.62,.4085);
  g.strokeStyle='rgba(104,47,23,.23)';g.lineWidth=.003;
  g.beginPath();g.arc(-2.235,.173,.069,.32,6.15);g.stroke();
  for(const [x,z] of [[-1.99,.24],[-2.77,-.194],[-1.993,-.036]]){
   const shade=g.createRadialGradient(x,z,.035,x,z,.138);
   shade.addColorStop(0,'rgba(33,12,3,.58)');shade.addColorStop(1,'rgba(25,14,5,0)');
   g.fillStyle=shade;g.fillRect(x-.14,z-.14,.28,.28);
  }
 });
 pane(new THREE.MeshBasicMaterial({map:table,transparent:true,depthWrite:false}),-2.62,.8,0,1.54,.817,0,-pi/2);

 // Localized enamel, printed and painted signs. Last Light is the name on the building.
 function sign(x,y,z,w,h,yaw,draw,lit=true){
  const paint=(g,W,H)=>{
   g.clearRect(0,0,W,H);g.save();g.scale(W,H);
   const text=(s,a,b,size,c,style='bold',face='Arial',max=.93)=>{
    g.save();g.scale(1/W,1/H);g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;
    g.font=style+' '+Math.round(size*H)+'px '+face;g.fillText(s,a*W,b*H,max*W);g.restore();
   };
   draw(g,text,language.current==='en');g.restore();
  };
  const px=touch?256:448;
  const map=canvasTex(Math.max(128,Math.min(1024,Math.round(px*w))),Math.max(128,Math.min(512,Math.round(px*h))),paint);
  map.anisotropy=4;
  document.addEventListener('localechange',()=>{const c=map.image;paint(c.getContext('2d'),c.width,c.height);map.needsUpdate=true});
  return pane(lit?new THREE.MeshBasicMaterial({map,transparent:true}):new THREE.MeshPhongMaterial({map,transparent:true}),x,y,z,w,h,yaw);
 }
 const brand=(g,text)=>{
  g.fillStyle='#101e21';g.fillRect(0,0,1,1);
  g.shadowColor='#e52929';g.shadowBlur=19;
  for(let n=0;n<3;n++)text('Last Light',.5,.373,.56,'#ff6b53','italic bold','Georgia,serif');
  g.shadowBlur=3;text('Last Light',.5,.373,.56,'#ffdcbf','italic bold','Georgia,serif');
  g.shadowColor='#0ff7ff';g.shadowBlur=9;
  text('D  I  N  E  R',.5,.805,.201,'#affaff');
  for(const x of [.049,.795]){g.fillStyle='#8adade';g.fillRect(x,.801,.156,.015)}
 };
 trim(aged,-1.826,2.003,-4.827,2.791,1.162,.069);
 sign(-1.826,2.003,-4.785,2.728,1.109,0,brand);
 trim(enamel,0,3.865,5.118,4.605,1.634,.187);
 sign(0,3.865,5.217,4.51,1.557,0,brand);
 for(const x of [-1.472,1.472])trim(rubber,x,3.87,4.969,.117,1.657,.156);
 const phoneSign=sign(.25,2.04,-4.373,.841,.181,0,(g,text,en)=>{
  g.fillStyle='#135076';g.fillRect(0,0,1,1);
  text(en?'P H O N E':'TELÉFONO',.5,.52,.742,'#c6f7ff');
 });
 phoneSign.name='diner_phone_sign';
 sign(.297,1.624,-4.617,.206,.122,0,(g,text,en)=>{
  g.fillStyle='#efe3c8';g.fillRect(0,0,1,1);
  text(en?'LOCAL CALLS':'LLAMADA LOCAL',.5,.219,.222,'#101713');
  text('25 ¢',.5,.542,.365,'#901b0b');
  text('555–0137',.5,.848,.192,'#183333');
 },false);
 sign(.297,1.432,-4.575,.138,.16,0,(g,t)=>{
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
   t('123456789*0#'[i*3+j],(j+.5)/3,(i+.5)/4,.132,'#0b0f12');
 },false);
 const lamp=lit(0x642211);
 trim(lamp,.25,1.907,-4.468,.406,.012,.108);
 const ringGlow=halo(group,.25,1.895,-4.379,.74,0xff7c26,.61);
 sign(0,2.825,4.9,1.183,.328,pi,(g,t,en)=>{
  g.fillStyle='#67140f';g.fillRect(0,0,1,1);g.shadowColor='#ff3017';g.shadowBlur=8;
  t(en?'E X I T':'SALIDA',.5,.52,.792,'#ffe1b1');
 });
 sign(2.227,2.036,4.898,1.584,.635,pi,(g,t,en)=>{
  g.fillStyle='#121919';g.fillRect(0,0,1,1);
  g.strokeStyle='#59f9f7';g.shadowColor='#44ffff';g.shadowBlur=9;g.lineWidth=.023;
  g.beginPath();g.ellipse(.5,.5,.466,.446,0,0,2*pi);g.stroke();
  g.shadowColor='#ff3438';g.shadowBlur=13;t(en?'OPEN':'ABIERTO',.5,.526,.513,'#ff7660','italic bold');
 });
 for(const x of [1.666,2.797])trim(rubber,x,2.505,4.924,.008,.335,.008);
 // Specials board and the county notices beside the phone.
 trim(aged,2.123,1.94,-4.819,2.232,1.27,.068);
 sign(2.123,1.94,-4.776,2.142,1.174,0,(g,t,en)=>{
  g.fillStyle='#1c2824';g.fillRect(0,0,1,1);
  t(en?'Tonight’s specials':'Especiales de hoy',.5,.154,.155,'#f1b76a','italic bold','Georgia');
  const dishes=en?['Pot roast','Apple pie','Hot coffee','Milkshake']:['Carne asada','Tarta de manzana','Café caliente','Malteada'];
  dishes.forEach((s,i)=>{
   const y=.359+i*.158;
   t(s,.35,y,.097,'#eedfc1','italic','Georgia',.56);t(['4.95','1.50','0.75','1.95'][i],.803,y,.089,'#eedfc1');
   g.fillStyle='#9c9274';g.fillRect(.067,y+.078,.864,.002);
  });
 },false);
 trim(aged,-1.128,1.097,-4.843,1.076,.689,.109);
 for(const [x,y,a,first] of [[-1.334,1.054,.083,true],[-.855,1.139,-.063,false]]){
  const flyer=sign(x,y,-4.782,.424,.539,0,(g,t,en)=>{
   g.fillStyle=first?'#e5bb72':'#eee1bf';g.fillRect(0,0,1,1);
   t(first?(en?'COUNTY FAIR':'FERIA LOCAL'):(en?'HARVEST':'COSECHA'),.5,.215,.145,'#67331e');
   g.fillStyle='#bd6238';g.beginPath();g.arc(.5,.459,.191,0,pi*2);g.fill();
   for(let i=0;i<8;i++){g.fillStyle='#24211b';g.fillRect(.077+i*.108,.51-i%3*.027,.044,.118)}
   t(first?(en?'ROUTE 9':'RUTA 9'):'1979',.5,.761,.146,'#431f14');
   for(let i=0;i<4;i++)g.fillRect(.151,.857+i*.024,.694,.008);
  },false);flyer.rotation.z=a;
  rod(group,ruby,[x,y+.217,-4.801],[x,y+.217,-4.767],.012,.014,8);

 }

 // Droplets have two layers. The small beads stay put, the long trails slip
 // down the pane. A mirrored pendant's glint follows the eye past each booth.
 const beads=canvasTex(512,512,(g,w,h)=>{
  for(let i=0;i<2400;i++){
   const x=Math.random()*w,y=Math.random()*h,r=.28+Math.random()*1.4;
   g.fillStyle='rgba(70,111,135,.33)';g.beginPath();g.ellipse(x,y,r,r*1.58,0,0,2*pi);g.fill();
   g.fillStyle='rgba(255,255,255,.77)';g.fillRect(x-r*.4,y+r,r,.82*r);
  }
 },1);
 const trails=canvasTex(256,512,(g,w,h)=>{
  for(let i=0;i<44;i++){
   const x=Math.random()*w,y=Math.random()*h;
   const fall=g.createLinearGradient(0,y-111,0,y);
   fall.addColorStop(0,'rgba(108,157,194,0)');fall.addColorStop(.96,'rgba(117,155,189,.43)');fall.addColorStop(1,'rgba(178,203,217,.83)');
   g.strokeStyle=fall;g.lineWidth=.3+Math.random()*1.24;g.beginPath();
   g.moveTo(x-2,y-111);g.bezierCurveTo(x+3,y-66,x-2,y-39,x,y);g.stroke();
   g.fillStyle='#bcd3d9';g.fillRect(x-1,y,2,3);
  }
 },1);
 const glass=new THREE.ShaderMaterial({
  transparent:true,side:THREE.DoubleSide,depthWrite:false,
  uniforms:{time,beads:{value:beads},trails:{value:trails}},
  vertexShader:`varying vec3 p;varying vec2 vUv;
   void main(){p=(modelMatrix*vec4(position,1.)).xyz;vUv=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;varying vec2 vUv;uniform sampler2D beads,trails;uniform float time;
   void main(){
    bool side=p.x< -3.47;
    vec2 q=vec2(side?p.z:p.x,p.y);
    vec4 speck=texture2D(beads,q*.82);
    vec4 drip=texture2D(trails,q*vec2(.98,.61)+vec2(.0,time*.125));
    vec4 slide=texture2D(trails,q*vec2(-.71,.46)+vec2(.35,time*.045));
    float drop=speck.a*.62+drip.a*.61+slide.a*.39;
    vec3 eye=normalize(p-cameraPosition);
    float edge=pow(1.-abs(side?eye.x:eye.z),3.);
    float haze=.08+.13*pow(abs(vUv.y*2.-1.),4.)+.16*edge;
    vec3 tint=vec3(.07,.17,.22)*haze+drop*vec3(.25,.34,.39);
    if(side&&cameraPosition.x> -3.47){
     vec2 lamp=p.zy+eye.zy*(.9/max(.04,-eye.x));
     float d=length(vec2(mod(lamp.x+1.285,2.57)-1.285,lamp.y-2.09));
     tint+=vec3(1.,.52,.2)*(.085*exp(-4.*d)+.077*(1.-smoothstep(.14,.21,d)));
    }
    gl_FragColor=vec4(tint/(haze+drop+.0001),min(.82,haze+drop));
   }`
 });
 pane(glass,-3.535,1.75,0,9.92,1.89,pi/2);
 pane(glass,0,1.61,5.019,7.071,2.128);
 const dome=ctx.sky&&new THREE.Mesh(ctx.sky.geometry,ctx.sky.material);
 if(dome)group.add(dome);
 const lot=surface('soil',0x363e43,16,16);
 lot.shininess=63;lot.specular.setHex(0x62717c);
 pane(lot,0,-.094,0,84,84,0,-pi/2).receiveShadow=true;
 trim(nickel,0,-.036,0,7.45,.063,10.557);
 for(const z of [-.4,6.8]){
  for(const s of [-1,1]){
   const x=-10.6+s*1.96;
   trim(ice,x,3.918,z,.236,.068,2.21);halo(group,x,3.871,z,2.823,0x92ebff,.51);
  }
  for(const a of [-1.611,1.611])rod(group,ruby,[-9.925,-.071,z+a],[-9.925,.766,z+a],.076);
  for(const a of [-.942,.942])sign(-10.186,1.58,z+a,.549,.408,pi/2,(g,t,en)=>{
   g.fillStyle='#292e2f';g.fillRect(0,0,1,1);
   for(let i=0;i<2;i++){
    g.fillStyle='#ccbf99';g.fillRect(.18,.159+i*.389,.64,.27);
    t(i?'0 0 0.0':'0 0.0 0',.5,.309+i*.389,.223,'#222');
   }
   t(en?'GALLONS':'GALONES',.5,.914,.104,'#e1dfca');
  },false);

 }
 trim(coral,-7.384,4.026,3.2,.092,.056,11.87);
 trim(ice,-7.394,4.262,3.2,.079,.029,11.87);
 // A steel visor with two pools of light over the wet entry.
 trim(enamel,0,2.692,5.72,2.646,.089,1.343);
 trim(nickel,0,2.712,6.39,2.696,.116,.052);
 trim(coral,0,2.704,6.426,2.598,.028,.022);
 for(const x of [-.936,.936]){
  rod(group,nickel,[x,3.286,5.077],[x,2.764,6.27],.018);
  rod(group,tube,[x,2.621,5.99],[x,2.66,5.99],.111,.136,16).castShadow=false;
  halo(group,x,2.584,5.99,1.282,0xff9335,.49);
  trim(nickel,x*.27,1.113,5.171,.04,.552,.035);
  for(const y of [.86,1.36])trim(nickel,x*.27,y,5.113,.035,.042,.103);
 }
 const curb=surface('stone',0x7c7770,2,1);
 trim(curb,0,-.069,5.745,7.461,.131,1.107);
 for(let i=-2;i<=3;i++){
  const x=-7+(i+.5)*2.62;
  if(Math.abs(x)>.98)trim(curb,x,-.004,6.797,1.672,.142,.186);
 }
 const asphalt=finish(0x181b20);
 trim(asphalt,-17.4,-.087,0,6.6,.018,84);
 for(let z=-33;z<35;z+=5.8)trim(cream,-17.4,-.069,z,.116,.012,2.47);
 for(let x=-7;x<10;x+=2.62)trim(cream,x,-.084,8.704,.078,.009,4.186);
 const post=finish(0x241e16);
 for(const z of [-12,4,20]){
  trim(post,-21,3.33,z,.208,6.902,.208);trim(post,-21,6.167,z,2.263,.147,.143);
  for(const x of [-21.883,-20.117])trim(post,x,6.307,z,.072,.235,.072);
 }
 for(const x of [-21.883,-20.117])for(const z of [-12,4]){
  const path=[];for(let j=0;j<=8;j++)path.push(new THREE.Vector3(x,6.429-.66*Math.sin(j*pi/8),z+j*2));
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path),new THREE.LineBasicMaterial({color:0x090809})));
 }
 // Break the distant horizon with a single tree line texture.
 const woods=new THREE.MeshBasicMaterial({alphaTest:.46,map:canvasTex(touch?512:1024,192,(g,w,h)=>{
  for(let n=0;n<90;n++){
   const x=Math.random()*w,height=h*(.18+Math.random()*.78),r=w*(.008+Math.random()*.012);
   g.fillStyle=n<34?'#101c21':'#060d12';g.fillRect(x-r*.088,h-height,r*.18,height);
   for(let i=0;i<46;i++){
    const side=i%2?1:-1,y=h-height+i*height*.017;
    const b=side*r*(i/52+.21)*(.52+Math.random()*.61);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+b,y+height*.166);
    g.lineTo(x,y+height*.127);g.fill();
   }
  }
 })});
 pane(woods,0,4.11,-16,56,8.54);pane(woods,0,4.11,26,56,8.54,pi);
 pane(woods,16,4.11,2,56,8.54,-pi/2);pane(woods,-25,4.11,2,56,8.54,pi/2);
 for(let z=-10;z<=18;z+=3.5)trim(post,-14.015,.278,z,.116,.75,.131);
 trim(nickel,-14.015,.489,4,.084,.197,28.7);
 // Roadside pylon over the pumps.
 trim(nickel,-14.462,3.926,11.492,.231,8.097,.231);
 trim(enamel,-14.44,6.417,11.49,.36,2.121,5.017);
 sign(-14.245,6.417,11.49,4.933,2.046,pi/2,brand);
 trim(coral,-14.22,5.25,11.49,.047,.066,4.815);
 trim(enamel,-14.433,4.617,11.49,.266,.893,3.695);
 sign(-14.282,4.617,11.49,3.606,.861,pi/2,(g,t,en)=>{
  g.fillStyle='#682125';g.fillRect(0,0,1,1);
  t(en?'GAS   •   24 H':'GASOLINA   •   24 H',.5,.546,.623,'#ffdf96');
 });
 // The low-frequency reflections are projected to the height of the canopy
 // and the fascia. Small moving ripples break them up without a mirror pass.
 const wet=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time,grain:{value:lot.map}},
  vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 p;uniform float time;uniform sampler2D grain;
   void main(){
    vec2 grit=texture2D(grain,p.xz*.273).rg;
    vec2 ripple=texture2D(grain,p.xz*.093+vec2(.0,time*.018)).rb;
    vec3 view=normalize(p-cameraPosition);
    vec3 ray=reflect(view,normalize(vec3(.114*(ripple.x-.45),1.,.18*(grit.x-.45))));
    vec2 slope=ray.xz/max(.02,ray.y);
    vec2 lamp=p.xz+4.*slope;
    vec2 d=abs(abs(lamp-vec2(-10.6,3.2))-vec2(1.96,3.6));
    float bar=1.-smoothstep(.11,.7,length(vec2(d.x,max(.0,d.y-1.12))));
    float rim=(1.-smoothstep(.08,.55,abs(lamp.x+7.4)))*(1.-smoothstep(5.8,6.2,abs(lamp.y-3.2)));
    vec2 front=p.xz+3.*slope;
    float name=(1.-smoothstep(.18,1.18,abs(front.y-5.2)))*(1.-smoothstep(3.3,3.8,abs(front.x)));
    float side=(1.-smoothstep(.08,.7,abs(front.x+3.72)))*(1.-smoothstep(4.8,5.2,abs(front.y)));
    vec3 gloss=bar*vec3(.48,.79,.95)+(name+rim+side)*vec3(.85,.139,.084);
    vec2 window=p.xz+1.8*slope;
    float warmth=(1.-smoothstep(1.1,3.4,abs(window.y-5.2)))*(1.-smoothstep(3.31,4.56,abs(window.x)));
    float blue=(1.-smoothstep(2.6,4.4,abs(lamp.x+10.6)))*(1.-smoothstep(5.8,6.9,abs(lamp.y-3.2)));
    gloss+=warmth*vec3(.234,.123,.057)+blue*vec3(.07,.123,.166);
    gl_FragColor=vec4(gloss,.25+.68*grit.x);
   }`
 });
 pane(wet,0,-.075,0,30,34,0,-pi/2);
 // Rain has no vertices inside the diner or under the gas canopy.
 const drops=[],tips=[];
 for(let i=0;i<(touch?470:1150);i++){
  const x=Math.random()*29-17,z=Math.random()*27-10,y=Math.random()*9;
  if(Math.abs(x)<4.2&&Math.abs(z)<5.68||Math.abs(x+10.6)<3.651&&Math.abs(z-3.2)<6.421)continue;
  drops.push(x,y,z,x+.036,y,z);tips.push(0,1);
 }
 const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.Float32BufferAttribute(drops,3));
 rainGeo.setAttribute('tip',new THREE.Float32BufferAttribute(tips,1));
 const rain=new THREE.LineSegments(rainGeo,new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time},blending:THREE.AdditiveBlending,
  vertexShader:`attribute float tip;uniform float time;varying float alpha;void main(){
   vec3 p=position;
   p.y=mod(position.y-time*8.7,9.)+.223*tip;
   alpha=.21*(1.-smoothstep(.0,19.,length(cameraPosition-p)));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.58,.78,.94,alpha);}`
 }));
 group.add(rain);
 // Soft steam coming off the two fresh cups. Steam stays in local coordinates.
 const steamMap=canvasTex(64,64,g=>{
  const a=g.createRadialGradient(32,32,0,32,32,32);
  a.addColorStop(0,'rgba(255,250,235,.8)');a.addColorStop(1,'rgba(230,215,210,0)');
  g.fillStyle=a;g.fillRect(0,0,64,64);
 });
 const steam=[];
 for(const [x,z] of [[-1.99,.24],[-2.77,-.194]])for(let i=0;i<4;i++){
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:steamMap,depthWrite:false,transparent:true}));
  group.add(sprite);steam.push({sprite,x,z,phase:i*.25});
 }
 const unit=new THREE.BoxGeometry(1,1,1);
 for(const [mat,instances] of fixtures){
  const m=new THREE.InstancedMesh(unit,mat,instances.length);
  instances.forEach((v,i)=>m.setMatrixAt(i,v));
  m.castShadow=m.receiveShadow=!mat.isMeshBasicMaterial;group.add(m);
 }
 let ringing=false,age=0;
 function setRinging(on){
  if(ringing!==!!on)age=0;
  ringing=!!on;lamp.color.setHex(ringing?0xffb338:0x642211);ringGlow.visible=ringing;
  if(receiver&&!ringing)receiver.rotation.z=0;
 }
 function reset(){age=0;setRinging(false)}
 reset();
 return {
  id:'diner',group,cols,bounds,lights,interior:true,
  ambient:{color:0xaabcc8,intensity:.58},fog:{color:0x192933,density:.043},
  spawns:{start:{x:0,z:3.85,yaw:.24}},
  points:{booth:{x:-1,z:.35,r:1.45},phone:{x:.2,z:-3.7,r:1.5},exit:{x:0,z:4.2,r:1.5}},
  items:[],hides:[],creature:{spawn:{x:0,z:0},flight:false},
  ceilingAt(){return 3.085},surfaceAt(){return 'stone'},
  setRinging,reset,
  update(dt,t,eye){
   time.value=t;if(dome)dome.position.copy(eye);
   if(ringing){
    age+=dt;const pulse=Math.max(0,Math.sin(age*pi*1.57));
    if(receiver)receiver.rotation.z=.022*pulse*Math.sin(age*72);
    ringGlow.material.opacity=.14+.54*pulse;
   }
   for(const {sprite,x,z,phase} of steam){
    const a=(phase+t*.62)%1;
    sprite.position.set(x+.031*Math.sin(t*3+a*5),.897+.246*a,z+.009*Math.cos(t*2+a*7));
    sprite.scale.set(.052+.082*a,.113+.106*a,1);sprite.material.opacity=.155*Math.sin(pi*a);
   }
  }
 };
}
