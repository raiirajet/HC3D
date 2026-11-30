import * as T from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x),TAU=2*Math.PI;
const g=(x,s)=>Math.exp(-((x/s)**2));
function hash(x,y){let a=Math.imul(x+17,374761393)^Math.imul(y+31,668265263);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295}
export function skinSample(u,v){
 u=fract(u);v=fract(v);const n=96,x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);
 const a=fract(x),b=fract(y),wrap=k=>(k+n)%n;
 let pore=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const h=hash(wrap(i+dx),wrap(j+dy)),k=hash(wrap(i+dx+41),wrap(j+dy+13));
  const d2=(a-dx-.18-.64*h)**2+(b-dy-.18-.64*k)**2;pore=Math.max(pore,Math.exp(-d2/.035)*(.45+.55*h));
 }
 const grain=.5+.25*Math.sin(TAU*(u*7+v*3))+.25*Math.cos(TAU*(u*13-v*9));
 return {height:.5-.048*pore+.012*grain,shade:clamp(.982-.025*pore+.012*(grain-.5)),roughness:clamp(.73+.09*pore+.045*(grain-.5),.65,.86)};
}
// Local pigmentation in bind coordinates, independent of selected skin hue.
// Subtle warm cheeks/ears/knuckles and darker jaw/eye sockets, no baked lighting.
export function skinRegion(x,y,z){
 const front=clamp((z-.035)/.045),a=Math.abs(x),cheek=g(a-.054,.028)*g(y-1.645,.033)*front;
 const nose=g(x,.018)*g(y-1.627,.025)*front,ear=g(a-.102,.022)*g(y-1.64,.045);
 const eye=g(a-.042,.023)*g(y-1.677,.014)*front,jaw=g(a-.045,.043)*g(y-1.565,.028)*front;
 const knuckle=g(a-.30,.065)*g(y-.79,.055);
 const warm=clamp(.55*cheek+.40*nose+.35*ear+.28*knuckle),shade=1-.045*eye-.035*jaw;
 return [shade,shade*(1-.07*warm),shade*(1-.095*warm)];
}
function texture(data,size,srgb){
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
const bytesCache=new Map();
export function skinMaps(lod=0){
 const size=lod===0?256:lod===1?128:64;let b=bytesCache.get(size);
 if(!b){
  const count=size*size,h=new Float32Array(count),a=new Uint8Array(count*4),r=new Uint8Array(a.length),n=new Uint8Array(a.length),byte=x=>Math.round(clamp(x)*255);
  const at=(x,y)=>((y+size)%size)*size+(x+size)%size;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=at(x,y),s=skinSample(x/size,y/size),c=byte(s.shade);h[i]=s.height;a.set([c,c,c,255],i*4);r.set([255,byte(s.roughness),0,255],i*4)}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=h[at(x-1,y)]-h[at(x+1,y)],dy=h[at(x,y-1)]-h[at(x,y+1)],l=Math.hypot(dx,dy,1);n.set([byte(.5+.5*dx/l),byte(.5+.5*dy/l),byte(.5+.5/l),255],at(x,y)*4)}
  b={a,r,n};bytesCache.set(size,b);
 }
 return {map:texture(b.a,size,true),normalMap:texture(b.n,size,false),roughnessMap:texture(b.r,size,false)};
}
const names=new Set(['Rowan V11 continuous skin','Skin','V12 eyelid skin','V12 ear cartilage','V12 concha']);
const slots=['map','normalMap','roughnessMap','metalnessMap','aoMap'];
export function applySkin92(model,lod=0){
 let maps=null,materials=0,geometries=0;const seen=new Set(),previous=new Set(),retained=new Set();
 model.traverse(o=>{
  const m=o.material,g=o.geometry;if(!o.isSkinnedMesh||!m?.isMeshStandardMaterial||!names.has(m.name))return;
  if(g?.attributes.position&&!g.userData.rowanSkin92){
   const p=g.attributes.position,old=g.attributes.color,rgb=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){const c=skinRegion(p.getX(i),p.getY(i),p.getZ(i));rgb.set(c.map((v,k)=>v*(old?(k===0?old.getX(i):k===1?old.getY(i):old.getZ(i)):1)),i*3)}
   g.setAttribute('color',new T.BufferAttribute(rgb,3));g.userData.rowanSkin92=true;geometries++;
  }
  if(seen.has(m))return;seen.add(m);materials++;if(m.userData.rowanSkin92)return;
  maps??=skinMaps(lod);for(const k of slots)if(m[k])previous.add(m[k]);
  m.map=maps.map;m.normalMap=lod===2?null:maps.normalMap;m.roughnessMap=lod===2?null:maps.roughnessMap;
  m.metalnessMap=null;m.aoMap=null;m.metalness=0;m.roughness=lod===2?.76:1;m.normalScale.set(.23,.23);m.vertexColors=!!g?.attributes.color;
  m.userData.rowanSkin92=true;m.needsUpdate=true;
 });
 model.traverse(o=>{for(const m of [].concat(o.material||[]))for(const k of slots)if(m[k])retained.add(m[k])});
 for(const t of Object.values(maps||{}))if(!retained.has(t))t.dispose();for(const t of previous)if(!retained.has(t))t.dispose();
 return {materials,geometries,lod};
}
