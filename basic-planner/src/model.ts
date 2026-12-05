import {stairLayout,stairWorld,insidePolygon,stairNames,type Stair,type StairKind} from './stair-geometry.ts';
export type Point={x:number;y:number};
export type OpeningKind='door'|'doubleDoor'|'slidingDoor'|'entryDoor'|'window'|'doubleWindow'|'fullWindow'|'patioWindow';
export type Opening={id:string;kind:OpeningKind;offset:number;width:number;height:number;sill:number;flip:boolean;inward:boolean};
export const openingCatalog:Record<OpeningKind,{label:string;width:number;height:number;sill:number;door:boolean}>={
 door:{label:'Einzeltür',width:.9,height:2.1,sill:0,door:true},doubleDoor:{label:'Doppeltür',width:1.6,height:2.1,sill:0,door:true},slidingDoor:{label:'Schiebetür',width:1,height:2.1,sill:0,door:true},entryDoor:{label:'Haustür',width:1,height:2.1,sill:0,door:true},
 window:{label:'Einzelfenster',width:1,height:1.2,sill:.9,door:false},doubleWindow:{label:'Doppelfenster',width:1.4,height:1.2,sill:.9,door:false},fullWindow:{label:'Bodentief',width:1,height:2.2,sill:0,door:false},patioWindow:{label:'Terrassenfenster',width:2.4,height:2.2,sill:0,door:false}};
