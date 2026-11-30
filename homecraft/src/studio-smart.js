// Pure geometry for the Studio pointer interactions. Coordinates and thresholds are in metres.
export function smartDraft(tool,start,raw,base,threshold,angleIncrement=0){
 const point={...base},guides=[];
 if(!start||!(threshold>0))return {point,guides};
 const dx=raw.x-start.x,dy=raw.y-start.y;
 if(tool==='wall'&&!angleIncrement){
  if(Math.abs(dx)<=threshold&&Math.abs(dy)>threshold){point.x=start.x;guides.push({axis:'x',value:point.x})}
  else if(Math.abs(dy)<=threshold&&Math.abs(dx)>threshold){point.y=start.y;guides.push({axis:'y',value:point.y})}
 }else if(tool==='room'&&Math.min(Math.abs(dx),Math.abs(dy))>threshold*2&&Math.abs(Math.abs(dx)-Math.abs(dy))<=threshold){
  // Keep the longer grid-snapped side; only the shorter side is adjusted.
  const bx=point.x-start.x,by=point.y-start.y;
  if(Math.abs(dx)>=Math.abs(dy)){point.y=start.y+Math.sign(dy)*Math.abs(bx);guides.push({axis:'y',value:point.y})}
  else{point.x=start.x+Math.sign(dx)*Math.abs(by);guides.push({axis:'x',value:point.x})}
 }
 return {point,guides};
}
export function wallDragOffset(w,delta,walls,grid,threshold=0){
 const vx=w.b.x-w.a.x,vy=w.b.y-w.a.y,len=Math.hypot(vx,vy);
 if(!(len>0))return {offset:0,dx:0,dy:0,guides:[]};
 const nx=-vy/len,ny=vx/len,raw=delta.x*nx+delta.y*ny;
 let offset=grid>0?Math.round(raw/grid)*grid:raw,best=threshold,found=false;
 // Snap to the centreline of nearby parallel walls without changing wall angle.
 if(threshold>0)for(const other of walls){
  if(other===w||other.id===w.id)continue;
  const ox=other.b.x-other.a.x,oy=other.b.y-other.a.y,ol=Math.hypot(ox,oy);
  if(!ol||Math.abs((ox*nx+oy*ny)/ol)>1e-6)continue;
  const candidate=(other.a.x-w.a.x)*nx+(other.a.y-w.a.y)*ny;
  const d=Math.abs(candidate-raw);
  if(d<best){best=d;offset=candidate;found=true}
 }
 const dx=nx*offset,dy=ny*offset,guides=[];
 if(found&&Math.abs(nx)>1-1e-6)guides.push({axis:'x',value:w.a.x+dx});
 if(found&&Math.abs(ny)>1-1e-6)guides.push({axis:'y',value:w.a.y+dy});
 return {offset,dx,dy,guides};
}
