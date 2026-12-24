import * as T from 'three';
import {checkImage} from './image-header.js';
export const MAPS=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'];
export const MATERIALS=[
 ['Keramik', '#efe8db',.24,0],['Gebürsteter Stahl','#bec6d0',.32,.95],
 ['Aluminium','#ccd3da',.28,.9],['Kupfer','#c4794c',.28,.95],
 ['Messing','#c9a34c',.3,.9],['Mattlack','#375c8c',.82,0],
 ['Hochglanzlack','#a83242',.12,0],['Gummi','#292b30',.9,0],
 ['Beton','#96938f',.92,0],['Holz (Grundmaterial)','#b48b60',.7,0],
 ['Kunststoff','#4db6b8',.42,0],['Transparent','#a1d8e5',.12,0,.25]
].map(([name,color,roughness,metalness,opacity=1])=>({name,color,roughness,metalness,opacity})).concat([{name:'Glas · Lichtbrechung',color:'#ffffff',roughness:.07,metalness:0,opacity:1,transmission:1,ior:1.5},{name:'Automobillack · Klarlack',color:'#234a85',roughness:.3,metalness:.25,opacity:1,clearcoat:1,clearcoatRoughness:.07}]);
export const materialData=o=>Object.fromEntries(['color','roughness','metalness','opacity','maps','uvMode','uvRepeat','uvOffset','uvRotation','emissive','emissiveIntensity','alphaTest','doubleSide','mapFlipY','uvCenter','alphaBlend','transmission','ior','clearcoat','clearcoatRoughness'].filter(k=>o[k]!==undefined).map(k=>[k,JSON.parse(JSON.stringify(o[k]))]));
export const IMAGE_LIMIT=700000;
export function validImage(s){if(typeof s!=='string'||s.length>IMAGE_LIMIT||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s))return false;try{const i=s.indexOf(','),mime=s.slice(5,s.indexOf(';'));const head=atob(s.slice(i+1,i+1+Math.min(174760,s.length-i-1)));checkImage(Uint8Array.from(head,c=>c.charCodeAt(0)),mime,1024,1048576);return true}catch{return false}}
export function validateAppearance(o){
 const range=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
 for(const k of ['clearcoat','clearcoatRoughness'])if(o[k]!==undefined&&!range(o[k],0,1))throw Error('Ungültiger Klarlack');
 if(o.transmission!==undefined&&!range(o.transmission,0,1))throw Error('Ungültige Lichtdurchlässigkeit');
 if(o.ior!==undefined&&!range(o.ior,1,2.5))throw Error('Brechungsindex 1 bis 2.5');
 if(o.maps!==undefined){if(!o.maps||typeof o.maps!=='object'||Array.isArray(o.maps)||Object.entries(o.maps).some(([k,v])=>!MAPS.includes(k)||!validImage(v)))throw Error('Ungültige Textur');}
 if(o.uvMode!==undefined&&!['original','box','xy','xz','yz','sphere'].includes(o.uvMode))throw Error('Ungültige UV-Projektion');
 if(o.uvRepeat!==undefined&&(!Array.isArray(o.uvRepeat)||o.uvRepeat.length!==2||!o.uvRepeat.every(n=>range(n,.01,100))))throw Error('Ungültige UV-Skalierung');
 if(o.uvOffset!==undefined&&(!Array.isArray(o.uvOffset)||o.uvOffset.length!==2||!o.uvOffset.every(n=>range(n,-100,100))))throw Error('Ungültiger UV-Versatz');
 if(o.uvRotation!==undefined&&!range(o.uvRotation,-360,360))throw Error('Ungültige UV-Drehung');
 if(o.uv!==undefined&&(!o.vertices||!Array.isArray(o.uv)||o.uv.length!==o.vertices.length/3*2||!o.uv.every(n=>range(n,-10000,10000))))throw Error('Ungültige UV-Koordinaten');
 if(o.emissive!==undefined&&!/^#[a-fA-F0-9]{6}$/.test(o.emissive))throw Error('Ungültige Emissionsfarbe');
 if(o.emissiveIntensity!==undefined&&!range(o.emissiveIntensity,0,10))throw Error('Ungültige Emission');
 if(o.alphaTest!==undefined&&!range(o.alphaTest,0,1))throw Error('Ungültiger Alpha-Test');
 if(o.uvCenter!==undefined&&(!Array.isArray(o.uvCenter)||o.uvCenter.length!==2||!o.uvCenter.every(n=>range(n,-100,100))))throw Error('Ungültiges UV-Zentrum');
 if(o.normals!==undefined&&(!o.vertices||!Array.isArray(o.normals)||o.normals.length!==o.vertices.length||!o.normals.every(n=>range(n,-1.001,1.001))))throw Error('Ungültige Normalen');
 if(o.alphaBlend!==undefined&&typeof o.alphaBlend!=='boolean')throw Error('Ungültiges Alpha-Blending');
 if(o.mapFlipY!==undefined&&typeof o.mapFlipY!=='boolean')throw Error('Ungültige Texturausrichtung');
 if(o.doubleSide!==undefined&&typeof o.doubleSide!=='boolean')throw Error('Ungültige Materialseite');
}
export async function imageData(image){
 const w=image.width||image.naturalWidth,h=image.height||image.naturalHeight;
 if(!w||!h||w>8192||h>8192||w*h>24000000)throw Error('Bildauflösung zu gross');
 const canvas=document.createElement('canvas');let scale=Math.min(1,1024/Math.max(w,h));
 for(let attempt=0;attempt<5;attempt++){canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/webp',.86);if(validImage(data))return data;scale*=.7}
 throw Error('Textur zu gross');
}
export async function photoData(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file?.type)||file.size>12*1024*1024)throw Error('Nur PNG/JPEG/WebP bis 12 MB');
 checkImage(await file.slice(0,131072).arrayBuffer(),file.type);const img=await createImageBitmap(file);try{return await imageData(img)}finally{img.close()}
}
export function projectUV(g,mode='original'){
 if(mode==='original'&&g.hasAttribute('uv'))return g;
 if(mode==='original')mode='box';
 // Nonindexed triangles allow independent face projections and seams.
 if(g.index){const next=g.toNonIndexed();g.dispose();g=next}
 g.computeBoundingBox();const box=g.boundingBox,size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),p=g.getAttribute('position'),uv=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
 const norm=(v,k)=>(v-box.min.getComponent(k))/Math.max(size.getComponent(k),1e-9);
 for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);n.subVectors(b,a).cross(c.clone().sub(a));let plane=mode;if(mode==='box'){const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);plane=x>=y&&x>=z?'yz':y>=z?'xz':'xy'}
 const tri=[];for(const v of [a,b,c]){if(mode==='sphere'){const d=v.clone().sub(center).normalize();tri.push([.5+Math.atan2(d.z,d.x)/(2*Math.PI),.5+Math.asin(d.y)/Math.PI])}else{const [x,y]={xy:[0,1],xz:[0,2],yz:[2,1]}[plane];tri.push([norm(v.getComponent(x),x),norm(v.getComponent(y),y)])}}
 if(mode==='sphere'&&Math.max(...tri.map(t=>t[0]))-Math.min(...tri.map(t=>t[0]))>.5)for(const t of tri)if(t[0]<.5)t[0]++;
 for(const t of tri)uv.push(...t)}g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;
}
export function disposeMaterial(m){for(const k of MAPS)m[k]?.dispose();m.dispose()}
export function createMaterial(o,onLoaded=()=>{}){
 const physical=(o.transmission??0)>0||o.ior!==undefined||(o.clearcoat??0)>0,Material=physical?T.MeshPhysicalMaterial:T.MeshStandardMaterial;const m=new Material({color:o.color,roughness:o.roughness,metalness:o.metalness,opacity:o.opacity,transparent:o.opacity<1||o.alphaBlend===true,side:o.doubleSide===false?T.FrontSide:T.DoubleSide,depthWrite:o.opacity===1&&!o.alphaBlend,emissive:o.emissive||'#000000',emissiveIntensity:o.emissiveIntensity??1,alphaTest:o.alphaTest??0,...(physical?{transmission:o.transmission??0,ior:o.ior??1.5,clearcoat:o.clearcoat??0,clearcoatRoughness:o.clearcoatRoughness??.15}: {})});
 for(const [slot,data] of Object.entries(o.maps||{})){const tex=new T.TextureLoader().load(data,onLoaded,undefined,onLoaded);tex.flipY=o.mapFlipY!==false;tex.colorSpace=['map','emissiveMap'].includes(slot)?T.SRGBColorSpace:T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.fromArray(o.uvRepeat||[1,1]);tex.offset.fromArray(o.uvOffset||[0,0]);tex.center.fromArray(o.uvCenter||[.5,.5]);tex.rotation=(o.uvRotation||0)*Math.PI/180;m[slot]=tex}
 return m;
}
