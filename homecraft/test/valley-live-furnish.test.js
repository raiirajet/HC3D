import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/valley-core.js';
import {project,rectangle,addOpening,object,rooms} from '../src/core.js';
import {makeDesign,placeBuilding} from '../src/valley-house.js';
import {createWalker,checkpoint} from '../src/valley-life.js';
import {applyLifeSession} from '../src/valley-storage.js';
import {FURNITURE_PRICES,ruleFor} from '../src/valley-economy.js';

function baseHomeSave(){
  const s=newSave({id:'furn-owner',name:'My Furnished House',plotId:'HC-01'});
  const p=project('Furnish Test');
  rectangle(p.levels[0],{x:0,y:0},{x:10,y:10});
  addOpening(p.levels[0].walls[0],5,'door',1,2.1,0);
  const d=makeDesign(p,'rev-f0');
  return placeBuilding(s,{saveId:s.id,plotId:s.plotId,landRevision:0,buildingRevision:0,design:d,transform:{x:s.rect.x+10,z:s.rect.z+12,rotation:0},requestId:'b0'});
}

test('furniture prices and economy entries exist for all catalog essentials',()=>{
  assert.equal(FURNITURE_PRICES.sofa, 320);
  assert.equal(FURNITURE_PRICES.tv, 280);
  assert.equal(ruleFor('furnBuy_tv').amount, -280);
  assert.equal(ruleFor('furnSell_tv').amount, 196);
  assert.ok(ruleFor('furnBuy_bed').furniture);
  assert.ok(ruleFor('furnSell_bed').furniture);
});

test('live buy mode purchases furniture and adds object directly to house building',()=>{
  const s=baseHomeSave();
  const initialBalance=s.balance;
  const initialBuildingRev=s.building.revision;
  const w=createWalker(s);
  
  const tvObj=object('tv',{x:4,y:4});
  const session={
    ...checkpoint(w),
    trade:{type:'furnBuy_tv',id:'buy:tv:1'},
    furnitureChange:{action:'add',object:tvObj}
  };

  const updated=applyLifeSession(s,session);
  assert.equal(updated.balance, initialBalance - 280);
  assert.equal(updated.building.revision, initialBuildingRev + 1);
  assert.ok(updated.building.design.source.levels[0].objects.some(o=>o.kind==='tv'&&o.id===tvObj.id));

  // Now rotate the TV +90 degrees via move action
  const w2=createWalker(updated);
  const rotatedTv={...tvObj,rotation:90};
  const sessionRotate={
    ...checkpoint(w2),
    furnitureChange:{action:'move',object:rotatedTv}
  };
  const rotatedSave=applyLifeSession(updated,sessionRotate);
  assert.equal(rotatedSave.building.revision, updated.building.revision + 1);
  const foundRotated=rotatedSave.building.design.source.levels[0].objects.find(o=>o.id===tvObj.id);
  assert.equal(foundRotated.rotation, 90);

  // Now sell the TV: refund 70% (196 HC) and remove from house
  const w3=createWalker(rotatedSave);
  const sessionSell={
    ...checkpoint(w3),
    trade:{type:'furnSell_tv',id:'sell:tv:1'},
    furnitureChange:{action:'remove',objectId:tvObj.id}
  };
  const soldSave=applyLifeSession(rotatedSave,sessionSell);
  assert.equal(soldSave.balance, rotatedSave.balance + 196);
  assert.equal(soldSave.building.design.source.levels[0].objects.some(o=>o.id===tvObj.id), false);
});

test('live room materials reuse planner IDs and persist independently without charging or changing walls',()=>{const s=baseHomeSave(),l=s.building.design.source.levels[0],r=rooms(l)[0],w=createWalker(s),change={action:'finish',levelId:l.id,roomId:r.id,floor:'photo-herringbone',ceiling:'photo-plaster',tileSize:3.4,rotation:45},session={...checkpoint(w),furnitureChange:change};const n=applyLifeSession(s,session),nl=n.building.design.source.levels[0],nr=rooms(nl)[0];assert.equal(n.balance,s.balance);assert.equal(n.building.revision,s.building.revision+1);assert.equal(nr.floor,'photo-herringbone');assert.equal(nr.ceiling,'photo-plaster');assert.equal(nr.tileSize,3.4);assert.equal(nr.rotation,45);assert.deepEqual(nl.walls,l.walls);assert.notEqual(rooms(l)[0].floor,nr.floor);assert.throws(()=>applyLifeSession(s,{...session,furnitureChange:{...change,floor:'unknown'}}));assert.throws(()=>applyLifeSession(s,{...session,furnitureChange:{...change,roomId:'unknown'}}));assert.throws(()=>applyLifeSession(s,{...session,furnitureChange:{...change,tileSize:0}}));});
