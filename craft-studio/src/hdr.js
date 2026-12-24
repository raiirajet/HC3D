import * as T from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
export function decodeHDR(buffer,type=T.FloatType){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<32||buffer.byteLength>8*1024*1024)throw Error('HDR-Limit: 8 MB');
 const header=new TextDecoder().decode(buffer.slice(0,8192)),dim=header.match(/(?:^|\n)-Y (\d+) \+X (\d+)\r?\n/);
 if(!/^#\?(RADIANCE|RGBE)/.test(header)||!dim||+dim[1]<1||+dim[2]<1||+dim[1]*+dim[2]>4194304||+dim[1]>2048||+dim[2]>4096)throw Error('Ungültige oder zu grosse HDR-Auflösung');
 // Reject truncated and oversized flat/RLE payloads before the decoder allocates.
 const w=+dim[2],h=+dim[1],start=dim.index+dim[0].length,bytes=new Uint8Array(buffer);let pos=start;
 if(w<8||bytes[pos]!==2||bytes[pos+1]!==2||bytes[pos+2]&128){if(bytes.length-pos!==w*h*4)throw Error('Ungültige HDR-Pixeldaten')}
 else{for(let y=0;y<h;y++){if(pos+4>bytes.length||bytes[pos]!==2||bytes[pos+1]!==2||((bytes[pos+2]<<8)|bytes[pos+3])!==w)throw Error('Ungültige HDR-Zeile');pos+=4;for(let ch=0;ch<4;ch++){let n=0;while(n<w){if(pos>=bytes.length)throw Error('Unvollständige HDR-Pixeldaten');const code=bytes[pos++],run=code>128,count=run?code-128:code,size=run?1:count;if(!count||n+count>w||pos+size>bytes.length)throw Error('Ungültige HDR-RLE-Daten');pos+=size;n+=count}}}if(pos!==bytes.length)throw Error('Ungültige HDR-Pixeldaten')}
 const parsed=new RGBELoader().setDataType(type).parse(buffer);
 if(!parsed||parsed.width!==+dim[2]||parsed.height!==+dim[1]||parsed.data.length!==parsed.width*parsed.height*4)throw Error('HDR konnte nicht gelesen werden');
 return parsed;
}
// Radiance rows run from north to south; wrap longitude, clamp latitude.
export function sampleHDR({width,height,data},direction,rotation=0){
 const a=Math.atan2(direction.z,direction.x)+Math.PI+rotation*Math.PI/180,u=a/(2*Math.PI),v=Math.acos(T.MathUtils.clamp(direction.y,-1,1))/Math.PI;
 const fx=(u-Math.floor(u))*width-.5,fy=T.MathUtils.clamp(v*height-.5,0,height-1),x0=Math.floor(fx),y0=Math.floor(fy),dx=fx-x0,dy=fy-y0;
 const sample=(x,y,k)=>Math.min(1e5,Math.max(0,data[(Math.min(height-1,y)*width+((x%width+width)%width))*4+k]||0));
 const c=[0,1,2].map(k=>(sample(x0,y0,k)*(1-dx)+sample(x0+1,y0,k)*dx)*(1-dy)+(sample(x0,y0+1,k)*(1-dx)+sample(x0+1,y0+1,k)*dx)*dy);
 return new T.Vector3(...c);
}
