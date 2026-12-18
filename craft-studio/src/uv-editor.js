const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
export function uvIslands(vertices,uv){
 if(vertices.length/3*2!==uv.length||vertices.length%9||vertices.length>270000)throw Error('Ungültiges UV-Netz');
 const n=vertices.length/9,parent=Array.from({length:n},(_,i)=>i),root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i},edges=new Map(),key=i=>[...vertices.slice(i*3,i*3+3),...uv.slice(i*2,i*2+2)].map(x=>Math.round(x*1e6)).join(',');
 for(let f=0;f<n;f++){const k=[0,1,2].map(j=>key(f*3+j));for(let j=0;j<3;j++){const a=k[j],b=k[(j+1)%3],e=a<b?a+'|'+b:b+'|'+a;if(edges.has(e))parent[root(f)]=root(edges.get(e));else edges.set(e,f)}}
 const m=new Map();for(let i=0;i<n;i++){const k=root(i);if(!m.has(k))m.set(k,[]);m.get(k).push(i)}return [...m.values()]
}
export function transformUV(uv,faces,{du=0,dv=0,scale=1,rotation=0}={}){
 if(!range(du,-100,100)||!range(dv,-100,100)||!range(scale,.01,100)||!range(rotation,-360,360)||!faces.length)throw Error('Ungültige UV-Transformation');
 return transformUVCorners(uv,faces.flatMap(f=>[f*3,f*3+1,f*3+2]),{du,dv,scale,rotation});
}
export function transformUVCorners(uv,corners,{du=0,dv=0,scale=1,rotation=0}={}){
 if(!range(du,-100,100)||!range(dv,-100,100)||!range(scale,.01,100)||!range(rotation,-360,360)||!corners.length)throw Error("Ungültige UV-Transformation");
 const ids=[...new Set(corners)];if(ids.some(i=>!Number.isInteger(i)||i<0||i*2+1>=uv.length))throw Error('UV-Auswahl ungültig');
 const out=uv.slice(),cu=ids.reduce((n,i)=>n+uv[i*2],0)/ids.length,cv=ids.reduce((n,i)=>n+uv[i*2+1],0)/ids.length,a=rotation*Math.PI/180;
 for(const i of ids){const x=(uv[i*2]-cu)*scale,y=(uv[i*2+1]-cv)*scale;out[i*2]=cu+x*Math.cos(a)-y*Math.sin(a)+du;out[i*2+1]=cv+x*Math.sin(a)+y*Math.cos(a)+dv}return out;
}
export function packUV(uv,islands){if(!islands.length)throw Error('Keine UV-Inseln');const out=uv.slice(),side=Math.ceil(Math.sqrt(islands.length)),cell=1/side;
 for(const [i,faces] of islands.entries()){const ids=faces.flatMap(f=>[f*3,f*3+1,f*3+2]),bounds=ids.reduce(([u,v,U,V],j)=>[Math.min(u,uv[j*2]),Math.min(v,uv[j*2+1]),Math.max(U,uv[j*2]),Math.max(V,uv[j*2+1])],[Infinity,Infinity,-Infinity,-Infinity]),[u,v,U,V]=bounds,scale=.86*cell/Math.max(U-u,V-v,1e-9);for(const j of ids){out[j*2]=(i%side+.07)*cell+(uv[j*2]-u)*scale;out[j*2+1]=(Math.floor(i/side)+.07)*cell+(uv[j*2+1]-v)*scale}}return out
}

export function linkedUVCorners(vertices,uv,index){if(!Number.isInteger(index)||index<0||index*2+1>=uv.length||vertices.length/3*2!==uv.length)throw Error('UV-Punkt ungültig');const eq=(a,b)=>Math.round(a*1e6)===Math.round(b*1e6);return Array.from({length:uv.length/2},(_,i)=>i).filter(i=>eq(uv[i*2],uv[index*2])&&eq(uv[i*2+1],uv[index*2+1])&&[0,1,2].every(j=>eq(vertices[i*3+j],vertices[index*3+j])))}

