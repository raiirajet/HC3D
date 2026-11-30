import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {noseMap,applyNoseDetail,irisTexel,irisTexture,applyFaceSurfaces} from '../src/characters/rowanFaceDetail90.js';
test('RC90 local nose correction is bounded, identity outside support and orientation preserving',()=>{
 for(const p of [[.04,1.69,.08],[0,1.52,.08],[0,1.657,0]])assert.deepEqual(noseMap(...p).p,p);
 assert.ok(Math.abs(noseMap(0,1.657,.099).p[2]-.1022)<1e-8);
 for(let y=1.62;y<1.70;y+=.003)for(let z=.06;z<.14;z+=.003){const r=noseMap(0,y,z);assert.ok(r.zz>.7&&r.p.every(Number.isFinite))}
});
test('RC90 iris radial structure has seam continuity, dark rim, and correct texture sampling',()=>{
 for(let v=0;v<=1;v+=.1)assert.equal(irisTexel(0,v),irisTexel(1,v));
 assert.ok(irisTexel(.25,1)<irisTexel(.25,.55));assert.ok(new Set(Array.from({length:40},(_,i)=>irisTexel(i/40,.65))).size>5);
 const t=irisTexture(64);assert.equal(t.image.data.length,64*64*4);assert.equal(t.colorSpace,T.SRGBColorSpace);assert.equal(t.wrapT,T.ClampToEdgeWrapping);t.dispose();
});
test('RC90 actual mesh change preserves expression endpoint and does not double apply',()=>{
 const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute([0,1.657,.099],3),d=new T.Float32BufferAttribute([.003,.001,.002],3);
 g.setAttribute('position',p);g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1],3));g.morphAttributes.position=[d];g.morphTargetsRelative=true;
 const q=noseMap(p.getX(0)+d.getX(0),p.getY(0)+d.getY(0),p.getZ(0)+d.getZ(0)).p;
 const m=new T.MeshStandardMaterial(),root=new T.Group();root.add(new T.SkinnedMesh(g,m));
 assert.equal(applyNoseDetail(root),1);assert.equal(applyNoseDetail(root),0);
 for(let i=0;i<3;i++)assert.ok(Math.abs(p.array[i]+d.array[i]-q[i])<1e-6);g.dispose();m.dispose();
});
test('RC90 lip tones depend on selected skin and iris map is not reallocated',()=>{
 const root=new T.Group(),g=new T.BoxGeometry(),iris=new T.MeshStandardMaterial(),lip=new T.MeshStandardMaterial();iris.name='Iris';lip.name='V12 lower lip';root.add(new T.Mesh(g,iris),new T.Mesh(g,lip));
 assert.deepEqual(applyFaceSurfaces(root,{skin:'#f2c4a0'}),{iris:1,lips:1});const color=lip.color.clone(),map=iris.map;
 applyFaceSurfaces(root,{skin:'#70452f'});assert.ok(!lip.color.equals(color));assert.equal(iris.map,map);map.dispose();g.dispose();iris.dispose();lip.dispose();
});
