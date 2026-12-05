// Parametric stair layout, in local metres. Shared by plan, slab and 3D.
export type StairKind='straight'|'l'|'u'|'spiral';
export type Stair={id:string;kind:StairKind;floor:number;x:number;y:number;angle:number;width:number;tread:number;rail:boolean};
export const stairNames:Record<StairKind,string>={straight:'Gerade Treppe',l:'L-Treppe',u:'U-Treppe',spiral:'Wendeltreppe'};
export type P={x:number;y:number};
export type Step={poly:P[];top:number;edge:[P,P]};
const rect=(x:number,y:number,w:number,h:number):P[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
export function stairLayout(s:Stair,rise:number){
 const n=Math.max(3,Math.ceil(rise/.18)),r=rise/n,w=s.width,t=s.tread,steps:Step[]=[],a=Math.floor(n/2),b=n-a-1;let outline:P[]=[];
 const step=(poly:P[],i:number,edge:[P,P])=>steps.push({poly,top:r*i,edge});
 if(s.kind==='straight'){for(let i=0;i<n;i++)step(rect(0,i*t,w,t),i+1,[{x:w,y:i*t},{x:w,y:(i+1)*t}]);outline=rect(0,0,w,n*t)}
 else if(s.kind==='l'){for(let i=0;i<a;i++)step(rect(0,i*t,w,t),i+1,[{x:0,y:i*t},{x:0,y:(i+1)*t}]);step(rect(0,a*t,w,w),a+1,[{x:0,y:a*t+w},{x:w,y:a*t+w}]);for(let i=0;i<b;i++)step(rect(w+i*t,a*t,t,w),a+2+i,[{x:w+i*t,y:a*t+w},{x:w+(i+1)*t,y:a*t+w}]);outline=[{x:0,y:0},{x:w,y:0},{x:w,y:a*t},{x:w+b*t,y:a*t},{x:w+b*t,y:a*t+w},{x:0,y:a*t+w}]}
 else if(s.kind==='u'){const gap=.12,len=Math.max(a,b)*t;for(let i=0;i<a;i++)step(rect(0,len-a*t+i*t,w,t),i+1,[{x:0,y:len-a*t+i*t},{x:0,y:len-a*t+(i+1)*t}]);step(rect(0,len,2*w+gap,w),a+1,[{x:0,y:len+w},{x:2*w+gap,y:len+w}]);for(let i=0;i<b;i++)step(rect(w+gap,len-(i+1)*t,w,t),a+2+i,[{x:2*w+gap,y:len-i*t},{x:2*w+gap,y:len-(i+1)*t}]);outline=rect(0,0,2*w+gap,len+w)}
 else {const inner=.10,outer=inner+w,delta=2*Math.PI/Math.max(12,n),polar=(rad:number,theta:number)=>({x:outer+rad*Math.cos(theta),y:outer+rad*Math.sin(theta)});for(let i=0;i<n;i++){const start=i*delta,end=(i+1)*delta;const outside=Array.from({length:5},(_,k)=>polar(outer,start+(end-start)*k/4)),inside=Array.from({length:5},(_,k)=>polar(inner,end-(end-start)*k/4));step([...outside,...inside],i+1,[outside[0],outside[4]])}// Circumscribe tread arcs rather than cutting an inscribed circle that intersects their corners.
 const cutRadius=outer/Math.cos(Math.PI/96)+.004;outline=Array.from({length:96},(_,i)=>polar(cutRadius,2*Math.PI*i/96))}
 const xs=outline.map(p=>p.x),ys=outline.map(p=>p.y);
 return {steps,outline,riser:r,count:n,width:Math.max(...xs)-Math.min(...xs),length:Math.max(...ys)-Math.min(...ys)}
}
export function stairWorld(s:Stair,p:P):P{const a=s.angle*Math.PI/180;return{x:s.x+p.x*Math.cos(a)-p.y*Math.sin(a),y:s.y+p.x*Math.sin(a)+p.y*Math.cos(a)}}
export function stairLocal(s:Stair,p:P):P{const a=s.angle*Math.PI/180,x=p.x-s.x,y=p.y-s.y;return{x:x*Math.cos(a)+y*Math.sin(a),y:-x*Math.sin(a)+y*Math.cos(a)}}
export function insidePolygon(p:P,poly:P[]){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside}
