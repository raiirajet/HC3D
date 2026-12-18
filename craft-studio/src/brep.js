import * as T from 'three';
import {topology,inspect,flatten} from './topology.js';
import {signedVolume} from './cad.js';
// Polyhedral boundary representation, not an analytic curved-surface kernel.
// Merge only adjacent, consistently oriented coplanar triangles. Retain oriented
// boundary wires (including holes) and exact mesh adjacency for the current snapshot.
export function planarBRep(vertices){
 const t=topology(vertices),stats=inspect(t);
 if(stats.boundary||stats.nonmanifold||stats.winding||stats.duplicate||stats.degenerate||signedVolume(vertices)<=0)throw Error('B-Rep benötigt einen geschlossenen Körper mit Aussenwindung');
 const p=t.points.map(a=>new T.Vector3(...a)),planes=t.faces.map(([a,b,c])=>{const n=p[b].clone().sub(p[a]).cross(p[c].clone().sub(p[a])).normalize();return {n,d:n.dot(p[a])}});
 const neighbors=t.faces.map(()=>[]);for(const e of t.edges){const [a,b]=e.faces;neighbors[a].push(b);neighbors[b].push(a)}
 const owner=new Int32Array(t.faces.length).fill(-1),faces=[];
 for(let i=0;i<t.faces.length;i++){if(owner[i]>=0)continue;const id=faces.length,q=[i],plane=planes[i];owner[i]=id;
  for(let k=0;k<q.length;k++)for(const j of neighbors[q[k]])if(owner[j]<0&&plane.n.dot(planes[j].n)>1-1e-10&&t.faces[j].every(v=>Math.abs(plane.n.dot(p[v])-plane.d)<4e-6)){owner[j]=id;q.push(j)}
  faces.push({normal:plane.n.toArray(),offset:plane.d,triangles:q,wires:[]});
 }
 const boundary=faces.map(()=>new Map()),edges=[];
 for(const e of t.edges){const [a,b]=e.faces,fa=owner[a],fb=owner[b];if(fa===fb)continue;
  const f=t.faces[a],idx=f.findIndex((v,j)=>v===e.a&&f[(j+1)%3]===e.b),from=idx>=0?e.a:e.b,to=idx>=0?e.b:e.a;
  edges.push({from,to,faces:[fa,fb]});for(const [face,x,y] of [[fa,from,to],[fb,to,from]]){if(boundary[face].has(x))throw Error('Mehrdeutiger B-Rep-Rand');boundary[face].set(x,y)}
 }
 for(const [id,next] of boundary.entries()){if(!next.size)throw Error('Fläche ohne Rand');while(next.size){let start=next.keys().next().value,i=start,wire=[];do{wire.push(i);const j=next.get(i);if(j===undefined)throw Error('Offener B-Rep-Rand');next.delete(i);i=j}while(i!==start);if(wire.length<3)throw Error('Entarteter B-Rep-Rand');faces[id].wires.push(wire)}}
 return {vertices:t.points,faces,edges,volume:signedVolume(flatten(t))};
}
