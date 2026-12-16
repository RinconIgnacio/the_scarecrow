// The farm hunter takes off in place, folds onto a real ridge, then
// investigates a sound or commits to a warned dive on a visible target.
{
const lines=[],check=(ok,name)=>lines.push((ok?'PASS ':'FAIL ')+name);
try{
 window.requestAnimationFrame=()=>{};renderer.render=()=>{};
 const dt=1/30;
 const step=()=>{S.t+=dt;cUpdate(dt)};
 const until=(done,seconds)=>{for(let n=0;n<seconds*30&&!done();n++)step();return done()};
 S.started=true;
 const start=()=>{
  startChapter(chapterIndex('harvest'),'start');while(cut)endCut();
  P.pos.set(-32,0,34);P.crouch=false;cameraMode(true,false);
  Object.assign(C,{fly:false,state:'roam',flyT:12.01,grace:0,y:0,firstPass:false,wait:13});
  C.g.visible=true;C.pos.set(-46,0,68);C.tgt.set(-32,0,56);
  for(let i=0;i<360;i++)step()
 };
 const watch=()=>until(()=>C.roost?.phase==='watch',15);
 start();const before=C.pos.clone();step();
 check(C.fly&&C.roost?.phase==='approach'&&C.pos.distanceTo(before)<.5,'takes off from the ground without teleporting');
 check(watch(),'arrives at the gable');
 let ridge=C.roost.ridge;
 check(ridge.b.name==='casa'&&Math.abs(C.y-6.94)<.02&&C.pos.distanceTo(ridge.at)<.12,'boots touch the house ridge');
 for(let i=0;i<50;i++)step();
 check(!sees()&&C.aware===0&&C.lift<.01,'wings fold and the house shields a player underneath');
 const noise=new THREE.Vector3(-32,0,55);
 predator.noise(noise,30);step();
 check(C.state==='search'&&C.clue==='sound'&&C.last.distanceTo(noise)<1&&C.roost?.phase==='launch','a loud step sends it off the ridge toward the sampled point');
 P.pos.set(-35,0,31);for(let i=0;i<40;i++)step();
 check(C.last.distanceTo(noise)<1&&!C.roost,'cover breaks tracking on departure');
 start();watch();
 let clear;
 for(let z=49;z>45&&!clear;z--)for(let x=-14;x>=-18;x--){
  const p=new THREE.Vector3(x,0,z);
  if(!inCorn(p)&&!blocked(-32,41,x,z+7,true)&&!lookoutBlocked(p)&&!walls[cellIndex(x,z)]){clear=p;break}
 }
 if(!clear)throw Error('no clear sight line');
 P.pos.copy(clear);C.yaw=0;
 check(!!sees(),'an exposed player can be seen past the eaves');
 check(until(()=>C.state==='hunt',7)&&C.hold>0,'it gives a warning before leaving the roof');
 check(until(()=>predator.locked,5),'the hunter clears the building and locks a dive');
 P.pos.z+=5;
 for(let i=0;i<80&&!P.dead;i++)step();
 check(!P.dead&&!predator.locked,'sidestepping the fixed dive still works');
 start();watch();check(until(()=>!C.roost,10)&&C.fly,'an undisturbed perch ends in a second flight');
 for(const name of ['granero','capilla']){
  startChapter(chapterIndex('wings'));while(cut)endCut();
  const b=blds.find(b=>b.name===name);
  P.pos.set(b.cx,0,b.cz);
  Object.assign(C,{state:'roam',fly:false,flyT:0,aware:0,awayT:0,firstPass:false,y:0});
  C.pos.set(b.cx-27,0,b.cz);C.g.visible=true;step();
  check(watch()&&C.roost.ridge.b===b&&Math.abs(C.y-b.h-b.rise-.24)<.02&&!sees(),name+' catches the hunter above a sheltered player in Wings')
 }
 startChapter(chapterIndex('drain'));while(cut)endCut();
 check(!C.roost&&!C.fly,'changing zone removes the patrol')
}catch(e){lines.push('THROW '+e.stack)}
S.running=false;const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre)
}
