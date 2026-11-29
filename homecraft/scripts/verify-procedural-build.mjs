import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const files = await readdir('dist/assets');
const worker = files.find(x => /^skin\.worker[-.].*\.js$/.test(x));
assert.ok(worker, 'Bundled procedural skin worker missing');
const sw = await readFile('dist/sw.js', 'utf8');
assert.ok(sw.includes('./assets/' + worker), 'Worker missing from offline cache');

// The three V11 LODs and V6/V5/V4 fallback GLBs are allowed.
// Compare the packaged bytes with the checked-in source, not just the names.
const glbs = files.filter(x => /\.glb$/i.test(x));
const expected = [
  ['rowan-v15-lod0.glb', /^rowan-v15-lod0-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v15-lod1.glb', /^rowan-v15-lod1-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v15-lod2.glb', /^rowan-v15-lod2-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v14-lod0.glb', /^rowan-v14-lod0-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v14-lod1.glb', /^rowan-v14-lod1-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v14-lod2.glb', /^rowan-v14-lod2-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v13-lod0.glb', /^rowan-v13-lod0-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v13-lod1.glb', /^rowan-v13-lod1-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v13-lod2.glb', /^rowan-v13-lod2-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v12-lod0.glb', /^rowan-v12-lod0-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v12-lod1.glb', /^rowan-v12-lod1-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v12-lod2.glb', /^rowan-v12-lod2-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v11-lod0.glb', /^rowan-v11-lod0-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v11-lod1.glb', /^rowan-v11-lod1-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v11-lod2.glb', /^rowan-v11-lod2-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v6.glb', /^rowan-v6-[A-Za-z0-9_-]+\.glb$/],
  ['rowan-v5.glb', /^rowan-v5-[A-Za-z0-9_-]+\.glb$/],
  ['rowan.glb', /^rowan-(?!v(?:[56]-|1[12345]-lod))[A-Za-z0-9_-]+\.glb$/]
];
assert.equal(glbs.length, expected.length, 'Unexpected or missing root GLB dependency');
for (const [source, pattern] of expected) {
  const matches = glbs.filter(x => pattern.test(x));
  assert.equal(matches.length, 1, 'Missing or ambiguous bundled model: ' + source);
  const file = matches[0];
  assert.ok(sw.includes('./assets/' + file), 'Model missing from offline cache: ' + file);
  const packaged = await readFile('dist/assets/' + file);
  const original = await readFile('character-lab/' + source);
  assert.ok(packaged.equals(original), 'Bundled model differs from source: ' + source);
  assert.equal(packaged.toString('ascii', 0, 4), 'glTF', 'Invalid GLB signature: ' + source);
  assert.equal(packaged.readUInt32LE(4), 2, 'Invalid GLB version: ' + source);
  assert.equal(packaged.readUInt32LE(8), packaged.length, 'Invalid GLB length: ' + source);
  console.log('Verified bundled offline character:', file, packaged.length, 'bytes');
}

for (const key of ['high', 'npc']) {
  const path = './assets/humanoids/' + key + '.bin';
  assert.ok(sw.includes(path), 'Missing offline cache ' + key);
  const bytes = await readFile('dist/' + path);
  assert.ok(bytes.length > 10000, 'Invalid humanoid cache ' + key);
}
console.log('Procedural worker in production offline cache:', worker);

for(const p of ['./material-lab/index.html','./material-v16-manifest.json']){assert.ok(sw.includes(p),'Missing V16 offline material asset '+p);await readFile('dist/'+p)}
const materialManifest=JSON.parse(await readFile('dist/material-v16-manifest.json','utf8'));assert.equal(materialManifest.version,16);assert.equal(materialManifest.materialIds.length,15);

assert.ok(sw.includes('./nature-v17-manifest.json'),'V17 offline manifest missing');assert.equal(JSON.parse(await readFile('dist/nature-v17-manifest.json','utf8')).version,17);

assert.ok(sw.includes('./architecture-v18-manifest.json'));assert.equal(JSON.parse(await readFile('dist/architecture-v18-manifest.json','utf8')).version,18);

for(const p of ['./lighting-lab/index.html','./render-v19-manifest.json']){assert.ok(sw.includes(p),'Missing V19 offline asset '+p);await readFile('dist/'+p)}