// Connected charts with a fixed projection normal, split at sharp folds.
// Shelf pack at common world-space texel density, with whole-atlas gutters.
export function autoUnwrap(vertices,{angle=40,padding=.005}={}){
 if(!Array.isArray(vertices)||vertices.length<9||vertices.length%9||vertices.length>270000||!vertices.every(Number.isFinite)||!range(angle,1,85)||!range(padding,.0001,.02))throw Error('Ungültiges Unwrap-Netz');
 const n=vertices.length/9,adj=Array.from({length:n},()=>[]),edgeMap=new Map(),normals=[],p=(i)=>vertices.slice(i*3,i*3+3),sub=(a,b)=>a.map((x,k)=>x-b[k]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return l>1e-12?a.map(x=>x/l):null},key=i=>p(i).map(x=>Math.round(x*1e6)).join(':');
 for(let f=0;f<n;f++){const a=p(f*3),b=p(f*3+1),c=p(f*3+2),normal=norm(cross(sub(b,a),sub(c,a)));if(!normal)throw Error('Entartete UV-Fläche');normals.push(normal);const ids=[0,1,2].map(j=>key(f*3+j));for(let j=0;j<3;j++){const k=[ids[j],ids[(j+1)%3]].sort().join('|');if(!edgeMap.has(k))edgeMap.set(k,[]);edgeMap.get(k).push(f)}}
 for(const ids of edgeMap.values())if(ids.length===2){adj[ids[0]].push(ids[1]);adj[ids[1]].push(ids[0])}
 const assigned=new Uint8Array(n),uv=new Array(n*6),charts=[],limit=Math.cos(angle*Math.PI/180);
 // Strict positive-area overlap using separating axes: touching shared edges is allowed.
 const overlaps=(a,b)=>{for(const poly of [a,b])for(let i=0;i<3;i++){const e=sub(poly[(i+1)%3],poly[i]),axis=[-e[1],e[0]],l=Math.hypot(...axis);if(l<1e-12)continue;const x=a.map(p=>dot(p,axis)),y=b.map(p=>dot(p,axis));if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=1e-8*l)return false}return true};
 for(let seed=0;seed<n;seed++){if(assigned[seed])continue;const normal=normals[seed],u=norm(cross(Math.abs(normal[1])<.9?[0,1,0]:[1,0,0],normal)),v=cross(normal,u),chart={faces:[],triangles:[],bounds:[Infinity,Infinity,-Infinity,-Infinity]},queue=[seed],queued=new Set(queue);
 for(let i=0;i<queue.length&&chart.faces.length<128;i++){const f=queue[i];if(assigned[f]||dot(normals[f],normal)<limit)continue;const tri=[0,1,2].map(j=>{const q=p(f*3+j);return [dot(q,u),dot(q,v)]});if(chart.triangles.some(t=>overlaps(t,tri)))continue;assigned[f]=1;chart.faces.push(f);chart.triangles.push(tri);for(const [j,q] of tri.entries()){uv[f*6+j*2]=q[0];uv[f*6+j*2+1]=q[1];chart.bounds[0]=Math.min(chart.bounds[0],q[0]);chart.bounds[1]=Math.min(chart.bounds[1],q[1]);chart.bounds[2]=Math.max(chart.bounds[2],q[0]);chart.bounds[3]=Math.max(chart.bounds[3],q[1])}for(const a of adj[f])if(!queued.has(a)){queue.push(a);queued.add(a)}}
 charts.push(chart)}
 const gutter=Math.min(padding,.15/Math.ceil(Math.sqrt(charts.length)));
 const ordered=charts.map(c=>({...c,w:c.bounds[2]-c.bounds[0],h:c.bounds[3]-c.bounds[1]})).sort((a,b)=>b.h-a.h);
 const layout=scale=>{let x=0,y=0,row=0;const rects=[];for(const c of ordered){const w=c.w*scale+2*gutter,h=c.h*scale+2*gutter;if(w>1||h>1)return null;if(x+w>1){x=0;y+=row;row=0}if(y+h>1)return null;rects.push([x+gutter,y+gutter]);x+=w;row=Math.max(row,h)}return rects};
 let lo=0,hi=1/ordered.reduce((m,c)=>Math.max(m,c.w,c.h),1e-9);for(let i=0;i<32;i++){const m=(lo+hi)/2;if(layout(m))lo=m;else hi=m}const packed=layout(lo);if(!packed||lo<=0)throw Error('Zu viele UV-Inseln');for(const [i,c] of ordered.entries())for(const f of c.faces)for(let j=0;j<3;j++){const k=f*6+j*2;uv[k]=packed[i][0]+(uv[k]-c.bounds[0])*lo;uv[k+1]=packed[i][1]+(uv[k+1]-c.bounds[1])*lo}return {uv,islands:charts.map(c=>c.faces),density:lo,gutter};
}
