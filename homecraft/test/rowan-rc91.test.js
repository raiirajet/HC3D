import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {hairSample,hairMaps,hairlineShade,applyHair91} from '../src/characters/rowanHair91.js';
test('RC91 periodic strand maps and distinct flow profiles',()=>{
 for(const style of ['short','long','bun','wavy']){
  assert.deepEqual(hairSample(style,.25,.75),hairSample(style,1.25,-.25));
  const s=hairSample(style,.3,.7);assert.ok(s.roughness>=.43&&s.roughness<=.75);
 }
 assert.notDeepEqual(hairSample('short',.34,.26),hairSample('wavy',.34,.26));
 const maps=hairMaps('wavy',2);assert.equal(maps.map.image.width,128);assert.equal(maps.map.colorSpace,T.SRGBColorSpace);assert.equal(maps.normalMap.colorSpace,T.NoColorSpace);
 for(const t of Object.values(maps))t.dispose();
});
test('RC91 hairline pigment bounded; only hair geometry changes, maps shared, no double fit',()=>{
 const root=new T.Group(),mats=[],geoms=[];
 for(const name of ['V13 hair short','V13 hair short highlight','Skin']){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([.1,1.74,.08],3));g.setAttribute('normal',new T.Float32BufferAttribute([1,0,0],3));
  const m=new T.MeshStandardMaterial();m.name=name;root.add(new T.SkinnedMesh(g,m));mats.push(m);geoms.push(g);
 }
 assert.deepEqual(applyHair91(root,1),{materials:2,geometries:2});assert.equal(mats[0].map,mats[1].map);
 assert.ok(geoms[0].attributes.position.getX(0)>.1);assert.equal(geoms[2].attributes.color,undefined);
 assert.ok(hairlineShade(.04,1.72,.08)<hairlineShade(.04,1.80,.08));
 const x=geoms[0].attributes.position.getX(0);assert.deepEqual(applyHair91(root,1),{materials:2,geometries:0});assert.equal(geoms[0].attributes.position.getX(0),x);
 for(const t of [mats[0].map,mats[0].normalMap,mats[0].roughnessMap])t.dispose();for(const m of mats)m.dispose();for(const g of geoms)g.dispose();
});
