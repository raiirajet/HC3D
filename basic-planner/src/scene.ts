import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {wallParts,floorList,floorElevations,type Plan,type Point} from './model.ts';
import {slabPolygons} from './slabs.ts';
import {openingMesh} from './opening-view.ts';
export class Scene{
 renderer:T.WebGLRenderer;scene=new T.Scene();camera=new T.PerspectiveCamera(42,1,.05,2000);controls:OrbitControls;group=new T.Group();observer:ResizeObserver;frame=0;lost=false;disposed=false;dirty=true;sun=new T.DirectionalLight('#fff5e8',2.5);showAll=false;ceiling=false;cut=false;private last:Plan|null=null;private wallGroups:T.Group[]=[];private cap:T.Group|null=null;private activeIndex=0;
 constructor(public host:HTMLElement){
  this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.setClearColor('#e7edf2');this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.05;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.shadowMap.autoUpdate=false;host.append(this.renderer.domElement);
  this.scene.add(new T.HemisphereLight('#ffffff','#8093a3',2.2));this.sun.position.set(10,18,8);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1536,1536);this.sun.shadow.normalBias=.025;this.sun.shadow.bias=-.00015;this.scene.add(this.sun,this.sun.target,this.group);
  const fill=new T.DirectionalLight('#e2eeff',.55);fill.position.set(-10,9,-7);this.scene.add(fill);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.dampingFactor=.09;this.controls.maxPolarAngle=Math.PI*.495;this.camera.position.set(8,9,10);this.controls.target.set(0,0,0);this.controls.addEventListener('change',()=>{if(this.cut){this.applyCut();this.renderer.shadowMap.needsUpdate=true}this.dirty=true});
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;host.dataset.gpu='lost'});this.renderer.domElement.addEventListener('webglcontextrestored',()=>{this.lost=false;delete host.dataset.gpu;this.renderer.shadowMap.needsUpdate=true;this.dirty=true;this.resize()});this.resize();
  const loop=()=>{if(this.disposed)return;this.frame=requestAnimationFrame(loop);if(!document.hidden&&!this.lost&&host.clientWidth&&host.clientHeight){this.controls.update();if(this.dirty){this.dirty=false;this.renderer.render(this.scene,this.camera)}}};loop()
 }
 resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h||this.lost)return;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.dirty=true}
 clear(){const mats=new Set<T.Material>();this.group.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)}});mats.forEach(m=>m.dispose());this.group.clear();this.wallGroups=[];this.cap=null}
 private shape(rings:Point[][]){const shape=new T.Shape();rings[0].forEach((q,i)=>i?shape.lineTo(q.x,-q.y):shape.moveTo(q.x,-q.y));shape.closePath();for(const ring of rings.slice(1)){const hole=new T.Path();ring.forEach((q,i)=>i?hole.lineTo(q.x,-q.y):hole.moveTo(q.x,-q.y));hole.closePath();shape.holes.push(hole)}return shape}
 private solid(rings:Point[][],height:number,y:number,material:T.Material){const mesh=new T.Mesh(new T.ExtrudeGeometry(this.shape(rings),{depth:height,bevelEnabled:false}),material);mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.castShadow=true;mesh.receiveShadow=true;return mesh}
 update(p:Plan){this.last=p;this.clear();this.activeIndex=p.storeys?.active??0;const fs=floorList(p),elev=floorElevations(p);const wm=new T.MeshStandardMaterial({color:'#f8f5ee',roughness:.88}),sm=new T.MeshStandardMaterial({color:'#c6cdd1',roughness:.84});
 for(const f of fs){if(!this.showAll&&f.index!==this.activeIndex)continue;const fg=new T.Group();fg.name='floor-'+f.index;fg.position.y=this.showAll?elev.get(f.index)!:0;this.group.add(fg);
 for(const w of f.walls){const wg=new T.Group();wg.userData={wall:w,level:f.index};for(const part of wallParts(w,f.walls))wg.add(this.solid([part.polygon],part.top-part.bottom,part.bottom,wm));for(const o of w.openings||[])wg.add(openingMesh(w,o));fg.add(wg);this.wallGroups.push(wg)}
 let slabs:Point[][][]=[];try{slabs=slabPolygons(f.walls)}catch(e){console.warn('Bodenplatte nicht berechenbar',e)}for(const rings of slabs)fg.add(this.solid(rings,f.slab,-f.slab,sm));
 if(f.index===(this.showAll?fs.at(-1)!.index:this.activeIndex)){this.cap=new T.Group();for(const rings of slabs)this.cap.add(this.solid(rings,f.slab,f.height,sm));this.cap.visible=this.ceiling;fg.add(this.cap)}
 }const box=new T.Box3().setFromObject(this.group);if(!box.isEmpty()){const c=box.getCenter(new T.Vector3()),size=Math.max(4,box.getSize(new T.Vector3()).length());this.sun.target.position.copy(c);this.sun.position.copy(c).add(new T.Vector3(size*.7,size*1.4,size*.65));const sc=this.sun.shadow.camera;sc.left=-size;sc.right=size;sc.top=size;sc.bottom=-size;sc.near=.1;sc.far=size*4;sc.updateProjectionMatrix()}
 this.applyCut();this.renderer.shadowMap.needsUpdate=true;this.dirty=true;this.host.dataset.floors=String(this.group.children.length)
 }
 setAll(value:boolean){this.showAll=value;if(this.last)this.update(this.last);this.fit()}
 setCeiling(value:boolean){this.ceiling=value;if(this.cap)this.cap.visible=value;this.renderer.shadowMap.needsUpdate=true;this.dirty=true}
 setCut(value:boolean){this.cut=value;this.applyCut();this.renderer.shadowMap.needsUpdate=true;this.dirty=true}
 private applyCut(){for(const g of this.wallGroups){const w=g.userData.wall as Plan['walls'][number];const c=this.controls.target,dx=(w.a.x+w.b.x)/2-c.x,dz=(w.a.y+w.b.y)/2-c.z,view=this.camera.position.clone().sub(c);g.visible=!this.cut||g.userData.level!==this.activeIndex||dx*view.x+dz*view.z<=0}}
 fit(top=false){const box=new T.Box3().setFromObject(this.group);if(box.isEmpty()){this.controls.target.set(0,0,0);this.camera.position.set(8,9,10)}else{const c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()).length(),s=Math.max(3,size)/Math.min(1,this.camera.aspect);this.controls.target.copy(c);this.camera.position.copy(c).add(top?new T.Vector3(0,s*1.35,.01):new T.Vector3(s*.78,s*.85,s*.78))}this.controls.update();this.applyCut();this.renderer.shadowMap.needsUpdate=true;this.dirty=true}
 destroy(){this.disposed=true;cancelAnimationFrame(this.frame);this.observer.disconnect();this.controls.dispose();this.clear();this.renderer.dispose();this.renderer.domElement.remove()}
}
