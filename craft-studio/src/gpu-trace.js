import * as T from 'three';
import {MeshBVH,MeshBVHUniformStruct,FloatVertexAttributeTexture,shaderStructs,shaderIntersectFunction} from 'three-mesh-bvh';
import {decodeHDR} from './hdr.js';
import {skyRadiance} from './pathtrace.js';
import {TRACE_MAPS} from './trace-material.js';
import {keyLight} from './trace-light.js';
import {traceQuality} from './render-quality.js';
const vertexShader=`in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`;
const fragmentShader=`
precision highp float;precision highp int;precision highp usampler2D;precision highp isampler2D;precision highp sampler2DArray;
#define BVH_STACK_DEPTH 64
${shaderStructs}
${shaderIntersectFunction}
uniform BVH bvh;
uniform sampler2D attribs,normalAttrib,materialTable,envMap,previous;
uniform sampler2DArray maps;
uniform mat4 cameraWorld,cameraInverse;
uniform vec2 resolution;
uniform float exposure,envIntensity,rotation,lightSoftness;uniform vec3 lightDirection,lightColor;
uniform int sampleIndex,ortho,bounces;
out vec4 result;
uint rng=1u;
float rnd(){rng^=rng<<13u;rng^=rng>>17u;rng^=rng<<5u;return float(rng>>8u)/16777216.;}
vec3 cosineDir(vec3 n){float a=6.2831853*rnd(),r=sqrt(rnd());vec3 t=normalize(cross(abs(n.y)<.95?vec3(0.,1.,0.):vec3(1.,0.,0.),n));return normalize(t*r*cos(a)+cross(n,t)*r*sin(a)+n*sqrt(1.-r*r));}
vec3 linearColor(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec3 environment(vec3 d){vec2 q=vec2(fract((atan(d.z,d.x)+3.14159265+rotation)/6.2831853),acos(clamp(d.y,-1.,1.))/3.14159265);return max(vec3(0),texture(envMap,q).rgb)*envIntensity;}
vec4 mat(int m,int col){return texelFetch(materialTable,ivec2(col,m),0);}
vec4 mapAt(float layer,vec2 uv,vec4 fallback){return layer<0.?fallback:texture(maps,vec3(fract(uv),layer));}
vec3 path(vec3 o,vec3 d){
 vec3 throughput=vec3(1.),light=vec3(0.);int bounce=0;
 for(int pass=0;pass<24;pass++){
 if(bounce>=bounces)break;
 uvec4 ids=uvec4(0);vec3 geo=vec3(0.),bary=vec3(0.);float side=0.,dist=0.;
 if(!bvhIntersectFirstHit(bvh,o,d,ids,geo,bary,side,dist)||dist>20000.){light+=throughput*environment(d);break;}
 if(dist<.00001){o+=d*.0001;continue;}
 vec3 va=texelFetch1D(attribs,ids.x).xyz,vb=texelFetch1D(attribs,ids.y).xyz,vc=texelFetch1D(attribs,ids.z).xyz;
 vec2 uv=va.xy*bary.x+vb.xy*bary.y+vc.xy*bary.z;int m=int(va.z+.5);
 vec4 base=mat(m,0),em=mat(m,1),params=mat(m,2),layers=mat(m,3),other=mat(m,4),m0=mat(m,5),m1=mat(m,6),m2=mat(m,7);
 vec2 uv0=uv;uv=(mat3(m0.xyz,m1.xyz,m2.xyz)*vec3(uv,1.)).xy;
 vec4 albedo=mapAt(layers.x,uv,vec4(1.));float alpha=params.x*albedo.a;
 if(alpha<params.y||rnd()>alpha){o+=d*(dist+.0001);continue;}
 bounce++;vec3 n=normalize(texelFetch1D(normalAttrib,ids.x).xyz*bary.x+texelFetch1D(normalAttrib,ids.y).xyz*bary.y+texelFetch1D(normalAttrib,ids.z).xyz*bary.z)*side;if(dot(n,geo)<.1||dot(n,d)>=0.)n=geo;vec3 al=base.rgb*linearColor(albedo.rgb);
 if(layers.y>=0.){
  vec3 p0=texelFetch1D(bvh.position,ids.x).xyz,p1=texelFetch1D(bvh.position,ids.y).xyz,p2=texelFetch1D(bvh.position,ids.z).xyz;
  vec2 a=(mat3(m0.xyz,m1.xyz,m2.xyz)*vec3(vb.xy-va.xy,0.)).xy,b=(mat3(m0.xyz,m1.xyz,m2.xyz)*vec3(vc.xy-va.xy,0.)).xy;
  float det=a.x*b.y-a.y*b.x;if(abs(det)>1e-9){vec3 t=((p1-p0)*b.y-(p2-p0)*a.y)/det,bt=((p2-p0)*a.x-(p1-p0)*b.x)/det;t=normalize(t-n*dot(t,n));bt=normalize(bt-n*dot(bt,n)-t*dot(bt,t));vec3 nm=normalize(mat3(t,bt,n)*(mapAt(layers.y,uv,vec4(.5,.5,1.,1.)).xyz*2.-1.));if(dot(nm,geo)>.1&&dot(nm,d)<0.)n=nm;}
 }
 float rough=clamp(em.a*mapAt(layers.z,uv,vec4(1.)).g,.045,1.),metal=clamp(base.a*mapAt(layers.w,uv,vec4(1.)).b,0.,1.),ao=mapAt(other.x,uv,vec4(1.)).r;
 light+=throughput*em.rgb*linearColor(mapAt(other.y,uv,vec4(1.)).rgb);
 if(params.z>0.&&rnd()<params.z*(1.-metal)){float eta=side>0.?1./params.w:params.w,co=clamp(-dot(d,geo),0.,1.),k=1.-eta*eta*(1.-co*co),ct=sqrt(max(k,0.)),rs=(eta*co-ct)/max(eta*co+ct,1e-7),rp=(co-eta*ct)/max(co+eta*ct,1e-7),f=k<=0.?1.:.5*(rs*rs+rp*rp);vec3 r=refract(d,geo,eta);bool reflectRay=dot(r,r)<1e-8||rnd()<f;o+=d*dist;d=reflectRay?reflect(d,geo):normalize(r);if(!reflectRay)throughput*=sqrt(max(al,vec3(0.)));o+=geo*(dot(d,geo)>0.?.0001:-.0001);continue;}
 vec3 point=o+d*dist+geo*.0001,f0=mix(vec3(.04),al,metal),f=mix(f0,vec3(1.),pow(1.-clamp(-dot(d,n),0.,1.),5.));float prob=clamp(dot(f,vec3(.333333)),.05,.95);
 if(dot(lightColor,lightColor)>0.){vec3 l=normalize(mix(lightDirection,cosineDir(lightDirection),lightSoftness));float nl=max(0.,dot(n,l));uvec4 sid=uvec4(0);vec3 sn=vec3(0.),sb=vec3(0.);float ss=0.,sd=0.;if(nl>0.&&!bvhIntersectFirstHit(bvh,point,l,sid,sn,sb,ss,sd))light+=throughput*al*lightColor*nl*(1.-metal)*ao;}float coat=other.z*(.04+.96*pow(1.-clamp(-dot(d,n),0.,1.),5.));if(coat>0.&&rnd()<coat){d=normalize(mix(reflect(d,n),cosineDir(n),other.w*other.w));}else if(rnd()<prob){d=normalize(mix(reflect(d,n),cosineDir(n),rough*rough));throughput*=f/prob;}else{d=cosineDir(n);throughput*=al*(1.-f)*(1.-metal)*ao/(1.-prob);}
 if(dot(d,geo)<=0.)d=cosineDir(geo);o=point;if(dot(throughput,throughput)<.0001)break;
 }
 return clamp(light,vec3(0.),vec3(1e5));
}
void main(){ivec2 pixel=ivec2(gl_FragCoord.xy);rng=uint(pixel.x+pixel.y*int(resolution.x)+1)*747796405u+uint(sampleIndex+1)*2891336453u;if(rng==0u)rng=1u;
vec2 ndc=(vec2(pixel)+vec2(rnd(),rnd()))/resolution*2.-1.;vec4 p=cameraInverse*vec4(ndc,-1.,1.);vec3 nearPoint=(cameraWorld*vec4(p.xyz/p.w,1.)).xyz;vec3 origin=ortho==1?nearPoint:cameraWorld[3].xyz,d=ortho==1?normalize(-cameraWorld[2].xyz):normalize(nearPoint-origin);
vec3 c=path(origin,d),old=sampleIndex==0?vec3(0.):texelFetch(previous,pixel,0).rgb;result=vec4((old*float(sampleIndex)+c)/float(sampleIndex+1),1.);}
`;
const displayShader=`precision highp float;uniform sampler2D frame;uniform float exposure;out vec4 result;void main(){vec3 c=max(vec3(0.),texelFetch(frame,ivec2(gl_FragCoord.xy),0).rgb)*exposure;result=vec4(pow(c/(1.+c),vec3(1./2.2)),1.);}`;
const guideShader=`
precision highp float;precision highp int;precision highp usampler2D;precision highp isampler2D;
#define BVH_STACK_DEPTH 64
${shaderStructs}
${shaderIntersectFunction}
uniform BVH bvh;uniform mat4 cameraWorld,cameraInverse;uniform vec2 resolution;uniform int ortho;out vec4 result;
void main(){vec2 ndc=gl_FragCoord.xy/resolution*2.-1.;vec4 p=cameraInverse*vec4(ndc,-1.,1.);vec3 nearPoint=(cameraWorld*vec4(p.xyz/p.w,1.)).xyz;vec3 origin=ortho==1?nearPoint:cameraWorld[3].xyz,d=ortho==1?normalize(-cameraWorld[2].xyz):normalize(nearPoint-origin),n=vec3(0.),bary=vec3(0.);uvec4 ids=uvec4(0);float side=0.,dist=0.;bool hit=bvhIntersectFirstHit(bvh,origin,d,ids,n,bary,side,dist);result=hit?vec4(n,dist):vec4(0.,0.,0.,-1.);}
`;
const filterShader=`precision highp float;precision highp int;uniform sampler2D frame,guide;uniform int stride;out vec4 result;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),size=textureSize(frame,0);vec4 g=texelFetch(guide,p,0);vec3 c=max(vec3(0.),texelFetch(frame,p,0).rgb),sum=vec3(0.);float total=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 q=clamp(p+ivec2(x,y)*stride,ivec2(0),size-1);vec4 h=texelFetch(guide,q,0);if((g.w<0.)!=(h.w<0.))continue;vec3 v=max(vec3(0.),texelFetch(frame,q,0).rgb);float spatial=exp(-float(x*x+y*y)/3.),edge=g.w<0.?1.:pow(max(0.,dot(g.xyz,h.xyz)),24.)*exp(-abs(g.w-h.w)/max(.001,abs(g.w)*.025)),color=exp(-length(log(vec3(1.)+v)-log(vec3(1.)+c))*.8),w=spatial*edge*color;sum+=v*w;total+=w;}result=vec4(total>1e-7?sum/total:c,1.);}`;
function tex(data,w,h){const t=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);t.needsUpdate=true;t.minFilter=t.magFilter=T.NearestFilter;return t}
function makeMaterials(input,maxLayers){
 const table=new Float32Array(input.length*8*4),layers=[],size=128,identity=[1,0,0,0,1,0,0,0,1];
 input.forEach((m,i)=>{const offset=i*32,slots=TRACE_MAPS.map(k=>m.maps?.[k]||(k==='map'?m.texture:null)),matrix=slots.find(Boolean)?.matrix||identity,ids=slots.map(t=>{if(!t)return -1;if(t.width!==size||t.height!==size||t.data.length!==size*size*4||t.matrix.some((x,j)=>Math.abs(x-matrix[j])>1e-7))throw Error('GPU-Texturformat nicht unterstützt');if(layers.length>=Math.min(maxLayers,96))throw Error('GPU-Texturspeicherlimit');layers.push(t);return layers.length-1});
 table.set([...m.color,m.metalness,...m.emissive,m.roughness,m.opacity??1,m.alphaTest??0,m.transmission??0,m.ior??1.5,...ids.slice(0,4),ids[4],ids[5],m.clearcoat??0,m.clearcoatRoughness??.15,...matrix.slice(0,3),0,...matrix.slice(3,6),0,...matrix.slice(6,9),0],offset)});
 const data=new Uint8Array(Math.max(1,layers.length)*size*size*4);layers.forEach((t,i)=>{for(let y=0;y<size;y++){const from=(t.flipY?size-1-y:y)*size*4;data.set(t.data.subarray(from,from+size*4),(i*size+y)*size*4)}});const texture=new T.DataArrayTexture(data,size,size,Math.max(1,layers.length));texture.needsUpdate=true;texture.minFilter=texture.magFilter=T.LinearFilter;texture.wrapS=texture.wrapT=T.RepeatWrapping;return {table:tex(table,8,input.length),texture}
}
function makeEnvironment(input){let hdr=input.hdrBuffer?decodeHDR(input.hdrBuffer):null,w=hdr?Math.min(1024,hdr.width):256,h=hdr?Math.min(512,hdr.height):128,data=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;if(hdr){const j=(Math.floor(y*hdr.height/h)*hdr.width+Math.floor(x*hdr.width/w))*4;for(let c=0;c<3;c++)data[k+c]=Math.min(1e5,Math.max(0,hdr.data[j+c]||0))}else{const p=(x+.5)/w*Math.PI*2-Math.PI,t=(y+.5)/h*Math.PI,d=new T.Vector3(Math.cos(p)*Math.sin(t),Math.cos(t),Math.sin(p)*Math.sin(t)),rad=skyRadiance(d,input.settings?.hdrPreset);data.set(rad.toArray(),k)}data[k+3]=1}
 const t=tex(data,w,h);t.wrapS=T.RepeatWrapping;return t}
