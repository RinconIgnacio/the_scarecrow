// A survivor who walks with Lucía (Inés below the chapel). She keeps to the path
// Lucía actually walked, a couple of metres behind, so she never cuts through a
// wall or appears anywhere she did not walk to. One leg is hurt: she favours it,
// steadies herself with a hand on her thigh, and drops low when Lucía hides.
function createCompanion({figure,lambert,THREE}){
 const fig=figure(lambert(0x6a2f2a),lambert(0x2c2a33),null);
 const {upper,arms,legs,head}=fig;
 const trail=[],at=new THREE.Vector3(),goal=new THREE.Vector3();
 let mode='off',phase=0,speed=0,low=0,yaw=0,talkT=0;
 const SPACING=.25,KEEP=1.7,PACE=2.3;
 function place(x,z,facing){fig.position.set(x,0,z);yaw=facing;fig.rotation.y=yaw;trail.length=0}
 // Waiting: sitting against the wall behind the door, the bad leg out straight.
 function wait(x,z,facing){mode='wait';place(x,z,facing);fig.visible=true}
 function follow(){if(mode!=='off')mode='follow'}
 function hide(){fig.visible=false;mode='off';trail.length=0}
 function record(p){
  const last=trail[trail.length-1];
  if(!last||Math.hypot(p.x-last.x,p.z-last.z)>=SPACING)trail.push({x:p.x,z:p.z});
  if(trail.length>400)trail.shift();
 }
 function update(dt,player,{crouched=false,hidden=false}={}){
  if(mode==='off'||!fig.visible)return;
  if(mode==='wait'){
   // Seated: knees up, one leg out, head resting back against the boards.
   fig.position.y=-.5;legs[0].rotation.set(-1.35,0,.12);legs[1].rotation.set(-1.5,0,-.05);
   upper.rotation.set(-.12,0,.04);head.rotation.set(-.18+.03*Math.sin((talkT+=dt)*1.3),.25,0);
   arms[0].rotation.set(-.35,0,.15);arms[1].rotation.set(-.9,0,-.2);return
  }
  record(player);
  // Walk to the trail point about KEEP metres behind Lucía, measured along her path.
  let remain=KEEP,target=null;
  for(let i=trail.length-1;i>0;i--){const a=trail[i],b=trail[i-1],d=Math.hypot(a.x-b.x,a.z-b.z);if(remain<=d){target=b;break}remain-=d}
  at.copy(fig.position);at.y=0;
  const close=Math.hypot(player.x-at.x,player.z-at.z)<KEEP*.9;
  let want=0;
  if(target&&!close){goal.set(target.x,0,target.z);const d=at.distanceTo(goal);want=d>.08?Math.min(PACE,.8+d*1.2):0;
   if(want){const step=Math.min(d,want*dt);fig.position.x+=(goal.x-at.x)/d*step;fig.position.z+=(goal.z-at.z)/d*step;
    let turn=Math.atan2(goal.x-at.x,goal.z-at.z)-yaw;turn=Math.atan2(Math.sin(turn),Math.cos(turn));yaw+=turn*Math.min(1,dt*6)}}
  // Drop the trail she has already walked past.
  while(trail.length>2&&Math.hypot(trail[0].x-fig.position.x,trail[0].z-fig.position.z)<SPACING*1.5)trail.shift();
  speed+=(want-speed)*Math.min(1,dt*5);
  fig.rotation.y=yaw;
  low+=((crouched||hidden?1:0)-low)*Math.min(1,dt*4);
  // A limp: the hurt left leg barely bends and the hips dip as she lands on the good one.
  phase+=dt*speed*3.4;
  const s=Math.sin(phase),stride=Math.min(1,speed/1.2);
  legs[0].rotation.set((.28*s)*stride-.9*low,0,0);
  legs[1].rotation.set((-.5*s)*stride-1.25*low,0,0);
  fig.position.y=-.035*Math.max(0,-s)*stride-.42*low;
  upper.rotation.set(.08+.16*stride+.5*low,0,-.07*Math.max(0,s)*stride);
  arms[0].rotation.set(-.55-.2*low,0,.18);                // hand on the hurt thigh
  arms[1].rotation.set(.32*s*stride-.15-.4*low,0,-.12);
  head.rotation.set(-.1-.25*low,.1*Math.sin(phase*.5),0);
 }
 return {fig,wait,follow,hide,update,get mode(){return mode}};
}
