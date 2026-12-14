// Chapters 6 and 7: the sheriff's station on a wet main street at night, an adobe church with
// a bell tower across the road, and the generator shed in the back alley. See ZONES.md.
// Plan (x east, z south; the street runs along x): station x -12..12, z -26..-8; street z -8..8.6;
// church and shops z > 8.6; back alley z -36..-26 reached by the station's back door or the side passage.
function buildStation(ctx){
 const {scene,touch,canvasTex,surface,model,cube,rod,halo,M}=ctx,pi=Math.PI;
 const group=new THREE.Group();group.visible=false;scene.add(group);
 // Everything in S is static and merged into one mesh per material at the end.
 const S=new THREE.Group();group.add(S);
 const cols=[],lights=[],items=[],marks=[],hides=[];
 const col=(x0,x1,z0,z1,o)=>cols.push(Object.assign({x0,x1,z0,z1},o));
 const B=(mat,x0,x1,y0,y1,z0,z1,p=S)=>cube(p,mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0);
 const solid=(mat,x0,x1,y0,y1,z0,z1,o={})=>{col(x0,x1,z0,z1,o);return B(mat,x0,x1,y0,y1,z0,z1)};
 const low=(mat,x0,x1,y0,y1,z0,z1)=>solid(mat,x0,x1,y0,y1,z0,z1,{low:1,top:y1});
 const px=touch?128:256;
 // ---------- materials ----------
 // Merged geometry gets UVs from world position, so `tile` is metres per texture repeat.
 const tiled=(m,tile)=>{m.userData.tile=tile;return m};
 const scan=(name,color,tile,shine=9,spec=0x181818)=>{const m=tiled(surface(name,color,1,1),tile);m.shininess=shine;m.specular=new THREE.Color(spec);return m};
 const phong=(color,shininess=20,specular=0x222222,extra)=>new THREE.MeshPhongMaterial(Object.assign({color,shininess,specular},extra));
 const matte=color=>phong(color,4,0x0a0a0a);// per-pixel: Lambert lights per vertex and big boxes go black
 const glow=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15});
 const noise=(g,w,h,n,a,dark=true)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${dark?'0,0,0':'255,255,255'},${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3)}};
 const asphalt=scan('soil',0x34373a,3,70,0x5c5c5c),walk=scan('soil',0x6f6c66,1.6,34,0x3a3a3a),curb=scan('stone',0x8e887e,1.4);
 const plaster=scan('soil',0xcdc4b0,2.4),stoneBase=scan('stone',0x958d80,1.6);
 const adobe=scan('soil',0xb4875f,2.2),adobe2=scan('soil',0x9a7358,2.2),adobe3=scan('soil',0xcfae88,2.2);
 const boards=scan('boards',0x8a6e50,2),boardsDark=scan('boards',0x4a3a2c,1.6),tin=scan('roof',0x8f8a86,2.5);
 const mud=scan('dirt',0x564b42,2.5,40,0x3a3a3a),tracks=scan('tracks',0x6a6054,4);
 // Scanned CC0 wall and floor sets copied from the station asset pack (assets/station-CC0.txt).
 const load=f=>{const t=new THREE.TextureLoader().load('assets/'+f+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
 const pack=(file,color,tile,shine=12)=>tiled(phong(color,shine,0x222222,{map:load(file),normalMap:load(file+'-n')}),tile);
 const paintLow=pack('station-cinderblock',0x8fa294,1.6),paintUp=pack('station-brick',0xe8e2d0,1.5),stripe=phong(0x2c3a33,30),cellWall=pack('station-brick',0xa49e8e,1.5);
 const lino=pack('station-checker',0xc8c4b8,.9,40),peel=pack('station-peeling',0xd6d2c6,1.4),linoBrown=pack('station-linobrown',0xb8ab98,1.5,30),grimeTile=pack('station-dirtytile',0xa8a49a,1.2,30);
 const ceil=tiled(phong(0xffffff,6,0x111111),1.2);ceil.map=canvasTex(px,px,(g,w,h)=>{
  g.fillStyle='#cfcabb';g.fillRect(0,0,w,h);noise(g,w,h,w*10,.2);
  g.fillStyle='rgba(120,85,40,.25)';g.beginPath();g.arc(w*.7,h*.3,w*.16,0,7);g.fill();
  g.fillStyle='#8d8a80';g.fillRect(0,0,w,3);g.fillRect(0,h/2,w,3);g.fillRect(0,0,3,h);g.fillRect(w/2,0,3,h);
 },1);
 const steel=phong(0x5b6260,40,0x555555),steelDark=phong(0x2e3332,40,0x444444),olive=phong(0x5f6650,24,0x333333);
 const chrome=phong(0x55585a,50,0x6a6a6a),glass=phong(0x0b1114,90,0x8a8a8a),rubber=matte(0x101010);
 const cardboard=[matte(0xb08a5c),matte(0x9a7850),matte(0xc4a77e)],paper=matte(0xd8d2c0);
 const black=phong(0x0c0d0f,70,0x6a6a6a),white=phong(0xb4b4ae,60,0x4a4a4a),bronze=phong(0x8a6a38,60,0xb09060,{emissive:0x24180a});
 const silhouette=matte(0x060505),wood=boards,dark=M.dark;
 const puddle=phong(0x141a1e,120,0xb0b0b0,{transparent:true,opacity:.6});
 // Fluorescent tubes and the lit office windows go dark with the power; the exit sign does not.
 const tube=new THREE.MeshBasicMaterial({color:0xeef6ff});
 const blinds=new THREE.MeshBasicMaterial({color:0x8d968a,map:canvasTex(px/2,px/2,(g,w,h)=>{
  g.fillStyle='#d9e0d0';g.fillRect(0,0,w,h);g.fillStyle='#4a5048';for(let y=0;y<h;y+=5)g.fillRect(0,y,w,2);noise(g,w,h,w*3,.3);
 })});
 // ---------- canvas signage ----------
 function sign(x,y,z,yaw,w,h,draw,lit=false,parent=group){
  const map=canvasTex(Math.round(w*px),Math.round(h*px),draw);map.anisotropy=4;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),lit?new THREE.MeshBasicMaterial({map,transparent:true}):new THREE.MeshLambertMaterial({map,transparent:true}));
  m.position.set(x,y,z);m.rotation.y=yaw;parent.add(m);
  // Signs follow the language at once, like the farm's road sign.
  document.addEventListener('localechange',()=>{const g=map.image.getContext('2d');g.clearRect(0,0,map.image.width,map.image.height);draw(g,map.image.width,map.image.height);map.needsUpdate=true});
  return m;
 }
 const font=(s,b='bold')=>`${b} ${Math.round(s)}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`;
 function text(g,str,x,y,size,color,b){g.font=font(size,b);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(language.translate(str),x,y,g.canvas.width*.94)}
 const plate=(title,sub,bg='#1d2a3a',fg='#e9e2c9')=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=h*.05;g.strokeRect(h*.06,h*.06,w-h*.12,h*.88);
  text(g,title,w/2,sub?h*.4:h/2,h*(sub?.42:.55),fg);if(sub)text(g,sub,w/2,h*.76,h*.2,fg,'');noise(g,w,h,w*4,.25)};
 const doorSign=t=>plate(t,'','#2c332f','#e3dcc4');
 function wanted(name,reward){return(g,w,h)=>{
  g.fillStyle='#e4dac2';g.fillRect(0,0,w,h);noise(g,w,h,w*20,.12);
  text(g,'SE BUSCA',w/2,h*.1,h*.11,'#2a1a14');
  g.fillStyle='#8b857a';g.fillRect(w*.18,h*.2,w*.64,h*.42);g.fillStyle='#2a2622';
  g.beginPath();g.arc(w/2,h*.36,w*.12,0,7);g.fill();g.beginPath();g.ellipse(w/2,h*.62,w*.26,h*.13,0,pi,2*pi);g.fill();
  text(g,name,w/2,h*.7,h*.07,'#2a1a14');text(g,'RECOMPENSA',w/2,h*.8,h*.06,'#5a1a12');text(g,reward,w/2,h*.89,h*.09,'#5a1a12');
  g.fillStyle='rgba(90,60,30,.22)';g.beginPath();g.arc(w*.8,h*.85,w*.2,0,7);g.fill();
 }}
 // ---------- walls ----------
 const T=.15,DOOR=2.5,ROOM=3.2;
 const lintels=[];// every doorway's head, for ceilingAt
 // One face of a wall: axis 'x' runs along x at z=line, 'z' along z at x=line; side -1/+1 is the face's direction.
 function skin(axis,line,side,a0,a1,kind,doors=[],top=ROOM){
  const t0=side<0?line-T:line,t1=side<0?line:line+T;
  const layers=kind==='in'||kind==='peel'?[[paintLow,0,1.12],[stripe,1.12,1.2],[kind==='peel'?peel:paintUp,1.2,top]]:kind==='out'?[[stoneBase,0,.55],[plaster,.55,top]]:[[kind,0,top]];
  const put=(m,s0,s1,y0,y1)=>axis==='x'?B(m,s0,s1,y0,y1,t0,t1):B(m,t0,t1,y0,y1,s0,s1);
  const cuts=[a0];for(const [c,w] of doors)cuts.push(c-w/2,c+w/2);cuts.push(a1);
  for(let k=0;k<cuts.length;k+=2)if(cuts[k+1]-cuts[k]>.01)for(const [m,y0,y1] of layers)put(m,cuts[k],cuts[k+1],y0,y1);
  for(const [c,w] of doors){
   put(layers.at(-1)[0],c-w/2,c+w/2,DOOR,top);
   if(kind!=='in'&&kind!=='peel')continue;// steel door frames on interior faces
   const f=side*.03,o=side<0?t0:t1;
   const jamb=(s0,s1,y0,y1)=>axis==='x'?B(steelDark,s0,s1,y0,y1,Math.min(o,o+f),Math.max(o,o+f)):B(steelDark,Math.min(o,o+f),Math.max(o,o+f),y0,y1,s0,s1);
   jamb(c-w/2-.06,c-w/2,0,DOOR+.06);jamb(c+w/2,c+w/2+.06,0,DOOR+.06);jamb(c-w/2,c+w/2,DOOR,DOOR+.06);
  }
 }
 function line(axis,ln,a0,a1,doors=[]){
  const cuts=[a0];for(const [c,w] of doors)cuts.push(c-w/2,c+w/2);cuts.push(a1);
  for(let k=0;k<cuts.length;k+=2)axis==='x'?col(cuts[k],cuts[k+1],ln-T,ln+T):col(ln-T,ln+T,cuts[k],cuts[k+1]);
  for(const [c,w] of doors)lintels.push(axis==='x'?{x0:c-w/2,x1:c+w/2,z0:ln-T-.1,z1:ln+T+.1}:{x0:ln-T-.1,x1:ln+T+.1,z0:c-w/2,z1:c+w/2});
 }
 function wall(axis,ln,a0,a1,doors,neg,pos){line(axis,ln,a0,a1,doors);skin(axis,ln,-1,a0,a1,neg,doors);skin(axis,ln,1,a0,a1,pos,doors)}
 // ---------- the station shell ----------
 const FRONT=[[-4,1.8]],BACK=[[10,1.6]];
 line('x',-8,-12.15,12.15,FRONT);line('x',-26,-12.15,12.15,BACK);line('z',-12,-25.85,-8.15);line('z',12,-25.85,-8.15);
 skin('x',-8,1,-12.15,12.15,'out',FRONT,4.4);skin('x',-26,-1,-12.15,12.15,'out',BACK,3.8);
 skin('z',-12,-1,-26,-8,'out',[],3.8);skin('z',12,1,-26,-8,'out',[],3.8);
 skin('x',-8,-1,-11.85,3.85,'in',FRONT);skin('x',-8,-1,4.15,11.85,'in');
 skin('x',-26,1,-11.85,-8.15,cellWall);skin('x',-26,1,-7.85,-4.15,cellWall);skin('x',-26,1,-3.85,1.85,'peel');skin('x',-26,1,2.15,7.35,'in');skin('x',-26,1,7.65,11.85,'in',BACK);
 skin('z',-12,1,-25.85,-20.05,cellWall);skin('z',-12,1,-20.05,-15.15,'in');skin('z',-12,1,-14.85,-8.15,'in');
 skin('z',12,-1,-25.85,-15.15,'in');skin('z',12,-1,-14.85,-8.15,'in');
 wall('z',4,-14.85,-8.15,[[-13.6,1.6]],'in','in');                 // office | records
 wall('x',-15,-11.85,11.85,[[-2.2,1.6],[9.8,1.6]],'in','in');       // office, records | corridor
 for(const [a,b,d] of [[-3.85,1.85,-1],[2.15,7.35,4.6]])wall('x',-17.5,a,b,[[d,1.6]],a<0?'peel':'in','in'); // corridor | interview, lockers
 line('z',-4,-25.85,-17.35);skin('z',-4,-1,-25.85,-20.05,cellWall);skin('z',-4,-1,-20.05,-17.35,'in');skin('z',-4,1,-25.85,-17.35,'peel');
 wall('z',2,-25.85,-17.35,[],'peel','in');wall('z',7.5,-25.85,-17.35,[],'in','in');
 wall('z',-8,-25.85,-20.05,[],cellWall,cellWall);
 B(lino,-11.85,11.85,-.02,.01,-25.85,-8.15);B(grimeTile,-11.85,-4.15,.01,.016,-25.85,-20.05);B(grimeTile,2.15,7.35,.01,.016,-25.85,-17.65);B(linoBrown,4.15,11.85,.01,.016,-14.85,-8.15);
 B(ceil,-12,12,ROOM,ROOM+.12,-26,-8);B(dark,-12.15,12.15,3.5,3.62,-26.15,-7.85);
 // Parapet coping and the false front's cornice.
 B(stoneBase,-12.3,12.3,4.4,4.55,-7.95,-7.7);for(const [x0,x1,z0,z1] of [[-12.25,12.25,-26.25,-25.95],[-12.25,-11.95,-26.25,-7.95],[11.95,12.25,-26.25,-7.95]])B(stoneBase,x0,x1,3.8,3.92,z0,z1);
 // Front door: steel frame, one glass leaf swung back against the facade.
 for(const x of [-4.95,-3.05])B(steelDark,x-.05,x+.05,0,DOOR,-7.9,-7.8);B(steelDark,-5,-3,DOOR-.08,DOOR+.04,-7.9,-7.8);
 {const leaf=new THREE.Group();leaf.position.set(-4.9,0,-7.78);leaf.rotation.y=-2.9;S.add(leaf);
  B(steelDark,0,.9,0,2.4,-.025,.025,leaf);B(glass,.07,.83,.9,2.32,-.03,.03,leaf);B(chrome,.75,.8,1,1.1,.03,.06,leaf)}
 // Canopy over the entrance on two steel posts.
 B(steelDark,-6.4,-1.6,2.86,2.98,-8,-6.2);B(tin,-6.4,-1.6,2.98,3.02,-8,-6.2);
 for(const x of [-6.25,-1.75])solid(steelDark,x-.05,x+.05,0,2.86,-6.4,-6.3);
 // Office windows (lit blinds from both sides).
 for(const [c,w] of [[-9,2.4],[.5,1.8],[8,2.4]]){
  for(const [z,yaw] of [[-7.83,0],[-8.17,pi]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,1.3),blinds);m.position.set(c,1.75,z);m.rotation.y=yaw;group.add(m)}
  B(steelDark,c-w/2-.06,c+w/2+.06,1.04,1.1,-7.86,-7.75);B(steelDark,c-w/2-.06,c+w/2+.06,2.4,2.46,-7.86,-7.8);
  for(const x of [c-w/2-.03,c,c+w/2+.03])B(steelDark,x-.03,x+.03,1.1,2.4,-7.86,-7.8);
  B(stoneBase,c-w/2-.12,c+w/2+.12,.98,1.04,-7.9,-7.68);
 }
 sign(-4,3.72,-7.83,0,5,.95,plate('OFICINA DEL SHERIFF','CONDADO DE SANTA INÉS'));
 sign(-6.05,1.55,-7.83,0,.42,.6,wanted('R. QUINTERO','$500'));sign(-6.6,1.62,-7.83,0,.42,.6,wanted('DESCONOCIDO','$1,000'));
 sign(-2.55,1.45,-7.83,0,.5,.3,plate('ABIERTO','24 HORAS','#e2dccb','#2b2b2b'));
 // Ladder to the roof on the back wall; the roof edge is where it waits.
 for(const x of [-9.8,-9.3])B(steel,x-.025,x+.025,.4,3.95,-26.32,-26.27);for(let y=.6;y<3.9;y+=.3)B(steel,-9.8,-9.3,y,y+.03,-26.31,-26.28);
 // ---------- front office ----------
 // Counter with a passage at its east end beside the records wall.
 low(boardsDark,-11.85,1.6,0,1.02,-11.1,-10.55);B(wood,-11.9,1.65,1.02,1.07,-11.18,-10.48);
 sign(-6,.62,-10.54,0,1.6,.32,plate('SOLO PERSONAL AUTORIZADO','','#d8d0b8','#4a1a14'));
 B(paper,-9.2,-8.8,1.07,1.075,-10.95,-10.7);B(dark,-2.2,-1.9,1.07,1.15,-10.9,-10.7);// bell pad, phone base
 function desk(x,z,w=1.5,d=.75,yaw=0,p=S){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;p.add(g);
  B(wood,-w/2,w/2,.72,.76,-d/2,d/2,g);B(olive,w/2-.45,w/2-.02,0,.72,-d/2+.02,d/2-.02,g);B(olive,-w/2+.02,-w/2+.06,0,.72,-d/2+.02,d/2-.02,g);B(olive,-w/2+.06,w/2-.45,.3,.72,-d/2+.02,-d/2+.05,g);
  for(let i=0;i<3;i++)B(steel,w/2-.3,w/2-.17,.18+i*.21,.2+i*.21,d/2-.02,d/2+.01,g);
  return g;
 }
 function chair(x,z,yaw,p=S){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;p.add(g);
  B(dark,-.24,.24,.44,.5,-.24,.24,g);B(dark,-.22,.22,.55,1.02,.2,.25,g);rod(g,steelDark,[0,.08,0],[0,.44,0],.025);
  for(let i=0;i<5;i++){const a=i*2*pi/5;rod(g,steelDark,[0,.07,0],[Math.cos(a)*.3,.04,Math.sin(a)*.3],.015)}
  return g;
 }
 const desks=[[-7.5,-13],[-4.5,-13.2]];
 for(const [x,z] of desks){desk(x,z);col(x-.75,x+.75,z-.375,z+.375,{low:1,top:.76});chair(x+.1,z-.75,.2)}
 // Filing cabinets, gun rack and a stopped clock on the back wall.
 function cabinet(x,z,yaw=0,drawers=4,h=1.33){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;S.add(g);
  B(olive,-.24,.24,0,h,-.32,.32,g);
  for(let i=0;i<drawers;i++){const y=h*(i+.5)/drawers;B(olive,-.22,.22,y-h/drawers*.42,y+h/drawers*.42,.32,.335,g);B(chrome,-.07,.07,y+.05,y+.08,.335,.36,g);B(paper,-.05,.05,y+.12,y+.17,.335,.34,g)}
 }
 for(const x of [-10.2,-9.6])cabinet(x,-14.53,pi),col(x-.25,x+.25,-14.85,-14.2,{low:1,top:1.33});
 B(boardsDark,-6.8,-5.2,1.1,2.1,-14.85,-14.78);for(let i=0;i<5;i++)rod(S,dark,[-6.6+i*.3,1.2,-14.75],[-6.6+i*.3,1.95,-14.75],.012);
 sign(-6,2.35,-14.83,0,.9,.22,plate('ARMERÍA','','#3a2a1e','#d9caa0'));
 const roomProps=[];
 const put=(file,x,y,z,yaw=0,size=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;group.add(g);if(file.startsWith('station_')&&z>-26)roomProps.push(g);model(file,m=>g.add(m));if(size)col(x-size,x+size,z-size,z+size,{low:1});return g};
 put('station_office_dispatch',-7.5,.76,-13);
 put('station_wall_clock',-2.2,2.6,-14.84,0);
 // Lobby: benches under the windows, the public notice board, wanted posters, water cooler.
 for(const [a,b] of [[-11.4,-7.6],[-1.4,2.6]]){low(wood,a,b,.42,.47,-8.62,-8.15);for(const x of [a+.15,b-.15])B(steelDark,x-.03,x+.03,0,.42,-8.55,-8.25)}
 sign(-11.83,1.65,-9.3,pi/2,1.5,1,(g,w,h)=>{
  g.fillStyle='#8a6440';g.fillRect(0,0,w,h);noise(g,w,h,w*30,.3);g.strokeStyle='#3a2a1a';g.lineWidth=h*.04;g.strokeRect(0,0,w,h);
  text(g,'TABLÓN DE AVISOS',w/2,h*.09,h*.09,'#f0e6c8');
  const notes=[['DESAPARECIDO','TOMÁS IBARRA','Visto por última vez','en la Ruta 9','#efe9d6'],['TOQUE DE QUEDA','22:00','Por orden del sheriff','','#f2e2a0'],
   ['FERIA DE LA COSECHA','SÁBADO','Plaza de San Isidro','','#d8e4ef'],['SE VENDE','TRACTOR','Preguntar en la','ferretería','#f0d6cf'],['NO SALGA','DE NOCHE','','','#efe9d6']];
  notes.forEach(([a,b,c,d,bg],i)=>{const x=w*(.05+(i%3)*.32),y=h*(.18+Math.floor(i/3)*.42),nw=w*.27,nh=h*.36;
   g.save();g.translate(x+nw/2,y+nh/2);g.rotate((Math.random()-.5)*.12);g.fillStyle=bg;g.fillRect(-nw/2,-nh/2,nw,nh);
   g.font=font(nh*.15);g.fillStyle='#2a2018';g.textAlign='center';g.fillText(language.translate(a),0,-nh*.28,nw*.9);g.font=font(nh*.17);g.fillText(language.translate(b),0,-nh*.06,nw*.9);
   g.font=font(nh*.1,'');g.fillText(language.translate(c),0,nh*.16,nw*.9);g.fillText(language.translate(d),0,nh*.3,nw*.9);
   if(i===0){g.fillStyle='#6a665c';g.fillRect(-nw*.18,nh*.36,nw*.36,nh*.06)}
   g.fillStyle='#b02a1a';g.beginPath();g.arc(0,-nh*.44,nh*.035,0,7);g.fill();g.restore()});
 });
 sign(-2.25,1.6,-8.17,pi,.44,.62,wanted('H. SALCEDO','$250'));sign(-1.7,1.55,-8.17,pi,.44,.62,wanted('DESCONOCIDO','$1,000'));
 sign(3.84,2.8,-13.6,-pi/2,1.1,.26,doorSign('ARCHIVO'));
 sign(.5,2.7,-8.17,pi,.8,.2,plate('PROHIBIDO FUMAR','','#e8e0cc','#7a1a12'));
 solid(steel,3.25,3.6,0,1.1,-8.55,-8.2,{low:1,top:1.1});rod(S,phong(0x7aa0b8,60,0x888888,{transparent:true,opacity:.7}),[3.42,1.1,-8.37],[3.42,1.48,-8.37],.14);
 // ---------- records room ----------
 const cartons=[];
 function archive(tint,x0,x1,y0,y1,z0,z1){
  cartons.push({tint,x:(x0+x1)/2,y:y0,z:(z0+z1)/2,w:x1-x0,h:y1-y0,d:z1-z0});
 }
 function shelving(x0,x1,z0,z1,h=2.3,seed=1){
  for(const x of [x0+.03,x1-.03])for(const z of [z0+.03,z1-.03])B(steel,x-.025,x+.025,0,h,z-.025,z+.025);
  let r=seed;const rand=()=>(r=(r*9301+49297)%233280)/233280;
  for(let y=.12;y<h;y+=.52){
   B(steel,x0,x1,y,y+.03,z0,z1);
   for(let x=x0+.06;x<x1-.3;){const bw=.28+rand()*.18,bh=.22+rand()*.2;if(rand()<.82&&y<h-.3)archive(Math.floor(rand()*3),x,Math.min(x+bw,x1-.04),y+.03,y+.03+bh,z0+.04,z1-.04);x+=bw+.02}
  }
 }
 shelving(4.5,10.5,-8.65,-8.18,2.3,3);col(4.5,10.5,-8.65,-8.15,{low:1,top:2.3});
 shelving(5.6,9.6,-11.45,-10.95,2.3,7);col(5.6,9.6,-11.45,-10.95,{low:1,top:2.3});
 for(const z of [-14.05,-12.95])put('station_rack_metal_worn',11.55,0,z,-pi/2);col(11.35,11.85,-14.6,-12.25,{low:1,top:2.3});
 // Archive boxes on the racks' shelves (decks at y .02, .43, .92, 1.41).
 [[.02,-14.2],[.43,-13.9],[.43,-12.75],[.92,-14.25],[1.41,-12.95],[1.41,-14.1]].forEach(([y0,z0],i)=>archive(i%3,11.31,11.77,y0+.02,y0+.3,z0-.2,z0+.2));
 shelving(11.35,11.85,-10.75,-9,2.3,13);col(11.35,11.85,-10.75,-9,{low:1,top:2.3});
 for(let i=0;i<3;i++)put('station_filing_cabinet_gray',5.75+i*.72,0,-14.45,0);col(5.4,7.9,-14.85,-14.2,{low:1,top:1.33});
 archive(0,7.2,7.6,1.33,1.5,-14.7,-14.35);
 model('station_archivo',m=>{
  const box=m.getObjectByProperty('isMesh',true);
  const batch=new THREE.InstancedMesh(box.geometry,box.material,cartons.length),o=new THREE.Object3D();
  batch.name='Archivo';
  cartons.forEach(({tint,x,y,z,w,h,d},i)=>{
   // Quarter turns vary the label facing the aisle. Keep each original shelf footprint.
   const side=i%4;
   o.position.set(x,y,z);o.rotation.y=side*pi/2;
   o.scale.set((side%2?d:w)/.4,h/.3,(side%2?w:d)/.4);
   o.updateMatrix();batch.setMatrixAt(i,o.matrix);
   batch.setColorAt(i,new THREE.Color([0xffffff,0xd1c1ab,0xebe8df][tint]));
  });
  batch.castShadow=batch.receiveShadow=true;group.add(batch);
 });
 sign(9.8,2.75,-15.17,pi,1.1,.26,doorSign('ARCHIVO'));
 // ---------- holding cells ----------
 {const n=Math.round(7.7/.14),bars=new THREE.InstancedMesh(new THREE.CylinderGeometry(.018,.018,ROOM,touch?5:7),chrome,n),o=new THREE.Object3D();
  for(let i=0;i<n;i++){o.position.set(-11.85+(i+.5)*7.7/n,ROOM/2,-20);o.updateMatrix();bars.setMatrixAt(i,o.matrix)}
  bars.castShadow=true;group.add(bars);
  for(const y of [.12,1.1,2.3])B(chrome,-11.85,-4.15,y,y+.05,-20.04,-19.96);
  for(const x of [-10.9,-9.7,-6.9,-5.7])B(steelDark,x-.04,x+.04,0,DOOR,-20.06,-19.94);// cell door frames
  for(const x of [-9.85,-5.85])B(steelDark,x-.08,x+.08,1,1.2,-20.1,-19.9);
  col(-11.85,-4.15,-20.06,-19.94,{low:1})}
 put('station_cells_bedding',-10.3,0,-25.4);
 for(const [x0,x1] of [[-7.6,-5]]){
  B(steelDark,x0,x1,.42,.47,-25.85,-25.1);
  for(const x of [x0+.1,x1-.1])B(steelDark,x-.02,x+.02,0,.42,-25.2,-25.15);col(x0,x1,-25.85,-25.1,{low:1,top:.55});
 }
 col(-11.6,-9,-25.85,-25.1,{low:1,top:.55});
 for(const x of [-8.6,-4.6]){low(steel,x-.25,x+.25,0,.45,-25.85,-25.4);B(steel,x-.2,x+.2,.45,.85,-25.85,-25.7)}
 // Tally marks scratched into cell 1.
 sign(-11.83,1.3,-23,pi/2,.8,.5,(g,w,h)=>{g.strokeStyle='rgba(40,35,30,.8)';g.lineWidth=3;for(let k=0;k<6;k++){const x=10+k*36;for(let i=0;i<4;i++){g.beginPath();g.moveTo(x+i*7,20);g.lineTo(x+i*7+3,90);g.stroke()}g.beginPath();g.moveTo(x-4,70);g.lineTo(x+30,35);g.stroke()}});
 // The old prisoner in cell 2: sitting on the bunk edge, elbows on knees, hat pushed back, face up to the bars.
 const prisoner=new THREE.Group();prisoner.position.set(-6.3,0,-25.15);group.add(prisoner);
 const shirt=matte(0x34404a),pants=matte(0x3e3830),flesh=phong(0x8a6650,10,0x1a1410),hatFelt=matte(0x2e2822),boot=matte(0x141210);
 const torso=new THREE.Mesh(new THREE.CylinderGeometry(.16,.19,.52,touch?7:10),shirt);torso.scale.z=.72;torso.position.set(0,.8,.11);torso.rotation.x=.48;prisoner.add(torso);
 rod(prisoner,shirt,[-.19,1.0,.22],[.19,1.0,.22],.075);
 const headM=new THREE.Group();headM.position.set(0,1.1,.3);headM.rotation.x=-.25;prisoner.add(headM);
 rod(headM,flesh,[0,-.08,-.02],[0,.02,0],.045);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.1,touch?8:12,touch?6:10),flesh);face.position.y=.1;face.scale.set(.9,1.1,1);headM.add(face);
 cube(headM,hatFelt,0,.2,-.02,.36,.014,.34).rotation.x=-.2;rod(headM,hatFelt,[0,.2,-.02],[0,.3,-.04],.105,.095);
 cube(headM,boot,0,.11,.095,.13,.012,.01);// brow shadow line
 for(const s of [-1,1]){
  rod(prisoner,pants,[s*.1,.52,.02],[s*.13,.56,.43],.075,.065);rod(prisoner,pants,[s*.13,.56,.43],[s*.14,.08,.49],.058,.05);
  cube(prisoner,boot,s*.14,.045,.55,.1,.09,.25);
  rod(prisoner,shirt,[s*.2,1.0,.22],[s*.15,.64,.42],.05,.045);rod(prisoner,shirt,[s*.15,.64,.42],[s*.05,.66,.56],.042,.038);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),flesh);hand.position.set(s*.035,.66,.58);prisoner.add(hand);
 }
 // One bare bulb on a cord in front of him; touch keeps the glowing bulb but drops the light.
 const bulbMat=new THREE.MeshBasicMaterial({color:0xffd9a0});
 rod(S,dark,[-6.3,ROOM,-23.9],[-6.3,2.62,-23.9],.006);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),bulbMat);bulb.position.set(-6.3,2.58,-23.9);group.add(bulb);
 const bulbGlow=halo(group,-6.3,2.58,-23.9,.9,0xffc070,.6);
 if(!touch)light(0xffc98a,1.3,7,-6.3,2.5,-23.9);
 sign(-8,2.75,-15.17,pi,1.1,.26,doorSign('CELDAS'),false);
 // ---------- corridor ----------
 low(wood,-11.5,-9.5,.42,.47,-15.6,-15.15);for(const x of [-11.35,-9.65])B(steelDark,x-.03,x+.03,0,.42,-15.55,-15.2);
 rod(S,matte(0x8a1a12),[11.75,.9,-16.2],[11.75,1.4,-16.2],.08);
 sign(-1,2.8,-17.33,0,1.6,.26,doorSign('INTERROGATORIO'));sign(4.6,2.8,-17.33,0,1.1,.26,doorSign('VESTIDOR'));
 // ---------- interview room ----------
 // A worn metal desk and two school chairs (assets/station-CC0.txt); the colliders keep the old table's footprint.
 col(-1.5,-.3,-22.6,-21.8,{low:1,top:.76});put('station_desk_metal_office',-.9,0,-22.2,0).scale.set(.65,.98,.86);
 for(const z of [-21.4,-23])put('station_chair_school',-.9,0,z,z<-22?0:pi),col(-1.15,-.65,z-.25,z+.25,{low:1,top:1});
 B(glass,-3.85,-3.82,.9,2.1,-23.4,-20.6);B(steelDark,-3.86,-3.8,2.1,2.16,-23.46,-20.54);B(steelDark,-3.86,-3.8,.84,.9,-23.46,-20.54);
 put('station_security_camera',1.6,2.85,-25.6,-2.4);
 // ---------- locker room and the fuse box ----------
 const locker=new THREE.MeshPhongMaterial({color:0x6d7a72,shininess:30,specular:0x333333,map:canvasTex(64,192,(g,w,h)=>{
  g.fillStyle='#c8ccc6';g.fillRect(0,0,w,h);g.fillStyle='#3a3f3b';for(let i=0;i<6;i++)g.fillRect(w*.2,h*.08+i*7,w*.6,3);
  for(let i=0;i<6;i++)g.fillRect(w*.2,h*.82+i*5,w*.6,2);g.fillRect(w*.78,h*.45,w*.08,h*.1);g.strokeStyle='#5a5f5b';g.lineWidth=3;g.strokeRect(1,1,w-2,h-2);noise(g,w,h,600,.2)})});
 function lockers(x,z0,z1){for(let z=z0;z<z1-.01;z+=.4){B(steel,x-.5,x,0,1.9,z,z+.4);const f=new THREE.Mesh(new THREE.PlaneGeometry(.38,1.86),locker);f.position.set(x-.505,.95,z+.2);f.rotation.y=-pi/2;S.add(f)}}
 lockers(7.35,-25.6,-22.4);lockers(7.35,-20.8,-18);col(6.85,7.35,-25.6,-22.4,{low:1,top:1.9});col(6.85,7.35,-20.8,-18,{low:1,top:1.9});
 low(wood,3.1,3.5,.42,.47,-24,-21);for(const z of [-23.8,-21.2])B(steelDark,3.27,3.33,0,.42,z-.03,z+.03);
 sign(3.2,2.05,-25.84,0,.4,.22,plate('PELIGRO','ALTO VOLTAJE','#d8b020','#1a1a1a'));
 // ---------- back vestibule and exit ----------
 low(steel,11.1,11.8,0,1.5,-25.4,-24.7);rod(S,steel,[11.45,0,-25.05],[11.45,1.5,-25.05],.3);
 shelving(7.66,8.1,-25.6,-23.2,1.9,17);col(7.65,8.1,-25.6,-23.2,{low:1,top:1.9});
 sign(10,2.78,-25.83,0,.7,.24,(g,w,h)=>{g.fillStyle='#b01c10';g.fillRect(0,0,w,h);text(g,'SALIDA',w/2,h/2,h*.7,'#ffe6dc')},true);
 halo(group,10,2.78,-25.7,1.6,0xff2a1a,.55);
 {const leaf=new THREE.Group();leaf.position.set(10.8,0,-26.2);leaf.rotation.y=pi-.25;S.add(leaf);B(steelDark,0,1.55,0,2.4,-.025,.025,leaf);B(chrome,1.35,1.42,1,1.08,.025,.06,leaf)}
 B(steelDark,9.9,10.1,2.7,2.85,-26.4,-26.2);// dead security light over the back door
 // ---------- fluorescent fixtures ----------
 const tubes=[];
 function fixture(x,z,len=1.25,y=ROOM-.02,along='x'){
  const [w,d]=along==='x'?[len,.3]:[.3,len];B(steel,x-w/2,x+w/2,y-.06,y,z-d/2,z+d/2);
  for(const o of [-.07,.07]){const m=along==='x'?cube(group,tube,x,y-.08,z+o,len-.06,.035,.035):cube(group,tube,x+o,y-.08,z,.035,.035,len-.06);m.castShadow=false;tubes.push(m)}
 }
 for(const [x,z] of [[-9,-12.8],[-4.5,-12.8],[-.5,-9.4],[-7,-9.4],[7.8,-9.8],[7.8,-12.9],[-9,-17.8],[-3,-16.3],[3,-16.3],[9.8,-20],[4.6,-21.5],[9.8,-24]])fixture(x,z);
 // The interview lamp hangs low over the table.
 rod(S,dark,[-.9,ROOM,-22.2],[-.9,2.62,-22.2],.008);fixture(-.9,-22.2,1.25,2.62);
 function light(color,intensity,distance,x,y,z,power=true){
  const l=new THREE.PointLight(color,intensity,distance,1.7);l.position.set(x,y,z);l.userData={base:intensity,power};group.add(l);lights.push(l);return l}
 const office=light(0xe4eef6,1.25,13,-4.5,2.9,-11.6);
 if(!touch){light(0xe4eef6,1,10,8,2.9,-11.6);light(0xe4eef6,1.1,13,-6,2.9,-18.6);light(0xe8f0f6,1.35,8,-.9,2.45,-22.2)}
 const red=light(0xff2a14,touch?1.2:.9,touch?9:7.5,10,2.6,-25,false);
 // ---------- generator shed ----------
 const SH=[[0,1.6]];
 line('x',-30.5,-3,3,SH);line('x',-35.5,-3,3);line('z',-3,-35.5,-30.5);line('z',3,-35.5,-30.5);
 const tw=.06;
 for(const [ax,ln,a0,a1,d,top] of [['x',-30.5,-3.06,3.06,SH,3.3],['x',-35.5,-3.06,3.06,[],3.05],['z',-3,-35.5,-30.5,[],3.05],['z',3,-35.5,-30.5,[],3.05]]){
  const cuts=[a0];for(const [c,w] of d)cuts.push(c-w/2,c+w/2);cuts.push(a1);
  for(let k=0;k<cuts.length;k+=2)ax==='x'?B(boards,cuts[k],cuts[k+1],0,top,ln-tw,ln+tw):B(boards,ln-tw,ln+tw,0,top,cuts[k],cuts[k+1]);
  for(const [c,w] of d)B(boards,c-w/2,c+w/2,DOOR,top,ln-tw,ln+tw);
 }
 {const r=cube(S,tin,0,3.22,-33,6.6,.08,5.8);r.rotation.x=-.05}
 B(mud,-2.94,2.94,.01,.02,-35.44,-30.56);
 put('station_generator_portable',0,0,-34.85,0);
 col(-.5,.5,-35.2,-34.5,{low:1,top:.8});
 B(wood,-2.95,-2.4,.95,1,-35.4,-32.6);B(wood,-2.95,-2.4,1.6,1.65,-35.4,-32.6);for(const z of [-35.35,-32.65])B(wood,-2.95,-2.9,0,1.7,z-.03,z+.03);col(-2.95,-2.4,-35.4,-32.6,{low:1});
 for(let i=0;i<5;i++)rod(S,i%2?matte(0x6a2a1a):matte(0x2a4a5a),[-2.65,1.65,-35.2+i*.5],[-2.65,1.85,-35.2+i*.5],.07);
 low(wood,2.35,2.95,0,.98,-35.4,-33.3);B(wood,2.35,2.95,1.55,1.6,-35.4,-33.3);
 // Chapter 7 opens in here: a bare bulb on the generator's circuit shows the door, and a yard lamp over the side
 // passage marks the way out from the shed door (both on the station's power, so chapter 6's blackout stays dark).
 rod(S,dark,[0,3.1,-33.2],[0,2.72,-33.2],.006);{const b=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),bulbMat);b.position.set(0,2.68,-33.2);group.add(b)}
 const shedGlow=halo(group,0,2.68,-33.2,.9,0xffc070,.6);light(0xffc98a,2.2,10,0,2.6,-33.2);
 B(steelDark,12.2,12.5,3.3,3.45,-26.7,-26.2);const yardLens=cube(group,bulbMat,12.55,3.3,-26.45,.06,.1,.36);yardLens.castShadow=false;
 const yardGlow=halo(group,12.75,3.3,-26.45,2.2,0xffb060,.5);light(0xffb871,3.2,22,13.4,3.1,-26);
 sign(2.97,1.75,-32.2,-pi/2,.9,.6,(g,w,h)=>{g.fillStyle='#8a7a5a';g.fillRect(0,0,w,h);noise(g,w,h,w*20,.25);g.fillStyle='#222';for(let i=0;i<9;i++)g.fillRect(10+i*(w-20)/9,h*.2,4,h*(.3+Math.random()*.5))});
 // ---------- back alley ----------
 B(mud,-14,16,-.1,.005,-36,-26.15);B(tracks,12.15,16,-.1,.006,-26.15,-8);
 B(matte(0x15140f),-70,70,-.2,-.05,-80,-36);// dark field past the fence
 function fence(axis,ln,a0,a1,h=2.3){
  axis==='x'?B(boards,a0,a1,0,h,ln-.04,ln+.04):B(boards,ln-.04,ln+.04,0,h,a0,a1);
  for(let a=a0;a<=a1+.01;a+=2.5)axis==='x'?B(boardsDark,a-.06,a+.06,0,h+.12,ln-.1,ln+.1):B(boardsDark,ln-.1,ln+.1,0,h+.12,a-.06,a+.06);
  axis==='x'?col(a0,a1,ln-.1,ln+.1):col(ln-.1,ln+.1,a0,a1);
 }
 fence('x',-36,-14,16);fence('z',-14,-36,-26.15);fence('z',16,-36,-26.15);
 const dumpster=phong(0x1c3226,20,0x1a1a1a);
 low(dumpster,5.5,7.4,0,1.25,-27.6,-26.5);B(dumpster,5.45,7.45,1.25,1.33,-27.7,-26.45);
 for(const [x,z,s] of [[7.9,-27,.32],[8.4,-27.4,.26],[5,-27.1,.28]]){const b=new THREE.Mesh(new THREE.SphereGeometry(1,9,7),phong(0x0c0c0c,60,0x5a5a5a));b.scale.set(s,s*.8,s);b.position.set(x,s*.7,z);S.add(b)}
 col(4.7,8.7,-27.7,-26.7,{low:1});
 // Telephone pole and the station's dead roof light.
 rod(S,boardsDark,[-12.6,0,-35],[-12.6,8,-35],.13,.1);B(boardsDark,-13.6,-11.6,7.4,7.5,-35.06,-34.94);col(-12.75,-12.45,-35.15,-34.85);
 // ---------- the street ----------
 B(asphalt,-70,70,-.1,0,-5,5);B(walk,-70,70,-.1,.08,-8,-5);B(walk,-70,70,-.1,.08,5,8.6);
 for(const z of [-5,5])B(curb,-70,70,-.04,.1,z-.09,z+.09);
 for(let x=-60;x<60;x+=6)B(matte(0x8a8264),x,x+3,0,.004,-.07,.07);
 // Puddles, and one merged overlay of rain rings over all of them (`size` is each puddle's radius in metres).
 const ringPos=[],ringUV=[],ringSize=[],disc=new THREE.CircleGeometry(1,touch?10:16).toNonIndexed();
 const puddles=[[-13,-4.3,2.2,.9],[2,4.2,3,1],[18,-4.1,2.6,.8],[-27,4.4,1.8,.7],[9,.5,1.4,1.1],[-6,-1.2,1.1,.7],[26,1.8,2,.9],[-14.5,-30,2.4,1.6],[9,-33,1.8,1.2]];
 for(const [x,z,sx,sz] of puddles){
  const p=new THREE.Mesh(new THREE.CircleGeometry(1,touch?10:16),puddle);p.rotation.x=-pi/2;p.scale.set(sx,sz,1);p.position.set(x,z<-20?.012:.006,z);p.receiveShadow=true;group.add(p);
  const a=disc.attributes;for(let i=0;i<a.position.count;i++){ringPos.push(x+a.position.getX(i)*sx,(z<-20?.012:.006)+.004,z-a.position.getY(i)*sz);ringUV.push(a.uv.getX(i),a.uv.getY(i));ringSize.push(sx,sz)}}
 const rainTime={value:0};
 {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ringPos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(ringUV,2));g.setAttribute('size',new THREE.Float32BufferAttribute(ringSize,2));
  const rings=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{time:rainTime},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:`attribute vec2 size;varying vec2 vUv,vSize;void main(){vUv=uv;vSize=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float time;varying vec2 vUv,vSize;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
     vec2 p=(vUv-.5)*2.*vSize/.42,cell=floor(p),f=fract(p)-.5;
     float h=hash(cell),age=fract(time*(.8+.5*h)+h*7.),r=age*.48;
     vec2 c=(vec2(hash(cell+3.1),hash(cell+7.7))-.5)*.3;
     float ring=smoothstep(.035,0.,abs(length(f-c)-r))*(1.-age)*step(.25,h);
     float edge=1.-smoothstep(.75,1.,length(vUv-.5)*2.);
     gl_FragColor=vec4(vec3(.62,.72,.8)*ring*edge*.55,1.);
    }`}));
  rings.renderOrder=2;group.add(rings)}
 // Rain: slanted streaks wrapped around the eye in one draw, cut out under the station's roofs.
 // shortcut: a roof is an axis-aligned box in the shader; upgrade if the zone gets angled roofs.
 // y: main roof (ROOM), front awning, shed roof (3.22 tilted over 5.8 m, lowest edge about 3.03).
 const roofs=[{x0:-12.15,x1:12.15,z0:-26.15,z1:-7.85,y:ROOM},{x0:-6.4,x1:-1.6,z0:-8,z1:-6.2,y:2.86},{x0:-3.1,x1:3.1,z0:-35.6,z1:-30.4,y:3}];
 function ceilingAt(x,z){const at=r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1;return lintels.some(at)?DOOR:roofs.find(at)?.y??Infinity}
 {const seeds=[],tips=[];
  for(let i=0;i<(touch?700:2000);i++){const p=[Math.random()*24,Math.random()*10,Math.random()*24];seeds.push(...p,...p);tips.push(0,1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));g.setAttribute('tip',new THREE.Float32BufferAttribute(tips,1));
  const rain=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   uniforms:{time:rainTime,roofs:{value:roofs.map(r=>new THREE.Vector4((r.x0+r.x1)/2,(r.z0+r.z1)/2,(r.x1-r.x0)/2+.3,(r.z1-r.z0)/2+.3))}},
   vertexShader:`attribute float tip;varying float alpha;uniform float time;uniform vec4 roofs[${roofs.length}];
    void main(){
     vec3 box=vec3(24.,10.,24.),velocity=vec3(1.4,-10.-position.y*.3,.5);
     vec3 drop=mod(position+time*velocity-cameraPosition+box*.5,box)-box*.5;
     float dist=length(drop);
     drop+=velocity*tip*.016;
     vec3 world=drop+cameraPosition;
     bool inside=false;
     for(int i=0;i<${roofs.length};i++)inside=inside||all(lessThan(abs(world.xz-roofs[i].xy),roofs[i].zw));
     alpha=(inside||world.y<0.)?0.:.2*smoothstep(.45,1.6,dist)*(1.-smoothstep(4.,12.,dist))*(1.-tip*.8);
     gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
   fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.68,.8,.9,alpha);}`}));
  rain.frustumCulled=false;group.add(rain)}
 // Building blocks along both sides; the far ends of the street are closed by barricades.
 col(-70,-12.15,-26,-8);col(16,70,-26,-8);col(-70,70,8.6,30);
 function shop(x0,x1,z0,z1,h,mat,face,o={}){
  B(mat,x0,x1,0,h,z0,z1);const f=face>0?z1:z0,s=face,fz=d=>f+s*d;
  B(stoneBase,x0,x1,0,.5,Math.min(f,fz(.04)),Math.max(f,fz(.04)));B(mat===adobe3?adobe:adobe3,x0-.05,x1+.05,h-.25,h,Math.min(f,fz(.08)),Math.max(f,fz(.08)));
  const yaw=face>0?0:pi,cx=(x0+x1)/2,dx=o.door??cx-1.5;
  B(boardsDark,dx-.55,dx+.55,0,2.3,Math.min(f,fz(.03)),Math.max(f,fz(.03)));
  for(const wx of o.windows??[cx+1.5]){B(glass,wx-.9,wx+.9,.9,2.2,Math.min(f,fz(.02)),Math.max(f,fz(.02)));B(boardsDark,wx-1,wx+1,.82,.9,Math.min(f,fz(.12)),Math.max(f,fz(.12)));
   if(o.boarded)for(const r of [.3,-.25]){const b=cube(S,boards,wx,1.55,fz(.07),2.1,.18,.04);b.rotation.z=r}}
  // Shop signs are lit from a small lamp on an arm above them, so they read against the night.
  if(o.sign){sign(cx,h-.75,fz(.05),yaw,Math.min(x1-x0-1,5),.6,plate(o.sign,o.sub,o.bg,o.fg),true).material.color.setHex(0xa89e8c);
   B(steelDark,cx-.12,cx+.12,h-.3,h-.24,Math.min(f,fz(.4)),Math.max(f,fz(.4)));halo(group,cx,h-.32,fz(.42),1.1,0xffc47a,.5)}
  if(o.awning){const a=cube(S,tin,cx,2.85,fz(.8),x1-x0-.4,.06,1.7);a.rotation.x=s*.18}
  if(o.upper)for(const wx of [cx-2,cx+2])B(glass,wx-.55,wx+.55,h-2.3,h-1,Math.min(f,fz(.02)),Math.max(f,fz(.02)));
 }
 shop(-36,-24.2,-24,-8,6.2,adobe2,1,{sign:'CANTINA EL POZO',bg:'#2a1414',fg:'#e8c890',upper:true,windows:[-27.5]});
 shop(-24,-12.15,-26,-8,4.2,adobe3,1,{sign:'ABARROTES LA ESPERANZA',bg:'#e8e0c8',fg:'#3a2a20',awning:true});
 shop(16,26,-26,-8,4.6,adobe,1,{sign:'FERRETERÍA LÓPEZ',sub:'HERRAMIENTAS · SEMILLAS',bg:'#283a2a',fg:'#e8dcc0',door:18.5,windows:[22.5]});
 shop(26,36,-24,-8,3.8,plaster,1,{sign:'SE RENTA',bg:'#e8e0d0',fg:'#7a1a12',boarded:true});
 shop(-36,-24,8.6,22,4,adobe3,-1,{sign:'CORREOS',bg:'#1e2e4a',fg:'#e8e0c8'});
 shop(-24,-9.6,8.6,22,5,adobe2,-1,{sign:'FARMACIA SAN ISIDRO',bg:'#e0e8e0',fg:'#1e4a2a',upper:true,awning:true});
 shop(6.4,18,8.6,22,3.6,adobe3,-1,{sign:'CAFÉ LA PARADA',bg:'#3a2418',fg:'#f0d8a8',boarded:true});
 shop(18,36,8.6,22,4.4,adobe,-1,{sign:'TALLER MECÁNICO',bg:'#2a2a2a',fg:'#e0b030',windows:[30]});
 for(const [x0,x1,h,mat] of [[-60,-36,5,adobe],[36,60,4.4,adobe2]]){B(mat,x0,x1,0,h,-24,-8);B(mat,x0,x1,0,h+.6,8.6,22)}
 // Barricades closing both ends of the street.
 const barTex=canvasTex(128,16,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#e8e2d0':'#b8401a';g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+16,0);g.lineTo(i*16+8,h);g.lineTo(i*16-8,h);g.fill()}});
 const barMat=new THREE.MeshLambertMaterial({map:barTex});
 for(const s of [-1,1]){
  const x=s*34;col(x-.2,x+.2,-8,8.6);
  for(const z of [-5.5,-1.8,1.8,5.5]){
   cube(S,barMat,x,.95,z,.08,.28,3.1);
   for(const dz of [-1.3,1.3])for(const dx of [-.3,.3])rod(S,wood,[x,0,z+dz],[x+dx*.2,.95,z+dz],.03);
  }
  sign(x-s*.1,1.55,0,-s*pi/2,1.8,.45,plate('CAMINO CERRADO','','#e8a020','#1a1a1a'));
 }
 // ---------- adobe church and bell tower ----------
 B(adobe,-6.2,6.4,0,6.6,8.6,26);
 B(adobe,-4.4,4.6,6.6,7.4,8.6,9.2);B(adobe,-2.4,2.6,7.4,8.5,8.6,9.2);B(stoneBase,-2.5,2.7,8.5,8.62,8.55,9.25);
 for(const x of [-6.2,5.6])solid(adobe2,x,x+.8,0,6.9,7.95,8.6);
 for(const x of [-4,-1.5,2,4.4])B(boardsDark,x-.08,x+.08,6.25,6.4,8.1,8.6);// canales
 B(dark,-1.05,1.15,0,3.25,8.5,8.62);
 for(const s of [-1,1]){B(boardsDark,.05+(s<0?-1:0),.05+(s<0?0:1),0,2.8,8.44,8.5);for(let y=.4;y<2.7;y+=.45)for(const k of [.25,.75])B(chrome,.05+s*k-.025,.05+s*k+.025,y,y+.05,8.42,8.44)}
 {const a=new THREE.Mesh(new THREE.CircleGeometry(1.08,touch?10:18,0,pi),boardsDark);a.position.set(.05,2.8,8.47);a.rotation.y=pi;S.add(a)}
 {const r=new THREE.Mesh(new THREE.TorusGeometry(.62,.1,6,touch?14:24),stoneBase);r.position.set(.05,5.2,8.52);S.add(r);
  const d=new THREE.Mesh(new THREE.CircleGeometry(.6,touch?12:20),glass);d.position.set(.05,5.2,8.55);d.rotation.y=pi;S.add(d)}
 rod(S,dark,[.05,8.6,8.9],[.05,9.6,8.9],.04);B(dark,-.25,.35,9.25,9.32,8.86,8.94);
 sign(2.2,1.7,8.54,pi,.7,.45,plate('PARROQUIA DE','SAN ISIDRO · 1791','#5a4a38','#e8dcc0'));
 const TX=-7.9,TZ=10.3;// tower centre
 B(adobe2,-9.6,-6.2,0,8.2,8.6,12);B(stoneBase,-9.75,-6.05,8.2,8.45,8.45,12.15);
 for(const sx of [-1,1])for(const sz of [-1,1])B(adobe2,TX+sx*1.35-.35,TX+sx*1.35+.35,8.45,10.9,TZ+sz*1.35-.35,TZ+sz*1.35+.35);
 B(adobe2,-9.7,-6.1,10.9,11.3,8.5,12.1);B(stoneBase,-9.8,-6,11.3,11.42,8.4,12.2);
 {const cap=new THREE.Mesh(new THREE.ConeGeometry(1.5,1.4,4),adobe2);cap.position.set(TX,12.1,TZ);cap.rotation.y=pi/4;S.add(cap)}
 rod(S,dark,[TX,12.7,TZ],[TX,13.7,TZ],.04);B(dark,TX-.3,TX+.3,13.35,13.42,TZ-.04,TZ+.04);
 B(boardsDark,TX-1.1,TX+1.1,10.55,10.7,TZ-.08,TZ+.08);
 // The bell swings from its yoke; the engine drives zone.bell.rotation.
 const bell=new THREE.Group();bell.position.set(TX,10.6,TZ);bell.scale.setScalar(2.05);group.add(bell);
 {const prof=[[.02,0],[.16,-.02],[.24,-.12],[.27,-.32],[.32,-.56],[.42,-.74],[.44,-.8],[.38,-.79],[.33,-.74]].map(([r,y])=>new THREE.Vector2(r,y));
  const b=new THREE.Mesh(new THREE.LatheGeometry(prof,touch?12:22),bronze);b.material.side=THREE.DoubleSide;b.castShadow=true;bell.add(b);
  cube(bell,boardsDark,0,.02,0,.5,.12,.16);rod(bell,dark,[0,-.1,0],[0,-.66,0],.02);
  const clap=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),dark);clap.position.y=-.68;bell.add(clap);
  rod(bell,matte(0x6a5a40),[.05,-.7,0],[.12,-1.35,.06],.01)}
 model('valley_details',set=>{
  const cast=set.getObjectByName('farm_chapel_bell');
  cast.scale.setScalar(1.34);cast.material=cast.material.clone();
  cast.material.emissive.setHex(0x391c05);cast.material.shininess=48;
  bell.clear();bell.add(cast);
  rod(bell,matte(0x6a5a40),[.05,-.7,0],[.12,-1.35,.06],.01);
 });
 // A lamp in the belfry so the bell reads from the street as it swings; touch relies on the bronze's glow.
 if(!touch)light(0xffb46a,1.4,7.5,TX,9.2,TZ-1.9,false);
 // ---------- street furniture ----------
 // One sodium lamp still works; its twin on the north side is dead.
 for(const [x,z,s,on] of [[-3.4,7.6,-1,true],[-27,-7.4,1,false]]){
  rod(S,steelDark,[x,0,z],[x,5.6,z],.09,.07);rod(S,steelDark,[x,5.6,z],[x,5.75,z+s*1.5],.05);
  B(steelDark,x-.2,x+.2,5.55,5.72,z+s*1.4,z+s*2.1);col(x-.12,x+.12,z-.12,z+.12);
  if(on){const lens=new THREE.Mesh(new THREE.BoxGeometry(.32,.03,.6),new THREE.MeshBasicMaterial({color:0xffb35a}));lens.position.set(x,5.54,z+s*1.75);group.add(lens);
   halo(group,x,5.45,z+s*1.75,3.2,0xff9a3a,.55);var sodium=lens}
 }
 const street=touch?null:light(0xffa048,1.6,26,-3.4,5.3,5.9,false);
 for(const [x,z] of [[-22,8.2],[14,8.2],[30,-7.7]]){rod(S,boardsDark,[x,0,z],[x,7.5,z],.12,.09);B(boardsDark,x-1,x+1,7,7.1,z-.05,z+.05);col(x-.14,x+.14,z-.14,z+.14)}
 for(const [a,b] of [[[-22,6.9,8.2],[14,6.9,8.2]],[[-22,6.9,8.4],[14,6.9,8.4]]]){
  const mid=[(a[0]+b[0])/2,a[1]-.9,(a[2]+b[2])/2];const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a),new THREE.Vector3(...mid),new THREE.Vector3(...b));
  const t=new THREE.Mesh(new THREE.TubeGeometry(curve,16,.012,4),dark);t.castShadow=false;group.add(t)}
 // Payphone and newspaper box by the station, a hydrant at the curb.
 solid(steel,14.9,15.6,0,.15,-8.3,-7.9);B(steelDark,15,15.5,.15,2.05,-8.25,-7.95);B(steel,15.05,15.45,1.1,1.85,-7.95,-7.85);
 solid(phong(0x1e4a8a,30),-7.8,-7.3,0,1.05,-7.55,-7.1,{low:1,top:1.05});
 solid(phong(0x9a2216,40),11.2,11.5,0,.75,-6.2,-5.9,{low:1,top:.75});
 sign(13.2,2.4,-7.83,0,.9,.25,plate('CALLE PRINCIPAL','','#1e4a2a','#f0f0e0'));
 // ---------- the sheriff's cruiser (light bar off) ----------
 const car=new THREE.Group();car.position.set(-19.5,0,-3.4);group.add(car);
 // Keep the street silhouette and sight lines while the model streams and beyond the light bar's reach.
 const distant=new THREE.Group();car.add(distant);
 B(black,1.04,2.55,.32,.92,-.97,.97,distant);B(white,-1.04,1.04,.32,.96,-.97,.97,distant);B(black,-2.55,-1.04,.32,.95,-.97,.97,distant);
 B(glass,-1.2,.95,.96,1.42,-.8,.8,distant);B(white,-1.05,.8,1.42,1.48,-.78,.78,distant);
 for(const x of [-1.6,1.6])for(const z of [-.88,.88])rod(distant,rubber,[x,.36,z-.13],[x,.36,z+.13],.36,.36,8);
 let patrol=null;
 model('station_street_cruiser',m=>{patrol=m;car.add(m);distant.visible=false});
 const siren=[phong(0x4a0806,60,0x444444),phong(0x08104a,60,0x444444)];
 B(siren[0],-.28,-.02,1.51,1.63,-.64,-.06,car);B(siren[1],-.28,-.02,1.51,1.63,.06,.64,car);
 rod(car,black,[-2.2,1,-.6],[-2.25,2,-.6],.006);
 for(const s of [-1,1])sign(-.06,.614,s*.99,s>0?0:pi,1.67,.372,(g,w,h)=>{
  const cx=w*.18,cy=h*.5;
  g.strokeStyle='#603c10';g.lineWidth=h*.025;g.fillStyle='#dda641';g.beginPath();
  for(let i=0;i<12;i++){const a=i*pi/6-pi/2,r=i%2?h*.258:h*.465;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}
  g.closePath();g.fill();g.stroke();g.beginPath();g.arc(cx,cy,h*.198,0,2*pi);g.stroke();
  text(g,'09',cx,cy,h*.205,'#1a1a1a');text(g,'SHERIFF',w*.62,h*.36,h*.53,'#192731');text(g,'CONDADO DE SANTA INÉS',w*.62,h*.79,h*.183,'#192731')},false,car);
 {const sh=new THREE.Mesh(new THREE.PlaneGeometry(5.8,2.6),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.6,depthWrite:false,map:canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)})}));
  sh.rotation.x=-pi/2;sh.position.set(-19.5,.012,-3.4);group.add(sh)}
 col(-22.15,-16.85,-4.45,-2.35,{low:1,top:1.5});
 // ---------- props from the CC0 set ----------
 put('barrel',14.6,0,-35.3,.4,.3);put('barrel',15.2,0,-34.5,1.9,.3);put('barrel',-2.3,0,-31.3,1,.3);
 put('crate',-11.2,0,-27,.1,.45);put('crate',-11.15,.66,-27,-.2);
 // ---------- interactables ----------
 const item=(kind,id,label,mesh,x,y,z)=>{mesh.position.set(x,y,z);group.add(mesh);items.push({kind,id,label,x,y,z,mesh});return mesh};
 {const r=new THREE.Group();cube(r,dark,0,.05,0,.34,.1,.24);
  r.add(sign(0,.05,.121,0,.32,.08,(g,w,h)=>{g.fillStyle='#111';g.fillRect(0,0,w,h);g.fillStyle='#d8a040';g.fillRect(w*.05,h*.25,w*.35,h*.5);text(g,'CANAL 9',w*.22,h/2,h*.4,'#2a1a08');for(const x of [.55,.7,.85]){g.fillStyle='#888';g.beginPath();g.arc(w*x,h/2,h*.3,0,7);g.fill()}},false,r));
  cube(r,dark,.24,.02,.06,.07,.04,.12);rod(r,dark,[.16,.04,.1],[.24,.02,.06],.006);
  item('use','radio','Usar la radio',r,-7.9,.76,-13.15)}
 {const f=new THREE.Group();cube(f,steel,0,0,0,.5,.7,.14);cube(f,steelDark,0,0,.075,.44,.62,.02);cube(f,dark,.12,-.08,.11,.05,.18,.05).rotation.z=.5;
  item('use','breaker','Revisar la caja de fusibles',f,3.2,1.45,-25.77)}
 {const g=new THREE.Group();const red=glow(0x8a1a12);cube(g,red,0,.25,0,.36,.48,.17);cube(g,M.dark,0,.52,-.03,.22,.05,.05);rod(g,M.dark,[.12,.5,.05],[.15,.58,.06],.025);for(const a of [-1,1])cube(g,glow(0x61170e),0,.25,.088,.025,.4,.01).rotation.z=a*.78;g.rotation.y=.4;
  item('obj','fuel','Tomar el bidón de combustible',g,13.4,0,-34.6)}
 {const g=new THREE.Group();g.rotation.z=pi/2;rod(g,glow(0xe8e2d4),[0,0,0],[0,.05,0],.011);cube(g,glow(0x8a8a86),0,.06,0,.024,.016,.024);rod(g,glow(0x9a9a96),[0,.068,0],[0,.095,0],.007);
  item('obj','plug','Tomar la bujía',g,5.65,1.345,-14.5)}
 {const g=new THREE.Group();cube(g,dark,0,0,0,.18,.12,.08);rod(g,glow(0x8a1a12),[.09,.03,.05],[.16,.03,.14],.012);
  item('use','generator','Arrancar el generador',g,-.25,.62,-34.52)}
 {const g=new THREE.Group();cube(g,glow(0x9a1c16),0,.025,0,.09,.05,.055);cube(g,glow(0xe8e2d4),0,.052,0,.09,.004,.055);g.rotation.y=.6;
  item('obj','cigarros','Tomar los cigarros',g,9.6,.05,-9.2)}
 {const g=new THREE.Group();rod(g,dark,[0,.03,-.12],[0,.03,.1],.03);halo(g,0,.03,.12,.9,0xfff2c8,.9);g.rotation.y=2.2;
  item('obj','linterna','Recoger la linterna de Reyes',g,6.2,.03,-16.2)}
 {const g=new THREE.Group(),brass=glow(0xb08a3a);const r=new THREE.Mesh(new THREE.TorusGeometry(.05,.008,5,14),brass);r.rotation.x=pi/2;g.add(r);
  for(let i=0;i<3;i++)cube(g,brass,.03+i*.02,0,.06+i*.012,.016,.006,.09).rotation.y=i*.5-.4;
  item('obj','llavero','Tomar las llaves',g,-9.6,.78,-10.6)}
 for(const [x,y,z] of [[-3.3,.76,-13.3],[3.3,.47,-23.4],[2.6,.98,-34.6]]){const g=new THREE.Group();const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.18,10),glow(0x2b5f2b));c.position.y=.09;g.add(c);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.03,8),glow(0xc08a40));t.position.y=.19;g.add(t);item('bat','b','Tomar batería',g,x,y,z)}
 const bottleGlass=new THREE.MeshLambertMaterial({color:0x2f5a34,emissive:0x2f5a34,emissiveIntensity:.15,transparent:true,opacity:.86});
 for(const [x,y,z] of [[-9.6,.52,-8.4],[-8,.05,-31],[-10.6,.05,-16.6]]){const g=new THREE.Group();rod(g,bottleGlass,[0,0,0],[0,.2,0],.045);rod(g,bottleGlass,[0,.2,0],[0,.29,0],.045,.016);g.rotation.z=pi/2;item('bottle','botella','Tomar botella',g,x,y,z)}
 marks.push({x:-11.83,y:1.75,z:-17.6,yaw:pi/2},{x:1.95,y:1.6,z:-30.32,yaw:0});
 // ---------- hiding places ----------
 // Each spot fits the engine's 1.3 x 0.8 m hiding box; `mesh` is the matching furniture, built without a collider.
 function hide(kind,x,z,yaw,build){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;group.add(g);build(g);hides.push({x,z,yaw,kind,mesh:g})}
 hide('locker',6.9,-21.6,-pi/2,g=>{model('station_locker_blue',m=>{m.position.x=-.3;g.add(m)});cube(g,steel,.32,.95,-.02,.56,1.9,.55);const d=new THREE.Mesh(new THREE.PlaneGeometry(.54,1.86),locker);d.position.set(.32,.95,.26);g.add(d)});
 hide('desk',-11.4,-13,pi/2,g=>{desk(0,0,1.6,.8,0,g);B(boardsDark,-.8,.8,0,.7,-.4,-.36,g)});
 // Street cover: a trash bin round the corner in the side passage east of the station, so a hunt started out on the
 // street can be broken off there; 7 m past the creature's roam point at the passage mouth.
 hide('dumpster',15.4,-19,-pi/2,g=>{cube(g,dumpster,0,.6,0,1.3,1.2,.8);cube(g,dumpster,0,1.24,-.02,1.36,.07,.86)});
 hide('shelf',11.4,-11.5,-pi/2,g=>{B(cardboard[1],-.62,-.3,0,.5,-.3,.2,g);B(cardboard[0],.25,.6,0,.38,-.3,.15,g);B(cardboard[2],-.6,-.32,.5,.8,-.28,.1,g);
  const tarp=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.5),new THREE.MeshLambertMaterial({color:0x2e3a2c,side:THREE.DoubleSide}));tarp.position.set(.2,1.45,-.25);g.add(tarp)});
 // ---------- merge the static meshes ----------
 S.updateMatrixWorld(true);
 const byMat=new Map();
 S.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){if(!byMat.has(o.material))byMat.set(o.material,[]);byMat.get(o.material).push(o)}});
 const P=new THREE.Vector3(),N=new THREE.Vector3(),nm=new THREE.Matrix3(),rel=new THREE.Matrix4(),inv=new THREE.Matrix4().copy(group.matrixWorld).invert();
 // The Cycles atlas has the floor below eighteen unfolded wall strips.
 const bounce=new THREE.TextureLoader().load('assets/station_light.webp');
 const wallZ=[-8.15,-14.85,-15.15,-17.35,-17.65,-25.85];
 const wallX=[-11.85,-8.15,-7.85,-4.15,-3.85,1.85,2.15,3.85,4.15,7.35,7.65,11.85];
 const mapped=[lino,linoBrown,grimeTile,paintLow,paintUp,peel,cellWall,stripe];
 for(const [mat,list] of byMat){
  let nv=0,ni=0;for(const o of list){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=new Uint32Array(ni),tile=mat.userData.tile;
  let v=0,i=0;
  for(const o of list){
   const g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;
   rel.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(rel);
   for(let k=0;k<pa.count;k++){
    P.fromBufferAttribute(pa,k).applyMatrix4(rel);N.fromBufferAttribute(na,k).applyMatrix3(nm).normalize();
    pos[(v+k)*3]=P.x;pos[(v+k)*3+1]=P.y;pos[(v+k)*3+2]=P.z;nor[(v+k)*3]=N.x;nor[(v+k)*3+1]=N.y;nor[(v+k)*3+2]=N.z;
    if(tile){const ax=Math.abs(N.x),ay=Math.abs(N.y),az=Math.abs(N.z);
     uv[(v+k)*2]=(ax>=ay&&ax>=az?P.z:P.x)/tile;uv[(v+k)*2+1]=(ay>ax&&ay>=az?P.z:P.y)/tile}
    else if(ua){uv[(v+k)*2]=ua.getX(k);uv[(v+k)*2+1]=ua.getY(k)}
   }
   if(g.index)for(let k=0;k<g.index.count;k++)idx[i++]=g.index.getX(k)+v;else for(let k=0;k<pa.count;k++)idx[i++]=k+v;
   v+=pa.count;g.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingSphere();
  if(mapped.includes(mat)){
   const floor=[lino,linoBrown,grimeTile].includes(mat),uv2=[];
   for(let k=0;k<pos.length;k+=3){
    const x=pos[k],y=pos[k+1],z=pos[k+2];
    if(floor){uv2.push((x+12)/24,(-8-z)*.02);continue}
    const across=Math.abs(nor[k+2])>.9;
    const row=across?wallZ.findIndex(v=>Math.abs(v-z)<.01):wallX.findIndex(v=>Math.abs(v-x)<.01);
    if(row<0){uv2.push(.001,.001);continue}
    uv2.push(across?(x+12)/24:(z+26)/18,.366+(row+(across?0:6))*.035+y*.03/ROOM);
   }
   geo.setAttribute('uv2',new THREE.Float32BufferAttribute(uv2,2));
   mat.lightMap=bounce;mat.lightMapIntensity=.58;
  }
  const m=new THREE.Mesh(geo,mat);m.castShadow=!mat.isMeshBasicMaterial&&!mat.transparent;m.receiveShadow=true;group.add(m);
 }
 group.remove(S);
 // ---------- power, flicker ----------
 let power=true;
 function setPower(on){
  for(const m of mapped)m.lightMapIntensity=on?.58:0;
  power=!!on;for(const l of lights)if(l.userData.power)l.intensity=power?l.userData.base:0;
  tube.color.setHex(power?0xeef6ff:0x15191c);bulbMat.color.setHex(power?0xffd9a0:0x1a1714);bulbGlow.visible=shedGlow.visible=yardGlow.visible=power;blinds.color.setHex(power?0x8d968a:0x0e1112);
 }
 // The storm sky over the street: the farm's dome and its material, kept centred on the eye.
 const dome=ctx.sky&&new THREE.Mesh(ctx.sky.geometry,ctx.sky.material);if(dome){dome.castShadow=dome.receiveShadow=false;group.add(dome)}
 return {
  id:'station',group,cols,
  bounds:{x0:-40,x1:40,z0:-40,z1:28},
  interior:false,
  fog:{color:0x121a1f,density:.05},
  ambient:{color:0x6f8494,intensity:.3},
  spawns:{arrival:{x:-15.5,z:-2.4,yaw:-1.12},office:{x:-4,z:-9.4,yaw:0},interview:{x:-.4,z:-18.6,yaw:0},shed:{x:0,z:-32,yaw:Math.PI}},
  points:{bell:{x:TX,z:6.6,r:4},interview:{x:-.9,z:-20.2,r:2.6},generator:{x:0,z:-33.3,r:1.7},
   cells:{x:-6,z:-18.4,r:2},office:{x:-4.5,z:-9.5,r:3},records:{x:8,z:-12.8,r:2.5},passage:{x:14,z:-12,r:2.5},west:{x:-30,z:1,r:3}},
  items,hides,marks,
  creature:{spawn:{x:-11.5,z:-33.5},flight:false},
  roofs,ceilingAt,
  surfaceAt(x,z){return roofs.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)?'wood':puddles.some(([px,pz,w,d])=>((x-px)/w)**2+((z-pz)/d)**2<1)?'water':'asphalt'},
  bell,prisoner,cruiser:car,siren,setPower,lights,
  update(dt,t,eye){
   if(patrol){patrol.visible=eye.distanceToSquared(car.position)<26*26;distant.visible=!patrol.visible}
   // Furniture beyond 18 metres is behind the station walls from the street and alley.
   for(const prop of roomProps)prop.visible=eye.distanceToSquared(prop.position)<18*18;
   rainTime.value=t;if(dome)dome.position.copy(eye);
   torso.scale.y=1+.02*Math.sin(t*1.1);
   if(sodium){const f=Math.random()<.03?.25:1;sodium.material.color.setHex(f<1?0x5a3a1a:0xffb35a);if(street)street.intensity=1.5*f}
   if(!power)return;
   // The office tube stutters now and then; red light pulses slowly.
   const stutter=(t%9)<.35&&Math.random()<.5;office.intensity=stutter?.2:office.userData.base;
   red.intensity=red.userData.base*(.85+.15*Math.sin(t*2));
  }
 };
}
