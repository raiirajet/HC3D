import * as T from 'three';
import {MATERIALS,MATERIAL_PROFILES,profileKey,createMapBytes,PBR_VERSION} from './pbr-spec.js';
export {MATERIALS,MATERIAL_PROFILES,PBR_VERSION} from './pbr-spec.js';
// Bounded CPU/source cache. Every consumer gets its own transform-safe texture clone.
// Three.js shares uploads for matching source/sampler parameters; disposing one clone
// never disposes another material's texture. Cached templates are never attached.
const cache=new Map(),LIMIT=16*1024*1024;let bytes=0;
function texture(data,size,srgb){const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
function source(kind,size){const key=kind+':'+size;if(cache.has(key)){const e=cache.get(key);cache.delete(key);cache.set(key,e);return e}
 const b=createMapBytes(kind,size),entry={base:texture(b.base,size,true),normal:texture(b.normal,size,false),orm:texture(b.orm,size,false),bytes:3*size*size*4};cache.set(key,entry);bytes+=entry.bytes;
 while(bytes>LIMIT&&cache.size>1){const k=cache.keys().next().value,e=cache.get(k);cache.delete(k);bytes-=e.bytes;for(const t of [e.base,e.normal,e.orm])t.dispose()}
 return entry;
}
export function pbrMaps(kind,{quality='medium',size,repeatX=1,repeatY=repeatX,rotation=0,anisotropy}={}){
 const q=MATERIAL_PROFILES[profileKey(quality)],e=source(kind,size??q.size),clone=t=>{const x=t.clone();x.repeat.set(repeatX,repeatY);x.rotation=rotation;x.anisotropy=Math.min(8,Math.max(1,anisotropy??q.anisotropy));x.needsUpdate=true;return x};
 return {map:clone(e.base),normalMap:clone(e.normal),roughnessMap:clone(e.orm)};
}
export function pbrCacheStats(){return {entries:cache.size,sourceBytes:bytes,limit:LIMIT}}
export function clearPbrCache(){for(const e of cache.values())for(const t of [e.base,e.normal,e.orm])t.dispose();cache.clear();bytes=0}
const slots=['map','normalMap','roughnessMap','metalnessMap','aoMap'];
export function applyPBR(m,kind,{quality='medium',repeat=1,repeatX=repeat,repeatY=repeat,rotation=0,wet=false,preserveMap=false,ao=false}={}){
 if(!m?.isMeshStandardMaterial||!MATERIALS[kind])return m;
 const d=MATERIALS[kind],q=MATERIAL_PROFILES[profileKey(quality)],old=m.userData.v16Owned||[],maps=pbrMaps(kind,{quality,repeatX,repeatY,rotation}),owned=[];
 if(!preserveMap){m.map=maps.map;owned.push(maps.map)}else maps.map.dispose();
 m.normalMap=q.detail?maps.normalMap:null;if(q.detail)owned.push(maps.normalMap);else maps.normalMap.dispose();
 m.normalScale.set(d.normal,d.normal);m.roughnessMap=q.detail?maps.roughnessMap:null;m.metalnessMap=q.detail?maps.roughnessMap:null;m.aoMap=q.detail&&ao?maps.roughnessMap:null;m.aoMapIntensity=.55;
 if(q.detail)owned.push(maps.roughnessMap);else maps.roughnessMap.dispose();
 m.roughness=q.detail?1:d.roughness;m.metalness=q.detail?(d.metallic>0?1:0):d.metallic;
 if(m.isMeshPhysicalMaterial){m.clearcoat=kind==='paintedMetal'?d.clearcoat:0;m.clearcoatRoughness=.22;m.transmission=0;}
 m.userData.v16={kind,quality:profileKey(quality),wet:false,detail:q.detail};m.userData.v16Owned=owned;for(const t of new Set(old))if(!owned.includes(t))t.dispose();
 setPbrWet(m,wet);m.needsUpdate=true;return m;
}
export function setPbrWet(m,wet=false){const info=m.userData.v16,d=MATERIALS[info?.kind];if(!d)return;m.roughness=(info.detail?1:d.roughness)*(wet?d.wet:1);info.wet=!!wet;if(m.isMeshPhysicalMaterial&&info.kind==='paintedMetal')m.clearcoatRoughness=wet?.11:.22}
export function pbrMaterial(kind,{color,quality='medium',wet=false,repeat=1,...extra}={}){
 const d=MATERIALS[kind];if(!d)throw Error('Unknown PBR '+kind);const C=kind==='paintedMetal'?T.MeshPhysicalMaterial:T.MeshStandardMaterial;
 const m=new C({color:color??d.color,...extra});return applyPBR(m,kind,{quality,wet,repeat});
}
export function disposePbrMaterial(m){for(const t of new Set(slots.map(k=>m[k]).filter(Boolean)))t.dispose();m.dispose()}
export function rowanMaterialKind(name){
 const n=String(name||'').toLowerCase();
 if(/skin|eyelid|ear cartilage|concha/.test(n))return 'skin';
 if(/v13 hair|eyebrow|chestnut|hair highlight/.test(n))return 'hair';
 if(/\b(soles?|rubber)\b/.test(n))return 'rubber';
 if(/shoe-.* upper|\bleather\b/.test(n))return 'leather';
 if(/hardware|eyelets|zipper/.test(n))return null; // keep real exposed-metal glTF parameters
 if(/v14 |canvas|twill|knit|graphite|stitch/.test(n))return 'cloth';
 return null;
}
export function applyRowanPBR(model,quality='medium'){
 const seen=new Set(),previous=new Set(),retained=new Set();let count=0;
 model.traverse(o=>{for(const m of [].concat(o.material||[])){if(!m?.isMeshStandardMaterial||seen.has(m))continue;seen.add(m);const kind=rowanMaterialKind(m.name);if(!kind)continue;for(const k of slots)if(m[k])previous.add(m[k]);// Keep the garment-specific denim, cotton, sport and leather maps authored in the GLB.
  if(profileKey(quality)!=='low'&&m.normalMap&&m.roughnessMap){
   const q=MATERIAL_PROFILES[profileKey(quality)];for(const t of new Set([m.map,m.normalMap,m.roughnessMap,m.metalnessMap].filter(Boolean))){t.anisotropy=q.anisotropy;t.needsUpdate=true}
   m.normalScale.multiplyScalar(kind==='skin'?.75:.88);m.userData.rowanAuthoredSurface=true;m.needsUpdate=true;
  }else applyPBR(m,kind,{quality,preserveMap:true});count++}});
 model.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of slots)if(m[k])retained.add(m[k])});for(const t of previous)if(!retained.has(t))t.dispose();return count;
}
