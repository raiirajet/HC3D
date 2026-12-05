import test from 'node:test';
import assert from 'node:assert/strict';
import {project,level,wall,rectangle,insertWall,rooms,object,addOpening,dist,dimensionNotes,resolvedNotes,moveVertex,stairLinks,copy} from '../src/core.js';
import {junctionSnap,constructionAudit,wallClearDistance,stairConnectionReport} from '../src/construction-smart.js';
import {repairGaps} from '../src/studio-next.js';
import {preciseWall,stairAdvice} from '../src/studio-advanced.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('RC171: exact diagonal T snap, crossing and explicit angle lock',()=>{
 const w=wall({x:0,y:0},{x:6,y:6}),v=wall({x:0,y:6},{x:6,y:0});
 const h=junctionSnap([w,v],{x:3.04,y:3.02},.2);assert.equal(h.kind,'crossing');near(h.point.x,3);near(h.point.y,3);
 const q=junctionSnap([w],{x:3.04,y:2.97},.2,{start:{x:0,y:3},angle:90});near(q.point.x,3);near(q.point.y,3);
 assert.equal(junctionSnap([w],{x:3,y:3},.2,{excludeWall:w.id}),null);
});
test('RC171: unique T gap repaired without changing original or target wall',()=>{
 const l=level();rectangle(l,{x:0,y:0},{x:6,y:4});const w=insertWall(l,{x:3,y:.06},{x:3,y:4});const before=JSON.stringify(l);
 const q=repairGaps(l,.08);assert.equal(q.repairs.length,1);assert.equal(q.repairs[0].kind,'T');near(q.draft.walls.find(v=>v.id===w.id).a.y,0);assert.equal(rooms(q.draft).length,2);assert.equal(JSON.stringify(l),before);assert.equal(repairGaps(l,.08,{includeT:false}).repairs.length,0);
 assert.ok(constructionAudit(l).some(q=>q.title==='Wandanschluss mit Lücke'));
});
test('RC172: very thick walls cannot create an inverted phantom room',()=>{
 const l=level();rectangle(l,{x:0,y:0},{x:1,y:1});for(const w of l.walls)w.thickness=1.5;assert.equal(rooms(l).length,0);
});
test('RC172: linked room dimensions survive geometry edits without room metadata',()=>{
 const p=project(),l=p.levels[0];rectangle(l,{x:0,y:0},{x:6,y:4});const r=rooms(l)[0];dimensionNotes(l,{type:'room',id:r.id},p);
 moveVertex(p,l,{type:'wall',id:l.walls[0].id},1,{x:7,y:0});assert.equal(resolvedNotes(l,p).length,4);assert.equal(l.notes[0].ref.id,rooms(l)[0].id);
});
test('RC173: respect explicitly selected upper floor, account for stair elevation',()=>{
 const p=project(),l=p.levels[0],u=level('OG',2.8),v=level('DG',5.6);p.levels.push(u,v);rectangle(u,{x:0,y:0},{x:8,y:8});rectangle(v,{x:0,y:0},{x:8,y:8});
 const o=object('stair',{x:4,y:4});o.elevation=.2;o.targetLevel=u.id;l.objects=[o];
 const a=stairAdvice(p,l,o);near(a.rise,2.6);assert.equal(a.object.targetLevel,u.id);assert.ok(a.linked);near(stairLinks(p)[0].rise,2.6);
 const b=stairAdvice(p,l,o,null,v.id);assert.equal(b.object.targetLevel,v.id);assert.equal(b.canApply,false);assert.ok(b.warnings.some(x=>x.includes('Zwischengeschoss')));
 assert.throws(()=>stairAdvice(p,l,o,null,l.id));assert.equal(o.targetLevel,u.id);
});
test('RC174: clear parallel gap accounts for both wall thicknesses',()=>{
 const l=level(),w=insertWall(l,{x:0,y:0},{x:4,y:0}),v=insertWall(l,{x:0,y:5},{x:4,y:5});w.thickness=.3;v.thickness=.2;
 preciseWall(l,w,{length:4,angle:0,reference:v,gap:2,clearGap:true});near(wallClearDistance(w,v).clear,2);near(dist(w.a,w.b),4);
});
test('RC174: precision failure does not move original wall or lose door',()=>{
 const l=level(),w=insertWall(l,{x:0,y:0},{x:5,y:0});addOpening(w,4,'door',.9,2.1,0);const before=JSON.stringify(l);
 assert.throws(()=>preciseWall(l,w,{length:3,angle:0}));assert.equal(JSON.stringify(l),before);
 l.walls.push(wall({x:1,y:0},{x:3,y:0}));assert.ok(constructionAudit(l).some(q=>q.title==='Überlappende Wandachsen'));
});
