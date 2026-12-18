import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {triangleVertices,assertClosedInput} from './cad.js';
import {collisionBody,collisionPair} from './collision.js';
// Build-plate-only removable support pillars. Conservative sampled footprint
// clearance, not a slicer or a guarantee of collision-free printing.
export function supportPillars(vertices,{spacing=12,radius=1.2,gap=.25,overhang=45,maxPillars=256,obstacles=[]}={}){
 if(!Array.isArray(vertices)||vertices.length<9||vertices.length%9||vertices.length>270000||!vertices.every(Number.isFinite)||!Number.isFinite(spacing)||spacing<2||spacing>100||!Number.isFinite(radius)||radius<.25||radius>10||radius*2>=spacing||!Number.isFinite(gap)||gap<.05||gap>2||!Number.isFinite(overhang)||overhang<10||overhang>85||!Number.isInteger(maxPillars)||maxPillars<1||maxPillars>256)throw Error('Ungültige Stützparameter');
 if(!Array.isArray(obstacles)||obstacles.length>32||vertices.length+obstacles.reduce((n,v)=>n+(v?.length||0),0)>810000)throw Error('Stütz-Kollisionsbudget überschritten');
 assertClosedInput(vertices);const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeBoundingBox();const {min,max}=g.boundingBox,step=spacing/1000,r=radius/1000,clearance=gap/1000;
 const nx=Math.ceil((max.x-min.x)/step),nz=Math.ceil((max.z-min.z)/step);if(nx*nz>4096)throw Error('Stützraster zu dicht: Abstand erhöhen');
 const y=min.y,eps=Math.max(1e-7,Math.max(max.x-min.x,max.y-min.y,max.z-min.z)*1e-7),tree=new MeshBVH(g,{indirect:true,maxLeafTris:8}),ray=new T.Ray(),up=new T.Vector3(0,1,0),threshold=-Math.sin(overhang*Math.PI/180),columns=[],out=[];let limited=false,candidates=0,blocked=0,collisionBlocked=0;const bodies=[],budget={pairs:600000,rays:8192};
 const hit=(x,z)=>{ray.set(new T.Vector3(x,y-eps*4,z),up);return tree.raycastFirst(ray,T.DoubleSide,0,Math.max(eps,max.y-y+eps*8))};
 try{for(const v of [vertices,...obstacles])bodies.push(collisionBody(v));for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){const x=min.x+(ix+.5)*step,z=min.z+(iz+.5)*step;if(x>max.x||z>max.z)continue;const h=hit(x,z);if(!h||h.face.normal.y>threshold||h.point.y-y<=clearance+.001)continue;candidates++;let top=h.point.y,ok=true;
 for(let i=0;i<8;i++){const a=i*Math.PI/4,k=hit(x+Math.cos(a)*r,z+Math.sin(a)*r);if(!k||k.face.normal.y>threshold||k.point.y-y<=clearance+.001){ok=false;break}top=Math.min(top,k.point.y)}if(!ok){blocked++;continue}top-=clearance;if(top-y<.001){blocked++;continue}if(columns.length>=maxPillars){limited=true;continue}
 const height=top-y,c=new T.CylinderGeometry(r,r,height,12,1,false);try{const positions=triangleVertices(c,new T.Matrix4().makeTranslation(x,y+height/2,z)),pillar=collisionBody(positions);try{if(bodies.some(b=>collisionPair(pillar,b,budget)!=='clear')){collisionBlocked++;blocked++;continue}out.push(...positions)}finally{pillar.g.dispose()}}finally{c.dispose()}columns.push({x,z,base:y,top,radius:r});if(out.length>270000)throw Error('Stütznetz zu gross')}
 if(out.length)assertClosedInput(out);return {vertices:out,columns,candidates,blocked,collisionBlocked,limited:limited||budget.pairs<0||budget.rays<0,volume:columns.reduce((s,c)=>s+Math.PI*c.radius*c.radius*(c.top-c.base),0)*1e9}
 }finally{g.dispose();for(const b of bodies)b.g.dispose()}
}
