import * as T from 'three';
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
export function handPoseAngles(pose,i,mid=false){
 const thumb=i===4,scale=thumb?.68:1,amount={open:0,relaxed:.24,fist:1,grip:.78,wave:.06}[pose]??.24;
 return [amount*(mid?1.16:1.05)*scale,thumb&&!mid?amount*.28:0,(!mid&&pose==='open'&&!thumb?(i-1.5)*.035:0)];
}
export function createRowanHands(model){
 const digits=[],anchors={};for(const side of ['L','R']){
  const hand=model.getObjectByName(side+'Hand');if(!hand)continue;
  for(let i=0;i<5;i++)for(const mid of [false,true]){const b=model.getObjectByName(side+'Finger'+i+(mid?'Mid':''));if(b)digits.push({b,i,mid,side,base:b.quaternion.clone()})}
  const anchor=new T.Group();anchor.name=side+'GripAnchor';anchor.position.set(side==='L'?.012:-.012,-.065,.032);hand.add(anchor);anchors[side]=anchor;
 }
 const targets=new Map(digits.map(d=>[d.b,d.base.clone()]));
 return {anchors,restore(){for(const d of digits)d.b.quaternion.copy(d.base)},apply(dt,{pose='relaxed',rightOnly=false}={}){
  const alpha=1-Math.exp(-Math.max(0,dt)*18);
  for(const d of digits){d.base.copy(d.b.quaternion);const use=rightOnly&&d.side==='L'?'relaxed':pose;const [x,y,z]=handPoseAngles(use,d.i,d.mid);const q=new T.Quaternion().setFromEuler(new T.Euler(x,y*d.side.length,z*(d.side==='L'?-1:1)));const target=targets.get(d.b);target.slerp(q,alpha);d.b.quaternion.copy(target)}
 }};
}
