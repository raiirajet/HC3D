import * as T from 'three';
import {createRowanReach} from './rowanReach.js';
import {applyRowanBodyFit} from './rowanBodyFit.js';
import {applyRowanFaceFit} from './rowanFaceFit.js';
import {applyNoseDetail,applyFaceSurfaces} from './rowanFaceDetail90.js';
import {applyHair91} from './rowanHair91.js';
import {applySkin92} from './rowanSkin92.js';
import {applyCloth93} from './rowanCloth93.js';
import {applyNails94} from './rowanHand94.js';
import {transition95,createGaitOverlay95} from './rowanGait95.js';
import {applyCharacterLight96} from './rowanLight96.js';
import {pruneEmptyRowanMorphs} from './rowanMorphPrune.js';
import {loadRowan,invalidateRowanBytes} from './rowanLoadCache.js';
import {createRowanFaceMotion,applyRowanFace,FACE_CHANNELS} from './rowanFaceMotion.js';
import {applyRowanAppearance,createRowanHands} from './rowanDetail.js';
import {applyRowanWardrobe,hasWardrobeModules} from './rowanWardrobe.js';
import {createMotionState,MOTIONS,ONE_SHOT} from './rowanMotionSpec.js';
import {createFootPlacement} from './rowanFootPlacement.js';
import {applyRowanPBR} from '../environment/pbr-library.js';
import {poseFor} from '../valley-world-life.js';
import {disposeHouse} from '../valley-house-render.js';
const V20_URLS=[new URL('../../character-lab/rowan-v20-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v20-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v20-lod2.glb',import.meta.url).href];
const V15_FALLBACK=new URL('../../character-lab/rowan-v15-lod2.glb',import.meta.url).href;
const production=import.meta.env?.PROD===true;
const historicPath='../../character-lab/';
const historic=(v,l)=>new URL(/* @vite-ignore */ historicPath+'rowan-v'+v+'-lod'+l+'.glb',import.meta.url).href;
const MODEL_URL=new URL('../../character-lab/rowan-v6.glb',import.meta.url).href;
const V5_URL=new URL('../../character-lab/rowan-v5.glb',import.meta.url).href;
const V4_URL=new URL('../../character-lab/rowan.glb',import.meta.url).href;
export function rowanClip({moving=false,run=false,jump=0,greeting=false,pose='idle'}={}){return greeting?'Wave':jump>0?'Jump':pose==='sit'?'Sit':pose==='sleep'?'Sleep':pose==='use'?'Interact':moving?(run?'Run':'Walk'):'Idle'}
export function rowanAvatar(makeFallback,{load=loadRowan,lod=0,legacy=false,version=20,appearance={}}={}){
 const root=new T.Group();root.userData.style='rowan';root.userData.rig='loading-rowan';
 const fallback=makeFallback();root.add(fallback.root);let model=null,mixer=null,active=null,actions=new Map(),lastState=null,clock=0,head=null,headBase=null,gaze=0,hands=null,reach=null,footPlacement=null,gaitOverlay=null,advanced=false,turnError=0;const motionState=createMotionState(),expressions=[],faceMotion=createRowanFaceMotion();
 const required=['Idle','Walk','Run','Wave','Jump','Sit','Interact','Sleep'];
 async function validated(url,version){const g=await load(url);let skin=false;const morphs=new Set();g.scene.traverse(o=>{if(o.isSkinnedMesh)skin=true;for(const k of Object.keys(o.morphTargetDictionary||{}))morphs.add(k)});if(!skin||(/^rowan-v(15|20)-/.test(version)&&Object.keys(MOTIONS).some(n=>!g.animations.some(c=>c.name===n)))||(/^rowan-v(14|15|20)-/.test(version)&&!hasWardrobeModules(g.scene))||(/^rowan-v(12|13|14|15|20)-/.test(version)&&FACE_CHANNELS.some(k=>!morphs.has(k)))||required.some(n=>!g.animations.some(c=>c.name===n))){disposeHouse(g.scene);invalidateRowanBytes(url);throw Error('Rowan GLB: missing rig or clips')}return {g,version}}
 const level=[0,1,2].includes(lod)?lod:0,archived=production?[[V15_FALLBACK,'rowan-v15-lod2']]:Array.from({length:Math.min(version,15)-10},(_,i)=>Math.min(version,15)-i).map(v=>[historic(v,level),'rowan-v'+v+'-lod'+level]);
 const candidates=[...(legacy?[]:[...(version===20?[[V20_URLS[level],'rowan-v20-lod'+level]]:[]),...archived]),[MODEL_URL,'rowan-v6'],[V5_URL,'rowan-v5'],[V4_URL,'rowan-v4']];const loadStarted=performance.now();

 const ready=candidates.reduce((chain,[url,version])=>chain.catch(e=>{if(root.userData.disposed)throw e;return validated(url,version)}),Promise.reject(Error('load Rowan'))).then(({g,version})=>{
  if(root.userData.disposed){disposeHouse(g.scene);return false}
  root.userData.morphPrune=pruneEmptyRowanMorphs(g.scene,{verifiedModel:version.startsWith('rowan-v20-')});const clips=new Map(g.animations.map(c=>[c.name,c]));let skin=false;
  g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}if(o.isSkinnedMesh)skin=true;if(o.morphTargetDictionary&&o.morphTargetInfluences)expressions.push(o)});
  if(!skin||required.some(n=>!clips.has(n))){disposeHouse(g.scene);throw Error('Rowan GLB: missing rig or clips')}
  model=g.scene;head=model.getObjectByName('Head');headBase=head?.quaternion.clone();root.add(model);if(/^rowan-v(13|14|15|20)-/.test(version)){root.userData.hairStyle=applyRowanAppearance(model,appearance);hands=createRowanHands(model);reach=createRowanReach(model,hands);root.userData.handAnchors=Object.keys(hands.anchors)}if(/^rowan-v(14|15|20)-/.test(version))root.userData.wardrobe=applyRowanWardrobe(model,appearance);advanced=/^rowan-v(15|20)-/.test(version);if(advanced){root.userData.rowanBuild=applyRowanBodyFit(model,appearance.build);root.userData.rowanEyes=appearance.eyes||'brown';root.userData.rowanFace=applyRowanFaceFit(model,appearance.face);root.userData.faceDetail90={noseVertices:applyNoseDetail(model),...applyFaceSurfaces(model,appearance,level)};footPlacement=createFootPlacement(model);gaitOverlay=createGaitOverlay95(model);root.userData.pbrVersion=16;root.userData.pbrMaterials=applyRowanPBR(model,level===2?'low':level===1?'medium':'high');root.userData.hairDetail91=applyHair91(model,level);root.userData.skinDetail92=applySkin92(model,level);root.userData.clothDetail93=applyCloth93(model,level);root.userData.nailDetail94=applyNails94(model,appearance.skin);root.userData.lightDetail96=applyCharacterLight96(model)}fallback.root.visible=false;disposeHouse(fallback.root);
  mixer=new T.AnimationMixer(model);for(const [name,clip] of clips)actions.set(name,mixer.clipAction(clip));
  Object.assign(root.userData,{modelLoadMs:Math.round(performance.now()-loadStarted),characterFallback:version.startsWith('rowan-v20')?false:!legacy,rig:'glb-skinned',characterOrigin:version,characterTriangles:(()=>{let n=0;model.traverse(o=>{if(o.isMesh&&o.visible)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return Math.round(n)})(),continuousWardrobe:/^rowan-v(14|15|20)-/.test(version),animationClips:[...clips.keys()]});
  if(lastState)update(...lastState);else activate('Idle');
  return true;
 }).catch(e=>{if(!root.userData.disposed){root.userData.rig=fallback.root.userData.rig||'fallback';root.userData.characterOrigin='rowan-fallback';root.userData.characterError=String(e.message||e);console.warn('Rowan load failed',e)}return false});
 function activate(name){
  if(name===active)return;const next=actions.get(name);if(!next)return;
  const previous=actions.get(active),t=transition95(active,name,previous?.time||0,previous?.getClip().duration||1,next.getClip().duration);
  previous?.fadeOut(t.duration);next.reset().setEffectiveTimeScale(name==='Jump'?next.getClip().duration/.65:1).setEffectiveWeight(1).fadeIn(t.duration);
  if(t.sync)next.time=t.time;
  if(name==='Jump'||(advanced&&ONE_SHOT.has(name))){next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true}else{next.setLoop(T.LoopRepeat,Infinity);next.clampWhenFinished=false}
  next.play();root.userData.gaitTransition95={from:active||'',to:name,phase:t.phase,synced:t.sync,duration:t.duration};active=name;
 }
 function update(state,dx,dz,moving,dt,action=null,motion={}){
  if(root.userData.disposed)return;lastState=[state,dx,dz,moving,dt,action,motion];dt=Math.max(0,Math.min(.1,Number(dt)||0));root.position.set(state.x,state.height+.008,state.z);
  turnError=0;if(moving&&Math.hypot(dx,dz)>.001){const target=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(target-root.rotation.y),Math.cos(target-root.rotation.y));turnError=delta;root.rotation.y+=delta*(1-Math.exp(-dt*14))}
  if(!model){fallback.update({x:0,z:0,height:0},0,0,moving,dt,action,motion);fallback.root.rotation.y=0;return}
  const pose=motion.driving?'sit':motion.actionPose||poseFor(action),jump=Math.max(0,Number(motion.jump)||0);const m=advanced?motionState.update(dt,{...motion,moving,jump,pose,turn:turnError,work:!!action&&/arbeit|kochen|wäsche/i.test(action)}):null;activate(m?.clip||rowanClip({moving,run:motion.run,jump,greeting:motion.greeting,pose}));if(m){actions.get(active)?.setEffectiveTimeScale(m.rate);root.userData.motionState=m.clip;root.userData.motionRate=m.rate;}hands?.restore();reach?.restore();footPlacement?.restore();gaitOverlay?.restore();if(head&&headBase)head.quaternion.copy(headBase);mixer.update(dt);if(m&&active==='Jump'&&Number.isFinite(motion.jumpPhase)){const a=actions.get(active);a.time=Math.max(0,Math.min(a.getClip().duration,motion.jumpPhase*a.getClip().duration));mixer.update(0)}const handPose=motion.handPose||(motion.driving?'wheel':motion.greeting?'wave':pose==='use'?'grip':'relaxed');if(hands){root.userData.handPose=handPose;root.userData.handDetail94=hands.apply(dt,{pose:handPose,rightOnly:!!motion.greeting});}if(head&&headBase)headBase.copy(head.quaternion);const facial=faceMotion.update(dt,motion);applyRowanFace(expressions,facial.channels);root.userData.facialSpeechMode=facial.speechMode;root.userData.faceChannels=facial.channels;
  model.rotation.x=m?-Math.PI/2*m.sleep:pose==='sleep'?-Math.PI/2:0;model.position.y=m?jump+.22*m.sleep-.32*m.sit:pose==='sleep'?.22:pose==='sit'?-.32:jump;if(gaitOverlay&&m)root.userData.gaitDetail95=gaitOverlay.apply(dt,{speed:m.speed,turn:m.turn,clip:m.clip});if(m){const a=actions.get(active);const phase=a?.time/a?.getClip().duration||0;root.userData.footPlacement=footPlacement.apply({dt,ground:motion.ground,phase,clip:m.clip,gaze:Number(motion.gaze)||0,turn:m.turn})}
  if(head)head.rotateY(facial.headYaw);if(reach){const r=reach.apply(motion.handTargets);root.userData.handReach=r}
 }
 root.userData.disposeRig=()=>{mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model);const skeletons=new Set();model?.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});for(const s of skeletons)s.dispose()};
 return {root,ready,update};
}
