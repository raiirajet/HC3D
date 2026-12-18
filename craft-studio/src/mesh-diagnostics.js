import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {topology,inspect,flatten} from './topology.js';
export function diagnose(vertices,maxPairs=1500000){
 const t=topology(vertices),stats=inspect(t),g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(flatten(t),3));let tested=0,limited=false,intersection=null;
 try{const tree=new MeshBVH(g,{indirect:true,maxLeafTris:8});tree.bvhcast(tree,new T.Matrix4(),{intersectsTriangles:(a,b,i,j)=>{if(++tested>maxPairs){limited=true;return true}const x=tree.resolveTriangleIndex(i),y=tree.resolveTriangleIndex(j);if(x>=y||t.faces[x].some(v=>t.faces[y].includes(v)))return false;if(a.intersectsTriangle(b)){intersection=[x,y];return true}return false}});return {...stats,intersection,limited,tested}}
 finally{g.dispose()}
}
