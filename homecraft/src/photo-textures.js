import * as T from 'three';
import {photoForSurface,photoPath} from './photo-materials.js';
// Share the decoded image across transforms, then upload it at its final size.
const sources = new Map();
function cloneMap(asset, channel, quality, repeat, rotation, repeatY = repeat) {
 const url = photoPath(asset, channel, quality);
 let entry = sources.get(url);
 if (!entry) {
  const image = new Image();
  entry = {source: new T.Source(image), users: new Set(), loaded: false};
  sources.set(url, entry);
  image.onload = () => {
   entry.loaded = true;
   for (const texture of entry.users) texture.needsUpdate = true;
  };
  image.onerror = () => console.error('Lokale Fototextur fehlt: ' + url);
  image.src = url;
 }
 const texture = new T.Texture();
 texture.source = entry.source;
 texture.colorSpace = channel === 'color' ? T.SRGBColorSpace : T.NoColorSpace;
 texture.wrapS = texture.wrapT = T.RepeatWrapping;
 texture.repeat.set(repeat, repeatY);
 texture.rotation = rotation;
 texture.anisotropy = quality === 'high' ? 8 : 4;
 if (entry.loaded) texture.needsUpdate = true;
 entry.users.add(texture);
 texture.addEventListener('dispose', () => {
  entry.users.delete(texture);
  if (!entry.users.size && sources.get(url) === entry) sources.delete(url);
 });
 return texture;
}
export function photoMaps(m,quality='standard',repeat=1,rotation=0,repeatY=repeat){
 // Geometry-only Node consumers have no image decoder; use the established procedural renderer.
 const spec=photoForSurface(m);if(!spec||typeof globalThis.Image!=='function'||typeof globalThis.document?.createElement!=='function')return null;
 const map=cloneMap(spec.asset,'color',quality,repeat,rotation,repeatY);
 return quality==='low'?{map}:{map,normalMap:cloneMap(spec.asset,'normal',quality,repeat,rotation,repeatY),roughnessMap:cloneMap(spec.asset,'rough',quality,repeat,rotation,repeatY)};
}
