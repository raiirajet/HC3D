import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {topology,inspect,flatten} from './topology.js';
import {signedVolume} from './cad.js';

const identity=new T.Matrix4();
const directions=[[1,.271,.419],[.317,1,.613],[.531,.719,1]].map(p=>new T.Vector3(...p).normalize());
// A bounded, triangulated body query. Contacts count as conflicts; this is not
// exact CAD clearance or a certificate for open/self-intersecting geometry.
export function collisionBody(vertices){
 const t=topology(vertices),stats=inspect(t),g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(flatten(t),3));
 try{
  g.computeBoundingBox();const tree=new MeshBVH(g,{indirect:true,maxLeafTris:8}),adj=Array.from({length:t.faces.length},()=>[]);
  for(const e of t.edges)if(e.faces.length===2){const [a,b]=e.faces;adj[a].push(b);adj[b].push(a)}
  const visited=new Uint8Array(t.faces.length),samples=[];let positive=true;
  for(let i=0;i<t.faces.length;i++){if(visited[i])continue;const q=[i];visited[i]=1;
   for(let j=0;j<q.length;j++)for(const n of adj[q[j]])if(!visited[n]){visited[n]=1;q.push(n)}
   samples.push(new T.Vector3(...t.points[t.faces[i][0]]));if(signedVolume(flatten({...t,faces:q.map(j=>t.faces[j])}))<=0)positive=false;
  }
  return {g,tree,bounds:g.boundingBox, samples,solid:positive&&!stats.boundary&&!stats.nonmanifold&&!stats.winding&&!stats.duplicate&&!stats.degenerate};
 }catch(e){g.dispose();throw e}
}
function inside(point,body,budget){
 if(!body.bounds.containsPoint(point))return false;
 const votes=[];
 for(const dir of directions){
  if(--budget.rays<0)return null;
  const hits=body.tree.raycast(new T.Ray(point,dir),T.DoubleSide).sort((a,b)=>a.distance-b.distance);
  let count=0,last=-Infinity;
  for(const h of hits){if(h.distance<1e-7)return null;if(h.distance-last>1e-7){count++;last=h.distance}}
  votes.push(count%2===1);
 }
 return votes.every(x=>x===votes[0])?votes[0]:null;
}
export function collisionPair(a,b,budget={pairs:600000,rays:8192}){
 if(!a.bounds.intersectsBox(b.bounds))return 'clear';
 let result='clear';
 a.tree.bvhcast(b.tree,identity,{intersectsTriangles:(x,y)=>{
  if(--budget.pairs<0){result='unknown';return true}
  if(x.intersectsTriangle(y)){result='contact';return true}return false;
 }});
 if(result!=='clear')return result;
 if(!a.solid||!b.solid)return 'unknown';
 let ambiguous=false;
 for(const [source,target] of [[a,b],[b,a]])for(const p of source.samples){
  const hit=inside(p,target,budget);if(hit===true)return 'contained';if(hit===null)ambiguous=true;
 }
 return ambiguous?'unknown':'clear';
}
export function collisionReport(vertices,others,{maxPairs=600000}={}){
 if(!Array.isArray(others)||others.length>32||vertices.length+others.reduce((n,o)=>n+(o.vertices?.length||0),0)>810000||!Number.isInteger(maxPairs)||maxPairs<1||maxPairs>600000)throw Error('Kollisionsbudget überschritten (32 Vergleichskörper / 90 000 Dreiecke)');
 const a=collisionBody(vertices),budget={pairs:maxPairs,rays:8192};
 try{return others.map(o=>{const b=collisionBody(o.vertices);try{return {id:o.id,state:collisionPair(a,b,budget)}}finally{b.g.dispose()}})}finally{a.g.dispose()}
}
