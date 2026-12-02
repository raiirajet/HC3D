import {photoForSurface,photoPath} from './photo-materials.js';
import {materialCanvases} from './graphics.js';
import {planPatternTransform} from './planner-surfaces.js';
const images=new Map();
function imageFor(m){const photo=photoForSurface(m);if(photo)return photoPath(photo.asset);
 const key=[m.id,m.color,m.pattern].join(':');
 if(images.has(key)){const v=images.get(key);images.delete(key);images.set(key,v);return v}
 const v=materialCanvases(m,256).color.toDataURL('image/png');
 images.set(key,v);while(images.size>24)images.delete(images.keys().next().value);return v;
}
export function planPatterns(origin,zoom,prefix='plan'){
 const entries=new Map();
 return {fill(spec){
  const key=JSON.stringify(spec),old=entries.get(key);if(old)return 'url(#'+old.id+')';
  const id=prefix+'Material'+entries.size,{size,transform}=planPatternTransform(spec,origin,zoom);
  entries.set(key,{id,markup:'<pattern id="'+id+'" patternUnits="userSpaceOnUse" width="'+size+'" height="'+size+'" patternTransform="'+transform+'"><image href="'+imageFor(spec.material)+'" width="'+size+'" height="'+size+'" preserveAspectRatio="none"/></pattern>'});
  return 'url(#'+id+')';
 },defs(){return '<defs>'+[...entries.values()].map(e=>e.markup).join('')+'</defs>'}};
}
