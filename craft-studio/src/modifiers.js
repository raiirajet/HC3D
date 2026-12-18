import * as T from 'three';
import {triangleVertices,mirrored} from './cad.js';
import {topology,subdivide,flatten} from './topology.js';
export const MODIFIER_TYPES=['subdivision','twist','taper','array','mirror'];
export const defaults={subdivision:{levels:1},twist:{degrees:45},taper:{factor:.7},array:{count:2,axis:0,spacing:1.2},mirror:{axis:0,offset:1}};
const range=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
export function validateModifiers(mods=[]){
 if(!Array.isArray(mods)||mods.length>6)throw Error('Maximal sechs Modifikatoren');
 for(const m of mods){
 if(!m||!MODIFIER_TYPES.includes(m.type)||typeof m.enabled!=='boolean')throw Error('Ungültiger Modifikator');
 if(m.type==='subdivision'&&(!Number.isInteger(m.levels)||!range(m.levels,1,2)))throw Error('Unterteilung: 1–2');
 if(m.type==='twist'&&!range(m.degrees,-180,180))throw Error('Verdrehung: ±180°');
 if(m.type==='taper'&&!range(m.factor,.15,3))throw Error('Verjüngung: Faktor 0.15–3');
 if(m.type==='array'&&(!Number.isInteger(m.count)||!range(m.count,2,8)||![0,1,2].includes(m.axis)||!range(m.spacing,.001,100)))throw Error('Ungültige Reihe');
 if(m.type==='mirror'&&(![0,1,2].includes(m.axis)||!range(m.offset,-100,100)))throw Error('Ungültige Spiegelung');
 }return mods
}
export function evaluateModifiers(vertices,mods=[]){
 validateModifiers(mods);let v=vertices.slice();
 for(const m of mods){if(!m.enabled)continue;const count=v.length/3;
 if(m.type==='subdivision'){if(count*4**m.levels>90000)throw Error('Modifikator überschreitet Geometrie-Limit');for(let i=0;i<m.levels;i++)v=subdivide(topology(v))}
 else if(m.type==='array'||m.type==='mirror'){const times=m.type==='array'?m.count:2;if(count*times>90000)throw Error('Modifikator überschreitet Geometrie-Limit');if(m.type==='mirror')v=v.concat(mirrored(v,m.axis,m.offset));else{const base=v.slice();for(let i=1;i<times;i++)for(let j=0;j<base.length;j++)v.push(base[j]+(j%3===m.axis?m.spacing*i:0))}}
 else{let lo=Infinity,hi=-Infinity;for(let i=1;i<v.length;i+=3){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i])}if(hi-lo<1e-8)throw Error('Deformation benötigt Höhe');for(let i=0;i<v.length;i+=3){const t=(v[i+1]-lo)/(hi-lo),x=v[i],z=v[i+2];if(m.type==='twist'){const angle=(t-.5)*m.degrees*Math.PI/180;v[i]=x*Math.cos(angle)-z*Math.sin(angle);v[i+2]=x*Math.sin(angle)+z*Math.cos(angle)}else{const scale=1+(m.factor-1)*t;v[i]*=scale;v[i+2]*=scale}}}
 if(!v.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000))throw Error('Modifikator ausserhalb Arbeitsbereich');
 }return v;
}
export function modifiedGeometry(base,stack){if(!stack?.some(m=>m.enabled))return base;try{const vertices=evaluateModifiers(triangleVertices(base),stack),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();return g}finally{base.dispose()}}
