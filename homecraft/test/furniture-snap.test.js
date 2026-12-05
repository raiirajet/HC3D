import test from 'node:test';
import assert from 'node:assert/strict';
import {project,rectangle,wall,object,rooms,addOpening,smartFurniturePlacement,footprint,polygonInside,furnishRoom,magnetPoint,displaySettings} from '../src/core.js';
import {furnitureProfile,furnitureFront,snapFurnitureWall,wallFurniturePositions} from '../src/furniture-snap.js';
import {findFurniturePosition,furnitureFits} from '../src/studio-next.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
function setup(){const p=project(),l=p.levels[0];rectangle(l,{x:0,y:0},{x:8,y:6});return {p,l,r:rooms(l)[0]}}
test('RC163: sofa back faces all four walls; room-side gap and mirrored front are correct',()=>{
 const {p,l,r}=setup(),o=object('sofa',{x:4,y:3});
 for(const [raw,angle,front] of [[{x:4,y:.6},0,{x:0,y:1}],[{x:4,y:5.4},180,{x:0,y:-1}],[{x:.6,y:3},270,{x:1,y:0}],[{x:7.4,y:3},90,{x:-1,y:0}]]){
  const h=smartFurniturePlacement(l,p,o,raw,.25);assert.ok(h.wallId);near(h.rotation,angle);
  const c={...o,...h.point,rotation:h.rotation};assert.ok(polygonInside(r.points,footprint(c)));const f=furnitureFront(c);near(f.x,front.x);near(f.y,front.y);
  const mirror={...o,mirrorY:true},m=smartFurniturePlacement(l,p,mirror,raw,.25);assert.ok(m.wallId);const mf=furnitureFront({...mirror,rotation:m.rotation});near(mf.x,front.x);near(mf.y,front.y);
 }
});
test('RC163: diagonal and reversed thick walls, both sides',()=>{
 const w=wall({x:2,y:2},{x:8,y:8},.4),o=object('bed',{x:0,y:0}),l={walls:[w],objects:[]};
 for(const side of [1,-1]){const n={x:-Math.SQRT1_2*side,y:Math.SQRT1_2*side},raw={x:5+n.x*1.25,y:5+n.y*1.25},h=snapFurnitureWall(l,o,raw,.25);assert.ok(h);const f=furnitureFront({...o,rotation:h.rotation});near(f.x,n.x);near(f.y,n.y);near((h.x-5)*n.x+(h.y-5)*n.y,.2+o.depth/2+.025);const rev=snapFurnitureWall({...l,walls:[{...w,a:w.b,b:w.a}]},o,raw,.25);near(rev.x,h.x);near(rev.y,h.y);near(rev.rotation,h.rotation)}
});
test('RC164: openings, short walls, range, free objects and wall mounts',()=>{
 const w=wall({x:0,y:0},{x:8,y:0}),l={walls:[w],objects:[]},o=object('wardrobe',{x:0,y:0});addOpening(w,4,'door',1,2.1,0);
 assert.equal(snapFurnitureWall(l,o,{x:4,y:.4},.25),null);
 assert.equal(snapFurnitureWall(l,o,{x:2,y:2.5},.25),null);
 assert.equal(snapFurnitureWall({...l,walls:[wall({x:0,y:0},{x:.5,y:0})]},o,{x:.25,y:.4},.25),null);
 for(const k of ['table','rug','ceilinglamp','kitIsland','custom'])assert.equal(furnitureProfile({kind:k}).mode,'free');
 const m={...object('mirror',{x:1,y:.13}),elevation:1.2};const h=snapFurnitureWall(l,m,m,.25);assert.ok(h);near(h.y,.1+m.depth/2+.006);
});
test('RC165: manual override, group movement, no hidden anchors, no collision snap',()=>{
 const {p,l}=setup(),o=object('sofa',{x:4,y:3});o.rotation=37;
 const raw={x:4,y:.6};assert.equal(smartFurniturePlacement(l,p,o,raw,.25,{wallSnap:false}).rotation,37);
 const second=object('chair',{x:5,y:3});assert.equal(smartFurniturePlacement(l,p,o,raw,.25,{group:[o,second]}).rotation,37);
 l.objects.push({...object('table',{x:3.17,y:2.17}),hidden:true});assert.equal(magnetPoint(l,p,{x:3.17,y:2.17},.01),null);
 l.objects.push(object('sofa',{x:4,y:.575}));assert.equal(smartFurniturePlacement(l,p,o,raw,.25).wallId,undefined);
 assert.equal(displaySettings({}).furnitureWall,true);assert.equal(displaySettings({furnitureWall:false}).furnitureWall,false);
});
test('RC166: automatic layout and Valley purchase prefer wall-facing positions',()=>{
 const {l,r}=setup();const o=findFurniturePosition(l,'bed',r.id);assert.ok(o&&furnitureFits(l,r,o));assert.ok([...wallFurniturePositions(l,object('bed',{x:0,y:0}),r)].some(q=>Math.hypot(q.x-o.x,q.y-o.y)<1e-6&&q.rotation===o.rotation));
 const result=furnishRoom(l,r,'bedroom');assert.ok(result.objects.length>=2);const bed=result.objects.find(o=>o.kind==='bed');assert.ok(bed);assert.ok([...wallFurniturePositions(l,bed,r)].some(q=>Math.hypot(q.x-bed.x,q.y-bed.y)<1e-6&&q.rotation===bed.rotation));
});
