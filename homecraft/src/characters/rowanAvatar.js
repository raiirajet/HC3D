import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createRowanFaceMotion,applyRowanFace,FACE_CHANNELS} from './rowanFaceMotion.js';
import {applyRowanAppearance,createRowanHands} from './rowanDetail.js';
import {applyRowanWardrobe,hasWardrobeModules} from './rowanWardrobe.js';
import {createMotionState,MOTIONS,ONE_SHOT} from './rowanMotionSpec.js';
import {createFootPlacement} from './rowanFootPlacement.js';
import {applyRowanPBR} from '../environment/pbr-library.js';
import {poseFor} from '../valley-world-life.js';
import {disposeHouse} from '../valley-house-render.js';
const V15_URLS=[new URL('../../character-lab/rowan-v15-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v15-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v15-lod2.glb',import.meta.url).href];
const V14_URLS=[new URL('../../character-lab/rowan-v14-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v14-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v14-lod2.glb',import.meta.url).href];
const V13_URLS=[new URL('../../character-lab/rowan-v13-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v13-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v13-lod2.glb',import.meta.url).href];
const V12_URLS=[new URL('../../character-lab/rowan-v12-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v12-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v12-lod2.glb',import.meta.url).href];
const V11_URLS=[new URL('../../character-lab/rowan-v11-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v11-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v11-lod2.glb',import.meta.url).href];
const MODEL_URL=new URL('../../character-lab/rowan-v6.glb',import.meta.url).href;
const V5_URL=new URL('../../character-lab/rowan-v5.glb',import.meta.url).href;
const V4_URL=new URL('../../character-lab/rowan.glb',import.meta.url).href;
export function rowanClip({moving=false,run=false,jump=0,greeting=false,pose='idle'}={}){return greeting?'Wave':jump>0?'Jump':pose==='sit'?'Sit':pose==='sleep'?'Sleep':pose==='use'?'Interact':moving?(run?'Run':'Walk'):'Idle'}
export function rowanAvatar(makeFallback,{load=url=>new GLTFLoader().loadAsync(url),lod=0,legacy=false,version=15,appearance={}}={}){
 const root=new T.Group();root.userData.style='rowan';root.userData.rig='loading-rowan';
 const fallback=makeFallback();root.add(fallback.root);let model=null,mixer=null,active=null,actions=new Map(),lastState=null,clock=0,head=null,headBase=null,gaze=0,hands=null,footPlacement=null,advanced=false,turnError=0;const motionState=createMotionState(),expressions=[],faceMotion=createRowanFaceMotion();
 const required=['Idle','Walk','Run','Wave','Jump','Sit','Interact','Sleep'];
 async function validated(url,version){const g=await load(url);let skin=false;const morphs=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)skin=true;for(const k of Object.keys(o.morphTargetDictionary||{}))morphs.add(k)});if(!skin||(version.startsWith('rowan-v15')&&Object.keys(MOTIONS).some(n=>!g.animations.some(c=>c.name===n)))||(/^rowan-v1[45]/.test(version)&&!hasWardrobeModules(g.scene))||(/^rowan-v1[2345]/.test(version)&&FACE_CHANNELS.some(k=>!morphs.has(k)))||required.some(n=>!g.animations.some(c=>c.name===n))){disposeHouse(g.scene);throw Error('Rowan GLB: missing rig or clips')}return {g,version}}
 const level=[0,1,2].includes(lod)?lod:0;const candidates=[...(legacy?[]:[...(version===15?[[V15_URLS[level],'rowan-v15-lod'+level]]:[]),...(version>=14?[[V14_URLS[level],'rowan-v14-lod'+level]]:[]),...(version>=13?[[V13_URLS[level],'rowan-v13-lod'+level]]:[]),...(version>=12?[[V12_URLS[level],'rowan-v12-lod'+level]]:[]),[V11_URLS[level],'rowan-v11-lod'+level]]),[MODEL_URL,'rowan-v6'],[V5_URL,'rowan-v5'],[V4_URL,'rowan-v4']];
 const ready=candidates.reduce((chain,[url,version])=>chain.catch(e=>{if(root.userData.disposed)throw e;return validated(url,version)}),Promise.reject(Error('load Rowan'))).then(({g,version})=>{
  if(root.userData.disposed){disposeHouse(g.scene);return false}
  const clips=new Map(g.animations.map(c=>[c.name,c]));let skin=false;
  g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}if(o.isSkinnedMesh)skin=true;if(o.morphTargetDictionary&&o.morphTargetInfluences)expressions.push(o)});
  if(!skin||required.some(n=>!clips.has(n))){disposeHouse(g.scene);throw Error('Rowan GLB: missing rig or clips')}
  model=g.scene;head=model.getObjectByName('Head');headBase=head?.quaternion.clone();root.add(model);if(/^rowan-v1[345]/.test(version)){root.userData.hairStyle=applyRowanAppearance(model,appearance);hands=createRowanHands(model);root.userData.handAnchors=Object.keys(hands.anchors)}if(/^rowan-v1[45]/.test(version))root.userData.wardrobe=applyRowanWardrobe(model,appearance);advanced=version.startsWith('rowan-v15');if(advanced){footPlacement=createFootPlacement(model);root.userData.pbrVersion=16;root.userData.pbrMaterials=applyRowanPBR(model,level===2?'low':level===1?'medium':'high')}fallback.root.visible=false;disposeHouse(fallback.root);
  mixer=new T.AnimationMixer(model);for(const [name,clip] of clips)actions.set(name,mixer.clipAction(clip));
  Object.assign(root.userData,{rig:'glb-skinned',characterOrigin:version,characterTriangles:(()=>{let n=0;model.traverse(o=>{if(o.isMesh&&o.visible)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return Math.round(n)})(),continuousWardrobe:/^rowan-v1[45]/.test(version),animationClips:[...clips.keys()]});
  if(lastState)update(...lastState);else activate('Idle');
  return true;
 }).catch(e=>{if(!root.userData.disposed){root.userData.rig=fallback.root.userData.rig||'fallback';root.userData.characterOrigin='rowan-fallback';root.userData.characterError=String(e.message||e);console.warn('Rowan load failed',e)}return false});
 function activate(name){if(name===active)return;const next=actions.get(name);if(!next)return;const previous=actions.get(active),duration=name==='Jump'?.08:active==='Jump'?.12:.22;previous?.fadeOut(duration);next.reset().setEffectiveTimeScale(name==='Jump'?next.getClip().duration/.65:1).setEffectiveWeight(1).fadeIn(duration);if(name==='Jump'||(advanced&&ONE_SHOT.has(name))){next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true}else{next.setLoop(T.LoopRepeat,Infinity);next.clampWhenFinished=false}next.play();active=name}
 function update(state,dx,dz,moving,dt,action=null,motion={}){
  if(root.userData.disposed)return;lastState=[state,dx,dz,moving,dt,action,motion];dt=Math.max(0,Math.min(.1,Number(dt)||0));root.position.set(state.x,state.height+.008,state.z);
  turnError=0;if(moving&&Math.hypot(dx,dz)>.001){const target=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(target-root.rotation.y),Math.cos(target-root.rotation.y));turnError=delta;root.rotation.y+=delta*(1-Math.exp(-dt*14))}
  if(!model){fallback.update({x:0,z:0,height:0},0,0,moving,dt,action,motion);fallback.root.rotation.y=0;return}
  const pose=poseFor(action),jump=Math.max(0,Number(motion.jump)||0);const m=advanced?motionState.update(dt,{...motion,moving,jump,pose,turn:turnError,work:!!action&&/arbeit|kochen|wäsche/i.test(action)}):null;activate(m?.clip||rowanClip({moving,run:motion.run,jump,greeting:motion.greeting,pose}));if(m){actions.get(active)?.setEffectiveTimeScale(m.rate);root.userData.motionState=m.clip;root.userData.motionRate=m.rate;}if(head&&headBase)head.quaternion.copy(headBase);hands?.restore();footPlacement?.restore();mixer.update(dt);if(m&&active==='Jump'&&Number.isFinite(motion.jumpPhase)){const a=actions.get(active);a.time=Math.max(0,Math.min(a.getClip().duration,motion.jumpPhase*a.getClip().duration));mixer.update(0)}hands?.apply(dt,{pose:motion.handPose||(motion.greeting?'wave':pose==='use'?'grip':'relaxed'),rightOnly:!!motion.greeting});if(hands)root.userData.handPose=motion.handPose||(motion.greeting?'wave':pose==='use'?'grip':'relaxed');if(head&&headBase)headBase.copy(head.quaternion);const facial=faceMotion.update(dt,motion);applyRowanFace(expressions,facial.channels);root.userData.facialSpeechMode=facial.speechMode;root.userData.faceChannels=facial.channels;
  model.rotation.x=m?-Math.PI/2*m.sleep:pose==='sleep'?-Math.PI/2:0;model.position.y=m?jump+.22*m.sleep-.32*m.sit:pose==='sleep'?.22:pose==='sit'?-.32:jump;if(m){const a=actions.get(active);const phase=a?.time/a?.getClip().duration||0;root.userData.footPlacement=footPlacement.apply({dt,ground:motion.ground,phase,clip:m.clip,gaze:Number(motion.gaze)||0,turn:m.turn})}
  if(head)head.rotateY(facial.headYaw);
 }
 root.userData.disposeRig=()=>{mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model);const skeletons=new Set();model?.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});for(const s of skeletons)s.dispose()};
 return {root,ready,update};
}
