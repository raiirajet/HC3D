import * as T from 'three';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {triangleVertices,signedVolume,assertClosedInput} from './cad.js';
const MAX=90000,EPS=1e-6;
const V=p=>new T.Vector3(...p);
const key=(a,b)=>a<b?a+':'+b:b+':'+a;
export function topology(vertices){
 if(!Array.isArray(vertices)||vertices.length%9||vertices.length<9||vertices.length>MAX*3||!vertices.every(Number.isFinite))throw Error('Ungültige oder zu grosse Geometrie');
 const points=[],faces=[],map=new Map(),edges=new Map();let degenerate=0;
 for(let i=0;i<vertices.length;i+=9){const face=[];for(let j=0;j<9;j+=3){const p=vertices.slice(i+j,i+j+3),k=p.map(x=>Math.round(x/EPS)).join(',');if(!map.has(k)){map.set(k,points.length);points.push(p)}face.push(map.get(k))}
 if(new Set(face).size!==3||normal(points,face).lengthSq()<1e-18){degenerate++;continue;}const fi=faces.length;faces.push(face);for(let j=0;j<3;j++){const a=face[j],b=face[(j+1)%3],k=key(a,b);if(!edges.has(k))edges.set(k,{a:Math.min(a,b),b:Math.max(a,b),faces:[]});edges.get(k).faces.push(fi)}}
 if(!faces.length)throw Error('Keine gültigen Flächen');return {points,faces,edges:[...edges.values()],degenerate};
}
function normal(points,f){return V(points[f[1]]).sub(V(points[f[0]])).cross(V(points[f[2]]).sub(V(points[f[0]])))}
export function flatten(t){if(t.faces.length*3>MAX)throw Error('Mesh-Bearbeitungsgrenze erreicht');const out=[];for(const f of t.faces){if(normal(t.points,f).lengthSq()<1e-18)throw Error('Entartete Fläche: Änderung abgebrochen');for(const i of f)out.push(...t.points[i])}if(!out.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000))throw Error('Koordinaten ausserhalb des Arbeitsbereichs');return out}
export function region(t,index){const f=t.faces[index];if(!f)throw Error('Keine Fläche gewählt');const n=normal(t.points,f).normalize(),p=V(t.points[f[0]]),set=new Set([index]),queue=[index],adj=new Map();for(const e of t.edges)for(const i of e.faces){if(!adj.has(i))adj.set(i,[]);adj.get(i).push(...e.faces.filter(j=>j!==i))}
 for(let k=0;k<queue.length;k++)for(const j of adj.get(queue[k])||[]){if(set.has(j))continue;const g=t.faces[j],m=normal(t.points,g).normalize();if(n.dot(m)>.999999&&g.every(i=>Math.abs(n.dot(V(t.points[i]).sub(p)))<EPS*4)){set.add(j);queue.push(j)}}return {indices:[...set],normal:n};
}
export function selection(t,kind,index){if(kind==='vertex')return t.points[index]?[index]:[];if(kind==='edge'){const e=t.edges[index];return e?[e.a,e.b]:[]}if(kind==='face')return [...new Set(region(t,index).indices.flatMap(i=>t.faces[i]))];return []}
export function moveElements(t,ids,delta,axis=-1){const p=t.points.map(x=>x.slice()),chosen=new Set(ids),original=t.points;for(const i of ids){if(!p[i])throw Error('Ungültige Auswahl');for(let k=0;k<3;k++)p[i][k]+=delta[k];if(axis>=0){const target=original[i].slice();target[axis]*=-1;let match=-1;for(let j=0;j<original.length;j++)if(Math.hypot(...original[j].map((x,k)=>x-target[k]))<EPS*4){match=j;break}if(match===i)p[i][axis]=0;else if(match>=0&&!chosen.has(match))for(let k=0;k<3;k++)p[match][k]+=delta[k]*(k===axis?-1:1);else if(match>=0&&chosen.has(match)&&Math.abs(delta[axis])>EPS)throw Error('Symmetrische Gegenseite ebenfalls gewählt')}}return flatten({...t,points:p})}
function faceRegion(t,index,single){const f=t.faces[index];if(!f)throw Error('Keine Fläche gewählt');return single?{indices:[index],normal:normal(t.points,f).normalize()}:region(t,index)}
function boundaryOf(t,r){const seen=new Map();for(const i of r.indices){const f=t.faces[i];for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=key(a,b);if(seen.has(k))seen.get(k).count++;else seen.set(k,{a,b,count:1})}}return [...seen.values()].filter(e=>e.count===1)}
function distanceInset(t,r,boundary,amount){
 if(!(amount>EPS&&amount<=1000))throw Error('Ungültiger Inset-Abstand');
 const next=new Map(),prev=new Map();for(const {a,b} of boundary){if(next.has(a)||prev.has(b))throw Error('Inset benötigt eine einfache Randkontur');next.set(a,b);prev.set(b,a)}
 const start=boundary[0]?.a,order=[];let i=start;while(i!==undefined&&!order.includes(i)){order.push(i);i=next.get(i)}if(i!==start||order.length!==boundary.length||order.length<3)throw Error('Inset benötigt eine Randkontur ohne Löcher');
 const shift=new Map(),n=r.normal;
 for(const id of order){const p=V(t.points[id]),incoming=p.clone().sub(V(t.points[prev.get(id)])).normalize(),outgoing=V(t.points[next.get(id)]).sub(p).normalize();if(incoming.clone().cross(outgoing).dot(n)<-EPS)throw Error('Metrischer Inset unterstützt konvexe Konturen');const a=n.clone().cross(incoming),b=n.clone().cross(outgoing),den=1+a.dot(b);if(den<EPS)throw Error('Ungültige Inset-Ecke');shift.set(id,p.add(a.add(b).multiplyScalar(amount/den)))}
 for(const {a,b} of boundary){const old=V(t.points[b]).sub(V(t.points[a])),now=shift.get(b).clone().sub(shift.get(a));if(old.dot(now)<=EPS*EPS)throw Error('Inset-Abstand zu gross')}
 return shift;
}
export function faceOperation(t,index,kind,amount,single=false){
 const r=faceRegion(t,index,single),set=new Set(r.indices),ids=[...new Set(r.indices.flatMap(i=>t.faces[i]))],center=new T.Vector3();for(const i of ids)center.add(V(t.points[i]));center.divideScalar(ids.length);
 if(kind==='inset'&&!(amount>0&&amount<.95))throw Error('Inset-Faktor 0 bis 0.95');if(kind==='extrude'&&!(Math.abs(amount)>EPS&&Math.abs(amount)<=1000))throw Error('Ungültige Extrusion');
 const boundary=boundaryOf(t,r),shift=kind==='insetDistance'?distanceInset(t,r,boundary,amount):null;
 const points=t.points.map(p=>p.slice()),map=new Map();for(const i of ids){let p=V(points[i]);if(kind==='inset')p.lerp(center,amount);else if(shift)p=shift.get(i)||p;else p.addScaledVector(r.normal,amount);map.set(i,points.length);points.push(p.toArray())}
 const faces=t.faces.filter((_,i)=>!set.has(i)).map(f=>f.slice());for(const i of r.indices){const f=t.faces[i].map(v=>map.get(v));if(normal(points,f).dot(r.normal)<=EPS*EPS)throw Error('Inset erzeugt gekippte oder entartete Fläche');faces.push(f)}
 for(const {a,b} of boundary)faces.push([a,b,map.get(b)],[a,map.get(b),map.get(a)]);
 return flatten({points,faces});
}
export function symmetricFace(t,index,kind,amount,axis=-1,single=false){
 if(axis<0)return faceOperation(t,index,kind,amount,single);
 const r=faceRegion(t,index,single),vertices=new Set(r.indices.flatMap(i=>t.faces[i])),mirror=p=>p.map((v,k)=>k===axis?-v:v),near=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))<EPS*4;
 const target=t.faces[index].map(i=>mirror(t.points[i])),normalTarget=V(mirror(r.normal.toArray()));
 let counterpart=t.faces.findIndex(f=>f.every(i=>target.some(p=>near(t.points[i],p))));
 // Different diagonal triangulation is common on opposite faces: use a mirrored
 // face-region centre and matched region boundary instead of triangle identity.
 if(counterpart<0&&!single){const ids=[...vertices].map(i=>mirror(t.points[i]));counterpart=t.faces.findIndex(f=>f.every(i=>ids.some(p=>near(t.points[i],p)))&&normal(t.points,f).normalize().dot(normalTarget)>.99999)}
 if(counterpart<0)throw Error('Keine symmetrische Gegenfläche gefunden');
 const other=faceRegion(t,counterpart,single),otherIds=new Set(other.indices.flatMap(i=>t.faces[i]));if([...otherIds].some(i=>vertices.has(i)))throw Error('Symmetrische Flächen müssen getrennt sein');
 const original=t.faces[counterpart].map(i=>t.points[i]),first=topology(faceOperation(t,index,kind,amount,single)),second=first.faces.findIndex(f=>f.every(i=>original.some(p=>near(first.points[i],p))));if(second<0)throw Error('Gegenfläche nicht mehr vorhanden');
 return faceOperation(first,second,kind,amount,single);
}
export function subdivide(t){if(t.faces.length*12>MAX)throw Error('Unterteilungsgrenze erreicht');const points=t.points.map(p=>p.slice()),faces=[],mid=new Map();function m(a,b){const k=key(a,b);if(!mid.has(k)){mid.set(k,points.length);points.push(points[a].map((v,i)=>(v+points[b][i])/2))}return mid.get(k)}for(const [a,b,c] of t.faces){const ab=m(a,b),bc=m(b,c),ca=m(c,a);faces.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca])}return flatten({points,faces})}
// Conforming local refinement: every marked edge is split on both incident faces.
export function subdivideLocal(t,center,radius,axis=-1){
 if(!Array.isArray(center)||center.length!==3||!center.every(Number.isFinite)||!(radius>EPS&&radius<=1000)||![-1,0,1,2].includes(axis))throw Error('Ungültiger Verfeinerungsbereich');
 const c=V(center),ref=c.clone();if(axis>=0)ref.setComponent(axis,-ref.getComponent(axis));const points=t.points.map(p=>p.slice()),mid=new Map();
 for(const e of t.edges){const a=V(points[e.a]),b=V(points[e.b]),m=a.clone().lerp(b,.5),dist=Math.min(m.distanceTo(c),axis>=0?m.distanceTo(ref):Infinity,a.distanceTo(c),b.distanceTo(c),axis>=0?a.distanceTo(ref):Infinity,axis>=0?b.distanceTo(ref):Infinity);if(dist<=radius&&a.distanceTo(b)>radius*.33){mid.set(key(e.a,e.b),points.length);points.push(m.toArray())}}
 const faces=[];
 for(const [a,b,c] of t.faces){const ab=mid.get(key(a,b)),bc=mid.get(key(b,c)),ca=mid.get(key(c,a)),n=[ab,bc,ca].filter(x=>x!==undefined).length;
 if(n===0)faces.push([a,b,c]);else if(n===3)faces.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);else if(n===1){if(ab!==undefined)faces.push([a,ab,c],[ab,b,c]);else if(bc!==undefined)faces.push([b,bc,a],[bc,c,a]);else faces.push([c,ca,b],[ca,a,b])}else{if(ab===undefined)faces.push([c,ca,bc],[ca,a,b],[ca,b,bc]);else if(bc===undefined)faces.push([a,ab,ca],[ab,b,c],[ab,c,ca]);else faces.push([b,bc,ab],[bc,c,a],[bc,a,ab])}}
 return flatten({points,faces});
}
export function sculpt(t,center,radius,strength,kind,pressure=1,axis=-1){if(!['inflate','deflate','smooth','flatten','pinch','crease','relax'].includes(kind)||!center.every(Number.isFinite)||!Number.isFinite(pressure)||!(radius>0&&radius<=1000&&Math.abs(strength)<=1))throw Error('Ungültiger Pinsel');const c=V(center),normals=t.points.map(()=>new T.Vector3()),neighbors=t.points.map(()=>new Set());for(const f of t.faces){const n=normal(t.points,f);for(const i of f)normals[i].add(n)}for(const e of t.edges){neighbors[e.a].add(e.b);neighbors[e.b].add(e.a)}const nearest=t.points.reduce((best,p,i)=>V(p).distanceToSquared(c)<best.d?{i,d:V(p).distanceToSquared(c)}:best,{i:0,d:Infinity}).i,planeNormal=normals[nearest].clone().normalize();const reflected=c.clone();if(axis>=0)reflected.setComponent(axis,-c.getComponent(axis));const points=t.points.map((p,i)=>{const v=V(p),d=Math.min(v.distanceTo(c),axis>=0?v.distanceTo(reflected):Infinity);if(d>=radius)return p.slice();const weight=(1-d/radius)**2*Math.max(0,Math.min(1,pressure));if(kind==='smooth'||kind==='relax'){const a=new T.Vector3();for(const j of neighbors[i])a.add(V(t.points[j]));if(neighbors[i].size){a.divideScalar(neighbors[i].size);if(kind==='relax'){const n=normals[i].clone().normalize(),delta=a.sub(v);delta.addScaledVector(n,-delta.dot(n));v.addScaledVector(delta,Math.abs(strength)*weight)}else v.lerp(a,Math.min(1,Math.abs(strength)*weight))}}else if(['flatten','pinch','crease'].includes(kind)){const ref=axis>=0&&v.distanceToSquared(reflected)<v.distanceToSquared(c),target=ref?reflected:c,n=planeNormal.clone();if(ref)n.setComponent(axis,-n.getComponent(axis));const delta=target.clone().sub(v),k=Math.abs(strength)*weight;if(kind==='flatten')v.addScaledVector(n,delta.dot(n)*k);else{delta.addScaledVector(n,-delta.dot(n));v.addScaledVector(delta,k*.35);if(kind==='crease')v.addScaledVector(normals[i].clone().normalize(),-radius*k*.12)}}else v.addScaledVector(normals[i].normalize(),(kind==='deflate'?-1:1)*Math.abs(strength)*radius*weight*.2);if(axis>=0&&Math.abs(p[axis])<EPS)v.setComponent(axis,0);return v.toArray()});return flatten({...t,points})}
export function inspect(t){const directed=new Map(),triangles=new Set();let duplicate=0;for(const f of t.faces){const k=[...f].sort((a,b)=>a-b).join(':');if(triangles.has(k))duplicate++;triangles.add(k);for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3],k=key(a,b);directed.set(k,(directed.get(k)||0)+(a<b?1:-1))}}return {vertices:t.points.length,edges:t.edges.length,faces:t.faces.length,boundary:t.edges.filter(e=>e.faces.length===1).length,nonmanifold:t.edges.filter(e=>e.faces.length>2).length,winding:t.edges.filter(e=>e.faces.length===2&&directed.get(key(e.a,e.b))!==0).length,duplicate,degenerate:t.degenerate||0}}
export function repair(t){const seen=new Set();return flatten({...t,faces:t.faces.filter(f=>{const k=[...f].sort((a,b)=>a-b).join(':');if(seen.has(k))return false;seen.add(k);return true})})}
// Clip a supported edge while preserving the original nonconvex surface.
// Only a single convex cap loop is accepted; refuse cuts that remove unrelated vertices.
function clipSupported(vertices,plane){
 const {n,d}=plane,out=[],segments=new Map(),ids=new Map(),pts=[];
 function id(v){const k=v.toArray().map(x=>Math.round(x/EPS)).join(',');if(!ids.has(k)){ids.set(k,pts.length);pts.push(v.clone())}return ids.get(k)}
 const emit=(a,b,c)=>{if(b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()>1e-18)out.push(...a.toArray(),...b.toArray(),...c.toArray())};
 for(let i=0;i<vertices.length;i+=9){const tri=[V(vertices.slice(i,i+3)),V(vertices.slice(i+3,i+6)),V(vertices.slice(i+6,i+9))],poly=[];
 for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],da=n.dot(a)-d,db=n.dot(b)-d,inside=da<=EPS,other=db<=EPS;if(inside)poly.push(a);if(inside!==other&&Math.abs(da-db)>EPS)poly.push(a.clone().lerp(b,da/(da-db)))}
 const unique=poly.filter((p,j)=>!j||p.distanceToSquared(poly[j-1])>EPS*EPS);if(unique.length>2&&unique[0].distanceToSquared(unique.at(-1))<=EPS*EPS)unique.pop();if(unique.length<3)continue;
 for(let j=1;j<unique.length-1;j++)emit(unique[0],unique[j],unique[j+1]);
 for(let j=0;j<unique.length;j++){const a=unique[j],b=unique[(j+1)%unique.length];if(Math.abs(n.dot(a)-d)>EPS*5||Math.abs(n.dot(b)-d)>EPS*5)continue;const ia=id(a),ib=id(b);if(ia===ib)continue;const k=key(ia,ib),old=segments.get(k);if(old)old.count++;else segments.set(k,{a:ia,b:ib,count:1})}
 }
 const boundary=[...segments.values()].filter(e=>e.count===1),next=new Map();for(const {a,b} of boundary){if(next.has(a))throw Error('Kantenabschluss nicht eindeutig');next.set(a,b)}
 if(boundary.length<3)throw Error('Kein gültiger Kantenabschluss');const order=[],start=boundary[0].a;let i=start;while(i!==undefined&&!order.includes(i)){order.push(i);i=next.get(i)}if(i!==start||order.length!==boundary.length)throw Error('Kantenabschluss hat mehrere Konturen');
 const center=new T.Vector3();for(const i of order)center.add(pts[i]);center.divideScalar(order.length);
 for(let j=0;j<order.length;j++){const a=pts[order[j]],b=pts[order[(j+1)%order.length]];if(b.clone().sub(a).cross(center.clone().sub(a)).dot(n)>=-EPS*EPS)throw Error('Kantenabschluss ist nicht konvex');emit(b,a,center)}
 if(out.length>MAX*3)throw Error('Kantenwerkzeug überschreitet Mesh-Limit');assertClosedInput(out);return out;
}
// Concave vertical edge of a verified straight, single-outline prism.
// Rebuild the cross-section with tangent arc (or chamfer), preserving solid closure.
function concavePrism(t,edge,radius,segments,originalVolume,selected=[edge]){
 const origin=V(t.points[edge.a]),axis=V(t.points[edge.b]).sub(origin),height=axis.length();if(height<EPS)throw Error('Entartete Kante');axis.normalize();
 const u=new T.Vector3().crossVectors(Math.abs(axis.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0),axis).normalize(),v=axis.clone().cross(u),local=t.points.map(p=>{const d=V(p).sub(origin);return [d.dot(u),d.dot(v),d.dot(axis)]}),near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<EPS*6;
 if(local.some(p=>Math.min(Math.abs(p[2]),Math.abs(p[2]-height))>EPS*6))throw Error('Konkaver Radius benötigt eine gerade, durchgängige Prismenkante');
 const bottom=local.map((p,i)=>Math.abs(p[2])<EPS*6?i:-1).filter(i=>i>=0),top=local.map((p,i)=>Math.abs(p[2]-height)<EPS*6?i:-1).filter(i=>i>=0);
 if(bottom.length>512||top.length>512||bottom.length!==top.length||bottom.some(i=>!top.some(j=>near(local[i],local[j]))))throw Error('Prismenprofile sind nicht deckungsgleich');
 const cap=t.faces.map((f,i)=>f.every(j=>Math.abs(local[j][2])<EPS*6)?i:-1).filter(i=>i>=0);if(!cap.length)throw Error('Prismenkappe fehlt');
 const boundary=boundaryOf(t,{indices:cap}),next=new Map();for(const {a,b} of boundary){if(next.has(a))throw Error('Mehrdeutige Prismenkontur');next.set(a,b)}
 const ids=[],start=edge.a;let i=start;while(next.has(i)&&!ids.includes(i)){ids.push(i);i=next.get(i)}if(i!==start||ids.length!==boundary.length||ids.length<3||ids.length>512)throw Error('Nur einzelne Prismenkontur ohne Löcher');
 let profile=ids.map(i=>local[i].slice(0,2)),area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2;if(area(profile)<0)profile.reverse();
 if(Math.abs(area(profile)*height-originalVolume)>Math.max(EPS*EPS,originalVolume*1e-5))throw Error('Körper entspricht keinem einfachen Prisma');
 // Side triangles must lie on a profile boundary line, otherwise reconstruction would alter unrelated surfaces.
 for(const face of t.faces){if(face.every(i=>local[i][2]<EPS*6)||face.every(i=>Math.abs(local[i][2]-height)<EPS*6))continue;
 if(!profile.some((a,j)=>{const b=profile[(j+1)%profile.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return face.every(i=>{const q=local[i],s=((q[0]-a[0])*dx+(q[1]-a[1])*dy)/l;return s>=-EPS*6&&s<=l+EPS*6&&Math.abs((q[0]-a[0])*dy-(q[1]-a[1])*dx)<EPS*6*l})}))throw Error('Prismenseite ist nicht planar')}
 // Resolve all selected full-height parallel edges against the original outline.
 const chosen=new Set();for(const e of selected){if(e.faces.length!==2)throw Error('Kante nicht geschlossen');const a=local[e.a],b=local[e.b];if(!near(a,b)||Math.abs(Math.abs(a[2]-b[2])-height)>EPS*6)throw Error('Nur durchgängige parallele Prismenkanten');const k=profile.findIndex(p=>near(p,a));if(k<0||chosen.has(k))throw Error('Mehrdeutige Profilkante');chosen.add(k)}
 const replacements=new Map(),distances=profile.map(()=>0);
 for(const k of chosen){const a=new T.Vector2(...profile[(k+profile.length-1)%profile.length]),b=new T.Vector2(...profile[k]),c=new T.Vector2(...profile[(k+1)%profile.length]),d1=b.clone().sub(a),d2=c.clone().sub(b),l1=d1.length(),l2=d2.length();d1.normalize();d2.normalize();const turn=Math.atan2(d1.cross(d2),d1.dot(d2));if(turn>=-1e-5||turn<=-Math.PI+1e-5)throw Error('Nur konkave Profilkanten gemeinsam auswählen');
 const dist=radius*Math.tan(-turn/2);if(dist>=Math.min(l1,l2)-EPS*8||dist<EPS*4)throw Error('Radius überschreitet benachbarte Profilkanten');distances[k]=dist;
 const p=b.clone().addScaledVector(d1,-dist),q=b.clone().addScaledVector(d2,dist),center=p.clone().addScaledVector(new T.Vector2(d1.y,-d1.x),radius),startAngle=Math.atan2(p.y-center.y,p.x-center.x),arc=[p.toArray()];for(let j=1;j<segments;j++)arc.push([center.x+radius*Math.cos(startAngle+turn*j/segments),center.y+radius*Math.sin(startAngle+turn*j/segments)]);arc.push(q.toArray());replacements.set(k,arc)}
 for(let k=0;k<profile.length;k++){const j=(k+1)%profile.length;if(distances[k]+distances[j]>=Math.hypot(profile[k][0]-profile[j][0],profile[k][1]-profile[j][1])-EPS*8)throw Error('Benachbarte Radien überschneiden sich')}
 profile=profile.flatMap((p,k)=>replacements.get(k)||[p]);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),on=(a,b,c)=>Math.abs(cross(a,b,c))<EPS*EPS&&c[0]>=Math.min(a[0],b[0])-EPS&&c[0]<=Math.max(a[0],b[0])+EPS&&c[1]>=Math.min(a[1],b[1])-EPS&&c[1]<=Math.max(a[1],b[1])+EPS;
 for(let j=0;j<profile.length;j++)for(let k=j+2;k<profile.length;k++){if(j===0&&k===profile.length-1)continue;const a=profile[j],b=profile[(j+1)%profile.length],c=profile[k],d=profile[(k+1)%profile.length];if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))throw Error('Radius schneidet eine andere Profilkante')}
 if(area(profile)*height<=originalVolume+EPS*EPS)throw Error('Konkaver Radius erzeugt kein positives Zusatzvolumen');
 const shape=new T.Shape(profile.map(p=>new T.Vector2(...p))),g=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,steps:1});try{const matrix=new T.Matrix4().makeBasis(u,v,axis).setPosition(origin),out=triangleVertices(g,matrix);assertClosedInput(out);if(Math.abs(signedVolume(out)-area(profile)*height)>Math.max(EPS*EPS,originalVolume*1e-4))throw Error('Prismenabschluss ungültig');return out}finally{g.dispose()}
}
export function bevelConvex(t,index,radius,segments=1){
 const edge=t.edges[index];if(!edge||edge.faces.length!==2||!(radius>EPS&&radius<=1000)||![1,3,5].includes(segments))throw Error('Wähle eine geschlossene Kante und einen gültigen Radius');
 const vertices=flatten(t),orientation=Math.sign(signedVolume(vertices));if(!orientation)throw Error('Kein Volumen');
 const points=t.points.map(V),planes=[];for(const f of t.faces){const n=normal(t.points,f).normalize().multiplyScalar(orientation),d=n.dot(points[f[0]]);if(!planes.some(p=>p.n.dot(n)>.999999&&Math.abs(p.d-d)<EPS*5))planes.push({n,d});if(planes.length>48)break}
 const convex=planes.length<=48&&!planes.some(p=>points.some(v=>p.n.dot(v)>p.d+EPS*8));
 const n1=normal(t.points,t.faces[edge.faces[0]]).normalize().multiplyScalar(orientation),n2=normal(t.points,t.faces[edge.faces[1]]).normalize().multiplyScalar(orientation),dot=n1.dot(n2);if(dot>.9999||dot<-.9999)throw Error('Keine geometrische Knickkante');
 // For outward winding, the opposite vertex beyond the other incident face
 // identifies a re-entrant dihedral, independently of the global convexity.
 const third=t.faces[edge.faces[1]].find(i=>i!==edge.a&&i!==edge.b);
 if(orientation>0&&n1.dot(points[third].clone().sub(points[edge.a]))>EPS*8)return concavePrism(t,edge,radius,segments,signedVolume(vertices));
 const at=points[edge.a],inward=n1.clone().add(n2).multiplyScalar(-radius/(1+dot)),center=at.clone().add(inward);
 const cuts=[];for(let i=1;i<=segments;i++){const f=i/(segments+1),n=n1.clone().multiplyScalar(1-f).addScaledVector(n2,f).normalize();cuts.push({n,d:n.dot(center)+radius})}
 if(!convex){
  if(orientation<0)throw Error('Für lokalen Kantenabschluss ist nach aussen gerichtete Windung erforderlich');
  const a=points[edge.a],b=points[edge.b],line=new T.Line3(a,b);
  for(const plane of cuts)if(points.some(v=>plane.n.dot(v)>plane.d+EPS*8&&line.closestPointToPoint(v,true,new T.Vector3()).distanceTo(v)>EPS*8))throw Error('Lokaler Kantenradius würde nicht beteiligte Punkte schneiden');
  let v=vertices;for(const plane of cuts)v=clipSupported(v,plane);if(Math.abs(signedVolume(v))<EPS||Math.abs(signedVolume(v))>=Math.abs(signedVolume(vertices))-EPS*EPS)throw Error('Keine gültige Verrundung');return v;
 }
 planes.push(...cuts);
 const out=[];for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++)for(let k=j+1;k<planes.length;k++){const a=planes[i],b=planes[j],c=planes[k],bc=b.n.clone().cross(c.n),det=a.n.dot(bc);if(Math.abs(det)<1e-9)continue;const v=bc.multiplyScalar(a.d).addScaledVector(c.n.clone().cross(a.n),b.d).addScaledVector(a.n.clone().cross(b.n),c.d).multiplyScalar(1/det);if(planes.every(p=>p.n.dot(v)<=p.d+EPS*8)&&!out.some(p=>p.distanceToSquared(v)<EPS*EPS*16))out.push(v)}
 if(out.length<4)throw Error('Radius zu gross');const g=new ConvexGeometry(out);try{const v=triangleVertices(g);if(Math.abs(signedVolume(v))<EPS||Math.abs(signedVolume(v))>=Math.abs(signedVolume(vertices))-EPS*EPS)throw Error('Keine gültige Verrundung');return v}finally{g.dispose()}
}

