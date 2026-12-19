import {validateParametric,reconcileParametric} from './parametric.js';
import {validateSketches} from './sketch-cad.js';
import {validContours,validFrame} from './sketch.js';
import {validateConstraints,constraintError} from './constraints.js';
import {validateAppearance} from './appearance.js';
import {validateModifiers,evaluateModifiers} from './modifiers.js';
import {rawGeometry} from './geometry.js';
import {triangleVertices} from './cad.js';
import {validFeature,MAX_FEATURES} from './features.js';
export const KEY='craft-studio.project.v1';
export const KINDS=['box','sphere','cylinder','cone','torus','capsule','extrude','mesh'];
export const PLANES=['XZ','XY','YZ'];
export const clone=v=>JSON.parse(JSON.stringify(v));
export const snap=(v,step)=>step>0?Math.round(v/step)*step:v;
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const tuple=(v,n,min,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>finite(x,min,max));
const uid=()=>globalThis.crypto.randomUUID();
export function blank(){return {schema:1,title:'Unbenannt',objects:[]}}
export function object(kind,props={}){return {id:uid(),name:({box:'Würfel',sphere:'Kugel',cylinder:'Zylinder',cone:'Kegel',torus:'Ring',capsule:'Kapsel',extrude:'Extrusion',mesh:'Mesh'})[kind],kind,p:[0,.5,0],r:[0,0,0],s:[1,1,1],color:'#67b9ce',roughness:.45,metalness:.1,opacity:1,hidden:false,locked:false,...props}}
export function area(points){return points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+p[0]*q[1]-p[1]*q[0]},0)/2}
function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
export function validPolygon(p){
 if(!Array.isArray(p)||p.length<3||p.length>512||!p.every(v=>tuple(v,2,-10000,10000))||Math.abs(area(p))<1e-8)return false;
 const on=(a,b,c)=>Math.abs(cross(a,b,c))<1e-8&&c[0]>=Math.min(a[0],b[0])-1e-8&&c[0]<=Math.max(a[0],b[0])+1e-8&&c[1]>=Math.min(a[1],b[1])-1e-8&&c[1]<=Math.max(a[1],b[1])+1e-8;
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8)return false;
 for(let j=i+1;j<p.length;j++){if(j===i+1||(i===0&&j===p.length-1))continue;const c=p[j],d=p[(j+1)%p.length];if((cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))return false}}
 return true;
}
export function validate(d){
 if(!d||d.schema!==1||typeof d.title!=='string'||d.title.length>120||!Array.isArray(d.objects)||d.objects.length>500)throw Error('Ungültiges Projektformat');
 validateSketches(d.sketches);validateParametric(d);
 const groups=d.groups??[];if(!Array.isArray(groups)||groups.length>100)throw Error('Ungültige Gruppen');const gids=new Set();for(const g of groups){if(!g||typeof g.id!=='string'||gids.has(g.id)||typeof g.name!=='string'||g.name.length>80||typeof g.hidden!=='boolean'||typeof g.locked!=='boolean'||!(g.parentId===null||typeof g.parentId==='string'))throw Error('Ungültige Gruppe');gids.add(g.id)}for(const g of groups){const seen=new Set([g.id]);let p=g.parentId;while(p){if(seen.has(p)||!gids.has(p))throw Error('Ungültige Gruppenhierarchie');seen.add(p);p=groups.find(x=>x.id===p).parentId}}
 const ids=new Set();let vertices=0, assets=0, evaluated=0;
 const appearance=o=>{validateAppearance(o);assets+=Object.values(o.maps||{}).reduce((n,s)=>n+s.length,0);if(assets>8*1024*1024)throw Error('Projekt-Texturlimit erreicht')};
 if(d.materials!==undefined){if(!Array.isArray(d.materials)||d.materials.length>24)throw Error('Materialbibliothek zu gross');for(const m of d.materials){if(!m||typeof m.name!=='string'||m.name.length>80||!/^#[a-fA-F0-9]{6}$/.test(m.color)||!finite(m.roughness,0,1)||!finite(m.metalness,0,1)||!finite(m.opacity,.05,1))throw Error('Ungültiges Bibliotheksmaterial');appearance(m)}}
 if(d.templates!==undefined){if(!Array.isArray(d.templates)||d.templates.length>20)throw Error('Objektbibliothek zu gross');for(const o of d.templates){if(!o||o.groupId!=null||o.features||o.featureBase)throw Error('Ungültige Objektvorlage');validate({schema:1,title:'Vorlage',objects:[o]});appearance(o);vertices+=(o.vertices?.length||0)/3}}
 if(d.studio!==undefined){const s=d.studio;if(!s||!['studio','warm','cool','neutral'].includes(s.preset)||!finite(s.exposure,.2,3)||!finite(s.environment,0,3)||!finite(s.shadow,0,1)||typeof s.background!=='string'||!/^#[a-fA-F0-9]{6}$/.test(s.background))throw Error('Ungültige Beleuchtung');if(s.hdrPreset!==undefined&&!['room','atelier','daylight','dusk'].includes(s.hdrPreset)||s.hdrId!=null&&(typeof s.hdrId!=='string'||!/^[a-f0-9-]{36}$/.test(s.hdrId))||s.rotation!==undefined&&!finite(s.rotation,-180,180))throw Error('Ungültige HDR-Umgebung');for(const [k,a,b] of [['lightAzimuth',-180,180],['lightElevation',5,89],['lightIntensity',0,4],['lightSoftness',0,.5]])if(s[k]!==undefined&&!finite(s[k],a,b))throw Error('Ungültiges Zusatzlicht');if(s.lightColor!==undefined&&!/^#[a-fA-F0-9]{6}$/.test(s.lightColor))throw Error('Ungültige Lichtfarbe')}
 if(d.cameras!==undefined){if(!Array.isArray(d.cameras)||d.cameras.length>12||d.cameras.some(c=>!c||typeof c.name!=='string'||c.name.length>80||!tuple(c.position,3,-10000,10000)||!tuple(c.target,3,-10000,10000)||!tuple(c.up,3,-1,1)||!finite(c.height,.001,20000)||typeof c.ortho!=='boolean'))throw Error('Ungültige Kamera')}
 for(const o of d.objects){
 if(!o||typeof o.id!=='string'||o.id.length>100||ids.has(o.id)||typeof o.name!=='string'||o.name.length>120||!KINDS.includes(o.kind)||!tuple(o.p,3,-10000,10000)||!tuple(o.r,3,-10000,10000)||!tuple(o.s,3,.001,10000)||!/^#[a-fA-F0-9]{6}$/.test(o.color)||!finite(o.roughness,0,1)||!finite(o.metalness,0,1)||!finite(o.opacity,.05,1)||typeof o.hidden!=='boolean'||typeof o.locked!=='boolean')throw Error('Ungültiges Objekt');
 appearance(o);if(o.features!==undefined||o.featureBase!==undefined){if(o.kind!=='mesh'||!Array.isArray(o.features)||o.features.length>MAX_FEATURES||!o.features.every(validFeature)||!Array.isArray(o.featureBase)||o.featureBase.length<9||o.featureBase.length%9||o.featureBase.length>270000||!o.featureBase.every(x=>finite(x,-10000,10000)))throw Error('Ungültiger Feature-Verlauf');vertices+=o.featureBase.length/3}
 ids.add(o.id);if(o.groupId!=null&&!gids.has(o.groupId))throw Error('Unbekannte Gruppe');if(o.liveAxis!==undefined&&![-1,0,1,2].includes(o.liveAxis))throw Error('Ungültige Symmetrieachse');
 if(o.radius!==undefined&&(o.kind!=='box'||!finite(o.radius,0,.49)))throw Error('Ungültiger Abrundungsradius');
 if(o.kind==='extrude'&&(!validContours(o.points,o.holes)||!finite(o.depth,.001,10000)||!PLANES.includes(o.plane)||!finite(o.offset,-10000,10000)))throw Error('Ungültige Skizze');
 if(o.holes!==undefined&&o.kind!=='extrude'||o.sketchFrame!==undefined&&(o.kind!=='extrude'||!validFrame(o.sketchFrame)))throw Error('Ungültige Skizzenebene oder Löcher');
 if(o.constraints!==undefined){if(o.kind!=='extrude')throw Error('Zwangsbedingungen nur an Skizzenprofilen');validateConstraints(o.points,o.constraints);if(constraintError(o.points,o.constraints)>1e-6)throw Error('Profil verletzt Zwangsbedingungen')}
 if(o.kind==='mesh'){if(!Array.isArray(o.vertices)||o.vertices.length%9||o.vertices.length<9||!o.vertices.every(x=>finite(x,-10000,10000)))throw Error('Ungültiges Mesh');vertices+=o.vertices.length/3;if(vertices>300000)throw Error('Mesh-Limit erreicht')}
 if(o.segments!==undefined&&(!['sphere','cylinder','cone','torus','capsule'].includes(o.kind)||!Number.isInteger(o.segments)||!finite(o.segments,8,64)))throw Error('Ungültige Segmentzahl');
 validateModifiers(o.modifiers);if(o.modifiers?.some(m=>m.enabled)){const g=rawGeometry(o);try{evaluated+=evaluateModifiers(triangleVertices(g),o.modifiers).length/3}finally{g.dispose()}}else{const seg=o.segments??({torus:48,capsule:24}[o.kind]||40);evaluated+=({box:o.radius>0?10000:36,sphere:6*seg*Math.max(8,Math.round(seg*.6)),cylinder:12*seg,cone:9*seg,torus:96*seg,capsule:156*seg,extrude:((o.points?.length||0)+(o.holes||[]).reduce((n,h)=>n+h.length,0))*12+192,mesh:(o.vertices?.length||0)/3})[o.kind]}if(evaluated>600000)throw Error('Projekt-Geometriebudget erreicht')
 }
 if(vertices>300000)throw Error('Mesh-Limit erreicht');
 return d;
}
export class History{
 constructor(doc=blank()){this.doc=clone(validate(doc));this.past=[];this.future=[]}
 apply(next){validate(next);const old=JSON.stringify(this.doc),n=JSON.stringify(next);if(old===n)return false;this.past.push(old);let bytes=this.past.reduce((sum,s)=>sum+s.length*2,0);while(this.past.length>40||bytes>24*1024*1024){bytes-=this.past.shift().length*2}this.future=[];this.doc=clone(next);return true}
 change(fn){const next=clone(this.doc);fn(next);reconcileParametric(this.doc,next);return this.apply(next)}
 trim(){let bytes=[...this.past,...this.future].reduce((n,s)=>n+s.length*2,0);while(bytes>24*1024*1024&&(this.past.length||this.future.length)){const a=this.past.length?this.past:this.future;bytes-=a.shift().length*2}}
 undo(){if(!this.past.length)return false;this.future.push(JSON.stringify(this.doc));this.doc=JSON.parse(this.past.pop());this.trim();return true}
 redo(){if(!this.future.length)return false;this.past.push(JSON.stringify(this.doc));this.doc=JSON.parse(this.future.pop());this.trim();return true}
}
export function load(storage){try{const v=storage.getItem(KEY);return {doc:v?validate(JSON.parse(v)):blank(),error:null}}catch(e){return {doc:blank(),error:'Lokales Projekt konnte nicht geladen werden. Originalspeicher bleibt bis zur nächsten Änderung erhalten.'}}}
