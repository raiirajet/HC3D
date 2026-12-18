import {conformTriangles} from './mesh-conform.js';
import * as T from 'three';
import {Brush,Evaluator,ADDITION,SUBTRACTION,INTERSECTION} from 'three-bvh-csg';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const LIMIT=90000;
export function roundedBox(radius){if(!Number.isFinite(radius)||radius<=0||radius>.49)throw Error('Radius: 0 bis 0.49 der lokalen Würfeleinheit');return new RoundedBoxGeometry(1,1,1,3,radius)}
export function triangleVertices(geometry,matrix=new T.Matrix4(),limit=LIMIT){
 const pos=geometry.getAttribute('position'),idx=geometry.index;
 if(!pos)throw Error('Keine Geometrie');
 const start=geometry.drawRange.start,count=Math.min(geometry.drawRange.count,(idx?.count??pos.count)-start);
 if(!Number.isInteger(count)||count%3||count>limit)throw Error('Dreiecks- oder Geometriegrenze');
 const invert=matrix.determinant()<0,v=new T.Vector3(),out=[];
 for(let i=0;i<count;i+=3){for(const j of invert?[0,2,1]:[0,1,2]){const k=start+i+j;v.fromBufferAttribute(pos,idx?idx.getX(k):k).applyMatrix4(matrix);out.push(v.x,v.y,v.z)}}
 return out;
}
export function mirrored(vertices,axis,offset){
 if(![0,1,2].includes(axis)||!Number.isFinite(offset))throw Error('Ungültige Spiegelebene');
 const out=[];
 for(let i=0;i<vertices.length;i+=9)for(const j of [0,6,3])for(let k=0;k<3;k++){const n=vertices[i+j+k];out.push(k===axis?2*offset-n:n)}
 return out;
}
export function signedVolume(v){let vol=0,comp=0;const [x,y,z]=v;for(let i=0;i<v.length;i+=9){const a=v[i]-x,b=v[i+1]-y,c=v[i+2]-z,d=v[i+3]-x,e=v[i+4]-y,f=v[i+5]-z,g=v[i+6]-x,h=v[i+7]-y,j=v[i+8]-z;const term=(a*(e*j-f*h)+b*(f*g-d*j)+c*(d*h-e*g))/6-comp,next=vol+term;comp=(next-vol)-term;vol=next}return vol}
export function centerMesh(vertices){
 if(vertices.length<9||vertices.length%9||vertices.length>LIMIT*3||!vertices.every(Number.isFinite))throw Error('Leeres oder ungültiges Ergebnis');
 const box=new T.Box3(),v=new T.Vector3();for(let i=0;i<vertices.length;i+=3)box.expandByPoint(v.fromArray(vertices,i));const center=box.getCenter(v).toArray();
 return {p:center,vertices:vertices.map((x,i)=>x-center[i%3])};
}
// Reject obvious open and inconsistently wound shells before evaluation. The
// quantized edge check is conservative: triangle T-junctions can be rejected.
export function assertClosedInput(vertices){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<vertices.length;i++){const k=i%3;min[k]=Math.min(min[k],vertices[i]);max[k]=Math.max(max[k],vertices[i])}
 const tol=Math.max(1e-9,Math.max(...max.map((n,i)=>n-min[i]))*1e-6);
 const key=i=>[0,1,2].map(k=>Math.round((vertices[i+k]-min[k])/tol)).join(',');
 const edges=new Map();for(let i=0;i<vertices.length;i+=9){const keys=[key(i),key(i+3),key(i+6)];if(new Set(keys).size<3)continue;for(let j=0;j<3;j++){const a=keys[j],b=keys[(j+1)%3],forward=a<b,k=forward?a+'|'+b:b+'|'+a;const state=edges.get(k)||[0,0];state[forward?0:1]++;edges.set(k,state)}}
 if(!edges.size||[...edges.values()].some(e=>e[0]!==1||e[1]!==1))throw Error('Körper ist offen, nicht mannigfaltig oder hat T-Knoten. CAD abgebrochen.');
}
function brush(vertices){
 if(vertices.length<9||vertices.length%9||vertices.length>LIMIT*3||!vertices.every(Number.isFinite))throw Error('Ungültiger CAD-Eingabekörper');
 assertClosedInput(vertices);
 if(signedVolume(vertices)<=1e-10)throw Error('Körper ohne positives Volumen oder falsche Windung');
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
 const b=new Brush(geometry);b.updateMatrixWorld(true);return b;
}
export function booleanMesh(a,b,op){
 const operation={union:ADDITION,subtract:SUBTRACTION,intersect:INTERSECTION}[op];if(operation===undefined)throw Error('Unbekannte CAD-Operation');
 let A,B,result;
 try{A=brush(a);B=brush(b);const evaluator=new Evaluator();evaluator.attributes=['position','normal'];evaluator.useGroups=false;result=evaluator.evaluate(A,B,operation);result.updateMatrixWorld(true);let vertices=triangleVertices(result.geometry,result.matrixWorld);if(!vertices.length||signedVolume(vertices)<1e-10)throw Error('Kein Volumenkörper als Ergebnis. Originale bleiben erhalten.');try{assertClosedInput(vertices)}catch{vertices=conformTriangles(vertices);assertClosedInput(vertices)}return centerMesh(vertices)}
 finally{for(const x of [A,B,result])if(x){x.disposeCacheData?.();x.geometry.dispose();for(const m of [].concat(x.material||[]))m.dispose()}}
}

// Fold a bounded ordered selection; the caller commits only after every step succeeds.
export function booleanBatch(bodies,op){if(!Array.isArray(bodies)||bodies.length<2||bodies.length>8||bodies.reduce((s,b)=>s+(b?.length||0),0)>LIMIT*9)throw Error('Wähle 2–8 Körper im CAD-Budget');let a=bodies[0],r;for(const b of bodies.slice(1)){r=booleanMesh(a,b,op);a=r.vertices.map((x,i)=>x+r.p[i%3])}return r}
