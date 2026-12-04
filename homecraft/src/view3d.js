import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
export function createView(host){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xe5edf3);
 const camera=new THREE.PerspectiveCamera(48,1,0.05,1000);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));host.append(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI/2-0.02;
 scene.add(new THREE.HemisphereLight(0xffffff,0x718396,2.2));
 const sun=new THREE.DirectionalLight(0xfff2df,2.1);sun.position.set(8,14,5);scene.add(sun);
 const group=new THREE.Group();scene.add(group);
 const wallMaterial=new THREE.MeshStandardMaterial({color:0xf8f7f2,roughness:0.85});
 const floorMaterial=new THREE.MeshStandardMaterial({color:0xc9d4d9,roughness:1});
 let bounds=new THREE.Box3(),active=false,frame=0;
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const observer=new ResizeObserver(resize);observer.observe(host);
 function fit(){const center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3());const d=Math.max(size.x,size.z,size.y,5)*1.45/Math.min(1,camera.aspect);controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(d,d*.85,d));controls.update();}
 function update(model){for(const child of [...group.children]){group.remove(child);child.geometry?.dispose();}
 const xs=model.walls.flatMap(w=>[w.a.x,w.b.x]),zs=model.walls.flatMap(w=>[w.a.y,w.b.y]);let minX=0,maxX=5,minZ=0,maxZ=5;
 if(xs.length){minX=Math.min(...xs);maxX=Math.max(...xs);minZ=Math.min(...zs);maxZ=Math.max(...zs);}
 const floor=new THREE.Mesh(new THREE.BoxGeometry(Math.max(1,maxX-minX)+2,0.12,Math.max(1,maxZ-minZ)+2),floorMaterial);floor.position.set((minX+maxX)/2,-0.06,(minZ+maxZ)/2);group.add(floor);
 for(const w of model.walls){const dx=w.b.x-w.a.x,dz=w.b.y-w.a.y;const mesh=new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx,dz)+model.thickness,model.height,model.thickness),wallMaterial);mesh.rotation.y=-Math.atan2(dz,dx);mesh.position.set((w.a.x+w.b.x)/2,model.height/2,(w.a.y+w.b.y)/2);group.add(mesh);}
 bounds.setFromObject(group);}
 function tick(){if(!active)return;controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(tick);}
 return {update,fit,show(){resize();if(!active){active=true;tick();}},hide(){active=false;cancelAnimationFrame(frame);}};
}
