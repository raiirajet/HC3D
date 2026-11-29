import {driverLayout} from './environment/vehicleInteraction.js';
import {applyPBR} from './environment/pbr-library.js';
import {tireGeometry,decorateCar,decorateDashboard} from './environment/carDetails.js';
import {characterContactShadow} from './valley-character-light.js';
import {createCharacterLOD} from './characters/characterLod.js';
import {faceTarget,createConversationMotion} from './characters/leaNpc.js';
import * as T from 'three';
import {guestPositionAllowed} from './valley-access.js';
import {npcInterval} from './valley-character-quality.js';
import {avatarMesh} from './valley-avatar.js';
import {RESIDENTS,CARS,residentAt,carAt} from './valley-town.js';
import {worldGround} from './valley-world-life.js';
import {disposeHouse} from './valley-house-render.js';
import {material,mesh,ell,box,joint,bake,loft} from './valley-realism.js';
export function carMesh(color,model='city',{articulated=false}={}){
 const root=new T.Group(),paint=new T.MeshPhysicalMaterial({color,roughness:.14,metalness:.46,clearcoat:1.0,clearcoatRoughness:.05}),glass=new T.MeshPhysicalMaterial({color:0x223648,roughness:.06,metalness:.22,transmission:0,thickness:0,transparent:true,opacity:.92}),rubber=material(0x1a1d20,{roughness:.92}),rim=material(0xd6e0e6,{metalness:.92,roughness:.18}),darkRim=material(0x22262a,{metalness:.75,roughness:.42}),brakeDisc=material(0x848e94,{metalness:.85,roughness:.32}),caliper=material(0xcc2424,{roughness:.35}),trim=material(0x202428,{roughness:.45}),chrome=material(0xd8e4ea,{metalness:.95,roughness:.08}),turnSignal=material(0xffa126,{emissive:0xe06d0a,emissiveIntensity:.45}),reverse=material(0xf4f8fc,{roughness:.12,metalness:.15}),lamp=material(0xfffbe8,{emissive:0xfff6d4,emissiveIntensity:.65}),rear=material(0x99121d,{emissive:0xff1e2d,emissiveIntensity:.45});
 applyPBR(paint,'paintedMetal',{quality:'medium'});applyPBR(glass,'glass',{quality:'medium'});applyPBR(rubber,'rubber',{quality:'medium',repeat:3});
 const utility=model==='utility',touring=model==='touring',length=utility?4.6:touring?4.4:3.7,width=utility?1.86:1.75,half=length/2,w=width/2,top=articulated?driverLayout(model).top:utility?1.73:1.48,layout=driverLayout(model);
 const bodyRing=(f,y)=>[[-w*f,.35],[w*f,.35],[w*f,.60],[w*f*.91,y],[-w*f*.91,y],[-w*f,.60]];
 if(!articulated)mesh(root,loft([{z:-half,ring:bodyRing(.87,.83)},{z:-half+.23,ring:bodyRing(1,.98)},{z:half-.5,ring:bodyRing(1,.94)},{z:half,ring:bodyRing(.84,.78)}]),paint);
 else {mesh(root,loft([{z:-half,ring:bodyRing(.87,.83)},{z:-half+.23,ring:bodyRing(1,.98)},{z:layout.rear,ring:bodyRing(1,.94)}]),paint);mesh(root,loft([{z:layout.front,ring:bodyRing(1,.94)},{z:half-.5,ring:bodyRing(1,.94)},{z:half,ring:bodyRing(.84,.78)}]),paint);box(root,paint,0,.39,(layout.front+layout.rear)/2,w*1.86,.10,layout.front-layout.rear);box(root,paint,w*.94,.67,(layout.front+layout.rear)/2,.085,.53,layout.front-layout.rear)}
 const cabinRear=utility?-.46:touring?-1.47:-1.12,cabinFront=utility?1.13:.91;
 const cab=(f,y)=>[[-w*.86*f,.91],[w*.86*f,.91],[w*.68*f,y],[-w*.68*f,y]];
 if(!articulated)mesh(root,loft([{z:cabinRear,ring:cab(.96,1.03)},{z:cabinRear+.30,ring:cab(1,top)},{z:cabinFront-.39,ring:cab(1,top)},{z:cabinFront,ring:cab(.95,1.00)}]),glass);
 else {glass.opacity=.42;glass.depthWrite=false;const screen=(z,y,d,angle)=>{const m=box(root,glass,0,y,z,w*1.40,top-.99,d);m.rotation.x=angle};screen(cabinFront-.19,(top+.99)/2,.034,.42);screen(cabinRear+.15,(top+.99)/2,.034,-.38);box(root,glass,w*.71,(top+.98)/2,(layout.front+layout.rear)/2,.035,top-.99,layout.front-layout.rear)}
 box(root,paint,0,top+.015,(cabinRear+cabinFront-.09)/2,w*1.39,.055,cabinFront-cabinRear-.69);
 for(const s of [-1,1]){
  for(const z of (articulated?[cabinRear+.12,cabinFront-.10]:[cabinRear+.32,(cabinRear+cabinFront)/2,cabinFront-.40])){const pillar=box(root,trim,s*w*.72,(top+.95)/2,z,.065,top-.92,.073);pillar.rotation.z=-s*.18}
  if(!articulated||s>0){box(root,trim,s*w*.94,.78,.02,.027,.035,length*.72);box(root,trim,s*w*.94,.90,.18,.04,.055,.23)}
  ell(root,paint,s*(w+.055),1.10,cabinFront-.12,.14,.073,.12);ell(root,glass,s*(w+.09),1.10,cabinFront-.21,.096,.053,.014);box(root,turnSignal,s*(w+.06),1.10,cabinFront-.07,.04,.015,.035);
  box(root,chrome,s*w*.61,.73,half-.032,.41,.14,.03);box(root,lamp,s*w*.61,.73,half-.016,.39,.13,.045);ell(root,lamp,s*w*.61+.04*s,.73,half+.002,.055,.055,.02);box(root,lamp,s*w*.61,.68,half+.001,.36,.022,.02);box(root,turnSignal,s*w*.78,.73,half-.005,.065,.11,.025);
  box(root,rear,s*w*.62,.73,-half+.014,.36,.15,.045);box(root,reverse,s*w*.50,.73,-half+.018,.11,.07,.022);box(root,chrome,s*.35,.36,-half-.035,.075,.06,.08);
 }
 box(root,trim,0,.49,half-.015,w*1.27,.14,.075);box(root,trim,0,.46,-half+.025,w*1.49,.10,.07);box(root,chrome,0,.56,-half-.018,.44,.11,.035);
 if(utility){box(root,trim,0,.995,-1.36,w*1.55,.045,1.28);for(const s of [-1,1])box(root,paint,s*w*.87,1.10,-1.35,.12,.27,1.40);box(root,paint,0,1.10,-half+.07,w*1.74,.27,.12)}
 if(!articulated)decorateCar(root,{half,w,length,cabinRear,cabinFront},trim);const wheels=[],steering=[];for(const s of [-1,1])for(const z of [-length*.31,length*.31]){const knuckle=joint(root,s*w*.92,.35,z);if(z>0)steering.push(knuckle);const g=joint(knuckle,0,0,0),tire=mesh(g,tireGeometry(.35,.23),rubber);tire.rotation.z=Math.PI/2;const disc=mesh(g,new T.CylinderGeometry(.18,.18,.03,18),brakeDisc,s*.06,0,0);disc.rotation.z=Math.PI/2;box(g,caliper,s*.06,.12,.04,.035,.065,.08);const hub=mesh(g,new T.CylinderGeometry(.235,.235,.245,24),darkRim);hub.rotation.z=Math.PI/2;const rimFace=mesh(g,new T.TorusGeometry(.22,.014,6,24),rim,s*.124,0,0);rimFace.rotation.y=Math.PI/2;for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const spoke=box(g,rim,s*.128,Math.cos(a)*.115,Math.sin(a)*.115,.015,.19,.045);spoke.rotation.x=a;box(g,darkRim,s*.118,Math.cos(a)*.115,Math.sin(a)*.115,.012,.20,.055).rotation.x=a}ell(g,chrome,s*.133,0,0,.008,.035,.035);bake(g);wheels.push(g)}
 const cabin=joint(root,0,0,0);const upholstery=applyPBR(material(0x343b42),'leather',{quality:'medium'}),dash=applyPBR(material(0x242a30),'rubber',{quality:'medium'}),screen=material(0x142d3b,{emissive:0x437a8f,emissiveIntensity:.4});const seatY=articulated?layout.seat.y:1.01;for(const x of [-.34,.34]){box(cabin,upholstery,x,seatY-.05,-.20,.44,.10,.45);box(cabin,upholstery,x,seatY+.22,-.39,.40,.49,.11);box(cabin,upholstery,x,seatY+.51,-.39,.19,.13,.10)}box(cabin,dash,0,1.12,.62,width*.79,.16,.29);box(cabin,screen,.0,1.22,.56,.24,.11,.018);const wheelPivot=joint(cabin,-.34,articulated?layout.wheel.y:1.24,articulated?layout.wheel.z:.42),wheel=mesh(wheelPivot,new T.TorusGeometry(articulated?layout.wheel.r:.14,.025,8,24),dash);box(wheelPivot,dash,0,0,0,.21,.035,.035);if(!articulated)wheelPivot.rotation.x=.30;box(cabin,dash,0,1.03,.04,.20,.20,.43);decorateDashboard(cabin);bake(cabin);cabin.visible=articulated;let door=null;if(articulated){door=joint(root,layout.door.x,layout.door.y,layout.door.z);const span=layout.front-layout.rear;box(door,paint,0,.22,-span/2,.095,.45,span-.025);box(door,glass,.045,(top-.98)/2+.52,-span/2,.035,top-1.01,span-.10);for(const z of [-.04,-span+.04])box(door,trim,.04,(top-.98)/2+.52,z,.045,top-1.01,.045);box(door,trim,.04,top-.49,-span/2,.045,.045,span-.05);box(door,chrome,-.06,.40,-.87,.035,.045,.17);bake(door)}const shell=[];bake(root);for(const m of root.children)if(m.isMesh)shell.push(m);root.userData.articulated=articulated;root.userData.driverDoor=door;root.userData.wheelPivot=wheelPivot;root.userData.cabin=cabin;root.userData.shell=shell;root.userData.wheels=wheels;root.userData.steering=steering;root.userData.lamps={lamp,rear};return root;
}
export function rollCar(root,x,z,heading,steer=0){for(const g of root.userData.steering||[])g.rotation.y=T.MathUtils.clamp(steer,-1,1)*.40;const p=root.userData.lastWheelPosition;if(p){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<8){const signed=dx*Math.sin(heading)+dz*Math.cos(heading);for(const g of root.userData.wheels)g.rotation.x+=signed/.35}}root.userData.lastWheelPosition={x,z}}
export function vehicleVisual(root,{door=0,steer=0}={}){if(!root)return;if(root.userData.driverDoor)root.userData.driverDoor.rotation.y=Math.max(0,Math.min(1,door))*1.12;if(root.userData.articulated)root.userData.wheelPivot.rotation.z=-Math.max(-1,Math.min(1,steer))*.48}
export function cockpitView(root,on){if(!root)return;root.userData.cabin.visible=!!on||!!root.userData.articulated;for(const o of root.userData.shell)o.visible=!on;if(root.userData.driverDoor)root.userData.driverDoor.visible=!on}
export function carLights(root,{night=0,braking=false,beams=false}={}){const m=root.userData.lamps;if(!m)return;m.lamp.emissiveIntensity=.14+Math.max(0,Math.min(1,night))*2.1;m.rear.emissiveIntensity=braking?2.7:.15+night*.65;if(beams&&!root.userData.beams){const group=new T.Group();for(const x of [-.48,.48]){const light=new T.SpotLight(0xffedc8,0,26,.31,.55,2);light.position.set(x,.80,1.9);light.target.position.set(x,.12,15);group.add(light,light.target)}root.add(group);root.userData.beams=group}if(root.userData.beams){root.userData.beams.visible=beams&&night>.35;for(const o of root.userData.beams.children)if(o.isSpotLight)o.intensity=beams?night*85:0}}
export function turnToward(root, target, dt) {
 return faceTarget(root,target,dt);
}

