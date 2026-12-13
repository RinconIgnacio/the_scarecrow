// Survey sketch on the back of a folded road map. Coordinates use the farm's X/Z plane.
function drawFieldMap(canvas,player,fields,paths,buildings,translate){
 const ctx=canvas.getContext('2d');
 ctx.setTransform(3,0,0,3,0,0);
 const w=410,h=354,x=metres=>205+metres*1.32,y=metres=>178+metres*1.32;
 let seed=462;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function stroke(points,color='#403428',width=1){
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.beginPath();
  for(const [a,b] of points)ctx.lineTo(a,b);
  ctx.stroke()
 }
 function label(text,a,b,size=14,ink='#31251a',font='Barlow'){
  ctx.font=size+'px '+font;ctx.textAlign='center';ctx.lineWidth=4;
  ctx.strokeStyle='#d6c29e';ctx.strokeText(translate(text),a,b);
  ctx.fillStyle=ink;ctx.fillText(translate(text),a,b)
 }
 function loop(a,b,r,color){
  ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();
  ctx.ellipse(a,b,r,r*.91,-.31,0,Math.PI*2);ctx.stroke()
 }
 const paper=ctx.createRadialGradient(209,175,27,210,169,255);
 paper.addColorStop(0,'#e4d5b4');paper.addColorStop(.8,'#cbb58c');paper.addColorStop(1,'#98764b');
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
 ctx.lineJoin=ctx.lineCap='round';
 for(let i=0;i<12500;i++){
  ctx.fillStyle='rgba(83,47,22,'+rand()*.14+')';
  ctx.fillRect(rand()*w,rand()*h,rand()*2,rand()*.91)
 }
 // Contour lines in the wooded margins.
 for(const side of [1,-1])for(let i=0;i<21;i++){
  const line=[];
  for(let j=0;j<=h+2;j+=4){
   const v=j*.046+.07*i;
   line.push([205+side*(135+i*4+12*Math.cos(v)+5*Math.cos(v*3.1)+rand()*1.2),j])
  }
  stroke(line,'#593e203a',.64)
 }
 for(const [l,r,n,s] of fields){
  const a=x(l),b=y(n),width=x(r)-a,height=y(s)-b;
  ctx.fillStyle='#72582320';ctx.fillRect(a,b,width,height);
  for(let i=2;i<width;i+=3.7)stroke([[a+i,b+rand()*3],[a+i-1,b+height-rand()*4]],'#7760365e',1.2);
  ctx.strokeStyle='#54412869';ctx.strokeRect(a,b,width,height)
 }
 for(const [a,b,c,d] of paths)stroke([[x(a),y(b)],[x(c),y(d)]],'#dfcda9',3);
 for(const b of buildings){
  const z=y(b.dOut.z);
  stroke([[205,z+5],[x(b.cx*.56),z+4],[x(b.cx),z]],'#66533799',2);
  ctx.fillStyle='#45372c';ctx.fillRect(x(b.cx-b.w/2),y(b.cz-b.d/2),b.w*1.32,b.d*1.32)
 }
 for(const u of [201,209])stroke([[u,0],[u,354]],'#5d4428',1.1);
 ctx.setLineDash([4,4]);stroke([[205,0],[205,354]],'#553d28a8',.84);ctx.setLineDash([]);
 for(const a of [19.6,28.4])loop(x(a),y(1),4,'#695437');
 for(let i=0;i<8;i++){
  const a=x(-24-i%3*3.6),b=y(-62-Math.floor(i/3)*4.5);
  stroke([[a-1.8,b],[a+1.8,b]]);stroke([[a,b-2],[a,b+3]])
 }
 ctx.fillStyle='#463322';ctx.fillRect(x(2)-3,y(80)-6,7,12);
 label('GRANJA IBARRA',91,36,20,'#382612','Lacquer');
 label('Capilla',239,86);
 label('Cementerio',122,97);
 label('Granero',295,165);
 label('Casa',130,223);
 label('Camioneta',258,290);
 label('RUTA 9',240,331,12,'#533925','Mono');
 label('N',365,32,15,'#372311','Mono');
 stroke([[358,55],[365,39],[372,55],[365,50],[358,55]],'#473923',1.6);
 stroke([[365,40],[365,65]],'#473923',1.2);
 for(const [a,b,done] of [[-14,-72,player.got.correa],[36,-12,player.got.gasolina],[-32,30,player.got.llaves],[-26,-66,player.unlocked]]){
  if(done)stroke([[x(a)-9,y(b)],[x(a)-2,y(b)+7],[x(a)+12,y(b)-12]],'#a62512',3);
  else loop(x(a),y(b),15,'#9a321c')
 }
 for(const fold of [136,274]){
  const crease=ctx.createLinearGradient(fold-10,0,fold+8,0);
  for(const [n,c] of [[0,'#31190000'],[.44,'#54321036'],[.51,'#ffefd968'],[1,'#fff9e500']])crease.addColorStop(n,c);
  ctx.fillStyle=crease;ctx.fillRect(fold-10,0,18,h)
 }
 ctx.save();ctx.translate(x(player.pos.x),y(player.pos.z));ctx.rotate(-player.yaw);
 ctx.fillStyle='#c72712';ctx.strokeStyle='#fff4d1';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(7,8);ctx.lineTo(0,4);ctx.lineTo(-7,8);ctx.closePath();ctx.stroke();ctx.fill();
 ctx.restore()
}
