import test from 'node:test';import assert from 'node:assert/strict';import {template,validate,rooms,stairLinks,templateChoices} from '../src/core.js';import {combinedRoof} from '../src/roof-bodies.js';
test('HomeCraft signature house is editable and independently instantiated',()=>{const a=template('homecraft-signature','HomeCraft Haus'),b=template('homecraft-signature','Kopie');assert.notEqual(a.id,b.id);assert.equal(validate(JSON.parse(JSON.stringify(a))).levels.length,2);assert.ok(a.levels.every(l=>l.walls.length>=10));assert.ok(a.levels.every(l=>rooms(l).length>=3));assert.ok(a.levels[0].walls.some(w=>w.openings.some(o=>o.width===2.5)));assert.ok(a.levels[0].objects.some(o=>o.kind==='stair'&&o.targetLevel===a.levels[1].id));assert.equal(a.parcel.width,24);assert.equal(a.roofBodies[0].type,'hip');assert.ok(a.roofBodies.some(r=>r.type==='shed'));assert.ok(combinedRoof(a).pieces.length>=4);assert.ok(templateChoices.length>=10);assert.ok(!a.levels[0].walls.some(w=>b.levels[0].walls.some(x=>x.id===w.id)));});

import {wallCells} from '../src/core.js';
import {facadePieces} from '../src/facade.js';
test('signature openings leave real unobstructed wall cells on all four orientations',()=>{
 const p=template('homecraft-signature','Fassadenprüfung');
 const sides=new Set();
 for(const l of p.levels)for(const w of l.walls.filter(w=>w.role==='exterior'&&w.openings.length)){
  const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y,L=Math.hypot(dx,dy);
  sides.add(Math.abs(dx)>Math.abs(dy)?(w.a.y<1?'north':'south'):(w.a.x<1?'west':'east'));
  const cells=wallCells(w),area=cells.reduce((a,c)=>a+c.width*c.height,0);
  assert.ok(Math.abs(area-(L*w.height-w.openings.reduce((a,o)=>a+o.width*o.height,0)))<1e-5);
  const panels=facadePieces({...w,facade:[{u0:0,u1:1,v0:0,v1:1,side:1},{u0:0,u1:1,v0:0,v1:1,side:-1}]},cells);
  for(const o of w.openings)for(const c of [...cells,...panels]){
   const x=Math.min(c.x+c.width/2,o.t+o.width/2)-Math.max(c.x-c.width/2,o.t-o.width/2);
   const y=Math.min(c.y+c.height/2,o.bottom+o.height)-Math.max(c.y-c.height/2,o.bottom);
   assert.ok(x<=1e-7||y<=1e-7,'solid overlaps opening '+o.id)
  }
 }
 assert.equal(sides.size,4);
 const upper=p.levels[1];assert.ok(upper.walls.filter(w=>w.role==='exterior').every(w=>w.openings.length>=3));
});
