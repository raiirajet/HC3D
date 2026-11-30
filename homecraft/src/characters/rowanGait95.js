// RC95 runtime locomotion refinement. Visual only: the gameplay root remains authoritative.
import * as T from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(x,d=0)=>Number.isFinite(x)?x:d;
const gait=n=>n==='Walk'||n==='Run',grounded=n=>gait(n)||['Idle','Start','Stop','Turn','Land'].includes(n);
export function transition95(from,to,time=0,oldDuration=1,newDuration=1){
 const sync=gait(from)&&gait(to);
 const phase=sync&&oldDuration>0?((time/oldDuration)%1+1)%1:0;
 const duration=to==='Jump'?.08:from==='Jump'?.12:sync?.20:to==='Start'||to==='Stop'?.14:to==='Turn'?.16:.22;
 return {sync,phase,time:phase*Math.max(0,finite(newDuration)),duration};
}
export function gaitContact95(phase,side,clip){
 const p=((finite(phase)+(side==='R'?.5:0))%1+1)%1,stance=clip==='Run'?.48:.62;
 const ramp=clip==='Run'?.075:.10;
 return clamp(Math.min(p/ramp,(stance-p)/ramp),0,1);
}
export function createGaitDynamics95(){
 let speed=0,accel=0,lean=0,bank=0;
 return {update(dt,{speed:target=0,turn=0,clip='Idle'}={}){
  dt=clamp(finite(dt),0,.1);if(!dt)return {speed,accel,lean,bank};
  target=clamp(finite(target),0,6);const previous=speed;
  speed+=(target-speed)*(1-Math.exp(-dt*10));
  const active=grounded(clip),a=active?clamp((speed-previous)/dt,-8,8):0;
  accel+=(a-accel)*(1-Math.exp(-dt*9));
  const l=active?clamp(speed*.012+accel*.009,-.075,.115):0;
  const b=active?clamp(finite(turn)*speed*.028,-.105,.105):0;
  lean+=(l-lean)*(1-Math.exp(-dt*9));bank+=(b-bank)*(1-Math.exp(-dt*10));
  return {speed,accel,lean,bank};
 }};
}
export function createGaitOverlay95(model){
 const hips=model.getObjectByName('Hips'),chest=model.getObjectByName('Chest'),head=model.getObjectByName('Head');
 const joints=[hips,chest,head].filter(Boolean),base=joints.map(b=>b.quaternion.clone()),dynamics=createGaitDynamics95();
 let applied=false;
 return {restore(){if(applied)joints.forEach((b,i)=>b.quaternion.copy(base[i]));applied=false},
 apply(dt,input={}){
  const d=dynamics.update(dt,input);joints.forEach((b,i)=>base[i].copy(b.quaternion));applied=true;
  if(hips){hips.rotateX(d.lean*.42);hips.rotateZ(-d.bank*.50)}
  if(chest){chest.rotateX(d.lean*.58);chest.rotateZ(-d.bank*.50)}
  if(head){head.rotateX(-d.lean*.65);head.rotateZ(d.bank*.60)}
  return d;
 }};
}
