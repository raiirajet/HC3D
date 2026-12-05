import * as T from 'three';
import {photoForSurface,photoPath} from './photo-materials.js';
// One decoded image/Three Source per active map. Transform-safe clones share GPU storage.
const sources=new Map();
function cloneMap(asset,channel,quality,repeat,rotation,repeatY=repeat){
 const url=photoPath(asset,channel,quality);let entry=sources.get(url);
 if(!entry){
  const base=new T.Texture(),canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');ctx.fillStyle=channel==='normal'?'#8080ff':channel==='rough'?'#c8c8c8':'#b0a897';ctx.fillRect(0,0,1,1);
  base.image=canvas;base.colorSpace=channel==='color'?T.SRGBColorSpace:T.NoColorSpace;base.wrapS=base.wrapT=T.RepeatWrapping;base.minFilter=T.LinearMipmapLinearFilter;base.generateMipmaps=true;
  entry={base,users:new Set(),loaded:false};sources.set(url,entry);
  const image=new Image();image.onload=()=>{entry.loaded=true;base.image=image;for(const tex of entry.users)tex.needsUpdate=true};image.onerror=()=>{entry.error=true;console.error('Lokale Fototextur fehlt: '+url)};image.src=url;
 }
 const tex=entry.base.clone();tex.repeat.set(repeat,repeatY);tex.rotation=rotation;tex.anisotropy=quality==='high'?8:4;tex.needsUpdate=true;entry.users.add(tex);
 tex.addEventListener('dispose',()=>{entry.users.delete(tex);if(!entry.users.size&&sources.get(url)===entry){sources.delete(url);entry.base.dispose()}});
 return tex;
}
export function photoMaps(m,quality='standard',repeat=1,rotation=0,repeatY=repeat){
 // Geometry-only Node consumers have no image decoder; use the established procedural renderer.
 const spec=photoForSurface(m);if(!spec||typeof globalThis.Image!=='function'||typeof globalThis.document?.createElement!=='function')return null;
 const map=cloneMap(spec.asset,'color',quality,repeat,rotation,repeatY);
 return quality==='low'?{map}:{map,normalMap:cloneMap(spec.asset,'normal',quality,repeat,rotation,repeatY),roughnessMap:cloneMap(spec.asset,'rough',quality,repeat,rotation,repeatY)};
}
