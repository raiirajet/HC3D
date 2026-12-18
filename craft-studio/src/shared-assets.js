import {validate,blank,object,clone} from './model.js';
const DB='craft-studio-assets-v1',MAX_TOTAL=32*1024*1024,MAX_ITEMS=80;
export function validateAsset(a){
 if(!a||typeof a.id!=='string'||!/^[a-f0-9-]{36}$/.test(a.id)||typeof a.name!=='string'||!a.name.trim()||a.name.length>120||!['material','object','hdr'].includes(a.type))throw Error('Ungültige Bibliotheksdaten');
 if(a.type==='hdr'){if(!(a.data instanceof ArrayBuffer)||a.data.byteLength>8*1024*1024||a.data.byteLength<32)throw Error('HDR-Limit: 8 MB');return a.data.byteLength}
 const d=blank();if(a.type==='material')d.materials=[a.data];else d.templates=[a.data];validate(d);const n=JSON.stringify(a.data).length*2;if(n>8*1024*1024)throw Error('Vorlage zu gross');return n
}
function open(){return new Promise((ok,fail)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('assets',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)})}
async function tx(mode,run){const db=await open();return new Promise((ok,fail)=>{const t=db.transaction('assets',mode),s=t.objectStore('assets');let result,reason;const set=v=>result=v,abort=e=>{reason=e;t.abort()};try{run(s,set,abort)}catch(e){abort(e)}t.oncomplete=()=>{db.close();ok(result)};t.onabort=t.onerror=()=>{db.close();fail(reason||t.error||Error('Asset-Speicherfehler'))}})}
export const listAssets=()=>tx('readonly',(s,set)=>{const r=s.getAll();r.onsuccess=()=>set(r.result.map(({id,name,type,bytes})=>({id,name,type,bytes})))});
export const getAsset=id=>tx('readonly',(s,set)=>{const r=s.get(id);r.onsuccess=()=>set(r.result)});
export const deleteAsset=id=>tx('readwrite',s=>s.delete(id));
export async function saveAsset(type,name,data){const a={id:crypto.randomUUID(),type,name:name.slice(0,120),data};a.bytes=validateAsset(a);return tx('readwrite',(s,set,abort)=>{const r=s.getAll();r.onsuccess=()=>{if(r.result.length>=MAX_ITEMS||r.result.reduce((n,x)=>n+x.bytes,0)+a.bytes>MAX_TOTAL){abort(Error('Gemeinsame Bibliothek voll'));return}s.add(a);set(a)}})}
