import * as T from 'three';
import {assertClosedInput,signedVolume} from './cad.js';
import {conformTriangles} from './mesh-conform.js';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);if(l<1e-12)throw Error('Ungültige Ebene');return a.map(x=>x/l)};
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;
function inside(p,loop){let hit=false;for(let i=0,j=loop.length-1;i<loop.length;j=i++){const a=loop[i],b=loop[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
export function sectionMesh(vertices,normal,offset,{split=false}={}){
 if(!Array.isArray(vertices)||vertices.length<9||vertices.length%9||vertices.length>270000||!vertices.every(Number.isFinite)||!Array.isArray(normal)||normal.length!==3||!normal.every(Number.isFinite)||!Number.isFinite(offset)||Math.abs(offset)>20000)throw Error('Ungültige Schnittebene');
 const n=norm(normal),u=norm(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),v=cross(n,u),project=p=>[dot(p,u),dot(p,v)];
 let span=0;const base=vertices.slice(0,3);for(let i=0;i<vertices.length;i++)span=Math.max(span,Math.abs(vertices[i]-base[i%3]));const eps=Math.max(1e-9,span*1e-6);
 if(split){assertClosedInput(vertices);if(signedVolume(vertices)<=0)throw Error('Aussenwindung erforderlich')}
 const ids=new Map(),points=[],neighbors=[],segments=[],lower=[],upper=[];
 const id=p=>{const q=project(p),k=q.map(x=>Math.round(x/eps)).join(':');if(ids.has(k))return ids.get(k);const idx=points.length;ids.set(k,idx);points.push(p);neighbors.push(new Set());return idx};
 const emit=(poly,out)=>{for(let i=1;i<poly.length-1;i++)if(Math.hypot(...cross(sub(poly[i],poly[0]),sub(poly[i+1],poly[0])))>eps*eps)out.push(...poly[0],...poly[i],...poly[i+1])};
 for(let i=0;i<vertices.length;i+=9){const tri=[vertices.slice(i,i+3),vertices.slice(i+3,i+6),vertices.slice(i+6,i+9)],d=tri.map(p=>dot(p,n)-offset);
 // Vertex/edge coincidence is deliberately rejected to avoid ambiguous topology.
 if(d.some(x=>Math.abs(x)<=eps))throw Error('Ebene trifft einen Netzpunkt. Versatz geringfügig ändern.');
 const a=[],b=[],hits=[];for(let j=0;j<3;j++){const k=(j+1)%3,p=tri[j],q=tri[k];(d[j]<0?a:b).push(p);if(d[j]*d[k]<0){const t=d[j]/(d[j]-d[k]),r=p.map((x,c)=>x+(q[c]-x)*t);const ix=id(r),w=points[ix];a.push(w);b.push(w);hits.push(ix)}}
 if(hits.length===2&&hits[0]!==hits[1]){const [x,y]=hits;if(neighbors[x].has(y))throw Error('Doppelte Schnittkante');neighbors[x].add(y);neighbors[y].add(x);segments.push(...points[x],...points[y])}
 if(split){emit(a,lower);emit(b,upper)}
 }
 if(!segments.length)throw Error('Ebene schneidet den Körper nicht');
 if(neighbors.some(x=>x.size!==2))throw Error('Offene oder verzweigte Schnittkontur');
 const visited=new Set(),loops=[];for(let i=0;i<points.length;i++){if(visited.has(i))continue;const loop=[];let prev=-1,j=i;do{if(visited.has(j))throw Error('Mehrdeutige Schnittkontur');loop.push(j);visited.add(j);const k=[...neighbors[j]].find(x=>x!==prev);prev=j;j=k}while(j!==i);if(loop.length<3)throw Error('Entartete Schnittkontur');loops.push(loop)}
 if(loops.length>128||points.length>4096)throw Error('Schnittkonturlimit erreicht');
 const charts=loops.map(loop=>{const poly=loop.map(i=>project(points[i]));return {loop,poly,area:Math.abs(area(poly)),depth:0,parent:-1}});for(const [i,c] of charts.entries()){let best=Infinity;for(const [j,p] of charts.entries())if(i!==j&&p.area>c.area&&inside(c.poly[0],p.poly)){c.depth++;if(p.area<best){best=p.area;c.parent=j}}}
 let total=0,perimeter=0;for(const c of charts){total+=c.area*(c.depth%2?-1:1);for(let i=0;i<c.loop.length;i++)perimeter+=Math.hypot(...sub(points[c.loop[(i+1)%c.loop.length]],points[c.loop[i]]))}
 const result={loops:charts.map(c=>({points:c.poly,hole:c.depth%2===1})),segments,area:total,perimeter};
 if(!split)return result;
 // Orient each triangulated cap to the retained half's outward normal.
 for(const [i,c] of charts.entries())if(c.depth%2===0){const holes=charts.filter(h=>h.parent===i&&h.depth%2),all=[c,...holes],contour=c.poly.map(p=>new T.Vector2(...p)),holePolys=holes.map(h=>h.poly.map(p=>new T.Vector2(...p))),lookup=all.flatMap(h=>h.loop),tris=T.ShapeUtils.triangulateShape(contour,holePolys);
 for(const f of tris){let [a,b,c]=f.map(j=>points[lookup[j]]);if(dot(cross(sub(b,a),sub(c,a)),n)<0)[b,c]=[c,b];lower.push(...a,...b,...c);upper.push(...c,...b,...a)}}
 const checked=x=>{let out=x;try{assertClosedInput(out)}catch{out=conformTriangles(out);assertClosedInput(out)}if(signedVolume(out)<=eps**3)throw Error('Schnitt erzeugt keinen gültigen Volumenkörper');return out},lo=checked(lower),hi=checked(upper),vol=signedVolume(vertices);
 if(Math.abs(signedVolume(lo)+signedVolume(hi)-vol)>Math.max(Math.abs(vol)*1e-4,eps**3))throw Error('Schnittvolumen stimmt nicht überein');
 return {...result,lower:lo,upper:hi}
}
