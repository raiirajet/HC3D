import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {photoMaterials,photoChannels,photoResolutions} from '../src/photo-materials.js';
const root='public/materials/photo',agent='HomeCraft3D/1.0 (build-time CC0 asset packaging)',hash=(b,alg='sha256')=>createHash(alg).update(b).digest('hex');
async function request(url){for(let i=0;i<5;i++){try{const r=await fetch(url,{headers:{'User-Agent':agent},signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return Buffer.from(await r.arrayBuffer())}catch(e){if(i===4)throw e;await new Promise(r=>setTimeout(r,Math.min(16000,1000*2**i)))}}}
function jpegSize(b){if(b[0]!==255||b[1]!==216)throw Error('Expected JPEG');let i=2;while(i+4<b.length){if(b[i++]!==255)throw Error('Invalid JPEG marker');while(b[i]===255)i++;const marker=b[i++];if(marker===0xda||marker===0xd9)break;const len=b.readUInt16BE(i);if(len<2||i+len>b.length)throw Error('Invalid JPEG segment');if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))return [b.readUInt16BE(i+5),b.readUInt16BE(i+3)];i+=len}throw Error('JPEG dimensions missing')}
const check=(b,res)=>{const [w,h]=jpegSize(b),n=res==='1k'?1024:2048;if(Math.max(w,h)!==n||Math.min(w,h)<256)throw Error('Unexpected image dimensions '+w+'x'+h+' for '+res);return {width:w,height:h}};
await mkdir(root,{recursive:true});let old;try{old=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'))}catch{}
const oldFiles=new Map((old?.files||[]).map(x=>[x.path,x])),files=[];
for(const material of photoMaterials){
 let metadata;for(const res of photoResolutions)for(const [channel,kind] of Object.entries(photoChannels)){
  const path=material.asset+'/'+res+'/'+channel+'.jpg',dest=join(root,path),prior=oldFiles.get(path);let b,record;
  try{b=await readFile(dest);if(!prior||hash(b)!==prior.sha256)throw Error('not verified');record={...prior,...check(b,res)}}catch{
   // The public API provides official file URLs and checksums, including nonstandard names.
   metadata??=JSON.parse((await request('https://api.polyhaven.com/files/'+material.asset)).toString('utf8'));
   const alternatives={Diffuse:['Diffuse','diff','diffuse','Color'],nor_gl:['nor_gl','NormalGL'],Rough:['Rough','rough','Roughness']}[kind];const entry=alternatives.map(k=>metadata[k]?.[res]?.jpg).find(e=>e?.url);if(!entry?.url)throw Error('Missing source '+material.asset+' '+kind+' '+res);
   const parsed=new URL(entry.url);if(parsed.protocol!=='https:'||!['dl.polyhaven.org','cdn.polyhaven.com'].includes(parsed.hostname))throw Error('Unexpected asset host');
   b=await request(entry.url);if(entry.md5&&hash(b,'md5')!==entry.md5.toLowerCase())throw Error('Source checksum mismatch '+path);
   if(Number.isFinite(entry.size)&&b.length!==entry.size)throw Error('Source size mismatch '+path);
   record={path,asset:material.asset,channel,resolution:res,source:entry.url,sha256:hash(b),bytes:b.length,...check(b,res)};
   await mkdir(join(root,material.asset,res),{recursive:true});await writeFile(dest+'.tmp',b);await rename(dest+'.tmp',dest);
  }files.push(record);
 }console.log('Verified photo PBR:',material.asset);
}
const manifest={version:1,license:'CC0-1.0',provider:'Poly Haven',licenseUrl:'https://polyhaven.com/license',assets:photoMaterials.map(m=>({id:m.id,asset:m.asset,page:'https://polyhaven.com/a/'+m.asset,meters:m.meters})),files};
await writeFile(join(root,'manifest.json.tmp'),JSON.stringify(manifest,null,2));await rename(join(root,'manifest.json.tmp'),join(root,'manifest.json'));console.log('Photographic material package:',files.length,'maps',files.reduce((n,x)=>n+x.bytes,0),'bytes');