export type Wall={id:string;a:Point;b:Point;thickness:number;height:number;locked?:boolean;openings?:Opening[]};
export type Measure={id:string;a:Point;b:Point};
export type FloorData={index:number;height:number;slab:number;walls:Wall[];measures:Measure[]};
export type Storeys={active:number;height:number;slab:number;others:FloorData[]};
export type RoomName={id:string;floor:number;at:Point;name:string};
export type Plan={schema:1;id:string;name:string;walls:Wall[];measures:Measure[];updated:number;storeys?:Storeys;stairs?:Stair[];roomNames?:RoomName[]};
export const uid=()=>crypto.randomUUID();
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export const copy=<T>(v:T):T=>structuredClone(v);
export const blank=(name='Mein Grundriss'):Plan=>({schema:1,id:uid(),name,walls:[],measures:[],updated:Date.now()});
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export function point(v:unknown):Point{const q=v as Point;if(!q||!finite(q.x)||!finite(q.y)||Math.abs(q.x)>500||Math.abs(q.y)>500)throw Error('Ungültige Koordinaten');return {x:q.x,y:q.y}}
export function validate(raw:unknown):Plan{const p=raw as Plan;if(!p||p.schema!==1||typeof p.id!=='string'||!p.id||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||!Array.isArray(p.walls)||p.walls.length>1000||!Array.isArray(p.measures)||p.measures.length>1000)throw Error('Ungültiges Projekt');const ids=new Set<string>();const ident=(id:string)=>{if(typeof id!=='string'||!id||ids.has(id))throw Error('Ungültige Element-ID');ids.add(id);return id};const result:Plan={schema:1,id:p.id,name:p.name.trim(),updated:finite(p.updated)?p.updated:Date.now(),walls:p.walls.map(w=>{const a=point(w.a),b=point(w.b);if(distance(a,b)<.05||!finite(w.thickness)||w.thickness<.05||w.thickness>1||!finite(w.height)||w.height<.5||w.height>10)throw Error('Ungültige Wandmasse');if(w.locked!==undefined&&typeof w.locked!=='boolean')throw Error('Ungültiger Sperrstatus');if(w.openings!==undefined&&(!Array.isArray(w.openings)||w.openings.length>100))throw Error('Ungültige Öffnungen');return {id:ident(w.id),a,b,thickness:w.thickness,height:w.height,...(w.locked?{locked:true}:{}),...(w.openings?.length?{openings:validateOpeningList(w,ident)}:{})}}),measures:p.measures.map(m=>({id:ident(m.id),a:point(m.a),b:point(m.b)}))};for(const w of result.walls){if(w.openings?.length)validateOpeningJunctions(w,result.walls)}if(p.storeys!==undefined)result.storeys=validateStoreys(p.storeys,result);if(p.stairs!==undefined){if(!Array.isArray(p.stairs)||p.stairs.length>64)throw Error('Ungültige Treppen');result.stairs=p.stairs.map(s=>validateStair(s,result,ident));for(let i=0;i<result.stairs.length;i++)for(let j=0;j<i;j++)if(result.stairs[i].floor===result.stairs[j].floor&&stairOverlap(result,result.stairs[i],result.stairs[j]))throw Error('Treppen überschneiden sich.')}if(p.roomNames!==undefined){if(!Array.isArray(p.roomNames)||p.roomNames.length>2000)throw Error('Ungültige Raumbezeichnungen');const floors=floorList(result);result.roomNames=p.roomNames.map(n=>{if(!n||!floors.some(f=>f.index===n.floor)||typeof n.name!=='string'||!n.name.trim()||n.name.length>60)throw Error('Ungültige Raumbezeichnung');return {id:ident(n.id),floor:n.floor,at:point(n.at),name:n.name.trim()}})}return result}
function checkFloor(i:number,h:number,s:number){if(!Number.isInteger(i)||i< -5||i>12||!finite(h)||h<2||h>10||!finite(s)||s<.08||s>.6)throw Error('Geschosshöhe 2–10 m, Platte 8–60 cm.')}
function validateStoreys(f:Storeys,p:Plan):Storeys{if(!f||!Array.isArray(f.others)||f.others.length>11)throw Error('Ungültige Geschosse');checkFloor(f.active,f.height,f.slab);if(p.walls.some(w=>w.height>f.height+1e-7))throw Error('Wand höher als Geschoss.');const seen=new Set([f.active]);const others=f.others.map(o=>{checkFloor(o.index,o.height,o.slab);if(seen.has(o.index))throw Error('Doppeltes Geschoss');seen.add(o.index);const q=validate({schema:1,id:p.id,name:p.name,updated:p.updated,walls:o.walls,measures:o.measures});if(q.walls.some(w=>w.height>o.height+1e-7))throw Error('Wand höher als Geschoss.');return {index:o.index,height:o.height,slab:o.slab,walls:q.walls,measures:q.measures}});const ix=[...seen].sort((a,b)=>a-b);if(!seen.has(0)||ix.some((x,i)=>i>0&&x!==ix[i-1]+1))throw Error('Geschossfolge ungültig');return {active:f.active,height:f.height,slab:f.slab,others:others.sort((a,b)=>a.index-b.index)}}
export const floorName=(n:number)=>n===0?'EG':n<0?Math.abs(n)+'. UG':n+'. OG';
export const floorHeight=(p:Plan)=>p.storeys?.height??2.5;
export function floorList(p:Plan):FloorData[]{return [{index:p.storeys?.active??0,height:p.storeys?.height??Math.max(2.5,...p.walls.map(w=>w.height)),slab:p.storeys?.slab??.2,walls:p.walls,measures:p.measures},...(p.storeys?.others||[])].sort((a,b)=>a.index-b.index)}
export function floorElevations(p:Plan){const fs=floorList(p),out=new Map<number,number>([[0,0]]);for(const f of fs.filter(f=>f.index>0)){const prev=fs.find(q=>q.index===f.index-1)!;out.set(f.index,out.get(prev.index)!+prev.height+f.slab)}for(const f of fs.filter(f=>f.index<0).reverse()){const above=fs.find(q=>q.index===f.index+1)!;out.set(f.index,out.get(above.index)!-f.height-above.slab)}return out}
function assemble(p:Plan,fs:FloorData[],index:number):Plan{const f=fs.find(f=>f.index===index);if(!f)throw Error('Geschoss fehlt');return validate({...p,walls:f.walls,measures:f.measures,storeys:{active:index,height:f.height,slab:f.slab,others:fs.filter(f=>f.index!==index)}})}
export function switchFloor(p:Plan,index:number):Plan{return index===(p.storeys?.active??0)?copy(p):assemble(p,floorList(p),index)}
export function addFloor(p:Plan,direction:1|-1,duplicate=false):Plan{const fs=floorList(p),a=fs.find(f=>f.index===(p.storeys?.active??0))!,index=direction===1?fs.at(-1)!.index+1:fs[0].index-1;if(fs.length>=12)throw Error('Maximal 12 Geschosse');return assemble({...p,roomNames:duplicate?[...(p.roomNames||[]),...(p.roomNames||[]).filter(n=>n.floor===a.index).map(n=>({...copy(n),id:uid(),floor:index}))]:p.roomNames},[...fs,{index,height:a.height,slab:a.slab,walls:duplicate?a.walls.map(w=>({...copy(w),id:uid(),...(w.openings?{openings:w.openings.map(o=>({...o,id:uid()}))}:{})})):[],measures:duplicate?a.measures.map(m=>({...copy(m),id:uid()})):[]}],index)}
export function configureFloor(p:Plan,height:number,slab:number):Plan{const fs=floorList(p),i=p.storeys?.active??0,a=fs.find(f=>f.index===i)!;checkFloor(i,height,slab);const walls=a.walls.map(w=>{if(Math.abs(w.height-a.height)>1e-7)return w;if(w.locked&&height!==a.height)throw Error('Gesperrte Wand verhindert Höhenänderung.');return {...w,height}});return assemble(p,fs.map(f=>f.index===i?{...f,height,slab,walls}:f),i)}
export function setRoomName(p:Plan,n:RoomName):Plan{return validate({...p,roomNames:[...(p.roomNames||[]).filter(q=>q.id!==n.id),...(n.name.trim()?[n]:[])]})}
export function deleteFloor(p:Plan,index:number):Plan{if(p.stairs?.some(s=>s.floor===index||s.floor+1===index))throw Error('Zuerst die verbundene Treppe löschen.');const fs=floorList(p);if(index===0||!fs.some(f=>f.index===index)||(index!==fs[0].index&&index!==fs.at(-1)!.index))throw Error('Nur äusserstes UG oder OG löschbar.');const a=p.storeys?.active??0;return assemble({...p,roomNames:p.roomNames?.filter(n=>n.floor!==index)},fs.filter(f=>f.index!==index),a===index?index+(index>0?-1:1):a)}
export function stairRise(p:Plan,s:Stair){const fs=floorList(p),f=fs.find(f=>f.index===s.floor),upper=fs.find(f=>f.index===s.floor+1);if(!f||!upper)throw Error('Treppe benötigt ein darüberliegendes Geschoss.');return f.height+upper.slab}
export function stairOutline(p:Plan,s:Stair){return stairLayout(s,stairRise(p,s)).outline.map(q=>stairWorld(s,q))}
function polygonTouch(a:Point[],b:Point[]){if(a.some(p=>insidePolygon(p,b))||b.some(p=>insidePolygon(p,a)))return true;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){const p=a[i],q=a[(i+1)%a.length],r=b[j],s=b[(j+1)%b.length],ux=q.x-p.x,uy=q.y-p.y,vx=s.x-r.x,vy=s.y-r.y,den=ux*vy-uy*vx;if(Math.abs(den)<1e-9)continue;const dx=r.x-p.x,dy=r.y-p.y,t=(dx*vy-dy*vx)/den,u=(dx*uy-dy*ux)/den;if(t>=0&&t<=1&&u>=0&&u<=1)return true}return false}
function stairOverlap(p:Plan,a:Stair,b:Stair){return polygonTouch(stairOutline(p,a),stairOutline(p,b))}
function validateStair(s:Stair,p:Plan,ident:(id:string)=>string):Stair{if(!s||!Object.hasOwn(stairNames,s.kind)||!Number.isInteger(s.floor)||!finite(s.x)||!finite(s.y)||!finite(s.angle)||!finite(s.width)||s.width<.7||s.width>2||!finite(s.tread)||s.tread<.22||s.tread>.4||typeof s.rail!=='boolean')throw Error('Ungültige Treppenmasse');const q={id:ident(s.id),kind:s.kind,floor:s.floor,x:s.x,y:s.y,angle:((s.angle%360)+360)%360,width:s.width,tread:s.tread,rail:s.rail};point(q);const rise=stairRise(p,q);if(rise>6)throw Error('Treppen über 6 m Geschosshöhe werden nicht unterstützt.');const outline=stairOutline(p,q);outline.forEach(point);for(const f of floorList(p).filter(f=>f.index===q.floor||f.index===q.floor+1)){for(const w of f.walls)if(polygonTouch(outline,wallFootprint(w,f.walls)))throw Error('Treppe kollidiert mit einer Wand im '+floorName(f.index)+'.');const faces=rooms(f.walls);if(!faces.some(face=>outline.every(pt=>insidePolygon(pt,face))))throw Error('Treppe muss vollständig in einem geschlossenen Raum beider Geschosse liegen.')}return q}
export function setStair(p:Plan,s:Stair):Plan{return validate({...p,stairs:[...(p.stairs||[]).filter(q=>q.id!==s.id),s]})}
export function removeStair(p:Plan,id:string):Plan{return validate({...p,stairs:(p.stairs||[]).filter(s=>s.id!==id)})}
export function newStair(p:Plan,kind:StairKind,at:Point):Stair{const f=p.storeys?.active??0,s:Stair={id:uid(),kind,floor:f,x:at.x,y:at.y,angle:0,width:1,tread:.26,rail:true};stairRise(p,s);return s}
export function wall(a:Point,b:Point,thickness=.2,height=2.5):Wall{return {id:uid(),a:copy(a),b:copy(b),thickness,height}}
export function rectangle(a:Point,b:Point,thickness=.2,height=2.5):Wall[]{if(Math.abs(a.x-b.x)<.1||Math.abs(a.y-b.y)<.1)return [];const c={x:b.x,y:a.y},d={x:a.x,y:b.y};return [wall(a,c,thickness,height),wall(c,b,thickness,height),wall(b,d,thickness,height),wall(d,a,thickness,height)]}
export function projectPoint(p:Point,a:Point,b:Point):Point{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return{x:a.x+t*dx,y:a.y+t*dy}}
export type SnapResult={point:Point;kind:'free'|'grid'|'endpoint'|'wall'|'parallel'|'perpendicular'|'angle'|'alignment';guide?:Point;reference?:Wall;axis?:'x'|'y';referenceFloor?:number};
const rad=(a:Point,b:Point)=>Math.atan2(b.y-a.y,b.x-a.x);
const norm=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function snapDetail(p:Point,walls:Wall[],scale:number,magnet=true,start?:Point,gridStep=.1):SnapResult{
 const step=[.01,.05,.1,.25,.5].includes(gridStep)?gridStep:.1;const round=(n:number)=>Math.round(Math.round(n/step)*step*1e9)/1e9;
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
 if(start&&direction){const a=direction.angle,u={x:Math.cos(a),y:Math.sin(a)},l=(p.x-start.x)*u.x+(p.y-start.y)*u.y;let t=Math.max(0,round(l)),guide:Point|undefined,guideError=alignRadius;
   // Keep the direction exact, but align the far end with nearby existing endpoints.
   for(const w of walls)for(const q of [w.a,w.b]){for(const axis of ['x','y'] as const){if(Math.abs(u[axis])<.2)continue;const candidate=(q[axis]-start[axis])/u[axis],err=Math.abs(candidate-l);if(candidate>.05&&err<=guideError){t=candidate;guide=q;guideError=err}}}
   const clean=(n:number)=>Math.round(n*1e9)/1e9;
   return {point:{x:clean(start.x+u.x*t),y:clean(start.y+u.y*t)},kind:direction.kind,reference:direction.reference,guide};
 }
 let x=round(p.x),y=round(p.y),gx:Point|undefined,gy:Point|undefined,dx=alignRadius,dy=alignRadius;
 for(const w of walls)for(const q of [w.a,w.b]){if(Math.abs(p.x-q.x)<dx){dx=Math.abs(p.x-q.x);x=q.x;gx=q}if(Math.abs(p.y-q.y)<dy){dy=Math.abs(p.y-q.y);y=q.y;gy=q}}
 return {point:{x,y},kind:gx||gy?'alignment':'grid',guide:gx||gy,axis:gx?'x':gy?'y':undefined};
}
// Reference walls never participate in the active floor's topology.
export function referenceFloor(p:Plan){return floorList(p).find(f=>f.index===(p.storeys?.active??0)-1)}
export function floorSnap(p:Plan,at:Point,scale:number,magnet=true,start?:Point,grid=.1,enabled=true):SnapResult{
 const current=snapDetail(at,p.walls,scale,magnet,start,grid);
 if(!magnet||!enabled||current.kind==='endpoint'||current.kind==='wall')return current;
 const ref=referenceFloor(p);if(!ref?.walls.length)return current;
 const other=snapDetail(at,ref.walls,scale,true,start,grid);
 if(other.kind==='endpoint'||other.kind==='wall')return {...other,referenceFloor:ref.index};
 if(current.kind==='parallel'||current.kind==='perpendicular'||current.kind==='alignment')return current;
 if(other.kind==='parallel'||other.kind==='perpendicular'||other.kind==='alignment')return {...other,referenceFloor:ref.index};
 return current
}
export function explosionElevation(p:Plan,index:number,gap:number){const e=floorElevations(p).get(index);if(e===undefined)throw Error('Geschoss fehlt');return e+index*Math.max(0,Math.min(3,gap))}
export function snap(p:Point,walls:Wall[],scale:number,magnet=true,start?:Point):Point{return snapDetail(p,walls,scale,magnet,start).point}
export function resizeWall(w:Wall,length:number,angle:number):Wall{const a=angle*Math.PI/180;return {...w,b:{x:w.a.x+Math.cos(a)*length,y:w.a.y+Math.sin(a)*length}}}
export const degrees=(a:Point,b:Point)=>(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+360)%360;
// All topology tolerances are in metres. Do not silently edit existing imported walls.
const JOIN_EPS=1e-5, cross2=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;
const sub2=(a:Point,b:Point):Point=>({x:a.x-b.x,y:a.y-b.y});
const add2=(a:Point,b:Point):Point=>({x:a.x+b.x,y:a.y+b.y});
const mul2=(a:Point,t:number):Point=>({x:a.x*t,y:a.y*t});
const dot2=(a:Point,b:Point)=>a.x*b.x+a.y*b.y;
const unit2=(a:Point):Point=>mul2(a,1/(Math.hypot(a.x,a.y)||1));
const normal2=(a:Point):Point=>({x:-a.y,y:a.x});
const mix2=(a:Point,b:Point,t:number):Point=>add2(a,mul2(sub2(b,a),t));
const param=(p:Point,w:Wall)=>dot2(sub2(p,w.a),sub2(w.b,w.a))/(distance(w.a,w.b)**2||1);
const onWall=(p:Point,w:Wall)=>distance(p,projectPoint(p,w.a,w.b))<=JOIN_EPS;
const insideWall=(p:Point,w:Wall)=>onWall(p,w)&&distance(p,w.a)>JOIN_EPS&&distance(p,w.b)>JOIN_EPS;
function lineIntersection(a:Point,u:Point,b:Point,v:Point):Point|null{const den=cross2(u,v);if(Math.abs(den)<1e-9)return null;return add2(a,mul2(u,cross2(sub2(b,a),v)/den))}
function segmentIntersection(a:Wall,b:Wall):Point|null{const p=lineIntersection(a.a,sub2(a.b,a.a),b.a,sub2(b.b,b.a));return p&&onWall(p,a)&&onWall(p,b)?p:null}
function coveredInterval(a:Wall,b:Wall):[number,number]|null{const u=unit2(sub2(a.b,a.a));if(Math.abs(cross2(u,sub2(b.a,a.a)))>JOIN_EPS||Math.abs(cross2(u,sub2(b.b,a.a)))>JOIN_EPS)return null;const x=param(b.a,a),y=param(b.b,a),lo=Math.max(0,Math.min(x,y)),hi=Math.min(1,Math.max(x,y));return (hi-lo)*distance(a.a,a.b)>JOIN_EPS?[lo,hi]:null}
export function appendWalls(p:Plan,ws:Wall[]):Plan{const result=copy(p);for(const w of ws){if(distance(w.a,w.b)<.05)continue;validate({...blank(),walls:[w]});let ranges:[number,number][]=[[0,1]];for(const q of result.walls){const hit=coveredInterval(w,q);if(!hit)continue;const [lo,hi]=hit;ranges=ranges.flatMap(([a,b]):[number,number][]=>{if(hi<=a||lo>=b)return [[a,b]];const pieces:[number,number][]=[];if(lo>a)pieces.push([a,lo]);if(hi<b)pieces.push([hi,b]);return pieces})}
 let first=true;for(const [a,b] of ranges){const x=mix2(w.a,w.b,a),y=mix2(w.a,w.b,b);if(distance(x,y)<.05)continue;result.walls.push({...w,id:first?w.id:uid(),a:x,b:y});first=false}}
 return validate(result)}
