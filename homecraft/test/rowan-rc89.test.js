import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {jawMap,applyRowanFaceFit} from '../src/characters/rowanFaceFit.js';
import {applyRowanPBR} from '../src/environment/pbr-library.js';
test('RC89 jaw variation preserves eyes, neck and identity outside lower face',()=>{
 for(const face of ['soft','angular','round'])for(const p of [[.04,1.69,.08],[.05,1.52,.03],[.1,.95,.1]])assert.deepEqual(jawMap(...p,face).p,p);
 assert.ok(jawMap(.055,1.594,.08,'angular').p[0]>.055);
 assert.ok(jawMap(.055,1.594,.08,'round').p[0]<.055);
});
test('RC89 relative expression endpoint stays consistent under face fit',()=>{
 const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute([.055,1.594,.08],3),d=new T.Float32BufferAttribute([.002,-.012,.001],3);
 g.setAttribute('position',p);g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1],3));g.morphAttributes.position=[d];g.morphTargetsRelative=true;
 const x=p.getX(0),y=p.getY(0),z=p.getZ(0),q=jawMap(x+d.getX(0),y+d.getY(0),z+d.getZ(0),'angular').p;
 const mat=new T.MeshStandardMaterial(),model=new T.Group();model.add(new T.SkinnedMesh(g,mat));assert.equal(applyRowanFaceFit(model,'angular'),'angular');
 for(let k=0;k<3;k++)assert.ok(Math.abs(p.array[k]+d.array[k]-q[k])<1e-6);
 const nx=p.getX(0);applyRowanFaceFit(model,'angular');assert.equal(p.getX(0),nx);g.dispose();mat.dispose();
});
test('RC89 preserves original fabric normal and roughness textures on medium/high',()=>{
 const normal=new T.Texture(),rough=new T.Texture(),m=new T.MeshStandardMaterial({normalMap:normal,roughnessMap:rough});m.name='V14 street top';
 const g=new T.BoxGeometry(),root=new T.Group();root.add(new T.Mesh(g,m));assert.equal(applyRowanPBR(root,'high'),1);assert.equal(m.normalMap,normal);assert.equal(m.roughnessMap,rough);assert.equal(m.userData.rowanAuthoredSurface,true);g.dispose();m.dispose();normal.dispose();rough.dispose();
});
