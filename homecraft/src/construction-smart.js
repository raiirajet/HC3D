// RC171–174: pure construction geometry, metres, plan degrees.
import {dist,projection,topology,rooms,copy,addOpening,polygonValid,stairLinks,isStair,footprint,polygonInside,polygonsTouch,contains} from './core.js';
const EPS=1e-6;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const at=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
export function junctionSnap(walls,raw,threshold,{start=null,angle=0,excludeWall=null,excludePoint=null,axis=null}={}){
 if(!(threshold>0))return null;
 const candidates=[],valid=w=>w.id!==excludeWall&&dist(w.a,w.b)>=.05;
 const nearby=walls.filter(w=>valid(w)&&projection(raw,w).d<=threshold*2);
 const add=(point,kind,wallId)=>{
  if(dist(raw,point)>threshold||start&&dist(start,point)<.05||excludePoint&&dist(excludePoint,point)<EPS)return;
  if(axis&&start&&Math.abs(point[axis]-start[axis])>EPS)return;
  if(angle&&start){const theta=Math.atan2(point.y-start.y,point.x-start.x)*180/Math.PI;if(Math.abs(theta-Math.round(theta/angle)*angle)>1e-5)return}
  candidates.push({point:{...point},kind,wallId,d:dist(raw,point)});
 };
 for(const w of nearby){
  add(w.a,'corner',w.id);add(w.b,'corner',w.id);
  if(axis&&start){const span=w.b[axis]-w.a[axis];if(Math.abs(span)>EPS){const t=(start[axis]-w.a[axis])/span;if(t>=0&&t<=1)add(at(w.a,w.b,t),'junction',w.id)}else if(Math.abs(w.a[axis]-start[axis])<EPS)add(projection(raw,w).q,'junction',w.id)}
  else if(angle&&start){
   const theta=Math.round(Math.atan2(raw.y-start.y,raw.x-start.x)*180/Math.PI/angle)*angle*Math.PI/180,u={x:Math.cos(theta),y:Math.sin(theta)},v=sub(w.b,w.a),d=cross(u,v);
   if(Math.abs(d)>EPS){const t=cross(sub(w.a,start),v)/d,s=cross(sub(w.a,start),u)/d;if(t>=.05&&s>=0&&s<=1)add({x:start.x+u.x*t,y:start.y+u.y*t},'junction',w.id)}
   else if(Math.abs(cross(sub(w.a,start),u))<EPS)add(projection(raw,w).q,'junction',w.id);
  }else add(projection(raw,w).q,'junction',w.id);
 }
 // Crossings are exact topological anchors, not approximated grid coordinates.
 if(nearby.length<=80)for(let i=0;i<nearby.length;i++)for(let j=i+1;j<nearby.length;j++){
  const a=nearby[i],b=nearby[j],u=sub(a.b,a.a),v=sub(b.b,b.a),d=cross(u,v);if(Math.abs(d)<EPS)continue;
  const q=sub(b.a,a.a),t=cross(q,v)/d,s=cross(q,u)/d;
  if(t>=0&&t<=1&&s>=0&&s<=1)add(at(a.a,a.b,t),'crossing',a.id);
 }
 const rank={corner:0,crossing:0,junction:1};
 candidates.sort((a,b)=>rank[a.kind]-rank[b.kind]||a.d-b.d||String(a.wallId).localeCompare(String(b.wallId)));
 const h=candidates[0];return h?{...h,guides:[{axis:'x',value:h.point.x},{axis:'y',value:h.point.y}]}:null;
}
export function collinearOverlap(a,b){
 const len=dist(a.a,a.b);if(len<EPS)return 0;
 const u={x:(a.b.x-a.a.x)/len,y:(a.b.y-a.a.y)/len};
 if([b.a,b.b].some(p=>Math.abs(cross(sub(p,a.a),u))>EPS))return 0;
 const ts=[b.a,b.b].map(p=>(p.x-a.a.x)*u.x+(p.y-a.a.y)*u.y).sort((a,b)=>a-b);
 return Math.max(0,Math.min(len,ts[1])-Math.max(0,ts[0]));
}
export function looseWallEnds(l){
 return l.walls.flatMap(w=>['a','b'].map(k=>({id:w.id,k,p:w[k]}))).filter(e=>!l.walls.some(w=>w.id!==e.id&&projection(e.p,w).d<EPS));
}
// Preserve the previous endpoint-pair repair; additionally close only unique T gaps.
export function tJunctionRepairs(l,tolerance,used=[]){
 const ends=looseWallEnds(l),key=e=>e.id+':'+e.k,blocked=new Set(used.flatMap(r=>[r.a,r.b].filter(Boolean).map(key))),out=[];
 for(const a of ends){
  if(blocked.has(key(a)))continue;
  if(ends.some(b=>b.id!==a.id&&dist(a.p,b.p)<=tolerance))continue;
  const hits=l.walls.filter(w=>w.id!==a.id).map(w=>({w,...projection(a.p,w)})).filter(h=>h.d>EPS&&h.d<=tolerance&&h.t>.05&&h.L-h.t>.05);
  if(hits.length!==1)continue;
  const h=hits[0];if(blocked.has(h.w.id+':a')||blocked.has(h.w.id+':b'))continue;
  const source=l.walls.find(w=>w.id===a.id),next={...source,[a.k]:h.q};
  if(dist(next.a,next.b)<.05||collinearOverlap(next,h.w)>EPS)continue;
  out.push({kind:'T',a,wallId:h.w.id,distance:h.d,point:h.q});
 }
 // Two nearly coincident repairs would create a sliver; keep them for manual review.
 return out.filter(a=>!out.some(b=>a!==b&&dist(a.point,b.point)<.05));
}
export function validateWallLayoutChanges(before,after){
 const old=new Map(before.walls.map(w=>[w.id,w]));
 const changed=after.walls.filter(w=>{const a=old.get(w.id);return !a||dist(a.a,w.a)>EPS||dist(a.b,w.b)>EPS});if(!changed.length)return;
 for(const w of changed){
  if(dist(w.a,w.b)<.05)throw Error('Wand wäre kürzer als 5 cm');
  const draft={...w,openings:[]};for(const o of w.openings)addOpening(draft,o.t,o.type,o.width,o.height,o.bottom);
  for(const b of after.walls){if(w.id===b.id)continue;const a0=old.get(w.id),b0=old.get(b.id);if(collinearOverlap(w,b)>EPS&&(!a0||!b0||collinearOverlap(w,b)>collinearOverlap(a0,b0)+EPS))throw Error('Wandkorrektur erzeugt eine Überlappung')}
 }
}
export function wallClearDistance(w,v){
 const len=dist(w.a,w.b),vl=dist(v.a,v.b);if(len<EPS||vl<EPS)return null;
 const u={x:(w.b.x-w.a.x)/len,y:(w.b.y-w.a.y)/len},vv=sub(v.b,v.a);
 if(Math.abs(cross(u,vv))/vl>EPS)return null;
 const signed=cross(u,sub(v.a,w.a)),clear=Math.abs(signed)-(w.thickness+v.thickness)/2;
 return {signed,clear};
}
export function constructionAudit(l,tolerance=.08){
 const issues=[],push=(title,message,wallId)=>{if(issues.length<250)issues.push({title,message,wallId})};
 const loose=looseWallEnds(l);
 for(const a of loose){
  const hits=l.walls.filter(w=>w.id!==a.id).map(w=>({w,...projection(a.p,w)})).filter(h=>h.d>EPS&&h.d<=tolerance).sort((a,b)=>a.d-b.d);
  if(hits.length)push('Wandanschluss mit Lücke',Math.round(hits[0].d*1000)+' mm Abstand zum nächsten Wandanschluss.',a.id);
 }
 let checked=0;
 outer:for(let i=0;i<l.walls.length;i++)for(let j=i+1;j<l.walls.length;j++){
  if(++checked>100000){push('Teilprüfung','Wandpaarprüfung bei grossem Projekt begrenzt.');break outer}
  const a=l.walls[i],b=l.walls[j],overlap=collinearOverlap(a,b);
  if(overlap>EPS)push('Überlappende Wandachsen',overlap.toFixed(3)+' m gemeinsame Wandachse.',a.id);
 }
 for(const w of topology(l.walls)){if(dist(w.a,w.b)<.05)push('Sehr kurzer Wandabschnitt','Topologischer Teilabschnitt unter 5 cm.',w.id)}
 for(const r of rooms(l)){if(!polygonValid(r.points))push('Raumkontur prüfen','Innenkontur von '+r.name+' ist sehr klein oder geometrisch auffällig.',r.edgeWallIds[0]);}
 return issues;
}
export function stairConnectionReport(p,l,o,targetId=o.targetLevel){
 const upper=targetId?p.levels.find(q=>q.id===targetId&&q.z>l.z+.1):p.levels.filter(q=>q.z>l.z+.1).sort((a,b)=>a.z-b.z)[0];
 const poly=footprint(o),issues=[];
 if(!upper)return {upper:null,room:null,linked:false,issues:['Kein gültiges höheres Zielgeschoss.']};
 const room=rooms(upper).find(r=>polygonInside(r.points,poly)),rise=upper.z-l.z-(o.elevation||0);
 if(rise<=.1)issues.push('Treppenunterkante liegt zu hoch für das Zielgeschoss.');
 if(!room)issues.push('Treppengrundfläche passt nicht vollständig in einen Raum des Zielgeschosses.');
 const links=stairLinks(p).filter(q=>!(q.lower===l.id&&q.object.id===o.id)&&q.upper===upper.id);
 if(links.some(q=>polygonsTouch(q.polygon,poly)))issues.push('Treppenöffnung überschneidet eine andere Treppenöffnung.');
 if((upper.voids||[]).some(v=>polygonsTouch(v.points,poly)))issues.push('Vorhandenen Deckendurchbruch prüfen: überschneidet geplante Treppenöffnung.');
 const between=p.levels.filter(q=>q.z>l.z+.1&&q.z<upper.z-.1);
 if(between.some(q=>rooms(q).some(r=>polygonsTouch(r.points,poly))))issues.push('Ein Zwischengeschoss liegt im Treppenverlauf.');
 return {upper,room,rise,linked:!!room&&rise>.1&&issues.length===0,issues};
}
