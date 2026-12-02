import {photoFor} from './photo-materials.js';
import {finish,landscapeFinish,contains} from './core.js';

// Rendering-only defaults: saved material IDs and explicit room scales stay intact.
export const meadowId='grass';
export function surfaceSpec(id,scale,rotation=0,color){
 const m=finish(id);
 const period=Math.max(.05,scale??(photoFor(m.id)?.meters??(m.pattern==='grass'?2.4:m.pattern==='gravel'?1:1)));
 return {material:/^#[0-9a-f]{6}$/i.test(color||'')?{...m,color,photoDisabled:color.toLowerCase()!==m.color.toLowerCase()}:m,period,rotation:Number.isFinite(rotation)?rotation:0};
}
export function landscapeSpec(kind,color){return surfaceSpec(kind==='grass'?meadowId:landscapeFinish(kind),undefined,0,color)}
export function planPatternTransform(spec,origin,zoom){
 return {size:spec.period*zoom,transform:'translate('+origin.x+' '+origin.y+') rotate('+(-spec.rotation)+')'};
}
export function latestProject(projects){return projects.reduce((latest,p)=>!latest||(p.updated||0)>(latest.updated||0)?p:latest,null)}
export function meadowSurface(point,parcel,areas,blocked){
 if(blocked.some(poly=>contains(poly,point)))return null;
 for(let i=areas.length-1;i>=0;i--)if(contains(areas[i].points,point))return areas[i].kind==='grass'?areas[i]:null;
 return parcel&&contains(parcel.points,point)?parcel:null;
}
