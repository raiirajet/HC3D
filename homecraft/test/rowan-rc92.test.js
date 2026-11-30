import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {skinSample,skinRegion,skinMaps,applySkin92} from '../src/characters/rowanSkin92.js';
import {frameMetrics} from '../src/environment/frameBudget.js';
test('RC92 skin pores are periodic, bounded and nonmetallic',()=>{
 assert.deepEqual(skinSample(.25,.75),skinSample(1.25,-.25));
 assert.ok(new Set(Array.from({length:100},(_,i)=>skinSample(i/100,.4).height)).size>10);
 for(const lod of [0,1,2]){const m=skinMaps(lod);assert.equal(m.map.image.width,[256,128,64][lod]);assert.equal(m.map.colorSpace,T.SRGBColorSpace);assert.equal(m.normalMap.colorSpace,T.NoColorSpace);for(let i=2;i<m.roughnessMap.image.data.length;i+=4)assert.equal(m.roughnessMap.image.data[i],0);for(const t of Object.values(m))t.dispose()}
});
test('RC92 regional skin pigmentation, existing colour preserved and no geometry changes',()=>{
 const root=new T.Group(),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([.054,1.645,.09],3));g.setAttribute('color',new T.Float32BufferAttribute([.9,.8,.7],3));
 const m=new T.MeshStandardMaterial();m.name='Rowan V11 continuous skin';root.add(new T.SkinnedMesh(g,m));
 assert.deepEqual(applySkin92(root,2),{materials:1,geometries:1,lod:2});assert.equal(m.normalMap,null);assert.ok(g.attributes.color.getY(0)<.8);assert.ok(Math.abs(g.attributes.position.getX(0)-.054)<1e-6);
 assert.deepEqual(applySkin92(root,2),{materials:1,geometries:0,lod:2});assert.ok(skinRegion(.054,1.645,.09)[1]<skinRegion(0,.3,0)[1]);m.map.dispose();m.dispose();g.dispose();
});
test('RC92 performance reports slow rendered frames instead of silently discarding them',()=>{const m=frameMetrics([1200,1800,2500]);assert.equal(m.p50,1800);assert.equal(m.p95,2500);assert.equal(m.max,2500);assert.equal(frameMetrics([NaN,0,10001]).p95,0)});
