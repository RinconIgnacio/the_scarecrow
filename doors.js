// The navigation grid treats front thresholds as routes. Moving leaves
// resolve contact and line of sight separately, in hinge-local space.
function buildDoors({scene,farm,blds,P,C,fx,soundAt}){
 const entries=[],smooth=THREE.MathUtils.smoothstep;
 const iron=new THREE.MeshPhongMaterial({color:0x29262a,specular:0x393b42});
 const brass=new THREE.MeshPhongMaterial({color:0xbf975d,specular:0x796242});
 const clamp=THREE.MathUtils.clamp;
 for(const b of blds){
  const panel=farm.surface('boards',({casa:0x9b7151,granero:0xa04332,capilla:0x766049})[b.name],.7,1.3,.015,Math.PI/2);
  for(const low of [false,true]){
   const x=b.cx+(low?2.35:0),z=b.cz+(low?-1:1)*b.d/2;
   const w=low?.823:1.086,h=low?1.2:2.56;
   const d={x,z,w,low,h,leaves:[],kind:'door',on:true,pos:new THREE.Vector3(x,h*.44,z)};
   for(const s of [-1,1]){
    const pivot=new THREE.Group();scene.add(pivot);pivot.position.set(x-s*w,.024,z);
    const beam=(material,u,v,depth,width,height,size)=>farm.cube(pivot,material,u*s,v,depth,width,height,size);
    beam(panel,.5*w,.5*h,0,w-.014,h,.082);
    const grips=[];
    for(const side of [-1,1]){
     for(const edge of [.06,w-.06])beam(farm.wood,edge,h/2,.049*side,.092,h,.033);
     for(const y of [.12,h-.12])beam(farm.wood,w/2,y,.054*side,w,.104,.037);
     if(b.name==='granero'||low){
      beam(farm.wood,w/2,h/2,.064*side,.099,Math.hypot(w-.2,h-.34),.044).rotation.z=-s*Math.atan2(w-.2,h-.34);
     }else{
      for(const y of [h*.31,h*.68])beam(farm.wood,w/2,y,.055*side,w,.092,.036);
     }
     for(const y of [h*.14,h*.82]){
      beam(iron,w*.2,y,.078*side,w*.39,.058,.018);
      for(const u of [.12,.32])beam(brass,w*u,y,.094*side,.022,.022,.01);
     }
     const handle=w-.15;
     beam(iron,handle,h*.44,.077*side,.091,.238,.037);
     farm.rod(pivot,brass,[s*handle,h*.44,.076*side],[s*handle,h*.44,.165*side],.032,.026);
     const lever=new THREE.Group();
     lever.position.set(s*handle,h*.44,.165*side);
     pivot.add(lever);grips.push(lever);
     farm.rod(lever,brass,[0,0,0],[-s*.142,0,0],.026,.019);
    }
    d.leaves.push({s,pivot,grips,trim:pivot.children.slice(1)});
   }
   entries.push(d);
  }
 }
 function pose(d){
  const turn=1.54*d.sign*smooth(d.t,.16,.95);
  for(const l of d.leaves){
   l.pivot.rotation.y=l.s*turn;
   const u=d.open?d.t:1-d.t;
   for(const lever of l.grips)lever.rotation.z=l.s*.46*smooth(u,.145,.29)*(1-smooth(u,.39,.59));
   l.dx=l.s*Math.cos(turn);l.dz=-Math.sin(turn);
  }
 }
 function reset(){
  for(const d of entries){
   Object.assign(d,{sign:1,t:0,open:false,speed:0,label:'Abrir puerta',on:true,locked:false});
   pose(d);
  }
 }
 function toggle(d,actor=P,quick=false){
  if(d.speed&&actor===P)return false;
  if(!d.t)d.sign=actor.pos.z>=d.z?1:-1;
  d.open=!d.open;d.speed=(d.open?1:-1)/(quick?.34:d.open?.91:.8);
  d.label=d.open?'Cerrar puerta':'Abrir puerta';
  const level=actor===P?.26:.36*clamp(1-P.pos.distanceTo(d.pos)/20,0,1);
  const pos=soundAt(d.pos);
  if(d.open)fx('lock',level*.56,{pos,rate:1.24});
  fx('door',level,{rate:quick?1.27:d.low?1.06:.84,pos});
  if(quick)fx('slam',level*.82,{pos,rate:d.low?1.13:.88,delay:.24});
  return true;
 }
 // True when a door finished opening or closing, so the creature's grid can follow its leaves.
 function update(dt){
  let settled=false;
  for(const d of entries){
   if(!d.speed)continue;
   // A closing pair must never trap someone standing across its path.
   if(d.speed<0&&Math.abs(P.pos.z-d.z)<.41&&Math.abs(P.pos.x-d.x)<d.w+.24){
    toggle(d,C,true);
   }
   d.t=clamp(d.t+d.speed*dt,0,1);pose(d);
   if(!d.t||d.t===1){
    if(!d.t)fx('shut',.28*clamp(1-P.pos.distanceTo(d.pos)/22,0,1),{pos:soundAt(d.pos)});
    d.speed=0;settled=true;
   }
  }
  return settled;
 }
 function collide(p,r){
  for(const d of entries){
   if(Math.abs(p.x-d.x)>2||Math.abs(p.z-d.z)>2)continue;
   if(!d.open&&Math.abs(p.x-d.x)<d.w+.12&&Math.abs(p.z-d.z)<r+.27){
    if(p===C.pos&&!d.low&&!d.locked)toggle(d,C,true);   // it never opens a barred door
    if(p===P.pos&&P.crouch&&d.low&&!d.speed)toggle(d,P,true);
   }
   for(const l of d.leaves){
    const x=p.x-l.pivot.position.x,z=p.z-d.z;
    const a=clamp(x*l.dx+z*l.dz,0,d.w);
    const dx=x-a*l.dx,dz=z-a*l.dz,len=Math.hypot(dx,dz);
    if(len<r+.055){
     if(len<1e-6)p.z+=d.sign*(r+.056);
     else{const push=(r+.055)/len-1;p.x+=push*dx;p.z+=push*dz}
    }
   }
  }
 }
 function blocks(ax,az,bx,bz){
  for(const d of entries){
   if(d.low||Math.max(ax,bx)<d.x-d.w||Math.min(ax,bx)>d.x+d.w||
    Math.max(az,bz)<d.z-d.w||Math.min(az,bz)>d.z+d.w)continue;
   for(const l of d.leaves){
    const x=ax-l.pivot.position.x,z=az-d.z;
    const a=x*l.dz-z*l.dx,delta=(bx-ax)*l.dz-(bz-az)*l.dx;
    if(Math.abs(delta)<1e-8)continue;
    const t=-a/delta;
    if(t<0||t>1)continue;
    const u=(x+t*(bx-ax))*l.dx+(z+t*(bz-az))*l.dz;
    if(u>=-.025&&u<=d.w+.025)return true;
   }
  }
  return false;
 }
 function focus(){
  for(const d of entries){
   if(d.speed||d.locked||d.low&&!P.crouch)continue;
   if(d.open&&Math.abs(P.pos.z-d.z)<.41&&Math.abs(P.pos.x-d.x)<d.w+.24)continue; // update() would reopen it
   const x=d.x-P.pos.x,z=d.z-P.pos.z,dist=Math.hypot(x,z);
   if(dist>2.17)continue;
   if(dist<1.03||-x*Math.sin(P.yaw)-z*Math.cos(P.yaw)>.58*dist)return d;
  }
  return null;
 }
 function handle(d,side=P.pos.z<d.z?0:1){
  const l=d.leaves[side];
  return l.grips[side].localToWorld(new THREE.Vector3(-.075*l.s,0,0));
 }
 reset();
 return {entries,reset,handle,focus,blocks,collide,update,toggle};
}