export async function renderGPU(input,onSample,alive=()=>true){
 const {width,height,samples,bounces=4,denoise=false,native=false,positions,uv,faceMaterials,materials,camera,settings={}}=input;traceQuality({width,height,samples,bounces,denoise},{gpu:true,native});if(!positions.length||positions.length%9||positions.length>900000||materials.length>128)throw Error('GPU-Szenenlimit');
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,preferLowPowerToHighPerformance:true});if(!gl||!gl.getExtension('EXT_color_buffer_float')){gl?.getExtension('WEBGL_lose_context')?.loseContext();throw Error('GPU-Pathtracing benötigt WebGL2 und Float-Renderziele')}
 const cleanup=[],own=x=>{cleanup.push(x);return x};let renderer;
 try{renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false});renderer.setSize(width,height,false);renderer.autoClear=false;let shaderError='';renderer.debug.onShaderError=(gl,program,vs,fs)=>{shaderError=gl.getProgramInfoLog(program)+' '+gl.getShaderInfoLog(vs)+' '+gl.getShaderInfoLog(fs)};
 const g=own(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(positions,3))),bvh=own(new MeshBVHUniformStruct());bvh.updateFrom(new MeshBVH(g,{indirect:true,maxLeafTris:8,maxDepth:30}));
 const attr=new Float32Array(positions.length);for(let i=0;i<positions.length/3;i++){attr[i*3]=uv?.[i*2]??0;attr[i*3+1]=uv?.[i*2+1]??0;attr[i*3+2]=faceMaterials[Math.floor(i/3)]}
 const attrTex=own(new FloatVertexAttributeTexture());attrTex.updateFrom(new T.BufferAttribute(attr,3));const normalTex=own(new FloatVertexAttributeTexture());if(input.normals?.length===positions.length)normalTex.updateFrom(new T.Float32BufferAttribute(input.normals,3));else{g.computeVertexNormals();normalTex.updateFrom(g.attributes.normal)}const pack=makeMaterials(materials,gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS));own(pack.table);own(pack.texture);const environment=own(makeEnvironment(input));
 const target=type=>own(new T.WebGLRenderTarget(width,height,{type,format:T.RGBAFormat,depthBuffer:false,stencilBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));let prev=target(T.FloatType),next=target(T.FloatType);const display=target(T.UnsignedByteType),guide=denoise?target(T.FloatType):null,filterA=denoise?target(T.FloatType):null,filterB=denoise?target(T.FloatType):null;
 const key=keyLight(settings);const uniforms={lightDirection:{value:key.direction},lightColor:{value:key.color},lightSoftness:{value:key.softness},bvh:{value:bvh},attribs:{value:attrTex},normalAttrib:{value:normalTex},materialTable:{value:pack.table},maps:{value:pack.texture},envMap:{value:environment},previous:{value:prev.texture},cameraWorld:{value:new T.Matrix4().fromArray(camera.world)},cameraInverse:{value:new T.Matrix4().fromArray(camera.inverse)},resolution:{value:new T.Vector2(width,height)},envIntensity:{value:settings.environment??1},rotation:{value:(settings.rotation||0)*Math.PI/180},sampleIndex:{value:0},bounces:{value:bounces},ortho:{value:camera.ortho?1:0}};
 const plane=own(new T.PlaneGeometry(2,2)),scene=new T.Scene(),cam=new T.Camera(),shader=own(new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false})),tone=own(new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader,fragmentShader:displayShader,uniforms:{frame:{value:next.texture},exposure:{value:settings.exposure??1}},depthTest:false,depthWrite:false})),quad=new T.Mesh(plane,shader);quad.frustumCulled=false;scene.add(quad);
 const makeShader=(fragmentShader,uniforms)=>own(new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false})),guideMat=denoise?makeShader(guideShader,{bvh:uniforms.bvh,cameraWorld:uniforms.cameraWorld,cameraInverse:uniforms.cameraInverse,resolution:uniforms.resolution,ortho:uniforms.ortho}):null,filter=denoise?makeShader(filterShader,{frame:{value:next.texture},guide:{value:guide.texture},stride:{value:1}}):null;
 // Tile each pass above VGA. Yield between tiles so cancel/UI events can run.
 const tile=width*height>307200?256:Math.max(width,height),yieldUI=()=>new Promise(r=>setTimeout(r,0));
 async function draw(mat,target,tiled=true){quad.material=mat;renderer.setRenderTarget(target);renderer.setViewport(0,0,width,height);if(tiled){renderer.setScissorTest(true);for(let y=0;y<height;y+=tile)for(let x=0;x<width;x+=tile){if(!alive())return false;renderer.setScissor(x,y,Math.min(tile,width-x),Math.min(tile,height-y));renderer.render(scene,cam);if(shaderError||gl.isContextLost())throw Error('GPU-Shader: '+shaderError.slice(0,300));if(tile<Math.max(width,height))await yieldUI()}renderer.setScissorTest(false)}else{renderer.setScissorTest(false);renderer.render(scene,cam)}if(shaderError||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU-Renderfehler '+shaderError.slice(0,300));return alive()}
 if(denoise&&!await draw(guideMat,guide))return;
 for(let i=0;i<samples;i++){if(!alive())return;uniforms.sampleIndex.value=i;uniforms.previous.value=prev.texture;if(!await draw(shader,next))return;
 // Denoise only on the final sample; the untouched accumulation feeds subsequent samples.
 let frame=next.texture;if(denoise&&i===samples-1){for(let j=0;j<3;j++){filter.uniforms.frame.value=frame;filter.uniforms.stride.value=1<<j;const dst=j%2===0?filterA:filterB;if(!await draw(filter,dst))return;frame=dst.texture}}
 // Avoid large synchronous readbacks on every high-resolution iteration.
 if(i===0||i===samples-1||width*height<=307200||i%4===3){tone.uniforms.frame.value=frame;if(!await draw(tone,display,false))return;const data=new Uint8Array(width*height*4),pixels=new Uint8ClampedArray(data.length);renderer.readRenderTargetPixels(display,0,0,width,height,data);if(gl.getError()!==gl.NO_ERROR)throw Error('GPU-Pixelabruf fehlgeschlagen');for(let y=0;y<height;y++)pixels.set(data.subarray(y*width*4,(y+1)*width*4),(height-y-1)*width*4);onSample(pixels,i+1)}[prev,next]=[next,prev];await yieldUI()}
 }finally{for(const item of cleanup.reverse())item.dispose();renderer?.dispose();renderer?.forceContextLoss()}
}
