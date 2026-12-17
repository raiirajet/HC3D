import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {booleanMesh,triangleVertices,mirrored,signedVolume,roundedBox,assertClosedInput} from '../src/cad.js';
import {cameraMotion,transferCamera,viewHeight} from '../src/navigation.js';
import {snapCandidates,pointWorld,planePoint} from '../src/snapping.js';
const box=(x=0)=>{const g=new T.BoxGeometry(1,1,1);try{return triangleVertices(g,new T.Matrix4().makeTranslation(x,0,0))}finally{g.dispose()}};
const near=(a,b,tol=1e-4)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);
test('boolean volumes union subtract intersect',()=>{const a=box(),b=box(.5);for(const [op,expected] of [['union',1.5],['subtract',.5],['intersect',.5]])near(Math.abs(signedVolume(booleanMesh(a,b,op).vertices)),expected)});
test('empty intersection preserves original by failing before commit',()=>assert.throws(()=>booleanMesh(box(),box(3),'intersect')));
test('reflection reverses winding and preserves volume',()=>{const a=box(.5),b=mirrored(a,0,2);near(signedVolume(a),signedVolume(b));near(Math.min(...b.filter((_,i)=>i%3===0)),3);near(Math.max(...b.filter((_,i)=>i%3===0)),4)});
test('rounded box changes geometry without changing outer unit size',()=>{const g=roundedBox(.12);try{g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3());near(size.x,1);near(size.y,1);assert.ok(g.attributes.position.count>36)}finally{g.dispose()}assert.throws(()=>roundedBox(.8))});
test('six axes can be controlled independently',()=>{for(let i=0;i<3;i++){const c=new T.PerspectiveCamera(42,1,.01,100),t=new T.Vector3();c.position.z=5;c.lookAt(t);const a=c.position.clone(),q=c.quaternion.clone(),tr=[0,0,0],rot=[0,0,0];tr[i]=1;cameraMotion(c,t,tr,rot);assert.ok(c.position.distanceTo(a)>0);assert.ok(q.angleTo(c.quaternion)<1e-6);tr[i]=0;rot[i]=1;const p=c.position.clone();cameraMotion(c,t,tr,rot);assert.ok(c.position.distanceTo(p)<1e-8);assert.ok(q.angleTo(c.quaternion)>.01)}});
test('orthographic transfer preserves view height',()=>{const p=new T.PerspectiveCamera(42,1,.01,100),o=new T.OrthographicCamera(-1,1,1,-1,.01,100),t=new T.Vector3();p.position.z=5;p.lookAt(t);const h=viewHeight(p,t);transferCamera(p,o,t,2);near(viewHeight(o,t),h);o.zoom=2;transferCamera(o,p,t,2);near(viewHeight(p,t),h/2)});
test('plane conversion and smart snap',()=>{for(const plane of ['XZ','XY','YZ'])assert.deepEqual(planePoint(pointWorld([2,3],plane,4),plane),[2,3]);const result=snapCandidates({raw:[.49,.03],plane:'XY',offset:0,cache:{edges:[[new T.Vector3(0,0,0),new T.Vector3(1,0,0)]],centers:[]},project:v=>[v.x*100,v.y*100]});assert.equal(result.label,'Kantenmitte');assert.deepEqual(result.p,[.5,0])});

test('open mesh and inconsistent winding rejected',()=>{const a=box();assert.doesNotThrow(()=>assertClosedInput(a));assert.throws(()=>assertClosedInput(a.slice(9)));const b=a.slice();[b[3],b[4],b[5],b[6],b[7],b[8]]=[b[6],b[7],b[8],b[3],b[4],b[5]];assert.throws(()=>assertClosedInput(b))});
