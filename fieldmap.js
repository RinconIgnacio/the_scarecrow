// Survey sketch on the back of a folded road map. Coordinates use the farm's X/Z plane.
// Fresh red pencil for the current objective: a different stroke from the Chapter 4 part circles.
const GOAL_INK='#c0391f',GOAL_R=11;
let seed=462;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function paper(ctx,w,h){
 seed=462;
 const fill=ctx.createRadialGradient(209,175,27,210,169,255);
 fill.addColorStop(0,'#e4d5b4');fill.addColorStop(.8,'#cbb58c');fill.addColorStop(1,'#98764b');
 ctx.fillStyle=fill;ctx.fillRect(0,0,w,h);
 ctx.lineJoin=ctx.lineCap='round';
 for(let i=0;i<12500;i++){
  ctx.fillStyle='rgba(83,47,22,'+rand()*.14+')';
  ctx.fillRect(rand()*w,rand()*h,rand()*2,rand()*.91)
 }
}
function label(ctx,translate,text,a,b,size=14,ink='#31251a',font='Barlow'){
 ctx.font=size+'px '+font;ctx.textAlign='center';ctx.lineWidth=4;
 ctx.strokeStyle='#d6c29e';ctx.strokeText(translate(text),a,b);
 ctx.fillStyle=ink;ctx.fillText(translate(text),a,b)
}
function loop(ctx,a,b,r,color,dash=[]){
 ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.setLineDash(dash);ctx.beginPath();
 ctx.ellipse(a,b,r,r*.91,-.31,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])
}
function arrow(ctx,x,y,yaw){
 ctx.save();ctx.translate(x,y);ctx.rotate(-yaw);
 ctx.fillStyle='#c72712';ctx.strokeStyle='#fff4d1';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.stroke();ctx.fill();
 ctx.restore()
}
// Callers that pass no options keep the four Chapter 4 part circles (the pause map's wiring passes harvest).
function drawFieldMap(canvas,player,fields,paths,buildings,translate,{harvest=true,goals=[]}={}){
 const ctx=canvas.getContext('2d');
 ctx.setTransform(3,0,0,3,0,0);
 const w=410,h=354,x=metres=>205+metres*1.32,y=metres=>178+metres*1.32;
 function stroke(points,color='#403428',width=1){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
  for(const [a,b] of points)ctx.lineTo(a,b);
  ctx.stroke()
 }
 paper(ctx,w,h);
 // Contour lines in the wooded margins.
 for(const side of [1,-1])for(let i=0;i<21;i++){
  const line=[];
  for(let j=0;j<=h+2;j+=4){
   const v=j*.046+.07*i;
   line.push([205+side*(135+i*4+12*Math.cos(v)+5*Math.cos(v*3.1)+rand()*1.2),j])
  }
  stroke(line,'#593e203a',.64)
 }
 for(const field of fields){
  const [l,r,n,s]=field,west=[],east=[];
  for(let z=n;z<=s;z+=2){
   const [a,b]=Hollow.edges(field,z);
   west.push([x(a),y(z)]);east.push([x(b),y(z)])
  }
  ctx.save();stroke([...west,...east.reverse(),west[0]],'#54412869',.9);
  ctx.fillStyle='#72582320';ctx.fill();ctx.clip();
  for(let i=x(l);i<x(r);i+=3.7)stroke([[i,y(n)],[i-1,y(s)]],'#77603660',1.1);
  ctx.restore()
 }
 const river=[];
 for(let z=-70;z<=50;z++)river.push([x(Hollow.creek(z)),y(z)]);
 stroke(river,'#47615e',4.5);stroke(river,'#99aba0',2.2);
 for(let i=0;i<46;i++){
  const u=x(-97+rand()*31),v=y(-57+rand()*107);
  stroke([[u-2,v],[u,v-5],[u+2,v],[u-2,v]],'#4850328c',.95);
  stroke([[u,v],[u,v+2]],'#4850328c',.95)
 }
 for(const [a,b,c,d] of paths)stroke([[x(a),y(b)],[x(c),y(d)]],'#e9d5ad',3);
 ctx.setLineDash([2,2]);
 for(const [a,b,c,d] of paths)stroke([[x(a),y(b)],[x(c),y(d)]],'#73512e',.96);
 ctx.setLineDash([]);
 for(const b of buildings){
  const z=y(b.dOut.z);
  stroke([[x(roadX(b.dOut.z+4)),z+5],[x(b.cx*.56),z+4],[x(b.cx),z]],'#66533799',2);
  ctx.fillStyle='#45372c';ctx.fillRect(x(b.cx-b.w/2),y(b.cz-b.d/2),b.w*1.32,b.d*1.32)
 }
 const road=[];
 for(let z=-136;z<=136;z+=2)road.push([x(roadX(z)),y(z)]);
 stroke(road,'#5d4428',9);stroke(road,'#e4cca2',7);
 ctx.setLineDash([4,4]);stroke(road,'#553d28a8',.84);ctx.setLineDash([]);
 ctx.fillStyle='#45372c';ctx.fillRect(x(-77),y(5),11,8);
 for(const z of [27.7,32.3])stroke([[x(-62),y(z)],[x(-48),y(z)]],'#503716',1.9);
 for(let i=-61;i<-48;i+=2)stroke([[x(i),y(28)],[x(i),y(32)]],'#503716',1.1);
 ctx.fillStyle='#55412e';
 ctx.fillRect(x(17),y(22),5.4,13.2);
 stroke([[x(-77),y(40)],[x(-71),y(46)]]);stroke([[x(-71),y(40)],[x(-77),y(46)]]);
 ctx.strokeRect(x(-77),y(40),7.92,7.92);
 label(ctx,translate,'Bus',259,215,12);
 label(ctx,translate,'Torre',78,241,12);
 label(ctx,translate,'Caseta',76,194,13);
 label(ctx,translate,'Puente',117,236,12);
 for(const a of [19.6,28.4])loop(ctx,x(a),y(1),4,'#695437');
 for(let i=0;i<8;i++){
  const a=x(-24-i%3*3.6),b=y(-62-Math.floor(i/3)*4.5);
  stroke([[a-1.8,b],[a+1.8,b]]);stroke([[a,b-2],[a,b+3]])
 }
 ctx.fillStyle='#463322';ctx.fillRect(x(2)-3,y(80)-6,7,12);
 label(ctx,translate,'GRANJA IBARRA',91,36,20,'#382612','Lacquer');
 label(ctx,translate,'Capilla',234,83);
 label(ctx,translate,'Cementerio',123,96);
 label(ctx,translate,'Granero',294,162);
 label(ctx,translate,'Casa',161,202,13);
 label(ctx,translate,'Camioneta',258,290);
 label(ctx,translate,'RUTA 9',240,331,12,'#533925','Mono');
 label(ctx,translate,'N',365,32,15,'#372311','Mono');
 stroke([[358,55],[365,39],[372,55],[365,50],[358,55]],'#473923',1.6);
 stroke([[365,40],[365,65]],'#473923',1.2);
 if(harvest)for(const [a,b,done] of [[-14,-72,player.got.correa],[36,-12,player.got.gasolina],[-32,30,player.got.llaves],[-26,-66,player.unlocked]]){
  const u=x(a)+(a===-26?-4:a===-14?2:0),v=y(b);
  if(done)stroke([[u-6,v],[u-1,v+5],[u+8,v-7]],'#a62512',3);
  else loop(ctx,u,v,a===-26||a===-14?10:14,'#9a321c')
 }
 for(const g of goals)loop(ctx,x(g.x),y(g.z),GOAL_R,GOAL_INK,[4,3]);
 for(const fold of [136,274]){
  const crease=ctx.createLinearGradient(fold-10,0,fold+8,0);
  for(const [n,c] of [[0,'#31190000'],[.44,'#54321036'],[.51,'#ffefd968'],[1,'#fff9e500']])crease.addColorStop(n,c);
  ctx.fillStyle=crease;ctx.fillRect(fold-10,0,18,h)
 }
 arrow(ctx,x(player.pos.x),y(player.pos.z),player.yaw)
}
// Pencil sketch of a zone with no survey: every nav cell she has seen (seen: 1 floor, 2 wall), goals, her arrow.
function drawZoneSketch(canvas,player,zone,seen,translate,title,goals=[]){
 const ctx=canvas.getContext('2d');
 ctx.setTransform(3,0,0,3,0,0);
 const w=410,h=354,size=Math.round(Math.sqrt(seen?.length||0)),mid=(size-1)/2;
 // Start with a local sketch. Grow the frame to include the route already walked and the next objective.
 let left=player.pos.x,right=left,top=player.pos.z,bottom=top;
 function include(a,b){
  left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b)
 }
 for(const g of goals)include(g.x,g.z);
 const ink=[];
 if(seen)for(let n=0;n<seen.length;n++)if(seen[n]){
  const a=(n%size-mid)*.5,b=(Math.floor(n/size)-mid)*.5;
  ink.push([a,b,seen[n]]);include(a,b)
 }
 const s=Math.min(18,348/(right-left+4),222/(bottom-top+4));
 const x=m=>w/2+s*(m-(left+right)/2),y=m=>184+s*(m-(top+bottom)/2);
 paper(ctx,w,h);
 // A faint survey grid and compass stay visible before the first room is known.
 ctx.fillStyle='#65492144';
 for(let u=19;u<400;u+=13)for(let v=57;v<340;v+=13)ctx.fillRect(u,v,1,1);
 label(ctx,translate,'N',382,29,14,'#372311','Mono');
 ctx.strokeStyle='#554028';ctx.lineWidth=1.5;ctx.beginPath();
 ctx.moveTo(375,48);ctx.lineTo(382,34);ctx.lineTo(389,48);ctx.lineTo(382,44);ctx.closePath();ctx.stroke();
 label(ctx,translate,'Se dibuja al explorar',83,340,13);
 for(const [a,b,kind] of ink){
  ctx.fillStyle=kind===2?'#45372c':'#fff1d2';
  ctx.fillRect(x(a)-s*.25,y(b)-s*.25,s*.5+.14,s*.5+.14)
 }
 ctx.font='20px Lacquer';label(ctx,translate,title,16+ctx.measureText(translate(title)).width/2,36,20,'#382612','Lacquer');
 for(const g of goals)loop(ctx,x(g.x),y(g.z),GOAL_R,GOAL_INK,[4,3]);
 arrow(ctx,x(player.pos.x),y(player.pos.z),player.yaw)
}
