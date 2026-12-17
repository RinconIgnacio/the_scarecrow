// Escape lab (developer prototype): obstacles that change a chase.
// Vaults: fences she clears with Jump. Her vault is quick, loud when she runs it.
//  The hunter walks round them (the nav grid treats a fence as a wall); used
//  twice inside half a minute while it hunts, it rips the fence out when it
//  reaches it (the way Dead by Daylight closes a window someone abuses).
// Drops: tall things she can pull over with Use. Pulling one over is loud.
//  If it lands on the hunter it staggers for a moment; otherwise it is a wall
//  the hunter has to tear through, which takes it a few seconds.
// Nothing here works in the open against a hunter in the air: it flies over.
function createChase({scene,cols,P,C,fx,soundAt,noise,rebuildNav,cube,wood,dark,hay,height,neck,msg}){
 const V=THREE.Vector3,{smoothstep,clamp}=THREE.MathUtils;
 const root=new THREE.Group();root.visible=false;scene.add(root);
 const vaults=[],drops=[];let active=false,vault=null,clock=0;
 // a fence across the path: [x,z, along x?, length]
 function fence(x,z,alongX,len){
  const g=new THREE.Group();root.add(g);const y=height(x,z);g.position.set(x,y,z);if(!alongX)g.rotation.y=Math.PI/2;
  for(let i=0;i<=Math.round(len/1.2);i++)cube(g,wood,-len/2+i*len/Math.round(len/1.2),.55,0,.12,1.1,.12);
  for(const h of [.42,.92])cube(g,wood,0,h,0,len,.13,.05).rotation.z=(h-.6)*.04;
  const c=alongX?{x0:x-len/2,x1:x+len/2,z0:z-.25,z1:z+.25}:{x0:x-.25,x1:x+.25,z0:z-len/2,z1:z+len/2};   // thicker than the rails: at a run the hunter moves 22 cm a frame
  const v={mesh:g,col:Object.assign(c,{vault:true}),alongX,x,z,len,uses:[],gone:false,rip:0};vaults.push(v);return v
 }
 // something tall that falls flat across [x,z]; standing at its base, it tips toward fall (+1/-1 on its normal)
 function tall(x,z,alongX,len,fall,kind){
  const g=new THREE.Group(),y=height(x,z);root.add(g);
  const pivot=new THREE.Group();g.add(pivot);g.position.set(x,y,z);if(!alongX)g.rotation.y=Math.PI/2;
  // a shelf of planks and crates, or a stack of bales
  const H=kind==='shelf'?2.3:1.5;
  if(kind==='shelf'){for(const sx of [-len/2+.05,len/2-.05])cube(pivot,wood,sx,H/2,0,.08,H,.4);for(const h of [.15,.75,1.35,1.95,2.25])cube(pivot,wood,0,h,0,len,.05,.42);
   for(let i=0;i<4;i++)cube(pivot,dark,-len/2+.3+i*(len-.6)/3,.95+.6*(i%2),0,.26,.28,.3)}
  else for(let r=0;r<3;r++)for(let i=0;i<4;i++){const b=cube(pivot,hay||wood,-len*3/8+i*len/4+(r%2)*.15,.25+r*.5,0,len/4-.06,.46,.5);b.rotation.y=.04*Math.sin(i*3+r)}
  const n=alongX?new V(0,0,fall):new V(fall,0,0);
  // once down it lies its full height along the fall side, its own length across
  const cx=x+n.x*H/2,cz=z+n.z*H/2;
  const col=alongX?{x0:x-len/2,x1:x+len/2,z0:cz-H/2,z1:cz+H/2}:{x0:cx-H/2,x1:cx+H/2,z0:z-len/2,z1:z+len/2};
  const stand=alongX?{x0:x-len/2,x1:x+len/2,z0:z-.22,z1:z+.22}:{x0:x-.22,x1:x+.22,z0:z-len/2,z1:z+len/2};
  const d={mesh:g,pivot,fall,alongX,x,z,len,n,col,stand,state:'up',t:0,tear:0,label:kind==='shelf'?'Tirar la estantería':'Tirar las pacas'};drops.push(d);return d
 }
 // Around the farmhouse (casa: x -39..-25, z 24..36, door south at x -32, crawl gap north).
 fence(-32,43.5,true,5.2);          // across the front path
 fence(-44.5,30,false,6);           // the west side yard
 fence(-19.5,32,false,5);           // east of the house, toward the road
 fence(-27,17.5,true,5);            // behind the house, after the crawl gap
 tall(-30.45,35.1,false,1.2,-1,'shelf');  // inside, east of the door: falls west across the doorway
 tall(-22.25,28.4,true,5.4,1,'bales');   // a bale wall between the house and the east fence
 function setActive(on){
  if(on===active)return;active=on;root.visible=on;
  for(const v of vaults){const i=cols.indexOf(v.col);if(on&&!v.gone&&i<0)cols.push(v.col);if(!on&&i>=0)cols.splice(i,1)}
  for(const d of drops){for(const c of [d.col,d.stand]){const i=cols.indexOf(c);if(i>=0)cols.splice(i,1)}if(on)cols.push(d.state==='up'?d.stand:d.col)}
  rebuildNav();
 }
 function reset(){
  vault=null;clock=0;
  for(const v of vaults){v.gone=false;v.uses.length=0;v.rip=0;v.mesh.visible=true;v.mesh.rotation.z=0}
  for(const d of drops){d.state='up';d.t=d.tear=0;d.pivot.rotation.set(0,0,0);d.mesh.visible=true}
  if(active){active=false;setActive(true)}
 }
 const faceDir=()=>new V(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
 // Jump in front of a fence, facing it: over it, not into it.
 function findVault(){
  if(!active||vault||P.hidden||P.crouch||P.airTime)return null;
  const f=faceDir();
  for(const v of vaults){
   if(v.gone)continue;const c=v.col;
   const lat=v.alongX?P.pos.x:P.pos.z,lo=v.alongX?c.x0:c.z0,hi=v.alongX?c.x1:c.z1;
   if(lat<lo+.25||lat>hi-.25)continue;
   const off=v.alongX?P.pos.z-v.z:P.pos.x-v.x,side=Math.sign(off)||1;
   if(Math.abs(off)>1.15)continue;
   if((v.alongX?f.z:f.x)*-side<.45)continue;
   return {v,side}
  }
  return null
 }
 function tryVault(){
  const hit=findVault();if(!hit)return false;const {v,side}=hit;
  const to=P.pos.clone();if(v.alongX)to.z=v.z-side*.85;else to.x=v.x-side*.85;
  const fast=P.sprint||P.vel.length()>4.2;
  vault={v,from:P.pos.clone(),to,t:0,dur:fast?.5:.78,fast,speed:P.vel.length()};
  v.uses.push(clock);while(v.uses.length&&clock-v.uses[0]>30)v.uses.shift();
  fx('cloth',.2,{rate:1.2});fx('wood'+(vaults.indexOf(v)%3),fast?.34:.2,{pos:soundAt(v.mesh.position,.6),rate:1.1});
  noise(v.mesh.position.clone(),fast?16:9);P.stam=Math.max(0,P.stam-(fast?.06:.02));
  return true
 }
 // While she vaults, she owns the camera height and position. Returns true while busy.
 function stepVault(dt){
  if(!vault)return false;
  const k=vault,a=(k.t+=dt/k.dur),e=smoothstep(a,0,1);
  P.pos.lerpVectors(k.from,k.to,e);
  // up onto her hands, over, and a drop onto the far side
  P.altitude=(k.fast?.42:.55)*Math.sin(Math.PI*Math.min(1,a*1.05));
  P.moving=true;P.sprint=k.fast;
  if(a>=1){
   P.altitude=0;P.land=k.fast?.55:.35;neck.dv-=k.fast?.32:.18;
   const dir=k.to.clone().sub(k.from).setY(0).normalize();P.vel.copy(dir).multiplyScalar(Math.max(k.speed,k.fast?5:2.4));
   fx('boots'+(k.fast?1:2),k.fast?.3:.18,{rate:.95});vault=null
  }
  return true
 }
 // Use near a standing drop pulls it over.
 function nearDrop(){
  if(!active||vault||P.hidden)return null;const f=faceDir();
  for(const d of drops){
   if(d.state!=='up')continue;
   const dx=d.x-P.pos.x,dz=d.z-P.pos.z,dist=Math.hypot(dx,dz);
   if(dist<1.9&&(f.x*dx+f.z*dz)/(dist||1)>.35)return d
  }
  return null
 }
 function tryDrop(){
  const d=nearDrop();if(!d)return false;
  d.state='falling';d.t=0;
  const i=cols.indexOf(d.stand);if(i>=0)cols.splice(i,1);
  fx('clatter',.5,{pos:soundAt(d.mesh.position,1)});fx('wood0',.45,{pos:soundAt(d.mesh.position,.5),rate:.7,delay:.3});
  noise(d.mesh.position.clone(),22);
  return true
 }
 function update(dt){
  if(!active)return;clock+=dt;
  for(const d of drops){
   if(d.state==='falling'){
    d.t+=dt;const a=Math.min(1,d.t/.45),ang=a*a*Math.PI/2;
    // tips over its base edge toward the fall side
    d.pivot.rotation.x=d.fall*ang;
    if(a>=1){
     d.state='down';cols.push(d.col);rebuildNav();fx('clatter',.55,{pos:soundAt(d.mesh.position,.4),rate:.8});
     const c=d.col,hit=C.g.visible&&C.y<1.4&&C.pos.x>c.x0-.7&&C.pos.x<c.x1+.7&&C.pos.z>c.z0-.9&&C.pos.z<c.z1+.9;
     if(hit){C.hold=2.4;C.motion?.impact(4);fx('roar',.45,{pos:soundAt(C.pos,C.y+1.6),rate:1.15});
      // knocked clear of the wall it now lies under
      C.pos.addScaledVector(d.n,1.6)}
    }
   }else if(d.state==='down'&&C.g.visible&&C.y<1.4&&(C.state==='hunt'||C.state==='search')){
    // it tears through when it stands against the pile
    const c=d.col,near=C.pos.x>c.x0-1.3&&C.pos.x<c.x1+1.3&&C.pos.z>c.z0-1.3&&C.pos.z<c.z1+1.3;
    if(near){d.tear+=dt;if(Math.floor(d.tear/.7)!==Math.floor((d.tear-dt)/.7))fx('wood'+(Math.floor(d.tear/.7)%3),.4,{pos:soundAt(d.mesh.position,.6),rate:.75});
     if(d.tear>3.2){d.state='gone';d.mesh.visible=false;const i=cols.indexOf(d.col);if(i>=0)cols.splice(i,1);rebuildNav();fx('clatter',.6,{pos:soundAt(d.mesh.position,.6),rate:.6})}}
   }
  }
  for(const v of vaults){
   if(v.gone)continue;
   const recent=v.uses.filter(t=>clock-t<30).length;
   const c=v.col,gx=C.pos.x-clamp(C.pos.x,c.x0,c.x1),gz=C.pos.z-clamp(C.pos.z,c.z0,c.z1);
   const near=C.g.visible&&C.y<1.4&&(C.state==='hunt'||C.state==='search')&&Math.hypot(gx,gz)<1.6;
   if(recent>=2&&near){v.rip+=dt;v.mesh.rotation.z=.15*Math.sin(v.rip*30)*(1-v.rip);
    if(v.rip>1){v.gone=true;v.mesh.visible=false;const i=cols.indexOf(v.col);if(i>=0)cols.splice(i,1);rebuildNav();
     fx('clatter',.6,{pos:soundAt(v.mesh.position,.5),rate:.7});fx('roar',.3,{pos:soundAt(C.pos,C.y+1.6)})}}
  }
 }
 return {setActive,reset,tryVault,canVault:()=>!!findVault(),stepVault,nearDrop,tryDrop,update,get active(){return active},get vaulting(){return !!vault},vaults,drops}
}
