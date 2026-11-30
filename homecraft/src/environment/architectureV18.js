// Dimensions in metres; visual-only modules, no modifications to wallCells or colliders.
export const ARCHITECTURE_VERSION=18;
export function openingTrim(w,o){
 const frame=Math.min(o.frame??.045,o.width*.24,o.height*.24),face=w.thickness/2,thick=Math.min(.018,frame*.4),width=Math.min(frame*.56,.033),out=[];
 if(!(width>0&&thick>0))return out;
 const add=(x,y,z,a,h,d,role)=>{if(a>0&&h>0&&d>0)out.push({x,y,z,w:a,h,d,role})};
 for(const side of [-1,1]){
  const z=side*(face+.012+thick/2);
  for(const edge of [-1,1])add(o.t+edge*(o.width/2-width/2),o.bottom+o.height/2,z,width,o.height,thick,'casing');
  add(o.t,o.bottom+o.height-width/2,z,o.width-2*width,width,thick,'casing');
  if(o.type==='window'){add(o.t,o.bottom+width/2,z,o.width-2*width,width,thick,'casing');if(o.sill>0){const sill=Math.min(.025,o.sill*.25);add(o.t,o.bottom-.035-sill/2,side*(face+o.sill*.48),o.width,sill,o.sill*.85,'sill-lip')}}
 }
 return out;
}
export function roadDetails(graph){
 const nodes=new Map(graph.nodes.map(n=>[n.id,n])),degree=new Map(graph.nodes.map(n=>[n.id,0])),items=[];
 for(const e of graph.edges){degree.set(e.a,degree.get(e.a)+1);degree.set(e.b,degree.get(e.b)+1)}
 for(const e of graph.edges){
  const a=nodes.get(e.a),b=nodes.get(e.b),dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(!(L>0))continue;
  const ux=dx/L,uz=dz/L,angle=Math.atan2(dx,dz),start=degree.get(e.a)>1?6.5:4.8,end=L-(degree.get(e.b)>1?6.5:4.8);
  const add=(role,t,side,w,d)=>{if(t-d/2<start||t+d/2>end)return;const x=a.x+ux*t+uz*side,z=a.z+uz*t-ux*side;
   // Guard against every non-endpoint junction too; all geometry stays on carriageway.
   if(graph.nodes.some(n=>degree.get(n.id)>1&&Math.abs(x-n.x)<4.6+d/2&&Math.abs(z-n.z)<4.6+d/2))return;
   items.push({role,x,z,w,d,angle,edge:[e.a,e.b],t})};
  for(let k=start+3;k<end-1.4;k+=8)add('dash',k,0,.105,2.8);
  for(let k=start+4;k<end;k+=25){for(const side of [-2.7,2.7])add('drain',k,side,.34,.60)}
  for(let k=start+15;k<end;k+=38)add('manhole',k,.85,.58,.58);
  if(end-start>20)for(const t of [start+2,end-2])for(let k=-2;k<=2;k++)add('crossing',t,k*.88,.44,1.65);
  // Short edge-line segments avoid crossing and utility covers; continuous curb is already physical.
  for(let k=start+8;k<end-2;k+=12)for(const side of [-2.88,2.88])add('edge',k,side,.055,3.5);
 }
 // Prioritize crossings and utility covers, then markings. Reject intersecting
 // footprints (orthogonal graph) with 2 cm clearance to avoid coplanar overlap.
 const priorities={crossing:0,drain:1,manhole:2,dash:3,edge:4},kept=[],bounds=p=>{const horizontal=Math.abs(Math.sin(p.angle))>.5;return {x:p.x,z:p.z,hx:(horizontal?p.d:p.w)/2,hz:(horizontal?p.w:p.d)/2}};
 for(const p of items.sort((a,b)=>priorities[a.role]-priorities[b.role])){const b=bounds(p);if(kept.some(q=>{const c=bounds(q);return Math.abs(b.x-c.x)<b.hx+c.hx+.02&&Math.abs(b.z-c.z)<b.hz+c.hz+.02}))continue;kept.push(p)}
 return kept;
}
export function nearestInteriorLights(lights,position,levelId,cap=3,radius=6){
 if(!position||!levelId)return [];
 return lights.filter(l=>l.levelId===levelId&&l.enabled!==false).map(l=>({...l,d:Math.hypot(l.x-position.x,l.z-position.z,l.y-(position.height+1.2))})).filter(l=>l.d<=radius).sort((a,b)=>a.d-b.d||a.id.localeCompare(b.id)).slice(0,cap).map(l=>l.id)
}
