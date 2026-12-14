// Camera-local arm rig. A separate depth buffer prevents a wall from
// slicing through the sleeves when the player presses against a door.
function firstPerson({farm,renderer,camera,P,doors,canvasTex,tracks}){
 const stage=new THREE.Scene(),lens=new THREE.PerspectiveCamera(66,1,.012,3);
 const {sin,cos,PI}=Math,{smoothstep:smooth,clamp,lerp}=THREE.MathUtils;
 const V=THREE.Vector3;
 const group=p=>{const g=new THREE.Group();p.add(g);return g};
 const mat=color=>new THREE.MeshPhongMaterial({color,shininess:16});
 const rubber=mat(0x15171b),alloy=mat(0x414549),stitch=mat(0x766856);
 const fabric=farm.surface('sack',0x404952,3,2,.003);
 const skin=farm.surface('dirt',0xf9b48d,1,1,.001);
 const soft=new THREE.HemisphereLight(0xabc3d8,0x8a6350,.74);stage.add(soft);
 const key=new THREE.DirectionalLight(0xe9e0cf,.96);key.position.set(-1,2,-1);stage.add(key);
 const sphere=new THREE.SphereGeometry(1,16,12);
 function oval(parent,m,x,y,z,w,h,d){
  const o=new THREE.Mesh(sphere,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
 }
 function hand(side){
  const palm=group(stage),digits=[];
  oval(palm,skin,0,.004,-.022,.044,.024,.063);
  for(let j=0;j<4;j++){
   const finger=group(palm),r=.0118-j*.00065,len=[.079,.087,.081,.064][j];
   finger.position.set(side*(j-1.5)*.02,.006,-.061+.005*Math.abs(1-j));
   finger.rotation.y=-side*(j-1.5)*.074;
   oval(finger,skin,0,0,-len*.21,r,r,len*.33);
   const tip=group(finger);tip.position.z=-len*.446;
   oval(tip,skin,0,0,-len*.214,r*.93,r*.94,len*.324);
   digits.push([finger,tip]);
  }
  oval(palm,skin,-side*.042,0,-.035,.015,.018,.041).rotation.y=side*.7;
  oval(palm,skin,-side*.065,-.002,-.063,.012,.014,.024).rotation.y=side*.32;
  const sleeve=group(stage);
  farm.rod(sleeve,fabric,[0,0,0],[0,0,1],.043,.082,22);
  for(const [z,r,m] of [[.012,.048,rubber],[.046,.051,fabric],[.063,.053,stitch],[.172,.057,fabric],[.36,.065,fabric]]){
   farm.rod(sleeve,m,[0,0,z],[0,0,z+.026],r,r+.002,24);
  }
  return {palm,sleeve,digits,side};
 }
 const left=hand(-1),right=hand(1);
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
  const lcd=canvasTex(256,144,g=>{
   g.fillStyle='#0c1a1c';g.fillRect(0,0,256,144);
   g.font='bold 16px monospace';g.fillStyle='#df4225';g.fillText('● REC',13,23);
   g.fillStyle='#aacacb';g.fillText('SP   00:07',137,23);g.fillText('23:47',13,130);
   g.strokeStyle='#849596';g.strokeRect(110,58,36,27);
   for(let i=0;i<144;i+=3){g.fillStyle='rgba(153,191,201,.09)';g.fillRect(0,i,256,1)}
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.164,.096),new THREE.MeshBasicMaterial({map:lcd}));
  cam.add(screen);screen.position.set(-.15,0,.029);
  for(let i=0;i<4;i++)box(i===1?red:alloy,.041,.042-i*.022,.105,.014,.009,.007);
  return cam
 }
 const cam=camcorder(stage);
 const tmp=new V(),axis=new V(0,0,1);
 let action=null,run=0,raise=1,air=0;
 function reset(){run=air=0;raise=1;action=null}
 function touch(door){action={door,t:0,opening:door.open,duration:Math.abs(1/door.speed)}}
 function sample(name,t){
  const clip=tracks?.[name];if(!clip)return null;
  const f=clamp(t,0,1)*(clip.length-1),i=Math.floor(f);
  return clip[i].map((v,j)=>lerp(v,clip[Math.ceil(f)][j],f-i));
 }
 function arm(h,x,y,z,pitch,twist,curl){
  const {side,palm,sleeve,digits}=h;
  palm.position.set(x,y,z);palm.rotation.set(pitch,-side*.22,twist,'YXZ');
  for(const [finger,tip] of digits){finger.rotation.x=-.91*curl;tip.rotation.x=-1.31*curl}
  const dir=tmp.set(side*.235,-.32,.045).sub(palm.position);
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
  const visible=!P.hidden&&(run>.04||air>.04||!!action||moving||!P.raised);
  stage.visible=visible;
  if(!still&&!P.hidden){
   const lean=step?step[0]*.002:sin(P.bob)*.018;
   camera.rotation.z+=lean*run+(transfer?transfer[0]*.001:-.034)*reach;
   camera.rotation.x+=run*(step?step[1]*.002:.012*cos(P.bob*2))-.046*P.land-.056*reach;
  }
  if(!visible)return;
  lens.aspect=camera.aspect;lens.updateProjectionMatrix();
  const width=Math.min(1,lens.aspect*.9);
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
   let pitch=.61,twist=-s*1.14,curl=.95;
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
    x=lerp(x,px-.036+(transfer?transfer[3]*.002*(1-reach):0),reach);
    y=lerp(y,clamp(point.y,-.68,.74)*offset-.036,reach);
    z=lerp(z,-dist,reach);
    pitch=lerp(pitch,1.14,reach);twist=lerp(twist,-.17,reach);
    curl=lerp(curl,transfer?clamp((17-transfer[7])*.06,.08,.55):.17,reach);
   }
   if(hold){
    const progress=pickup?clamp((pickup[9]+79)/68,0,1):smooth(raise,0,1);
    x=width*(pickup ? .006*pickup[8] : .223-.078*progress);
    y=-.319+.286*progress+.018*run*beat;
    z=-.4+.153*progress;
    pitch=.85;twist=-1.21;curl=.9;
    cam.position.set(x-.074,y+.069,z-.044);
    cam.rotation.set(.14+.12*progress,-.32*(1-progress),-.14+.156*progress);
   }
   arm(h,x,y,z,pitch,twist,curl);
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
 return {camcorder,reset,touch,update,render,light};
}
