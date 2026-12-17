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

 const soft=new THREE.HemisphereLight(0xabc3d8,0x8a6350,.74);stage.add(soft);
 const key=new THREE.DirectionalLight(0xe9e0cf,.96);key.position.set(-1,2,-1);stage.add(key);
 const sphere=new THREE.SphereGeometry(1,16,12);
 function oval(parent,m,x,y,z,w,h,d){
  const o=new THREE.Mesh(sphere,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
 }
 const upperGeo=new THREE.CylinderGeometry(1,1,1,24,10,true);
 upperGeo.rotateX(PI/2);upperGeo.translate(0,0,.5);
 {const a=upperGeo.attributes.position;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),u=a.getZ(i),t=Math.atan2(y,x);
   // Creases gather inside the elbow and fade toward the shoulder.
   const r=.07+.018*u+.005*sin(t*4+9*u)*(1-u)+.003*sin(t*7);
   a.setXYZ(i,r*cos(t),r*.93*sin(t),u)}
  upperGeo.computeVertexNormals()}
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
  // Upper arm and elbow: a second jacket segment that the two-bone solver
  // swings from the shoulder, so a reach unfolds the whole arm.
  const upper=group(stage),bend=new THREE.Mesh(sphere,fabric);
  upper.add(new THREE.Mesh(upperGeo,fabric));stage.add(bend);bend.scale.setScalar(.071);
  return {palm,sleeve,upper,bend,side,digits:[],sh:new V(side*.2,-.29,.07),pole:new V()};
 }
 const left=hand(-1),right=hand(1);
 const ready=loadActorModel('assets/hands.glb').then(({scene})=>{
  for(const h of [left,right]){
   const code=h.side<0?'L':'R',arm=scene.getObjectByName('Arm'+code);
   arm.add(scene.getObjectByName('Hand'+code));
   h.palm.add(arm);
   arm.traverse(o=>{
    if(!o.isMesh)return;
    const nail=o.material.name==='Nails';
    o.material=new THREE.MeshPhongMaterial({vertexColors:true,skinning:true,side:THREE.DoubleSide,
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
 const tmp=new V(),axis=new V(0,0,1),boardAim=new V();
 // Keep the props off Tomás's camcorder and out of normal viewfinder shots.
 const cell=group(stage),spent=group(stage),cassette=group(stage);
 cell.visible=spent.visible=cassette.visible=false;
 const paper=mat(0xe8d8b2),green=mat(0x36764d);
 for(const pack of [cell,spent]){
  farm.rod(pack,pack===cell?green:rubber,[-.048,0,0],[.048,0,0],.021,.021,16);
  for(const x of [-.046,.046])farm.rod(pack,alloy,[x-.004,0,0],[x+.004,0,0],.022,.022,16);
  farm.rod(pack,paper,[.028,0,0],[.036,0,0],.0215,.0215,16);
  farm.rod(pack,alloy,[.05,0,0],[.054,0,0],.009);
 }
 farm.cube(cassette,rubber,0,0,0,.162,.101,.022);
 farm.cube(cassette,alloy,0,-.047,0,.165,.013,.023);
 for(const x of [-.04,.04]){
  farm.rod(cassette,alloy,[x,-.012,.01],[x,-.012,.012],.023,.023,20);
  farm.rod(cassette,paper,[x,-.012,.012],[x,-.012,.013],.012,.012,16);
  farm.rod(cassette,rubber,[x,-.012,.013],[x,-.012,.014],.006,.006,6);
 }
 const tag=canvasTex(256,48,g=>{
  g.fillStyle='#decb9e';g.fillRect(0,0,256,48);
  g.fillStyle='#3a2d23';g.font='italic bold 34px serif';g.fillText('IBARRA    /    09',10,36);
  g.fillStyle='#761a0c';g.fillRect(0,41,256,4)
 });
 const label=new THREE.Mesh(new THREE.PlaneGeometry(.144,.027),new THREE.MeshLambertMaterial({map:tag}));
 label.position.set(0,.028,.0115);cassette.add(label);
 let action=null,run=0,raise=1,air=0,crawl=0,brace=0,impact=1,tired=false;
 function reset(){
  Object.assign(sway,{yaw:P.yaw,pitch:P.pitch,y:0,p:0,vy:0,vp:0});
  run=air=crawl=brace=0;raise=impact=1;action=null;tired=false;
  stage.visible=cell.visible=spent.visible=cassette.visible=false
 }
 function react(kind){
  if(action?.door||action?.ward||P.hidden||P.busy||P.dead||P.won||P.zoom||P.airTime||P.sprint)return;
  action={kind,raised:P.raised,t:0,duration:kind==='battery'?1.52:1.18}
 }
 function hide(entering){action={ward:true,entering,t:0,duration:.92}}
 function touch(door){action={door,t:0,side:P.pos.z<door.z?0:1,opening:door.open,duration:Math.abs(1/door.speed)}}
 function sample(name,t){
  const clip=tracks?.[name];if(!clip)return null;
  const f=clamp(t,0,1)*(clip.length-1),i=Math.floor(f);
  return clip[i].map((v,j)=>lerp(v,clip[Math.ceil(f)][j],f-i));
 }
 // Two-bone arm: shoulder, elbow, wrist. The wrist goes where the pose asks,
 // the shoulder protracts when that is out of reach, and the elbow takes the
 // side the back of the hand and the pose's pole vector point to.
 const L1=.3,L2=.285,wr=new V(),el=new V(),sh=new V(),ax=new V(),pv=new V(),hz=new V(),fd=new V();
 const twistQ=new THREE.Quaternion(),fullQ=new THREE.Quaternion();
 function limb(h){
  const {palm,sleeve,upper,bend}=h;
  for(let pass=0;pass<2;pass++){
   palm.updateMatrix();
   wr.set(0,0,.034).applyMatrix4(palm.matrix);
   hz.set(0,0,1).applyQuaternion(palm.quaternion);
   sh.copy(h.sh);ax.subVectors(wr,sh);
   let d=ax.length();const span=L1+L2-.006;
   if(d>span){sh.addScaledVector(ax,Math.min(.12,d-span)/d);ax.subVectors(wr,sh);d=ax.length()}
   d=clamp(d,.06,span);ax.normalize();
   const along=(L1*L1-L2*L2+d*d)/(2*d),out=Math.sqrt(Math.max(0,L1*L1-along*along));
   pv.copy(h.pole).addScaledVector(hz,.45);pv.addScaledVector(ax,-pv.dot(ax));
   if(pv.lengthSq()<1e-6)pv.set(0,-1,0);pv.normalize();
   el.copy(sh).addScaledVector(ax,along).addScaledVector(pv,out);
   wr.copy(sh).addScaledVector(ax,d);
   // A wrist bends about 70 degrees: past that the forearm drags the hand round.
   fd.subVectors(el,wr).normalize();const ang=hz.angleTo(fd);
   if(pass||ang<1.22)break;
   fullQ.setFromUnitVectors(hz,fd);twistQ.identity().slerp(fullQ,(ang-1.22)/ang);
   palm.quaternion.premultiply(twistQ);
  }
  sleeve.position.copy(wr);sleeve.scale.z=wr.distanceTo(el)+.035;
  sleeve.quaternion.setFromUnitVectors(axis,fd.subVectors(el,wr).normalize());
  upper.position.copy(el);upper.scale.set(1,1,el.distanceTo(sh)+.04);
  upper.quaternion.setFromUnitVectors(axis,fd.subVectors(sh,el).normalize());
  bend.position.copy(el);
 }
 function arm(h,x,y,z,pitch,twist,curl,brace,dt,clip=null,weight=1){
  // v2 tracks append wrist and 15 local flexion channels per side.
  // The grip constraint retains priority over captured motion at contact.
  const joint=h.side<0?13:31;
  const mix=clip?.length===49?weight:0;
  if(mix){
   pitch+=clamp(clip[joint+2],-.52,.52)*mix*.63;
   twist+=clamp(clip[joint]+h.side*1.58,-.69,.69)*mix*.54;
  }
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
  if(mix){
   for(let j=0;j<digits.length;j++){
    for(let k=0;k<3;k++){
     const bone=digits[j][k],flex=clip[joint+3+j*3+k];
     const target=j===4?-clamp(flex*.48,0,.72):-clamp(flex,-.16,[1.23,1.48,1][k]);
     bone.rotation.x=lerp(bone.rotation.x,target,mix*follow);
    }
   }
  }
  limb(h);
 }
 function handleItem(a,width,dt,still){
  const lift=smooth(a,0,.25)*(1-smooth(a,.78,1));
  const shake=still?0:lift*(.002+.004*(P.fear||0))*(sin(a*89)+.57*sin(a*61));
  const drop=still?0:.35*(1-lift);
  for(const h of [left,right])h.sleeve.visible=h.palm.visible=true;
  cam.visible=action.kind==='battery';
  if(!cam.visible){
   cassette.visible=true;
   const tilt=still?0:.13*sin(a*PI*2),x=-.046*width+shake,y=-.092-drop;
   cassette.position.set(x,y,-.405);cassette.rotation.set(.18,tilt,-.053+shake*4);
   for(const h of [left,right]){
    const s=h.side;
    arm(h,x+s*.103,y-.054-s*.005,-.316-s*.084*tilt,.66,-s*1.25,.45,0,dt)
   }
   return
  }
  const x=.102*width,y=-.101-drop+shake*.38;
  cam.position.set(x,y,-.47);cam.rotation.set(0,0,0);
  arm(right,x+.084,y-.067,-.383,.73,-1.28,.74,0,dt);
  // Slide the flat cell out, dip the wrist below the frame and snap the new one home.
  const pull=still?0:smooth(a,.19,.36),insert=still?0:smooth(a,.57,.75);
  const away=pull-insert,exchange=still?0:smooth(a,.34,.47)*(1-smooth(a,.47,.59));
  const px=x-.013-.16*away+shake,py=y-.032-.27*exchange+shake;
  const pack=a<.47?spent:cell;
  pack.visible=true;pack.position.set(px,py,-.343+.042*away);
  pack.rotation.z=-.13*away+shake*8;
  arm(left,px-.061,py-.034,-.267+.052*away,.51,1.39,.64-.25*insert,0,dt)
 }
 const sway={yaw:0,pitch:0,y:0,p:0,vy:0,vp:0};
 function pose(dt,still){
  if(action&&(action.t+=dt/action.duration)>1)action=null;
  if(action?.kind&&(action.raised!==P.raised||P.hidden||P.busy||P.zoom||P.sprint||P.airTime))action=null;
  cell.visible=spent.visible=cassette.visible=false;
  if(P.dead||P.won){stage.visible=false;return}
  const a=action?.t||0,reach=action?.door?smooth(a,0,.17)*(1-smooth(a,.62,.98)):0;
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
  const free=!P.hidden&&!action&&!P.zoom&&!moving;
  const board=free&&!!P.busy&&/^(puerta|oeste[12]|este[23]?)$/.test(P.busy.id);
  brace=still||!free?Number(board):lerp(brace,Number(board),1-Math.exp(-18*dt));
  crawl=free&&!still&&!P.busy?lerp(crawl,P.crouch&&P.moving?1:0,1-Math.exp(-12*dt)):0;
  if(P.land>.95||P.tired&&!tired)impact=0;
  tired=P.tired;
  impact=free&&!still&&!P.busy&&!flying?Math.min(1,impact+dt/.44):1;
  const catchWeight=smooth(impact,0,.19)*(1-smooth(impact,.24,1));
  const visible=action?.ward||!P.hidden&&(run>.04||air>.04||!!action||moving||!P.raised||brace>.025||crawl>.025||catchWeight>.025);
  stage.visible=visible;
  // Shoulders carry the stride: the side whose hand drives forward rolls
  // forward and up, both drop into a crawl, the reaching one protracts.
  for(const h of [left,right]){
   const s=h.side,beat=s*sin(P.bob),stride=still?0:run*(1-air);
   const own=action?.door&&h===left?reach:0;
   h.sh.set(s*(.2-.025*crawl-.02*own),
    -.29+.022*stride*beat-.012*stride+.028*air-.045*crawl-.03*catchWeight+.03*own+.015*brace,
    .07-.05*stride*beat-.045*crawl-.075*own-.05*brace);
   // Pole vectors: down and out at rest, back while pumping, down when planting.
   h.pole.set(s*(1.15-.35*crawl-.3*own),-.55-.4*crawl+.2*own,.1+.6*stride-.2*own);
  }
  if(!still&&!P.hidden&&!action?.ward){
   const lean=clamp((step?step[0]*.002:0)+sin(P.bob-.32)*.021,-.035,.035);
   camera.rotation.z+=.009*sin(P.bob-.22)*Math.min(1,P.sway/.03)*(1-run)*(P.zoom?.1:1);
   camera.rotation.z+=lean*run+(transfer?transfer[0]*.001:-.034)*reach+.021*catchWeight*sin(impact*7);
   camera.rotation.x+=run*(step?step[1]*.002:.012*cos(P.bob*2))-.046*P.land-.056*reach;
  }
  // What she holds lags a turn by a few hundredths of a second and settles back:
  // the arms have mass, the aim does not wait for them.
  {let dy=P.yaw-sway.yaw;dy=Math.atan2(sin(dy),cos(dy));const dp=P.pitch-sway.pitch;sway.yaw=P.yaw;sway.pitch=P.pitch;
   const k=dt>0&&!still?1/dt:0,ty=clamp(dy*k*.016,-.07,.07),tp=clamp(dp*k*.012,-.05,.05);
   for(let n=Math.max(1,Math.ceil(dt*120)),h=dt/n,i=0;i<n;i++){
    sway.vy+=(-90*(sway.y-ty)-13*sway.vy)*h;sway.y+=sway.vy*h;sway.vp+=(-90*(sway.p-tp)-13*sway.vp)*h;sway.p+=sway.vp*h}
   if(still)sway.y=sway.p=sway.vy=sway.vp=0;
   lens.rotation.set(sway.p*(1-reach),sway.y*(1-reach),0)}
  if(!visible)return;
  lens.aspect=camera.aspect;lens.updateProjectionMatrix();
  const width=Math.min(1,lens.aspect*.9);
  if(action?.kind){handleItem(a,width,dt,still);return}
  if(action?.ward){
   cam.visible=false;
   for(const h of [left,right]){
    const s=h.side,phase=clamp(a+(s*.022),0,1);
    const locker=sample(action.entering?'hide':'exit',phase);
    const grasp=smooth(phase,0,.16)*(1-smooth(phase,.70,.98));
    const open=smooth(phase,.13,.42)*(1-smooth(phase,.51,.85));
    const retract=action.entering?open:1-open;
    h.palm.visible=h.sleeve.visible=true;
    arm(h,s*width*(.084+.196*retract+.025*sin(PI*phase)),-.42+grasp*(.342-.037*retract+s*.056),-.295-.17*grasp+.117*open,
     .78+.31*open,-s*(.21+.65*open),.17+.46*grasp-.26*open,.49*grasp,dt,locker,.8*grasp);
   }
   return;
  }
  // Aim at the actual board even if the player is standing off to one side.
  const target=board&&P.busy.o?.pos;
  if(target)boardAim.copy(target).project(camera);else if(board)boardAim.set(0,0,0);
  const bx=clamp(boardAim.x,-.48,.48)*lens.aspect*.287,by=clamp(boardAim.y,-.4,.48)*.287;
  for(const h of [left,right]){
   const s=h.side,idx=s===-1?3:8,beat=s*sin(P.bob);
   const hold=h===right&&raise<1&&brace<.025;
   const push=h===left&&action?.door;
   const active=hold||push||brace>=.025||crawl>.025||catchWeight>.025||(air>.038||run>.038)&&(!P.raised||s<0);
   h.sleeve.visible=h.palm.visible=!!active;
   if(!active)continue;
   // The wrist follows an ellipse. It crosses inward before the elbow
   // reaches its highest point and opens on the recovery stroke.
   const lag=sin(P.bob-.54)*s;
   const forward=step?clamp((43-step[idx+2])/58,0,1):.5+.5*beat;
   const lift=step?clamp((step[idx+1]+55)/30,0,1):.5+.5*lag;
   const drive=forward*.68+lift*.32;
   let x=width*(s*(.273-.132*drive)+(step?(step[idx]-s*28)*.004:0));
   let y=-.43+run*(.063+.258*drive+.032*lag),z=-.202-.205*forward;
   let pitch=.32+.44*forward+.18*lag,twist=-s*(.89+.39*drive),curl=.38+.42*drive;
   if(air>.001){
    const apex=sin(PI*clamp(P.airTime/.62,0,1));
    x=lerp(x,width*(jump?jump[idx]*.005:s*(.15+.095*apex)),air);
    y=lerp(y,jump?-.04+jump[idx+1]*.0034:-.226+.135*apex+s*.04,air);
    z=lerp(z,jump?-.4+jump[idx+2]*.002:-.32-.11*apex,air);
    curl=lerp(curl,.07,air);pitch-=.43*air;twist*=1-.72*air;
   }
   if(crawl>.025){
    // Each palm plants on the downstroke and trails back as the body passes it.
    const plant=.5+.5*beat,swing=Math.max(0,s*cos(P.bob));
    x=lerp(x,s*width*(.184+.055*(1-plant)),crawl);
    y=lerp(y,-.268+.049*swing-.028*(1-plant),crawl);
    z=lerp(z,-.291-.196*plant,crawl);
    pitch=lerp(pitch,.028+.27*swing,crawl);twist=lerp(twist,-s*.13,crawl);
    curl=lerp(curl,.06+.16*swing,crawl);
   }
   if(catchWeight>.025){
    x=lerp(x,s*width*.208,catchWeight);
    y=lerp(y,-.174+.033*s,catchWeight);
    z=lerp(z,-.448+.039*s,catchWeight);
    pitch=lerp(pitch,.31,catchWeight);twist*=1-.86*catchWeight;curl*=1-.91*catchWeight;
   }
   if(brace>=.025){
    const effort=still?0:sin((P.busy?.left||0)*26+s)*.002;
    x=lerp(x,bx+s*.134*width,brace);y=lerp(y,by-.115+s*.038+effort,brace);
    z=lerp(z,-.453+effort,brace);pitch=lerp(pitch,1.39,brace);
    twist=lerp(twist,-s*.19,brace);curl=lerp(curl,.065,brace);
   }
   if(push){
    camera.updateMatrixWorld();
    const point=doors.handle(action.door,action.side).project(camera);
    // Release rather than pin the wrist to a screen edge if the player turns.
    const gripWeight=point.z>1?0:reach*(1-smooth(Math.max(Math.abs(point.x),Math.abs(point.y)),1,1.12));
    const dist=.41+.12*smooth(a,.22,.67)+(transfer?clamp(-transfer[5]*.001,-.04,.04):0);
    const offset=dist*Math.tan(lens.fov*PI/360);
    const clasp=smooth(a,.11,.24)*(1-smooth(a,.55,.72));
    const turn=smooth(a,.145,.29)*(1-smooth(a,.39,.59));
    x=lerp(x,clamp(point.x,-1,1)*offset*lens.aspect-.012,gripWeight);
    y=lerp(y,clamp(point.y,-1,1)*offset-.064+.017*clasp,gripWeight);
    z=lerp(z,-dist,gripWeight);
    pitch=lerp(pitch,.83+.28*clasp,gripWeight);
    twist=lerp(twist,.12+(action.side?1:-1)*.44*turn,gripWeight);
    curl=lerp(curl,.08+.72*clasp,gripWeight);
   }
   if(hold){
    const progress=pickup?clamp((pickup[9]+79)/68,0,1):smooth(raise,0,1);
    x=width*(pickup ? .006*pickup[8] : .223-.078*progress);
    x+=width*(.032*sin(progress*PI)+.033*run*lag);
    y=-.274+.245*progress+.044*run*beat+.008*sin(P.bob*.5);
    z=-.4+.153*progress;
    pitch=.65+.2*progress;twist=-1.27+.14*progress;curl=.78;
    cam.position.set(x-.082,y+.074,z-.064);
    cam.rotation.set(.14+.12*progress+.13*run*lag,-.32*(1-progress),-.14+.156*progress);
   }
   const clip=push?transfer:hold?pickup:air>.05?jump:step;
   const weight=push?reach*.32:hold?.48:air>.05?air:free&&!P.crouch?run:0;
   arm(h,x,y,z,pitch,twist,curl,push?reach*.15:0,dt,clip,weight);
  }
  cam.visible=raise<1&&brace<.025;
 }
 function update(dt,still){
  pose(dt,still);
  for(const h of [left,right])h.upper.visible=h.bend.visible=h.sleeve.visible;
 }
 function render(){
  if(!stage.visible)return;
  const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();
  renderer.render(stage,lens);renderer.autoClear=auto;
 }
 // k scales the rig's own lights with the light where she stands (1 is the open farm at night).
 function light(k){k=THREE.MathUtils.clamp(k,.25,1.2);soft.intensity=.74*k;key.intensity=.96*k}
 return {ready,camcorder,reset,touch,hide,react,update,render,light};
}
