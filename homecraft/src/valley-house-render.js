import * as T from 'three';
import {build,poseDoorLeaf} from './scene.js';
import {disposeMaterial} from './graphics.js';
import {nearestInteriorLights} from './environment/architectureV18.js';
export function disposeHouse(root){if(!root)return;const geometries=new Set(),materials=new Set();root.traverse(o=>{o.userData.disposeRig?.();o.userData.disposed=true;if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[]))materials.add(m)});geometries.forEach(g=>g.dispose());materials.forEach(disposeMaterial);root.removeFromParent()}
const houseParts=new WeakMap();
const doorKey=(levelId,wallId,openingId)=>JSON.stringify([levelId,wallId,openingId]);

export function makeHouseMesh(d,{source=d.source,quality='medium',playable=false}={}){
 // The same plan, room finishes, wall materials and slab face groups are used in both modes.
 const p={...source,graphics:{...source.graphics,quality:quality==='medium'?'standard':quality,contact:playable&&quality!=='low'}};
 const g=build(p,p.levels[0].id,true,false,{electric:false,water:false,hot:false,drain:false,heat:false,vent:false});
 const pivot=new T.Group();pivot.userData.architectureVersion=18;
 g.position.set(-d.origin.x,0,-d.origin.z);
 pivot.add(g);
 const doors=new Map(),lights=[],pool=[];
 pivot.traverse(o=>{
   if(o.isLight)o.visible=false;
   if(!playable||!o.userData.door)return;
   const {levelId,wallId,openingId}=o.userData;
   const key=doorKey(levelId,wallId,openingId);
   if(!doors.has(key))doors.set(key,[]);
   doors.get(key).push(o);
 });
 if(playable){
   // Logical lamp positions are authoritative even when a catalog model has no PointLight child.
   for(const l of p.levels)for(const o of l.objects){if(o.hidden||o.on===false||!['lamp','ceilinglamp','pendant'].includes(o.kind))continue;const floor=o.kind==='lamp';lights.push({id:l.id+':'+o.id,levelId:l.id,x:o.x-d.origin.x,y:l.z+(o.elevation||0)+(floor?o.height*.8:.02),z:o.y-d.origin.z,intensity:floor?8:10,distance:floor?4:5})}
   for(let i=0;i<3;i++){const lamp=new T.PointLight(0xffdfaa,0,4,2);lamp.visible=false;lamp.castShadow=false;pool.push(lamp);pivot.add(lamp)}
   const levels=new Map(g.children.filter(o=>o.userData.levelId).map(o=>[
     o.userData.levelId,
     {group:o,ceilings:o.children.filter(child=>child.userData.roomCeiling)}
   ]));
   houseParts.set(pivot,{levels,doors,lights,pool,doorMotions:new Map(),roof:g.children.filter(o=>o.userData.houseRoof)});
 }
 return pivot;
}

export function showHouseLevel(root,activeId){
 const parts=houseParts.get(root);if(!parts)return;const {levels,roof}=parts;
 const active=levels.get(activeId);
 for(const {group,ceilings} of levels.values()){
   group.visible=!active||group===active.group||group.position.y<active.group.position.y;
   for(const ceiling of ceilings)ceiling.visible=group!==active?.group;
 }
 for(const part of roof)part.visible=!active;
}

export function updateHouseLights(root,position,levelId,quality='medium'){const parts=houseParts.get(root);if(!parts)return 0;const cap=quality==='low'?0:quality==='medium'?2:3,key=JSON.stringify([levelId,cap,Math.round((position?.x||0)*2),Math.round((position?.z||0)*2),Math.round((position?.height||0)*2),root.position.x,root.position.z,root.rotation.y]);if(parts.lightKey===key)return root.userData.interiorLights||0;parts.lightKey=key;root.updateWorldMatrix(true,false);const coords=parts.lights.map(l=>{const p=root.localToWorld(new T.Vector3(l.x,l.y,l.z));return {...l,x:p.x,y:p.y,z:p.z}}),active=nearestInteriorLights(coords,position,levelId,cap);for(let i=0;i<parts.pool.length;i++){const lamp=parts.pool[i],l=parts.lights.find(x=>x.id===active[i]);lamp.visible=!!l;lamp.intensity=l?.intensity||0;if(l){lamp.position.set(l.x,l.y,l.z);lamp.distance=l.distance}}root.userData.interiorLights=active.length;root.userData.interiorLightCandidates=parts.lights.length;return active.length}

export function updateHouseDoor(root,{levelId,wallId,opening},{animate=false}={}){
 const parts=houseParts.get(root),leaves=parts?.doors.get(doorKey(levelId,wallId,opening.id))||[];
 for(const leaf of leaves){const from=leaf.position.clone(),yaw=leaf.rotation.y;poseDoorLeaf(leaf,opening);if(!animate){parts.doorMotions.delete(leaf);continue}const to=leaf.position.clone(),endYaw=leaf.rotation.y;leaf.position.copy(from);leaf.rotation.y=yaw;parts.doorMotions.set(leaf,{from,to,yaw,endYaw,elapsed:0})}
}
export function tickHouseDoors(root,dt){const parts=houseParts.get(root);if(!parts)return 0;for(const [leaf,m] of parts.doorMotions){m.elapsed=Math.min(.30,m.elapsed+Math.max(0,Math.min(.1,dt)));const x=m.elapsed/.30,t=x*x*(3-2*x);leaf.position.lerpVectors(m.from,m.to,t);leaf.rotation.y=m.yaw+(m.endYaw-m.yaw)*t;if(x>=1)parts.doorMotions.delete(leaf)}return parts.doorMotions.size}
export function moveHouse(root,t){root.position.set(t.x,.015,t.z);root.rotation.y=-t.rotation*Math.PI/180;root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z}}
export function ghostHouse(root,valid){root.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material||[])){m.transparent=true;m.opacity=.55;m.depthWrite=false;if(!m.userData.valleyOriginal)m.userData.valleyOriginal=m.color?.clone();if(m.color&&m.userData.valleyOriginal){m.color.copy(m.userData.valleyOriginal);m.color.lerp(new T.Color(valid?0x4eb780:0xf66b66),.28)}}})}
