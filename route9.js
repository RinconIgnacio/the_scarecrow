// North to south in metres. The truck and the drain sit on straight approaches.
const roadBends=[[-72,15],[-54,9.5],[-33,-2.45],[-7,2.55],[21,-1.8],[43,1.75],[62,0]];
function roadX(z){
 if(z<=roadBends[0][0])return roadBends[0][1];
 for(let i=1;i<roadBends.length;i++){
  const end=roadBends[i];
  if(z>end[0])continue;
  const start=roadBends[i-1],t=(z-start[0])/(end[0]-start[0]);
  return start[1]+(end[1]-start[1])*t*t*(3-2*t)
 }
 return 0
}
