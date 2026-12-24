// Original deterministic tileable PBR textures; no third-party image assets.
export const STRUCTURES=[{id:'oak',name:'Eichenholz · Struktur',roughness:.72,metalness:0},{id:'concrete',name:'Beton · Struktur',roughness:.9,metalness:0},{id:'steel',name:'Stahl · Gebürstet',roughness:.36,metalness:.95},{id:'stone',name:'Schiefer · Struktur',roughness:.75,metalness:0}];
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
export function texturePixels(kind,size=256){
 if(!STRUCTURES.some(p=>p.id===kind)||![64,128,256,512].includes(size))throw Error('Ungültige Struktur');
 const count=size*size,heights=new Float32Array(count),albedo=new Uint8ClampedArray(count*4),roughness=new Uint8ClampedArray(count*4),normal=new Uint8ClampedArray(count*4);
 const wave=(x,y,kx,ky,p=0)=>Math.sin(2*Math.PI*(x*kx+y*ky)+p),noise=(x,y)=>.5+.23*wave(x,y,9,7)+.14*wave(x,y,21,-13)+.08*wave(x,y,49,31)+.05*wave(x,y,89,-61);
 for(let i=0;i<count;i++){const x=(i%size)/size,y=Math.floor(i/size)/size,n=noise(x,y);let t,h,rgb,r;
 if(kind==='oak'){const grain=wave(x,y,0,15,1.9*wave(x,y,2,1)+.45*wave(x,y,7,3));t=.52+.24*grain+.18*(n-.5);h=.5+.08*grain+.08*n;rgb=[126+100*t,72+88*t,32+60*t];r=155+58*n}
 else if(kind==='concrete'){t=.6*n+.4*(.5+.5*wave(x,y,13,17));h=.45+.24*t;rgb=[124+42*t,121+42*t,116+42*t];r=205+35*n}
 else if(kind==='steel'){t=.5+.22*wave(x,y,0,93)+.14*wave(x,y,1,47)+.1*(n-.5);h=.5+.05*t;rgb=[151+69*t,158+69*t,169+69*t];r=65+65*t}
 else {t=.5+.3*wave(x,y,4,5,2*wave(x,y,3,1))+.2*(n-.5);h=.3+.45*t;rgb=[53+58*t,60+58*t,66+61*t];r=160+74*n}
 heights[i]=h;const j=i*4;albedo.set([...rgb.map(clamp),255],j);roughness.set([clamp(r),clamp(r),clamp(r),255],j)}
 const H=(x,y)=>heights[((y+size)%size)*size+(x+size)%size];for(let i=0;i<count;i++){const x=i%size,y=Math.floor(i/size),dx=(H(x+1,y)-H(x-1,y))*2.5,dy=(H(x,y+1)-H(x,y-1))*2.5,len=Math.hypot(dx,dy,1);normal.set([clamp(127.5-127.5*dx/len),clamp(127.5+127.5*dy/len),clamp(127.5+127.5/len),255],i*4)}
 return {albedo,roughness,normal,size};
}
export function structureMaterial(kind){const p=STRUCTURES.find(x=>x.id===kind);if(!p)throw Error('Unbekannte Struktur');const {albedo,roughness,normal,size}=texturePixels(kind);const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d'),data=arr=>{ctx.putImageData(new ImageData(arr,size,size),0,0);return c.toDataURL('image/png')};return {color:'#ffffff',roughness:p.roughness,metalness:p.metalness,opacity:1,maps:{map:data(albedo),roughnessMap:data(roughness),normalMap:data(normal)},uvMode:'box',uvRepeat:[1,1],mapFlipY:true}}
