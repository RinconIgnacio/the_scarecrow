// Layout checks for a zone (see ZONES.md): placements inside bounds and clear of walls, and a grid
// flood fill from the arrival spawn at the creature's radius that must reach every goal and item.
function checkStation(zone,{cell=.2,radius=.45,reach=1.5}={}){
 const fails=[],b=zone.bounds,cols=zone.cols;
 const inBounds=(x,z)=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1;
 const hit=(x,z,r,c)=>{const dx=x-Math.max(c.x0,Math.min(x,c.x1)),dz=z-Math.max(c.z0,Math.min(z,c.z1));return dx*dx+dz*dz<r*r};
 const clear=(x,z,r,walls=false)=>!cols.some(c=>(!walls||!c.low)&&hit(x,z,r,c));
 // Grid of cells whose centre a body of `radius` can stand on.
 const nx=Math.ceil((b.x1-b.x0)/cell),nz=Math.ceil((b.z1-b.z0)/cell),free=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz);
 const X=i=>b.x0+(i+.5)*cell,Z=j=>b.z0+(j+.5)*cell,idx=(x,z)=>Math.floor((z-b.z0)/cell)*nx+Math.floor((x-b.x0)/cell);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)free[j*nx+i]=clear(X(i),Z(j),radius)?1:0;
 const start=zone.spawns.arrival,queue=[idx(start.x,start.z)];
 if(!free[queue[0]])fails.push('arrival spawn is not free at creature radius');
 seen[queue[0]]=1;let reached=0,leak=false;
 while(queue.length){const k=queue.pop();reached++;const i=k%nx,j=(k-i)/nx;
  if(i<2||j<2||i>nx-3||j>nz-3)leak=true;
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,c=j+dj;if(a<0||c<0||a>=nx||c>=nz)continue;const n=c*nx+a;if(free[n]&&!seen[n]){seen[n]=1;queue.push(n)}}}
 if(leak)fails.push('flood fill reaches the edge of bounds: walls do not enclose the walkable area');
 const reachable=(x,z,r)=>{for(let j=Math.max(0,Math.floor((z-r-b.z0)/cell));j<Math.min(nz,Math.ceil((z+r-b.z0)/cell));j++)for(let i=Math.max(0,Math.floor((x-r-b.x0)/cell));i<Math.min(nx,Math.ceil((x+r-b.x0)/cell));i++)if(seen[j*nx+i]&&Math.hypot(X(i)-x,Z(j)-z)<=r)return true;return false};
 const rows=[];
 for(const [name,s] of Object.entries(zone.spawns)){const ok=inBounds(s.x,s.z)&&clear(s.x,s.z,.35)&&seen[idx(s.x,s.z)];rows.push(['spawn',name,s.x,s.z,ok]);if(!ok)fails.push('spawn '+name)}
 for(const [name,p] of Object.entries(zone.points)){const ok=inBounds(p.x,p.z)&&clear(p.x,p.z,.35)&&reachable(p.x,p.z,Math.min(p.r,1));rows.push(['point',name,p.x,p.z,ok]);if(!ok)fails.push('point '+name)}
 // Items rest on furniture, so only full walls count against them; the player must get within reach.
 for(const it of zone.items){const ok=inBounds(it.x,it.z)&&clear(it.x,it.z,.02,true)&&reachable(it.x,it.z,reach);rows.push([it.kind,it.id,it.x,it.z,ok]);if(!ok)fails.push('item '+it.kind+' '+it.id)}
 // A hiding place needs its 1.3 x 0.8 box clear of other colliders and a reachable spot in front.
 for(const h of zone.hides){const w=Math.abs(Math.sin(h.yaw))>.5,hx=w?.4:.65,hz=w?.65:.4,box={x0:h.x-hx,x1:h.x+hx,z0:h.z-hz,z1:h.z+hz};
  const overlap=cols.some(c=>c.x0<box.x1&&c.x1>box.x0&&c.z0<box.z1&&c.z1>box.z0),fx=h.x+Math.sin(h.yaw)*1.1,fz=h.z+Math.cos(h.yaw)*1.1;
  const ok=!overlap&&reachable(fx,fz,.5);rows.push(['hide',h.kind,h.x,h.z,ok]);if(!ok)fails.push('hide '+h.kind)}
 for(const m of zone.marks){const ok=inBounds(m.x,m.z)&&reachable(m.x,m.z,3);rows.push(['mark','',m.x,m.z,ok]);if(!ok)fails.push('mark at '+m.x+','+m.z)}
 const cs=zone.creature.spawn,cok=clear(cs.x,cs.z,radius)&&seen[idx(cs.x,cs.z)];rows.push(['creature','spawn',cs.x,cs.z,cok]);if(!cok)fails.push('creature spawn');
 if(zone.interior!==false&&zone.creature.flight)fails.push('flight inside an interior zone');
 for(const k of ['x0','x1','z0','z1'])if(Math.abs(b[k])>110)fails.push('bounds beyond 110 m');
 return {ok:!fails.length,fails,rows,reachedCells:reached};
}
