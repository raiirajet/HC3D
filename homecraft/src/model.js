export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const project=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y;const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return {x:a.x+t*dx,y:a.y+t*dy};};
export function snapPoint(p,walls,start,scale,enabled=true){
 if(!enabled)return {point:p,kind:''};
 const tolerance=12/scale;
 const near=(points)=>points.map(point=>({point,d:distance(p,point)})).sort((a,b)=>a.d-b.d)[0];
 const endpoint=near(walls.flatMap(w=>[w.a,w.b]).filter(q=>!start||distance(q,start)>0.001));
 if(endpoint&&endpoint.d<=tolerance)return {point:{...endpoint.point},kind:'Endpunkt'};
 const edge=near(walls.map(w=>project(p,w.a,w.b)).filter(q=>!start||distance(q,start)>0.001));
 if(edge&&edge.d<=tolerance)return {point:edge.point,kind:'Wand'};
 if(start){const dx=p.x-start.x,dy=p.y-start.y,ang=Math.atan2(dy,dx),angle=Math.round(ang/(Math.PI/4))*Math.PI/4;
 const len=dx*Math.cos(angle)+dy*Math.sin(angle);const q={x:start.x+len*Math.cos(angle),y:start.y+len*Math.sin(angle)};
 if(distance(p,q)<=tolerance&&len>0){const l=Math.round(len*10)/10;return {point:{x:start.x+l*Math.cos(angle),y:start.y+l*Math.sin(angle)},kind:'Winkel'};}}
 return {point:{x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10},kind:'Raster'};
}
export const empty=()=>({version:1,name:'Mein Haus',height:2.7,thickness:0.2,walls:[]});
export function validWall(a,b){return [a.x,a.y,b.x,b.y].every(Number.isFinite)&&distance(a,b)>=0.1;}
export function sanitize(data){if(!data||data.version!==1||!Array.isArray(data.walls))return empty();return {version:1,name:typeof data.name==='string'?data.name.slice(0,80):'Mein Haus',height:clamp(Number(data.height)||2.7,2,5),thickness:clamp(Number(data.thickness)||0.2,0.08,0.6),walls:data.walls.filter(w=>w?.a&&w?.b&&validWall(w.a,w.b)).map((w,i)=>({id:String(i),a:{x:w.a.x,y:w.a.y},b:{x:w.b.x,y:w.b.y}}))};}
export function history(initial){let current=initial,back=[],forward=[];return {get value(){return current},get canUndo(){return !!back.length},get canRedo(){return !!forward.length},commit(next){back.push(current);if(back.length>100)back.shift();current=next;forward=[];},undo(){if(back.length){forward.push(current);current=back.pop();}},redo(){if(forward.length){back.push(current);current=forward.pop();}}};}
