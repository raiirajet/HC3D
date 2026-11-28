import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {poseFor} from '../valley-world-life.js';
import {disposeHouse} from '../valley-house-render.js';
const V11_URLS=[new URL('../../character-lab/rowan-v11-lod0.glb',import.meta.url).href,new URL('../../character-lab/rowan-v11-lod1.glb',import.meta.url).href,new URL('../../character-lab/rowan-v11-lod2.glb',import.meta.url).href];
const MODEL_URL=new URL('../../character-lab/rowan-v6.glb',import.meta.url).href;
const V5_URL=new URL('../../character-lab/rowan-v5.glb',import.meta.url).href;
const V4_URL=new URL('../../character-lab/rowan.glb',import.meta.url).href;
export function rowanClip({moving=false,run=false,jump=0,greeting=false,pose='idle'}={}){return greeting?'Wave':jump>0?'Jump':pose==='sit'?'Sit':pose==='sleep'?'Sleep':pose==='use'?'Interact':moving?(run?'Run':'Walk'):'Idle'}
export function rowanAvatar(makeFallback,{load=url=>new GLTFLoader().loadAsync(url),lod=0,legacy=false}={}){
 const root=new T.Group();root.userData.style='rowan';root.userData.rig='loading-rowan';
 const fallback=makeFallback();root.add(fallback.root);let model=null,mixer=null,active=null,actions=new Map(),lastState=null,clock=0,head=null,headBase=null,gaze=0,smile=0,jaw=0;const expressions=[];
 const required=['Idle','Walk','Run','Wave','Jump','Sit','Interact','Sleep'];
 async function validated(url,version){const g=await load(url);let skin=false;g.scene.traverse(o=>{if(o.isSkinnedMesh)skin=true});if(!skin||required.some(n=>!g.animations.some(c=>c.name===n))){disposeHouse(g.scene);throw Error('Rowan GLB: missing rig or clips')}return {g,version}}
 const level=[0,1,2].includes(lod)?lod:0;const candidates=[...(legacy?[]:[[V11_URLS[level],'rowan-v11-lod'+level]]),[MODEL_URL,'rowan-v6'],[V5_URL,'rowan-v5'],[V4_URL,'rowan-v4']];
 const ready=candidates.reduce((chain,[url,version])=>chain.catch(e=>{if(root.userData.disposed)throw e;return validated(url,version)}),Promise.reject(Error('load Rowan'))).then(({g,version})=>{
  if(root.userData.disposed){disposeHouse(g.scene);return false}
  const clips=new Map(g.animations.map(c=>[c.name,c]));let skin=false;
  g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}if(o.isSkinnedMesh)skin=true;if(o.morphTargetDictionary&&o.morphTargetInfluences)expressions.push(o)});
  if(!skin||required.some(n=>!clips.has(n))){disposeHouse(g.scene);throw Error('Rowan GLB: missing rig or clips')}
  model=g.scene;head=model.getObjectByName('Head');headBase=head?.quaternion.clone();root.add(model);fallback.root.visible=false;disposeHouse(fallback.root);
  mixer=new T.AnimationMixer(model);for(const [name,clip] of clips)actions.set(name,mixer.clipAction(clip));
  Object.assign(root.userData,{rig:'glb-skinned',characterOrigin:version,characterTriangles:(()=>{let n=0;model.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return Math.round(n)})(),continuousWardrobe:false,animationClips:[...clips.keys()]});
  if(lastState)update(...lastState);else activate('Idle');
  return true;
 }).catch(e=>{if(!root.userData.disposed){root.userData.rig=fallback.root.userData.rig||'fallback';root.userData.characterOrigin='rowan-fallback';root.userData.characterError=String(e.message||e);console.warn('Rowan load failed',e)}return false});
 function activate(name){if(name===active)return;const next=actions.get(name);if(!next)return;const previous=actions.get(active),duration=name==='Jump'?.08:active==='Jump'?.12:.22;previous?.fadeOut(duration);next.reset().setEffectiveTimeScale(name==='Jump'?next.getClip().duration/.65:1).setEffectiveWeight(1).fadeIn(duration);if(name==='Jump'){next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true}next.play();active=name}
 function update(state,dx,dz,moving,dt,action=null,motion={}){
  if(root.userData.disposed)return;lastState=[state,dx,dz,moving,dt,action,motion];dt=Math.max(0,Math.min(.1,Number(dt)||0));root.position.set(state.x,state.height+.008,state.z);
  if(moving&&Math.hypot(dx,dz)>.001){const target=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(target-root.rotation.y),Math.cos(target-root.rotation.y));root.rotation.y+=delta*(1-Math.exp(-dt*14))}
  if(!model){fallback.update({x:0,z:0,height:0},0,0,moving,dt,action,motion);fallback.root.rotation.y=0;return}
  const pose=poseFor(action),jump=Math.max(0,Number(motion.jump)||0);activate(rowanClip({moving,run:motion.run,jump,greeting:motion.greeting,pose}));if(head&&headBase)head.quaternion.copy(headBase);mixer.update(dt);if(head&&headBase)headBase.copy(head.quaternion);clock+=dt;const blend=1-Math.exp(-dt*12),blink=Math.max(0,1-Math.abs((clock%4.3)-2.8)/.115),speaking=!!motion.speaking;smile+=((motion.greeting?.45:.10)-smile)*blend;jaw+=((speaking?.15+.65*Math.abs(Math.sin(clock*12)):0)-jaw)*blend;for(const mesh of expressions){for(const [name,value] of Object.entries({Blink:blink,Smile:smile,JawOpen:jaw})){const idx=mesh.morphTargetDictionary[name];if(idx!==undefined)mesh.morphTargetInfluences[idx]=value}}
  model.rotation.x=pose==='sleep'?-Math.PI/2:0;model.position.y=pose==='sleep'?.22:pose==='sit'?-.32:jump;
  gaze+=(T.MathUtils.clamp(Number(motion.gaze)||0,-.3,.3)-gaze)*(1-Math.exp(-dt*10));if(head)head.rotateY(gaze);
 }
 root.userData.disposeRig=()=>{mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model);const skeletons=new Set();model?.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton)});for(const s of skeletons)s.dispose()};
 return {root,ready,update};
}
