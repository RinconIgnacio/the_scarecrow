// Local +Z points towards the beak. Each pair leaves over the front eave.
function createCrows(scene,buildings,onFlush){
 const black=new THREE.MeshPhongMaterial({color:0x10121a,specular:0x171b21,shininess:12,side:THREE.DoubleSide});
 const plumage=new THREE.MeshLambertMaterial({color:0x11131c,side:THREE.DoubleSide});
 const ball=new THREE.SphereGeometry(1,10,7),point=new THREE.ConeGeometry(1,1,6);
 function feathers(points){
  const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,z)));
  return new THREE.ShapeGeometry(shape).rotateX(Math.PI/2);
 }
 const arm=feathers([[0,.09],[.18,.15],[.3,.16],[.36,.13],[.34,-.145],[.23,-.17],[.11,-.15],[0,-.09]]);
 const tips=feathers([[0,.15],[.14,.14],[.44,.08],[.25,.055],[.46,.01],[.26,0],[.43,-.07],[.24,-.05],[.37,-.14],[.21,-.1],[.3,-.18],[0,-.15]]);
 function part(parent,geo,x,y,z,w=1,h=1,d=1){
  const obj=new THREE.Mesh(geo,geo===arm||geo===tips?plumage:black);
  obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj;
 }
 function bird(b,side){
  const root=new THREE.Group();scene.add(root);
  part(root,ball,0,0,0,.125,.14,.265);
  const head=part(root,ball,0,.115,.19,.104,.103,.114);
  part(root,point,0,.108,.332,.047,.17,.042).rotation.x=Math.PI/2;
  part(root,point,0,-.025,-.27,.106,.36,.034).rotation.x=Math.PI/2;
  const wings=[-1,1].map(sign=>{
   const leg=part(root,point,sign*.052,-.18,.065,.016,.19,.016);
   const shoulder=part(root,arm,sign*.075,.042,.02,sign);
   const hand=part(shoulder,tips,.32,0,0);
   return {leg,shoulder,hand,sign};
  });
  return {root,head,wings,b,side};
 }
 const flock=buildings.flatMap(b=>[-1,1].map(side=>bird(b,side)));
 function reset(){
  for(const c of flock){
   const {b,root,side}=c;
   const x=side*b.w*(.24+.2*Math.random());
   root.position.set(b.cx+x,b.h+b.rise*(1-2*Math.abs(x)/b.w)+.43,b.cz+b.d/2+.39);
   root.visible=false;
   c.phase=Math.random()*6.28;c.elapsed=null;
   c.yaw=side*(.55+Math.random()*.6);
   c.speed=6+Math.random()*3;
  }
  for(const b of buildings){
   const pair=flock.filter(c=>c.b===b);
   pair[Math.random()<.5?0:1].root.visible=true;
   if(Math.random()<.5)pair.forEach(c=>c.root.visible=true);
  }
  update(0,null,0);
 }
 // A passing threat (the creature) flushes them too: an omen, heard but not reported to it.
 function update(dt,player,time,threat=null){
  for(const c of flock){
   const {root,wings,phase}=c;
   if(!root.visible)continue;
   const p=root.position;
   if(c.elapsed===null&&player&&!player.hidden){
    const range=player.sprint?14:7;
    if(Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<range)c.elapsed=-.12*Math.random();
   }
   if(c.elapsed===null&&threat&&Math.hypot(threat.x-p.x,threat.z-p.z)<12)c.elapsed=-.3*Math.random();
   if(c.elapsed!==null){
    if(c.elapsed<0&&c.elapsed+dt>=0)onFlush(p);
    c.elapsed+=dt;
   }
   const flying=c.elapsed!==null&&c.elapsed>=0;
   const t=flying?c.elapsed:0,spread=Math.min(1,t*5);
   const beat=Math.sin(t*22+.4)*(.94-.32*Math.min(1,t));
   if(flying){
    const speed=c.speed*Math.min(1,.25+t);
    p.x+=Math.sin(c.yaw)*speed*dt;
    p.z+=Math.cos(c.yaw)*speed*dt;
    p.y+=dt*(2.45+4*Math.exp(-t*4)+.85*beat);
    if(t>9)root.visible=false;
   }
   root.rotation.y=c.yaw;
   root.rotation.x=flying?-.18-.35*Math.exp(-4*t):-.35+.08*Math.sin(time*2+phase);
   c.head.position.x=flying?0:.035*Math.sin(time*1.7+phase);
   for(const {leg,shoulder,hand,sign} of wings){
    leg.visible=!flying;
    shoulder.rotation.order='YXZ';
    shoulder.rotation.y=sign*(1-spread)*1.41;
    shoulder.rotation.z=sign*(spread*beat-.26*(1-spread));
    shoulder.scale.z=.28+.72*spread;
    shoulder.scale.x=sign*(.67+.33*spread);
    hand.rotation.y=(1-spread)*2.9;
    hand.rotation.z=spread*.51*Math.sin(t*22-.9);
   }
  }
 }
 return {reset,update};
}
