import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// Cache only immutable GLB bytes. Each actor receives its own parsed rig/materials.
// Pending reads are coalesced, failed reads are never cached.
const cache=new Map(),pending=new Map(),LIMIT=18*1024*1024;let resident=0;
export async function rowanBytes(url,fetcher=globalThis.fetch){if(cache.has(url)){const b=cache.get(url);cache.delete(url);cache.set(url,b);return b}if(pending.has(url))return pending.get(url);const promise=(async()=>{const r=await fetcher(url);if(!r.ok)throw Error('GLB HTTP '+r.status);const b=await r.arrayBuffer();if(b.byteLength>LIMIT)return b;while(resident+b.byteLength>LIMIT&&cache.size){const k=cache.keys().next().value;resident-=cache.get(k).byteLength;cache.delete(k)}cache.set(url,b);resident+=b.byteLength;return b})().finally(()=>pending.delete(url));pending.set(url,promise);return promise}
export async function loadRowan(url){const b=await rowanBytes(url);return new GLTFLoader().parseAsync(b,new URL('.',url).href)}
export function rowanCacheStats(){return {bytes:resident,entries:cache.size,pending:pending.size,limit:LIMIT}}
export function clearRowanCache(){cache.clear();resident=0}
