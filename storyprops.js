// Farm pieces the campaign adds: the chapel drain, the black truck, Deputy Reyes,
// Nico and the victims, the farmhouse phone and CB radio, the barn fuse, the chapel-yard evidence
// and the dressed post for the epilogue. The scene cues live in game.js.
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

 // All five people share the same mesh buffers, with independent joints and clothing.
 function figure(parent){
  const g=new THREE.Group(),upper=new THREE.Group(),head=new THREE.Group();
  const arms=[],legs=[];
  parent.add(g);g.add(upper);upper.add(head);
  upper.position.y=.92;head.position.y=.68;
  for(const s of [-1,1]){
   const arm=new THREE.Group(),leg=new THREE.Group();
   arm.position.set(s*.225,.57,0);leg.position.set(s*.1,.94,0);
   upper.add(arm);g.add(leg);arms.push(arm);legs.push(leg);
  }
  g.visible=false;
  return Object.assign(g,{upper,head,arms,legs})
 }
 const nico=figure(scene),reyes=figure(scene),dressed=figure(scene);
 const victim=new THREE.Group(),waiting=new THREE.Group();
 victim.visible=waiting.visible=false;scene.add(victim,waiting);
 const carried=figure(victim),fallen=figure(waiting);
 for(const body of [carried,fallen]){body.visible=true;body.position.y=-.92}
 const ready=loadActorModel('assets/campaign_cast.glb?v=22').then(({scene:source})=>{
  function outfit(actor,shirt,skin,hat){
   function attach(name,pivot){
    const piece=source.getObjectByName(name).clone();
    piece.position.set(0,0,0);
    piece.traverse(o=>{
     if(!o.isMesh)return;
     const m=o.material,hair=m.name==='Hair',cloth=m.name==='Shirt',face=m.name==='Skin';
     if(m.map)m.map.encoding=THREE.LinearEncoding;
     o.material=new THREE.MeshPhongMaterial({map:m.map,vertexColors:!cloth&&!!o.geometry.attributes.color,
      side:THREE.DoubleSide,alphaTest:hair?.32:0,shininess:face?21:7,specular:face?0x1c1817:0x09090a});
     if(cloth&&!name.startsWith('leg'))o.material.color.setRGB(...shirt);
     if(face)o.material.color.setHex(skin);
     if(name==='gussets')o.material.color.setRGB(...shirt);
     if(face&&actor===reyes&&name==='head'){
      // Broader jaw and dark stubble under the officer's chin.
      o.geometry=o.geometry.clone();
      const {position,color}=o.geometry.attributes;
      for(let i=0;i<position.count;i++){
       const jaw=1-THREE.MathUtils.smoothstep(position.getY(i),.04,.106);
       position.setX(i,position.getX(i)*(1+.065*jaw));
       color.setXYZ(i,color.getX(i)*(1-.31*jaw),color.getY(i)*(1-.26*jaw),color.getZ(i)*(1-.23*jaw));
      }
     }
     o.castShadow=o.receiveShadow=true
    });
    pivot.add(piece);
   }
   const coat=actor===reyes?'uniform':actor===nico||actor===dressed?'jacket':'upper';
   for(const key of [coat,'seams','gussets'])attach(key,actor.upper);
   if(coat==='upper')attach('collar',actor.upper);
   attach('brows',actor.head);
   if(actor===reyes)attach('whiskers',actor.head);
   attach('head',actor.head);
   if(hat)attach(hat,actor.head);
   for(let i=0;i<2;i++){
    const side=i?'R':'L';
    attach('arm'+side,actor.arms[i]);attach('leg'+side,actor.legs[i]);
    if(coat!=='upper')attach(coat+side,actor.arms[i]);
   }
  }
  const ochre=[2.72,1.27,.38];
  outfit(nico,ochre,0xffe0cd,'baseball');
  outfit(reyes,[2.23,1.48,.79],0xe5bb99,'officerHat');
  reyes.scale.set(1.105,1.03,1.07);reyes.head.scale.set(1.04,1.02,1.04);

  outfit(dressed,ochre,0xb4917d);
  outfit(carried,[.59,.83,.87],0xbda794);
  outfit(fallen,[1.24,.58,.4],0x9e7158);
 });
 // The crossbar sits at 2.56 m. His shoulders sag between the two wrists.
 dressed.position.set(0,.965,-.22);dressed.rotation.y=Math.PI;
 dressed.head.rotation.set(.73,-.29,.24);
 dressed.arms[0].rotation.z=-1.56;dressed.arms[1].rotation.z=1.72;
 dressed.legs[0].rotation.set(.14,0,.07);dressed.legs[1].rotation.set(-.07,0,-.12);
 for(const s of [-1,1])rod(dressed,M.dark,[s*.78,1.58+.048*s,-.24],[s*.78,1.58+.048*s,.04],.014);
 waiting.position.set(-7.95,.18,-77.31);waiting.rotation.set(-Math.PI/2,.16,-.94,'YXZ');
 fallen.head.rotation.y=.78;fallen.arms[0].rotation.z=-.86;fallen.arms[1].rotation.z=.3;
 fallen.legs[0].rotation.z=-.18;
 // Let the weight settle, then drop feet first through the open drain.
 function lowerBody(t){
  const bend=THREE.MathUtils.smoothstep(t,0,2.45),fall=Math.max(0,t-2.45);
  victim.position.set(-7.94-.36*bend,1.24-.29*bend-4.905*fall*fall,-76.13+.13*bend);
  victim.rotation.set(.1,1.93,-.51*(1-bend),'YXZ');
  carried.upper.rotation.x=.57-.49*bend;
  carried.head.rotation.set(.52+.21*bend,-.35,.24-.32*bend);
  for(let i=0;i<2;i++){
   const s=i?1:-1;
   carried.arms[i].rotation.set(.72-.8*bend,0,.43*(1-bend)+s*(.04+.22*fall));
   carried.legs[i].rotation.set(s*.18*(1-bend),0,.22*(1-bend))
  }
  victim.visible=fall<.69;
 }
 // His flashlight, dropped down the drain in the fall scene.
 const torch=new THREE.Group();torch.visible=false;scene.add(torch);
 rod(torch,M.metal,[0,0,-.1],[0,0,.1],.025);halo(torch,0,0,.11,.5,0xfff2c8,.9);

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

 return {bell,drain,grate,rival,rivalLights,reyes,nico,torch,ready,victim,waiting,lowerBody,dressed,phone,radio,dropped,cloth,feather,tracks};
}
