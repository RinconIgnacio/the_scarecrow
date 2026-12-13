// Farm pieces the campaign adds: the chapel drain, the black truck, the sheriff's cruiser,
// Nico's silhouette, the farmhouse phone and CB radio, the barn fuse, the chapel-yard evidence
// and the dressed post for the epilogue. Every mesh is built here; game.js decides when it shows.
function buildStoryProps({scene,farm,props,M,cols,touch}){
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
 for(const s of [-.85,.85]){
  const a=new THREE.Vector2(-12,-87.5+s),b=new THREE.Vector2(14,-93+s),len=a.distanceTo(b);
  const rut=new THREE.Mesh(new THREE.PlaneGeometry(len,.32),mud);
  rut.rotation.set(-Math.PI/2,0,-Math.atan2(b.y-a.y,b.x-a.x));rut.position.set((a.x+b.x)/2,.03,(a.y+b.y)/2);rut.renderOrder=1;scene.add(rut);
 }

 // Vehicles stay hidden until a cutscene places them. The tow truck stands in for the black truck:
 // swap `blacktruck.glb` for a better model without touching any cue.
 function vehicle(file,tint){
  const g=new THREE.Group();g.visible=false;scene.add(g);
  props.model(file,m=>{
   if(tint)m.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.color.setHex(tint);o.material.shininess=36;o.material.specular?.setHex(0x1c1c1c)}});
   m.rotation.y=Math.PI;g.add(m)});// the CC0 models face +Z
  return g
 }
 const rival=vehicle('blacktruck',0x1a1a1a);
 // The group's front is local -Z, like the player's truck.
 const lights=[-1,1].map(s=>halo(rival,s*.78,1.05,-2.75,1.7,0xfff1cf,.95));
 const tails=[-1,1].map(s=>halo(rival,s*.82,1,2.7,1,0xff2a12,.8));
 let beam=null;
 if(!touch){beam=new THREE.SpotLight(0xfff0d0,0,45,.5,.7,1);beam.position.set(0,1.1,-2.7);beam.target.position.set(0,0,-22);rival.add(beam,beam.target)}
 function rivalLights(on){for(const h of lights)h.visible=on;for(const h of tails)h.visible=on;if(beam)beam.intensity=on?2.6:0}
 rivalLights(false);
 const cruiser=vehicle('cruiser');
 const siren=[halo(cruiser,-.4,1.75,0,1.4,0xff2020,.95),halo(cruiser,.4,1.75,0,1.4,0x2050ff,.95)];

 // Nico: a dark figure with a mustard jacket. No face, only a shape at found-footage distance.
 // Legs and head hang from pivots so the lift cue can carry him limp under the creature.
 const jacket=lambert(0x5c4a1c),denimDark=lambert(0x101318);
 function figure(){
  const g=new THREE.Group(),upper=new THREE.Group();upper.position.y=.92;g.add(upper);
  const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.1,.94,0);g.add(l);
   rod(l,denimDark,[0,0,0],[s*.02,-.48,.03],.08,.065);rod(l,denimDark,[s*.02,-.48,.03],[s*.03,-.9,0],.062,.05);cube(l,black,s*.03,-.92,.06,.1,.07,.25);return l});
  // Jacket: tapered body, collar and a hem that hangs open below the belt.
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.22,.2,.64,10),jacket);body.scale.z=.62;body.position.y=.32;upper.add(body);
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.1,.035,5,10),jacket);collar.rotation.x=Math.PI/2;collar.position.y=.64;upper.add(collar);
  const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.25,.58,0);upper.add(a);rod(a,jacket,[0,0,0],[s*.05,-.56,.04],.065,.05);
   const hand=new THREE.Mesh(new THREE.SphereGeometry(.045,6,4),black);hand.position.set(s*.055,-.6,.04);a.add(hand);return a});
  const head=new THREE.Group();head.position.y=.68;upper.add(head);
  rod(head,black,[0,0,0],[0,.1,.01],.05);const skull=new THREE.Mesh(new THREE.SphereGeometry(.115,10,8),black);skull.position.set(0,.2,.01);skull.scale.set(.9,1.05,1);head.add(skull);
  g.visible=false;scene.add(g);return Object.assign(g,{upper,arms,legs,head})
 }
 const nico=figure();
 // His flashlight, dropped down the drain in the fall scene.
 const torch=new THREE.Group();torch.visible=false;scene.add(torch);
 rod(torch,M.metal,[0,0,-.1],[0,0,.1],.025);halo(torch,0,0,.11,.5,0xfff2c8,.9);

 // The wrapped bundle the figure feeds into the drain.
 const sack=new THREE.Group();sack.visible=false;scene.add(sack);
 cube(sack,M.hay,0,0,0,.45,.9,.4).rotation.z=.2;rod(sack,black,[-.2,.3,0],[.2,.34,0],.02);

 // The scarecrow on the empty post at dawn, wearing Nico's jacket.
 const dressed=new THREE.Group();dressed.visible=false;
 // Hung from the post's crossbar (y 2.62 at x -1.25 to 2.5 at x 1.25), arms along it.
 cube(dressed,jacket,0,2.1,.08,.5,.75,.28);rod(dressed,jacket,[-.25,2.44,.08],[-1.05,2.54,.08],.075);rod(dressed,jacket,[.25,2.42,.08],[1.05,2.46,.08],.075);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),M.hay);head.position.set(0,2.92,.06);head.scale.y=1.15;dressed.add(head);
 rod(dressed,black,[0,2.46,.08],[0,2.74,.07],.11,.09);
 for(const s of [-1,1])rod(dressed,M.hay,[s*.12,1.62,.08],[s*.15,1.2,.1],.03,.01);

 // Farmhouse: a wall phone by the kitchen door and the old CB radio on a shelf.
 const phone=new THREE.Group();cube(phone,black,0,0,0,.08,.3,.2);cube(phone,M.metal,.05,.06,0,.04,.06,.16);
 cube(scene,M.wood2,-37.8,.45,34.9,.8,.9,.5);cols.push({x0:-38.2,x1:-37.4,z0:34.65,z1:35.15,low:1,top:.9});
 const radio=new THREE.Group();cube(radio,M.metal,0,.11,0,.46,.22,.3);cube(radio,glow(0xc98a2a),.12,.13,.152,.12,.05,.01);
 rod(radio,M.metal,[-.18,.22,-.1],[-.2,.75,-.12],.008);
 // Barn: a glass fuse on the metal toolbox.
 const fuse=new THREE.Group();rod(fuse,glow(0x9fb0a8),[-.05,.03,0],[.05,.03,0],.02);for(const x of [-.06,.06])rod(fuse,M.metal,[x-.012,.03,0],[x+.012,.03,0],.024);
 // Chapel yard evidence: a scrap of sacking, a long black feather and a mark on the ruts.
 const cloth=new THREE.Group();cube(cloth,M.hay,0,.01,0,.42,.02,.3).rotation.y=.5;
 const feather=new THREE.Group();cube(feather,black,0,.01,0,.05,.012,.62).rotation.y=-.7;
 const tracks=new THREE.Object3D();

 return {drain,grate,rival,rivalLights,cruiser,siren,nico,torch,sack,dressed,phone,radio,fuse,cloth,feather,tracks};
}
