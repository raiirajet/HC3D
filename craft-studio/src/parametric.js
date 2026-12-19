// A bounded directed source-sketch -> generated-body graph. No cyclic object edges.
import {profileOf,revolve,sweep,loftMany} from './sketch-cad.js';
import {tessellateSurface,validateSurface} from './nurbs-surface.js';
import {planarBRep} from './brep.js';
import {rawGeometry} from './geometry.js';
import {triangleVertices} from './cad.js';
const clone=x=>JSON.parse(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function validateFeatureSpec(f){
 if(!f||!['extrude','revolve','sweep','loft','surface'].includes(f.kind)||!Array.isArray(f.sources)||f.sources.some(s=>typeof s!=='string'||!s||s.length>100)||!f.params||typeof f.params!=='object'||Array.isArray(f.params))throw Error('Ungültige parametrische Operation');
 const p=f.params,n=f.sources.length;if(JSON.stringify(p).length>20000)throw Error('Parameterbudget erreicht');if(f.kind==='surface'){if(n!==0)throw Error('Fläche hat keine Skizzenquelle');validateSurface(p)}
 else if(f.kind==='loft'){if(n<2||n>8||!Array.isArray(p.shifts)||p.shifts.length!==n||p.shifts.some(x=>!finite(x,-10000,10000)))throw Error('Ungültige Loft-Profile')}
 else if(n!==1)throw Error('Eine Skizzenquelle erforderlich');
 if(f.kind==='extrude'&&!finite(p.depth,.001,10000))throw Error('Ungültige Extrusionstiefe');
 if(f.kind==='revolve'&&(!finite(p.angle,1,360)||!Number.isInteger(p.segments)||!finite(p.segments,8,128)))throw Error('Ungültige Revolution');
 if(f.kind==='sweep'&&(!Array.isArray(p.path)||p.path.length<2||p.path.length>32||p.path.some(q=>!Array.isArray(q)||q.length!==3||q.some(v=>!finite(v,-10000,10000)))||typeof(p.smooth??false)!=='boolean'||!Number.isInteger(p.steps??32)||!finite(p.steps??32,8,96)||!finite(p.twist??0,-720,720)||!finite(p.scale??1,.1,10)))throw Error('Ungültiger Sweep');
 return f
}
export function validateParametric(doc){const fs=doc.parametric??[];if(!Array.isArray(fs)||fs.length>100)throw Error('Maximal 100 parametrische Operationen');const ids=new Set(),sketches=new Set((doc.sketches||[]).map(s=>s.id));for(const f of fs){validateFeatureSpec(f);const o=doc.objects.find(o=>o.id===f.body);if(!o||ids.has(f.body)||f.sources.some(id=>!sketches.has(id))||o.kind!==(f.kind==='extrude'?'extrude':'mesh'))throw Error('Ungültige Modellierungshistorie oder fehlende Skizze');ids.add(f.body)}return fs}
export function shiftedDraft(d,shift){const b=clone(d);if(b.draftFrame){const {u,v,origin}=b.draftFrame,n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];b.draftFrame.origin=origin.map((x,i)=>x+n[i]*shift)}else b.draftOffset+=shift;return b}
export function generatedFields(f,sketches){
 validateFeatureSpec(f);const drafts=f.sources.map(id=>{const s=sketches.find(s=>s.id===id);if(!s)throw Error('Abhängige Skizze fehlt');return s.draft}),a=drafts[0],p=f.params;
 if(f.kind==='surface')return {kind:'mesh',vertices:tessellateSurface(p).vertices};
 if(f.kind==='extrude'){const [points,...holes]=profileOf(a);return {kind:'extrude',points:clone(points),holes:clone(holes),plane:a.draftPlane,offset:a.draftOffset,depth:p.depth,...(a.draftFrame?{sketchFrame:clone(a.draftFrame)}:{})}}
 const vertices=f.kind==='revolve'?revolve(a,p.angle,p.segments):f.kind==='sweep'?sweep(a,p.path,p):loftMany(drafts.map((d,i)=>shiftedDraft(d,p.shifts[i])));
 return {kind:'mesh',vertices}
}
export function boundarySummary(o){const g=rawGeometry(o);try{const b=planarBRep(triangleVertices(g));return {faces:b.faces.length,edges:b.edges.length,volume:b.volume}}finally{g.dispose()}}
const geometryDraft=s=>s?{points:s.points,outer:s.outer,holes:s.holes,controls:s.controls,draftPlane:s.draftPlane,draftOffset:s.draftOffset,draftFrame:s.draftFrame,surface:s.surface}:null;
const keys=['kind','points','holes','plane','offset','depth','sketchFrame','vertices','uv','normals','features','featureBase','constraints','radius','segments'];
function locked(doc,o){if(o.locked)return true;let id=o.groupId;const seen=new Set();while(id&&!seen.has(id)){seen.add(id);const g=(doc.groups||[]).find(x=>x.id===id);if(!g)break;if(g.locked)return true;id=g.parentId}return false}
export function reconcileParametric(before,next){
 if(!next.parametric)return;const old=new Map((before.parametric||[]).map(f=>[f.body,f])),prior=new Map((before.objects||[]).map(o=>[o.id,o])),objects=new Map(next.objects.map(o=>[o.id,o])),sketches=new Map((next.sketches||[]).map(s=>[s.id,s])),oldSketches=new Map((before.sketches||[]).map(s=>[s.id,s]));
 // Explicit destructive edits detach the graph edge rather than silently overwriting manual mesh work.
 next.parametric=next.parametric.filter(f=>{const o=objects.get(f.body),p=prior.get(f.body),prev=old.get(f.body);return !!o&&!(prev&&p&&same(prev,f)&&keys.some(k=>!same(p[k],o[k])))});
 for(const f of next.parametric){validateFeatureSpec(f);const o=objects.get(f.body),prev=old.get(f.body);if(f.sources.some(id=>!sketches.has(id)))throw Error('Skizze wird von einem parametrischen Körper verwendet – zuerst Verbindung lösen');
 if(!prev||!same(prev,f)||f.sources.some(id=>!same(geometryDraft(sketches.get(id)?.draft),geometryDraft(oldSketches.get(id)?.draft)))){if(prev&&locked(next,o))throw Error('Abhängiger Körper gesperrt');const g=generatedFields(f,next.sketches||[]);for(const k of keys)delete o[k];Object.assign(o,g);if(o.kind==='mesh')o.uvMode='box';if(f.kind!=='surface')boundarySummary(o)}
 }
 validateParametric(next)
}
