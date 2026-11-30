import test from 'node:test';
import assert from 'node:assert/strict';
import {smartDraft,wallDragOffset} from '../src/studio-smart.js';
import {level,rectangle,rooms,dist} from '../src/core.js';
import {shiftWall} from '../src/plan-tools.js';
test('right-angle snap keeps off-grid start coordinates and permits diagonals',()=>{
 const a={x:0.13,y:0.27};
 assert.deepEqual(smartDraft('wall',a,{x:4,y:0.32},{x:4,y:0.3},0.15).point,{x:4,y:0.27});
 assert.deepEqual(smartDraft('wall',a,{x:0.16,y:4},{x:0.2,y:4},0.15).point,{x:0.13,y:4});
 assert.deepEqual(smartDraft('wall',a,{x:4,y:3},{x:4,y:3},0.15).point,{x:4,y:3});
 assert.deepEqual(smartDraft('wall',a,{x:4,y:0.32},{x:4,y:0.3},0.15,45).guides,[]);
});
test('square snap works in both directions and allows rectangles',()=>{
 const a={x:2,y:2};
 assert.deepEqual(smartDraft('room',a,{x:-2,y:5.91},{x:-2,y:5.9},0.15).point,{x:-2,y:6});
 assert.deepEqual(smartDraft('room',a,{x:5.9,y:-2},{x:5.9,y:-2},0.15).point,{x:6,y:-2});
 assert.deepEqual(smartDraft('room',a,{x:8,y:5},{x:8,y:5},0.15).point,{x:8,y:5});
});
test('wall drag projects onto the wall normal and snaps to parallel walls',()=>{
 const w={id:'a',a:{x:0,y:0},b:{x:5,y:0}},other={id:'b',a:{x:0,y:2.13},b:{x:5,y:2.13}};
 assert.equal(wallDragOffset(w,{x:4,y:1.04},[w],0.1).offset,1);
 const hit=wallDragOffset(w,{x:4,y:2.07},[w,other],0.1,0.15);
 assert.equal(hit.offset,2.13);assert.deepEqual(hit.guides,[{axis:'y',value:2.13}]);
 assert.equal(wallDragOffset(w,{x:4,y:0},[w],0.1).offset,0);
});
test('shifting a rectangle edge preserves connected corners and enclosed room',()=>{
 const l=level();rectangle(l,{x:0,y:0},{x:5,y:4});
 const w=l.walls.find(w=>w.a.y===0&&w.b.y===0);
 const result=wallDragOffset(w,{x:0,y:-1},l.walls,0.1);
 shiftWall(l,w,result.offset);
 assert.equal(rooms(l).length,1);
 assert.ok(Math.abs(rooms(l)[0].area-23.04)<1e-6);
 assert.equal(l.walls.filter(w=>dist(w.a,{x:0,y:-1})<1e-6||dist(w.b,{x:0,y:-1})<1e-6).length,2);
});
