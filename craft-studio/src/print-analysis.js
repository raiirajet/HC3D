import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {flatten} from './topology.js';
import {signedVolume} from './cad.js';
// Approximate thickness at up to 512 inward normal rays. No minimum-wall certification.
export function fabricationMetrics(t,{minWall=1,overhang=45}={}){
 if(!Number.isFinite(minWall)||minWall<.05||minWall>100||!Number.isFinite(overhang)||overhang<10||overhang>85)throw Error('Ungültige Druckgrenzwerte');
 const faceAdj=Array.from({length:t.faces.length},()=>[]),incident=Array.from({length:t.points.length},()=>[]),links=Array.from({length:t.points.length},()=>[]);
 t.faces.forEach((f,i)=>f.forEach(v=>incident[v].push(i)));
 for(const e of t.edges){if(e.faces.length===2){const [a,b]=e.faces;faceAdj[a].push(b);faceAdj[b].push(a);links[e.a].push([a,b]);links[e.b].push([a,b])}}
 let vertexNonmanifold=0;for(let i=0;i<incident.length;i++){const f=incident[i];if(!f.length)continue;const adj=new Map();for(const [a,b] of links[i]){if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);adj.get(a).push(b);adj.get(b).push(a)}const seen=new Set([f[0]]),queue=[f[0]];for(let j=0;j<queue.length;j++)for(const n of adj.get(queue[j])||[])if(!seen.has(n)){seen.add(n);queue.push(n)}if(seen.size!==f.length)vertexNonmanifold++}
 const visited=new Uint8Array(t.faces.length),components=[];for(let i=0;i<t.faces.length;i++){if(visited[i])continue;const queue=[i];visited[i]=1;for(let j=0;j<queue.length;j++)for(const n of faceAdj[queue[j]])if(!visited[n]){visited[n]=1;queue.push(n)}const vol=signedVolume(flatten({points:t.points,faces:queue.map(j=>t.faces[j])}))*1e9;components.push({faces:queue.length,volume:vol})}
 const floor=t.points.reduce((m,p)=>Math.min(m,p[1]),Infinity),threshold=Math.sin(overhang*Math.PI/180);let overhangArea=0,totalArea=0;
 const positions=flatten(t),g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3));const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),center=new T.Vector3(),ray=new T.Ray();let minThickness=Infinity,thin=0,measured=0,missed=0;
 try{const tree=new MeshBVH(g,{indirect:true,maxLeafTris:8}),step=Math.max(1,Math.ceil(t.faces.length/512));for(let i=0;i<t.faces.length;i++){const face=t.faces[i];a.fromArray(t.points[face[0]]);b.fromArray(t.points[face[1]]);c.fromArray(t.points[face[2]]);n.subVectors(b,a).cross(c.clone().sub(a));const area=n.length()*.5;totalArea+=area;n.normalize();
 if(-n.y>threshold&&Math.max(a.y,b.y,c.y)>floor+1e-5)overhangArea+=area;
 if(i%step)continue;
 center.copy(a).add(b).add(c).multiplyScalar(1/3);ray.set(center.clone().addScaledVector(n,-1e-6),n.clone().negate());const hit=tree.raycastFirst(ray,T.DoubleSide,1e-6,20000);if(!hit||hit.face.normal.dot(n)>-.01){missed++;continue}const mm=(hit.distance+1e-6)*1000;measured++;minThickness=Math.min(minThickness,mm);if(mm<minWall)thin++}}
 finally{g.dispose()}
 return {shells:components.length,negativeShells:components.filter(c=>c.volume<=0).length,vertexNonmanifold,overhangArea:overhangArea*1e6,overhangPercent:totalArea?100*overhangArea/totalArea:0,minThickness:Number.isFinite(minThickness)?minThickness:null,thinSamples:thin,measured,missed,minWall,overhang};
}
