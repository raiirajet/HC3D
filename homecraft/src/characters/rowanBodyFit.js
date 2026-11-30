// RC88 torso-only fitting in bind space. Same warp for skin and garments.
// Face, extremities, skeletal transforms, and collision remain unchanged.
const FITS=Object.freeze({slim:[-.075,-.10],regular:[0,0],athletic:[.085,.045],stocky:[.095,.11]});
export function resolveRowanBuild(build){return Object.hasOwn(FITS,build)?build:'regular'}
function smooth(t){if(t<=0)return [0,0];if(t>=1)return [1,0];return [t*t*(3-2*t),6*t*(1-t)]}
function window(v,lo,start,end,hi){
 if(v<start){const [s,d]=smooth((v-lo)/(start-lo));return [s,d/(start-lo)]}
 if(v>end){const [s,d]=smooth((hi-v)/(hi-end));return [s,-d/(hi-end)]}
 return [1,0]
}
export function rowanFitPoint(x,y,z,build){
 const [a,b]=FITS[resolveRowanBuild(build)];
 const [fy,dy]=window(y,.86,1.03,1.30,1.43),[fx,dx]=window(x,-.285,-.165,.165,.285);
 const w=fx*fy,wx=dx*fy,wy=fx*dy;
 return {position:[x*(1+a*w),y,z*(1+b*w)],jacobian:[1+a*w+a*x*wx,a*x*wy,b*z*wx,b*z*wy,1+b*w],active:w!==0};
}
export function applyRowanBodyFit(model,build){
 const chosen=resolveRowanBuild(build);const seen=new Set();
 if(chosen==='regular')return chosen;
 model.traverse(o=>{
  const g=o.geometry;if(!o.isSkinnedMesh||!g||seen.has(g)||g.userData.rowanBodyFit)return;
  seen.add(g);const p=g.attributes.position,n=g.attributes.normal;if(!p)return;
  // V20 facial morphs lie outside this deformation region.
  for(let i=0;i<p.count;i++){
   const r=rowanFitPoint(p.getX(i),p.getY(i),p.getZ(i),chosen);if(!r.active)continue;
   p.setXYZ(i,...r.position);
   if(n){const [A,B,C,E,D]=r.jacobian;const nz=n.getZ(i)/D,nx=(n.getX(i)-C*nz)/A,ny=n.getY(i)-B*nx-E*nz,l=Math.hypot(nx,ny,nz)||1;n.setXYZ(i,nx/l,ny/l,nz/l)}
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();g.userData.rowanBodyFit=chosen;
 });
 return chosen;
}
