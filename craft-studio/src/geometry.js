import * as T from 'three';
import {roundedBox} from './cad.js';
import {projectUV} from './appearance.js';
import {modifiedGeometry} from './modifiers.js';
export function rawGeometry(o){
 switch(o.kind){
 case 'box':return o.radius>0?roundedBox(o.radius):new T.BoxGeometry(1,1,1);case 'sphere':return new T.SphereGeometry(.5,o.segments??40,Math.max(8,Math.round((o.segments??40)*.6)));case 'cylinder':return new T.CylinderGeometry(.5,.5,1,o.segments??40);case 'cone':return new T.ConeGeometry(.5,1,o.segments??40);case 'torus':return new T.TorusGeometry(.35,.15,16,o.segments??48);case 'capsule':return new T.CapsuleGeometry(.3,.4,12,o.segments??24);
 case 'extrude':{const shape=new T.Shape();o.points.forEach((p,i)=>i?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();for(const h of o.holes||[]){const path=new T.Path();h.forEach((p,i)=>i?path.lineTo(...p):path.moveTo(...p));path.closePath();shape.holes.push(path)}const g=new T.ExtrudeGeometry(shape,{depth:o.depth,bevelEnabled:false,steps:1});if(o.sketchFrame){const {u,v,origin}=o.sketchFrame,a=new T.Vector3(...u),b=new T.Vector3(...v);g.applyMatrix4(new T.Matrix4().makeBasis(a,b,a.clone().cross(b)).setPosition(...origin));return g}if(o.plane==='XZ'){g.rotateX(-Math.PI/2);g.translate(0,o.offset,0)}if(o.plane==='XY')g.translate(0,0,o.offset);if(o.plane==='YZ'){g.rotateY(Math.PI/2);g.translate(o.offset,0,0)}return g}
 case 'mesh':{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.vertices,3));g.computeVertexNormals();if(o.normals)g.setAttribute('normal',new T.Float32BufferAttribute(o.normals,3));if(o.uv)g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));return g}
 }
}
export function geometry(o){const enabled=o.modifiers?.some(m=>m.enabled);return projectUV(modifiedGeometry(rawGeometry(o),o.modifiers),enabled?'box':o.uvMode||'original')}
