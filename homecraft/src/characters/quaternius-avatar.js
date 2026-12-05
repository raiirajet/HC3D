import * as T from 'three';
import {loadQuaternius} from './quaternius-assets.js';
import {quaterniusClip,requiredQuaterniusClips} from './quaternius-spec.js';
import {poseFor} from '../valley-world-life.js';
import {disposeHouse} from '../valley-house-render.js';
export function quaterniusAvatar(makeFallback,style,{load=loadQuaternius,appearance={}}={}){
 const root=new T.Group(),fallback=makeFallback();root.add(fallback.root);root.userData.rig='loading-quaternius';root.userData.style=style;
 let model=null,mixer=null,actions=new Map(),active=null,last=null;
 function activate(name){if(name===active)return;const next=actions.get(name)||actions.get('Idle_Loop');if(!next)return;const old=actions.get(active);old?.fadeOut(.15);next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).fadeIn(old?.isRunning()?.15:0);const once=['Jump_Start','Jump_Land','Interact'].includes(name);next.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.play();active=name;root.userData.motionState=name}
 function update(state,dx,dz,moving,dt,action=null,motion={}){if(root.userData.disposed)return;last=[state,dx,dz,moving,dt,action,motion];dt=Math.max(0,Math.min(.1,Number(dt)||0));root.position.set(state.x,state.height+.008,state.z);if(moving&&Math.hypot(dx,dz)>.001){const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));root.rotation.y+=delta*(1-Math.exp(-dt*14))}
 if(!model){fallback.update({x:0,z:0,height:0},0,0,moving,dt,action,motion);fallback.root.rotation.y=0;return}
 const pose=motion.actionPose||poseFor(action),jump=Math.max(0,Number(motion.jump)||0);activate(quaterniusClip({...motion,moving,pose,jump}));mixer.update(dt);model.position.y=jump;model.rotation.x=pose==='sleep'?-Math.PI/2:0;if(pose==='sleep')model.position.y=.20}
 const ready=load(style).then(g=>{if(root.userData.disposed){disposeHouse(g.scene);return false}let skin=false,triangles=0;g.scene.traverse(o=>{if(o.isSkinnedMesh)skin=true;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});if(!skin||requiredQuaterniusClips.some(n=>!g.animations.some(a=>a.name===n))){disposeHouse(g.scene);throw Error('Originalmodell enthält kein vollständiges Rig mit Animationen.')}model=g.scene;applyQuaterniusTint(model,appearance);root.add(model);disposeHouse(fallback.root);mixer=new T.AnimationMixer(model);for(const c of g.animations)actions.set(c.name,mixer.clipAction(c));Object.assign(root.userData,{rig:'glb-skinned',characterOrigin:style,characterTriangles:Math.round(triangles),continuousWardrobe:false,animationClips:[...actions.keys()],characterFallback:false});if(last)update(...last);else activate('Idle_Loop');return true}).catch(e=>{if(!root.userData.disposed){root.userData.rig=fallback.root.userData.rig||'fallback';root.userData.characterOrigin='quaternius-fallback';root.userData.characterError=String(e.message||e);root.userData.characterFallback=true}return false});
 root.userData.disposeRig=()=>{mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model);const skins=new Set();model?.traverse(o=>{if(o.isSkinnedMesh)skins.add(o.skeleton)});skins.forEach(s=>s.dispose())};
 return {root,ready,update};
}

export function applyQuaterniusTint(model,appearance={}){
 const tint=new T.Color(appearance.suit||'#ffffff'),hairTint=new T.Color(appearance.hair||'#ffffff');
 model.traverse(o=>{if(!o.isMesh)return;const hair=/hair/i.test(o.name),materials=Array.isArray(o.material)?o.material:[o.material];
  const mapped=materials.map(m=>{if(!m?.color)return m;const name=m.name||'',mapName=m.map?.name||'';if(!hair&&/eye|iris/i.test(name+' '+mapName+' '+o.name))return m;
   if(!hair&&!/superhero|body|skin/i.test(name+' '+mapName+' '+o.name))return m;
   const next=m.clone();next.color.multiply(hair?hairTint:tint);return next});
  o.material=Array.isArray(o.material)?mapped:mapped[0];
 });
}
