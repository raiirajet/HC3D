import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {skyRadiance} from './pathtrace.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
export const DEFAULT_STUDIO={preset:'studio',exposure:1.2,environment:1,shadow:.35,background:'#172536',hdrPreset:'room',hdrId:null,rotation:0};
const presets={
 studio:[0xdfeeff,0x46546b,1.5,0xffecd4,2.5,0x8bc7ff,1.1],
 warm:[0xffe8c8,0x6a4b35,1.2,0xffc38a,3.2,0xffe8bd,.8],
 cool:[0xdcecff,0x35465e,1.3,0xe4eeff,2.8,0x8fbcff,1.5],
 neutral:[0xffffff,0x777777,1.4,0xffffff,2.6,0xffffff,1.0]
};
export function makeStudio(renderer,scene){
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),built=pmrem.fromScene(room,.04);room.dispose();
 const hemi=new T.HemisphereLight(),key=new T.DirectionalLight(),fill=new T.DirectionalLight();
 key.position.set(4,8,5);fill.position.set(-4,2,-5);key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.025;key.shadow.bias=-.00015;key.shadow.radius=3;scene.add(hemi,key,fill,key.target);
 const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.ShadowMaterial({opacity:.35,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.012;floor.receiveShadow=true;floor.name='Studio shadow catcher';scene.add(floor);
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 let hdr=null;scene.environment=built.texture;let currentPreset='room';
 function apply(s=DEFAULT_STUDIO){const [sky,ground,hi,k,ki,f,fi]=presets[s.preset]||presets.studio;hemi.color.set(sky);hemi.groundColor.set(ground);hemi.intensity=hi;key.color.set(k);key.intensity=ki;fill.color.set(f);fill.intensity=fi;renderer.toneMappingExposure=s.exposure;scene.environmentIntensity=s.environment;scene.background=new T.Color(s.background);floor.material.opacity=s.shadow;floor.visible=s.shadow>0;scene.environmentRotation.y=(s.rotation||0)*Math.PI/180;if(!s.hdrId&&currentPreset!==(s.hdrPreset||'room'))setEnvironment(s.hdrPreset||'room')}
 function fit(model){const box=new T.Box3();for(const mesh of model.children)if(mesh.visible)box.expandByObject(mesh);const c=box.isEmpty()?new T.Vector3():box.getCenter(new T.Vector3());const span=box.isEmpty()?5:Math.max(3,box.getSize(new T.Vector3()).length()*.7);key.target.position.copy(c);key.position.copy(c).add(new T.Vector3(span,span*2,span));const cam=key.shadow.camera;cam.left=cam.bottom=-span;cam.right=cam.top=span;cam.near=.05;cam.far=span*5;cam.updateProjectionMatrix();floor.position.set(c.x,box.isEmpty()?-.012:Math.min(0,box.min.y)-.012,c.z);floor.scale.setScalar(Math.max(1,span/50))}
 function setEnvironment(kind){clearHDR();currentPreset=kind;if(kind==='room')return;const w=128,h=64,data=new Float32Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=(y+.5)/h*Math.PI,p=(x+.5)/w*Math.PI*2,d=new T.Vector3(Math.sin(t)*Math.cos(p),Math.cos(t),Math.sin(t)*Math.sin(p));const c=skyRadiance(d,kind),i=(y*w+x)*4;data.set([c.x,c.y,c.z,1],i)}const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.LinearSRGBColorSpace;tex.needsUpdate=true;try{hdr=pmrem.fromEquirectangular(tex);scene.environment=hdr.texture}finally{tex.dispose()}}
 async function loadHDR(file){
 if(!/\.hdr$/i.test(file?.name)||file.size>16*1024*1024)throw Error('Nur Radiance HDR bis 16 MB');
 const buffer=await file.arrayBuffer();loadHDRBuffer(buffer)}
 function loadHDRBuffer(buffer){if(!(buffer instanceof ArrayBuffer)||buffer.byteLength>8*1024*1024)throw Error('HDR-Limit: 8 MB');const header=new TextDecoder().decode(buffer.slice(0,8192));const dim=header.match(/(?:^|\n)-Y (\d+) \+X (\d+)\r?\n/);
 if(!/^#\?(RADIANCE|RGBE)/.test(header)||!dim||+dim[1]<1||+dim[2]<1||+dim[1]*+dim[2]>4194304||+dim[1]>2048||+dim[2]>4096)throw Error('Ungültige oder zu grosse HDR-Auflösung');
 const parsed=new RGBELoader().parse(buffer);if(!parsed)throw Error('HDR konnte nicht gelesen werden');
 const tex=new T.DataTexture(parsed.data,parsed.width,parsed.height,T.RGBAFormat,parsed.type);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.LinearSRGBColorSpace;tex.flipY=true;tex.needsUpdate=true;
 try{const next=pmrem.fromEquirectangular(tex);hdr?.dispose();hdr=next;scene.environment=hdr.texture}finally{tex.dispose()}
 }
 function clearHDR(){scene.environment=built.texture;hdr?.dispose();hdr=null;currentPreset='room'}
 return {apply,fit,loadHDR,loadHDRBuffer,setEnvironment,clearHDR,floor};
}
