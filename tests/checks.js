// Test the real input handlers and logic without sending each simulated frame to the GPU.
function runChecks(){
 const checks=[],originalLanguage=language.current;
 function check(ok,name){if(!ok)throw Error(name+' after '+checks.at(-1));checks.push(name)}
 const raf=window.requestAnimationFrame, render=renderer.render,delta=clock.getDelta;
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};clock.getDelta=()=>1/30;
 const tick=(n=1)=>{while(n--)frame()};
 const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
 const touch=(el,type,id=1,x=10,y=10)=>{
  const t=new Touch({identifier:id,target:el,clientX:x,clientY:y});
  el.dispatchEvent(new TouchEvent(type,{changedTouches:[t],bubbles:true,cancelable:true}))
 };
 function button(key){
  if(!TOUCH)press('Key'+key);
  else if(key==='Z'||key==='Q')$(key==='Z'?'tbZoom':'tbCamera').click();
  else touch($('tb'+key),'touchstart')
 }
 function aim(x,z,o){
  P.pos.set(x,0,z);collide(P.pos,.35);
  P.yaw=Math.atan2(P.pos.x-o.pos.x,P.pos.z-o.pos.z);
  P.pitch=Math.atan2(o.pos.y-1.62,Math.hypot(P.pos.x-o.pos.x,P.pos.z-o.pos.z));
  tick(3);check(focus===o,'focus '+o.kind+' '+o.id+' actual '+focus?.id);button('E')
 }
 try{
  timing.clear();
  for(let i=0;i<130;i++)timing.record(1/10,true);
  timing.record(20,false);timing.record(4,true);timing.show();
  check($('performanceRate').textContent.startsWith('10.0 FPS'),'real frame intervals exclude pause and resume');
  for(let i=0;i<620;i++)timing.record(1/60,true);
  timing.show();
  check($('performanceRate').textContent.startsWith('60.0 FPS')&&$('performanceDuration').textContent==='10 s','rolling performance window');
  $('resolution').dispatchEvent(new Event('change'));
  check($('performanceSample').hidden,'settings invalidate the previous timing');
  // Exercise the real flock independently of the player's random starting view.
  const roof=new THREE.Group(),flushed=[];
  const birds=createCrows(roof,blds,p=>flushed.push(p.clone()));
  for(const sprint of [false,true]){
   birds.reset();
   const perched=roof.children.filter(o=>o.visible);
   check(perched.length>=3&&perched.length<=6,'random roof perches');
   const bird=perched[0],origin=bird.position.clone();
   const player={pos:origin.clone(),sprint:false};
   player.pos.y=0;player.pos.z+=10;
   birds.update(.2,player,0);
   check(origin.equals(bird.position),'walking ten metres away');
   player.sprint=sprint;
   if(!sprint)player.pos.z-=5;
   flushed.length=0;
   birds.update(.2,player,.2);
   check(bird.position.y>origin.y&&flushed.some(p=>p.equals(origin)),sprint?'running flush':'close flush');
   const count=flushed.length;
   birds.update(.2,player,.4);
   check(count===flushed.length,'one call per takeoff');
  }
  $('start').classList.add('hide');$('tc').classList.add('on');$('hud').hidden=false;
  document.querySelector('[data-lang=en]').click();check($('go').textContent.trim()==='Play','English');
  document.querySelector('[data-lang=es]').click();check($('go').textContent.trim()==='Jugar','Spanish');
  S.started=S.running=true;reset(true);C.timer=500;
  const calls=[],realSound=sound;
  try{
   sound={whistle:(on,gain,pan)=>calls.push({on,gain,pan}),hunt:()=>{},play:()=>{}};
   Object.assign(C,{state:'search',y:0,wasSearching:true,whistleDelay:.05,whistleLeft:0});
   C.pos.set(P.pos.x+6,0,P.pos.z);
   searchVoice(.1,0,false,6);
   check(!calls.at(-1).on,'stationary search is silent');
   searchVoice(.1,.32,true,6);
   check(!calls.at(-1).on,'no airborne whistle');
   searchVoice(.1,.32,false,6);
   const near=calls.at(-1);
   check(near.on&&near.pan>.8&&C.nextWhistle>=S.t+50,'rare walking whistle and cooldown');
   searchVoice(.1,.32,false,38);
   check(near.gain>calls.at(-1).gain*5,'whistle distance');
   C.state='hunt';searchVoice(.1,.32,false,6);
   check(!calls.at(-1).on,'chase stops whistle');
   C.state='search';searchVoice(.1,.32,false,6);
   check(!calls.at(-1).on&&C.whistleDelay===Infinity,'cooldown across searches');
  }finally{sound=realSound}
  reset(true);C.timer=500;
  const jump=()=>TOUCH?touch($('tbJump'),'touchstart'):press('Space');
  jump();tick(8);
  check(P.airTime>0&&P.altitude>.85&&camera.position.y>2.4,'airborne');
  const vertical=P.vertical;jump();check(P.vertical===vertical,'no double jump');
  tick(14);check(!P.airTime&&!P.altitude&&P.land>0,'landing');
  button('C');jump();check(!P.airTime,'no crouch jump');button('C');
  for(const d of doors.entries){
   const b=bAt(new THREE.Vector3(d.x,0,d.z+(d.low?1:-1)));
   P.crouch=d.low;P.pitch=0;P.yaw=0;
   P.pos.set(d.x,0,d.z+1.55);tick(2);
   check(focus===d&&d.label==='Abrir puerta','focus closed '+b.name);
   if(!d.low){
    check(blocked(d.x,d.z+1,d.x,d.z-1),'closed door blocks vision');
    keys.KeyW=true;tick(15);keys.KeyW=false;
    check(P.pos.z>d.z+.35,'closed door blocks player');
   }
   button('E');tick(10);
   check(d.open&&d.t>0&&d.t<1&&d.leaves[0].pivot.rotation.y!==0,'opening '+b.name);
   tick(20);
   check(d.t===1&&!doors.blocks(d.x,d.z+1,d.x,d.z-1),'open passage');
   keys.KeyW=true;tick(d.low?56:16);keys.KeyW=false;
   check(P.pos.z<d.z-.6,'cross threshold');
   P.yaw=Math.PI;tick(3);check(focus===d&&d.label==='Cerrar puerta','inside handle');
   button('E');tick(26);
   check(!d.t&&!d.open,'close from opposite side');
   button('E');tick(30);check(d.t===1&&d.sign===-1,'open away from player');
   button('E');tick(26);
  }
  reset(true);C.timer=500;
  if(TOUCH){
   const r=$('joy').getBoundingClientRect();touch($('joy'),'touchstart');touch($('joy'),'touchmove',1,r.left+r.width/2,r.top);touch($('tbRun'),'touchstart',2)
  }else{press('KeyW');press('ShiftLeft')}
  tick(8);check(P.sprint&&P.pos.z<74,'sprint');if(TOUCH)touch($('tbP'),'touchstart');else press('Escape');
  const prev=S.t;tick(3);check(!S.running&&S.t===prev,'pause');
  check(!$('mapPage').hidden&&$('logPage').hidden&&$('pauseTime').textContent===timecode(S.t),'pause map and frozen tape counter');
  $('logTab').click();check(!$('logPage').hidden&&!$('emptyTapes').hidden,'empty log');
  $('mapTab').click();check($('mapTab').getAttribute('aria-pressed')==='true','back to map');
  document.querySelector('[data-lang=en]').click();
  check($('fieldMap').getAttribute('aria-label')==='Farm map'&&$('pauseChapter').textContent.includes('THE FARM'),'map in English');
  document.querySelector('[data-lang=es]').click();
  check($('pauseChapter').textContent.includes('LA GRANJA'),'map in Spanish');
  press('Escape');tick();check(S.running&&$('pause').classList.contains('hide')&&!P.moving,'resume');
  button('Q');check(!P.raised,'lower');button('F');button('Z');tick(30);
  check(P.raised&&P.nv&&P.zoom&&camera.fov<50,'NV zoom');
  check(!$('mic').hidden&&$('finder').textContent==='2×','zoom metering');
  check(Math.abs(P.bat-(.6-1/82-1/328))<.0001,'power draw');
  C.y=0;C.pos.set(P.pos.x,0,P.pos.z+10);creatureSound(.1,170,.1);
  check(micLevel===0,'ignore sound behind camera');
  C.pos.z=P.pos.z-10;creatureSound(.1,170,.1);
  check(micLevel>0,'amplify sound in frame');
  P.bat=.0001;tick();check(!P.bat&&!P.nv&&P.zoom&&$('mic').hidden,'depletion');button('Z');
  aim(35,-2,inter.find(o=>o.kind==='bat'&&o.pos.x===35));check(P.bat===.4,'battery');button('E');check(P.bat===.4,'single use');
  button('Z');button('F');
  for(const mark of marks){
   const {x,z}=mark.mesh.position; P.pos.set(x,0,z+3);P.yaw=0;P.pitch=0;tick(55);
   check(mark.done,'recording '+x)
  }
  button('Q');check(!P.zoom&&!P.nv&&P.recordings===3,'evidence');
  for(const b of blds){
   P.pos.set(b.cx+2.35,0,b.cz-b.d/2+1);P.yaw=0;keys.KeyW=true;tick(16);check(P.pos.z>b.cz-b.d/2,'blocked standing '+b.name);
   button('C');tick(29);check(P.pos.z<b.cz-b.d/2-.55,'crawl '+b.name);keys.KeyW=false;button('C')
  }
  for(const w of wards){
   aim(w.front.x,w.front.z,w);tick();check(P.hidden===w,'hide');button('Z');tick();check(P.zoom,'zoom in wardrobe');button('Z');button('E');check(!P.hidden,'exit')
  }
  const bottles=inter.filter(o=>o.kind==='bottle');
  for(const o of bottles){const p=new THREE.Vector3(o.pos.x,0,o.pos.z);collide(p,.35);check(p.x===o.pos.x&&p.z===o.pos.z&&!walls[cellIndex(p.x,p.z)],'bottle at '+p.x+' reachable')}
  aim(bottles[0].pos.x,bottles[0].pos.z+1.2,bottles[0]);check(P.bottles===1&&!bottles[0].mesh.visible,'take bottle');
  check(!$('tbG').disabled&&$('tbG').dataset.count==='1','bottle counter');
  Object.assign(C,{state:'roam',y:0,fly:false,aware:0,wait:9});C.g.visible=true;C.pos.set(P.pos.x-50,0,P.pos.z);C.tgt.copy(C.pos);
  P.yaw=0;P.pitch=.15;tick();button('G');check(P.bottles===0&&thrown.length===1,'throw');
  tick(45);check(!thrown.length&&C.state==='search'&&C.tgt.z<P.pos.z-8,'bottle lures the creature');
  check($('tbG').disabled,'no spare bottle');
  button('G');check(!thrown.length,'no bottle to throw');C.state='wait';C.timer=500;C.g.visible=false;
  P.bottles=1;updObj();check($('obj').classList.contains('on'),'objectives show on change');tick(200);check(!$('obj').classList.contains('on'),'objectives leave the view');P.bottles=0;updObj();
  const truck=inter.find(o=>o.kind==='truck');
  aim(.4,77.5,truck);check(!P.won,'truck locked');
  for(const o of inter.filter(o=>o.kind==='tape')){
   aim(o.pos.x,o.pos.z+1.2,o);check(P.tapes.at(-1)===o.id&&!o.mesh.visible&&$('sub').classList.contains('on'),'tape '+o.id)
  }
  check($('obj').textContent.includes(STORY.tapes.length+'/'+STORY.tapes.length),'tape count');
  showLog();check($('log').children.length===STORY.tapes.length&&!$('logWrap').hidden,'tape log');
  check($('tapeCount').textContent==='5/5'&&$('emptyTapes').hidden,'complete transcript index');
  const belt=inter.find(o=>o.id==='correa'),padKey=inter.find(o=>o.kind==='padkey');
  aim(belt.pos.x,belt.pos.z+1.5,belt);check(!P.got.correa&&belt.on&&padlock.visible,'belt padlocked');
  aim(padKey.pos.x,padKey.pos.z+1.2,padKey);check(P.unlocked&&!padlock.visible&&$('obj').querySelectorAll('.ok').length===1,'padlock key');
  for(const o of inter.filter(o=>o.kind==='obj')){
   aim(o.pos.x,o.pos.z+1.5,o);if(cnt()===3)break;
   tick();check(P.got[o.id]&&!o.mesh.visible&&C.state==='search'&&$('chapter').classList.contains('on'),'collect '+o.id);C.state='wait';C.timer=500
  }
  check(cut?.name==='finale'&&!S.running&&$('hud').hidden&&document.body.classList.contains('cine'),'finale starts');
  tick(35);if(!$('steady').checked&&!reduced.matches)check(moon.intensity>1.2,'lightning on cue');
  tick(115);check(cut?.i===1&&!C.g.visible&&wingShadow.visible,'finale shows only its shadow on the grass');
  {let seen=false;while(cut?.i===1){tick();seen||=cut?.i===1&&C.g.visible}check(!seen,'never seen while the shadow unfolds')}
  tick(6);check(cut?.i===2&&C.g.visible&&renderer.domElement.style.filter.includes('blur')&&C.y>.3,'takeoff only as a dark, blurred glimpse');
  tick(60);check(!cut&&renderer.domElement.style.filter===''&&C.fly&&C.y>5,'finale leaves it in the air and clears the blur');
  tick(40);check(!cut&&S.running&&!$('hud').hidden&&C.state==='search','finale hands back control');
  check(C.clue==='bell'&&C.last.z===23&&C.last.distanceTo(P.pos)>10,'bell guards the road without revealing the last pickup');
  play('finale',afterFinale);C.g.visible=false;press('Space');
  check(C.g.visible&&C.pos.z===46&&C.fly&&C.last.z===23&&!C.check&&renderer.domElement.style.filter==='','skipping the bell preserves the same patrol');
  C.state='wait';C.timer=500;
  P.pos.set(1,0,77);P.yaw=Math.atan2(-.2,-2);P.pitch=-.29;tick(3);
  check(focus===truck,'truck repair beats a closer battery when aimed at the truck');
  P.yaw=Math.atan2(-.92,-.78);P.pitch=-.24;tick(3);
  check(focus?.kind==='bat','battery remains selectable by aiming at the hood');
  aim(.4,77.5,truck);check(P.won&&!S.running&&cut?.name==='ending','ending');
  tick(200);check(farm.truck.position.z<79,'truck drives away');
  press('Space');check(cut?.name==='truth','truth after all tapes');
  tick(200);check(!cut&&!$('win').classList.contains('hide')&&!$('winTruth').hidden,'win');$('win').classList.add('hide');
  reset(true);S.running=true;tick(360);
  check(C.state==='wait'&&!C.g.visible,'truck safe while stationary');
  P.pos.set(.4,0,62);tick(60);check(C.state==='wait','no pass yet beside the truck');
  P.pos.set(.4,0,58);{let n=0;while(C.state==='wait'&&n<60){tick();n++}
   check(C.state==='flyby'&&C.firstPass&&!C.g.visible&&n<40,`first pass starts on the road to the house (${(n/30).toFixed(1)} s)`)}
  {let closest=1e9,height=0,shown=false,shadow=false,t=0;
   for(let i=0;i<300&&C.state==='flyby';i++){tick();t++;const d=Math.hypot(C.pos.x-P.pos.x,C.pos.z-P.pos.z);if(d<closest){closest=d;height=C.y}shown||=C.state==='flyby'&&C.g.visible;shadow||=wingShadow.visible}
   check(closest<4&&!shown&&shadow&&height>10,`first pass crosses overhead, only its shadow seen (${closest.toFixed(1)} m, ${height.toFixed(1)} m up${shown?', shown':''})`);
   check(t<150&&C.passPeak,`first pass is a quick scare (${(t/30).toFixed(1)} s)`);
   check(C.state!=='flyby'&&C.g.visible&&!wingShadow.visible,'shadow ends with the first pass')}
  check(farm.update(7.08,false)>.35,'lightning');
  check(farm.update(7.08,true)===0,'reduced motion lightning');
  check(farm.truck.position.z===80,'truck reset');
  const lines=[...STORY.chapters.flat(),...STORY.tapes.map(t=>t.line),...Object.values(STORY.scenes).flat().map(s=>s.line).filter(Boolean)];
  document.querySelector('[data-lang=en]').click();check(lines.every(l=>tr(l)!==l),'story translated');document.querySelector('[data-lang=es]').click();
  $('go').onclick();check(cut?.name==='intro'&&$('hud').hidden,'intro');
  {let shown=false,shadow=false;for(let i=Math.ceil(STORY.scenes.intro.reduce((t,s)=>t+s.dur,0)*30)+8;i--;){tick();shown||=C.g.visible;shadow||=wingShadow.visible}
   check(!shown&&!shadow,'intro never shows the creature or its shadow')}
  check(!cut&&S.running&&C.state==='wait'&&!C.g.visible&&!C.obscured,'intro ends');
  $('go').onclick();press('KeyE');check(cut?.name==='intro','E does not skip');press('Space');check(!cut&&S.running&&!$('hud').hidden,'skip intro');
  $('go').onclick();window.dispatchEvent(new Event('blur'));press('Space');check(!S.running&&!$('pause').classList.contains('hide'),'focus lost in a scene pauses after it');$('pause').classList.add('hide');S.running=true;
  for(const b of blds){
   reset(true);P.hidden=wards[0];C.state='roam';C.fly=true;C.g.visible=true;C.y=12;
   C.pos.set(b.cx+b.w/2+2,0,b.cz);C.tgt.copy(C.pos);
   for(let i=0;i<360;i++)cUpdate(1/60);
   check(!C.fly&&C.y<1,'roof landing '+b.name)
  }
  for(const hz of [20,60,144]){
   for(const b of blds){
    reset(true);P.pos.set(b.cx,0,b.cz);C.state='hunt';C.g.visible=true;C.y=0;C.pos.copy(b.dOut);C.yaw=Math.PI;C.last.copy(P.pos);
    for(let i=0;i<hz*7&&!P.dead;i++)cUpdate(1/hz);
    check(P.dead,'door '+b.name+' '+hz)
   }
   reset(true);P.pos.set(29.8,0,-7.1);C.state='hunt';C.g.visible=true;C.y=0;C.pos.copy(blds[1].dIn);C.yaw=Math.PI;C.last.copy(P.pos);
   for(let i=0;i<hz*7&&!P.dead;i++)cUpdate(1/hz);
   check(P.dead,'hay '+hz)
  }
  const m4=new THREE.Matrix4();let stray=0,blades=0;
  for(const c of grass.cells)for(let i=0;i<c.full;i++){c.m.getMatrixAt(i,m4);const x=m4.elements[12],z=m4.elements[14];blades++;
   if(Math.abs(x)<2.4||blds.some(b=>Math.abs(x-b.cx)<b.w/2&&Math.abs(z-b.cz)<b.d/2))stray++}
  check(blades>50000&&!stray,'grass stays off the road and floors '+blades);
  // Real rig loading and the visual assets are checked before simulating the loop.
  check(C.g.children.filter(m=>m.isSkinnedMesh).length===2,'creature body and facial surface bound');
  // Test the bound vertices, since a coat weight on a toe is invisible
  // to any check that only measures the ankle joint.
  const hide=C.g.children.find(m=>m.isSkinnedMesh&&m.geometry.attributes.position.count>10000);
  const original=hide.geometry;
  C.detail(C.g.position.clone().add(V3([0,0,40])),16);
  check(hide.geometry.index.count<original.index.count/3&&hide.geometry.attributes.skinWeight===original.attributes.skinWeight,'distance mesh shares skinning');
  C.detail(C.g.position,16);
  check(hide.geometry===original&&hide.frustumCulled,'close-up restores the full model');
  const attr=hide.geometry.attributes,feet=[[],[]],sole=new THREE.Vector3();
  for(let i=0;i<attr.position.count;i++){
   const name=hide.skeleton.bones[attr.skinIndex.getX(i)].name;
   if(name==='Foot_L'||name==='Foot_R')feet[Number(name==='Foot_R')].push(i);
  }
  for(const speed of [2.3,5.1]){
   reset(true);C.y=0;C.pos.setScalar(0);C.stride=1;C.alert=speed>4?1:0;C.state=C.alert?'hunt':'roam';
   let worst=1,contact=0,peak=0;
   for(let n=0;n<24;n++){
    C.phase=n*Math.PI/12;animateCreature(1/30,speed/30,false,false,30);C.g.updateMatrixWorld(true);
    feet.forEach((indices,side)=>{
     let y=Infinity;
     for(const i of indices){
      hide.boneTransform(i,sole);
      // r128 reads normalized byte weights as raw bytes on the CPU.
      if(attr.skinWeight.normalized)sole.divideScalar(255);
      y=Math.min(y,sole.applyMatrix4(hide.matrixWorld).y);
     }
     if((n+side*12)%24<7)contact=Math.max(contact,y);
     worst=Math.min(worst,y);peak=Math.max(peak,y);
    });
   }
   check(worst>=-.002&&contact<.012&&peak>.09,'claws plant and clear the ground at '+speed);
  }
  for(const hz of [20,60,144]){
   for(const dodge of [false,true]){
    reset(true);P.pos.set(0,0,28);
    Object.assign(C,{state:'hunt',y:0,yaw:0,fly:false,aware:1});C.g.visible=true;
    C.pos.set(0,0,7);C.last.copy(P.pos);
    let warning=0,crossed=false;
    for(let i=1;i<=hz*3.3&&!P.dead;i++){
     cUpdate(1/hz);
     if(!warning&&predator.locked){
      warning=i;
      check($('msg').textContent===tr('¡En picado! Esquiva hacia un lado.'),'audible and visible dive cue '+hz);
     }
     if(dodge&&warning&&i-warning>.26*hz)P.pos.x=Math.min(4,P.pos.x+6/hz);
     if(C.pos.z>=27&&!crossed){
      crossed=true;
      check(!!warning&&(i-warning)/hz>.91,'advance dive warning '+hz);
      check(Math.abs(C.pos.x)<.03,'committed path '+hz);
     }
    }
    check(!!warning&&(P.dead!==dodge),'avoidable aerial strike '+hz+' dodge '+dodge);
   }
  }
  reset(true);P.pos.set(0,0,28);
  Object.assign(C,{state:'hunt',y:0,yaw:0,fly:false,aware:1});C.g.visible=true;
  C.pos.set(0,0,7);C.last.copy(P.pos);
  for(let i=0;i<20;i++)cUpdate(1/60);
  P.hidden=wards[0];P.pos.copy(wards[0].front);
  for(let i=0;i<66;i++)cUpdate(1/60);
  check(!predator.locked&&!P.dead&&C.last.z===28,'breaking sight during climb aborts the dive');
  reset(true);C.state='roam';C.g.visible=true;C.pos.set(0,0,18);C.y=0;C.yaw=0;
  P.pos.set(0,0,9);check(!sees(),'no eyes behind the head');
  predator.noise(P.pos,24);P.pos.set(0,0,5);cUpdate(1/30);
  check(C.state==='search'&&C.clue==='sound'&&C.last.z===9,'sound stays at emission point');
  reset(true);C.state='roam';C.g.visible=true;C.pos.set(0,0,18);C.y=0;C.yaw=0;
  P.pos.set(0,0,9);P.fear=.97;
  const old=P.pos.clone();predator.sense(.01,false,9);
  P.crouch=true;P.pos.set(0,0,1);
  let scent=null;
  for(let i=0;i<105;i++)scent=predator.sense(1/30,false,17)||scent;
  check(scent?.kind==='scent'&&scent.point.distanceTo(old)>3&&scent.point.distanceTo(old)<6.4,'scent is stale and approximate');
  check(P.fear<.1&&!C.check,'crouching restores calm without giving away a wardrobe');
  reset(true);C.state='roam';C.g.visible=true;C.pos.set(0,0,18);C.y=0;
  P.pos.set(0,0,9);P.fear=1;predator.sense(.01,false,9);P.hidden=wards[0];
  C.pos.set(0,0,60);for(let i=0;i<255;i++)predator.sense(1/30,false,51);
  C.pos.set(0,0,18);check(!predator.sense(.03,false,9)&&!P.fear,'old scent expires');
  // The creature predicts, remembers hiding places, guards parts and learns the bottle trick.
  reset(true);P.pos.set(90,0,-100);Object.assign(C,{state:'hunt',fly:false,y:0,lost:0,sawHide:false});C.g.visible=true;
  C.pos.set(0,0,-60);C.last.set(0,0,40);C.pv.set(0,0,3);cUpdate(1/30);check(Math.abs(C.last.z-44.8)<.01&&C.last.x===0,'creature predicts where you ran');
  let guarded=0;for(let i=0;i<200;i++){const v=roamPick();if(inter.some(o=>o.kind==='obj'&&o.on&&Math.hypot(v.x-o.pos.x,v.z-o.pos.z)<17.5))guarded++}
  check(guarded>50,'creature guards missing parts '+guarded);
  reset(true);Object.assign(C,{state:'roam',fly:false,y:0,lures:2});C.g.visible=true;C.pos.set(0,0,20);P.pos.set(0,0,60);
  P.bottles=1;throwBottle();const distant=thrown.pop();scene.remove(distant.mesh);
  check(!distant.origin&&!lure(V3([0,0,10]),distant.origin)&&C.state==='roam','unseen distant throw never reveals the player');
  P.pos.set(0,0,12);P.bottles=1;throwBottle();const near=thrown.pop();scene.remove(near.mesh);
  P.pos.set(0,0,37);
  check(near.origin&&lure(V3([0,0,10]),near.origin)&&C.tgt.z===12,'heard throw records launch point only');
  reset(true);const w=wards[0];
  Object.assign(C,{state:'roam',fly:false,y:0,aware:0});C.g.visible=true;
  C.pos.copy(w.front).add(V3([0,0,2]));P.pos.set(0,0,65);
  searchAt(w.front,5,'scent');check(!C.check,'scent never selects a wardrobe');
  searchAt(w.front,5,'sight');check(C.check===w&&!w.inspected,'a nearby empty wardrobe is also investigated');
  for(let i=0;i<60;i++)cUpdate(1/30);
  check(w.inspected,'visiting the empty wardrobe builds memory');
  reset(true);check(!w.inspected,'restart clears the memory');
  Object.assign(C,{state:'hunt',lost:4.6,fly:false,y:0,sawHide:false});C.g.visible=true;
  P.hidden=w;P.pos.copy(w.front);C.last.copy(w.front);C.pos.copy(w.front).add(V3([0,0,6]));collide(C.pos,.45);
  for(let i=0;i<150&&!P.dead;i++)cUpdate(1/30);
  check(!P.dead&&w.inspected&&!C.check,'the first unwitnessed hiding place is safe');
  searchAt(w.front,10,'sight');C.pos.copy(w.front);cUpdate(1/30);
  check(!P.dead,'checking a familiar wardrobe takes time');
  for(let i=0;i<60&&!P.dead;i++)cUpdate(1/30);
  check(P.dead,'repeated search of an inspected wardrobe');
  tick(76);check(C.g.parent===capture.stage&&$('over').classList.contains('hide'),'feeding shot');tick(125);check(!$('over').classList.contains('hide'),'death');$('over').classList.add('hide');reset(false);tick();check(C.g.parent===scene&&C.hat.visible,'restore creature after capture');check(!P.dead&&P.bat===.6&&!P.recordings&&inter.every(o=>o.on),'retry');
  P.pos.set(-32,0,24.5);P.yaw=0;C.pos.set(-32,0,25.55);$('steady').checked=true;
  die();tick(25);
  check(C.pos.z>P.pos.z&&$('hud').hidden,'unobstructed capture near wall');
  check(camera.position.y===1.63&&Math.abs(camera.rotation.z)<.001,'reduced motion capture');
  return (TOUCH?'Touch':'Desktop')+' passed '+checks.length+' checks';
 }finally{document.querySelector("[data-lang="+originalLanguage+"]").click();renderer.render=render;clock.getDelta=delta;window.requestAnimationFrame=raf;S.running=false}
}
const result=document.createElement('pre');
async function verifyGame(){
try{await assetsReady;await C.detailReady;result.textContent=runChecks()}
catch(error){result.textContent=error.stack;console.error(error)}
document.body.replaceChildren(result);
}
verifyGame();
