import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {previewLight96,applyPreviewLight96,characterEnvironment96,applyCharacterLight96,contactStyle96} from '../src/characters/rowanLight96.js';
import {characterContactShadow} from '../src/valley-character-light.js';
test('RC96 three distinct key-fill-rim profiles and material response',()=>{
 const lights={key:new T.DirectionalLight(),fill:new T.DirectionalLight(),rim:new T.DirectionalLight(),hemi:new T.HemisphereLight()},renderer={};
 for(const n of ['studio','daylight','evening']){const p=applyPreviewLight96(lights,renderer,n);assert.ok(lights.key.intensity>lights.fill.intensity);assert.equal(renderer.toneMappingExposure,p.exposure);assert.equal(lights.key.color.getHex(),p.keyColor)}
 assert.notEqual(previewLight96('evening').keyColor,previewLight96('daylight').keyColor);
 assert.ok(characterEnvironment96('Skin')<characterEnvironment96('V14 work hardware'));
 const root=new T.Group(),g=new T.BoxGeometry(),m=new T.MeshStandardMaterial();m.name='Skin';root.add(new T.Mesh(g,m));assert.equal(applyCharacterLight96(root).materials,1);assert.equal(m.envMapIntensity,.54);g.dispose();m.dispose()
});
test('RC96 foot contacts follow positions, fade in air and cost zero extra lights',()=>{
 const scene=new T.Scene(),shadow=characterContactShadow(scene),p={x:0,z:0,height:0};
 assert.equal(shadow.update(p,{footPositions:[{x:.1,y:.104,z:0},{x:-.1,y:.30,z:0}]}).feet,1);
 assert.equal(shadow.update(p,{quality:'low',footPositions:[{x:.1,y:.104,z:0}]}).feet,0);
 assert.equal(shadow.update(p,{jump:.3,footPositions:[{x:.1,y:.104,z:0}]}).feet,0);
 assert.ok(contactStyle96({jump:.3}).bodyOpacity<contactStyle96({jump:0}).bodyOpacity);assert.equal(shadow.update(null).feet,0);
 assert.equal(scene.children.length,3);shadow.dispose();assert.equal(scene.children.length,0)
});
