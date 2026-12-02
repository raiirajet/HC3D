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
});
test('grass and gravel samples are deterministic and varied',()=>{
 for(const kind of ['grass','gravel','oak','tile']){const a=materialSample(kind,.12,.36);assert.deepEqual(a,materialSample(kind,.12,.36));assert.notDeepEqual(a,materialSample(kind,.73,.81));assert.ok(a.every(Number.isFinite))}
});
