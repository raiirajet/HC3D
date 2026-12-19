// Persistent curve definitions and bounded tessellation. Coordinates are metres.
import * as T from 'three';
import {validContours,validFrame,distance,shapePoints} from './sketch.js';
import {assertClosedInput,signedVolume} from './cad.js';
import {diagnose} from './mesh-diagnostics.js';
import {validateConstraints,constraintError} from './constraints.js';
const finite=(v,min=-10000,max=10000)=>Number.isFinite(v)&&v>=min&&v<=max;
const tuple=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(x=>finite(x));
const list=(v,n=512)=>Array.isArray(v)&&v.length<=n&&v.every(p=>tuple(p,2));
export function uniformNurbs(controls,degree=Math.min(3,controls.length-1),weights=controls.map(()=>1)){
 const n=controls.length,knots=Array.from({length:n+degree+1},(_,i)=>Math.max(0,Math.min(1,(i-degree)/(n-degree))));
 return {kind:'nurbs',controls,degree,weights,knots};
}
export function validateCurve(c){
 if(!c||!list(c.controls,40)||!list(c.prefix||[])||!['rectangle','circle','arc','spline','nurbs'].includes(c.kind))throw Error('Ungültige Kurvendefinition');
 const n=c.controls.length;if(c.kind==='nurbs'){
 const {degree:p,knots:k,weights:w}=c;if(!Number.isInteger(p)||p<1||p>5||n<=p||!Array.isArray(k)||k.length!==n+p+1||k.some((v,i)=>!finite(v,0,1)||(i&&v<k[i-1]))||k[p]!==0||k[n]!==1||k.slice(0,p+1).some(v=>v!==0)||k.slice(n).some(v=>v!==1)||!Array.isArray(w)||w.length!==n||w.some(v=>!finite(v,.001,1000)))throw Error('Ungültige NURBS-Gewichte, Knoten oder Grad');
 // Interior multiplicity must not create a discontinuous profile.
 for(let i=p+1;i<n;i++){let j=i;while(j<n&&k[j]===k[i])j++;if(j-i>p||k[i]===0||k[i]===1)throw Error('Ungültige innere Knotenmultiplizität');i=j-1}
 }else if(c.kind==='arc'?n!==3:c.kind==='spline'?n<2:n!==2)throw Error('Ungültige Kontrollpunktanzahl');
 return c;
}
export function nurbsPoint(c,t){
 validateCurve(c);if(c.kind!=='nurbs'||!finite(t,0,1))throw Error('Ungültiger NURBS-Parameter');
 const {controls:a,degree:p,knots:k,weights:w}=c,n=a.length;let span=n-1;if(t<1){span=p;while(span<n-1&&t>=k[span+1])span++}
 const d=Array.from({length:p+1},(_,j)=>{const i=span-p+j;return [a[i][0]*w[i],a[i][1]*w[i],w[i]]});
 for(let r=1;r<=p;r++)for(let j=p;j>=r;j--){const i=span-p+j,div=k[i+p-r+1]-k[i],alpha=div?(t-k[i])/div:0;d[j]=d[j].map((v,m)=>(1-alpha)*d[j-1][m]+alpha*v)}
 return d[p].slice(0,2).map(v=>v/d[p][2]);
}
export function sampleCurve(c){
 validateCurve(c);if(c.kind!=='nurbs')return shapePoints(c.kind,c.controls);
 if(c.tolerance!==undefined){if(!finite(c.tolerance,.00001,1))throw Error('Ungültige Kurventoleranz');const out=[nurbsPoint(c,0)];const split=(a,b,p,q,depth)=>{const ts=[.25,.5,.75].map(t=>a+(b-a)*t),err=Math.max(...ts.map((t,i)=>distance(nurbsPoint(c,t),p.map((v,k)=>v+(q[k]-v)*(i+1)/4))));if(err>c.tolerance){if(depth>=12||out.length>=510)throw Error('Kurventoleranz überschreitet Abtastbudget');const m=(a+b)/2,r=nurbsPoint(c,m);split(a,m,p,r,depth+1);split(m,b,r,q,depth+1)}else out.push(q)};const knots=[...new Set(c.knots)];for(let i=1;i<knots.length;i++)split(knots[i-1],knots[i],nurbsPoint(c,knots[i-1]),nurbsPoint(c,knots[i]),0);if(out.length>512)throw Error('Kurvenbudget erreicht');return out}
 const n=Math.min(240,Math.max(32,c.controls.length*12));return Array.from({length:n+1},(_,i)=>nurbsPoint(c,i/n))
}
export function curvePath(c){
 const p=sampleCurve(c),prefix=c.prefix||[];if(prefix.length&&distance(prefix.at(-1),p[0])>1e-7)throw Error('Kurve muss am letzten Punkt beginnen');
 const all=[...prefix,...p.slice(prefix.length?1:0)];if(!list(all))throw Error('Kurvenlimit erreicht');return all
}
export function validateDraft(s){
 if(!s||!list(s.points)||!list(s.controls,40)||!(s.outer===null||list(s.outer))||!Array.isArray(s.holes)||s.holes.length>16||!s.holes.every(h=>list(h))||typeof s.closed!=='boolean'||!['XZ','XY','YZ'].includes(s.draftPlane)||!finite(s.draftOffset)||!(s.draftFrame===null||validFrame(s.draftFrame)))throw Error('Ungültiger Skizzenentwurf');
 if(s.outer&&!validContours(s.outer,s.holes)||!s.outer&&s.holes.length)throw Error('Ungültige gespeicherte Innenkonturen');
 if(s.curve!==null){const p=curvePath(s.curve);if(p.length!==s.points.length||p.some((v,i)=>distance(v,s.points[i])>1e-7))throw Error('Kurve und Profil stimmen nicht überein')}
 if(s.priorCurves!==undefined)validateCurveRecords(s.points,s.priorCurves);
 if(s.ringPriorCurves!==undefined){const rings=s.outer?[s.outer,...s.holes]:[];if(!Array.isArray(s.ringPriorCurves)||s.ringPriorCurves.length!==rings.length)throw Error('Ungültige Ring-Kurvenliste');s.ringPriorCurves.forEach((r,i)=>validateCurveRecords(rings[i],r))}
 if(s.rules!==undefined){const p=s.curve?s.curve.controls:s.points;validateConstraints(p,s.rules);if(constraintError(p,s.rules)>1e-6)throw Error('Skizze verletzt Zwangsbedingungen')}
 if(s.ringCurves!==undefined){const rings=s.outer?[s.outer,...s.holes]:[];if(!Array.isArray(s.ringCurves)||s.ringCurves.length!==rings.length)throw Error('Ungültige Ringkurven');s.ringCurves.forEach((c,i)=>{if(c){const p=curvePath(c);if(p.length!==rings[i].length||p.some((v,j)=>distance(v,rings[i][j])>1e-7))throw Error('Ringkurve stimmt nicht überein')}})}
 if(s.ink!==undefined){if(!Array.isArray(s.ink)||s.ink.length>16||s.ink.some(st=>!Array.isArray(st)||st.length>3000||st.some(v=>!tuple(v,3)||v[2]<0||v[2]>1)))throw Error('Ungültige Druckdaten')}
 if(s.tool!==undefined&&!['line','freehand','rectangle','circle','arc','spline','nurbs','conform','edit','curve'].includes(s.tool))throw Error('Unbekanntes Skizzenwerkzeug');
 if(s.surfaceTarget!==undefined&&s.surfaceTarget!==null&&(typeof s.surfaceTarget!=='string'||s.surfaceTarget.length>100))throw Error('Ungültiger Oberflächenbezug');
 if(s.surface!==undefined&&s.surface!==null){const {id,points:p}=s.surface;if(typeof id!=='string'||id.length>100||!Array.isArray(p)||p.length>2048||p.some(q=>!tuple(q,3)))throw Error('Ungültiger Oberflächenpfad')}
 return s;
}
export function validateSketches(sketches=[]){
 if(!Array.isArray(sketches)||sketches.length>40)throw Error('Maximal 40 gespeicherte Skizzen');const ids=new Set();let bytes=0;
 for(const s of sketches){if(!s||typeof s.id!=='string'||s.id.length>100||ids.has(s.id)||typeof s.name!=='string'||!s.name.trim()||s.name.length>120)throw Error('Ungültige Skizzenbibliothek');ids.add(s.id);validateDraft(s.draft);bytes+=JSON.stringify(s).length;if(bytes>1_500_000)throw Error('Skizzen-Speicherlimit erreicht')}return sketches
}
export function profileOf(s){validateDraft(s);const rings=s.outer?[s.outer,...s.holes,...(s.points.length?[s.points]:[])]:[s.points];if(s.controls.length||s.surface?.points.length||!validContours(rings[0],rings.slice(1)))throw Error('Geschlossenes planares Profil erforderlich');return rings}
export function sketchFrame(s){
 if(s.draftFrame){const {origin,u,v}=s.draftFrame,a=new T.Vector3(...u),b=new T.Vector3(...v);return {origin:new T.Vector3(...origin),u:a,v:b,n:a.clone().cross(b)}}
 const [u,v,n]=({XZ:[[1,0,0],[0,0,-1],[0,1,0]],XY:[[1,0,0],[0,1,0],[0,0,1]],YZ:[[0,0,-1],[0,1,0],[1,0,0]]})[s.draftPlane].map(a=>new T.Vector3(...a));return {origin:n.clone().multiplyScalar(s.draftOffset),u,v,n}
}
const vec=(f,p,z=0)=>f.origin.clone().addScaledVector(f.u,p[0]).addScaledVector(f.v,p[1]).addScaledVector(f.n,z);
const area=p=>p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-a[1]*p[(i+1)%p.length][0],0)/2;
const orient=(p,i)=>((area(p)>0)===(i===0)?p:p.slice().reverse());
function resample(p,n){if(p.length===n)return p;const lengths=[0];p.forEach((a,i)=>lengths.push(lengths.at(-1)+distance(a,p[(i+1)%p.length])));let j=0;return Array.from({length:n},(_,i)=>{const t=lengths.at(-1)*i/n;while(lengths[j+1]<t)j++;const a=p[j],b=p[(j+1)%p.length],f=(t-lengths[j])/(lengths[j+1]-lengths[j]);return a.map((v,k)=>v+(b[k]-v)*f)})}
function shell(sections,capA,capB,loop=false){
 const vertices=[],tri=(a,b,c)=>vertices.push(...a.toArray(),...b.toArray(),...c.toArray());const n=sections.length;
 for(let k=0;k<(loop?n:n-1);k++)for(let r=0;r<sections[k].length;r++){
 const a=sections[k][r],b=sections[(k+1)%n][r];for(let i=0;i<a.length;i++){const j=(i+1)%a.length;tri(a[i],a[j],b[j]);tri(a[i],b[j],b[i])}}
 if(!loop){for(const [idx,rings,reverse] of [[0,capA,true],[n-1,capB,false]]){const faces=T.ShapeUtils.triangulateShape(rings[0].map(p=>new T.Vector2(...p)),rings.slice(1).map(h=>h.map(p=>new T.Vector2(...p))));const flat=sections[idx].flat();for(const [a,b,c] of faces)reverse?tri(flat[c],flat[b],flat[a]):tri(flat[a],flat[b],flat[c])}}
 if(vertices.length>270000||vertices.some(x=>!finite(x)))throw Error('CAD-Meshgrenze erreicht');
 // Triangulation is consistently outward for increasing sections; reverse if global orientation differs.
 if(signedVolume(vertices)<0)for(let i=0;i<vertices.length;i+=9)for(let j=0;j<3;j++)[vertices[i+3+j],vertices[i+6+j]]=[vertices[i+6+j],vertices[i+3+j]];
 assertClosedInput(vertices);if(signedVolume(vertices)<=1e-10)throw Error('Körper ohne positives Volumen');const stats=diagnose(vertices);if(stats.intersection||stats.limited||stats.degenerate||stats.duplicate||stats.nonmanifold||stats.boundary||stats.winding)throw Error('CAD-Körper überschneidet sich oder überschreitet Prüfgrenze');return vertices
}
export function revolve(s,angle=360,segments=64){
 const rings=profileOf(s).map(orient),f=sketchFrame(s);if(!finite(angle,1,360)||!Number.isInteger(segments)||segments<8||segments>128||rings.flat().some(p=>p[0]<=1e-5))throw Error('Rotation um V: Profil vollständig rechts der Achse U=0, Winkel 1–360°');
 const full=angle===360,n=Math.max(3,Math.ceil(segments*angle/360)),sections=Array.from({length:n+(full?0:1)},(_,i)=>{const a=i/n*angle*Math.PI/180;return rings.map(r=>r.map(p=>vec(f,[p[0]*Math.cos(a),p[1]],-p[0]*Math.sin(a))))});return shell(sections,rings,rings,full)
}
export function sweep(s,path,options={}){
 const rings=profileOf(s).map(orient),f=sketchFrame(s);if(!Array.isArray(path)||path.length<2||path.length>32||!path.every(p=>tuple(p,3)))throw Error('Pfad: 2–32 XYZ-Punkte erforderlich');
 let p=path.map(q=>vec(f,q.slice(0,2),q[2]));const smooth=options.smooth??false,steps=options.steps??32,twist=options.twist??0,scale=options.scale??1;if(typeof smooth!=='boolean'||!Number.isInteger(steps)||steps<8||steps>96||!finite(twist,-720,720)||!finite(scale,.1,10))throw Error('Ungültige Sweep-Parameter');if(p.some((v,i)=>i&&v.distanceTo(p[i-1])<1e-5))throw Error('Doppelte Pfadpunkte');if(smooth&&p.length>2)p=new T.CatmullRomCurve3(p,false,'centripetal').getSpacedPoints(steps);const dirs=p.slice(1).map((a,i)=>a.clone().sub(p[i]));if(dirs.some(d=>d.length()<1e-5))throw Error('Doppelte Pfadpunkte');dirs.forEach(d=>d.normalize());
 const tangents=p.map((_,i)=>i===0?dirs[0]:i===p.length-1?dirs.at(-1):dirs[i-1].clone().add(dirs[i]).normalize());if(tangents.some(t=>t.length()<.99)||dirs.some((d,i)=>i&&d.dot(dirs[i-1])<.2))throw Error('Pfadknick zu stark; zusätzliche Zwischenpunkte verwenden');
 let u=f.u.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(f.n,tangents[0])),v=f.v.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(f.n,tangents[0]));const sections=p.map((origin,i)=>{if(i){const q=new T.Quaternion().setFromUnitVectors(tangents[i-1],tangents[i]);u.applyQuaternion(q);v.applyQuaternion(q)}const t=i/(p.length-1),a=twist*Math.PI/180*t,k=1+(scale-1)*t,uu=u.clone().applyAxisAngle(tangents[i],a),vv=v.clone().applyAxisAngle(tangents[i],a);return rings.map(r=>r.map(([x,y])=>origin.clone().addScaledVector(uu,x*k).addScaledVector(vv,y*k)))});
 return shell(sections,rings,rings)
}
export function loft(a,b){return loftMany([a,b])}
export function loftMany(drafts){
 if(!Array.isArray(drafts)||drafts.length<2||drafts.length>8)throw Error('Loft benötigt 2–8 Profile');
 let rings=drafts.map(s=>profileOf(s).map(orient));const frames=drafts.map(sketchFrame),f=frames[0];
 if(rings.some(r=>r.length!==rings[0].length))throw Error('Loft benötigt gleiche Anzahl Innenkonturen');
 for(let i=1;i<frames.length;i++)if(f.n.dot(frames[i].n)<.999||frames[i].origin.clone().sub(frames[i-1].origin).dot(f.n)<1e-5)throw Error('Loft: parallele Profile in positiver Reihenfolge');
 const counts=rings[0].map((_,i)=>Math.max(...rings.map(r=>r[i].length)));rings=rings.map(r=>r.map((p,i)=>resample(p,counts[i])));
 if(rings.some(r=>!validContours(r[0],r.slice(1))))throw Error('Loft-Abtastung ungültig');
 const sections=[];for(let s=0;s<rings.length;s++){const section=rings[s].map((r,i)=>{const w=r.map(x=>vec(frames[s],x));if(!s)return w;let best=Infinity,index=0;for(let j=0;j<w.length;j++){const cost=w.reduce((n,_,k)=>n+sections[s-1][i][k].distanceToSquared(w[(k+j)%w.length]),0);if(cost<best){best=cost;index=j}}rings[s][i]=r.slice(index).concat(r.slice(0,index));return w.slice(index).concat(w.slice(0,index))});sections.push(section)}
 return shell(sections,rings[0],rings.at(-1))
}
// Pressure is independent of profile geometry; it changes the visible ink ribbon.
export function pressureWidth(p){return .5+2.5*Math.max(0,Math.min(1,Number.isFinite(p)?p:.5))}

