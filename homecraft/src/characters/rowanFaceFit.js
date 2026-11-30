// RC89: coordinated bind-space jaw variants, applied to skin, lips and all
// overlapping head primitives. Eyes and neck are outside the deformation zone.
const PRESETS=Object.freeze({soft:[0,0],angular:[.12,-.06],round:[-.075,.075]});
export function resolveFaceShape(face){return Object.hasOwn(PRESETS,face)?face:'soft'}
function smooth(t){if(t<=0)return [0,0];if(t>=1)return [1,0];return [t*t*(3-2*t),6*t*(1-t)]}
export function jawMap(x,y,z,face){
 const [a,b]=PRESETS[resolveFaceShape(face)];
 const [w,d]=y<1.594?smooth((y-1.545)/.049):smooth((1.675-y)/.081);
 const dy=y<1.594?d/.049:-d/.081;
 return {p:[x*(1+a*w),y,z*(1+b*w)],sx:1+a*w,sz:1+b*w,xy:a*x*dy,zy:b*z*dy,active:w>0};
}
export function applyRowanFaceFit(model,face){
 const selected=resolveFaceShape(face);if(selected==='soft')return selected;
 const seen=new Set();
 model.traverse(o=>{
  const g=o.geometry;if(!o.isSkinnedMesh||!g||seen.has(g)||g.userData.rowanFaceFit)return;
  seen.add(g);const p=g.attributes.position,n=g.attributes.normal;if(!p)return;
  // Authored GLBs use relative POSITION morphs only. Reject unsupported forms
  // rather than corrupting expression normals or absolute morph coordinates.
  if(g.morphAttributes.normal?.length||(g.morphAttributes.position?.length&&!g.morphTargetsRelative))return;
  const morphs=g.morphAttributes.position||[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=jawMap(x,y,z,selected);
   // Transform endpoints, not raw deltas. Preserve each facial expression.
   for(const m of morphs){
    const dx=m.getX(i),dy=m.getY(i),dz=m.getZ(i);if(dx===0&&dy===0&&dz===0)continue;
    const q=jawMap(x+dx,y+dy,z+dz,selected).p;m.setXYZ(i,q[0]-r.p[0],q[1]-r.p[1],q[2]-r.p[2]);
   }
   if(!r.active)continue;
   p.setXYZ(i,...r.p);
   if(n){const nx=n.getX(i)/r.sx,nz=n.getZ(i)/r.sz,ny=n.getY(i)-r.xy*nx-r.zy*nz,len=Math.hypot(nx,ny,nz)||1;n.setXYZ(i,nx/len,ny/len,nz/len)}
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;for(const m of morphs)m.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();g.userData.rowanFaceFit=selected;
 });
 return selected;
}
