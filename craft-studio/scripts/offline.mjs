import {readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const walk=async(dir)=>{const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())out.push(...await walk(p));else if(e.name!=='sw.js')out.push(p)}return out};
const paths=(await walk('dist')).sort();
const hash=createHash('sha256');for(const p of paths)hash.update(await readFile(p));
const cache='craft-studio-'+hash.digest('hex').slice(0,16);
const files=paths.map(p=>'./'+p.slice(5));files.push('./');
await writeFile('dist/sw.js', 'const CACHE='+JSON.stringify(cache)+';const FILES='+JSON.stringify(files)+';\n'+
"self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));\n"+
"self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('craft-studio-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\n"+
"self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return; e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request).catch(err=>{if(e.request.mode==='navigate')return caches.open(CACHE).then(c=>c.match('./index.html'));throw err})));});\n");