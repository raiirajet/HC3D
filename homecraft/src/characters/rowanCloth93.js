import * as T from 'three';
// Original tileable cloth detail. No added triangles, no rig changes.
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x);
const G=(x,s)=>Math.exp(-((x/s)**2));
const patterns=Object.freeze({cotton:[.82,.034],denim:[.79,.048],canvas:[.86,.055],sport:[.69,.022],knit:[.85,.054],leather:[.67,.035],rubber:[.88,.047],stitch:[.86,.045],zipper:[.43,.025]});
export function clothKind(name){
 const match=/^V14 (\S+) (.+)$/.exec(name||'');if(!match)return null;
 const [,group,slot]=match;
 if(slot==='zipper')return 'zipper';
 if(/hardware|eyelets/.test(slot))return null;
 if(slot==='seams'||slot==='laces')return 'stitch';
 if(slot==='sole')return 'rubber';
 if(slot==='upper')return 'leather';
 if(group==='street')return slot==='pants'?'denim':slot==='trim'?'knit':'cotton';
 if(group==='sport')return 'sport';
 if(group==='gear-jacket'&&slot==='trim')return 'knit';
 return 'canvas';
}
export function clothSample(kind,u,v){
 const [base,amp]=patterns[kind]||patterns.cotton;u=fract(u);v=fract(v);
 const warp=Math.sin(TAU*(u*28+.08*Math.sin(TAU*v*4))),weft=Math.sin(TAU*v*24);
 let fiber=warp*weft,fold=.5*Math.sin(TAU*(v*3+.32*Math.sin(TAU*u*2)))+.25*Math.sin(TAU*(v*6-u*2)),seam=0;
 if(kind==='denim')fiber=.7*Math.sin(TAU*(u*24+v*18))+.3*warp*weft;
 if(kind==='canvas')fiber=.55*warp+.45*weft;
 if(kind==='sport'){fiber=Math.cos(TAU*u*18)*Math.cos(TAU*v*20);fold*=.45}
 if(kind==='knit')fiber=Math.cos(TAU*(u*12+.20*Math.sin(TAU*v*16)));
 if(kind==='leather')fiber=.5*Math.sin(TAU*(u*17+v*23))+.5*Math.cos(TAU*(u*29-v*13));
 if(kind==='rubber'){fiber=Math.cos(TAU*u*10)*Math.cos(TAU*v*16);fold=0}
 if(kind==='stitch'){const dash=.5+.5*Math.cos(TAU*v*18);seam=G(Math.min(u,1-u),.09)*dash;fiber*=.3}
 if(kind==='zipper'){fiber=Math.cos(TAU*v*24)*(.4+.6*Math.cos(TAU*u));fold=0}
 return {height:clamp(.5+amp*fiber+.025*fold+.035*seam),shade:clamp(.92+.045*fiber+.035*fold+.045*seam,.76,1),roughness:clamp(base-.045*fiber+.018*fold,.35,.96)};
}
// Low-frequency garment-specific shading: waist folds, elbows and knees;
// bound-space pigmentation only, not baked directional lighting.
export function garmentShade(name,x,y,z){
 const kind=clothKind(name);if(!kind)return 1;
 const a=Math.abs(x);let crease=0;
 if(/ (top|outer)$/.test(name))crease=.55*G(y-.99,.065)+.38*G(y-1.15,.045)*G(a-.29,.09)+.22*G(y-1.36,.045)*G(a-.22,.07);
 if(/ pants$/.test(name))crease=.52*G(y-.52,.07)+.42*G(y-.18,.055)+.22*G(y-.83,.055);
 if(/ (canvas|strap)$/.test(name))crease=.3*G(y-1.12,.055);
 const wave=.5+.5*Math.sin(y*91+x*18+z*29);
 return clamp(1-.052*crease*wave,.92,1);
}
const cache=new Map(),slots=['map','normalMap','roughnessMap','metalnessMap','aoMap'];
function texture(data,size,srgb){const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export function clothMaps(kind,lod=0){
 const size=lod===0?128:lod===1?64:32,key=kind+':'+size;let b=cache.get(key);
 if(!b){const h=new Float32Array(size*size),a=new Uint8Array(size*size*4),n=new Uint8Array(a.length),r=new Uint8Array(a.length),at=(x,y)=>((y+size)%size)*size+(x+size)%size,byte=x=>Math.round(clamp(x)*255);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=at(x,y),s=clothSample(kind,x/size,y/size),v=byte(s.shade);h[i]=s.height;a.set([v,v,v,255],4*i);r.set([255,byte(s.roughness),kind==='zipper'?178:0,255],4*i)}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=h[at(x-1,y)]-h[at(x+1,y)],dy=h[at(x,y-1)]-h[at(x,y+1)],l=Math.hypot(dx,dy,1);n.set([byte(.5+.5*dx/l),byte(.5+.5*dy/l),byte(.5+.5/l),255],4*at(x,y))}
 b={a,n,r};cache.set(key,b)}
 return {map:texture(b.a,size,true),normalMap:texture(b.n,size,false),roughnessMap:texture(b.r,size,false)};
}
export function applyCloth93(model,lod=0){
 const maps=new Map(),seen=new Set(),previous=new Set(),retained=new Set(),kinds=new Set();let materials=0,geometries=0;
 model.traverse(o=>{
 const m=o.material,g=o.geometry,kind=clothKind(m?.name);if(!o.isSkinnedMesh||!m?.isMeshStandardMaterial||!kind)return;
 if(g?.attributes.position&&!g.userData.rowanCloth93&&kind!=='zipper'){
 const p=g.attributes.position,old=g.attributes.color,rgb=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const s=garmentShade(m.name,p.getX(i),p.getY(i),p.getZ(i));rgb.set([s*(old?old.getX(i):1),s*(old?old.getY(i):1),s*(old?old.getZ(i):1)],i*3)}
 g.setAttribute('color',new T.BufferAttribute(rgb,3));g.userData.rowanCloth93=true;geometries++}
 if(seen.has(m))return;seen.add(m);materials++;kinds.add(kind);if(m.userData.rowanCloth93)return;
 for(const k of slots)if(m[k])previous.add(m[k]);if(!maps.has(kind))maps.set(kind,clothMaps(kind,lod));const t=maps.get(kind);
 m.map=t.map;m.normalMap=lod===2?null:t.normalMap;m.roughnessMap=lod===2?null:t.roughnessMap;m.metalnessMap=null;m.aoMap=null;
 m.metalness=kind==='zipper'?.65:0;m.roughness=lod===2?patterns[kind][0]:1;m.normalScale.set(.42,.42);m.vertexColors=!!g?.attributes.color;m.userData.rowanCloth93=kind;m.needsUpdate=true;
 });
 model.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of slots)if(m[k])retained.add(m[k])});
 for(const set of maps.values())for(const t of Object.values(set))if(!retained.has(t))t.dispose();for(const t of previous)if(!retained.has(t))t.dispose();
 return {materials,geometries,kinds:[...kinds].sort(),lod};
}
