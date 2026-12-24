// Coordinates for the orthographic drawing view, independent of the 3D camera.
import {distance,validContours} from './sketch.js';
import {curvePath,uniformNurbs} from './sketch-cad.js';
export function draftTransform(width,height,center=[0,0],span=4){
 const scale=Math.max(1,Math.min(width,height))/Math.max(.001,span);
 return {scale,toScreen:p=>[width/2+(p[0]-center[0])*scale,height/2-(p[1]-center[1])*scale],
 toWorld:p=>[center[0]+(p[0]-width/2)/scale,center[1]-(p[1]-height/2)/scale]};
}
export function fitDraft(points){
 if(!points.length)return {center:[0,0],span:4};
 const min=[Infinity,Infinity],max=[-Infinity,-Infinity];for(const p of points)for(let i=0;i<2;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}
 return {center:min.map((n,i)=>(n+max[i])/2),span:Math.max(.01,Math.max(max[0]-min[0],max[1]-min[1])*1.4)};
}
export function draftSnap(raw,points,step,scale,smart=true,threshold=14){
 if(raw.some(v=>!Number.isFinite(v)||Math.abs(v)>10000))return null;
 if(step&&smart){let best=threshold,index=-1;points.forEach((p,i)=>{const d=distance(raw,p)*scale;if(d<best){best=d;index=i}});if(index>=0)return {p:points[index].slice(),label:'Skizzenpunkt'};}
 return {p:step?raw.map(v=>Math.round(v/step)*step):raw.slice(),label:step?'Raster':'Frei'};
}
export function draftProfile(d,hover=null){
 let points=d.points||[],closed=d.closed,controls=d.controls||[];
 if(d.surface?.points?.length)return null;
 if(hover&&controls.length===1&&['rectangle','circle'].includes(d.tool)){
  points=curvePath({kind:d.tool,controls:[controls[0],hover]});closed=true;controls=[];
 }
 if(controls.length||!closed&&points.length)return null;
 const outer=d.outer||points,holes=d.outer?[...(d.holes||[]),...(points.length?[points]:[])]:[];
 return validContours(outer,holes)?{points:outer,holes}:null;
}
export function draftProvisional(d,hover){
 if(!hover)return [];
 const controls=d.controls||[];
 if(controls.length&&['rectangle','circle','arc','spline','nurbs'].includes(d.tool)){
  try{const c=[...controls,hover],def=d.tool==='nurbs'?uniformNurbs(c):{kind:d.tool,controls:c};const p=curvePath(def);return ['rectangle','circle'].includes(d.tool)?[...p,p[0]]:p}catch{return [...controls,hover]}
 }
 return d.tool==='line'&&!d.closed&&d.points?.length?[d.points.at(-1),hover]:[];
}
