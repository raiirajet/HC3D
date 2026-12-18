import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {decodeHDR,sampleHDR} from './hdr.js';
import {traceMaterial,mappedNormal,dielectricDirection} from './trace-material.js';
export function skyRadiance(direction,kind='atelier'){
 const y=Math.max(0,direction.y),h=1-y,sun=new T.Vector3(.65,.72,.4).normalize(),spot=Math.pow(Math.max(0,direction.dot(sun)),96)*9;
 if(direction.y<0)return new T.Vector3(.13,.13,.13);
 if(kind==='dusk')return new T.Vector3(.22+.7*h+spot,.15+.22*h+spot*.45,.35+.1*h+spot*.16);
 if(kind==='daylight')return new T.Vector3(.35+.32*h+spot,.55+.25*h+spot*.93,.95+.12*h+spot*.8);
 const strip=Math.pow(Math.max(0,direction.dot(new T.Vector3(-.8,.45,.3).normalize())),24)*3;
 return new T.Vector3(.25+.32*y+spot+strip,.29+.32*y+spot+strip,.34+.32*y+spot+strip)
}
export function seeded(seed=1){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function cosine(normal,rng){const a=2*Math.PI*rng(),r=Math.sqrt(rng()),z=Math.sqrt(1-r*r),u=new T.Vector3().crossVectors(Math.abs(normal.y)<.95?new T.Vector3(0,1,0):new T.Vector3(1,0,0),normal).normalize(),v=new T.Vector3().crossVectors(normal,u);return u.multiplyScalar(r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).addScaledVector(normal,z).normalize()}
export function renderTrace(input,onSample){
 const {positions,uv,normals,faceMaterials,materials,camera,width,height,samples,settings={},hdrBuffer}=input;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>307200||!Number.isInteger(samples)||samples<1||samples>12||positions.length>900000||positions.length%9||!positions.length||faceMaterials.length!==positions.length/9)throw Error('Pathtracing-Limit');
 const hdr=hdrBuffer?decodeHDR(hdrBuffer):null,angle=(settings.rotation||0)*Math.PI/180,axis=new T.Vector3(0,1,0),radiance=d=>hdr?sampleHDR(hdr,d,settings.rotation||0):skyRadiance(d.clone().applyAxisAngle(axis,-angle),settings.hdrPreset);
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3));if(uv?.length===positions.length/3*2)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(normals?.length===positions.length)g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else g.computeVertexNormals();
 const tree=new MeshBVH(g,{indirect:true,maxLeafTris:8}),world=new T.Matrix4().fromArray(camera.world),inv=new T.Matrix4().fromArray(camera.inverse),origin=new T.Vector3().setFromMatrixPosition(world),rng=seeded(9157),acc=new Float32Array(width*height*3),ray=new T.Ray(),sun=new T.Vector3(.65,.72,.4).normalize(),exposure=settings.exposure??1,env=settings.environment??1;
 function path(o,d){const light=new T.Vector3(),throughput=new T.Vector3(1,1,1);let bounce=0;for(let pass=0;pass<12&&bounce<4;pass++){ray.set(o,d);const hit=tree.raycastFirst(ray,T.DoubleSide,1e-5,20000);if(!hit){light.add(throughput.clone().multiply(radiance(d)).multiplyScalar(env));break}
 const m=traceMaterial(materials[faceMaterials[hit.faceIndex]],hit.uv);if(m.alpha<m.alphaTest||rng()>m.alpha){o=hit.point.clone().addScaledVector(d,1e-4);continue}bounce++;
 const geometric=hit.face.normal.clone(),front=geometric.dot(d)<0;if(!front)geometric.negate();let shade=geometric.clone();if(hit.barycoord){const a=g.attributes.normal,indices=[hit.face.a,hit.face.b,hit.face.c],v=new T.Vector3();shade.set(0,0,0);indices.forEach((id,i)=>shade.addScaledVector(v.fromBufferAttribute(a,id),hit.barycoord.getComponent(i)));shade.normalize();if(!front)shade.negate();if(shade.dot(geometric)<.1)shade.copy(geometric)}let normal=mappedNormal(g,hit.faceIndex,shade,m.normal,m.normalMatrix);if(normal.dot(geometric)<.1||normal.dot(d)>=0)normal=geometric;const base=m.base;light.add(throughput.clone().multiply(m.emissive));
 if(m.transmission>0&&rng()<m.transmission){const refracted=dielectricDirection(d,geometric,front,m.ior,rng());d=refracted.direction;if(!refracted.reflected)throughput.multiply(new T.Vector3(Math.sqrt(base.x),Math.sqrt(base.y),Math.sqrt(base.z)));o=hit.point.clone().addScaledVector(geometric,d.dot(geometric)>0?1e-4:-1e-4);continue}
 const point=hit.point.clone().addScaledVector(geometric,1e-4),nl=Math.max(0,normal.dot(sun));ray.set(point,sun);if(!hdr&&nl&&!tree.raycastFirst(ray,T.DoubleSide,1e-5,20000))light.add(throughput.clone().multiply(base).multiplyScalar(nl*(1-m.metalness)*1.25*env*m.ao));
 const cos=Math.max(0,-d.dot(normal)),f0=new T.Vector3(.04,.04,.04).lerp(base,m.metalness),f=f0.clone().lerp(new T.Vector3(1,1,1),Math.pow(1-cos,5)),prob=Math.max(.05,Math.min(.95,(f.x+f.y+f.z)/3));
 if(rng()<prob){const reflected=d.clone().reflect(normal),rough=cosine(normal,rng);d=reflected.lerp(rough,m.roughness*m.roughness).normalize();throughput.multiply(f).multiplyScalar(1/prob)}else{d=cosine(normal,rng);throughput.multiply(base).multiply(new T.Vector3(1,1,1).sub(f)).multiplyScalar((1-m.metalness)*m.ao/(1-prob))}if(d.dot(geometric)<=0)d=cosine(geometric,rng);o=point;if(throughput.lengthSq()<.0001)break}return light}
 try{for(let sample=1;sample<=samples;sample++){const pixels=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const ndc=new T.Vector3((x+rng())/width*2-1,1-(y+rng())/height*2,-1).applyMatrix4(inv).applyMatrix4(world),o=camera.ortho?ndc:origin.clone(),d=camera.ortho?new T.Vector3(0,0,-1).transformDirection(world):ndc.sub(origin).normalize(),v=path(o,d),i=(y*width+x)*3;for(let k=0;k<3;k++){acc[i+k]+=v.getComponent(k);const val=acc[i+k]/sample*exposure,mapped=val/(1+val);pixels[(i/3)*4+k]=Math.round(255*Math.pow(Math.max(0,mapped),1/2.2))}pixels[(i/3)*4+3]=255}onSample(pixels,sample)}}
 finally{g.dispose()}
}
