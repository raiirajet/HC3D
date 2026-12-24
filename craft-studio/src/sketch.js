// Shared, bounded planar sketch geometry (metres). No DOM or GPU dependency.
import {validPolygon} from './model.js';
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function shapePoints(tool,c){
 if(tool==='rectangle'&&c.length===2){const [a,b]=c;return [a,[b[0],a[1]],b,[a[0],b[1]]]}
 if(tool==='circle'&&c.length===2){const [a,b]=c,r=distance(a,b);return Array.from({length:64},(_,i)=>[a[0]+r*Math.cos(i*Math.PI/32),a[1]+r*Math.sin(i*Math.PI/32)])}
 if(tool==='arc'&&c.length===3){const [a,b,d]=c;const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-a[0],v=d[1]-a[1],det=2*(x*v-y*u);if(Math.abs(det)<1e-10)throw Error('Bogen benötigt drei nicht kollineare Punkte');const center=[a[0]+(v*(x*x+y*y)-y*(u*u+v*v))/det,a[1]+(x*(u*u+v*v)-u*(x*x+y*y))/det];const angles=c.map(p=>Math.atan2(p[1]-center[1],p[0]-center[0])),tau=2*Math.PI,positive=t=>(t%tau+tau)%tau;let sweep=positive(angles[2]-angles[0]);if(positive(angles[1]-angles[0])>sweep)sweep-=tau;const r=distance(a,center),n=Math.max(4,Math.ceil(Math.abs(sweep)*16));return Array.from({length:n+1},(_,i)=>i===0?a:i===n?d:[center[0]+r*Math.cos(angles[0]+sweep*i/n),center[1]+r*Math.sin(angles[0]+sweep*i/n)])}
 if(tool==='spline'&&c.length>=2){const result=[c[0]],n=Math.max(2,Math.min(12,Math.floor(500/(c.length-1))));for(let i=0;i<c.length-1;i++){const a=c[Math.max(0,i-1)],b=c[i],d=c[i+1],e=c[Math.min(c.length-1,i+2)];for(let j=1;j<=n;j++){const t=j/n;result.push(b.map((v,k)=>.5*((2*v)+(-a[k]+d[k])*t+(2*a[k]-5*v+4*d[k]-e[k])*t*t+(-a[k]+3*v-3*d[k]+e[k])*t*t*t)))}}return result}
 return c.slice()
}
export function smoothStroke(samples,tolerance=.008){
 const clean=[];for(const p of samples)if(!clean.length||distance(clean.at(-1),p)>tolerance/2)clean.push(p);
 if(clean.length<3)return clean;
 const closed=distance(clean[0],clean.at(-1))<tolerance*3;if(closed)clean.pop();
 const smoothed=clean.map((p,i)=>!closed&&(i===0||i===clean.length-1)?p:lerp(p,lerp(clean[(i+clean.length-1)%clean.length],clean[(i+1)%clean.length],.5),.35));
 const stride=Math.max(1,Math.ceil(smoothed.length/500));const out=smoothed.filter((_,i)=>i%stride===0);if(!closed&&out.at(-1)!==smoothed.at(-1))out.push(smoothed.at(-1));return out
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function inside(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
function intersects(a,b,c,d){const eps=1e-8,on=(p,q,r)=>Math.abs(cross(p,q,r))<=eps&&r.every((v,i)=>v>=Math.min(p[i],q[i])-eps&&v<=Math.max(p[i],q[i])+eps);return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)}
function touches(a,b){return a.some((p,i)=>b.some((q,j)=>intersects(p,a[(i+1)%a.length],q,b[(j+1)%b.length])))}
export function validContours(outer,holes=[]){
 return validPolygon(outer)&&Array.isArray(holes)&&holes.length<=16&&holes.every((h,i)=>validPolygon(h)&&h.every(p=>inside(p,outer))&&!touches(h,outer)&&holes.slice(0,i).every(k=>!touches(h,k)&&!inside(h[0],k)&&!inside(k[0],h)))&&outer.length+holes.reduce((n,h)=>n+h.length,0)<=2048
}
export function validFrame(f){
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 return !!f&&vec(f.origin)&&vec(f.u)&&vec(f.v)&&Math.abs(dot(f.u,f.u)-1)<1e-6&&Math.abs(dot(f.v,f.v)-1)<1e-6&&Math.abs(dot(f.u,f.v))<1e-6
}
export class SketchHistory {
 past=[];future=[];
 trim(){let size=[...this.past,...this.future].reduce((n,s)=>n+JSON.stringify(s).length*2,0);while(size>4*1024*1024&&(this.past.length||this.future.length)){const a=this.past.length?this.past:this.future;size-=JSON.stringify(a.shift()).length*2}}
 save(state){this.past.push(structuredClone(state));if(this.past.length>40)this.past.shift();this.future=[];this.trim()}
 move(state,redo=false){const a=redo?this.future:this.past,b=redo?this.past:this.future;if(!a.length)return null;b.push(structuredClone(state));const result=a.pop();this.trim();return result}
 clear(){this.past=[];this.future=[]}
}
