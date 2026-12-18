import {topology,selection,moveElements,symmetricFace,subdivide,bevelConvex} from './topology.js';
export const MAX_FEATURES=12;
export function topologySignature(t){let h=2166136261;for(const f of t.faces)for(const x of f){h^=x;h=Math.imul(h,16777619)}return t.points.length+':'+t.faces.length+':'+(h>>>0).toString(16)}
export function validFeature(f){
 if(!f||!['move','extrude','inset','insetDistance','subdivide','bevel'].includes(f.type))return false;
 if(f.anchor!==undefined&&(typeof f.anchor!=='string'||!/^\d+:\d+:[a-f0-9]+$/.test(f.anchor)))return false;
 if(f.type==='subdivide')return true;
 if(f.single!==undefined&&typeof f.single!=='boolean')return false;
 if(f.axis!==undefined&&![-1,0,1,2].includes(f.axis))return false;
 if(!Number.isInteger(f.index)||f.index<0||f.index>90000)return false;
 if(f.type==='move')return ['vertex','edge','face'].includes(f.kind)&&Array.isArray(f.delta)&&f.delta.length===3&&f.delta.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1000)&&[-1,0,1,2].includes(f.axis);
 return typeof f.amount==='number'&&Number.isFinite(f.amount)&&(f.type==='inset'?f.amount>0&&f.amount<.95:Math.abs(f.amount)>1e-6&&Math.abs(f.amount)<=1000)&&(f.type!=='bevel'||(f.amount>0&&[1,3,5].includes(f.segments)));
}
export function replay(base,features){
 if(!Array.isArray(features)||features.length>MAX_FEATURES||!features.every(validFeature))throw Error('Ungültiger Bearbeitungsverlauf');
 let v=base;for(const f of features){const t=topology(v);if(f.anchor&&topologySignature(t)!==f.anchor)throw Error('Topologiereferenz hat sich geändert. Schritt muss neu gewählt werden.');switch(f.type){
 case 'move':{const ids=selection(t,f.kind,f.index);if(!ids.length)throw Error('Referenzelement fehlt');v=moveElements(t,ids,f.delta,f.axis);break}
 case 'extrude':case 'inset':case 'insetDistance':v=symmetricFace(t,f.index,f.type,f.amount,f.axis??-1,f.single??false);break;
 case 'subdivide':v=subdivide(t);break;
 case 'bevel':v=bevelConvex(t,f.index,f.amount,f.segments);break;
 }}return v;
}
