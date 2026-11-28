import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/valley-core.js';
import {project,rectangle,addOpening,object} from '../src/core.js';
import {makeDesign,placeBuilding} from '../src/valley-house.js';
import {createWalker,nearAction,interact,tickWalker,interactions,furnitureTarget,localToWorld} from '../src/valley-life.js';
import {poseFor} from '../src/valley-world-life.js';

function makeHouseWithFurniture(kind='tv'){
  const s=newSave({id:'life-furniture',name:'Test House',plotId:'HC-01'});
  const p=project('Furniture Test');
  rectangle(p.levels[0],{x:0,y:0},{x:10,y:10});
  addOpening(p.levels[0].walls[0],5,'door',1,2.1,0);
  p.levels[0].objects.push(object(kind,{x:3,y:3}));
  const d=makeDesign(p,'rev1');
  return placeBuilding(s,{saveId:s.id,plotId:s.plotId,landRevision:0,buildingRevision:0,design:d,transform:{x:s.rect.x+10,z:s.rect.z+12,rotation:0},requestId:'b1'});
}

test('expanded furniture interactions dictionary has all expected objects and sound cues',()=>{
  const expected=['bed','single','sofa','armchair','chair','bench','fridge','kitchen','oven','hob','shower','bath','basin','sink','toilet','tv','desk','shelf','plant','washer'];
  for(const k of expected){
    assert.ok(interactions[k], 'missing interaction: '+k);
    assert.ok(['energy','comfort','hunger','hygiene'].includes(interactions[k][0]));
    assert.ok(typeof interactions[k][1]==='number'&&interactions[k][1]>0);
    assert.ok(typeof interactions[k][2]==='string');
    assert.ok(typeof interactions[k][3]==='string');
  }
});

test('poseFor resolves sitting, sleeping and use poses for all actions',()=>{
  assert.equal(poseFor('Schlafen'),'sleep');
  assert.equal(poseFor('Fernsehen'),'sit');
  assert.equal(poseFor('Am Computer arbeiten'),'sit');
  assert.equal(poseFor('Buch lesen'),'sit');
  assert.equal(poseFor('Hinsetzen'),'sit');
  assert.equal(poseFor('Toilette benutzen'),'sit');
  assert.equal(poseFor('Mahlzeit kochen'),'use');
  assert.equal(poseFor('Pflanze giessen'),'use');
  assert.equal(poseFor('Wäsche waschen'),'use');
  assert.equal(poseFor(''),'idle');
  assert.equal(poseFor(null),'idle');
});

test('interacting with furniture positions avatar at target contact point and triggers sound',()=>{
  const s=makeHouseWithFurniture('tv');
  const w=createWalker(s);
  const tvObj=s.building.design.source.levels[0].objects.find(o=>o.kind==='tv');
  const pt=localToWorld(s.building,tvObj.x,tvObj.y);w.state={...w.state,...pt,height:0,level:s.building.design.source.levels[0].id};
  const action=nearAction(w);
  assert.ok(action);
  assert.equal(action.kind,'furniture');
  assert.equal(action.label,'Fernsehen');
  const res=interact(w);
  assert.equal(res.sound,'tv');
  assert.ok(w.action);
  assert.equal(w.action.label,'Fernsehen');
  assert.ok(w.actionTarget);
  assert.equal(w.actionTarget.pose,'use');
  assert.ok(Number.isFinite(w.actionTarget.x));
  assert.ok(Number.isFinite(w.actionTarget.z));
  
  // Complete action
  w.action.remaining=0.05;
  assert.equal(tickWalker(w,0.1,false),'Fernsehen abgeschlossen.');
  assert.equal(w.action,null);
  assert.equal(w.actionTarget,null);
});
