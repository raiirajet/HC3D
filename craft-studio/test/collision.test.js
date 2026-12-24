import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {triangleVertices,signedVolume,assertClosedInput} from '../src/cad.js';
import {collisionReport} from '../src/collision.js';
import {bevelMultiple,topology} from '../src/topology.js';
const box=(s=1,x=0,y=0,z=0)=>{const g=new T.BoxGeometry(s,s,s);try{return triangleVertices(g,new T.Matrix4().makeTranslation(x,y,z))}finally{g.dispose()}};
test('body collisions distinguish disjoint, contact, overlap, nested and open geometry',()=>{
 const a=box(),others=[box(1,3),box(1,1),box(1,.4),box(.2),box(.2).slice(9)].map((vertices,id)=>({id,vertices}));
 assert.deepEqual(collisionReport(a,others).map(r=>r.state),['clear','contact','contact','contained','unknown']);
 assert.equal(collisionReport(a,[others[3]],{maxPairs:1})[0].state,'unknown');
});
test('containment detects a non-first disconnected shell',()=>{const a=[...box(1,8),...box(.2)];assert.equal(collisionReport(a,[{id:'B',vertices:box()}])[0].state,'contained')});
test('simultaneous concave prism fillets preserve closure and reject crossing adjacent radii',()=>{
 const shape=new T.Shape([[0,0],[4,0],[4,4],[3,4],[3,1],[1,1],[1,4],[0,4]].map(p=>new T.Vector2(...p)));
 const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});const v=triangleVertices(g);g.dispose();const t=topology(v);
 const ids=t.edges.map((e,i)=>[e.a,e.b].every(j=>[1,3].includes(t.points[j][0])&&t.points[j][1]===1)&&t.points[e.a][0]===t.points[e.b][0]&&t.points[e.a][2]!==t.points[e.b][2]?i:-1).filter(i=>i>=0);
 assert.equal(ids.length,2);const r=bevelMultiple(t,ids,.2,5);assertClosedInput(r);assert.ok(signedVolume(r)>signedVolume(v));assert.throws(()=>bevelMultiple(t,ids,1.1,5));
});
import {planarBRep} from '../src/brep.js';
test('polyhedral B-Rep merges cube triangulation into six oriented boundary faces',()=>{
 const v=box(),b=planarBRep(v);assert.equal(b.faces.length,6);assert.equal(b.edges.length,12);assert.ok(b.faces.every(f=>f.wires.length===1&&f.wires[0].length===4));assert.ok(Math.abs(b.volume-1)<1e-8);assert.throws(()=>planarBRep(v.slice(9)));
});
test('planar B-Rep preserves annular cap wires',()=>{
 const shape=new T.Shape([[-2,-2],[2,-2],[2,2],[-2,2]].map(p=>new T.Vector2(...p)));shape.holes.push(new T.Path([[-1,-1],[-1,1],[1,1],[1,-1]].map(p=>new T.Vector2(...p))));
 const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});try{const b=planarBRep(triangleVertices(g));assert.equal(b.faces.filter(f=>f.wires.length===2).length,2);assert.ok(Math.abs(b.volume-12)<1e-6)}finally{g.dispose()}
});
import {viewportPixelRatio,denoisePixels} from '../src/render-quality.js';
import {supportPillars} from '../src/supports.js';
import {booleanMesh} from '../src/cad.js';
test('support columns reject visible obstacle geometry',()=>{
 const rect=(dims,p)=>{const g=new T.BoxGeometry(...dims);try{return triangleVertices(g,new T.Matrix4().makeTranslation(...p))}finally{g.dispose()}};
 const stem=rect([.02,.06,.04],[0,.03,0]),cap=rect([.10,.02,.04],[0,.07,0]),r=booleanMesh(stem,cap,'union'),v=r.vertices.map((x,i)=>x+r.p[i%3]);
 const options={spacing:10,radius:1,gap:.25};const baseline=supportPillars(v,options),obstacle=rect([.1,.02,.04],[0,.025,0]),blocked=supportPillars(v,{...options,obstacles:[obstacle]});assert.ok(baseline.columns.length>0);assert.equal(blocked.columns.length,0);assert.ok(blocked.collisionBlocked>0);
});
test('translated closed small volumes remain numerically stable',()=>{assert.ok(Math.abs(signedVolume(box(.001,9000,9000,9000))-1e-9)<1e-15)});
test('native viewport caps backing pixels; chroma and alpha boundaries resist CPU denoise',()=>{
 const r=viewportPixelRatio(1600,1200,3,true);assert.ok(r*r*1600*1200<=1440000+1e-6);assert.equal(viewportPixelRatio(400,800,3,true),1.25);
 const p=Uint8ClampedArray.from([255,0,0,255,0,76,0,255,255,0,0,0]),out=denoisePixels(p,3,1);assert.ok(out[0]>250&&out[5]>73);assert.equal(out[11],0);
});
import {dielectricFresnel} from '../src/trace-material.js';
test('exact dielectric Fresnel normal, grazing, and total internal reflectance',()=>{
 assert.ok(Math.abs(dielectricFresnel(1,1/1.5)-.04)<1e-10);assert.equal(dielectricFresnel(0,1/1.5),1);assert.equal(dielectricFresnel(.4,1.5),1);
 assert.ok(dielectricFresnel(.5,1/1.5)>.04);
});
