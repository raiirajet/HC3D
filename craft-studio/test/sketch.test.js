import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shapePoints,smoothStroke,validContours,validFrame,SketchHistory} from '../src/sketch.js';
import {object,blank,validate,area} from '../src/model.js';
import {rawGeometry} from '../src/geometry.js';
import {topology,inspect} from '../src/topology.js';
import {triangleVertices,signedVolume} from '../src/cad.js';
const rect=(a,b)=>shapePoints('rectangle',[a,b]);
const outer=rect([0,0],[4,4]),hole=rect([1,1],[3,3]);
test('primitive sketch tools generate bounded continuous paths',()=>{
 assert.equal(Math.abs(area(outer)),16);const circle=shapePoints('circle',[[0,0],[2,0]]);assert.equal(circle.length,64);assert.ok(circle.every(p=>Math.abs(Math.hypot(...p)-2)<1e-10));
 const arc=shapePoints('arc',[[1,0],[0,1],[-1,0]]);assert.deepEqual(arc[0],[1,0]);assert.deepEqual(arc.at(-1),[-1,0]);assert.ok(arc.every(p=>p[1]>=-1e-10&&Math.abs(Math.hypot(...p)-1)<1e-9));assert.throws(()=>shapePoints('arc',[[0,0],[1,0],[2,0]]));
 const spline=shapePoints('spline',[[0,0],[1,2],[2,0]]);assert.deepEqual(spline[0],[0,0]);assert.deepEqual(spline.at(-1),[2,0]);assert.ok(spline.some(p=>p[0]===1&&p[1]===2));
});
test('freehand smoothing preserves open endpoints and limits geometry',()=>{
 const samples=Array.from({length:3000},(_,i)=>[i*.002,Math.sin(i*.01)*.02]);const p=smoothStroke(samples,.001);assert.deepEqual(p[0],samples[0]);assert.deepEqual(p.at(-1),samples.at(-1));assert.ok(p.length<=501)
});
test('holes must be contained, disjoint and not nested or touching',()=>{
 assert.ok(validContours(outer,[hole]));for(const bad of [rect([-1,1],[1,2]),rect([0,1],[2,2]),rect([1,1],[4,3])])assert.equal(validContours(outer,[bad]),false);assert.equal(validContours(outer,[hole,rect([1.5,1.5],[2,2])]),false);assert.equal(validContours(outer,[hole,rect([2,2],[3.5,3.5])]),false);assert.equal(validContours(outer,[hole,rect([3,3],[3.5,3.5])]),false)
});
test('hole extrusion is closed, has correct volume and supports an oblique frame',()=>{
 const f={origin:[2,3,4],u:[1,0,0],v:[0,Math.SQRT1_2,Math.SQRT1_2]};assert.ok(validFrame(f));assert.equal(validFrame({...f,v:[1,0,0]}),false);
 for(const frame of [undefined,f]){const o=object('extrude',{points:outer,holes:[hole],depth:2,plane:'XZ',offset:0,p:[0,0,0],...(frame?{sketchFrame:frame}:{})});validate({...blank(),objects:[o]});const g=rawGeometry(o);try{const t=topology(triangleVertices(g)),stats=inspect(t);assert.equal(stats.boundary,0);assert.equal(stats.nonmanifold,0);assert.ok(Math.abs(Math.abs(signedVolume(triangleVertices(g)))-24)<.0001,JSON.stringify(stats))}finally{g.dispose()}}
});
test('sketch history is isolated and redo invalidated on new edit',()=>{const h=new SketchHistory(),s={points:[[0,0]]};h.save(s);s.points.push([1,1]);const back=h.move(s);assert.deepEqual(back,{points:[[0,0]]});assert.deepEqual(h.move(back,true),s);h.move(s);h.save({points:[]});assert.equal(h.future.length,0)});