// Same footprint for SVG and Three.js. Free ends are flush; two-way corner
// junctions use matching mitres even at unequal thickness. Acute/multiway
// nodes use bounded caps instead of arbitrarily long mitres.
export function wallFootprint(w:Wall,walls:Wall[]):Point[]{
 const len=distance(w.a,w.b),u=unit2(sub2(w.b,w.a)),h=w.thickness/2;
 function cap(p:Point,dir:Point):[Point,Point]{
   const n=normal2(dir),left=add2(p,mul2(n,h)),right=add2(p,mul2(n,-h));
   const neighbours=walls.filter(q=>q.id!==w.id&&(distance(p,q.a)<=JOIN_EPS||distance(p,q.b)<=JOIN_EPS));
   if(neighbours.length===1){const q=neighbours[0],v=unit2(sub2(distance(p,q.a)<=JOIN_EPS?q.b:q.a,p)),other=q.thickness/2,nn=normal2(v);
     const l=lineIntersection(left,dir,add2(p,mul2(nn,-other)),v),r=lineIntersection(right,dir,add2(p,mul2(nn,other)),v);
     const limit=Math.min(len*.45,Math.max(h,other)*4);
     if(l&&r&&Math.abs(dot2(sub2(l,p),dir))<=limit&&Math.abs(dot2(sub2(r,p),dir))<=limit)return [l,r];
     if(dot2(dir,v)<-.999)return [left,right];
   }
   // A branch ending in another wall's interior needs no axial overhang.
   if(walls.some(q=>q.id!==w.id&&insideWall(p,q)))return [left,right];
   if(neighbours.length){const e=Math.min(len*.45,Math.max(...neighbours.map(q=>q.thickness/2)));return [add2(left,mul2(dir,-e)),add2(right,mul2(dir,-e))]}
   return [left,right]
 }
 const [al,ar]=cap(w.a,u),[bl,br]=cap(w.b,mul2(u,-1));return [al,ar,bl,br]
}
export function editConnectedWall(p:Plan,id:string,next:Wall):Plan{
 const old=p.walls.find(w=>w.id===id);if(!old||next.id!==id)throw Error('Wand nicht gefunden');
 if(old.locked)throw Error('Wand ist gesperrt. Zuerst entsperren.');
 const result=copy(p),changedIds=new Set([id]);
 const moved=(q:Point)=>distance(q,old.a)<=JOIN_EPS?copy(next.a):distance(q,old.b)<=JOIN_EPS?copy(next.b):insideWall(q,old)?mix2(next.a,next.b,param(q,old)):copy(q);
 for(const w of result.walls){if(w.id===id){Object.assign(w,copy(next));continue}const before=p.walls.find(q=>q.id===w.id)!;w.a=moved(before.a);w.b=moved(before.b);if(distance(w.a,before.a)>JOIN_EPS||distance(w.b,before.b)>JOIN_EPS){if(before.locked)throw Error('Angeschlossene Wand ist gesperrt.');changedIds.add(w.id)}}
 const edited=validate(result);
 // An existing T-junction anchored to an unedited host must not detach.
 // Moving along the host is allowed; moving off it requires an explicit split.
 for(const q of p.walls){if(q.id===id)continue;const after=edited.walls.find(w=>w.id===q.id)!;
   for(const k of ['a','b'] as const)if(insideWall(old[k],q)&&!onWall(next[k],after))throw Error('T-Anschluss bleibt verbunden. Wand zuerst teilen oder entlang der Anschlusswand verschieben.');
   const x=segmentIntersection(old,q);if(x&&insideWall(x,old)&&insideWall(x,q)&&!segmentIntersection(next,after))throw Error('Kreuzung darf nicht getrennt werden.');
 }
 // Check every altered wall against its neighbours; legacy overlaps are left alone.
 for(let i=0;i<edited.walls.length;i++)for(let j=i+1;j<edited.walls.length;j++){const a=edited.walls[i],b=edited.walls[j];if(!changedIds.has(a.id)&&!changedIds.has(b.id))continue;const interval=coveredInterval(a,b);if(!interval)continue;const oa=p.walls.find(w=>w.id===a.id)!,ob=p.walls.find(w=>w.id===b.id)!,was=coveredInterval(oa,ob);if(!was||(interval[1]-interval[0])*distance(a.a,a.b)>(was[1]-was[0])*distance(oa.a,oa.b)+JOIN_EPS)throw Error('Wände dürfen sich nicht auf derselben Linie überlappen.')}
 return edited
}
export function moveWall(p:Plan,id:string,dx:number,dy:number):Plan{const w=p.walls.find(w=>w.id===id);return w?editConnectedWall(p,id,{...w,a:add2(w.a,{x:dx,y:dy}),b:add2(w.b,{x:dx,y:dy})}):copy(p)}
export function snapWallMove(p:Plan,id:string,dx:number,dy:number,scale:number,magnet:boolean):{dx:number;dy:number;snap?:SnapResult}{if(!magnet)return {dx,dy};const w=p.walls.find(w=>w.id===id);if(!w)return {dx,dy};const others=p.walls.filter(q=>q.id!==id&&!onWall(w.a,q)&&!onWall(w.b,q)&&!onWall(q.a,w)&&!onWall(q.b,w));let best:{dx:number;dy:number;snap?:SnapResult}={dx,dy},d=Infinity;for(const a of [w.a,w.b]){const q=add2(a,{x:dx,y:dy}),s=snapDetail(q,others,scale,true);if(s.kind!=='endpoint'&&s.kind!=='wall')continue;const err=distance(q,s.point);if(err<d){d=err;best={dx:dx+s.point.x-q.x,dy:dy+s.point.y-q.y,snap:s}}}return best}
export function trimCandidate(p:Plan,id:string):Wall|null{const w=p.walls.find(q=>q.id===id);if(!w||w.locked||w.openings?.length)return null;const cuts:number[]=[];for(const q of p.walls){if(q.id===id)continue;const hit=segmentIntersection(w,q);if(hit)cuts.push(param(hit,w));else for(const a of [q.a,q.b])if(onWall(a,w))cuts.push(param(a,w))}
 if(cuts.length<2)return null;const lo=Math.max(0,Math.min(...cuts)),hi=Math.min(1,Math.max(...cuts)),len=distance(w.a,w.b);if((hi-lo)*len<.05)return null;const a=lo*len>JOIN_EPS&&lo*len<=.5?mix2(w.a,w.b,lo):w.a,b=(1-hi)*len>JOIN_EPS&&(1-hi)*len<=.5?mix2(w.a,w.b,hi):w.b;return distance(a,w.a)>JOIN_EPS||distance(b,w.b)>JOIN_EPS?{...w,a,b}:null}
