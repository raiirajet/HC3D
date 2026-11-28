import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {inspectCharacterGLB} from '../scripts/inspect-character-glb.mjs';
const asset=new URL('../character-lab/rowan-v6.glb',import.meta.url);
test('V11 preflight: inspect actual generated V6 binary, not just its metadata',async()=>{
 const b=await readFile(asset),r=inspectCharacterGLB(b);
 console.log('Rowan asset baseline:',JSON.stringify(r));
 assert.ok(r.vertices>0&&r.triangles>0&&r.bones===38);
 assert.equal(r.textures,12);
 assert.equal(r.sha256.length,64);
});
test('V11 preflight rejects truncated and corrupt GLB headers',async()=>{
 const b=await readFile(asset);
 assert.throws(()=>inspectCharacterGLB(b.subarray(0,24)),/GLB/);
 const c=Buffer.from(b);c.writeUInt32LE(0,0);
 assert.throws(()=>inspectCharacterGLB(c),/invalid header/);
});
test('V11 preflight rejects a corrupted skin weight and vertex index',async()=>{
 const b=await readFile(asset),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),start=28+n;
 const p=j.meshes[0].primitives[0],w=j.accessors[p.attributes.WEIGHTS_0],wv=j.bufferViews[w.bufferView];
 const c=Buffer.from(b);c.fill(0,start+(wv.byteOffset??0)+(w.byteOffset??0),start+(wv.byteOffset??0)+(w.byteOffset??0)+4);
 assert.throws(()=>inspectCharacterGLB(c),/weights not normalized/);
 const idx=j.accessors[p.indices],v=j.bufferViews[idx.bufferView],d=Buffer.from(b),off=start+(v.byteOffset??0)+(idx.byteOffset??0);
 if(idx.componentType===5123)d.writeUInt16LE(65535,off);else if(idx.componentType===5125)d.writeUInt32LE(4294967295,off);else d.writeUInt8(255,off);
 assert.throws(()=>inspectCharacterGLB(d),/vertex index out of range/);
});
