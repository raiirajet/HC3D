import clipping from 'polygon-clipping';
import {rooms,polygonArea,wallFootprint,distance,type Wall,type Point} from './model.ts';
type Pair=[number,number];type Ring=Pair[];type Polygon=Ring[];type MultiPolygon=Polygon[];
export type DimensionMode='axis'|'inside'|'outside';
export type RoomArea={rings:Point[][][];area:number;axisArea:number;label:Point|null;centerline:Point[]};
export type DimSegment={a:Point;b:Point;length:number;side:'axis'|'inside'|'outside';normal?:Point};
const toRing=(p:Point[]):Ring=>[...p,p[0]].map(q=>[q.x,q.y]);
const toPoints=(r:Ring):Point[]=>r.slice(0,-1).map(([x,y])=>({x,y}));
const area=(r:Ring)=>Math.abs(polygonArea(toPoints(r)));
const pArea=(p:Polygon)=>Math.max(0,area(p[0])-p.slice(1).reduce((n,h)=>n+area(h),0));
const total=(p:MultiPolygon)=>p.reduce((n,q)=>n+pArea(q),0);
export function contains(p:Point,ring:Point[]):boolean{let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside}
function inPolygon(p:Point,poly:Point[][]){return contains(p,poly[0])&&!poly.slice(1).some(r=>contains(p,r))}
function clearance(p:Point,rings:Point[][]){let best=Infinity;for(const r of rings)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy))}return best}
// Choose a label inside the free floor, never in a hole or a wall. Bounded grid search.
function labelPoint(poly:Point[][]):Point|null{const r=poly[0],minX=Math.min(...r.map(p=>p.x)),maxX=Math.max(...r.map(p=>p.x)),minY=Math.min(...r.map(p=>p.y)),maxY=Math.max(...r.map(p=>p.y));let best:Point|null=null,score=-1;for(let i=0;i<20;i++)for(let j=0;j<20;j++){const p={x:minX+(maxX-minX)*(i+.5)/20,y:minY+(maxY-minY)*(j+.5)/20};if(inPolygon(p,poly)){const d=clearance(p,poly);if(d>score){score=d;best=p}}}if(best){let dx=(maxX-minX)/20,dy=(maxY-minY)/20;for(let k=0;k<4;k++){const c:Point=best;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const p={x:c.x+i*dx/2,y:c.y+j*dy/2};if(inPolygon(p,poly)){const d=clearance(p,poly);if(d>score){score=d;best=p}}}dx/=2;dy/=2}}return best}
export function roomAreas(walls:Wall[],faces=rooms(walls)):RoomArea[]{
 if(!faces.length)return [];
 // Subtract the actual shared 2D/3D wall footprint, including mixed thickness,
 // T-junctions, angled walls, and internal projections. No rectangular approximation.
 const footprints:Polygon[]=walls.map(w=>[toRing(wallFootprint(w,walls))]);
 const wallUnion:MultiPolygon=footprints.length?clipping.union(footprints[0],...footprints.slice(1)):[];
 const shapes:Polygon[]=faces.map(p=>[toRing(p)]);
 const sizes=shapes.map(p=>pArea(p));
 const parents=shapes.map((p,i)=>{let parent=-1;for(let j=0;j<shapes.length;j++){if(j===i||sizes[j]<=sizes[i]+1e-7)continue;const overlap=total(clipping.intersection(p,shapes[j]));if(Math.abs(overlap-sizes[i])<1e-7&&(parent<0||sizes[j]<sizes[parent]))parent=j}return parent});
 return shapes.map((shape,i)=>{const children=shapes.filter((_,j)=>parents[j]===i);const zone:MultiPolygon=children.length?clipping.difference(shape,...children):[shape];const free:MultiPolygon=zone.length&&wallUnion.length?clipping.difference(zone,wallUnion):zone;const sorted=[...free].sort((a,b)=>pArea(b)-pArea(a));const rings=sorted.map(p=>p.map(toPoints));return{rings,area:total(free),axisArea:total(zone),label:rings.length?labelPoint(rings[0]):null,centerline:faces[i]}})}
export function dimensionSegments(w:Wall,walls:Wall[],faces:Point[][],mode:DimensionMode):DimSegment[]{
 const len=distance(w.a,w.b),ux=(w.b.x-w.a.x)/len,uy=(w.b.y-w.a.y)/len;
 if(mode==='axis')return[{a:w.a,b:w.b,length:len,side:'axis'}];
 const f=wallFootprint(w,walls);
 // [left-start,right-start,right-end,left-end]. Identify whether each
 // complete side bounds a recognised room, or is an exterior face.
 const sides=[{a:f[0],b:f[3],normal:{x:-uy,y:ux}},{a:f[1],b:f[2],normal:{x:uy,y:-ux}}];
 return sides.flatMap(s=>{
  const mid={x:(w.a.x+w.b.x)/2+s.normal.x*1e-4,y:(w.a.y+w.b.y)/2+s.normal.y*1e-4};
  const inside=faces.some(p=>contains(mid,p));
  // Open or partly subdivided walls cannot be unambiguously labelled exterior.
  const full=[.15,.5,.85].every(t=>faces.some(p=>contains({x:w.a.x+(w.b.x-w.a.x)*t+s.normal.x*1e-4,y:w.a.y+(w.b.y-w.a.y)*t+s.normal.y*1e-4},p))===inside);
  if(!full||!faces.length||(!inside&&mode==='inside')||(inside&&mode==='outside'))return [];
  const other=faces.some(p=>contains({x:mid.x-s.normal.x*2e-4,y:mid.y-s.normal.y*2e-4},p));
  if(mode==='outside'&&!other)return [];
  // Inner side length is shortened by intersecting wall solids, not just by endpoint mitres.
  // Clip a segment just inside free space against all footprints analytically.
  const d=distance(s.a,s.b);if(d<1e-8)return [];
  const u={x:(s.b.x-s.a.x)/d,y:(s.b.y-s.a.y)/d},origin={x:s.a.x+s.normal.x*1e-5,y:s.a.y+s.normal.y*1e-5};
  let pieces:[number,number][]=[[0,d]];
  if(mode==='inside')for(const q of walls){if(q.id===w.id)continue;const ring=wallFootprint(q,walls),cuts=[0,d];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],v={x:b.x-a.x,y:b.y-a.y},dx=a.x-origin.x,dy=a.y-origin.y,den=u.x*v.y-u.y*v.x;if(Math.abs(den)<1e-9)continue;const t=(dx*v.y-dy*v.x)/den,z=(dx*u.y-dy*u.x)/den;if(t>0&&t<d&&z>=0&&z<=1)cuts.push(t)}cuts.sort((a,b)=>a-b);for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i],t=(a+b)/2;if(!contains({x:origin.x+u.x*t,y:origin.y+u.y*t},ring))continue;pieces=pieces.flatMap(([lo,hi]):[number,number][]=>b<=lo||a>=hi?[[lo,hi]]:[...(a>lo?[[lo,a] as [number,number]]:[]),...(b<hi?[[b,hi] as [number,number]]:[])])}}
  return pieces.filter(([a,b])=>b-a>.01).map(([a,b]):DimSegment=>({a:{x:s.a.x+u.x*a,y:s.a.y+u.y*a},b:{x:s.a.x+u.x*b,y:s.a.y+u.y*b},length:b-a,side:inside?'inside':'outside',normal:s.normal}));
 })
}
