import test from 'node:test';
import assert from 'node:assert/strict';
import {project,level,rectangle,object,wall,addOpening,rooms,copy,furniturePlacementReport,furnitureMoveReport,newFurnitureConflicts,furnitureConflictAudit,displaySettings,smartFurniturePlacement} from '../src/core.js';
import {furnitureFits,findFurniturePosition} from '../src/studio-next.js';
import {projectCheck} from '../src/project-check.js';
function fixture(){const p=project(),l=p.levels[0];rectangle(l,{x:0,y:0},{x:8,y:6});return {p,l,r:rooms(l)[0]}}
const codes=(l,o,opts)=>furniturePlacementReport(l,o,opts).issues.map(q=>q.code);
test('RC167: rotated wall volume and room height, independent vertical intervals',()=>{
 const {l}=fixture(),chair=object('chair',{x:4,y:0.1});assert.ok(codes(l,chair).includes('wall'));
 const w=wall({x:0,y:0},{x:5,y:5},.3),open=level();open.walls=[w];assert.ok(codes(open,{...chair,x:2,y:2,rotation:37}).includes('wall'));
 const a=object('table',{x:3,y:3});l.objects=[a];const b=object('chair',{x:3,y:3});assert.equal(furniturePlacementReport(l,b).ok,false);assert.equal(furniturePlacementReport(l,{...b,elevation:1}).ok,true);assert.ok(codes(l,{...b,x:5,elevation:2}).includes('height'));assert.ok(codes(l,{...b,x:5,elevation:-.1}).includes('floor'));
});
test('RC167: thin rugs may overlap furniture, not walls; hidden objects do not block',()=>{
 const {l}=fixture(),table=object('table',{x:3,y:3}),rug=object('rug',{x:3,y:3});l.objects=[table];assert.ok(furniturePlacementReport(l,rug).ok);assert.ok(codes(l,{...rug,y:.1}).includes('wall'));const sofa=object('sofa',{x:3,y:3});assert.equal(furniturePlacementReport(l,sofa).ok,false);table.hidden=true;assert.equal(furniturePlacementReport(l,sofa).ok,true);
});
test('RC168: door clearance, hinge direction, sliding and windows',()=>{
 const {l}=fixture(),w=l.walls[0],door=addOpening(w,4,'door',1.2,2.1,0);door.hinge='left';door.swing='in';
 const tiny={...object('chair',{x:3.7,y:1}),width:.15,depth:.15,height:.7};assert.ok(codes(l,tiny).includes('door-swing'));door.swing='out';assert.ok(!codes(l,tiny).includes('door-swing'));door.swing='in';door.style='sliding';assert.ok(!codes(l,tiny).includes('door-swing'));assert.ok(codes(l,{...tiny,x:4,y:.3}).includes('door-access'));
 const win=addOpening(w,1.5,'window',1,1,.9);assert.ok(win);assert.ok(codes(l,{...tiny,x:1.5,y:0,elevation:1}).includes('window'));assert.ok(!codes(l,{...tiny,x:1.5,y:.35,elevation:0,height:.3}).includes('window'));
});
test('RC169: rejected drag does not mutate, moving group excludes original members',()=>{
 const {l}=fixture(),a=object('chair',{x:2,y:2}),b=object('chair',{x:3,y:2}),c=object('table',{x:5,y:2});l.objects=[a,b,c];const before=JSON.stringify(l);
 assert.equal(furnitureMoveReport(l,a,[a,b],{point:{x:4,y:2},rotation:0}).ok,false);assert.equal(furnitureMoveReport(l,a,[a,b],{point:{x:2,y:4},rotation:0}).ok,true);assert.equal(JSON.stringify(l),before);
});
test('RC169: project delta allows legacy conflicts and reports new geometry',()=>{
 const {p,l}=fixture(),a=object('chair',{x:2,y:2}),b=object('chair',{x:2,y:2});l.objects=[a,b];const before=copy(p);a.color='#ffffff';assert.deepEqual(newFurnitureConflicts(before,p),[]);a.y=0;assert.ok(newFurnitureConflicts(before,p).some(q=>q.code==='wall'));assert.ok(projectCheck(p).some(q=>q.title==='Möbel in Wand'));assert.ok(furnitureConflictAudit(l,0).limited);assert.equal(displaySettings({}).furnitureCollision,true);
});
test('RC170: shared purchase checks and wall snap avoid occupied space',()=>{
 const {p,l,r}=fixture(),o=findFurniturePosition(l,'bed',r.id);assert.ok(o&&furnitureFits(l,r,o));l.objects.push(o);const n=findFurniturePosition(l,'wardrobe',r.id);assert.ok(n&&furnitureFits(l,r,n));assert.equal(furnitureFits(l,r,{...n,x:o.x,y:o.y}),false);const sofa=object('sofa',{x:4,y:3}),blocked=object('sofa',{x:4,y:.575});l.objects=[blocked];assert.equal(smartFurniturePlacement(l,p,sofa,{x:4,y:.6},.25).wallId,undefined);
});
