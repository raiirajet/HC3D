// Repair T-junctions by splitting a triangle's boundary at existing mesh vertices.
// Bounded searches on the dominant edge axis; fail rather than silently simplify.
export function conformTriangles(input,{maxChecks=2500000,maxVertices=90000}={}){
 if(!Array.isArray(input)||input.length<9||input.length%9||input.length>maxVertices*3||!input.every(Number.isFinite))throw Error('Ungültiges Konformitätsnetz');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<input.length;i++){const k=i%3;lo[k]=Math.min(lo[k],input[i]);hi[k]=Math.max(hi[k],input[i])}
 const eps=Math.max(1e-9,Math.max(...hi.map((x,i)=>x-lo[i]))*1e-6),points=[],map=new Map(),ids=[];
 for(let i=0;i<input.length;i+=3){const p=input.slice(i,i+3),k=p.map((x,j)=>Math.round((x-lo[j])/eps)).join(':');if(!map.has(k)){map.set(k,points.length);points.push(p)}ids.push(map.get(k))}
 const orders=[0,1,2].map(k=>points.map((_,i)=>i).sort((i,j)=>points[i][k]-points[j][k])),lower=(list,k,val)=>{let a=0,b=list.length;while(a<b){const m=(a+b)>>1;if(points[list[m]][k]<val)a=m+1;else b=m}return a};
 let checks=0;const result=[],seen=new Set();
 for(let t=0;t<ids.length;t+=3){const tri=ids.slice(t,t+3);if(new Set(tri).size!==3)continue;const [a,b,c]=tri.map(i=>points[i]),ab=b.map((x,k)=>x-a[k]),ac=c.map((x,k)=>x-a[k]);const area=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);if(area<eps*eps)continue;
 const sorted=tri.slice().sort((a,b)=>a-b).join(':');if(seen.has(sorted))throw Error('Überlagerte Dreiecke im CAD-Ergebnis');seen.add(sorted);
 const boundary=[];for(let j=0;j<3;j++){const ia=tri[j],ib=tri[(j+1)%3],p=points[ia],q=points[ib],d=q.map((x,k)=>x-p[k]),len2=d.reduce((s,x)=>s+x*x,0),len=Math.sqrt(len2),axis=d.reduce((best,x,k)=>Math.abs(x)>Math.abs(d[best])?k:best,0),order=orders[axis],end=Math.max(p[axis],q[axis])+eps,along=[];boundary.push(ia);
 for(let n=lower(order,axis,Math.min(p[axis],q[axis])-eps);n<order.length&&points[order[n]][axis]<=end;n++){if(++checks>maxChecks)throw Error('CAD-Konformitätslimit erreicht');const ix=order[n];if(tri.includes(ix))continue;const delta=points[ix].map((x,k)=>x-p[k]),u=delta.reduce((s,x,k)=>s+x*d[k],0)/len2;if(u<=eps/len||u>=1-eps/len)continue;if(Math.hypot(...delta.map((x,k)=>x-u*d[k]))<=eps*.5)along.push([u,ix])}
 along.sort((a,b)=>a[0]-b[0]);for(const [,id] of along)boundary.push(id)}
 if(boundary.length===3)result.push(...a,...b,...c);else{const center=a.map((x,k)=>(x+b[k]+c[k])/3);for(let i=0;i<boundary.length;i++)result.push(...points[boundary[i]],...points[boundary[(i+1)%boundary.length]],...center)}
 if(result.length>maxVertices*3)throw Error('CAD-Ergebnis überschreitet Netzlimit')
 }return result;
}
