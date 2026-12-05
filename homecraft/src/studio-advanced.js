import {stairConnectionReport,wallClearDistance,validateWallLayoutChanges} from './construction-smart.js';
import {copy,uid,rooms,contains,dist,insertWall,addOpening,editWall,stairHeadroom,stairLinks,isStair,projection} from './core.js';
import {stairMetrics} from './plan-tools.js';
import {lowerLevel} from './studio-preview.js';
export function wallClass(l,w,rr=rooms(l)){
 if(w.role==='exterior')return 'exterior';if(['interior','partition'].includes(w.role))return 'interior';
 const len=dist(w.a,w.b),nx=-(w.b.y-w.a.y)/len,ny=(w.b.x-w.a.x)/len;
 const occupied=q=>rr.some(r=>contains(r.centerline,q));
 for(const t of [.2,.5,.8]){const x=w.a.x+(w.b.x-w.a.x)*t,y=w.a.y+(w.b.y-w.a.y)*t;if(occupied({x:x+nx*.03,y:y+ny*.03})&&occupied({x:x-nx*.03,y:y-ny*.03}))return 'interior'}
 return 'exterior';
}
export function copyFloorWalls(source,target,{exterior=true,interior=true,openings=true}={}){
 if(source===target||target.walls.length)throw Error('Zielgeschoss muss leer sein');const rr=rooms(source),draft={...target,walls:[]};
 for(const w of source.walls){if(!(wallClass(source,w,rr)==='exterior'?exterior:interior))continue;const n=insertWall(draft,w.a,w.b),id=n.id;Object.assign(n,copy(w),{id,openings:openings?w.openings.map(o=>({...copy(o),id:uid(),open:false})):[]});if(n.facade)n.facade=n.facade.map(a=>({...a,id:uid()}));}
 if(!draft.walls.length)throw Error('Keine passenden Wände ausgewählt');target.walls=draft.walls;return draft.walls.length;
}
export function lowerWallSnap(levels,current,raw,threshold,{start=null,axis=null}={}){
 const lower=lowerLevel(levels,current);if(!lower||!(threshold>0))return null;
 const candidates=[];for(const w of lower.walls){for(const q of [w.a,w.b,projection(raw,w).q]){let at={...q};if(axis&&start){const delta=w.b[axis]-w.a[axis];if(Math.abs(delta)>1e-8){const t=(start[axis]-w.a[axis])/delta;if(t<0||t>1)continue;at={x:w.a.x+(w.b.x-w.a.x)*t,y:w.a.y+(w.b.y-w.a.y)*t}}else if(Math.abs(at[axis]-start[axis])>1e-6)continue;at[axis]=start[axis]}if(start&&dist(at,start)<1e-5)continue;candidates.push(at)}}
 const point=candidates.sort((a,b)=>dist(a,raw)-dist(b,raw))[0];return point&&dist(point,raw)<threshold?{point,guides:['x','y'].map(axis=>({axis,value:point[axis],source:'lower'}))}:null;
}
export function splitRoomPlan(l,roomId,{axis='x',ratio=.5,door=true,names=['Raum 1','Raum 2'],usages=['other','other']}={}){
 const original=rooms(l).find(r=>r.id===roomId);if(!original)throw Error('Raum nicht gefunden');const pts=original.centerline;
 const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y),loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);
 if(pts.some((q,i)=>{const n=pts[(i+1)%pts.length];return Math.abs(q.x-n.x)>1e-6&&Math.abs(q.y-n.y)>1e-6})||Math.abs(pts.reduce((v,q,i)=>{const n=pts[(i+1)%pts.length];return v+q.x*n.y-q.y*n.x},0)/2-(hiX-loX)*(hiY-loY))>1e-5)throw Error('Nur rechteckige Räume werden unterstützt');
 if(!['x','y'].includes(axis)||!Number.isFinite(ratio)||ratio<=0||ratio>=1)throw Error('Ungültige Teilung');const span=axis==='x'?hiX-loX:hiY-loY;if(Math.min(ratio,1-ratio)*span<1.2)throw Error('Beide Räume müssen mindestens 1.20 m breit sein');
 const pos=axis==='x'?loX+span*ratio:loY+span*ratio,a=axis==='x'?{x:pos,y:loY}:{x:loX,y:pos},b=axis==='x'?{x:pos,y:hiY}:{x:hiX,y:pos};
 const draft=copy(l),w=insertWall(draft,a,b);w.role='partition';if(door){if(dist(a,b)<1.2)throw Error('Trennwand zu kurz für eine Tür');addOpening(w,dist(a,b)/2,'door',.9,2.1,0)}
 const parts=rooms(draft).filter(r=>r.edgeWallIds.includes(w.id)).sort((u,v)=>u.points.reduce((s,q)=>s+q[axis]/u.points.length,0)-v.points.reduce((s,q)=>s+q[axis]/v.points.length,0));if(parts.length!==2)throw Error('Teilung erzeugt nicht genau zwei Räume');
 const meta=copy(l.roomSettings?.[roomId]||{});draft.roomSettings??={};delete draft.roomSettings[roomId];parts.forEach((r,i)=>draft.roomSettings[r.id]={...meta,name:String(names[i]||'Raum '+(i+1)).slice(0,100),usage:usages[i]||'other'});return {draft,parts,wall:w};
}
export function stairAdvice(p,l,o,count=null,targetId=o.targetLevel){if(!isStair(o))throw Error('Treppenobjekt erforderlich');const initial=stairConnectionReport(p,l,o,targetId),upper=initial.upper;if(targetId&&!upper)throw Error('Zielgeschoss muss höher liegen');const rise=upper?initial.rise:o.height;if(!(rise>.1))throw Error('Treppenhöhe zu klein');const suggested=Math.max(8,Math.min(60,Math.round(rise/.175))),n=count??suggested;if(!Number.isInteger(n)||n<8||n>60)throw Error('8 bis 60 Stufen');const draft=copy(p),dl=draft.levels.find(q=>q.id===l.id),d=dl.objects.find(q=>q.id===o.id);d.steps=n;d.height=rise;if(upper)d.targetLevel=upper.id;else delete d.targetLevel;const m=stairMetrics(draft,dl,d),report=stairConnectionReport(draft,dl,d,d.targetLevel),link=stairLinks(draft).find(q=>q.lower===dl.id&&q.object.id===d.id),headroom=stairHeadroom(draft,dl,d),warnings=[...report.issues];if(m.riser<.14||m.riser>.20)warnings.push('Steigung ausserhalb Orientierungsbereich 14–20 cm');if(m.tread<.23)warnings.push('Auftritt unter 23 cm (vereinfachte Messung)');if(d.width<.8)warnings.push('Gesamtbreite unter 80 cm');if(headroom!==null&&headroom<2)warnings.push('Kopffreiheit unter 2 m (Stichprobe)');return {rise,suggested,count:n,riser:m.riser,tread:m.tread,headroom,upper:upper?.name||null,linked:!!link&&report.linked,canApply:!upper||report.linked,warnings,object:d};}
export function parallelDistance(w,v){const len=dist(w.a,w.b),dx=(w.b.x-w.a.x)/len,dy=(w.b.y-w.a.y)/len,vl=dist(v.a,v.b);if(!vl||Math.abs((v.b.x-v.a.x)*dy-(v.b.y-v.a.y)*dx)/vl>1e-6)return null;return -(v.a.x-w.a.x)*dy+(v.a.y-w.a.y)*dx;}
export function preciseWall(l,w,{length,angle,dx=0,dy=0,reference=null,gap=null,clearGap=false}){if(![length,angle,dx,dy].every(Number.isFinite)||length<.05||length>500)throw Error('Ungültige Wandmasse');const rad=angle*Math.PI/180,ux=Math.cos(rad),uy=Math.sin(rad),a={x:w.a.x+dx,y:w.a.y+dy},b={x:a.x+ux*length,y:a.y+uy*length};if(reference&&gap!==null){if(!Number.isFinite(gap))throw Error('Ungültiger Abstand');const current=parallelDistance({a,b},reference);if(current===null)throw Error('Referenzwand muss parallel sein');const target=clearGap?(gap<0?-1:1)*(Math.abs(gap)+(w.thickness+reference.thickness)/2):gap,delta=current-target;a.x-=uy*delta;a.y+=ux*delta;b.x-=uy*delta;b.y+=ux*delta;}const draft=copy(l),dw=draft.walls.find(q=>q.id===w.id);editWall(draft,dw,{a,b});validateWallLayoutChanges(l,draft);editWall(l,w,{a,b});return w;}
