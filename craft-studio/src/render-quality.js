export const TRACE_RESOLUTIONS=[[320,240],[640,480],[1280,720],[1920,1080]];
export function traceQuality({width,height,samples,bounces=4,denoise=false},{gpu=false,native=false}={}){
 const pixels=width*height,cap=gpu?(native?921600:2073600):307200,maxSamples=gpu?(native?24:48):12;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1920||height>1080||pixels>cap||!Number.isInteger(samples)||samples<1||samples>maxSamples||!Number.isInteger(bounces)||bounces<2||bounces>8||typeof denoise!=='boolean')throw Error('Renderqualität überschreitet '+(gpu?'GPU':'CPU')+'-Budget');return {width,height,pixels,samples,bounces,denoise}
}
// Display-space edge-preserving CPU fallback filter. Does not modify raw accumulation.
export function denoisePixels(pixels,width,height){
 if(pixels.length!==width*height*4||width*height>307200)throw Error('Entrauschungsbudget');const out=new Uint8ClampedArray(pixels.length),luma=i=>.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4,l=luma(i);let r=0,g=0,b=0,s=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const j=(Math.max(0,Math.min(height-1,y+dy))*width+Math.max(0,Math.min(width-1,x+dx)))*4,w=Math.exp(-Math.abs(l-luma(j))/18-Math.hypot(pixels[i]-pixels[j],pixels[i+1]-pixels[j+1],pixels[i+2]-pixels[j+2])/48-Math.abs(pixels[i+3]-pixels[j+3])/16)/(1+dx*dx+dy*dy);r+=pixels[j]*w;g+=pixels[j+1]*w;b+=pixels[j+2]*w;s+=w}out.set([r/s,g/s,b/s,pixels[i+3]],i)}return out
}

// Cap the viewport backing buffer independently from offline rendering.
export function viewportPixelRatio(width,height,dpr,native=false){
 if(![width,height,dpr].every(x=>Number.isFinite(x)&&x>0))throw Error('Ungültige Viewportgrösse');
 const cap=native?1440000:4194304;
 return Math.min(dpr,native?1.25:1.75,Math.sqrt(cap/(width*height)));
}
