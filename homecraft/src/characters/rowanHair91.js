import * as T from 'three';
const TAU=2*Math.PI,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const fract=x=>x-Math.floor(x),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const profiles=Object.freeze({short:{flow:1,volume:1.018},long:{flow:2,volume:1.009},bun:{flow:1,volume:1.012},wavy:{flow:3,volume:1.016}});
export function hairSample(style,u,v){
 const {flow}=profiles[style]||profiles.short;
 u=fract(u);v=fract(v);
 const bend=.25*Math.sin(TAU*v*flow)+.13*Math.sin(TAU*(v*3+u));
 const f=TAU*(u*38+bend),fine=Math.sin(TAU*(u*57+.4*bend)),bundle=Math.sin(TAU*(u*9+.2*Math.sin(TAU*v)));
 const strand=.57*Math.sin(f)+.23*fine+.20*bundle;
 return {height:.5+.12*strand,shade:clamp(.89+.08*strand+.025*bundle,.68,1),roughness:clamp(.59+.09*bundle-.055*strand,.43,.75)};
}
function dataTexture(data,w,h,srgb){
 const t=new T.DataTexture(data,w,h,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function hairMaps(style,lod=0){
 const w=lod===0?256:128,h=lod===0?128:64;
 const a=new Uint8Array(w*h*4),r=new Uint8Array(a.length),n=new Uint8Array(a.length),byte=v=>Math.round(clamp(v)*255);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,s=hairSample(style,u,v),k=(y*w+x)*4;
  const dx=(hairSample(style,u-1/w,v).height-hairSample(style,u+1/w,v).height)*.65;
  const dy=(hairSample(style,u,v-1/h).height-hairSample(style,u,v+1/h).height)*.45;
  const l=Math.hypot(dx,dy,1),c=byte(s.shade);a.set([c,c,c,255],k);r.set([255,byte(s.roughness),0,255],k);n.set([byte(.5+.5*dx/l),byte(.5+.5*dy/l),byte(.5+.5/l),255],k);
 }
 return {map:dataTexture(a,w,h,true),normalMap:dataTexture(n,w,h,false),roughnessMap:dataTexture(r,w,h,false)};
}
export function hairlineShade(x,y,z){
 // Darker lower hairline and recessed regions; purely a neutral pigment multiplier.
 const front=smooth((z-.025)/.065),frontEdge=1-smooth((y-1.737)/.045);
 const backEdge=1-smooth((y-1.674)/.062);
 const strands=.018*Math.sin(x*114+y*33+z*95);
 return clamp(.97-.12*(front*frontEdge+(1-front)*backEdge)+strands,.80,1);
}
function fitHair(g,style){
 if(g.userData.rowanHair91)return false;
 const p=g.attributes.position,n=g.attributes.normal;
 if(!p||g.attributes.color||Object.values(g.morphAttributes||{}).some(a=>a.length))return false;
 const f=profiles[style].volume,z0=-.015;
 const rgb=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),shade=hairlineShade(x,y,z);
  p.setXYZ(i,x*f,y,z0+(z-z0)*f);rgb.set([shade,shade,shade],i*3);
  if(n){const nx=n.getX(i)/f,ny=n.getY(i),nz=n.getZ(i)/f,l=Math.hypot(nx,ny,nz)||1;n.setXYZ(i,nx/l,ny/l,nz/l)}
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3));p.needsUpdate=true;if(n)n.needsUpdate=true;
 g.computeBoundingBox();g.computeBoundingSphere();g.userData.rowanHair91=true;return true;
}
const slots=['map','normalMap','roughnessMap','metalnessMap','aoMap'];
export function applyHair91(model,lod=0){
 const maps=new Map(),seen=new Set(),previous=new Set(),retained=new Set();let materials=0,geometries=0;
 model.traverse(o=>{
  const m=o.material,match=/^V13 hair (short|long|bun|wavy)( highlight)?$/.exec(m?.name||'');
  if(!o.isSkinnedMesh||!match||!m.isMeshStandardMaterial)return;
  const style=match[1],g=o.geometry;
  if(fitHair(g,style))geometries++;
  if(seen.has(m))return;seen.add(m);
  if(m.userData.rowanHair91){materials++;return}
  for(const k of slots)if(m[k])previous.add(m[k]);
  // All meshes in one loaded avatar share identical style maps. No global GPU cache.
  if(!maps.has(style))maps.set(style,hairMaps(style,lod));
  const t=maps.get(style);m.map=t.map;m.normalMap=lod===2?null:t.normalMap;m.roughnessMap=lod===2?null:t.roughnessMap;
  m.metalnessMap=null;m.aoMap=null;m.metalness=0;m.roughness=lod===2?.64:1;m.normalScale.set(.40,.30);
  m.vertexColors=!!g.attributes.color;m.userData.rowanHair91=true;m.needsUpdate=true;materials++;
 });
 model.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of slots)if(m[k])retained.add(m[k])});
 for(const t of maps.values())for(const x of Object.values(t))if(!retained.has(x))x.dispose();
 for(const x of previous)if(!retained.has(x))x.dispose();
 return {materials,geometries};
}
