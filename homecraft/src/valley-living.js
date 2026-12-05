// RC179–182: shared planner geometry for the live furniture editor.
import {snap,rooms,contains,polygonInside,smartFurniturePlacement,furniturePlacementReport,walkTarget,footprint,stairLinks,voidState} from './core.js';
import {rotatedPoint} from './valley-house.js';
export function livePlanPoint(b,x,z){const a=rotatedPoint(x-b.transform.x,z-b.transform.z,(360-b.transform.rotation)%360);return {x:a.x+b.design.origin.x,y:a.z+b.design.origin.z}}
export function liveWorldPoint(b,x,y){const a=rotatedPoint(x-b.design.origin.x,y-b.design.origin.z,b.transform.rotation);return {x:a.x+b.transform.x,z:a.z+b.transform.z}}
export function furnitureAxes(b,o){const a=(o.rotation||0)*Math.PI/180,s=o.mirrorY?-1:1,f=rotatedPoint(-Math.sin(a)*s,Math.cos(a)*s,b.transform.rotation),right=rotatedPoint(Math.cos(a)*(o.mirrorX?-1:1),Math.sin(a)*(o.mirrorX?-1:1),b.transform.rotation);return {fx:f.x,fz:f.z,rx:right.x,rz:right.z,yaw:Math.atan2(f.x,f.z)}}
export function playerOverlapsFurniture(b,l,o,state){if(!state||state.level!==l.id)return false;const q=livePlanPoint(b,state.x,state.z),a=o.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=q.x-o.x,y=q.y-o.y,base=l.z+(o.elevation||0);return o.kind!=='rug'&&o.height>=.12&&base<state.height+1.65&&base+o.height>state.height+.05&&Math.abs(x*c+y*s)<o.width/2+.18&&Math.abs(-x*s+y*c)<o.depth/2+.18}
export function livePlacement(save,levelId,o,point,{magnet=true,previous=null,player=null}={}){
 const p=save.building.design.source,l=p.levels.find(q=>q.id===levelId);if(!l||!o||o.locked||o.hidden)throw Error('Möbel oder Geschoss nicht verfügbar.');
 const raw=snap(point,p.grid),hit=magnet?smartFurniturePlacement(l,p,o,raw,.2,{wallSnap:true,wallThreshold:.25,previous}):{point:raw,rotation:o.rotation,guides:[]};
 const candidate={...o,...hit.point,rotation:hit.rotation},room=rooms(l).find(r=>contains(r.points,candidate)),report=furniturePlacementReport(l,candidate,{room,requireRoom:true});
 if((!room||!polygonInside(room.points,footprint(candidate)))&&!report.issues.some(q=>q.code==='room'))report.issues.push({code:'room',severity:'error',message:'Möbel muss vollständig in einem Raum stehen.'});
 if(playerOverlapsFurniture(save.building,l,candidate,player))report.issues.push({code:'player',severity:'error',message:'Spielfigur steht auf dieser Fläche.'});
 report.ok=!report.issues.some(q=>q.severity==='error');return {candidate,hit,report};
}
export function interactionAccess(w,o,kind){
 const l=w.p.levels.find(q=>q.id===w.state.level);if(!l)return null;
 const p=liveWorldPoint(w.b,o.x,o.y),a=furnitureAxes(w.b,o),d=o.depth/2+.32;
 const positions=[{x:p.x+a.fx*d,z:p.z+a.fz*d}];
 if(['bed','single','bunk','shower','bath'].includes(kind))for(const s of [-1,1])positions.push({x:p.x+a.rx*s*(o.width/2+.32),z:p.z+a.rz*s*(o.width/2+.32)});
 const from=livePlanPoint(w.b,w.state.x,w.state.z);
 // The occupied target is ignored only while checking access to its edge.
 // All other objects, walls, and voids continue to block.
 const draft={...w.p,levels:w.p.levels.map(q=>q.id===l.id?{...q,objects:q.objects.filter(x=>x.id!==o.id)}:q)};
 return positions.filter(pos=>{
  if(Math.hypot(pos.x-w.state.x,pos.z-w.state.z)>2.1)return false;
  const q=livePlanPoint(w.b,pos.x,pos.z);if(!rooms(l).some(r=>contains(r.points,q)))return false;
  if(!walkTarget(w.p,l.id,{...q,height:l.z},q,w.cache))return false;
  const n=Math.max(1,Math.ceil(Math.hypot(q.x-from.x,q.y-from.y)/.07));
  for(let i=1;i<=n;i++){const t=i/n,at={x:from.x+(q.x-from.x)*t,y:from.y+(q.y-from.y)*t};if(!walkTarget(draft,l.id,{...at,height:l.z},at,w.cache))return false}
  return true;
 }).sort((a,b)=>Math.hypot(a.x-w.state.x,a.z-w.state.z)-Math.hypot(b.x-w.state.x,b.z-w.state.z))[0]||null;
}
export function doorStateEntries(p){return (p?.levels||[]).flatMap(l=>l.walls.flatMap(w=>w.openings.filter(o=>o.type==='door').map(o=>({levelId:l.id,wallId:w.id,id:o.id,open:!!o.open}))))}
export function validDoorStates(p,entries=[]){if(!Array.isArray(entries)||entries.length>5000)throw Error('Ungültiger Türzustand');const known=new Map(doorStateEntries(p).map(o=>[JSON.stringify([o.levelId,o.wallId,o.id]),o]));const seen=new Set(),out=[];for(const a of entries){if(!a||typeof a.open!=='boolean'||![a.levelId,a.wallId,a.id].every(x=>typeof x==='string'))throw Error('Ungültiger Türzustand');const key=JSON.stringify([a.levelId,a.wallId,a.id]);if(seen.has(key))throw Error('Doppelter Türzustand');seen.add(key);if(known.has(key))out.push({...known.get(key),open:a.open})}return out}
export function restoreDoorStates(p,entries){for(const a of validDoorStates(p,entries)){const o=p.levels.find(l=>l.id===a.levelId).walls.find(w=>w.id===a.wallId).openings.find(o=>o.id===a.id);o.open=a.open}}
export function doorSweepOccupied(l,w,o,q){if(o.style==='sliding'||o.style==='garage')return false;const len=Math.hypot(w.b.x-w.a.x,w.b.y-w.a.y),ux=(w.b.x-w.a.x)/len,uy=(w.b.y-w.a.y)/len,x=(q.x-w.a.x)*ux+(q.y-w.a.y)*uy,y=-(q.x-w.a.x)*uy+(q.y-w.a.y)*ux,side=o.swing==='out'?-1:1,n=o.style==='double'?2:1;for(let i=0;i<n;i++){const right=n===2?i===1:o.hinge==='right',hinge=o.t+(right?1:-1)*o.width/2,u=(x-hinge)*(right?-1:1),v=y*side;if(u>=-.16&&v>=-.16&&Math.hypot(u,v)<o.width/n+.16)return true}return false}
