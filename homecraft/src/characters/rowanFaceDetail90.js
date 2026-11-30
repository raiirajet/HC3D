import * as T from 'three';
// Local continuous nose correction in Rowan V20 bind coordinates (metres).
// C1 bumps are exactly zero outside their support. No changes to the rig.
function bump(x,c,r){const t=(x-c)/r;if(Math.abs(t)>=1)return [0,0];const q=1-t*t;return [q*q,-4*t*q/r]}
export function noseMap(x,y,z){
 const [a,ax]=bump(x,0,.015),[b,by]=bump(y,1.657,.027),[c,cz]=bump(z,.099,.035);
 const h=.0032*a*b*c;
 return {p:[x,y,z+h],zx:.0032*ax*b*c,zy:.0032*a*by*c,zz:1+.0032*a*b*cz,active:h!==0};
}
export function applyNoseDetail(model){
 const seen=new Set();let vertices=0;
 model.traverse(o=>{
  const g=o.geometry;if(!o.isSkinnedMesh||!g||seen.has(g)||g.userData.rowanNose90)return;
  seen.add(g);const p=g.attributes.position,n=g.attributes.normal;
  if(!p||g.morphAttributes.normal?.length||(g.morphAttributes.position?.length&&!g.morphTargetsRelative))return;
  const morphs=g.morphAttributes.position||[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   if(Math.abs(x)>.03||y<1.60||y>1.72||z<.04||z>.16)continue;
   const r=noseMap(x,y,z);
   for(const m of morphs){
    const dx=m.getX(i),dy=m.getY(i),dz=m.getZ(i);if(dx===0&&dy===0&&dz===0)continue;
    const q=noseMap(x+dx,y+dy,z+dz).p;
    m.setXYZ(i,q[0]-r.p[0],q[1]-r.p[1],q[2]-r.p[2]);
   }
   if(!r.active)continue;vertices++;p.setXYZ(i,...r.p);
   if(n){const nz=n.getZ(i)/r.zz,nx=n.getX(i)-r.zx*nz,ny=n.getY(i)-r.zy*nz,l=Math.hypot(nx,ny,nz)||1;n.setXYZ(i,nx/l,ny/l,nz/l)}
  }
  p.needsUpdate=true;if(n)n.needsUpdate=true;for(const m of morphs)m.needsUpdate=true;
  g.computeBoundingBox();g.computeBoundingSphere();g.userData.rowanNose90=true;
 });
 return vertices;
}
// Iris mesh UVs: U is angle, V is radius. Seamless procedural radial fibers;
// grayscale texture multiplies the selected iris colour, with dark limbal ring.
export function irisTexel(u,v){
 const a=2*Math.PI*u,r=Math.max(0,Math.min(1,v));
 const fibers=.5+.22*Math.sin(a*37+3*Math.sin(r*11))+.14*Math.sin(a*61-r*9)+.09*Math.cos(a*17+r*21);
 const rim=Math.max(0,Math.min(1,(r-.79)/.21));const inner=Math.exp(-(((r-.48)/.20)**2));
 return Math.round(255*Math.max(.20,Math.min(1,(.69+.23*fibers+.08*inner)*(1-.56*rim*rim))));
}
export function irisTexture(size=128){
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const v=irisTexel(x/size,y/(size-1));data.set([v,v,v,255],(y*size+x)*4)}
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function applyFaceSurfaces(model,appearance={},lod=0){
 const skin=new T.Color(appearance.skin||'#d9a076'),seen=new Set();let iris=0,lips=0;
 model.traverse(o=>{for(const m of [].concat(o.material||[])){
  if(!m?.isMeshStandardMaterial||seen.has(m))continue;seen.add(m);
  if(m.name==='Iris'){
   if(!m.map){m.map=irisTexture(lod===2?64:128);m.userData.rowanIris90=true}
   m.roughness=.45;m.metalness=0;m.needsUpdate=true;iris++;
  }else if(m.name==='V12 upper lip'||m.name==='V12 lower lip'){
   const lower=m.name==='V12 lower lip';m.color.copy(skin).lerp(new T.Color(lower?0xb76d61:0x94504d),lower?.30:.41);
   m.roughness=lower?.70:.76;m.metalness=0;m.needsUpdate=true;lips++;
  }else if(m.name==='Sclera'){m.color.set(0xf0e8df);m.roughness=.48;m.metalness=0;m.needsUpdate=true}
 }});
 return {iris,lips};
}
