// Layout checks for a zone built by crypt.js, run in the preview page: checkCrypt(zone).
// Every named place must sit inside bounds and outside every collider; a player-sized flood fill
// from 'start' must reach every chapter 2 target; the creature's half-metre nav grid (the same
// rule as game.js) must connect its spawn to the player and keep 2.9 m of headroom everywhere.
function checkCrypt(zone){
 const pass=[],fail=[],ok=(c,msg)=>(c?pass:fail).push(msg);
 const B=zone.bounds,hideCols=zone.hides.map(h=>{const w=Math.abs(Math.sin(h.yaw))>.5;
  return {x0:h.x-(w?.4:.65),x1:h.x+(w?.4:.65),z0:h.z-(w?.65:.4),z1:h.z+(w?.65:.4),hide:true}});
 const cols=zone.cols.concat(hideCols);
 const gap=(x,z,c)=>Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.z0-z,0,z-c.z1));
 const inside=(x,z,c)=>x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1;
 ok(B.x0>=-110&&B.x1<=110&&B.z0>=-110&&B.z1<=110,'bounds inside ±110 m');
 const places=[
  ...Object.entries(zone.spawns).map(([k,s])=>['spawn '+k,s,.35]),
  ...Object.entries(zone.points).map(([k,p])=>['point '+k,p,0]),
  ...zone.items.map(i=>['item '+i.kind+' '+i.id,i,0]),
  ['creature spawn',zone.creature.spawn,.46],
  ...zone.marks.map((m,i)=>['mark '+i,m,0])];
 for(const [name,p,r] of places){
  ok(p.x>B.x0&&p.x<B.x1&&p.z>B.z0&&p.z<B.z1,name+' in bounds');
  const hit=cols.find(c=>r?gap(p.x,p.z,c)<r:inside(p.x,p.z,c));
  ok(!hit,name+' clear of colliders'+(hit?' (hits '+JSON.stringify(hit)+')':''));
 }
 hideCols.forEach((h,i)=>ok(!zone.cols.some(c=>c.x0<h.x1&&c.x1>h.x0&&c.z0<h.z1&&c.z1>h.z0),'hide '+i+' footprint clear'));
 // Player flood fill on a quarter-metre grid, radius 0.35 like collide(P.pos,.35).
 const S=.25,nx=Math.ceil((B.x1-B.x0)/S),nz=Math.ceil((B.z1-B.z0)/S);
 const near=cols.map(c=>c);
 function flood(from){
  const seen=new Uint8Array(nx*nz),q=[];
  const free=(i,j)=>{const x=B.x0+i*S,z=B.z0+j*S;return !near.some(c=>gap(x,z,c)<.35)};
  const s=[Math.round((from.x-B.x0)/S),Math.round((from.z-B.z0)/S)];
  if(!free(...s))return {seen,reach:()=>false};
  seen[s[0]+s[1]*nx]=1;q.push(s);
  while(q.length){const [i,j]=q.pop();
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>=nx||v>=nz||seen[u+v*nx])continue;
    if(free(u,v)){seen[u+v*nx]=1;q.push([u,v])}}}
  const reach=(p,r)=>{for(let j=Math.floor((p.z-r-B.z0)/S);j<=(p.z+r-B.z0)/S;j++)for(let i=Math.floor((p.x-r-B.x0)/S);i<=(p.x+r-B.x0)/S;i++)
   if(i>=0&&j>=0&&i<nx&&j<nz&&seen[i+j*nx]&&Math.hypot(B.x0+i*S-p.x,B.z0+j*S-p.z)<=r)return true;return false};
  return {seen,reach}
 }
 const start=flood(zone.spawns.start),cellar=flood(zone.spawns.cellar);
 const upstairs=zone.items.find(i=>i.id==='upstairs');
 for(const it of zone.items)if(it!==upstairs)ok(start.reach(it,1.2),'start reaches item '+it.kind+' '+it.id+' at '+it.x+','+it.z);
 for(const [k,p] of Object.entries(zone.points))if(k!=='cellar'&&k!=='upstairs')ok(start.reach(p,Math.max(p.r,.5)),'start reaches point '+k);
 for(const h of zone.hides)ok(start.reach({x:h.x+Math.sin(h.yaw)*1.1,z:h.z+Math.cos(h.yaw)*1.1},.4),'start reaches the front of hide '+h.x+','+h.z);
 ok(start.reach(zone.creature.spawn,.5),'start reaches the creature spawn');
 ok(cellar.reach(upstairs,1.2)&&cellar.reach(zone.points.upstairs,zone.points.upstairs.r),'cellar reaches upstairs');
 ok(!start.reach(zone.spawns.cellar,.5),'cellar is sealed from the tunnels (entered through the shaft exit)');
 // Creature nav: game.js marks every half-metre cell within 0.46 m of a collider as a wall.
 const N=.5,cx=Math.ceil((B.x1-B.x0)/N)+1,cz=Math.ceil((B.z1-B.z0)/N)+1,wall=new Uint8Array(cx*cz);
 for(const c of zone.cols)for(let j=Math.ceil((c.z0-.46-B.z0)/N);j<=(c.z1+.46-B.z0)/N;j++)for(let i=Math.ceil((c.x0-.46-B.x0)/N);i<=(c.x1+.46-B.x0)/N;i++)
  if(i>=0&&j>=0&&i<cx&&j<cz)wall[i+j*cx]=1;
 for(const c of hideCols)for(let j=Math.ceil((c.z0-.46-B.z0)/N);j<=(c.z1+.46-B.z0)/N;j++)for(let i=Math.ceil((c.x0-.46-B.x0)/N);i<=(c.x1+.46-B.x0)/N;i++)wall[i+j*cx]=1;
 for(let i=0;i<cx;i++)wall[i]=wall[i+(cz-1)*cx]=1;for(let j=0;j<cz;j++)wall[j*cx]=wall[j*cx+cx-1]=1;
 const cellAt=p=>Math.round((p.x-B.x0)/N)+Math.round((p.z-B.z0)/N)*cx;
 const nav=new Uint8Array(cx*cz),q=[cellAt(zone.creature.spawn)];
 ok(!wall[q[0]],'creature spawn on a free nav cell');nav[q[0]]=1;
 while(q.length){const n=q.pop();for(const d of [1,-1,cx,-cx]){const m=n+d;if(!wall[m]&&!nav[m]){nav[m]=1;q.push(m)}}}
 const navNear=(p,r)=>{for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const n=cellAt(p)+i+j*cx;if(nav[n]&&Math.hypot(((n%cx)*N+B.x0)-p.x,(Math.floor(n/cx)*N+B.z0)-p.z)<=r)return true}return false};
 ok(navNear(zone.spawns.start,1.5),'creature can walk to start');
 for(const k of ['larder','effigies','junction','lamp','shaft'])ok(navNear(zone.points[k],zone.points[k].r+.5),'creature can walk to '+k);
 let low=[],cells=0,lowest=9;
 for(let n=0;n<nav.length;n++)if(nav[n]){cells++;const x=(n%cx)*N+B.x0,z=Math.floor(n/cx)*N+B.z0,h=zone.ceilingAt(x,z);lowest=Math.min(lowest,h);if(h<2.9)low.push(x+','+z)}
 ok(!low.length,'ceiling ≥ 2.9 m on all '+cells+' creature cells (lowest '+lowest.toFixed(2)+' m'+(low.length?', low at '+low.slice(0,6).join(' '):'')+')');
 return {pass,fail}
}
