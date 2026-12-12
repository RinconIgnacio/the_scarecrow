// Shared renderer for the muted movie and browsers without video playback.
// All oscillations use whole cycles per loop to keep the seam continuous.
function coverRenderer(canvas,art){
  const ctx=canvas.getContext('2d',{alpha:false});
  canvas.width=art.naturalWidth;canvas.height=art.naturalHeight;
  ctx.drawImage(art,0,0);
  // Vertical cross-sections traced on cover.webp (1672 x 941).
  // Each column has a fixed upper/lower edge and a moving fabric center.
  // The outer tips lag behind the attachment points as a gust passes.
  const strips=[];
  function fringe(points,phase){
   for(let i=1;i<points.length;i++){
    const [x0,...left]=points[i-1], [x1,...right]=points[i];
    for(let x=x0;x<x1;x++){
     const [top,mid,end,amp]=left.map((v,j)=>v+(right[j]-v)*(x-x0)/(x1-x0));
     strips.push({x,top:Math.round(top),mid:Math.round(mid),end:Math.round(end),
      amp,delay:phase+(x-points[points.length-1][0])*.013});
    }
   }
  }
  // Sleeve thread, upper tails and lower hem. Keep clear of the hand,
  // wind pump, foreground stalks and the solid body of the coat.
  fringe([[1060,520,550,580,0],[1080,495,543,566,10],[1130,460,520,550,8],
          [1155,424,465,523,5],[1185,390,417,445,0]],.4);
  fringe([[1030,605,660,680,0],[1050,598,658,680,14],[1080,580,643,680,17],
          [1120,555,602,666,13],[1170,552,600,665,10],[1220,551,584,640,5],
          [1264,512,547,620,0]],0);
  fringe([[1066,709,733,760,0],[1100,690,724,750,9],[1140,668,710,745,12],
          [1170,666,705,753,9],[1200,655,682,735,5],[1235,623,670,730,0]],-.65);
  // Sample only inside the traced silhouettes. Interpolate between rows
  // for subpixel motion without seams between neighboring columns.
  function motionPatch(x0,y0,w,h,columns){
   let patch;
   try{patch=ctx.getImageData(x0,y0,w,h)}catch{
    // Readback can be disabled by browser privacy controls.
   }
   const source=patch&&patch.data.slice(),stride=w*4;
   return function draw(t,gust){
    const pixels=patch&&patch.data;
    for(const {x,top,mid,end,amp,delay} of columns){
     const wave=t*5+delay;
     const dy=1.18*amp*gust*(.72*Math.sin(wave)+.28*Math.sin(1.8*wave));
     if(!pixels){
      const split=mid+Math.round(dy);
      ctx.drawImage(art,x,top,1,mid-top,x,top,1,split-top);
      ctx.drawImage(art,x,mid,1,end-mid,x,split,1,end-split);
      continue;
     }
     for(let y=top;y<end;y++){
      const weight=y<mid+dy?(y-top)/(mid+dy-top):(end-y)/(end-mid-dy);
      const offset=-dy*weight,row=Math.floor(offset),mix=offset-row;
      const dst=(y-y0)*stride+(x-x0)*4,src=dst+row*stride;
      for(let c=0;c<3;c++)pixels[dst+c]=source[src+c]*(1-mix)+source[src+stride+c]*mix;
     }
    }
    if(patch)ctx.putImageData(patch,x0,y0);
   };
  }
  const cloth=motionPatch(1028,388,240,375,strips);
  function hair(t,gust){
   ctx.drawImage(art,1290,194,130,82,1290,194,130,82);
   for(let i=0;i<23;i++){
    const root=201+i*.8,length=43+32*Math.sin(i*7.3)**2;
    const phase=t*5+i*.074;
    const lift=gust*(14*Math.sin(phase)+5*Math.sin(phase*1.8));
    const tip=root+14+9*Math.sin(i*3.7)+lift;
    ctx.beginPath();
    ctx.moveTo(1296,root);
    ctx.bezierCurveTo(1312,root+14,1300+length*.6,tip+12*Math.cos(phase),1296+length,tip);
    ctx.strokeStyle=i%4?'rgba(255,231,202,.46)':'rgba(255,250,237,.85)';
    ctx.lineWidth=i%4?.72:1.15;
    ctx.stroke();
   }
  }
  // A loose flock rises from the distant farm.
  function sky(t){
   ctx.save();
   for(let i=0;i<6;i++){
    const u=(t/(2*Math.PI)+.36-i*.038+1)%1;
    const x=1002-574*u+19*Math.sin(i*8);
    const y=590-104*u+17*Math.sin(i*4.3+u*4);
    const wing=Math.sin(t*(19+i)+i*4);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(6+18*u,6+18*u);
    ctx.globalAlpha=.84*Math.min(1,u*9,(1-u)*6);
    ctx.fillStyle='#200e0b';
    ctx.beginPath();
    ctx.ellipse(0,0,.31,.12,-.15,0,Math.PI*2);
    ctx.fill();
    for(const side of [-1,1]){
     ctx.save();ctx.scale(side,1);
     ctx.beginPath();ctx.moveTo(0,0);
     ctx.quadraticCurveTo(.36,-.38-.35*wing,1,-.22-.65*wing);
     ctx.quadraticCurveTo(.57,-.1-.36*wing,0,.09);
     ctx.fill();ctx.restore();
    }
    ctx.restore();
   }
   ctx.restore();
  }
  return function render(seconds){
    const t=2*Math.PI*(seconds%12)/12;
    const gust=.82+.18*Math.sin(2*t+.7);
    ctx.drawImage(art,380,447,650,186,380,447,650,186);
    cloth(t,gust);
    sky(t);
    hair(t,gust);
  };
}
