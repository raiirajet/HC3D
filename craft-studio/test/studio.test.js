import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {blank,object,validate,History} from '../src/model.js';
import {MATERIALS,projectUV,validImage} from '../src/appearance.js';
import {triangleVertices,assertClosedInput,signedVolume} from '../src/cad.js';
import {replay} from '../src/features.js';
import {topology,flatten,sculpt,inspect,repair} from '../src/topology.js';
import {checkGLB} from '../src/import-glb.js';
const cube=()=>{const g=new T.BoxGeometry();try{return triangleVertices(g)}finally{g.dispose()}};
test('PBR presets, UVs and texture limits',()=>{
 assert.ok(MATERIALS.length>=10);const d=blank(),o=object('box');d.objects.push(o);for(const p of MATERIALS)assert.doesNotThrow(()=>validate({...d,objects:[{...o,...p}]}));
 const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jY9sAAAAASUVORK5CYII=';assert.ok(validImage(image));assert.equal(validImage('data:image/png;base64,aGVsbG8='),false);assert.throws(()=>validate({...d,objects:[{...o,maps:{map:'https://example.org/a.png'}}]}));assert.throws(()=>validate({...d,objects:[{...o,uvRepeat:[0,1]}]}));
 for(const mode of ['box','xy','xz','yz','sphere']){const g=projectUV(new T.BoxGeometry(),mode);assert.equal(g.getAttribute('uv').count,g.getAttribute('position').count);assert.ok([...g.getAttribute('uv').array].every(Number.isFinite));g.dispose()}
});
test('feature replay changes early extrusion, supports undo and rejects invalid step',()=>{
 const base=cube(),features=[{type:'extrude',index:0,amount:.2},{type:'subdivide'}],v=replay(base,features),b=replay(base,[{...features[0],amount:.4},features[1]]);assertClosedInput(v);assertClosedInput(b);assert.ok(Math.abs(Math.abs(signedVolume(b))-1.4)<1e-6);assert.notDeepEqual(v,b);
 const d=blank();d.objects.push(object('mesh',{vertices:v,featureBase:base,features}));const h=new History(d);assert.ok(h.change(n=>{n.objects[0].vertices=b;n.objects[0].features[0].amount=.4}));assert.ok(h.undo());assert.deepEqual(h.doc.objects[0].vertices,v);assert.throws(()=>replay(base,[{type:'bad'}]));assert.throws(()=>h.change(n=>n.objects[0].features[0].amount=0));
});
test('expanded sculpt brushes maintain closed cube and pressure zero',()=>{
 const t=topology(cube()),center=t.points[0];
 for(const brush of ['flatten','pinch','crease','relax']){assert.deepEqual(sculpt(t,center,1,.3,brush,0),flatten(t));assertClosedInput(sculpt(t,center,1,.3,brush,.7))}
});
test('duplicate and degenerate faces diagnosed and removed',()=>{const v=cube(),t=topology([...v,...v.slice(0,9),0,0,0,0,0,0,0,0,0]);assert.equal(inspect(t).duplicate,1);assert.equal(inspect(t).degenerate,1);assertClosedInput(repair(t))});
test('saved camera, templates and materials validated',()=>{const d=blank();d.templates=[object('box')];d.materials=[MATERIALS[0]];d.cameras=[{name:'Front',position:[0,1,4],up:[0,1,0],target:[0,0,0],height:4,ortho:false}];assert.doesNotThrow(()=>validate(d));assert.throws(()=>validate({...d,cameras:[{...d.cameras[0],height:0}]}));assert.throws(()=>validate({...d,templates:[{...d.templates[0],groupId:'bad'}]}))});
function glb(d){const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},...d}));const size=Math.ceil(json.length/4)*4,b=Buffer.alloc(20+size,32);b.writeUInt32LE(0x46546c67,0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(size,12);b.writeUInt32LE(0x4e4f534a,16);json.copy(b,20);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
test('GLB container rejects external resources and cycles',()=>{assert.ok(checkGLB(glb({nodes:[]})));assert.throws(()=>checkGLB(glb({images:[{uri:'https://example.org/a.png'}]})));assert.throws(()=>checkGLB(glb({nodes:[{children:[0]}]})));assert.throws(()=>checkGLB(glb({accessors:[{count:999999}]})));assert.throws(()=>checkGLB(glb({extensionsRequired:['KHR_draco_mesh_compression']})))});
test('metric inset and symmetric extrusion on paired box faces',()=>{
 const v=cube(),t=topology(v),inset=replay(v,[{type:'insetDistance',index:0,amount:.1}]);assertClosedInput(inset);assert.ok(Math.abs(Math.abs(signedVolume(inset))-1)<1e-6);const q=topology(inset);assert.ok(q.points.some(p=>Math.abs(Math.abs(p[1])-.4)<1e-6&&Math.abs(Math.abs(p[2])-.4)<1e-6));
 const sym=replay(v,[{type:'extrude',index:0,amount:.1,axis:0}]);assertClosedInput(sym);assert.ok(Math.abs(Math.abs(signedVolume(sym))-1.2)<1e-6);assert.ok(topology(sym).points.some(p=>Math.abs(p[0]+.6)<1e-6));assert.throws(()=>replay(v,[{type:'insetDistance',index:0,amount:.6}]));
});
test('bounded BVH detects crossing disconnected triangles, accepts closed cube',async()=>{
 const {diagnose}=await import('../src/mesh-diagnostics.js');const t=diagnose(cube());assert.equal(t.intersection,null);assert.equal(t.limited,false);
 const crossing=[-1,-1,0,1,-1,0,0,1,0,0,-.5,-1,0,-.5,1,0,.5,0];assert.ok(diagnose(crossing).intersection);assert.equal(diagnose(cube(),1).limited,true)
});
test('library revision compare rejects a divergent concurrent overwrite',async()=>{const {checkRevision}=await import('../src/library.js');const d=blank(),old={revision:7,doc:d};assert.equal(checkRevision(old,7,{...d,title:'edited'}),true);assert.equal(checkRevision(old,5,d),false);assert.throws(()=>checkRevision(old,5,{...d,title:'other tab'}),/Speicherkonflikt/);assert.throws(()=>checkRevision(null,7,d));assert.equal(checkRevision(null,0,d),true)});
test('local conforming subdivision preserves closed shell and refines less than global subdivision',async()=>{const {subdivideLocal,subdivide}=await import('../src/topology.js');const t=topology(cube()),v=subdivideLocal(t,t.points[0],.3);assertClosedInput(v);assert.ok(v.length>flatten(t).length);assert.ok(v.length<subdivide(t).length);assert.ok(Math.abs(Math.abs(signedVolume(v))-1)<1e-6)});
test('supported edge bevel and rounded profile preserve nonconvex L volume rather than convex hull',async()=>{const {bevelConvex}=await import('../src/topology.js');const s=new T.Shape();s.moveTo(0,0);for(const p of [[2,0],[2,1],[1,1],[1,2],[0,2],[0,0]])s.lineTo(...p);const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}),v=triangleVertices(g),t=topology(v);g.dispose();const i=t.edges.findIndex(e=>[e.a,e.b].every(k=>t.points[k][0]===2&&t.points[k][1]===0));for(const n of [1,5]){const out=bevelConvex(t,i,.1,n);assertClosedInput(out);assert.ok(signedVolume(out)>2.9&&signedVolume(out)<3)}});
test('procedural PBR texture presets generate deterministic distinct opaque channel maps',async()=>{const {texturePixels,STRUCTURES}=await import('../src/texture-presets.js');const a=texturePixels('oak',64),b=texturePixels('concrete',64);assert.deepEqual(a,texturePixels('oak',64));assert.notDeepEqual(a.albedo,b.albedo);assert.equal(STRUCTURES.length,4);for(const map of [a.albedo,a.roughness,a.normal]){assert.equal(map.length,64*64*4);assert.ok(map.every((n,i)=>i%4!==3||n===255))}});