// Close a single simple convex planar boundary; refuse branching, multiple loops,
// nonplanar or concave holes. Existing winding is preserved.
export function closePlanarHole(t){
 const stats=inspect(t);if(stats.nonmanifold||stats.winding||stats.duplicate)throw Error('Zuerst nichtmannigfaltige Kanten/Windung bereinigen');
 const edges=t.edges.filter(e=>e.faces.length===1);if(edges.length<3||edges.length>128)throw Error('Nur einzelne Randkonturen mit 3–128 Kanten');
 const next=new Map();for(const e of edges){const f=t.faces[e.faces[0]],i=f.findIndex((a,i)=>key(a,f[(i+1)%3])===key(e.a,e.b)),a=f[i],b=f[(i+1)%3];if(next.has(a))throw Error('Verzweigter Rand');next.set(a,b)}
 const ring=[],start=next.keys().next().value;let cur=start;while(cur!==undefined&&!ring.includes(cur)){ring.push(cur);cur=next.get(cur)}if(cur!==start||ring.length!==edges.length)throw Error('Mehrere oder offene Randkonturen');
 const center=new T.Vector3();for(const i of ring)center.add(V(t.points[i]));center.divideScalar(ring.length);const n=new T.Vector3();for(let i=0;i<ring.length;i++){const a=V(t.points[ring[i]]).sub(center),b=V(t.points[ring[(i+1)%ring.length]]).sub(center);n.add(a.cross(b))}if(n.lengthSq()<EPS*EPS)throw Error('Entartete Randkontur');n.normalize();
 for(let i=0;i<ring.length;i++){const a=V(t.points[ring[i]]),b=V(t.points[ring[(i+1)%ring.length]]),c=V(t.points[ring[(i+2)%ring.length]]);if(Math.abs(a.clone().sub(center).dot(n))>EPS*8||b.clone().sub(a).cross(c.clone().sub(b)).dot(n)<-EPS||b.clone().sub(a).cross(center.clone().sub(a)).dot(n)<=EPS*EPS)throw Error('Rand ist nicht einfach, planar und konvex')}
 const points=[...t.points,center.toArray()],faces=t.faces.map(f=>f.slice());for(let i=0;i<ring.length;i++)faces.push([ring[(i+1)%ring.length],ring[i],points.length-1]);const v=flatten({points,faces});assertClosedInput(v);return v
}

