// Farm pieces the campaign adds: the chapel drain, the black truck, Deputy Reyes,
// Nico's silhouette, the farmhouse phone and CB radio, the barn fuse, the chapel-yard evidence
// and the dressed post for the epilogue. game.js decides when each figure shows.
function buildStoryProps({scene,farm,props,M,cols,touch,canvasTex}){
 const {cube,rod,halo}=farm;
 const lambert=c=>new THREE.MeshLambertMaterial({color:c});
 const black=lambert(0x070707),rust=farm.surface('dirt',0x83432d,1,3,.007),concrete=farm.surface('stone',0x9a8c78);
 const glow=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.15});

 // Drain: a concrete box against the chapel's east wall, a rusted grate, a shaft and the downpipe.
 const drain=new THREE.Group();drain.position.set(-8.3,0,-76);scene.add(drain);
 for(const [x,z,w,d] of [[0,-.55,1.25,.15],[0,.55,1.25,.15],[-.55,0,.15,1.25],[.55,0,.15,1.25]])cube(drain,concrete,x,.13,z,w,.26,d);
 const lining=concrete.clone();lining.side=THREE.BackSide;
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.49,.49,4.06,24,1,true),lining);
 shaft.position.y=-1.77;drain.add(shaft);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(.5,24),concrete);
 floor.rotation.x=-Math.PI/2;floor.position.y=-3.8;drain.add(floor);
 const rungs=new THREE.Group();drain.add(rungs);rungs.visible=false;
 for(let i=0;i<9;i++)rod(rungs,rust,[-.21,-.26-i*.4,-.38],[.21,-.26-i*.4,-.38],.022);
 for(const x of [-.2,.2])rod(rungs,rust,[x,.05,-.39],[x,-3.65,-.39],.016);
 const grate=new THREE.Group();grate.position.set(0,.25,-.51);drain.add(grate);
 for(let i=-2;i<=2;i++)cube(grate,rust,i*.2,0,.51,.05,.04,1.02);
 for(const z of [.19,.83])cube(grate,rust,0,.02,z,1.02,.03,.05);
 const growth=loadActorModel('assets/churchyard.glb?v=32a').then(({scene})=>{
  const plant=scene.getObjectByName('Tendrils');
  plant.material=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:18,specular:0x0a0d08});
  plant.receiveShadow=true;
  drain.add(plant)
 }).catch(()=>{}); // The drain is playable without the decorative mesh.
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
 // Vehicles stay hidden until a cutscene places them.
 const rival=new THREE.Group(),emptyCab=new THREE.Group(),inspect={value:false};
 rival.visible=emptyCab.visible=false;scene.add(rival);rival.add(emptyCab,farm.truck.shadow.clone());
 props.model('blacktruck',m=>{
  m.rotation.y=Math.PI;m.updateMatrixWorld(true);
  m.traverse(o=>{
   if(!o.isMesh)return;
   const mat=o.material=o.material.clone();
   mat.color.setHex(0x0a0a0b);mat.shininess=24;mat.specular.setHex(0x141414);
   // The GLB is one sealed shell. Cut just the front pane in truck space on the paused tape.
   const local=o.matrixWorld.clone();
   mat.onBeforeCompile=shader=>{
    shader.uniforms.cabSpace={value:local};shader.uniforms.inspect=inspect;
    shader.vertexShader='uniform mat4 cabSpace; varying vec3 cab;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     cab=(cabSpace*vec4(position,1.)).xyz;`);
    shader.fragmentShader='uniform bool inspect; varying vec3 cab;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     if(inspect&&cab.z<-.82){
      float h=cab.y-1.78;
      vec2 corner=abs(vec2(cab.x,h))-vec2(.607-.19*h,.145);
      if(length(max(corner,vec2(0.)))<.045)discard;
     }`)
   }
  });
  rival.add(m)
 });
 // The group's front is local -Z, like the player's truck. Seen mostly as glare: hot cores in a wide bloom.
 const lights=[-1,1].flatMap(s=>[halo(rival,s*.78,1.05,-2.8,3,0xfff4d8,1),halo(rival,s*.78,1.05,-2.9,6.5,0xffe6b8,.3)]);
 const tails=[-1,1].map(s=>halo(rival,s*.82,1,2.7,1.6,0xff2a12,.9));
 let beam=null;
 if(!touch){beam=new THREE.SpotLight(0xfff0d0,0,45,.5,.7,1);beam.position.set(0,1.1,-2.7);beam.target.position.set(0,0,-22);rival.add(beam,beam.target)}
 function rivalLights(on){for(const h of lights)h.visible=on;for(const h of tails)h.visible=on;if(beam)beam.intensity=on?2.6:0}
 rivalLights(false);
 // Its windows are painted black: matte panels over the model's windshield and cab windows.
 const paint=new THREE.MeshBasicMaterial({color:0x030303});
 const blind=new THREE.Mesh(new THREE.PlaneGeometry(1,.36),paint);
 blind.position.set(0,1.8,-1.22);blind.rotation.set(.61,Math.PI,0);rival.add(blind);
 for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(.62,.36),paint);p.position.set(s*.76,1.82,-.72);p.rotation.order='ZYX';p.rotation.set(0,s*Math.PI/2,s*.3);rival.add(p)}
 function inspectCab(on){inspect.value=emptyCab.visible=on;blind.visible=!on}
 {
  const cloth=canvasTex(256,256,g=>{
   const wear=g.createRadialGradient(126,108,15,127,119,151);
   wear.addColorStop(0,'#dedad1');wear.addColorStop(.72,'#aaa699');wear.addColorStop(1,'#716e66');
   g.fillStyle=wear;g.fillRect(0,0,256,256);
   for(let i=0;i<256;i+=3){
    g.fillStyle='rgba(30,20,10,.21)';g.fillRect(i,0,1,256);
    g.fillStyle='rgba(245,229,200,.16)';g.fillRect(0,i,256,1)
   }
   for(let i=0;i<2600;i++){
    g.fillStyle=i%2?'rgba(255,254,231,.23)':'rgba(19,17,16,.3)';
    g.fillRect(i*65.98%256,i*i*1.39%256,1.3,1.2)
   }
   g.strokeStyle='#6b6459';g.lineWidth=2;g.setLineDash([3,2]);
   g.beginPath();g.moveTo(19,35);g.quadraticCurveTo(120,26,237,35);g.stroke()
  });
  const vinyl=new THREE.MeshPhongMaterial({color:0x696258,emissive:0x090807,specular:0x161616,shininess:14,map:cloth});
  const rubber=new THREE.MeshPhongMaterial({color:0x111313,specular:0x393834,shininess:22});
  const trim=lambert(0x332f2a);
  const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.48);
  function pad(mat,x,y,z,w,h,d,r){
   const geo=new THREE.SphereGeometry(1,32,20),{position:p,uv}=geo.attributes;
   for(let i=0;i<p.count;i++){
    const u=curve(p.getX(i)),v=curve(p.getY(i));
    p.setXYZ(i,u*w*.5*(1-r*v),v*h*.5,curve(p.getZ(i))*d*.5);
    uv.setXY(i,.5-u*.5,.5+v*.5)
   }
   geo.computeVertexNormals();
   const part=new THREE.Mesh(geo,mat);part.position.set(x,y,z);emptyCab.add(part);return part
  }
  cube(emptyCab,black,0,1.76,-.21,1.36,.46,.04);
  for(const x of [-.34,.34]){
   cube(emptyCab,black,x*2,1.75,-.595,.04,.46,.77);
   pad(vinyl,x,1.49,-.42,.51,.51,.13,.054).rotation.x=.12;
   for(const s of [-1,1]){
    rod(emptyCab,M.metal,[x+s*.078,1.71,-.418],[x+s*.078,1.85,-.418],.011);
    pad(trim,x+s*.192,1.5,-.47,.088,.44,.09,.037).rotation.x=.12
   }
   for(let i=-2;i<=2;i++)rod(emptyCab,trim,[x+i*.057,1.49,-.487],[x+i*.057,1.698,-.462],.003);
   pad(vinyl,x,1.852,-.417,.287,.148,.12,.042)
  }
  pad(rubber,0,1.53,-1.02,1.4,.17,.24,.041);
  pad(rubber,-.34,1.571,-.999,.37,.15,.18,.05);
  const wheel=new THREE.Group();wheel.position.set(-.34,1.682,-.811);wheel.rotation.x=-.43;emptyCab.add(wheel);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.17,.015,10,42),rubber));
  rod(wheel,rubber,[0,0,-.2],[0,0,.016],.037,.049,16);
  for(const s of [-1,1])rod(wheel,rubber,[0,0,0],[s*.165,.032,0],.024,.013);
  rod(wheel,rubber,[0,0,0],[0,-.17,0],.02,.009);
  rod(emptyCab,black,[0,1.982,-.92],[0,1.9,-.855],.008);
  pad(black,0,1.899,-.855,.209,.059,.04,.013).rotation.y=.18;
  // Bow the glass around the cab and leave the reflected sky brightest at the roof.
  const pane=new THREE.PlaneGeometry(1.43,.41,24,2),v=pane.attributes.position;
  for(let i=0;i<v.count;i++)v.setZ(i,-1.173+.72*v.getY(i)+.39*v.getX(i)**2);
  const glass=new THREE.Mesh(pane,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,
   map:canvasTex(512,160,g=>{
    g.beginPath();g.moveTo(53,6);g.lineTo(459,6);g.quadraticCurveTo(474,6,477,21);
    g.lineTo(499,140);g.quadraticCurveTo(502,154,485,154);g.lineTo(27,154);
    g.quadraticCurveTo(10,154,13,140);g.lineTo(35,21);g.quadraticCurveTo(38,6,53,6);g.clip();
    const sky=g.createLinearGradient(0,3,20,163);
    sky.addColorStop(0,'rgba(185,215,221,.45)');sky.addColorStop(.48,'rgba(102,142,154,.15)');sky.addColorStop(1,'rgba(67,83,88,.19)');
    g.fillStyle=sky;g.fillRect(0,0,512,160);
    const glint=g.createLinearGradient(40,0,456,113);
    for(const k of [0,.22,.26,.5,.9,.94,1])glint.addColorStop(k,'rgba(159,194,213,'+([.22,.9].includes(k)?.22:.01)+')');
    g.fillStyle=glint;g.fillRect(0,0,512,160);
    g.strokeStyle='rgba(27,33,36,.43)';g.lineWidth=1.4;
    for(const y of [0,11]){g.beginPath();g.moveTo(0,75+y);g.quadraticCurveTo(145,9+y,426,-12+y);g.stroke()}
    g.strokeStyle='rgba(9,11,12,.88)';g.lineWidth=4;
    for(const x of [134,368]){g.beginPath();g.moveTo(x-97,153);g.quadraticCurveTo(x,143,x+92,138);g.stroke()}
    for(let i=1;i<280;i++){
     const x=(i*173.67)%512,y=(i*i*31.37)%160;
     g.fillStyle='rgba(211,221,214,.28)';g.fillRect(x,y,1,1+i%4)
    }
   })}));
  glass.position.y=1.78;emptyCab.add(glass)
 }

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
 // People: lathes and rounded limbs on the pivots the cues move (hips, shoulders, head), about 3k triangles each.
 // Natural skin with a modelled face; the brim or hat and the scene's light put it in shadow. `top` is 'cap' (Nico) or 'hat' (Reyes), absent for the victims.
 function figure(coat,trousers,top,parent=scene){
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
  else if(top==='cap'){ball(head,felt,0,.27,.005,.112,.07,.118,14,7);ball(head,felt,0,.255,.105,.09,.012,.075,12,4);// crown, then the brim
   ball(head,felt,0,.338,.005,.014,.008,.014,6,3);ball(head,hair,0,.245,-.112,.028,.022,.01,8,4);cube(head,shade,0,.232,-.114,.06,.008,.008)}// button, the strap gap and its band
  g.visible=false;parent.add(g);return Object.assign(g,{upper,arms,legs,head})
 }
 // Seen only against the light through the far door of the pump house.
 const watcher=figure(black,black,'hat');
 watcher.traverse(o=>{if(o.isMesh){o.material=black;o.castShadow=false}});
 watcher.scale.set(1.08,1.18,1.08);
 const double=figure(jacket,denimDark,'cap');
 double.traverse(o=>{if(o.isMesh)o.castShadow=false});
 const nico=figure(jacket,denimDark,'cap');
 // Deputy Reyes, for the chapter 6 intro: khaki uniform shirt, dark trousers, a campaign hat.
 const reyes=figure(lambert(0x6e6248),lambert(0x1c1d1f),'hat');
 // His flashlight, dropped down the drain in the fall scene.
 const torch=new THREE.Group();torch.visible=false;scene.add(torch);
 rod(torch,M.metal,[0,0,-.115],[0,0,.065],.028);
 rod(torch,rust,[0,0,.065],[0,0,.115],.034,.05);
 rod(torch,new THREE.MeshBasicMaterial({color:0xfff4c1}),[0,0,.115],[0,0,.12],.044);
 halo(torch,0,0,.135,.67,0xffedb2,.95);

 const dressed=figure(jacket,denimDark);
 // The crossbar sits at 2.56 m. His shoulders sag between the two wrists.
 dressed.position.set(0,.965,-.22);dressed.rotation.y=Math.PI;
 dressed.head.rotation.set(.73,-.29,.24);
 dressed.arms[0].rotation.z=-1.56;dressed.arms[1].rotation.z=1.72;
 dressed.legs[0].rotation.set(.14,0,.07);dressed.legs[1].rotation.set(-.07,0,-.12);
 for(const s of [-1,1])rod(dressed,M.dark,[s*.78,1.58+.048*s,-.24],[s*.78,1.58+.048*s,.04],.014);

 const victim=new THREE.Group(),waiting=new THREE.Group(),pool=new THREE.Group();
 victim.visible=waiting.visible=false;scene.add(victim,waiting);
 const carried=figure(lambert(0x596d71),denimDark,null,victim);
 const fallen=figure(lambert(0x764138),denimDark,null,waiting);
 const elbows=carried.arms.map((arm,i)=>limbPivot(arm,3,i?.03:-.03,-.29,.02));
 carried.visible=fallen.visible=true;
 carried.position.y=-.92;
 // Rotate the fallen figure around the hips and keep the pool level.
 waiting.position.set(-7.95,.18,-77.31);
 fallen.rotation.set(-Math.PI/2,.16,-.94,'YXZ');
 fallen.position.set(0,-.92,0).applyQuaternion(fallen.quaternion);
 waiting.add(pool);pool.position.set(.44,-.168,-.39);
 fallen.head.rotation.y=.78;fallen.arms[0].rotation.z=-.86;fallen.arms[1].rotation.z=.3;
 fallen.legs[0].rotation.z=-.18;
 // Let the weight settle, then drop feet first through the open drain.
 function lowerBody(t,brace,heave){
  const bend=THREE.MathUtils.smoothstep(t,.18,2.45),fall=Math.min(.7,Math.max(0,t-2.45));
  const drop=4.905*fall*fall,smooth=THREE.MathUtils.smoothstep;
  // The shoulders follow the hands. The heavier head and loose sleeves
  // trail each change of direction, then lift as the support falls away.
  const swing=smooth(t,-1,.02)-smooth(t,.03,.78),slip=smooth(fall,0,.46);
  const settle=smooth(t,.4,2.55);
  victim.position.set(-8.15-.134*bend+.034*heave,1.193-.243*bend-.12*brace+.054*heave-drop,-76.075+.075*bend-.04*brace);
  victim.rotation.set(.06,1.66+.12*brace-.18*slip,-.09*(1-bend)+.08*slip,'YXZ');
  carried.upper.rotation.x=.18-.12*bend+.065*brace;
  carried.head.rotation.set(.52+.19*settle+.1*brace-.13*swing-.24*slip,-.52+.16*swing-.24*slip,.28-.2*settle+.12*slip);
  for(let i=0;i<2;i++){
   const s=i?1:-1,lag=smooth(t,.24+i*.21,2.39+i*.26);
   const trail=smooth(fall,.055*i,.37+.18*i);
   carried.arms[i].rotation.set(.12-.23*lag+.12*brace-.26*swing+.13*s+.23*trail,-s*.17,.22*(1-settle)+s*(.074+.61*trail));
   elbows[i].rotation.set(-.33+.21*lag-.125*s-.14*swing-.31*trail,0,s*(.09+.1*trail));
   elbows[i].children[2].rotation.x=.17*s+.21*swing-.29*trail;
   carried.legs[i].rotation.set(s*.135*(1-settle)-.135*swing+.1*brace+.17*s*trail,s*.09,.18*(1-settle)+s*.06)
  }
  victim.visible=fall<.69;
  return drop;
 }
 // The chapel bell in the tower's front belfry (the louvres at y 9.7 to 11.2, face z -61.4): a dark
 // opening and a bronze bell that swings side to side when it tolls.
 cube(scene,black,-14,10.45,-61.24,1.5,1.55,.02);cube(scene,M.wood2,-14,11.15,-61.12,1.7,.12,.3);
 const bell=new THREE.Group();bell.position.set(-14,11.08,-60.98);bell.scale.setScalar(1.2);scene.add(bell);
 {const prof=[[.02,0],[.12,-.02],[.17,-.1],[.19,-.25],[.22,-.42],[.29,-.55],[.31,-.6],[.27,-.6],[.23,-.56]].map(([r,y])=>new THREE.Vector2(r,y));
  const b=new THREE.Mesh(new THREE.LatheGeometry(prof,touch?12:20),new THREE.MeshPhongMaterial({color:0x8a6a38,specular:0xb09060,shininess:60,emissive:0x1c1206,side:THREE.DoubleSide}));bell.add(b);
  rod(bell,M.dark,[0,-.05,0],[0,-.5,0],.015);const clap=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),M.dark);clap.position.y=-.52;bell.add(clap)}
 // Farmhouse: a wall phone by the kitchen door and the old CB radio on a shelf.
 const phone=new THREE.Group();cube(phone,black,0,0,0,.08,.3,.2);cube(phone,M.metal,.05,.06,0,.04,.06,.16);
 cube(scene,M.wood2,-37.8,.45,34.9,.8,.9,.5);cols.push({x0:-38.2,x1:-37.4,z0:34.65,z1:35.15,low:1,top:.9});
 const radio=new THREE.Group();cube(radio,M.metal,0,.11,0,.46,.22,.3);cube(radio,glow(0xc98a2a),.12,.13,.152,.12,.05,.01);
 rod(radio,M.metal,[-.18,.22,-.1],[-.2,.75,-.12],.008);
 // Chapel yard evidence: a scrap of sacking, a long black feather and a mark on the ruts.
 const cloth=new THREE.Group();cube(cloth,M.hay,0,.01,0,.42,.02,.3).rotation.y=.5;
 const feather=new THREE.Group();cube(feather,black,0,.01,0,.05,.012,.62).rotation.y=-.7;
 const tracks=new THREE.Object3D();

 return {bell,drain,growth,grate,rungs,rival,rivalLights,emptyCab,inspectCab,reyes,nico,double,watcher,torch,victim,carried,waiting,fallen,pool,lowerBody,dressed,phone,radio,dropped,cloth,feather,tracks};
}
