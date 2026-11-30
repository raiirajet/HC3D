import test from 'node:test';
import assert from 'node:assert/strict';
import {alpineGeometry} from '../src/valley-landscape.js';
import {meadowCells,activeMeadowCells} from '../src/environment/meadowChunks.js';
import {surfaceMaps} from '../src/environment/textures.js';
test('alpine relief has finite normals, valid indices, snow palette and deterministic geometry',()=>{
 const a=alpineGeometry(140,180,1.7),b=alpineGeometry(140,180,1.7);
 assert.deepEqual(a.attributes.position.array,b.attributes.position.array);
 assert.ok(a.attributes.normal.array.every(Number.isFinite));
 assert.ok(a.index.array.every(i=>i<a.attributes.position.count));
 assert.equal(a.attributes.color.count,a.attributes.position.count);
 assert.ok(new Set(a.attributes.color.array).size>20);
 a.dispose();b.dispose();
});
test('meadow streaming reaches residential outskirts while respecting caps',()=>{
 const cells=meadowCells();
 for(const position of [{x:370,z:349},{x:550,z:510},{x:445,z:620}]){
  const a=activeMeadowCells(cells,position,2);assert.ok(a.length>0&&a.length<=20);
 }
});
test('grass has nonuniform organic roughness and valid RGBA maps',()=>{
 const a=surfaceMaps('grass',64),b=surfaceMaps('grass',64);
 assert.deepEqual(a.map.image.data,b.map.image.data);
 assert.ok(new Set(a.roughnessMap.image.data).size>8);
 for(const t of [...Object.values(a),...Object.values(b)])t.dispose();
});
