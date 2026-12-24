// Bounded 2D sketch constraint solver; dimensions in model metres, angles in degrees.
// A deterministic damped projection keeps free coordinates near their input.
export const CONSTRAINT_TYPES={fixed:'Punkt fixieren',coincident:'Koinzident',midpoint:'Mittelpunkt',horizontal:'Horizontal',vertical:'Vertikal',distance:'Länge',parallel:'Parallel',perpendicular:'Rechter Winkel',equal:'Gleiche Länge',angle:'Winkel'};
export function validateConstraints(points,rules=[]){
 if(!Array.isArray(rules)||rules.length>32||(!Array.isArray(points))||(rules.length&&points.length>64))throw Error('Profilgrenze: 64 Punkte / 32 Bedingungen');
 for(const r of rules){if(!r||!Object.hasOwn(CONSTRAINT_TYPES,r.type))throw Error('Unbekannte Zwangsbedingung');const count=r.type==='fixed'?1:r.type==='midpoint'?3:['horizontal','vertical','distance','coincident'].includes(r.type)?2:4;if(!Array.isArray(r.ids)||r.ids.length!==count||r.ids.some(i=>!Number.isInteger(i)||i<0||i>=points.length)||(count>1&&r.ids[0]===r.ids[1])||(count===4&&r.ids[2]===r.ids[3])||(count===3&&new Set(r.ids).size!==3))throw Error('Ungültige Punktreferenz');
 if(r.type==='fixed'&&(!Array.isArray(r.value)||r.value.length!==2||r.value.some(x=>!Number.isFinite(x)||Math.abs(x)>10000)))throw Error('Ungültige Fixierung');
 if(r.type==='distance'&&(!Number.isFinite(r.value)||r.value<.00001||r.value>20000))throw Error('Ungültige Länge');
 if(r.type==='angle'&&(!Number.isFinite(r.value)||Math.abs(r.value)>180))throw Error('Winkel zwischen -180° und 180°');
 }return rules;
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function residual(p,r){
 const [a,b,c,d]=r.ids.map(i=>p[i]),v=b?[b[0]-a[0],b[1]-a[1]]:null;
 switch(r.type){
 case 'coincident':return [v[0],v[1]];
 case 'midpoint':return [a[0]-(b[0]+c[0])/2,a[1]-(b[1]+c[1])/2];
 case 'fixed':return [a[0]-r.value[0],a[1]-r.value[1]];
 case 'horizontal':return [v[1]];
 case 'vertical':return [v[0]];
 case 'distance':return [Math.hypot(...v)-r.value];
 }
 const w=[d[0]-c[0],d[1]-c[1]],l=Math.hypot(...v),m=Math.hypot(...w);if(r.type==='equal')return [l-m];
 if(l<1e-8||m<1e-8)throw Error('Entartete Referenzkante');
 const dot=(v[0]*w[0]+v[1]*w[1])/(l*m),cross=(v[0]*w[1]-v[1]*w[0])/(l*m);
 return [r.type==='parallel'?cross:r.type==='perpendicular'?dot:wrap(Math.atan2(cross,dot)-r.value*Math.PI/180)];
}
export function constraintError(points,rules){validateConstraints(points,rules);return Math.max(0,...rules.flatMap(r=>residual(points,r).map(Math.abs)))}
export function solveConstraints(points,rules=[]){
 validateConstraints(points,rules);if(points.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isFinite(x)||Math.abs(x)>10000)))throw Error('Ungültige Profilpunkte');const p=points.map(q=>q.slice());
 for(let iter=0;iter<240;iter++){if(constraintError(p,rules)<1e-7)return p;
 for(const rule of rules){const ids=[...new Set(rule.ids)];for(let j=0;j<residual(p,rule).length;j++){const err=residual(p,rule)[j];if(Math.abs(err)<1e-8)continue;const gradient=[];let norm=0;
 for(const i of ids)for(let k=0;k<2;k++){const old=p[i][k],h=1e-6*Math.max(1,Math.abs(old));p[i][k]=old+h;const hi=residual(p,rule)[j];p[i][k]=old-h;const lo=residual(p,rule)[j];p[i][k]=old;const diff=rule.type==='angle'?wrap(hi-lo):hi-lo,g=diff/(2*h);gradient.push([i,k,g]);norm+=g*g}
 if(norm>1e-20){const step=Math.max(-1e4,Math.min(1e4,-.85*err/norm));for(const [i,k,g] of gradient)p[i][k]+=step*g}
 }}
 if(p.some(q=>q.some(x=>!Number.isFinite(x)||Math.abs(x)>10000)))break;
 }if(constraintError(p,rules)>1e-6)throw Error('Zwangsbedingungen widersprüchlich oder nicht lösbar (Änderung verworfen)');return p;
}
