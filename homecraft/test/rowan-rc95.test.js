import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {transition95,gaitContact95,createGaitDynamics95,createGaitOverlay95} from '../src/characters/rowanGait95.js';
test('RC95 walk/run keep normalized phase, one shots reset',()=>{
 const t=transition95('Walk','Run',.46,.92,.66);assert.ok(t.sync);assert.ok(Math.abs(t.time-.33)<1e-8);
 assert.equal(transition95('Run','Jump',.4,.66,.65).time,0);assert.equal(transition95('Run','Jump').duration,.08);
 assert.ok(gaitContact95(.53,'L','Walk')>0);assert.equal(gaitContact95(.53,'L','Run'),0);assert.equal(gaitContact95(.25,'R','Walk'),0);
});
test('RC95 acceleration and banking bounded and decay to neutral',()=>{
 for(const hz of [30,60]){const g=createGaitDynamics95();let d;for(let i=0;i<hz;i++)d=g.update(1/hz,{speed:4.185,turn:.65,clip:'Run'});assert.ok(d.lean>0&&d.lean<=.115);assert.ok(d.bank>0&&d.bank<=.105);const before=d;assert.deepEqual(g.update(0,{speed:0}),before);
 for(let i=0;i<hz*2;i++)d=g.update(1/hz,{clip:'Idle'});assert.ok(Math.abs(d.lean)<.001&&Math.abs(d.bank)<.001)}
});
test('RC95 visual overlay is reversible without root displacement',()=>{
 const root=new T.Group();for(const name of ['Hips','Chest','Head']){const b=new T.Bone();b.name=name;root.add(b)}const g=createGaitOverlay95(root),b=root.getObjectByName('Chest');for(let i=0;i<60;i++){g.restore();g.apply(1/60,{speed:3,turn:.5,clip:'Walk'})}assert.ok(b.quaternion.angleTo(new T.Quaternion())>.01);g.restore();assert.ok(b.quaternion.angleTo(new T.Quaternion())<1e-7);assert.deepEqual(root.position.toArray(),[0,0,0]);
});
