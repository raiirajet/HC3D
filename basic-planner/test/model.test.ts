import test from 'node:test';import assert from 'node:assert/strict';import{blank,wall,rectangle,rooms,polygonArea,snap,snapDetail,appendWalls,History,validate,resizeWall,distance}from'../src/model.ts';
test('rectangle is one closed room',()=>{const w=rectangle({x:0,y:0},{x:5,y:4}),r=rooms(w);assert.equal(r.length,1);assert.equal(polygonArea(r[0]),20)});
test('open walls have no floor',()=>assert.equal(rooms([wall({x:0,y:0},{x:5,y:0})]).length,0));
test('T intersections split two rooms',()=>{const w=rectangle({x:0,y:0},{x:6,y:4});w.push(wall({x:3,y:0},{x:3,y:4}));const r=rooms(w);assert.equal(r.length,2);assert.deepEqual(r.map(polygonArea).sort(),[12,12])});
test('magnet finds endpoint or line, free mode unchanged',()=>{const w=[wall({x:0,y:0},{x:5,y:0})];assert.deepEqual(snap({x:5.04,y:.04},w,60),{x:5,y:0});assert.deepEqual(snap({x:3,y:.07},w,60),{x:3,y:0});assert.deepEqual(snap({x:3,y:.07},w,60,false),{x:3,y:.07})});
test('duplicate and invalid walls rejected',()=>{const p=blank(),w=wall({x:0,y:0},{x:5,y:0});assert.equal(appendWalls(appendWalls(p,[w]),[w]).walls.length,1);assert.throws(()=>validate({...p,walls:[{...w,height:0}]}))});
test('undo and redo preserve project',()=>{const p=blank(),h=new History();h.push(p);const q=appendWalls(p,rectangle({x:0,y:0},{x:2,y:3}));assert.equal(h.undo(q).walls.length,0);assert.equal(h.redo(p).walls.length,4)});
test('exact length and angle',()=>{const w=resizeWall(wall({x:0,y:0},{x:1,y:0}),5,90);assert.ok(Math.abs(distance(w.a,w.b)-5)<1e-8);assert.ok(Math.abs(w.b.x)<1e-8)});

test('endpoint wins even when nearer wall projection exists',()=>{const w=[wall({x:0,y:0},{x:5,y:0})];const q=snapDetail({x:4.91,y:.015},w,60);assert.equal(q.kind,'endpoint');assert.deepEqual(q.point,{x:5,y:0})});
test('parallel and perpendicular reference directions',()=>{const w=[wall({x:0,y:0},{x:6,y:0})];const a=snapDetail({x:4,y:2.06},w,60,true,{x:1,y:2});assert.equal(a.kind,'parallel');assert.equal(a.point.y,2);const b=snapDetail({x:1.04,y:5},w,60,true,{x:1,y:2});assert.equal(b.kind,'perpendicular');assert.equal(b.point.x,1)});
test('perpendicular connection preserves exact wall centreline',()=>{const w=[wall({x:0,y:0},{x:6,y:0})];const q=snapDetail({x:3.05,y:.05},w,60,true,{x:3,y:3});assert.equal(q.kind,'wall');assert.ok(distance(q.point,{x:3,y:0})<1e-8)});
test('overhanging spurs do not erase closed room',()=>{const w=rectangle({x:0,y:0},{x:5,y:4});w.push(wall({x:0,y:0},{x:-.3,y:0}),wall({x:0,y:4},{x:0,y:4.4}),wall({x:2,y:0},{x:2,y:1}));const r=rooms(w);assert.equal(r.length,1);assert.ok(Math.abs(polygonArea(r[0])-20)<1e-8)});
test('default thickness applies to every room wall',()=>{assert.ok(rectangle({x:0,y:0},{x:5,y:4},.3).every(w=>w.thickness===.3))});
