export type Point={x:number;y:number};
export type Wall={id:string;a:Point;b:Point;thickness:number;height:number};
export type Measure={id:string;a:Point;b:Point};
export type Plan={schema:1;id:string;name:string;walls:Wall[];measures:Measure[];updated:number};
export const uid=()=>crypto.randomUUID();
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export const copy=<T>(v:T):T=>structuredClone(v);
export const blank=(name='Mein Grundriss'):Plan=>({schema:1,id:uid(),name,walls:[],measures:[],updated:Date.now()});
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export function point(v:unknown):Point{const q=v as Point;if(!q||!finite(q.x)||!finite(q.y)||Math.abs(q.x)>500||Math.abs(q.y)>500)throw Error('Ungültige Koordinaten');return {x:q.x,y:q.y}}
export function validate(raw:unknown):Plan{const p=raw as Plan;if(!p||p.schema!==1||typeof p.id!=='string'||!p.id||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||!Array.isArray(p.walls)||p.walls.length>1000||!Array.isArray(p.measures)||p.measures.length>1000)throw Error('Ungültiges Projekt');const ids=new Set<string>();const ident=(id:string)=>{if(typeof id!=='string'||!id||ids.has(id))throw Error('Ungültige Element-ID');ids.add(id);return id};return {schema:1,id:p.id,name:p.name.trim(),updated:finite(p.updated)?p.updated:Date.now(),walls:p.walls.map(w=>{const a=point(w.a),b=point(w.b);if(distance(a,b)<.05||!finite(w.thickness)||w.thickness<.05||w.thickness>1||!finite(w.height)||w.height<.5||w.height>10)throw Error('Ungültige Wandmasse');return {id:ident(w.id),a,b,thickness:w.thickness,height:w.height}}),measures:p.measures.map(m=>({id:ident(m.id),a:point(m.a),b:point(m.b)}))}}
export function wall(a:Point,b:Point,thickness=.2,height=2.5):Wall{return {id:uid(),a:copy(a),b:copy(b),thickness,height}}
export function rectangle(a:Point,b:Point,thickness=.2,height=2.5):Wall[]{if(Math.abs(a.x-b.x)<.1||Math.abs(a.y-b.y)<.1)return [];const c={x:b.x,y:a.y},d={x:a.x,y:b.y};return [wall(a,c,thickness,height),wall(c,b,thickness,height),wall(b,d,thickness,height),wall(d,a,thickness,height)]}
export function projectPoint(p:Point,a:Point,b:Point):Point{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return{x:a.x+t*dx,y:a.y+t*dy}}
export type SnapResult={point:Point;kind:'free'|'grid'|'endpoint'|'wall'|'parallel'|'perpendicular'|'angle'|'alignment';guide?:Point;reference?:Wall;axis?:'x'|'y'};
const rad=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x);
const norm=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function snapDetail(p:Point,walls:Wall[],scale:number,magnet=true,start?:Point):SnapResult{
 if(!magnet)return {point:p,kind:'free'};
 const endpointRadius=Math.min(.40,18/scale),edgeRadius=Math.min(.30,12/scale),alignRadius=Math.min(.18,8/scale);
 // Prefer real endpoints over closer projections on the same wall.
 let end:Point|undefined,ref:Wall|undefined,d=endpointRadius;
 for(const w of walls)for(const q of [w.a,w.b]){const n=distance(p,q);if(n<=d){d=n;end=q;ref=w}}
 if(end)return {point:copy(end),kind:'endpoint',reference:ref};
 const length=start?distance(start,p):0,angle=start?rad(start,p):0;
 let direction:{angle:number;kind:'angle'|'parallel'|'perpendicular';reference?:Wall}|undefined;
 if(start&&length>.05){
   const axis=Math.round(angle/(Math.PI/4))*Math.PI/4;
   let error=Infinity;const consider=(a:number,kind:'angle'|'parallel'|'perpendicular',reference?:Wall)=>{const e=Math.abs(norm(angle-a));if(e<=Math.PI/18&&length*Math.sin(e)<=Math.min(.25,14/scale)&&e<error-1e-9){error=e;direction={angle:a,kind,reference}}};
   // Existing wall directions have precedence on an exact tie.
   for(const w of walls){const a=rad(w.a,w.b);for(const k of [0,1,2,3])consider(a+k*Math.PI/2,k%2?'perpendicular':'parallel',w)}
   consider(axis,'angle');
 }
 let edge:Point|undefined,edgeWall:Wall|undefined,ed=edgeRadius;
 for(const w of walls){let q=projectPoint(p,w.a,w.b);if(start&&direction){
   const u={x:Math.cos(direction.angle),y:Math.sin(direction.angle)},v={x:w.b.x-w.a.x,y:w.b.y-w.a.y},delta={x:w.a.x-start.x,y:w.a.y-start.y},den=u.x*v.y-u.y*v.x;
   if(Math.abs(den)>1e-8){const t=(delta.x*v.y-delta.y*v.x)/den,z=(delta.x*u.y-delta.y*u.x)/den;if(t>.025&&z>=0&&z<=1){const candidate={x:start.x+t*u.x,y:start.y+t*u.y};if(distance(candidate,p)<=edgeRadius)q=candidate}}
 }const n=distance(p,q);if(n<=ed&&(!start||distance(start,q)>.025)){ed=n;edge=q;edgeWall=w}}
 if(edge)return {point:edge,kind:'wall',reference:edgeWall};
 if(start&&direction){const a=direction.angle,u={x:Math.cos(a),y:Math.sin(a)},l=(p.x-start.x)*u.x+(p.y-start.y)*u.y;let t=Math.max(0,Math.round(l*10)/10),guide:Point|undefined,guideError=alignRadius;
   // Keep the direction exact, but align the far end with nearby existing endpoints.
   for(const w of walls)for(const q of [w.a,w.b]){for(const axis of ['x','y'] as const){if(Math.abs(u[axis])<.2)continue;const candidate=(q[axis]-start[axis])/u[axis],err=Math.abs(candidate-l);if(candidate>.05&&err<=guideError){t=candidate;guide=q;guideError=err}}}
   const clean=(n:number)=>Math.round(n*1e9)/1e9;
   return {point:{x:clean(start.x+u.x*t),y:clean(start.y+u.y*t)},kind:direction.kind,reference:direction.reference,guide};
 }
 let x=Math.round(p.x*10)/10,y=Math.round(p.y*10)/10,gx:Point|undefined,gy:Point|undefined,dx=alignRadius,dy=alignRadius;
 for(const w of walls)for(const q of [w.a,w.b]){if(Math.abs(p.x-q.x)<dx){dx=Math.abs(p.x-q.x);x=q.x;gx=q}if(Math.abs(p.y-q.y)<dy){dy=Math.abs(p.y-q.y);y=q.y;gy=q}}
 return {point:{x,y},kind:gx||gy?'alignment':'grid',guide:gx||gy,axis:gx?'x':gy?'y':undefined};
}
export function snap(p:Point,walls:Wall[],scale:number,magnet=true,start?:Point):Point{return snapDetail(p,walls,scale,magnet,start).point}
export function resizeWall(w:Wall,length:number,angle:number):Wall{const a=angle*Math.PI/180;return {...w,b:{x:w.a.x+Math.cos(a)*length,y:w.a.y+Math.sin(a)*length}}}
export const degrees=(a:Point,b:Point)=>(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+360)%360;
export function appendWalls(p:Plan,ws:Wall[]):Plan{const result=copy(p);for(const w of ws){if(distance(w.a,w.b)<.05)continue;if(result.walls.some(q=>(distance(q.a,w.a)<.001&&distance(q.b,w.b)<.001)||(distance(q.a,w.b)<.001&&distance(q.b,w.a)<.001)))continue;result.walls.push(w)}return validate(result)}
export function moveWall(p:Plan,id:string,dx:number,dy:number):Plan{const result=copy(p),w=result.walls.find(w=>w.id===id);if(w){for(const q of [w.a,w.b]){q.x+=dx;q.y+=dy}}return validate(result)}
export function polygonArea(poly:Point[]):number{return poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a.x*b.y-b.x*a.y},0)/2}
// Split segments at intersections and T-junctions. Walk bounded faces using ordered half-edges.
export function rooms(walls:Wall[]):Point[][]{const eps=1e-6, cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x,sub=(a:Point,b:Point)=>({x:a.x-b.x,y:a.y-b.y}),cuts=walls.map(()=>[0,1]);for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){const a=walls[i],b=walls[j],r=sub(a.b,a.a),s=sub(b.b,b.a),d=sub(b.a,a.a),den=cross(r,s);if(Math.abs(den)>eps){const t=cross(d,s)/den,u=cross(d,r)/den;if(t>=-eps&&t<=1+eps&&u>=-eps&&u<=1+eps){cuts[i].push(Math.max(0,Math.min(1,t)));cuts[j].push(Math.max(0,Math.min(1,u)))}}else if(Math.abs(cross(d,r))<eps){for(const p of [b.a,b.b]){const t=((p.x-a.a.x)*r.x+(p.y-a.a.y)*r.y)/(r.x*r.x+r.y*r.y);if(t>eps&&t<1-eps)cuts[i].push(t)}for(const p of [a.a,a.b]){const u=((p.x-b.a.x)*s.x+(p.y-b.a.y)*s.y)/(s.x*s.x+s.y*s.y);if(u>eps&&u<1-eps)cuts[j].push(u)}}}
 const pts=new Map<string,Point>(),edges=new Map<string,Set<string>>();const key=(p:Point)=>{const k=Math.round(p.x*100000)+','+Math.round(p.y*100000);pts.set(k,p);return k};const add=(a:string,b:string)=>{if(a===b)return;if(!edges.has(a))edges.set(a,new Set());edges.get(a)!.add(b)};
 walls.forEach((w,i)=>{const t=[...new Set(cuts[i].map(v=>Math.round(v*1e8)/1e8))].sort((a,b)=>a-b);for(let j=1;j<t.length;j++){const k=(v:number)=>key({x:w.a.x+(w.b.x-w.a.x)*v,y:w.a.y+(w.b.y-w.a.y)*v}),a=k(t[j-1]),b=k(t[j]);add(a,b);add(b,a)}});
 // Dangling branches and tiny overhanging ends do not invalidate a bounded room.
 const leaves=[...edges].filter(([,ns])=>ns.size<2).map(([k])=>k);while(leaves.length){const k=leaves.pop()!,ns=edges.get(k);if(!ns||ns.size>=2)continue;for(const n of ns){const other=edges.get(n);other?.delete(k);if(other&&other.size<2)leaves.push(n)}edges.delete(k)}
 const sorted=new Map<string,string[]>();for(const [k,ns] of edges){const p=pts.get(k)!;sorted.set(k,[...ns].sort((a,b)=>Math.atan2(pts.get(a)!.y-p.y,pts.get(a)!.x-p.x)-Math.atan2(pts.get(b)!.y-p.y,pts.get(b)!.x-p.x)))}
 const seen=new Set<string>(),faces:Point[][]=[];for(const [u,ns] of sorted)for(const v of ns){let a=u,b=v;const poly:Point[]=[];const first=a+'>'+b;let closed=false;for(let step=0;step<edges.size*4+4;step++){const k=a+'>'+b;if(seen.has(k)){closed=k===first;break}seen.add(k);poly.push(pts.get(a)!);const next=sorted.get(b)!;const idx=next.indexOf(a);const c=next[(idx-1+next.length)%next.length];a=b;b=c}if(closed&&poly.length>=3&&polygonArea(poly)>.01&&new Set(poly.map(p=>key(p))).size===poly.length)faces.push(poly)}return faces}
export class History{past:Plan[]=[];future:Plan[]=[];push(p:Plan){this.past.push(copy(p));if(this.past.length>50)this.past.shift();this.future=[]}undo(p:Plan){const q=this.past.pop();if(!q)return p;this.future.push(copy(p));return q}redo(p:Plan){const q=this.future.pop();if(!q)return p;this.past.push(copy(p));return q}}
