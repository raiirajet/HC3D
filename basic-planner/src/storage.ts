import {validate,type Plan} from './model.ts';
const DB='homecraft-basic-v1';
function open():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('plans',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Speicher blockiert'))})}
async function transaction<T>(mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction('plans',mode),r=action(t.objectStore('plans'));t.oncomplete=()=>{db.close();resolve(r.result)};t.onabort=()=>{db.close();reject(t.error||Error('Speichern fehlgeschlagen'))}})}
export async function list(){return (await transaction('readonly',s=>s.getAll())).map(validate).sort((a,b)=>b.updated-a.updated)}
export async function save(p:Plan){await transaction('readwrite',s=>s.put(validate(p)))}
export async function remove(id:string){await transaction('readwrite',s=>s.delete(id))}
