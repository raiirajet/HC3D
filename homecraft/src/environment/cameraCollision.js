// Rendering-only sweep against oriented building/furniture boxes. All coordinates in metres.
import {wallCells} from '../core.js';
import {worldToLocal} from '../valley-life.js';
export function segmentBox(a,b,box,pad=.13){
 const c=Math.cos(box.angle||0),s=Math.sin(box.angle||0),local=p=>{const x=p.x-box.x,z=p.z-box.z;return [x*c+z*s,p.y-box.y,-x*s+z*c]};
 const x=local(a),y=local(b),h=[box.w/2+pad,box.h/2+pad,box.d/2+pad];let lo=0,hi=1;
 for(let i=0;i<3;i++){const d=y[i]-x[i];if(Math.abs(d)<1e-9){if(Math.abs(x[i])>h[i])return null;continue}let l=(-h[i]-x[i])/d,r=(h[i]-x[i])/d;if(l>r)[l,r]=[r,l];lo=Math.max(lo,l);hi=Math.min(hi,r);if(lo>hi)return null}
 // Camera focus can lie inside furniture (sit/sleep) or near an exterior wall.
 // Ignore a collider containing the focus rather than collapsing the boom to zero.
 return lo>1e-5&&lo<=1?lo:null;
}
export function houseCameraBoxes(project,activeId){
 if(!project?.levels)return [];
 const active=project.levels.find(l=>l.id===activeId),boxes=[];
 for(const l of project.levels){if(active&&l.z>active.z)continue;
 for(const wall of l.walls){const dx=wall.b.x-wall.a.x,dz=wall.b.y-wall.a.y,L=Math.hypot(dx,dz);if(L<1e-6)continue;const angle=Math.atan2(dz,dx),add=(x,y,w,h,d)=>boxes.push({x:wall.a.x+dx/L*x,z:wall.a.y+dz/L*x,y:l.z+y,w,h,d,angle});
 for(const cell of wallCells(wall))add(cell.x,cell.y,cell.width,cell.height,wall.thickness);
 for(const o of wall.openings)if(o.type!=='door'||!o.open)add(o.t,o.bottom+o.height/2,o.width,o.height,.07);
 }
 for(const o of l.objects||[]){if(o.hidden||!(o.width>0&&o.depth>0&&o.height>0))continue;boxes.push({x:o.x,z:o.y,y:l.z+(o.elevation||0)+o.height/2,w:o.width,h:o.height,d:o.depth,angle:(o.rotation||0)*Math.PI/180})}
 }
 return boxes;
}
export function cameraLimit(a,b,{world=[],house=[],building=null,ground=null}={}){
 const len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);if(len<1e-5)return 1;let t=1;
 for(const box of world){if(Math.abs(box.x-a.x)>len+box.w+box.d||Math.abs(box.z-a.z)>len+box.w+box.d)continue;const v=segmentBox(a,b,box);if(v!==null)t=Math.min(t,v)}
 if(building&&house.length){const p=worldToLocal(building,a.x,a.z),q=worldToLocal(building,b.x,b.z),u={x:p.x,y:a.y-.015,z:p.y},v={x:q.x,y:b.y-.015,z:q.y};for(const box of house){const r=segmentBox(u,v,box);if(r!==null)t=Math.min(t,r)}}
 if(ground)for(let i=1;i<=Math.ceil(len/.25);i++){const u=i/Math.ceil(len/.25);if(u>=t)break;const x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u,y=a.y+(b.y-a.y)*u;if(y<ground(x,z)+.18){t=u;break}}
 return t===1?1:Math.max(0,t-.08/len);
}
export function createCameraBoom(){let fraction=1;return {reset(){fraction=1},update(limit,dt){limit=Math.max(0,Math.min(1,limit));fraction=limit<fraction?limit:Math.min(limit,fraction+(limit-fraction)*(1-Math.exp(-Math.max(0,Math.min(.1,dt))*7)));return fraction}}}
