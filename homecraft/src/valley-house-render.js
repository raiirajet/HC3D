import * as T from 'three';
import {build,poseDoorLeaf} from './scene.js';
import {disposeMaterial} from './graphics.js';
import {nearestInteriorLights} from './environment/architectureV18.js';
export function disposeHouse(root){if(!root)return;const geometries=new Set(),materials=new Set();root.traverse(o=>{o.userData.disposeRig?.();o.userData.disposed=true;if(o.geometry)geometries.add(o.geometry);for(const m of [].concat(o.material||[]))materials.add(m)});geometries.forEach(g=>g.dispose());materials.forEach(disposeMaterial);root.removeFromParent()}
const houseParts=new WeakMap();
const doorKey=(levelId,wallId,openingId)=>JSON.stringify([levelId,wallId,openingId]);

export function makeHouseMesh(d,{source=d.source,quality='medium',playable=false}={}){
 const p={...source,graphics:{...source.graphics,quality:quality==='medium'?'standard':quality,contact:false}};
 const g=build(p,p.levels[0].id,true,false,{electric:false,water:false,hot:false,drain:false,heat:false,vent:false});
 const pivot=new T.Group();pivot.userData.architectureVersion=18;
 g.position.set(-d.origin.x,0,-d.origin.z);
 pivot.add(g);
 const doors=new Map(),lights=[];
 pivot.traverse(o=>{
   if(o.isLight){o.visible=false;if(o.isPointLight){let owner=o.parent;while(owner&&!owner.userData.levelId)owner=owner.parent;lights.push({object:o,levelId:owner?.userData.levelId,id:String(lights.length),intensity:o.intensity})}}
   if(!playable||!o.userData.door)return;
   const {levelId,wallId,openingId}=o.userData;
   const key=doorKey(levelId,wallId,openingId);
   if(!doors.has(key))doors.set(key,[]);
   doors.get(key).push(o);
 });
 if(playable){
   const levels=new Map(g.children.filter(o=>o.userData.levelId).map(o=>[
     o.userData.levelId,
     {group:o,ceilings:o.children.filter(child=>child.userData.roomCeiling)}
   ]));
   houseParts.set(pivot,{levels,doors,lights,roof:g.children.filter(o=>o.userData.houseRoof)});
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

export function updateHouseLights(root,position,levelId,quality='medium'){const parts=houseParts.get(root);if(!parts)return 0;const cap=quality==='low'?0:quality==='medium'?2:3,key=JSON.stringify([levelId,cap,Math.round((position?.x||0)*2),Math.round((position?.z||0)*2),Math.round((position?.height||0)*2),root.position.x,root.position.z,root.rotation.y]);if(parts.lightKey===key)return root.userData.interiorLights||0;parts.lightKey=key;const coords=[];root.updateWorldMatrix(true,true);for(const l of parts.lights){const p=l.object.getWorldPosition(new T.Vector3());coords.push({id:l.id,levelId:l.levelId,x:p.x,y:p.y,z:p.z})}const active=new Set(nearestInteriorLights(coords,position,levelId,cap));for(const l of parts.lights){l.object.visible=active.has(l.id);l.object.intensity=Math.min(l.intensity,10);l.object.castShadow=false}root.userData.interiorLights=active.size;return active.size}

export function updateHouseDoor(root,{levelId,wallId,opening}){
 const leaves=houseParts.get(root)?.doors.get(doorKey(levelId,wallId,opening.id))||[];
 for(const leaf of leaves)poseDoorLeaf(leaf,opening);
}
export function moveHouse(root,t){root.position.set(t.x,.015,t.z);root.rotation.y=-t.rotation*Math.PI/180;root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(root);return {minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z}}
export function ghostHouse(root,valid){root.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material||[])){m.transparent=true;m.opacity=.55;m.depthWrite=false;if(!m.userData.valleyOriginal)m.userData.valleyOriginal=m.color?.clone();if(m.color&&m.userData.valleyOriginal){m.color.copy(m.userData.valleyOriginal);m.color.lerp(new T.Color(valid?0x4eb780:0xf66b66),.28)}}})}
