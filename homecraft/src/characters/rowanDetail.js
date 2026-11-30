import * as T from 'three';
import {digitAngles94} from './rowanHand94.js';
export const HAIR_STYLES=['short','long','bun','wavy'];
const aliases={ponytail:'bun',braid:'bun',bob:'long',fringe:'short',sidepart:'short',spiky:'short'};
export function resolveHairStyle(s){return s==='bald'?'bald':HAIR_STYLES.includes(s)?s:aliases[s]||'short'}
export const ROWAN_EYES=Object.freeze({brown:'#65462f',blue:'#537c99',green:'#657b58',grey:'#788389'});
export function applyRowanAppearance(model,{hairStyle='short',skin='#d9a076',hair='#332924',eyes='brown'}={}){
 const selected=resolveHairStyle(hairStyle),skinColor=new T.Color(skin),hairColor=new T.Color(hair);
 model.traverse(o=>{if(!o.isMesh||!o.material)return;const m=o.material,name=m.name||'',match=/^V13 hair (short|long|bun|wavy)( highlight)?$/.exec(name);
  if(match){o.visible=match[1]===selected;o.userData.hairVisible=o.visible;m.color.copy(hairColor);if(match[2])m.color.lerp(new T.Color(0xffffff),.035)}
  else if(['Rowan V11 continuous skin','Skin','V12 eyelid skin','V12 ear cartilage'].includes(name))m.color.copy(skinColor);
  else if(name==='V12 concha')m.color.copy(skinColor).lerp(new T.Color(0xb06b60),.22);
  else if(name==='V12 eyebrow')m.color.copy(hairColor).multiplyScalar(.8);
  else if(name==='Iris')m.color.set(ROWAN_EYES[eyes]||ROWAN_EYES.brown);
 });
 return selected;
}
export function handPoseAngles(pose,i,mid=false){return digitAngles94(pose,i,mid,'R')}
export function createRowanHands(model){
 const digits=[],anchors={};for(const side of ['L','R']){
  const hand=model.getObjectByName(side+'Hand');if(!hand)continue;
  for(let i=0;i<5;i++)for(const mid of [false,true]){const b=model.getObjectByName(side+'Finger'+i+(mid?'Mid':''));if(b)digits.push({b,i,mid,side,base:b.quaternion.clone(),bind:b.quaternion.clone()})}
  const anchor=new T.Group();anchor.name=side+'GripAnchor';anchor.position.set(side==='L'?.012:-.012,-.065,.032);hand.add(anchor);anchors[side]=anchor;
 }
 const targets=new Map(digits.map(d=>[d.b,d.base.clone()]));
 return {anchors,restore(){for(const d of digits)d.b.quaternion.copy(d.base)},apply(dt,{pose='relaxed',rightOnly=false}={}){
  const alpha=1-Math.exp(-Math.max(0,Math.min(.1,dt))*18);let maxError=0;
  for(const d of digits){d.base.copy(d.b.quaternion);const use=rightOnly&&d.side==='L'?'relaxed':pose;const [x,y,z]=digitAngles94(use,d.i,d.mid,d.side);const q=d.bind.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));const target=targets.get(d.b);target.slerp(q,alpha);d.b.quaternion.copy(target);maxError=Math.max(maxError,target.angleTo(q))}
  return {joints:digits.length,error:maxError,settled:maxError<.035};
 }};
}
