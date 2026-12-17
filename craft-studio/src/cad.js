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
export function signedVolume(v){let vol=0;for(let i=0;i<v.length;i+=9){const [a,b,c,d,e,f,g,h,j]=v.slice(i,i+9);vol+=(a*(e*j-f*h)+b*(f*g-d*j)+c*(d*h-e*g))/6}return vol}
export function centerMesh(vertices){
 if(vertices.length<9||vertices.length%9||vertices.length>LIMIT*3||!vertices.every(Number.isFinite))throw Error('Leeres oder ungültiges Ergebnis');
 const box=new T.Box3(),v=new T.Vector3();for(let i=0;i<vertices.length;i+=3)box.expandByPoint(v.fromArray(vertices,i));const center=box.getCenter(v).toArray();
 return {p:center,vertices:vertices.map((x,i)=>x-center[i%3])};
}
function brush(vertices){
 if(vertices.length<9||vertices.length%9||vertices.length>LIMIT*3||!vertices.every(Number.isFinite))throw Error('Ungültiger CAD-Eingabekörper');
 if(Math.abs(signedVolume(vertices))<1e-10)throw Error('Körper ohne messbares Volumen');
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
 const b=new Brush(geometry);b.updateMatrixWorld(true);return b;
}
export function booleanMesh(a,b,op){
 const operation={union:ADDITION,subtract:SUBTRACTION,intersect:INTERSECTION}[op];if(operation===undefined)throw Error('Unbekannte CAD-Operation');
 const A=brush(a),B=brush(b);let result;
 try{const evaluator=new Evaluator();evaluator.attributes=['position','normal'];evaluator.useGroups=false;result=evaluator.evaluate(A,B,operation);result.updateMatrixWorld(true);const vertices=triangleVertices(result.geometry,result.matrixWorld);if(!vertices.length||Math.abs(signedVolume(vertices))<1e-10)throw Error('Kein Volumenkörper als Ergebnis. Originale bleiben erhalten.');return centerMesh(vertices)}
 finally{for(const x of [A,B,result])if(x){x.disposeCacheData?.();x.geometry.dispose();for(const m of [].concat(x.material||[]))m.dispose()}}
}
