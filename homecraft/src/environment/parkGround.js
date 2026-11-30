import * as T from 'three';
import {tileNoise} from './textures.js';
import {landscapeSample} from './natureSpec.js';
import {seeded} from './assetRegistry.js';
export function grassClump(variant=0,level=0){
 const rand=seeded(448+variant*103),p=[],uv=[],colors=[],count=[15,8,4][level],steps=[4,3,2][level];
 for(let k=0;k<count;k++){let a=k*2.399+rand()*.7,dx=Math.cos(a),dz=Math.sin(a),h=(variant%2===0?.065:.15)+rand()*(variant%2===0?.115:.24),w=.004+rand()*.008,lean=.035+rand()*.12,ox=(rand()-.5)*.13,oz=(rand()-.5)*.13;
 const pt=(t,s)=>[ox+dx*lean*t*t+dz*w*(1-t)*s,h*t,oz+dz*lean*t*t-dx*w*(1-t)*s];
 const mix=(a,b,t)=>a+(b-a)*t;
 const put=(t,s)=>{p.push(...pt(t,s));uv.push((s+1)/2,t);let light=.50+t*.50;colors.push(light*mix(.68,1.08,t),light*mix(.92,1.25,t),light*mix(.62,.65,t))};
 for(let j=0;j<steps;j++){let t=j/steps,u=(j+1)/steps;put(t,-1);put(t,1);put(u,j===steps-1?0:1);if(j!==steps-1){put(t,-1);put(u,1);put(u,-1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();g.boundingSphere.radius+=.25;return g
}
export function groundColor(x,z,y=0){const broad=tileNoise(x/128,z/128,5,17),patch=tileNoise(x/128,z/128,21,47),fine=tileNoise(x/128,z/128,53,71),v=(broad-.5)*.65+(patch-.5)*.27+(fine-.5)*.08;const a=landscapeSample(x,z,y),c=new T.Color().setHSL(.249+v*.10,.39+v*.15,.53+v*.14);return c.lerp(new T.Color(0x9d8868),a.earth*.62).lerp(new T.Color(0x89928c),a.rock*.55)}
export function windMaterial(material,wind,time){
 material.onBeforeCompile=s=>{s.uniforms.parkWind=wind;s.uniforms.parkTime=time;s.vertexShader='uniform float parkWind; uniform float parkTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph=parkTime*2.0+instanceMatrix[3].x*.73+instanceMatrix[3].z*.51; transformed.x += sin(ph)*position.y*position.y*(.24+min(parkWind,2.0)*.52); transformed.z += cos(ph*.73)*position.y*position.y*.32*(.24+min(parkWind,2.0)*.52);\n#endif')};material.customProgramCacheKey=()=> 'park-wind-v17';return material
}
