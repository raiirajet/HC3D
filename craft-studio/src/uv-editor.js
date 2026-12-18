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