export function validateCurveRecords(points,records){
 if(!Array.isArray(records)||records.length>40)throw Error('Maximal 40 analytische Kurven je Ring');let end=-1;
 for(const r of records){if(!r||!Number.isInteger(r.start)||r.start<0||r.start<end)throw Error('Ungültige Kurvenreferenz');const p=sampleCurve(r.definition);end=r.start+p.length-1;if(end>=points.length||p.some((v,i)=>distance(v,points[r.start+i])>1e-7))throw Error('Kurvenreferenz stimmt nicht mit Kontur überein')}return records
}
export function replaceCurveRecord(points,records,index,definition){
 validateCurveRecords(points,records);const old=records[index];if(!old)throw Error('Kurve fehlt');const a=sampleCurve(old.definition),b=sampleCurve(definition);if(old.start>0&&distance(a[0],b[0])>1e-7||old.start+a.length<points.length&&distance(a.at(-1),b.at(-1))>1e-7)throw Error('Verbundene Endpunkte müssen erhalten bleiben');
 const next=[...points.slice(0,old.start),...b,...points.slice(old.start+a.length)];if(!list(next))throw Error('Kurvenbudget erreicht');const rs=records.map((r,i)=>i===index?{start:r.start,definition}:i>index?{...r,start:r.start+b.length-a.length}:r);validateCurveRecords(next,rs);return {points:next,records:rs}
}
