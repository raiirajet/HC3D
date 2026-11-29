import * as T from 'three';
import {renderProfile} from './environment/renderSpecV19.js';
import {roadDetails} from './environment/architectureV18.js';
import {rockGeometry} from './environment/natureGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {roads} from './valley-core.js';
import {worldGround} from './valley-world-life.js';
import {material,box,mesh,bake} from './valley-realism.js';
import {Reflector} from 'three/addons/objects/Reflector.js';

export function renderDue(now,last,quality){return !Number.isFinite(last)||now-last>=(quality==='low'?1000/30-1:1000/60-1)}
export function reflectionEligible(quality,x,z){return quality==='ultra'||quality==='high'?Math.hypot(x-760,z-390)<190:false}
export function lakeReflection(scene,water){
 const g=new T.CircleGeometry(1,64),reflector=new Reflector(g,{color:0x8daab0,textureWidth:512,textureHeight:512,clipBias:.003});reflector.rotation.x=-Math.PI/2;reflector.scale.set(70,48,1);reflector.position.set(760,.19,390);reflector.visible=false;scene.add(reflector);
 const original=reflector.onBeforeRender;let last=-Infinity,clock=0,active=false,interval=.20;
 reflector.onBeforeRender=function(...args){if(!active||clock-last<interval)return;last=clock;const was=water.visible;water.visible=false;try{original.apply(this,args)}finally{water.visible=was}};
 return {update(quality,camera,dt,climate={}){clock+=Math.max(0,dt);const p=renderProfile(quality);interval=p.reflectionInterval*(climate.type==='rain'||climate.type==='storm'?1.8:1);const next=reflectionEligible(quality,camera.position.x,camera.position.z);if(next!==active){active=next;reflector.visible=active;water.material.transparent=active;water.material.opacity=active?.65:1;water.material.depthWrite=!active;water.material.needsUpdate=true;last=-Infinity}if(active){const size=p.reflectionSize;const rt=reflector.getRenderTarget();if(rt.width!==size){rt.setSize(size,size);last=-Infinity}}},destroy(){reflector.removeFromParent();reflector.dispose();g.dispose()}};
}
// Irregular alpine relief with a continuous rock-to-snow vertex palette.
export function alpineGeometry(width,height,phase=0){
 const segments=48,rings=14,positions=[],colors=[],indices=[];
 const rock=new T.Color(0x58676b),dark=new T.Color(0x364c4c),snow=new T.Color(0xd8e1e4),col=new T.Color();
 for(let j=0;j<rings;j++){
  const t=j/rings;
  for(let i=0;i<segments;i++){
   const a=i/segments*Math.PI*2,rough=Math.sin(a*3+phase)*.14+Math.cos(a*7-phase*2)*.09+Math.sin(a*13+phase)*.035;
   const r=width*Math.pow(1-t,.82)*(1+rough*(.6+.4*t));
   const y=height*(t+Math.sin(a*5+phase)*.09*Math.sin(Math.PI*t)+Math.cos(a*9-phase)*.035*Math.sin(Math.PI*t));
   positions.push(Math.cos(a)*r+width*.14*t*Math.sin(phase),y,Math.sin(a)*r*.74+width*.09*t*Math.cos(phase));
   const ridge=.5+.5*Math.sin(a*7+phase+t*4);
   col.copy(dark).lerp(rock,.25+ridge*.65);
   const snowline=.62+.10*Math.sin(a*5+phase)+.045*Math.cos(a*11-phase);
   if(height>92)col.lerp(snow,T.MathUtils.smoothstep(t,snowline,snowline+.20));
   colors.push(col.r,col.g,col.b);
  }
 }
 const top=positions.length/3;positions.push(width*.14*Math.sin(phase),height,width*.09*Math.cos(phase));col.copy(height>92?snow:rock);colors.push(col.r,col.g,col.b);
 for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){
  const a=j*segments+i,b=j*segments+(i+1)%segments;
  if(j===rings-1)indices.push(a,top,b);else{const c=a+segments,d=b+segments;indices.push(a,c,b,b,c,d)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function terrainScenery(scene,seed){
 const root=new T.Group(),far=new T.Group(),town=new T.Group(),nature=new T.Group();root.add(far,town,nature);scene.add(root);let n=seed>>>0;const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 // Background mountain ridges stay outside playable world bounds.
 const alpine=material(0xffffff,{vertexColors:true,roughness:1});
 for(let i=0;i<36;i++){const angle=i*Math.PI*2/36,r=770+rand()*125,x=512+Math.cos(angle)*r,z=512+Math.sin(angle)*r,h=95+rand()*165,w=115+rand()*85;const m=mesh(far,alpineGeometry(w,h,rand()*6.28),alpine,x,-16,z);m.rotation.y=-angle+Math.PI/2;m.castShadow=false;m.receiveShadow=false}
 // Low-profile pavement curbs, drains and crossing markings; not collision objects.
 const paint=material(0xe2e0d4),edgePaint=material(0xc3bfae),iron=material(0x50585a,{metalness:.55,roughness:.6}),recess=material(0x303638),graph=roads();
 for(const p of roadDetails(graph)){const {x,z,w,d,angle,role}=p;if(role==='manhole'){const cover=mesh(town,new T.CylinderGeometry(w/2,w/2,.008,20),iron,x,.098,z);for(let i=0;i<4;i++){const line=box(town,recess,x,.104,z+(i-1.5)*.085,w*.63,.003,.016);line.rotation.y=angle}continue}
 if(role==='drain'){const grate=box(town,iron,x,.100,z,w,.012,d);grate.rotation.y=angle;for(let i=0;i<5;i++){const t=(i-2)*d*.16,slat=box(town,recess,x+Math.sin(angle)*t,.108,z+Math.cos(angle)*t,w*.82,.004,.022);slat.rotation.y=angle}continue}
 const m=box(town,role==='edge'?edgePaint:paint,x,.103,z,w,.005,d);m.rotation.y=angle;}
 // Shore and forest scatter are low-profile decorative stones; never block a route.
 const rocks=material(0x9da398,{vertexColors:true}),rockGeo=rockGeometry(1,1),dummy=new T.Object3D(),inst=new T.InstancedMesh(rockGeo,rocks,180);
 for(let i=0;i<180;i++){const theta=rand()*Math.PI*2,dist=1.12+rand()*.14,x=760+Math.cos(theta)*70*dist,z=390+Math.sin(theta)*48*dist,y=worldGround(x,z,seed);dummy.position.set(x,y-.06,z);dummy.rotation.set(rand(),rand()*6.28,rand());const size=.18+rand()*.48;dummy.scale.set(size,size*.48,size*.7);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)}inst.receiveShadow=true;nature.add(inst);
 bake(far);for(const o of far.children)o.castShadow=false;bake(town);return {setQuality(q){far.visible=q.detail>=1;town.visible=q.detail>=1;nature.visible=q.detail>=2},destroy(){root.removeFromParent();const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);if(o.isInstancedMesh)o.dispose()});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose())}};
}
export function shopDisplays(scene,sites){
 const root=new T.Group();scene.add(root);const steel=material(0x525e64),wood=material(0x917454),glass=material(0x89a9b1,{transparent:true,opacity:.26,roughness:.2,depthWrite:false}),glow=material(0xffe0a8,{emissive:0xffca7b,emissiveIntensity:.4}),colors=[0xc45b48,0x9ab660,0xe6c46a,0xa9c6cd].map(c=>material(c));
 for(const [key,s] of Object.entries(sites)){const z=s.z+s.d/2+.20;for(const dx of [-s.w*.31,s.w*.31]){const x=s.x+dx;box(root,steel,x,1.27,z,2.28,.09,.18);box(root,steel,x,2.28,z,2.28,.075,.18);box(root,glow,x,2.23,z+.07,1.9,.045,.035);for(let i=0;i<6;i++){const m=key==='meal'?colors[i%4]:steel;box(root,m,x-.86+i*.34,1.46+(i%2)*.06,z+.07,.22,.29+(i%2)*.12,.14)}box(root,wood,x,1.72,z+.03,2.15,.06,.16);for(let i=0;i<5;i++)box(root,colors[(i+2)%4],x-.75+i*.37,1.90,z+.07,.24,.23,.13);box(root,glass,x,1.77,z+.17,2.30,1.13,.018)}}
 bake(root);return {update(day){glow.emissiveIntensity=.25+(1-day)*1.2},setQuality(q){root.visible=q.detail>=1},destroy(){root.removeFromParent();const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material)});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose())}};
}
