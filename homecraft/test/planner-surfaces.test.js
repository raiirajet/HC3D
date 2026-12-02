import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceSpec,landscapeSpec,meadowId,planPatternTransform,latestProject,meadowSurface} from '../src/planner-surfaces.js';
import {materialSample} from '../src/graphics.js';
test('same meadow for default and drawn terrain; tint is source color',()=>{
 assert.deepEqual(surfaceSpec(meadowId),landscapeSpec('grass'));
 assert.equal(landscapeSpec('grass','#123456').material.color,'#123456');
 assert.equal(landscapeSpec('gravel').material.pattern,'gravel');
});
test('pattern world anchor, physical period and rotation',()=>{
 const spec=surfaceSpec('oak',2,35);
 assert.deepEqual(planPatternTransform(spec,{x:40,y:20},50),{size:100,transform:'translate(40 20) rotate(-35)'});
 assert.equal(planPatternTransform(spec,{x:-10,y:200},100).size,200);
});
test('last project and grass exclusions',()=>{
 assert.equal(latestProject([]),null);assert.equal(latestProject([{updated:3,id:1},{updated:2,id:2}]).id,1);
 const square=(x,y,n)=>[{x,y},{x:x+n,y},{x:x+n,y:y+n},{x,y:y+n}];
 const base={points:square(0,0,10)},path={kind:'gravel',points:square(2,2,2)};
 assert.equal(meadowSurface({x:1,y:1},base,[path],[]),base);
 assert.equal(meadowSurface({x:3,y:3},base,[path],[]),null);
 assert.equal(meadowSurface({x:1,y:1},base,[],[square(0,0,2)]),null);
 const lawn={kind:'grass',points:square(2,2,3)},water={kind:'water',points:square(3,3,1)};
 assert.equal(meadowSurface({x:2.5,y:2.5},base,[path,lawn],[]),lawn);
 assert.equal(meadowSurface({x:3.5,y:3.5},base,[lawn,water],[]),null);
 assert.equal(meadowSurface({x:11,y:1},base,[],[]),null);
 assert.equal(meadowSurface({x:1,y:1},null,[],[]),null);
});
test('grass and gravel samples are deterministic and varied',()=>{
 for(const kind of ['grass','gravel','oak','tile']){const a=materialSample(kind,.12,.36);assert.deepEqual(a,materialSample(kind,.12,.36));assert.notDeepEqual(a,materialSample(kind,.73,.81));assert.ok(a.every(Number.isFinite))}
});

import {plannerMaterialsFixture} from '../scripts/planner-materials-fixture.mjs';
import {validate} from '../src/core.js';
test('browser fixture round-trips through the production import validator',()=>{
 const p=plannerMaterialsFixture();
 assert.equal(validate(JSON.parse(JSON.stringify(p))).landscape.length,4);
 assert.equal(p.graphics.quality,'high');assert.equal(p.graphics.weather,'clear');assert.equal(p.graphics.environment,true);
});
