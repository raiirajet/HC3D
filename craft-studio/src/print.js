import {fabricationMetrics} from './print-analysis.js';
import {topology,inspect,flatten} from './topology.js';
import {signedVolume} from './cad.js';
import {diagnose} from './mesh-diagnostics.js';
export function printReport(vertices,bed=[220,220,250],options={}){
 if(!Array.isArray(bed)||bed.length!==3||bed.some(x=>!Number.isFinite(x)||x<10||x>2000))throw Error('Ungültiger Bauraum (mm)');
 const t=topology(vertices),stats=inspect(t),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let area=0;
 for(const p of t.points)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
 for(const f of t.faces){const [a,b,c]=f.map(i=>t.points[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);area+=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])*.5}
 // App Y-up -> printer Z-up: X, Z, Y dimensions.
 const mm=[0,2,1].map(i=>(hi[i]-lo[i])*1000),volume=signedVolume(flatten(t))*1e9,diagnostics=diagnose(vertices,600000),fabrication=fabricationMetrics(t,options);
 return {...stats,...fabrication,mm,volume,area:area*1e6,fits:mm.every((n,i)=>n<=bed[i]),intersection:diagnostics.intersection,limited:diagnostics.limited,closed:!stats.boundary&&!stats.nonmanifold&&!stats.winding&&!stats.duplicate&&!stats.degenerate&&volume>0&&!diagnostics.intersection&&!diagnostics.limited&&!fabrication.vertexNonmanifold&&!fabrication.negativeShells};
}
export function printSTL(vertices){const n=vertices.length/9;if(!Number.isInteger(n)||n<1||n>30000||!vertices.every(Number.isFinite))throw Error('Ungültige Druckgeometrie');const out=new ArrayBuffer(84+n*50),v=new DataView(out);v.setUint32(80,n,true);
 for(let i=0;i<n;i++){const p=[0,1,2].map(j=>{const k=i*9+j*3;return [vertices[k]*1000,-vertices[k+2]*1000,vertices[k+1]*1000]}),a=p[1].map((x,j)=>x-p[0][j]),b=p[2].map((x,j)=>x-p[0][j]),cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=Math.hypot(...cross)||1;[...cross.map(x=>x/len),...p.flat()].forEach((x,j)=>v.setFloat32(84+i*50+j*4,x,true))}
 return out
}
