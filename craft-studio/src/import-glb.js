import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {imageData,MAPS} from './appearance.js';
import {checkImage} from './image-header.js';
import {object} from './model.js';
const MAX=300000;
export function checkGLB(buffer){
 const v=new DataView(buffer);if(v.byteLength<20||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==v.byteLength)throw Error('Ungültiger GLB-Container');
 const size=v.getUint32(12,true);if(size>2*1024*1024||size+20>v.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('Ungültiger GLB-Header');
 const d=JSON.parse(new TextDecoder().decode(buffer.slice(20,20+size)));if(!d||d.asset?.version!=='2.0')throw Error('Nur GLB 2.0');
 if((d.buffers||[]).some(b=>b.uri!==undefined)|| (d.images||[]).some(i=>i.uri!==undefined||!['image/png','image/jpeg','image/webp'].includes(i.mimeType)||!Number.isInteger(i.bufferView)))throw Error('Nur eingebettete GLB-Ressourcen');
 if((d.nodes||[]).length>1000||(d.meshes||[]).length>500||(d.images||[]).length>32||(d.accessors||[]).length>3000||(d.accessors||[]).some(a=>!Number.isInteger(a.count)||a.count<0||a.count>MAX)||(d.bufferViews||[]).some(b=>!Number.isInteger(b.byteLength)||b.byteLength<0||b.byteLength>25*1024*1024))throw Error('GLB überschreitet Importlimits');
 if((d.accessors||[]).reduce((n,a)=>n+a.count,0)>2400000||(d.bufferViews||[]).length>3000)throw Error('GLB-Datenbudget überschritten');
 const binHeader=20+size,hasBin=binHeader+8<=v.byteLength,binSize=hasBin?v.getUint32(binHeader,true):0,binStart=binHeader+8;
 if(hasBin&&(v.getUint32(binHeader+4,true)!==0x004e4942||binStart+binSize>v.byteLength))throw Error('Ungültiger GLB-Binärblock');
 if((d.buffers||[]).length>1||(d.buffers||[]).some(b=>!Number.isInteger(b.byteLength)||b.byteLength<0||b.byteLength>binSize))throw Error('Ungültiger GLB-Buffer');
 for(const bv of d.bufferViews||[]){const off=bv.byteOffset??0;if(bv.buffer!==0||!Number.isInteger(off)||off<0||off+bv.byteLength>binSize)throw Error('Ungültiger GLB-Bufferbereich')}
 for(const image of d.images||[]){const bv=d.bufferViews?.[image.bufferView];if(!bv||bv.byteLength>12*1024*1024)throw Error('GLB-Bild zu gross');checkImage(new Uint8Array(buffer,binStart+(bv.byteOffset||0),Math.min(bv.byteLength,131072)),image.mimeType)}
 if((d.extensionsRequired||[]).some(e=>!['KHR_materials_unlit','KHR_texture_transform','KHR_materials_emissive_strength','EXT_texture_webp','KHR_mesh_quantization','KHR_materials_transmission','KHR_materials_ior','KHR_materials_clearcoat'].includes(e)))throw Error('Nicht unterstützte erforderliche GLB-Erweiterung');
 // Reject node cycles and excessive nesting before handing to loader.
 const walk=(i,path)=>{if(!Number.isInteger(i)||!d.nodes?.[i]||path.has(i)||path.size>64)throw Error('Ungültige GLB-Hierarchie');const next=new Set(path);next.add(i);for(const j of d.nodes[i].children||[])walk(j,next)};
 const parent=new Set();for(const n of d.nodes||[])for(const child of n.children||[]){if(parent.has(child))throw Error('Mehrfach-Eltern in GLB');parent.add(child)}
 for(let i=0;i<(d.nodes||[]).length;i++)walk(i,new Set());
 return d;
}
export async function importGLB(buffer,name){
 checkGLB(buffer);const manager=new T.LoadingManager();manager.setURLModifier(url=>{if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('Externe GLB-Ressourcen werden nicht geladen');return url});
 const gltf=await new GLTFLoader(manager).parseAsync(buffer,''),root=gltf.scene,out=[],textureData=new Map();let count=0,assetBytes=0,unsupported=0;root.updateMatrixWorld(true);
 try{
 const nodes=[];root.traverse(n=>{if(n.isMesh)nodes.push(n)});
 for(const n of nodes){
 if(n.isSkinnedMesh||n.isInstancedMesh||n.morphTargetInfluences?.length)throw Error('Rigging, Instanzen und Morph-Ziele werden noch nicht importiert');
 const g=n.geometry,p=g.getAttribute('position'),uv=g.getAttribute('uv'),normal=g.getAttribute('normal');if(!p)continue;
 const length=g.index?.count??p.count,groups=g.groups.length?g.groups:[{start:0,count:length,materialIndex:0}];
 for(const gr of groups){if(!Number.isInteger(gr.start)||!Number.isInteger(gr.count)||gr.start<0||gr.count<3||gr.count%3||gr.start+gr.count>length)throw Error('Ungültige GLB-Dreiecksgruppe');
 count+=gr.count;if(count>MAX||out.length>=500)throw Error('Import überschreitet Geometrie-Limit');
 const mat=Array.isArray(n.material)?n.material[gr.materialIndex]:n.material;
 const vertices=[],uvData=[],normals=[],v=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(n.matrixWorld),reverse=n.matrixWorld.determinant()<0;
 for(let i=gr.start;i<gr.start+gr.count;i+=3)for(const j of reverse?[0,2,1]:[0,1,2]){const idx=g.index?g.index.getX(i+j):i+j;v.fromBufferAttribute(p,idx).applyMatrix4(n.matrixWorld);vertices.push(v.x,v.y,v.z);if(uv)uvData.push(uv.getX(idx),uv.getY(idx));if(normal){v.fromBufferAttribute(normal,idx).applyNormalMatrix(nm);normals.push(v.x,v.y,v.z)}}
 const maps={};let transform=null;
 for(const k of MAPS){const tex=mat?.[k];if(!tex)continue;if(tex.channel>0){unsupported++;continue}if(!textureData.has(tex.image))textureData.set(tex.image,await imageData(tex.image));maps[k]=textureData.get(tex.image);assetBytes+=maps[k].length;if(assetBytes>8*1024*1024)throw Error('GLB-Texturlimit erreicht');const tr={uvRepeat:tex.repeat.toArray(),uvOffset:tex.offset.toArray(),uvRotation:tex.rotation*180/Math.PI,mapFlipY:tex.flipY,uvCenter:tex.center.toArray()};if(!transform)transform=tr;else if(JSON.stringify(transform)!==JSON.stringify(tr))unsupported++}
 if(mat?.isMeshBasicMaterial||mat?.vertexColors||mat?.isMeshPhysicalMaterial&&(mat.transmissionMap||mat.clearcoatMap||mat.clearcoatRoughnessMap||mat.clearcoatNormalMap||mat.sheen>0||mat.iridescence>0||mat.anisotropy>0||mat.thickness>0))unsupported++;
 out.push(object('mesh',{name:(n.name||name).slice(0,120),p:[0,0,0],vertices,...(uv?{uv:uvData}:{}),...(normal?{normals}:{}),color:mat?.color?'#'+mat.color.getHexString():'#67b9ce',roughness:mat?.roughness??.45,metalness:mat?.metalness??0,...(mat?.isMeshPhysicalMaterial?{transmission:mat.transmission??0,ior:mat.ior??1.5,clearcoat:mat.clearcoat??0,clearcoatRoughness:mat.clearcoatRoughness??.15}:{}),opacity:Math.max(.05,mat?.opacity??1),alphaBlend:!!mat?.transparent,alphaTest:mat?.alphaTest??0,doubleSide:mat?.side===T.DoubleSide,emissive:mat?.emissive?'#'+mat.emissive.getHexString():'#000000',emissiveIntensity:Math.min(10,mat?.emissiveIntensity??1),maps,...transform}));
 }}
 if(!out.length)throw Error('Keine Dreiecksgeometrie gefunden');return {objects:out,unsupported:unsupported+(gltf.animations?.length||0)};
 }finally{const resources=new Set(),images=new Set();root.traverse(n=>{if(n.geometry)resources.add(n.geometry);for(const m of [].concat(n.material||[])){resources.add(m);for(const val of Object.values(m))if(val?.isTexture){resources.add(val);if(val.image?.close)images.add(val.image)}}});for(const r of resources)r.dispose();for(const i of images)i.close()}
}
