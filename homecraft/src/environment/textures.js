import * as T from 'three';
import {pbrMaps,MATERIALS} from './pbr-library.js';
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,clamp=T.MathUtils.clamp;
function hash(x,y,seed){let h=Math.imul(x+seed,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
export function tileNoise(u,v,period,seed=7){let x=u*period,y=v*period,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j),wrap=n=>((n%period)+period)%period;let h=(p,q)=>hash(wrap(p),wrap(q),seed);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)}
export function surfaceMaps(kind='grass',size=128){
 if(!Number.isInteger(size)||size<16||size>1024)throw RangeError('Texture size');
 if(Object.hasOwn(MATERIALS,kind)&&[64,128,256,512].includes(size))return pbrMaps(kind,{size,quality:size<=64?'low':size<=128?'medium':'high'});
 const height=new Float32Array(size*size),rgba=new Uint8Array(size*size*4),normal=new Uint8Array(rgba.length),rough=new Uint8Array(rgba.length),at=(x,y)=>((y+size)%size)*size+(x+size)%size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let u=x/size,v=y/size,a=tileNoise(u,v,4,13),b=tileNoise(u,v,16,29),c=tileNoise(u,v,64,51),grain=hash(x,y,41)-.5;
 let h=.46+.18*a+.15*b+.10*c+grain*.09;
 if(kind==='grass'){const tuft=tileNoise(u,v,128,97),moss=tileNoise(u,v,32,131);h=.32+.24*a+.17*b+.10*c+.10*tuft+.08*moss+grain*.045}
 if(kind==='asphalt')h=.45+.08*a+.14*c+grain*.30;
 if(kind==='plaster')h=.48+.06*b+.07*c+grain*.11;
 if(kind==='bark')h=.44+.22*Math.sin(u*Math.PI*2*14+Math.sin(v*Math.PI*4)*.8)+.10*c+grain*.08;
 if(kind==='roof'||kind==='stone'){let rows=kind==='roof'?12:8,cols=kind==='roof'?10:6,r=v*rows,col=u*cols+(Math.floor(r)%2)*.5,edge=Math.min(r%1,1-r%1,col%1,1-col%1);h=edge<.035?.23:.55+.13*b+.10*c+grain*.04}
 if(kind==='birch'){const scar=Math.pow(Math.max(0,Math.cos(v*Math.PI*2*18+Math.sin(u*Math.PI*2*5)*.7)),10)*Math.pow(tileNoise(u,v,8,83),2);h=.69+.04*b+.04*c-scar*.53-grain*.035}
 if(kind==='paving'){const row=v*8,col=u*8+(Math.floor(row)%2)*.5,edge=Math.min(row%1,1-row%1,col%1,1-col%1);h=edge<.045?.29:.61+.12*b+.08*c+grain*.07}
 if(kind==='wood')h=.48+.18*Math.sin(u*Math.PI*2*18+Math.sin(v*Math.PI*4)*.5)+.09*b;
 height[at(x,y)]=h}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const k=at(x,y)*4,h=height[at(x,y)],dx=(height[at(x-1,y)]-height[at(x+1,y)])*1.9,dy=(height[at(x,y-1)]-height[at(x,y+1)])*1.9,n=Math.hypot(dx,dy,1),g=Math.round(clamp(.72+h*.34,0,1)*255);
 const birchTone=Math.round(clamp(.34+h*.85,0,1)*255),pavingTone=Math.round(clamp(.46+h*.55,0,1)*255);
 let pixel;
 if(kind==='birch')pixel=[birchTone,Math.round(birchTone*.97),Math.round(birchTone*.92),255];
 else if(kind==='paving'){const pR=Math.min(255,Math.round(pavingTone*1.04+6)),pG=Math.min(255,Math.round(pavingTone*.99+3)),pB=Math.round(pavingTone*.91);pixel=[pR,pG,pB,255]}
 else if(kind==='grass'){const gt=clamp((h-.26)/.48,0,1),dry=tileNoise(x/size,y/size,13,181);const gr=mix(58,143,gt)+dry*13,gg=mix(91,170,gt)-dry*8,gb=mix(39,83,gt)+dry*4;pixel=[Math.round(gr),Math.round(gg),Math.round(gb),255]}
 else if(kind==='asphalt'){const at=clamp(h*.72+.14,0,1);pixel=[Math.round(50+at*40),Math.round(54+at*42),Math.round(60+at*46),255]}
 else if(kind==='stone')pixel=[g,Math.round(g*.96),Math.round(g*.88),255];
 else pixel=[g,g,g,255];
 rgba.set(pixel,k);normal.set([Math.round(127.5+127.5*dx/n),Math.round(127.5+127.5*dy/n),Math.round(127.5+127.5/n),255],k);
 let r=kind==='grass'?Math.round(clamp(.87-(h-.5)*.18,0,1)*255):kind==='asphalt'?Math.round(clamp(.74+(h-.5)*.28,0,1)*255):kind==='roof'?Math.round(clamp(.72+(h-.5)*.28,0,1)*255):kind==='stone'?Math.round(clamp(.83+(h-.5)*.28,0,1)*255):Math.round(clamp(.91+(h-.5)*.28,0,1)*255);
 rough.set([r,r,r,255],k)}
 function tex(data,color=false){let t=new T.DataTexture(data,size,size,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t}
 return {map:tex(rgba,true),normalMap:tex(normal),roughnessMap:tex(rough)}
}