// Simultaneous rolling-radius supporting planes on a bounded convex polyhedron.
// Solves the common corner intersections in one pass, rather than reidentifying
// edges after destructive sequential fillets. Curves are polygonal approximations.
export function bevelMultiple(t,indices,radius,segments=3){
 if(!(Number.isFinite(radius)&&radius>EPS&&radius<=1000)||![1,3,5].includes(segments))throw Error('Ungültiger Radius / Segmentzahl');
 const original=flatten(t);assertClosedInput(original);const volume=signedVolume(original);if(volume<=EPS**3)throw Error('Aussenwindung erforderlich');
 const points=t.points.map(V);if(points.length>512)throw Error('Mehrkantenradius: maximal 512 Punkte');const planes=[];
 const add=(n,d)=>{if(!planes.some(p=>p.n.dot(n)>.999999&&Math.abs(p.d-d)<EPS*5))planes.push({n,d})};
 for(const f of t.faces){const n=normal(t.points,f).normalize();add(n,n.dot(points[f[0]]));if(planes.length>48)throw Error('Mehrkantenradius: zu viele Grundflächen')}
 const nonconvex=planes.some(p=>points.some(v=>p.n.dot(v)>p.d+EPS*8));
 if(nonconvex&&indices==='all')throw Error('Konkave Prismenkanten explizit per Nummer auswählen');
 const edgeNormals=e=>e.faces.length===2?e.faces.map(i=>normal(t.points,t.faces[i]).normalize()):[];
 if(indices==='all')indices=t.edges.map((e,i)=>{const [a,b]=edgeNormals(e);return a&&b&&a.dot(b)<.9999&&a.dot(b)>-.9999?i:-1}).filter(i=>i>=0);
 if(!Array.isArray(indices)||!indices.length||indices.length>24||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||!t.edges[i]))throw Error('Wähle 1–24 unterschiedliche Knickkanten');
 if(nonconvex)return concavePrism(t,t.edges[indices[0]],radius,segments,volume,indices.map(i=>t.edges[i]));
 for(const i of indices){const e=t.edges[i],[a,b]=edgeNormals(e);if(!a||!b)throw Error('Kante nicht geschlossen');const dot=a.dot(b);if(dot>.9999||dot<-.9999)throw Error('Keine geometrische Knickkante');const at=points[e.a],line=new T.Line3(at,points[e.b]),center=at.clone().addScaledVector(a.clone().add(b),-radius/(1+dot)),theta=Math.acos(T.MathUtils.clamp(dot,-1,1));for(let j=1;j<=segments;j++){const f=j/(segments+1),n=a.clone().multiplyScalar(Math.sin((1-f)*theta)/Math.sin(theta)).addScaledVector(b,Math.sin(f*theta)/Math.sin(theta)).normalize(),d=n.dot(center)+radius;
 if(points.some(p=>n.dot(p)>d+EPS*8&&line.closestPointToPoint(p,true,new T.Vector3()).distanceTo(p)>EPS*8))throw Error('Radius würde eine unbeteiligte Ecke schneiden');add(n,d);if(planes.length>96)throw Error('Mehrkantenradius überschreitet Flächenbudget')}}
 const out=[];for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++)for(let k=j+1;k<planes.length;k++){const a=planes[i],b=planes[j],c=planes[k],bc=b.n.clone().cross(c.n),det=a.n.dot(bc);if(Math.abs(det)<1e-9)continue;const p=bc.multiplyScalar(a.d).addScaledVector(c.n.clone().cross(a.n),b.d).addScaledVector(a.n.clone().cross(b.n),c.d).multiplyScalar(1/det);if(planes.every(q=>q.n.dot(p)<=q.d+EPS*8)&&!out.some(q=>q.distanceToSquared(p)<EPS*EPS*16))out.push(p)}
 if(out.length<4)throw Error('Radius zu gross');const g=new ConvexGeometry(out);try{const vertices=triangleVertices(g),next=signedVolume(vertices);assertClosedInput(vertices);if(next<=EPS**3||next>=volume-EPS**3)throw Error('Keine gültige Mehrkantenverrundung');return vertices}finally{g.dispose()}
}
