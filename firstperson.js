// Camera-local arm rig. A separate depth buffer prevents a wall from
// slicing through the sleeves when the player presses against a door.
function firstPerson({farm,model,renderer,camera,P,doors,canvasTex,tracks}){
 const stage=new THREE.Scene(),lens=new THREE.PerspectiveCamera(66,1,.012,3);
 const {sin,cos,PI}=Math,{smoothstep:smooth,clamp,lerp}=THREE.MathUtils;
 const V=THREE.Vector3;
 const group=p=>{const g=new THREE.Group();p.add(g);return g};
 const mat=color=>new THREE.MeshPhongMaterial({color,shininess:16});
 const rubber=mat(0x15171b),alloy=mat(0x414549),stitch=mat(0x766856);
 const fabric=farm.surface('sack',0x404952,3,2,.003);

 const soft=new THREE.HemisphereLight(0xabc3d8,0x8a6350,.74);stage.add(soft);
 const key=new THREE.DirectionalLight(0xe9e0cf,.96);key.position.set(-1,2,-1);stage.add(key);
 const sphere=new THREE.SphereGeometry(1,16,12);
 function oval(parent,m,x,y,z,w,h,d){
  const o=new THREE.Mesh(sphere,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
 }
 function hand(side){
  const palm=group(stage),sleeve=group(stage);
  // The cuff covers the arm cut. The cloth pleats at the wrist and opens toward the elbow.
  const geo=new THREE.PlaneGeometry(1,1,32,28),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const theta=i%33*PI/16,u=Math.floor(i/33)/28;
   const r=.043+.032*u+.004*sin(theta*5+.6*u)+.004*sin(26*u+2*sin(theta*2+u));
   pos.setXYZ(i,r*cos(theta),r*.91*sin(theta),.033+.967*u);
  }
  geo.computeVertexNormals();fabric.side=THREE.DoubleSide;
  sleeve.add(new THREE.Mesh(geo,fabric));
  farm.rod(sleeve,rubber,[0,0,.014],[0,0,.066],.041,.047,32);
  farm.rod(sleeve,stitch,[0,0,.061],[0,0,.068],.048,.048,32);
  return {palm,sleeve,side,digits:[]};
 }
 const left=hand(-1),right=hand(1);
 // Keep the original finger weights. Fine surface variation follows the rig's UVs.
 const skinGrain=canvasTex(256,256,g=>{
  const image=g.createImageData(256,256);
  let seed=367;
  for(let i=0;i<image.data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const value=105+(seed>>>26);
   image.data.set([value,value,value,255],i)
  }
  g.putImageData(image,0,0);
 },5);
 const ready=loadActorModel('assets/hands.glb').then(({scene})=>{
  for(const h of [left,right]){
   const code=h.side<0?'L':'R',arm=scene.getObjectByName('Arm'+code);
   arm.add(scene.getObjectByName('Hand'+code));
   h.palm.add(arm);
   arm.traverse(o=>{
    if(!o.isMesh)return;
    const nail=o.material.name==='Nails';
    if(!nail){
     const {position,color}=o.geometry.attributes;
     for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i);
      const knuckle=Math.exp(-(((z+.084+.15*x)/.018)**2));
      const vein=Math.exp(-((Math.sin(91*x+12*z+sin(65*z)*.3)*6)**2))*(1-smooth(-z,.03,.1));
      color.setXYZ(i,color.getX(i)*(1+.08*knuckle-.09*vein),color.getY(i)*(1-.13*knuckle),color.getZ(i)*(1-.09*knuckle+.045*vein))
     }
    }
    o.material=new THREE.MeshPhongMaterial({vertexColors:true,skinning:true,side:THREE.DoubleSide,
     bumpMap:nail?null:skinGrain,bumpScale:.00024,
     specular:nail?0x211818:0x0d0908,shininess:nail?31:12});
    o.frustumCulled=false;
   });
   for(const name of ['f_index','f_middle','f_ring','f_pinky','thumb']){
    const joints=[1,2,3].map(j=>arm.getObjectByName(code+'_'+name+'0'+j));
    h.digits.push(joints);
   }
  }
 });
 // The camcorder: the one in her hands, and (game.js) Tomás's, left in the grass by the post.
 function camcorder(parent){
  const cam=group(parent);
  function box(m,x,y,z,w,h,d){farm.cube(cam,m,x,y,z,w,h,d)}
  box(rubber,0,0,0,.125,.115,.208);
  box(alloy,0,.051,-.028,.122,.021,.154);
  box(rubber,-.018,.06,.066,.073,.05,.092);
  for(const [z,w,r,m] of [[-.19,.113,.069,rubber],[-.224,.01,.07,alloy],[.095,.08,.044,rubber],[.135,.02,.05,alloy],[.146,.018,.049,rubber]]){
   farm.rod(cam,m,[-.008,.018,z-w/2],[-.008,.018,z+w/2],r,r,32);
  }
  const red=new THREE.MeshBasicMaterial({color:0xff3921});
  oval(cam,red,.046,.016,.106,.005,.005,.002);
  box(alloy,.042,.068,0,.023,.013,.039);
  box(rubber,-.15,0,.018,.182,.117,.019);
  function display(g,footage){
   g.fillStyle='#0c1a1c';g.fillRect(0,0,256,144);
   if(footage){
    g.drawImage(footage,0,0,256,144);
    g.fillStyle='rgba(30,75,80,.23)';g.fillRect(0,0,256,144);
   }
   g.font='bold 16px monospace';g.fillStyle='#df4225';g.fillText('● REC',13,23);
   g.fillStyle='#aacacb';g.fillText('SP   00:07',137,23);g.fillText('23:47',13,130);
   g.strokeStyle='#849596';g.strokeRect(110,58,36,27);
   for(let i=0;i<144;i+=3){g.fillStyle='rgba(153,191,201,.09)';g.fillRect(0,i,256,1)}
  }
  const lcd=canvasTex(256,144,g=>display(g));
  // Only the camera by the post has a recorded frame, captured from the dawn scene.
  if(parent!==stage)new THREE.ImageLoader().load('assets/farm_recording.webp?v=22',frame=>{
   display(lcd.image.getContext('2d'),frame);lcd.needsUpdate=true;
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.164,.096),new THREE.MeshBasicMaterial({map:lcd}));
  cam.add(screen);screen.position.set(-.15,0,.029);
  for(let i=0;i<4;i++)box(i===1?red:alloy,.041,.042-i*.022,.105,.014,.009,.007);
  model('valley_details',set=>{
   const body=set.getObjectByName('farm_post_camera');
   body.material=body.material.clone();body.material.shininess=32;
   cam.clear();cam.add(body,screen);
   if(parent===stage)oval(cam,red,.046,.016,.11,.005,.005,.002);
  });
  return cam
 }
 const cam=camcorder(stage);
 const tmp=new V(),axis=new V(0,0,1);
 let action=null,run=0,raise=1,air=0;
 function reset(){run=air=0;raise=1;action=null}
 function hide(entering){action={ward:true,entering,t:0,duration:.92}}
 function touch(door){action={door,t:0,opening:door.open,duration:Math.abs(1/door.speed)}}
 function sample(name,t){
  const clip=tracks?.[name];if(!clip)return null;
  const f=clamp(t,0,1)*(clip.length-1),i=Math.floor(f);
  return clip[i].map((v,j)=>lerp(v,clip[Math.ceil(f)][j],f-i));
 }
 function arm(h,x,y,z,pitch,twist,curl,brace,dt){
  const {side,palm,sleeve,digits}=h;
  palm.position.set(x,y,z);palm.rotation.set(pitch,-side*.22,twist,'YXZ');
  // Lead with the index finger, then wrap the remaining fingers and oppose the thumb.
  const follow=1-Math.exp(-24*dt);
  for(let j=0;j<digits.length;j++){
   const [base,mid,tip]=digits[j];
   const grip=clamp(curl*(.8+.071*j)-brace*(j===0?.23:0)+.035*sin(P.bob-.58*j),0,1);
   if(j===4){
    base.rotation.set(-.35*curl,-side*(.38*curl-.09),side*.47*curl);
    mid.rotation.y=-side*.32*curl;tip.rotation.y=-side*.28*curl;
    mid.rotation.x=-.39*curl;tip.rotation.x=-.52*curl;
   }else{
    base.rotation.x=lerp(base.rotation.x,-grip*1.17,follow);
    base.rotation.y=side*(1.5-j)*(.09+.065*air)*(1-grip);
    mid.rotation.x=lerp(mid.rotation.x,-grip*1.33,follow*.89);
    tip.rotation.x=lerp(tip.rotation.x,-grip*.77,follow*.77);
   }
  }
  const dir=tmp.set(side*.262,-.36,.067).sub(palm.position);
  sleeve.position.copy(palm.position);
  sleeve.scale.z=dir.length();sleeve.quaternion.setFromUnitVectors(axis,dir.normalize());
 }
 function update(dt,still){
  if(action&&(action.t+=dt/action.duration)>1)action=null;
  const a=action?.t||0,reach=smooth(a,0,.26)*(1-smooth(a,.63,1));
  const phase=P.bob/(2*PI)%1;
  const step=sample(P.sprint?'run':'walk',phase);
  const transfer=sample(action?.opening?'open':'close',a);
  const flying=P.airTime>0;
  air=lerp(air,flying?1:0,1-Math.exp(-17*dt));
  const jump=sample(P.runningJump?'jump':'standing',P.airTime/.62);
  run=lerp(run,P.sprint&&P.sway>.01?1:0,1-Math.exp(-11*dt));
  raise=clamp(raise+(P.raised?1:-1)*dt*2.08,0,1);
  const pickup=sample(P.raised?'raiseCam':'lowerCam',P.raised?raise:1-raise);
  const moving=raise>0&&raise<1;
  const visible=action?.ward||!P.hidden&&(run>.04||air>.04||!!action||moving||!P.raised);
  stage.visible=visible;
  if(!still&&!P.hidden&&!action?.ward){
   const lean=step?step[0]*.002:sin(P.bob)*.018;
   camera.rotation.z+=lean*run+(transfer?transfer[0]*.001:-.034)*reach;
   camera.rotation.x+=run*(step?step[1]*.002:.012*cos(P.bob*2))-.046*P.land-.056*reach;
  }
  if(!visible)return;
  lens.aspect=camera.aspect;lens.updateProjectionMatrix();
  const width=Math.min(1,lens.aspect*.9);
  if(action?.ward){
   cam.visible=false;
   for(const h of [left,right]){
    const s=h.side,phase=clamp(a+(s*.022),0,1);
    const grasp=smooth(phase,0,.16)*(1-smooth(phase,.70,.98));
    const open=smooth(phase,.13,.42)*(1-smooth(phase,.51,.85));
    const retract=action.entering?open:1-open;
    h.palm.visible=h.sleeve.visible=true;
    arm(h,s*width*(.085+.191*retract),-.365+grasp*(.29-.037*retract),-.295-.17*grasp+.117*open,
     .78+.31*open,-s*(.21+.65*open),.17+.46*grasp-.26*open,.49*grasp,dt);
   }
   return;
  }
  for(const h of [left,right]){
   const s=h.side,idx=s===-1?3:8,beat=s*sin(P.bob);
   const hold=h===right&&raise<1;
   const push=h===left&&action;
   const active=hold||push||(air>.038||run>.038)&&(!P.raised||s<0);
   h.sleeve.visible=h.palm.visible=!!active;
   if(!active)continue;
   const forward=step?clamp((24-step[idx+2])/44,0,1):.5+.5*beat;
   let x=(step?step[idx]*.005+s*.04:s*.19)*width;
   let y=-.4+run*(.085+.169*forward),z=-.225-.166*forward;
   const lag=sin(P.bob-.54)*s;
   y+=run*.019*lag;z-=run*.029*lag;x+=run*.027*sin(P.bob+.35);
   let pitch=.52+.24*forward+.12*lag,twist=-s*(1.13+.17*lag),curl=.63+.094*lag;
   if(air>0){
    x=lerp(x,width*(jump?jump[idx]*.005:s*.211),air);
    y=lerp(y,jump?-.068+jump[idx+1]*.0038:-.152,air);
    z=lerp(z,jump?-.35+jump[idx+2]*.002:-.36,air);
    curl-=.76*air;pitch-=.39*air;twist*=1-.67*air;
   }
   if(push){
    const point=doors.handle(action.door).project(camera);
    const dist=.48+(transfer?clamp(-transfer[5]*.002,-.06,.08):0);
    const offset=dist*Math.tan(lens.fov*PI/360);
    const px=clamp(point.x,-.75,.75)*offset*lens.aspect;
    x=lerp(x,px-.009+(transfer?transfer[3]*.002*(1-reach):0),reach);
    y=lerp(y,clamp(point.y,-.68,.74)*offset-.069,reach);
    z=lerp(z,-dist,reach);
    const clasp=smooth(a,.17,.35)*(1-smooth(a,.54,.76));
    pitch=lerp(pitch,.78+.14*clasp,reach);
    twist=lerp(twist,-.06+(action.opening?-1:1)*.2*clasp,reach);
    x-=.009*sin(a*PI*2)*reach;y+=.009*sin(a*PI*2-.37)*reach;
    curl=lerp(curl,transfer?clamp((17-transfer[7])*.06,.08,.38)+.26*clasp:.073+.45*clasp,reach);
   }
   if(hold){
    const progress=pickup?clamp((pickup[9]+79)/68,0,1):smooth(raise,0,1);
    x=width*(pickup ? .006*pickup[8] : .223-.078*progress);
    y=-.274+.245*progress+.018*run*beat+.008*sin(P.bob*.5);
    z=-.4+.153*progress;
    pitch=.65+.2*progress;twist=-1.27+.14*progress;curl=.78;
    cam.position.set(x-.082,y+.074,z-.064);
    cam.rotation.set(.14+.12*progress,-.32*(1-progress),-.14+.156*progress);
   }
   arm(h,x,y,z,pitch,twist,curl,push?reach:0,dt);
  }
  cam.visible=raise<1;
 }
 function render(){
  if(!stage.visible)return;
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();
  renderer.render(stage,lens);renderer.autoClear=auto;
 }
 // k scales the rig's own lights with the light where she stands (1 is the open farm at night).
 function light(k){k=THREE.MathUtils.clamp(k,.25,1.2);soft.intensity=.74*k;key.intensity=.96*k}
 return {ready,camcorder,reset,touch,hide,update,render,light};
}