export function trimWall(p:Plan,id:string):Plan{const w=trimCandidate(p,id);if(!w)return copy(p);const q=copy(p);q.walls=q.walls.map(x=>x.id===id?w:x);return validate(q)}
export function splitWall(p:Plan,id:string,at=.5):Plan{const w=p.walls.find(q=>q.id===id);if(!w)throw Error('Wand nicht gefunden');if(w.locked)throw Error('Wand ist gesperrt.');if(!Number.isFinite(at)||at<=0||at>=1)throw Error('Ungültiger Teilungspunkt');const center=mix2(w.a,w.b,at);if(distance(w.a,center)<.05||distance(w.b,center)<.05)throw Error('Teilwand zu kurz');const cut=distance(w.a,center),margin=Math.max(.05,w.thickness/2+.02),left:Opening[]=[],right:Opening[]=[];for(const o of w.openings||[]){if(o.offset+o.width/2<=cut-margin+1e-7)left.push(copy(o));else if(o.offset-o.width/2>=cut+margin-1e-7)right.push({...copy(o),offset:o.offset-cut});else throw Error('Teilung liegt zu nahe an Öffnungen.');}const q=copy(p),i=q.walls.findIndex(x=>x.id===id);q.walls.splice(i,1,{...w,b:center,openings:left},{...w,id:uid(),a:center,openings:right});return validate(q)}
export function setWallLocked(p:Plan,id:string,locked:boolean):Plan{if(!p.walls.some(w=>w.id===id))throw Error('Wand nicht gefunden');return validate({...p,walls:p.walls.map(w=>w.id===id?{...w,locked}:w)})}
export function deleteWall(p:Plan,id:string):Plan{const w=p.walls.find(w=>w.id===id);if(!w)throw Error('Wand nicht gefunden');if(w.locked)throw Error('Wand ist gesperrt.');return validate({...p,walls:p.walls.filter(w=>w.id!==id)})}
export function duplicateWall(p:Plan,id:string,offset:number):Plan{const w=p.walls.find(w=>w.id===id);if(!w)throw Error('Wand nicht gefunden');if(!finite(offset)||Math.abs(offset)<.05||Math.abs(offset)>100)throw Error('Versatz zwischen 5 cm und 100 m eingeben.');const n=normal2(unit2(sub2(w.b,w.a))),d=mul2(n,offset),next=wall(add2(w.a,d),add2(w.b,d),w.thickness,w.height);if(p.walls.some(q=>coveredInterval(next,q)))throw Error('Kopie würde eine bestehende Wand überlagern.');return validate({...p,walls:[...p.walls,next]})}
export function exactWall(a:Point,length:number,angle:number,thickness=.2,height=2.5):Wall{if(!finite(length)||length<.05||length>1000||!finite(angle))throw Error('Gültige Länge (ab 5 cm) und Winkel eingeben.');const w=resizeWall(wall(a,{x:a.x+1,y:a.y},thickness,height),length,angle);return validate({...blank(),walls:[w]}).walls[0]}
export function appendExactWall(p:Plan,w:Wall):Plan{if(p.walls.some(q=>coveredInterval(w,q)))throw Error('Exakte Wand überlagert eine vorhandene Wand.');return validate({...p,walls:[...p.walls,w]})}
export function scaleBar(scale:number):{metres:number;pixels:number}{const goal=72/scale,base=10**Math.floor(Math.log10(goal));const metres=[1,2,5,10].map(n=>n*base).reduce((a,b)=>Math.abs(a-goal)<Math.abs(b-goal)?a:b);return {metres,pixels:metres*scale}}
// Opening offsets are distances from the wall start to the opening centre, in metres.
function validateOpeningList(w:Wall,ident:(id:string)=>string):Opening[]{const len=distance(w.a,w.b),margin=Math.max(.05,w.thickness/2+.02);const list=(w.openings||[]).map(o=>{if(!o||!Object.hasOwn(openingCatalog,o.kind)||!finite(o.offset)||!finite(o.width)||o.width<.35||o.width>6||!finite(o.height)||o.height<.3||!finite(o.sill)||o.sill<0||o.sill+o.height>w.height+1e-7||typeof o.flip!=='boolean'||typeof o.inward!=='boolean'||(openingCatalog[o.kind].door&&o.sill!==0)||o.offset-o.width/2<margin-1e-7||o.offset+o.width/2>len-margin+1e-7)throw Error('Öffnung passt nicht in die Wand. Masse und Randabstand prüfen.');return {id:ident(o.id),kind:o.kind,offset:o.offset,width:o.width,height:o.height,sill:o.sill,flip:o.flip,inward:o.inward}}).sort((a,b)=>a.offset-b.offset);for(let i=1;i<list.length;i++)if(list[i].offset-list[i].width/2<list[i-1].offset+list[i-1].width/2+.03-1e-7)throw Error('Öffnungen überlappen sich.');return list}
function validateOpeningJunctions(w:Wall,walls:Wall[]){for(const q of walls){if(q.id===w.id)continue;const x=segmentIntersection(w,q);if(!x)continue;const at=param(x,w)*distance(w.a,w.b),margin=Math.max(w.thickness,q.thickness)/2+.02;for(const o of w.openings||[])if(Math.abs(at-o.offset)<o.width/2+margin-1e-7)throw Error('Öffnung liegt zu nahe an einem Wandanschluss.')}}
export function makeOpening(w:Wall,kind:OpeningKind,offset:number):Opening{const p=openingCatalog[kind],m=Math.max(.05,w.thickness/2+.02)+p.width/2,len=distance(w.a,w.b);if(m>len-m+1e-7)throw Error('Wand zu kurz für dieses Bauelement.');return{id:uid(),kind,offset:Math.max(m,Math.min(len-m,offset)),width:p.width,height:p.height,sill:p.sill,flip:false,inward:true}}
export function setOpening(p:Plan,wallId:string,o:Opening):Plan{const w=p.walls.find(w=>w.id===wallId);if(!w||w.locked)throw Error('Wand fehlt oder ist gesperrt.');const openings=[...(w.openings||[]).filter(q=>q.id!==o.id),o];return validate({...p,walls:p.walls.map(q=>q.id===wallId?{...q,openings}:q)})}
export function slideOpening(p:Plan,wallId:string,id:string,offset:number):Plan{const w=p.walls.find(w=>w.id===wallId),o=w?.openings?.find(o=>o.id===id);if(!w||!o||w.locked||!finite(offset))throw Error('Öffnung fehlt, ist gesperrt oder Position ungültig.');const margin=Math.max(.05,w.thickness/2+.02)+o.width/2;return setOpening(p,wallId,{...o,offset:Math.max(margin,Math.min(distance(w.a,w.b)-margin,offset))})}
export function stretchWall(p:Plan,id:string,end:'a'|'b',at:Point):Plan{const w=p.walls.find(q=>q.id===id);if(!w)throw Error('Wand nicht gefunden');if(distance(at,w[end==='a'?'b':'a'])<.05)throw Error('Wand muss mindestens 5 cm lang bleiben.');const next={...w,[end]:at};if(end==='a'&&w.openings?.length){const shift=wallOffset(w,at);next.openings=w.openings.map(o=>({...o,offset:o.offset-shift}))}return editConnectedWall(p,id,next)}
export function removeOpening(p:Plan,wallId:string,id:string):Plan{const w=p.walls.find(w=>w.id===wallId);if(!w||w.locked)throw Error('Wand fehlt oder ist gesperrt.');return validate({...p,walls:p.walls.map(q=>q.id===wallId?{...q,openings:(q.openings||[]).filter(o=>o.id!==id)}:q)})}
export function wallLocal(w:Wall,x:number,y=0):Point{const u=unit2(sub2(w.b,w.a));return add2(add2(w.a,mul2(u,x)),mul2(normal2(u),y))}
export function wallOffset(w:Wall,p:Point){return param(p,w)*distance(w.a,w.b)}
// Slice the exact mitred footprint on planes perpendicular to the wall axis.
function clipFootprint(poly:Point[],w:Wall,t:number,keepAfter:boolean){const out:Point[]=[];const d=(p:Point)=>(wallOffset(w,p)-t)*(keepAfter?1:-1);for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);if(da>=-1e-9)out.push(a);if((da>1e-9&&db< -1e-9)||(da< -1e-9&&db>1e-9))out.push(mix2(a,b,da/(da-db)))}return out}
export type WallPart={polygon:Point[];bottom:number;top:number;opening:boolean};
export function wallParts(w:Wall,walls:Wall[]):WallPart[]{const poly=wallFootprint(w,walls),ops=w.openings||[],result:WallPart[]=[];let lo=-Infinity;const push=(a:number,b:number,bottom:number,top:number,opening:boolean)=>{if(top-bottom<1e-7)return;let q=poly;if(Number.isFinite(a))q=clipFootprint(q,w,a,true);if(Number.isFinite(b))q=clipFootprint(q,w,b,false);if(q.length>=3&&Math.abs(polygonArea(q))>1e-9)result.push({polygon:q,bottom,top,opening})};for(const o of ops){const a=o.offset-o.width/2,b=o.offset+o.width/2;push(lo,a,0,w.height,false);push(a,b,0,o.sill,true);push(a,b,o.sill+o.height,w.height,true);lo=b}push(lo,Infinity,0,w.height,false);return result}
export function polygonArea(poly:Point[]):number{return poly.reduce((s,a,i)=>{const b=poly[(i+1)%poly.length];return s+a.x*b.y-b.x*a.y},0)/2}
// Split segments at intersections and T-junctions. Walk bounded faces using ordered half-edges.
export function rooms(walls:Wall[]):Point[][]{const eps=1e-6, cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x,sub=(a:Point,b:Point)=>({x:a.x-b.x,y:a.y-b.y}),cuts=walls.map(()=>[0,1]);for(let i=0;i<walls.length;i++)for(let j=i+1;j<walls.length;j++){const a=walls[i],b=walls[j],r=sub(a.b,a.a),s=sub(b.b,b.a),d=sub(b.a,a.a),den=cross(r,s);if(Math.abs(den)>eps){const t=cross(d,s)/den,u=cross(d,r)/den;if(t>=-eps&&t<=1+eps&&u>=-eps&&u<=1+eps){cuts[i].push(Math.max(0,Math.min(1,t)));cuts[j].push(Math.max(0,Math.min(1,u)))}}else if(Math.abs(cross(d,r))<eps){for(const p of [b.a,b.b]){const t=((p.x-a.a.x)*r.x+(p.y-a.a.y)*r.y)/(r.x*r.x+r.y*r.y);if(t>eps&&t<1-eps)cuts[i].push(t)}for(const p of [a.a,a.b]){const u=((p.x-b.a.x)*s.x+(p.y-b.a.y)*s.y)/(s.x*s.x+s.y*s.y);if(u>eps&&u<1-eps)cuts[j].push(u)}}}
 const pts=new Map<string,Point>(),edges=new Map<string,Set<string>>();const key=(p:Point)=>{const k=Math.round(p.x*100000)+','+Math.round(p.y*100000);pts.set(k,p);return k};const add=(a:string,b:string)=>{if(a===b)return;if(!edges.has(a))edges.set(a,new Set());edges.get(a)!.add(b)};
 walls.forEach((w,i)=>{const t=[...new Set(cuts[i].map(v=>Math.round(v*1e8)/1e8))].sort((a,b)=>a-b);for(let j=1;j<t.length;j++){const k=(v:number)=>key({x:w.a.x+(w.b.x-w.a.x)*v,y:w.a.y+(w.b.y-w.a.y)*v}),a=k(t[j-1]),b=k(t[j]);add(a,b);add(b,a)}});
 // Dangling branches and tiny overhanging ends do not invalidate a bounded room.
 const leaves=[...edges].filter(([,ns])=>ns.size<2).map(([k])=>k);while(leaves.length){const k=leaves.pop()!,ns=edges.get(k);if(!ns||ns.size>=2)continue;for(const n of ns){const other=edges.get(n);other?.delete(k);if(other&&other.size<2)leaves.push(n)}edges.delete(k)}
 const sorted=new Map<string,string[]>();for(const [k,ns] of edges){const p=pts.get(k)!;sorted.set(k,[...ns].sort((a,b)=>Math.atan2(pts.get(a)!.y-p.y,pts.get(a)!.x-p.x)-Math.atan2(pts.get(b)!.y-p.y,pts.get(b)!.x-p.x)))}
 const seen=new Set<string>(),faces:Point[][]=[];for(const [u,ns] of sorted)for(const v of ns){let a=u,b=v;const poly:Point[]=[];const first=a+'>'+b;let closed=false;for(let step=0;step<edges.size*4+4;step++){const k=a+'>'+b;if(seen.has(k)){closed=k===first;break}seen.add(k);poly.push(pts.get(a)!);const next=sorted.get(b)!;const idx=next.indexOf(a);const c=next[(idx-1+next.length)%next.length];a=b;b=c}if(closed&&poly.length>=3&&polygonArea(poly)>.01&&new Set(poly.map(p=>key(p))).size===poly.length)faces.push(poly)}return faces}
// Only actual building edits replace the previous revision, not the active floor or timestamp.
export function revisionKey(p:Plan){return JSON.stringify({id:p.id,name:p.name,floors:floorList(p),stairs:p.stairs||[],roomNames:p.roomNames||[]})}
export class History{past:Plan[]=[];future:Plan[]=[];push(p:Plan){this.past.push(copy(p));if(this.past.length>50)this.past.shift();this.future=[]}undo(p:Plan){const q=this.past.pop();if(!q)return p;this.future.push(copy(p));return q}redo(p:Plan){const q=this.future.pop();if(!q)return p;this.past.push(copy(p));return q}}