export function townActors(scene,seed){
 const root=new T.Group();
 scene.add(root);
 const people=RESIDENTS.map(r=>({r,elapsed:0,avatar:createCharacterLOD(r.profile,{identity:r.id}),contact:characterContactShadow(scene)}));
 for(const p of people)root.add(p.avatar.root);
 const cars=CARS.map(c=>({c,mesh:carMesh(c.color)}));
 for(const c of cars)root.add(c.mesh);
 root.visible=false;
 return {
  show(on){root.visible=on;for(const p of people){p.elapsed=0;if(!on)p.contact.update(null)}},
  speaker(id,minute,save){
   const entry=people.find(p=>p.r.id===id);
   if(!root.visible||!entry?.avatar.root.visible)return null;
   const p=residentAt(entry.r,minute);
   if(!guestPositionAllowed(save,'npc:'+id,p.x,p.z))return null;
   const state={...p,height:worldGround(p.x,p.z,seed)};
   const {avatar}=entry;avatar.forceNear();entry.contact.update(state,{visible:true,day:minute>=420&&minute<=1140?1:.2});
   const motion=createConversationMotion();let greeting=1.35;return {state,speak:motion.speak,update(player,dt){greeting=Math.max(0,greeting-dt);
    const gaze=faceTarget(avatar.root,player,dt);avatar.update(state,0,0,false,dt,null,{...motion.update(dt),gaze,greeting:greeting>0});
   }};
  },
  update(minute,dt,excluded=null,privateSave=null,observer=null,quality='medium'){
   if(!root.visible)return;
   for(const entry of people){
    const {r,avatar}=entry,p=residentAt(r,minute);
    avatar.root.visible=r.id!==excluded&&guestPositionAllowed(privateSave,'npc:'+r.id,p.x,p.z);
    if(!avatar.root.visible){entry.contact.update(null);continue;}
    const state={...p,height:worldGround(p.x,p.z,seed)},distance=observer?Math.hypot(observer.x-p.x,observer.z-p.z):Infinity,interval=npcInterval(distance,quality);avatar.setDistance(distance,quality);entry.contact.update(state,{visible:distance<35,day:minute>=420&&minute<=1140?1:.2,shadows:quality!=='low'});
    entry.elapsed=Math.min(.1,entry.elapsed+Math.max(0,dt));
    if(dt>0&&entry.elapsed+1e-6<interval){avatar.root.position.set(p.x,state.height,p.z);continue}
    avatar.update(state,p.dx,p.dz,p.moving&&dt>0,entry.elapsed);
    entry.elapsed=0;
   }
   for(const {c,mesh} of cars){
    const p=carAt(c,minute);
    mesh.position.set(p.x,worldGround(p.x,p.z,seed)+.12,p.z);
    mesh.rotation.y=Math.atan2(p.dx,p.dz);
    rollCar(mesh,p.x,p.z,mesh.rotation.y);
    carLights(mesh,{night:minute<420||minute>1140?1:0});
   }
  },
  destroy(){for(const p of people)p.contact.dispose();disposeHouse(root)}
 };
}
