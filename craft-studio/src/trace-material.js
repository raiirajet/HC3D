import * as T from 'three';
export const TRACE_MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'];
export const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export function sampleTexture(tex,uv){if(!tex||!uv)return null;const {width,height,data,matrix,flipY}=tex,p=uv.clone().applyMatrix3(new T.Matrix3().fromArray(matrix));let u=p.x-Math.floor(p.x),v=p.y-Math.floor(p.y);if(flipY)v=1-v;const i=(Math.min(height-1,Math.floor(v*height))*width+Math.min(width-1,Math.floor(u*width)))*4;return [data[i]/255,data[i+1]/255,data[i+2]/255,data[i+3]/255]}
export function traceMaterial(m,uv){const sample=k=>sampleTexture(m.maps?.[k]||(k==='map'?m.texture:null),uv),base=new T.Vector3(...m.color),e=new T.Vector3(...m.emissive),albedo=sample('map'),em=sample('emissiveMap');if(albedo)base.multiply(new T.Vector3(...albedo.slice(0,3).map(srgb)));if(em)e.multiply(new T.Vector3(...em.slice(0,3).map(srgb)));return {base,emissive:e,roughness:Math.max(.045,Math.min(1,m.roughness*(sample('roughnessMap')?.[1]??1))),metalness:Math.max(0,Math.min(1,m.metalness*(sample('metalnessMap')?.[2]??1))),ao:sample('aoMap')?.[0]??1,alpha:(m.opacity??1)*(albedo?.[3]??1),alphaTest:m.alphaTest??0,normal:sample('normalMap'),normalMatrix:m.maps?.normalMap?.matrix,transmission:(m.transmission??0)*(1-Math.max(0,Math.min(1,m.metalness*(sample('metalnessMap')?.[2]??1)))),ior:m.ior??1.5,clearcoat:m.clearcoat??0,clearcoatRoughness:m.clearcoatRoughness??.15}}
export function mappedNormal(g,face,normal,sample,matrix){if(!sample||!g.attributes.uv)return normal;const attr=g.attributes.position,uv=g.attributes.uv,index=g.index,ids=[0,1,2].map(j=>index?index.getX(face*3+j):face*3+j),p=ids.map(i=>new T.Vector3().fromBufferAttribute(attr,i)),t=ids.map(i=>{const p=new T.Vector2().fromBufferAttribute(uv,i);return matrix?p.applyMatrix3(new T.Matrix3().fromArray(matrix)):p}),e1=p[1].sub(p[0]),e2=p[2].sub(p[0]),d1=t[1].sub(t[0]),d2=t[2].sub(t[0]),det=d1.x*d2.y-d1.y*d2.x;if(Math.abs(det)<1e-9)return normal;const tangent=e1.clone().multiplyScalar(d2.y).addScaledVector(e2,-d1.y).multiplyScalar(1/det);tangent.addScaledVector(normal,-tangent.dot(normal)).normalize();const bitangent=e2.multiplyScalar(d1.x).addScaledVector(e1,-d2.x).multiplyScalar(1/det);bitangent.addScaledVector(normal,-bitangent.dot(normal)).addScaledVector(tangent,-bitangent.dot(tangent)).normalize();return tangent.multiplyScalar(sample[0]*2-1).addScaledVector(bitangent,sample[1]*2-1).addScaledVector(normal,sample[2]*2-1).normalize()}

// Exact unpolarized Fresnel reflectance for a single dielectric interface.
export function dielectricFresnel(cos,eta){
 const k=1-eta*eta*(1-cos*cos);if(k<=0)return 1;const ct=Math.sqrt(k),rs=(eta*cos-ct)/(eta*cos+ct),rp=(cos-eta*ct)/(cos+eta*ct);return (rs*rs+rp*rp)*.5;
}
// Single-interface Snell refraction; total internal reflection.
export function dielectricDirection(direction,normal,front,ior,random){
 const eta=front?1/ior:ior,cos=Math.max(0,Math.min(1,-direction.dot(normal))),k=1-eta*eta*(1-cos*cos),f=dielectricFresnel(cos,eta);
 if(k<0||random<f)return {direction:direction.clone().reflect(normal).normalize(),reflected:true};
 return {direction:direction.clone().multiplyScalar(eta).addScaledVector(normal,eta*cos-Math.sqrt(k)).normalize(),reflected:false};
}
