import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// Independent rigs. Epoch prevents completed stale reads from refilling cleared cache.
const cache=new Map(),pending=new Map(),LIMIT=18*1024*1024;let resident=0,epoch=0;
export function invalidateRowanBytes(url,expected){const b=cache.get(url);if(b&&(!expected||b===expected)){cache.delete(url);resident-=b.byteLength}}
export async function rowanBytes(url,fetcher=globalThis.fetch){
 if(cache.has(url)){const b=cache.get(url);cache.delete(url);cache.set(url,b);return b}
 if(pending.has(url))return pending.get(url);const generation=epoch;
 const promise=Promise.resolve().then(async()=>{const r=await fetcher(url);if(!r.ok)throw Error('GLB HTTP '+r.status);const b=await r.arrayBuffer();if(generation!==epoch||b.byteLength>LIMIT)return b;invalidateRowanBytes(url);while(resident+b.byteLength>LIMIT&&cache.size)invalidateRowanBytes(cache.keys().next().value);cache.set(url,b);resident+=b.byteLength;return b}).finally(()=>{if(pending.get(url)===promise)pending.delete(url)});pending.set(url,promise);return promise
}
export async function loadRowan(url){const b=await rowanBytes(url);try{return await new GLTFLoader().parseAsync(b,new URL('.',url).href)}catch(e){invalidateRowanBytes(url,b);throw e}}
export function rowanCacheStats(){return {bytes:resident,entries:cache.size,pending:pending.size,limit:LIMIT}}
export function clearRowanCache(){epoch++;cache.clear();pending.clear();resident=0}
