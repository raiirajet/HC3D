import {validateKitchen,isKitchen} from './kitchen.js';
import {validateBathroom,isBathroom} from './bathroom.js';
// RC175–178: pure editing session; no project mutation during preview.
import {snap,smartFurniturePlacement,movedFurnitureCandidates,furnitureMoveReport,furniturePlacementReport,isPlacementFurniture,furnitureCollisionContext,contains} from './core.js';
export function canEditFurniture(o){return isPlacementFurniture(o)&&!o.locked&&!o.hidden}
export const normalizedAngle=a=>((a%360)+360)%360;
export function planDragPoint(o,anchor,point){if(!anchor||!point||![anchor.x,anchor.y,point.x,point.y].every(Number.isFinite))return null;return {x:o.x+(point.x-anchor.x),y:o.y+(point.y-anchor.y)}}
export function dragFurniture(l,p,o,items,anchor,point,{magnet=true,wallSnap=true,wallThreshold=.25,threshold=.2,previous=null}={}){
 const raw=planDragPoint(o,anchor,point);if(!raw||items.some(a=>!canEditFurniture(a)))return null;
 const grid=snap(raw,p.grid),hit=magnet?smartFurniturePlacement(l,p,o,grid,threshold,{wallSnap,wallThreshold,group:items,previous}):{point:grid,rotation:o.rotation,guides:[]};
 return {hit,candidates:movedFurnitureCandidates(o,items,hit),report:furnitureMoveReport(l,o,items,hit)};
}
export function furnitureTransform(l,o,patch){
 if(!canEditFurniture(o))throw Error('Objekt ist gesperrt oder nicht als Möbel bearbeitbar.');
 const q={...o,...Object.fromEntries(['x','y','rotation','elevation','width','depth','height'].filter(k=>Object.hasOwn(patch,k)).map(k=>[k,patch[k]]))};
 if(![q.x,q.y,q.rotation,q.elevation??0,q.width,q.depth,q.height].every(Number.isFinite)||Math.abs(q.x)>1000||Math.abs(q.y)>1000||Math.min(q.width,q.depth,q.height)<.03||Math.max(q.width,q.depth,q.height)>100||(q.elevation||0)<-10||(q.elevation||0)>50)throw Error('Ungültige Objektmasse oder Position.');
 q.rotation=normalizedAngle(q.rotation);if(isKitchen(q))validateKitchen(q);if(isBathroom(q))validateBathroom(q);
 const ctx=furnitureCollisionContext(l),oldRoom=ctx.roomList.find(r=>contains(r.points,o)),report=furniturePlacementReport(l,q,{context:ctx,requireRoom:!!oldRoom&&l.z>0});
 return {candidates:[q],report};
}
export function gesturePatch(o,kind,dx,dy,metresPerPixel=.01){
 if(kind==='rotate')return {rotation:normalizedAngle(o.rotation+Math.round(dx/4)*5)};
 if(kind==='height')return {elevation:Math.max(0,Math.min(50,Math.round(((o.elevation||0)-dy*metresPerPixel)*100)/100))};
 throw Error('Unbekannte 3D-Geste');
}
export function changedFurniturePose(a,b){return ['x','y','rotation','elevation','width','depth','height'].some(k=>Math.abs((a[k]||0)-(b[k]||0))>1e-7)}
