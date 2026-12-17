import * as T from 'three';
export const planeAxes={XZ:{normal:1,u:0,v:2,sign:-1},XY:{normal:2,u:0,v:1,sign:1},YZ:{normal:0,u:2,v:1,sign:1}};
export function planePoint(p,plane){return plane==='XZ'?[p.x,-p.z]:plane==='XY'?[p.x,p.y]:[-p.z,p.y]}
export function pointWorld(p,plane,offset){return new T.Vector3(...({XZ:[p[0],offset,-p[1]],XY:[p[0],p[1],offset],YZ:[offset,p[1],-p[0]]}[plane]))}
export function collectEdges(meshes,limit=5000){
 const edges=[],centers=[],faces=[];for(const mesh of meshes){if(!mesh.visible||edges.length>=limit)continue;mesh.updateMatrixWorld(true);const box=new T.Box3().setFromObject(mesh);if(!box.isEmpty())centers.push(box.getCenter(new T.Vector3()));if(mesh.geometry.type==='BoxGeometry'){mesh.geometry.computeBoundingBox();const local=mesh.geometry.boundingBox;for(let axis=0;axis<3;axis++)for(const side of ['min','max']){const c=local.getCenter(new T.Vector3());c.setComponent(axis,local[side].getComponent(axis));faces.push(c.applyMatrix4(mesh.matrixWorld))}}const g=new T.EdgesGeometry(mesh.geometry,15);const attr=g.getAttribute('position');
 for(let i=0;i+1<attr.count&&edges.length<limit;i+=2){edges.push([new T.Vector3().fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld),new T.Vector3().fromBufferAttribute(attr,i+1).applyMatrix4(mesh.matrixWorld)])}g.dispose()}
 return {edges,centers,faces};
}
export function snapCandidates({raw,plane,offset,cache,points=[],project,threshold=14}){
 const axis=planeAxes[plane].normal,screen=project(pointWorld(raw,plane,offset));let best=null;
 function offer(p,label,rank=1){const q=project(pointWorld(p,plane,offset));if(!q||!screen)return;const d=Math.hypot(q[0]-screen[0],q[1]-screen[1]);if(d<=threshold&&(!best||d+rank<best.d+best.rank))best={p,label,d,rank}}
 const eps=1e-5;
 const on=v=>Math.abs(v.getComponent(axis)-offset)<=eps;
 for(const p of points)offer(p,'Skizzenpunkt',0);
 for(const c of cache.centers)if(on(c))offer(planePoint(c,plane),'Körpermitte',1);for(const c of cache.faces||[])if(on(c))offer(planePoint(c,plane),'Flächenmitte',1);
 for(const [a,b] of cache.edges){
 const aOn=on(a),bOn=on(b);if(aOn)offer(planePoint(a,plane),'Eckpunkt',0);if(bOn)offer(planePoint(b,plane),'Eckpunkt',0);
 if(aOn&&bOn){const p=planePoint(a,plane),q=planePoint(b,plane),u=q[0]-p[0],v=q[1]-p[1],l=u*u+v*v;if(l>1e-12){offer([(p[0]+q[0])/2,(p[1]+q[1])/2],'Kantenmitte',1);const t=Math.max(0,Math.min(1,((raw[0]-p[0])*u+(raw[1]-p[1])*v)/l));offer([p[0]+t*u,p[1]+t*v],'Kante',4)}}
 else if((a.getComponent(axis)-offset)*(b.getComponent(axis)-offset)<0){const t=(offset-a.getComponent(axis))/(b.getComponent(axis)-a.getComponent(axis));offer(planePoint(a.clone().lerp(b,t),plane),'Ebenenschnitt',2)}
 }
 if(points.length){const last=points.at(-1);offer([raw[0],last[1]],'Horizontal',5);offer([last[0],raw[1]],'Vertikal',5);
 if(points.length>1){const prev=points.at(-2),u=last[0]-prev[0],v=last[1]-prev[1],l=Math.hypot(u,v);if(l>1e-8)for(const [x,y,name] of [[u/l,v/l,'Parallel'],[-v/l,u/l,'Rechtwinklig']]){const t=(raw[0]-last[0])*x+(raw[1]-last[1])*y;offer([last[0]+t*x,last[1]+t*y],name,5)}}}
 return best;
}
