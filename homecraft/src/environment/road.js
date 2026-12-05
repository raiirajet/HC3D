import * as T from 'three';
// Shoulder cross section follows the existing six metre carriageway and nine metre reserve.
export function shoulderGeometry(length){const profile=[[-4.5,.05],[-4.5,.125],[-3.25,.125],[-3.12,.075],[-3,.05],[3,.05],[3.12,.075],[3.25,.125],[4.5,.125],[4.5,.05]],p=[],uv=[];for(let i=0;i<profile.length-1;i++){if(i===4)continue;let [x,y]=profile[i],[u,v]=profile[i+1];for(const [a,b,z] of [[x,y,length/2],[u,v,length/2],[u,v,-length/2],[x,y,length/2],[u,v,-length/2],[x,y,-length/2]]){p.push(a,b,z);uv.push(a,z*.5)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g}
export function createRoadShoulder(a,b,material){const dx=b.x-a.x,dz=b.z-a.z,m=new T.Mesh(shoulderGeometry(Math.hypot(dx,dz)+9),material);m.position.set((a.x+b.x)/2,0,(a.z+b.z)/2);m.rotation.y=Math.atan2(dx,dz);m.receiveShadow=true;return m}
export function wetRoadShader(material){const wet={value:0},time={value:0};wet.time=time;material.onBeforeCompile=s=>{s.uniforms.parkRoadWet=wet;s.uniforms.parkRoadTime=time;s.fragmentShader='uniform float parkRoadWet; uniform float parkRoadTime;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n#ifdef USE_MAP\n float puddle=sin(vMapUv.x*8.7+sin(vMapUv.y*2.3))*cos(vMapUv.y*4.1);float pool=smoothstep(.67,.91,puddle);float ring=sin(length(fract(vMapUv*8.0)-0.5)*48.0-parkRoadTime*9.0);roughnessFactor=mix(roughnessFactor,0.13+0.025*ring,parkRoadWet*pool);\n#endif')};material.customProgramCacheKey=()=> 'park-road-wet-v1';return wet}

// The village graph is orthogonal. Build the geometric union so intersections never z-fight.
export function roadRectangles(graph,half=3){const nodes=Object.fromEntries(graph.nodes.map(n=>[n.id,n]));return graph.edges.map(e=>{const a=nodes[e.a],b=nodes[e.b];if(a.x!==b.x&&a.z!==b.z)throw Error('Non-orthogonal village road');return {x0:Math.min(a.x,b.x)-half,x1:Math.max(a.x,b.x)+half,z0:Math.min(a.z,b.z)-half,z1:Math.max(a.z,b.z)+half}})}
export const ROAD_TOP=.09, ROAD_APRON=.045;
export function roadWalkSurface(graph){
 const asphalt=roadRectangles(graph,3),apron=roadRectangles(graph,4.5);
 const nodes=Object.fromEntries(graph.nodes.map(n=>[n.id,n])),degree=Object.fromEntries(graph.nodes.map(n=>[n.id,0]));
 for(const e of graph.edges){degree[e.a]++;degree[e.b]++}
 const segments=graph.edges.map(e=>{const a=nodes[e.a],b=nodes[e.b],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);return {a,ux:dx/len,uz:dz/len,len,from:degree[e.a]>1?4.5:0,to:degree[e.b]>1?4.5:0}});
 const inside=(r,x,z)=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1;
 return (x,z)=>{let y=asphalt.some(r=>inside(r,x,z))?ROAD_TOP:apron.some(r=>inside(r,x,z))?ROAD_APRON:-Infinity;
  for(const s of segments){const dx=x-s.a.x,dz=z-s.a.z,t=dx*s.ux+dz*s.uz,d=Math.abs(dx*s.uz-dz*s.ux);if(t<s.from||t>s.len-s.to||d<3||d>4.5)continue;
   const curb=d>=3.25?.125:d>=3.12?.075+(d-3.12)/.13*.05:.05+(d-3)/.12*.025;y=Math.max(y,curb)}
  return y;
 };
}
export function roadUnionGeometry(graph,half=3,y=ROAD_TOP){const rects=roadRectangles(graph,half),axis=(a,b)=>[...new Set(rects.flatMap(r=>[r[a],r[a]+.25,r[b]-.25,r[b]]))].sort((a,b)=>a-b),xs=axis('x0','x1'),zs=axis('z0','z1'),p=[],uv=[],color=[];
 const contains=(x,z)=>rects.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);
 function vertex(x,z){p.push(x,y,z);uv.push(x/4,z/4);const edge=[[-.26,0],[.26,0],[0,-.26],[0,.26]].some(([a,b])=>!contains(x+a,z+b)),tone=edge?.82:1;color.push(tone,tone*.99,tone*.98)}
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const a=xs[i],b=xs[i+1],c=zs[j],d=zs[j+1];if(!contains((a+b)/2,(c+d)/2))continue;vertex(a,c);vertex(a,d);vertex(b,d);vertex(a,c);vertex(b,d);vertex(b,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();return g}
export function createRoadNetwork(graph,asphalt,paving,base){const root=new T.Group(),road=new T.Mesh(roadUnionGeometry(graph),asphalt);road.receiveShadow=true;root.add(road);const apron=new T.Mesh(roadUnionGeometry(graph,4.5,ROAD_APRON),base);apron.receiveShadow=true;root.add(apron);
 const nodes=Object.fromEntries(graph.nodes.map(n=>[n.id,n])),degree=Object.fromEntries(graph.nodes.map(n=>[n.id,0]));for(const e of graph.edges){degree[e.a]++;degree[e.b]++}
 for(const e of graph.edges){const a=nodes[e.a],b=nodes[e.b],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),from=degree[e.a]>1?4.5:0,to=degree[e.b]>1?4.5:0;if(len<=from+to)continue;const m=new T.Mesh(shoulderGeometry(len-from-to),paving);m.position.set((a.x+b.x)/2+dx/len*(from-to)/2,0,(a.z+b.z)/2+dz/len*(from-to)/2);m.rotation.y=Math.atan2(dx,dz);m.receiveShadow=true;root.add(m)}
 return {root,road}}
