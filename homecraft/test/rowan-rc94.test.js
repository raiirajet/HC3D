import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {digitAngles94,applyNails94,HAND_POSES94} from '../src/characters/rowanHand94.js';
import {createRowanHands} from '../src/characters/rowanDetail.js';
test('RC94 independent digit flexion, mirrored thumb and bounded angles',()=>{
 assert.equal(HAND_POSES94.length,8);assert.ok(digitAngles94('point',0)[0]<.1);assert.ok(digitAngles94('point',1)[0]>.9);
 assert.ok(digitAngles94('fist',3)[0]>digitAngles94('fist',0)[0]);assert.equal(digitAngles94('pinch',4,false,'L')[1],-digitAngles94('pinch',4,false,'R')[1]);
 for(const pose of HAND_POSES94)for(let i=0;i<5;i++)for(const mid of [false,true])assert.ok(digitAngles94(pose,i,mid).every(x=>Number.isFinite(x)&&Math.abs(x)<1.3));
});
test('RC94 20 bone controller settles, restores base and does not drift',()=>{
 const root=new T.Group();for(const side of ['L','R']){const hand=new T.Bone();hand.name=side+'Hand';root.add(hand);for(let i=0;i<5;i++){const b=new T.Bone(),m=new T.Bone();b.name=side+'Finger'+i;m.name=b.name+'Mid';hand.add(b);b.add(m)}}
 const hands=createRowanHands(root),b=root.getObjectByName('RFinger1');let r;
 for(let i=0;i<20;i++){hands.restore();r=hands.apply(.05,{pose:'fist'})}assert.equal(r.joints,20);assert.ok(r.settled);assert.ok(b.rotation.x>.9);const q=b.quaternion.clone();hands.restore();assert.ok(b.quaternion.angleTo(new T.Quaternion())<1e-6);hands.apply(0,{pose:'fist'});assert.ok(q.angleTo(b.quaternion)<1e-6);
 for(let i=0;i<20;i++){hands.restore();hands.apply(.05,{pose:'wave',rightOnly:true})}assert.ok(root.getObjectByName('LFinger3').rotation.x>root.getObjectByName('RFinger3').rotation.x);
});
test('RC94 nail colour follows skin and retains skinned geometry',()=>{
 const root=new T.Group(),b=new T.Bone();b.name='RFinger0Mid';root.add(b);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,.7,0,0,.71,0],3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,0,0,0,0,0,0,0],4));g.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0,1,0,0,0],4));
 const m=new T.MeshStandardMaterial();m.name='Fingernails';const o=new T.SkinnedMesh(g,m);root.add(o);o.bind(new T.Skeleton([b]));const r=applyNails94(root,'#70452f');assert.deepEqual(r,{materials:1,vertices:2,digits:1});assert.ok(g.attributes.color.getY(0)>g.attributes.color.getY(1));assert.equal(m.metalness,0);assert.equal(applyNails94(root).vertices,0);g.dispose();m.dispose();o.skeleton.dispose();
});
