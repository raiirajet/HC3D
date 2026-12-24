// Dimension checks before browser decoding; refuse unknown formats and giant images.
export function imageDimensions(bytes,mime){
 const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes),v=new DataView(b.buffer,b.byteOffset,b.byteLength),ascii=(start,n)=>String.fromCharCode(...b.subarray(start,start+n));let width=0,height=0;
 if(mime==='image/png'&&b.length>=24&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a&&ascii(12,4)==='IHDR'){width=v.getUint32(16);height=v.getUint32(20)}
 else if(mime==='image/jpeg'&&b.length>=4&&b[0]===0xff&&b[1]===0xd8){let i=2;while(i+4<b.length){if(b[i++]!==0xff)break;while(b[i]===0xff)i++;const marker=b[i++];if(marker===0xda||marker===0xd9)break;if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;if(i+2>b.length)break;const len=v.getUint16(i);if(len<2||i+len>b.length)break;if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&len>=8){height=v.getUint16(i+3);width=v.getUint16(i+5);break}i+=len}}
 else if(mime==='image/webp'&&b.length>=30&&ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP'){const fmt=ascii(12,4);if(fmt==='VP8X'){width=1+b[24]+(b[25]<<8)+(b[26]<<16);height=1+b[27]+(b[28]<<8)+(b[29]<<16)}else if(fmt==='VP8 '&&b[23]===0x9d&&b[24]===1&&b[25]===0x2a){width=v.getUint16(26,true)&0x3fff;height=v.getUint16(28,true)&0x3fff}else if(fmt==='VP8L'&&b[20]===0x2f){const n=v.getUint32(21,true);width=(n&0x3fff)+1;height=((n>>>14)&0x3fff)+1}}
 if(!width||!height)throw Error('Bildformat oder Bildheader nicht unterstützt');
 return {width,height}
}
export function checkImage(bytes,mime,max=8192,pixels=24000000){const d=imageDimensions(bytes,mime);if(d.width>max||d.height>max||d.width*d.height>pixels)throw Error('Bildauflösung zu gross');return d}
