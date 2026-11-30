import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {rowanFitPoint,applyRowanBodyFit} from '../src/characters/rowanBodyFit.js';
import {applyRowanAppearance,ROWAN_EYES} from '../src/characters/rowanDetail.js';
import {createWalker} from '../src/valley-life.js';
import {newSave} from '../src/valley-core.js';
import {profile} from '../src/valley-world-life.js';
test('RC88 new unsaved avatar is Rowan; explicit saved styles stay as chosen',()=>{
 const s=newSave({id:'rc88',name:'Test',plotId:'HC-01'});
 assert.equal(createWalker(s).profile.style,'rowan');
 for(const style of ['realistic','cartoon','rowan'])assert.equal(createWalker({...s,life:{profile:{...profile(),style}}}).profile.style,style);
 assert.equal(profile().style,'realistic');
});
test('RC88 bounded torso warp keeps head, hands and feet unchanged',()=>{
 for(const build of ['slim','regular','athletic','stocky']){
  for(const p of [[.07,1.66,.07],[.31,.82,.02],[.11,.1,.1]])assert.deepEqual(rowanFitPoint(...p,build).position,p);
  for(let x=-.3;x<=.3;x+=.01)for(let y=.8;y<1.5;y+=.02){const r=rowanFitPoint(x,y,.1,build);assert.ok(r.jacobian[0]>.5&&r.jacobian[4]>.8&&r.position.every(Number.isFinite));}
 }
 assert.ok(rowanFitPoint(.14,1.15,.1,'slim').position[0]<.14);
 assert.ok(rowanFitPoint(.14,1.15,.1,'athletic').position[0]>.14);
});
test('RC88 shared mesh warped once, normals normalized, iris palette applied',()=>{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([.14,1.15,.1, .05,1.65,.08, .31,.8,0],3));
 g.setAttribute('normal',new T.Float32BufferAttribute([1,0,0,0,0,1,1,0,0],3));
 const m=new T.MeshStandardMaterial();m.name='Iris';const model=new T.Group();model.add(new T.SkinnedMesh(g,m),new T.SkinnedMesh(g,m));
 assert.equal(applyRowanBodyFit(model,'athletic'),'athletic');const x=g.attributes.position.getX(0);assert.ok(x>.14);applyRowanBodyFit(model,'athletic');assert.equal(g.attributes.position.getX(0),x);
 const n=g.attributes.normal;assert.ok(Math.abs(Math.hypot(n.getX(0),n.getY(0),n.getZ(0))-1)<1e-6);
 applyRowanAppearance(model,{eyes:'blue'});assert.equal(m.color.getHexString(),ROWAN_EYES.blue.slice(1));g.dispose();m.dispose();
});
