import test from 'node:test';
import assert from 'node:assert/strict';
import {draftTransform,fitDraft,draftSnap,draftProfile,draftProvisional} from '../src/draft-view.js';
import {rawGeometry} from '../src/geometry.js';
test('2D screen/world transformation remains exact across pan, zoom and resize',()=>{
 for(const [w,h] of [[390,260],[850,380],[380,850]]){const t=draftTransform(w,h,[12,-8],3);for(const p of [[12,-8],[10.2,-8.3],[13,-9]]){const q=t.toWorld(t.toScreen(p));assert.ok(Math.abs(p[0]-q[0])<1e-10&&Math.abs(p[1]-q[1])<1e-10)}}
 assert.deepEqual(fitDraft([[-2,1],[4,3]]).center,[1,2]);
});
test('snap points, grid, disabled snapping and invalid coordinates',()=>{
 assert.deepEqual(draftSnap([.13,.15],[[.1,.1]],.1,100).p,[.1,.1]);assert.equal(draftSnap([.13,.15],[],.1,100).label,'Raster');assert.deepEqual(draftSnap([.13,.15],[],0,100).p,[.13,.15]);assert.equal(draftSnap([Infinity,0],[],.1,100),null);
});
test('preview is the actual concave extrusion with hole and selectable depth',()=>{
 const points=[[0,0],[4,0],[4,1],[2,1],[2,4],[0,4]],hole=[[.2,.2],[.2,.8],[.8,.8],[.8,.2]];
 assert.equal(draftProfile({points,closed:false}),null);
 const p=draftProfile({outer:points,holes:[hole],points:[],closed:false});assert.ok(p);assert.deepEqual(p.holes,[hole]);
 const g=rawGeometry({kind:'extrude',...p,depth:2,plane:'XY',offset:0});g.computeBoundingBox();assert.equal(g.boundingBox.max.z,2);g.dispose();
 assert.equal(draftProfile({points:[[0,0],[2,2],[0,2],[2,0]],closed:true}),null);
 const pending={tool:'rectangle',controls:[[0,0]],points:[],closed:false};assert.equal(draftProfile(pending),null);assert.equal(draftProfile(pending,[2,3]).points.length,4);assert.equal(draftProvisional(pending,[2,3]).length,5);
});
