import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/valley-core.js';
import {project,rectangle,addOpening,object} from '../src/core.js';
import {makeDesign,placeBuilding} from '../src/valley-house.js';
import {householdMemberSchedule} from '../src/valley-family-render.js';
import {isHousehold,guestPositionAllowed} from '../src/valley-access.js';

function makeHouseForFamily(){
  const s=newSave({id:'owner1',name:'Family Home',plotId:'HC-01'});
  const p=project('Family Villa');
  rectangle(p.levels[0],{x:0,y:0},{x:12,y:10});
  addOpening(p.levels[0].walls[0],5,'door',1,2.1,0);
  p.levels[0].objects.push(
    object('bed',{x:3,y:4}),
    object('sofa',{x:8,y:3}),
    object('kitchen',{x:2,y:8}),
    object('table',{x:6,y:7})
  );
  const d=makeDesign(p,'rev-fam');
  return placeBuilding(s,{saveId:s.id,plotId:s.plotId,landRevision:0,buildingRevision:0,design:d,transform:{x:s.rect.x+10,z:s.rect.z+12,rotation:0},requestId:'bfam'});
}

test('household members have access to private property and interior',()=>{
  const s=makeHouseForFamily();
  assert.ok(isHousehold(s,'household:partner'));
  assert.ok(isHousehold(s,'household:child-1'));
  assert.ok(guestPositionAllowed(s,'household:partner',s.rect.x+5,s.rect.z+5));
  assert.equal(guestPositionAllowed(s,'stranger',s.rect.x+5,s.rect.z+5),false);
});

test('household members autonomously navigate and pick activities according to time of day',()=>{
  const s=makeHouseForFamily();
  const partner={id:'partner',kind:'partner',name:'Mila'};
  const child={id:'child-1',kind:'child',name:'Leo'};
  const cat={id:'cat-1',kind:'cat',name:'Milo'};

  // 1. Night (23:00 / minute 1380): Partner sleeps in bed
  const nightPartner=householdMemberSchedule(s,partner,0,1380);
  assert.equal(nightPartner.indoor,true);
  assert.equal(nightPartner.action,'Schlafen');
  assert.equal(nightPartner.moving,false);
  assert.ok(Number.isFinite(nightPartner.x));
  assert.ok(Number.isFinite(nightPartner.z));

  // 1b. Night for pet: sleeps indoors near the bed
  const nightPet=householdMemberSchedule(s,cat,1,1380);
  assert.equal(nightPet.indoor,true);
  assert.equal(nightPet.petSleeping,true);

  // 2. Morning (08:00 / minute 480): Partner eats breakfast in dining/kitchen area
  const morningPartner=householdMemberSchedule(s,partner,0,480);
  assert.equal(morningPartner.indoor,true);
  assert.equal(morningPartner.action,'Essen');

  // 3. Evening (19:00 / minute 1140): Relaxes on sofa
  const eveningPartner=householdMemberSchedule(s,partner,0,1140);
  assert.equal(eveningPartner.indoor,true);
  assert.equal(eveningPartner.action,'Entspannen');

  // 4. Without house: falls back gracefully to outdoor yard
  const emptySave=newSave({id:'owner2',name:'Empty Land',plotId:'HC-02'});
  const outdoor=householdMemberSchedule(emptySave,partner,0,1140);
  assert.equal(outdoor.indoor,false);
  assert.equal(outdoor.action,null);
  assert.ok(outdoor.moving);
});
