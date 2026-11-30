import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {clothKind,clothSample,clothMaps,garmentShade,applyCloth93} from '../src/characters/rowanCloth93.js';
test('RC93 maps the actual V14 modules to differentiated materials',()=>{
 assert.equal(clothKind('V14 street pants'),'denim');assert.equal(clothKind('V14 sport top'),'sport');assert.equal(clothKind('V14 gear-jacket zipper'),'zipper');assert.equal(clothKind('V14 work hardware'),null);assert.equal(clothKind('Skin'),null);
 for(const k of ['cotton','denim','canvas','sport','knit','leather','rubber','stitch','zipper']){assert.deepEqual(clothSample(k,.25,.75),clothSample(k,1.25,-.25));const t=clothMaps(k,2);assert.equal(t.map.image.width,32);assert.equal(t.map.colorSpace,T.SRGBColorSpace);assert.equal(t.normalMap.colorSpace,T.NoColorSpace);for(const x of Object.values(t))x.dispose()}
 assert.notDeepEqual(clothSample('denim',.34,.27),clothSample('sport',.34,.27));
});
test('RC93 garment color detail preserves topology, shared maps and hardware',()=>{
 const root=new T.Group(),gs=[],ms=[];
 for(const name of ['V14 street pants','V14 street pants','V14 gear-jacket zipper','V14 work hardware','Skin']){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([.11,.52,.08],3));const m=new T.MeshStandardMaterial();m.name=name;root.add(new T.SkinnedMesh(g,m));gs.push(g);ms.push(m)}
 const first=applyCloth93(root,1);assert.equal(first.materials,3);assert.equal(first.geometries,2);assert.equal(ms[0].map,ms[1].map);assert.equal(ms[2].metalness,.65);assert.equal(ms[3].map,null);assert.equal(ms[4].map,null);assert.ok(Math.abs(gs[0].attributes.position.getY(0)-.52)<1e-6);assert.ok(garmentShade('V14 street pants',.11,.52,.08)<=1);assert.equal(applyCloth93(root,1).geometries,0);for(const t of new Set(ms.flatMap(m=>[m.map,m.normalMap,m.roughnessMap]).filter(Boolean)))t.dispose();for(const m of ms)m.dispose();for(const g of gs)g.dispose()
});
