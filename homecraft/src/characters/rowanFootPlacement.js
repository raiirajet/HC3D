import * as T from 'three';
import {clamp} from './rowanMotionSpec.js';
import {gaitContact95} from './rowanGait95.js';
// Bounded ankle placement. No movement of the gameplay root or collision shape.
export function createFootPlacement(model){
 const hips=model.getObjectByName('Hips'),chest=model.getObjectByName('Chest'),legs=['L','R'].map(side=>({side,upper:model.getObjectByName(side+'Thigh'),lower:model.getObjectByName(side+'Shin'),foot:model.getObjectByName(side+'Foot'),lock:null})).filter(l=>l.upper&&l.lower&&l.foot);
 const joints=[chest,...legs.flatMap(l=>[l.upper,l.lower,l.foot])].filter(Boolean),base=joints.map(b=>b.quaternion.clone()),hipBase=hips?.position.clone();
 let pelvis=0;
 function rotateToward(b,from,to,w){if(from.lengthSq()<1e-10||to.lengthSq()<1e-10)return;const delta=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),world=b.getWorldQuaternion(new T.Quaternion()),parent=b.parent.getWorldQuaternion(new T.Quaternion()),target=parent.invert().multiply(delta.multiply(world));b.quaternion.slerp(target,w);b.updateMatrixWorld(true)}
 function solve(l,target,w){
  const a=l.upper.getWorldPosition(new T.Vector3()),b=l.lower.getWorldPosition(new T.Vector3()),c=l.foot.getWorldPosition(new T.Vector3()),L=a.distanceTo(b),M=b.distanceTo(c),d=target.clone().sub(a),len=clamp(d.length(),.08,L+M-.003),dir=d.normalize();
  const knee=b.clone().sub(a),pole=knee.addScaledVector(dir,-knee.dot(dir));if(pole.lengthSq()<1e-6){pole.set(0,0,1).applyQuaternion(model.getWorldQuaternion(new T.Quaternion()));pole.addScaledVector(dir,-pole.dot(dir))}pole.normalize();
  const along=(L*L-M*M+len*len)/(2*len),desired=a.clone().addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-along*along)));
  rotateToward(l.upper,b.clone().sub(a),desired.sub(a),w);const newB=l.lower.getWorldPosition(new T.Vector3()),newC=l.foot.getWorldPosition(new T.Vector3());rotateToward(l.lower,newC.sub(newB),target.clone().sub(newB),w);
 }
 return {restore(){joints.forEach((b,i)=>b.quaternion.copy(base[i]));if(hips&&hipBase)hips.position.copy(hipBase)},apply({dt,ground,phase=0,clip='Idle',gaze=0,turn=0}){
  joints.forEach((b,i)=>base[i].copy(b.quaternion));if(hips&&hipBase)hipBase.copy(hips.position);
  if(chest){chest.rotateY(clamp(gaze*.30,-.18,.18));chest.rotateZ(clamp(turn*.06,-.06,.06))}
  const walking=clip==='Walk'||clip==='Run',standing=clip==='Idle'||clip==='Stop'||clip==='Land';
  if(!hips||(!walking&&!standing)){for(const l of legs)l.lock=null;pelvis=0;return {contacts:0,pelvis:0}}
  model.updateWorldMatrix(true,true);let contacts=0,corrections=[];
  for(const l of legs){const w=standing?1:gaitContact95(phase,l.side,clip),p=l.foot.getWorldPosition(new T.Vector3());if(w<.05){l.lock=null;continue}let y=typeof ground==='function'?ground(p.x,p.z):p.y-.104;if(!Number.isFinite(y)){l.lock=null;continue}
   // Keep the lock only while reachable. Feet never drag the world root.
   if(!l.lock||l.lock.distanceTo(p)>.22)l.lock=new T.Vector3(p.x,y+.104,p.z);
   const target=l.lock.clone(),delta=target.clone().sub(p);if(delta.length()>.17)delta.setLength(.17);target.copy(p).add(delta);corrections.push({l,target,w,dy:delta.y});contacts++;
  }
  const desired=corrections.length?clamp(Math.min(0,...corrections.map(c=>c.dy)),-.065,0):0;pelvis+=(desired-pelvis)*(1-Math.exp(-Math.max(0,dt)*12));hips.position.y+=pelvis;model.updateWorldMatrix(true,true);
  for(const c of corrections)solve(c.l,c.target,c.w*.75);
  return {contacts,pelvis};
 }};
}
