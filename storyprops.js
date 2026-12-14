// Farm pieces the campaign adds: the chapel drain, the black truck, Deputy Reyes,
// Nico's silhouette, the farmhouse phone and CB radio, the barn fuse, the chapel-yard evidence
// and the dressed post for the epilogue. Every mesh is built here; game.js decides when it shows.
function buildStoryProps({scene,farm,props,M,cols,touch,canvasTex}){
 const {cube,rod,halo}=farm;
 const lambert=c=>new THREE.MeshLambertMaterial({color:c});
 const black=lambert(0x070707),rust=lambert(0x6a3218),concrete=farm.surface('stone',0x77736b);
 const glow=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15});

 // Drain: a concrete box against the chapel's east wall, a rusted grate, a shaft and the downpipe.
 const drain=new THREE.Group();drain.position.set(-8.3,0,-76);scene.add(drain);
 for(const [x,z,w,d] of [[0,-.55,1.25,.15],[0,.55,1.25,.15],[-.55,0,.15,1.25],[.55,0,.15,1.25]])cube(drain,concrete,x,.13,z,w,.26,d);
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,4,12,1,true),new THREE.MeshBasicMaterial({color:0x020202,side:THREE.BackSide}));
 shaft.position.y=-1.9;drain.add(shaft);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(.48,12),new THREE.MeshBasicMaterial({color:0x010101}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-3.8;drain.add(floor);
 const grate=new THREE.Group();grate.position.y=.25;drain.add(grate);
 for(let i=-2;i<=2;i++)cube(grate,rust,i*.2,0,0,.05,.04,1.02);
 for(const z of [-.32,.32])cube(grate,rust,0,.02,z,1.02,.03,.05);
 rod(drain,rust,[-.62,5,-.2],[-.62,.5,-.2],.08);rod(drain,rust,[-.62,.5,-.2],[-.3,.3,-.15],.08);

 // Tyre ruts from behind the chapel across the road and into the east corn.
 const mud=new THREE.MeshBasicMaterial({color:0x080604,transparent:true,opacity:.55,depthWrite:false});
 const route=[[-12,-87.5],[14,-93],[38,-90],[56,-96],[70,-97.5]];
 for(let i=1;i<route.length;i++)for(const s of [-.85,.85]){
  const a=new THREE.Vector2(route[i-1][0],route[i-1][1]+s),b=new THREE.Vector2(route[i][0],route[i][1]+s),len=a.distanceTo(b);
  const rut=new THREE.Mesh(new THREE.PlaneGeometry(len+.4,.32),mud);
  rut.rotation.set(-Math.PI/2,0,-Math.atan2(b.y-a.y,b.x-a.x));rut.position.set((a.x+b.x)/2,.03,(a.y+b.y)/2);rut.renderOrder=1;scene.add(rut);
 }
 // Where the ruts stop: a burst sack spilling straw, and a wristwatch on top.
 const dropped=new THREE.Group();
 {const s=new THREE.Mesh(new THREE.SphereGeometry(.4,9,6),M.hay);s.scale.set(1.3,.42,.9);s.position.set(-.5,.16,.3);dropped.add(s);
  for(let i=0;i<9;i++)cube(dropped,M.hay,-.9+i*.18,.02,.6-((i*7)%5)*.18,.04,.02,.32).rotation.y=i*.7;
  const strap=new THREE.Mesh(new THREE.TorusGeometry(.045,.008,4,12),black);strap.rotation.x=Math.PI/2;strap.position.y=.03;dropped.add(strap);
  const face=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.01,12),glow(0xb9b2a0));face.position.y=.04;dropped.add(face)}
 // Vehicles stay hidden until a cutscene places them. The tow truck stands in for the black truck:
 // swap `blacktruck.glb` for a better model without touching any cue.
 function vehicle(file,tint){
  const g=new THREE.Group();g.visible=false;scene.add(g);
  props.model(file,m=>{
   if(tint)m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(tint);o.material.shininess=24;o.material.specular?.setHex(0x141414)}});
   m.rotation.y=Math.PI;g.add(m)});// the CC0 models face +Z
  return g
 }
 const rival=vehicle('blacktruck',0x0a0a0b);
 // The group's front is local -Z, like the player's truck. Seen mostly as glare: hot cores in a wide bloom.
 const lights=[-1,1].flatMap(s=>[halo(rival,s*.78,1.05,-2.8,3,0xfff4d8,1),halo(rival,s*.78,1.05,-2.9,6.5,0xffe6b8,.3)]);
 const tails=[-1,1].map(s=>halo(rival,s*.82,1,2.7,1.6,0xff2a12,.9));
 let beam=null;
 if(!touch){beam=new THREE.SpotLight(0xfff0d0,0,45,.5,.7,1);beam.position.set(0,1.1,-2.7);beam.target.position.set(0,0,-22);rival.add(beam,beam.target)}
 function rivalLights(on){for(const h of lights)h.visible=on;for(const h of tails)h.visible=on;if(beam)beam.intensity=on?2.6:0}
 rivalLights(false);
 // Its windows are painted black: matte panels over the model's windshield and cab windows.
 {const paint=new THREE.MeshBasicMaterial({color:0x030303});
  const w=new THREE.Mesh(new THREE.PlaneGeometry(1,.36),paint);w.position.set(0,1.8,-1.22);w.rotation.set(.61,Math.PI,0);rival.add(w);
  for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(.62,.36),paint);p.position.set(s*.76,1.82,-.72);p.rotation.order='ZYX';p.rotation.set(0,s*Math.PI/2,s*.3);rival.add(p)}}

 // Nico: a young man in a mustard jacket and a ball cap.
 // Legs and head hang from pivots so the lift cue can carry him limp under the creature.
 // Mustard duck canvas: twill, double-stitched seams, faded wear and grime; shared by Nico and the post.
 const jacket=new THREE.MeshLambertMaterial({color:0x8c8070,side:THREE.DoubleSide,map:canvasTex(touch?128:256,touch?128:256,(g,w,h)=>{
  g.fillStyle='#a8822e';g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(60,40,8,.22)';g.lineWidth=1;for(let i=-h;i<w;i+=3){g.beginPath();g.moveTo(i,h);g.lineTo(i+h,0);g.stroke()}
  for(let i=0;i<40;i++){const x=Math.random()*w,y=Math.random()*h,r=w*(.04+Math.random()*.12),q=g.createRadialGradient(x,y,0,x,y,r),pale=i%3===0;
   q.addColorStop(0,pale?'rgba(230,205,140,.28)':'rgba(40,26,6,.3)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  g.strokeStyle='rgba(50,32,6,.55)';g.setLineDash([3,3]);for(const x of [w*.25,w*.27,w*.75,w*.77]){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
  g.setLineDash([]);for(let i=0;i<6;i++){g.fillStyle='rgba(20,12,2,.7)';g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*2,Math.random()*3,0,7);g.fill()}
 },2)}),denimDark=lambert(0x101318);
 // Keep the original silhouettes on the cue pivots while the textured cast streams in.
 // Natural skin with a modelled face; the brim or hat and the scene's light put it in shadow. `top` is 'cap' (Nico) or 'hat' (Reyes).
 function figure(coat,trousers,top){
  const g=new THREE.Group(),upper=new THREE.Group();upper.position.y=.92;g.add(upper);
  const skin=lambert(top==='hat'?0x8a5e44:0x9c6c4e),hair=lambert(0x17110d),boot=lambert(0x241a12),shirt=lambert(0x222427),felt=lambert(top==='hat'?0x4a3e2c:0x4a1e1a),shade=lambert(0x2a1810);
  const ball=(p,m,x,y,z,sx,sy,sz,w=10,h=8)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(1,w,h),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o};
  const lathe=(p,m,pts,n)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),n),m);p.add(o);return o};
  // Legs: thigh, knee and shin, a boot on a sole.
  const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.1,.94,0);g.add(l);
   rod(l,trousers,[0,.02,0],[s*.015,-.46,.02],.088,.068,10);ball(l,trousers,s*.015,-.46,.02,.068,.075,.072,8,6);
   rod(l,trousers,[s*.015,-.46,.02],[s*.025,-.82,0],.066,.06,10);
   ball(l,boot,s*.025,-.865,.04,.066,.065,.145,10,6);cube(l,black,s*.025,-.925,.045,.125,.03,.3);return l});
  // Jacket: a lathe body flattened front to back, open over a dark shirt, with pockets, collar and a hood fold.
  const body=lathe(upper,coat,[[.2,-.1],[.205,-.02],[.185,.12],[.2,.3],[.225,.45],[.215,.56],[.15,.64],[.075,.69]],14);body.scale.z=.64;
  cube(upper,shirt,0,.33,.128,.07,.56,.02);for(const s of [-1,1]){cube(upper,coat,s*.05,.3,.133,.025,.62,.02);cube(upper,coat,s*.12,.04,.125,.1,.11,.025)}
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.095,.035,5,12),coat);collar.rotation.x=Math.PI/2;collar.position.y=.65;upper.add(collar);
  ball(upper,shirt,0,.63,-.1,.12,.07,.075,10,6);
  // Arms: shoulder, sleeve, elbow, forearm, cuff and a hand with its thumb.
  const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.25,.58,0);upper.add(a);
   ball(a,coat,0,0,0,.066,.07,.066,10,8);rod(a,coat,[0,0,0],[s*.03,-.29,.02],.07,.062,10);ball(a,coat,s*.03,-.29,.02,.062,.065,.062,8,6);
   rod(a,coat,[s*.03,-.29,.02],[s*.05,-.53,.04],.06,.055,10);rod(a,coat,[s*.05,-.53,.04],[s*.052,-.56,.042],.06,.06,10);
   ball(a,skin,s*.055,-.62,.045,.038,.062,.026,8,6);ball(a,skin,s*.035,-.6,.068,.014,.032,.014,6,4).rotation.z=-s*.4;return a});
  // Head: neck, skull, ears and hair, then the cap or the hat.
  const head=new THREE.Group();head.position.y=.68;upper.add(head);
  rod(head,skin,[0,0,0],[0,.11,.01],.048,.045,8);ball(head,skin,0,.205,.012,.098,.122,.11,16,12);
  for(const s of [-1,1])ball(head,skin,s*.098,.2,0,.018,.032,.014,6,4);
  // Face read at 3-6 m: a brow ridge over shadowed sockets, a nose, cheekbones and a jaw that squares the chin.
  ball(head,skin,0,.238,.098,.084,.02,.03,10,4);for(const s of [-1,1]){ball(head,shade,s*.036,.215,.1,.024,.013,.012,8,4);ball(head,skin,s*.052,.18,.088,.03,.022,.03,6,4)}
  ball(head,skin,0,.19,.122,.016,.034,.024,6,4);ball(head,skin,0,.128,.062,.07,.05,.068,10,6);cube(head,shade,0,.148,.122,.04,.007,.006);
  ball(head,hair,0,.222,-.018,.104,.112,.106,14,10);for(const s of [-1,1])ball(head,hair,s*.082,.17,-.02,.03,.055,.05,6,4);
  ball(head,hair,0,.15,-.07,.07,.05,.045,8,5);// the nape, under the cap's back
  if(top==='hat'){const brim=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.014,16),felt);brim.position.set(0,.3,.01);head.add(brim);
   rod(head,felt,[0,.3,.01],[0,.4,.01],.1,.075,12);ball(head,hair,0,.162,.118,.034,.01,.012,8,4)}
  else{ball(head,felt,0,.27,.005,.112,.07,.118,14,7);ball(head,felt,0,.255,.105,.09,.012,.075,12,4);// crown, then the brim
   ball(head,felt,0,.338,.005,.014,.008,.014,6,3);ball(head,hair,0,.245,-.112,.028,.022,.01,8,4);cube(head,shade,0,.232,-.114,.06,.008,.008)}// button, the strap gap and its band
  g.visible=false;scene.add(g);return Object.assign(g,{upper,arms,legs,head})
 }
 const nico=figure(jacket,denimDark,'cap');
 // Deputy Reyes, for the chapter 6 intro: khaki uniform shirt, dark trousers, a campaign hat.
 const reyes=figure(lambert(0x6e6248),lambert(0x1c1d1f),'hat');
 // His flashlight, dropped down the drain in the fall scene.
 const torch=new THREE.Group();torch.visible=false;scene.add(torch);
 rod(torch,M.metal,[0,0,-.1],[0,0,.1],.025);halo(torch,0,0,.11,.5,0xfff2c8,.9);

 // The wrapped bundle the figure feeds into the drain.
 const sack=new THREE.Group();sack.visible=false;scene.add(sack);
 cube(sack,M.hay,0,0,0,.45,.9,.4).rotation.z=.2;rod(sack,black,[-.2,.3,0],[.2,.34,0],.02);

 // The scarecrow on the empty post at dawn, wearing Nico's jacket. Local -Z faces the epilogue camera.
 // Crossbar runs y 2.62 at x -1.25 to 2.5 at x 1.25; the post top is at y 3.4.
 const dressed=new THREE.Group();dressed.visible=false;
 const barY=x=>2.56-.048*x,seg=touch?10:16;
 // Body: an open-fronted tube shaped neck, shoulders, chest and hem, with fold ripples and a sagging, uneven hem.
 {const geo=new THREE.CylinderGeometry(1,1,1,seg,touch?6:9,true,Math.PI+.35,2*Math.PI-.7),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i)+.5,z=pos.getZ(i),a=Math.atan2(x,z);// y 0 hem, 1 collar
   const r=y>.86?.13+(1-y)/.14*.17:.3-.06*Math.min(1,(.86-y)/.3)+.03*(1-Math.min(1,y/.25));
   const fold=1+.1*Math.sin(a*6+y*3)*(1-y*.6)+.04*Math.sin(a*13-y*7);
   const lapel=Math.PI-Math.abs(a)<.75&&y>.5&&y<.88?1.18:1;// the open front's edges turn out as lapels
   pos.setXYZ(i,x*r*fold*lapel*(y>.86?1:1.05),1.72+y*.98-(y<.1?.05*(1+Math.sin(a*3)):0)-.04*Math.sin(a)*(1-y),z*r*fold*.58)}
  geo.computeVertexNormals();dressed.add(new THREE.Mesh(geo,jacket))}
 // Collar turned up around the back of the neck.
 {const c=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,5,seg,Math.PI*1.5),jacket);c.rotation.set(Math.PI/2,0,Math.PI*1.25);c.position.y=2.69;c.scale.set(1.05,.62,1.6);dressed.add(c);
  // Straw stuffing fills the open front around the post.
  rod(dressed,M.hay,[0,1.78,0],[0,2.62,0],.16,.12)}
 // Empty sleeves hung over the crossbar: flattened, wrinkled, the cuffs flopping down past the bar's end.
 for(const s2 of [-1,1]){
  const curve=new THREE.CatmullRomCurve3([[.24,2.62],[.5,barY(s2*.5)+.01],[.82,barY(s2*.82)],[1.0,barY(s2)-.1],[1.06,barY(s2)-.34]].map(([x,y])=>new THREE.Vector3(s2*x,y,.01)));
  const n=touch?10:18,rs=touch?6:8,geo=new THREE.TubeGeometry(curve,n,.1,rs,false),pos=geo.attributes.position,c=new THREE.Vector3();
  for(let i=0;i<=n;i++){curve.getPointAt(i/n,c);const u=i/n;
   for(let j=0;j<=rs;j++){const k=i*(rs+1)+j,x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k);
    const w=(1-.25*u)*(1+.1*Math.sin(u*37+j*1.7)+.06*Math.sin(u*13));// taper to the cuff, crumpled
    const dy=(y-c.y)*w,hang=dy<0?1.6:1;pos.setXYZ(k,c.x+(x-c.x)*w,c.y+dy*hang,c.z+(z-c.z)*w*.75)}}
  geo.computeVertexNormals();dressed.add(new THREE.Mesh(geo,jacket));
  for(let t=0;t<3;t++)rod(dressed,M.hay,[s2*1.06,barY(s2)-.4,.01],[s2*(1.04+.05*(t-1)),barY(s2)-.55-.04*t,.03*(t-1)],.02,.004);
 }
 // Straw spilling from the hem and two thin bundles for legs.
 for(let t=0;t<7;t++){const a=Math.PI*.15+t*.25;rod(dressed,M.hay,[Math.sin(a)*.25,1.72,Math.cos(a)*.15],[Math.sin(a)*.29,1.52-.06*(t%3),Math.cos(a)*.17],.022,.004)}
 for(const s2 of [-1,1])rod(dressed,M.hay,[s2*.1,1.7,0],[s2*.14,1.05,-.02],.045,.015);
 // Head: a worn sack pulled over the post top, bulging low, tied at the neck with the mouth of the bag hanging.
 {const prof=[[.05,-.24],[.12,-.2],[.2,-.1],[.215,0],[.2,.1],[.16,.19],[.09,.25],[0,.27]];
  const geo=new THREE.LatheGeometry(prof.map(([r,y])=>new THREE.Vector2(r,y)),seg).rotateY(Math.PI),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x),top=THREE.MathUtils.smoothstep(y,.12,.27);
   const k=1+.08*Math.sin(a*3+y*9)+.07*Math.sin(a*5-y*4)+.3*top*Math.abs(Math.cos(a))**8;
   pos.setXYZ(i,x*k,y-.05*top*(1-Math.abs(Math.cos(a))**4),z*k*.9)}
  geo.computeVertexNormals();
  const head=new THREE.Mesh(geo,farm.surface('sack',0xb8a68a,1,1,.02));head.position.set(0,3.16,0);head.rotation.set(.12,0,.1);dressed.add(head);
  const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.06,.13,.1,seg,1,true),head.material);skirt.material.side=THREE.DoubleSide;skirt.position.set(0,2.88,0);dressed.add(skirt);
  const tie=new THREE.Mesh(new THREE.TorusGeometry(.07,.016,4,10),M.dark);tie.rotation.x=Math.PI/2;tie.position.y=2.93;dressed.add(tie);
  // Stitched eyes and mouth on the -Z face, coarse dark thread.
  for(const s2 of [-1,1])for(const r of [-.8,.8])cube(head,black,s2*.075,.04,-.2,.09,.014,.014).rotation.z=r;
  for(let k=-2;k<=2;k++)cube(head,black,k*.035,-.08,-.2,.012,.045,.012);cube(head,black,0,-.08,-.203,.16,.01,.01);
 }
 // Blender parts have their origins at the existing joints. Preserve each pivot and
 // its current pose even if the download completes during the lift.
 props.model('campaign_cast',cast=>{
  const parts={post:dressed};
  for(const [id,actor] of Object.entries({nico,reyes})){
   const [armL,armR]=actor.arms,[legL,legR]=actor.legs;
   for(const [part,pivot] of Object.entries({upper:actor.upper,head:actor.head,armL,armR,legL,legR}))
    parts[id+'_'+part]=pivot;
  }
  if(!Object.keys(parts).every(name=>cast.getObjectByName(name)?.isMesh))return;
  for(const [name,pivot] of Object.entries(parts)){
   const mesh=cast.getObjectByName(name);
   mesh.position.set(0,0,0);
   for(const old of [...pivot.children])if(old.isMesh)pivot.remove(old);
   pivot.add(mesh);
  }
 });
 // The chapel bell in the tower's front belfry (the louvres at y 9.7 to 11.2, face z -61.4): a dark
 // opening and a bronze bell that swings side to side when it tolls.
 cube(scene,black,-14,10.45,-61.24,1.5,1.55,.02);cube(scene,M.wood2,-14,11.15,-61.12,1.7,.12,.3);
 const bell=new THREE.Group();bell.position.set(-14,11.08,-60.98);bell.scale.setScalar(1.2);scene.add(bell);
 {const prof=[[.02,0],[.12,-.02],[.17,-.1],[.19,-.25],[.22,-.42],[.29,-.55],[.31,-.6],[.27,-.6],[.23,-.56]].map(([r,y])=>new THREE.Vector2(r,y));
  const b=new THREE.Mesh(new THREE.LatheGeometry(prof,touch?12:20),new THREE.MeshPhongMaterial({color:0x8a6a38,specular:0xb09060,shininess:60,emissive:0x1c1206,side:THREE.DoubleSide}));bell.add(b);
  rod(bell,M.dark,[0,-.05,0],[0,-.5,0],.015);const clap=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),M.dark);clap.position.y=-.52;bell.add(clap)}
 props.model('valley_details',set=>{
  const bronze=set.getObjectByName('farm_chapel_bell');
  bronze.material=bronze.material.clone();bronze.material.emissive.setHex(0x261605);bronze.material.shininess=48;
  bell.clear();bell.add(bronze);
  grate.clear();grate.add(set.getObjectByName('farm_chapel_grate'));
  const markers=scene.getObjectByName('farm_cemetery_tablet'),stone=set.getObjectByName('farm_cemetery_tablet');
  stone.geometry.boundingSphere=markers.geometry.boundingSphere;
  markers.geometry=stone.geometry;markers.material=stone.material;
 });
 // Farmhouse: a wall phone by the kitchen door and the old CB radio on a shelf.
 const phone=new THREE.Group();cube(phone,black,0,0,0,.08,.3,.2);cube(phone,M.metal,.05,.06,0,.04,.06,.16);
 cube(scene,M.wood2,-37.8,.45,34.9,.8,.9,.5);cols.push({x0:-38.2,x1:-37.4,z0:34.65,z1:35.15,low:1,top:.9});
 const radio=new THREE.Group();cube(radio,M.metal,0,.11,0,.46,.22,.3);cube(radio,glow(0xc98a2a),.12,.13,.152,.12,.05,.01);
 rod(radio,M.metal,[-.18,.22,-.1],[-.2,.75,-.12],.008);
 // Chapel yard evidence: a scrap of sacking, a long black feather and a mark on the ruts.
 const cloth=new THREE.Group();cube(cloth,M.hay,0,.01,0,.42,.02,.3).rotation.y=.5;
 const feather=new THREE.Group();cube(feather,black,0,.01,0,.05,.012,.62).rotation.y=-.7;
 const tracks=new THREE.Object3D();

 return {bell,drain,grate,rival,rivalLights,reyes,nico,torch,sack,dressed,phone,radio,dropped,cloth,feather,tracks};
}
