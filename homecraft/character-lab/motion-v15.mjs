// Original keyframes; no external motion capture. Rotation convention matches V14 skeleton.
import {MOTIONS,clamp} from '../src/characters/rowanMotionSpec.js';
const pi=Math.PI,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
function curve(keys,u){let i=0;while(i<keys.length-2&&u>keys[i+1][0])i++;const a=keys[i],b=keys[i+1];return mix(a[1],b[1],smooth((u-a[0])/(b[0]-a[0])))}
const walkThigh=[[0,-.53],[.15,-.25],[.38,.40],[.58,.53],[.76,-.35],[1,-.53]],walkKnee=[[0,.13],[.13,.30],[.38,.10],[.58,.36],[.76,1.04],[1,.13]],runThigh=[[0,-.76],[.18,-.18],[.42,.72],[.63,.36],[.82,-.90],[1,-.76]],runKnee=[[0,.32],[.16,.59],[.40,.20],[.61,1.48],[.82,1.02],[1,.32]];
export function motionPose(name,bone,u){
 const s=bone[0]==='L'?-1:1,part=/^[LR](Arm|Forearm|Hand|Thigh|Shin|Foot|Finger.*)$/.test(bone)?bone.slice(1):bone,p=(u+(s===1?.5:0))%1,a=u*2*pi;
 const gait=(run)=>{const v=Math.cos(p*2*pi),t=curve(run?runThigh:walkThigh,p),k=curve(run?runKnee:walkKnee,p);if(part==='Thigh')return [t,0,s*.035];if(part==='Shin')return [k,0,0];if(part==='Foot')return [-.30*t-.58*k,0,0];if(part==='Arm')return [v*(run?.62:.36),0,s*.06];if(part==='Forearm')return [-(run?.88:.25)-Math.max(0,v)*.16,0,0];if(bone==='Hips')return [run?.08:.025,-.07*Math.sin(a),.035*Math.sin(a)];if(bone==='Chest')return [run?.12:.025,.08*Math.sin(a),-.024*Math.sin(a)];if(bone==='Head')return [run?-.08:-.02,-.025*Math.sin(a),.012*Math.sin(a)];return [0,0,0]};
 const idle=()=>bone==='Chest'?[.012*Math.sin(a),.012*Math.sin(a),.018*Math.sin(a)]:bone==='Hips'?[0,.015*Math.sin(a),-.018*Math.sin(a)]:part==='Forearm'?[-.15,0,0]:part==='Arm'?[-.025,0,s*.055]:[0,0,0];
 if(name==='Idle')return idle();if(name==='Walk'||name==='Run')return gait(name==='Run');
 if(name==='Start'||name==='Stop')return idle().map((v,k)=>mix(v,gait(false)[k],name==='Start'?smooth(u):1-smooth(u)));
 if(name==='Turn'){if(bone==='Chest')return [.02,.20*Math.sin(pi*u),0];if(bone==='Hips')return [0,.12*Math.sin(pi*u),0];if(part==='Thigh')return [-.13*Math.sin(pi*u),s*.12*Math.sin(pi*u),0];if(part==='Shin')return [.26*Math.sin(pi*u),0,0];return idle()}
 if(name==='Jump'||name==='Land'){
  const t=name==='Jump'?curve([[0,.18],[.16,.54],[.36,.24],[.60,.64],[.85,.44],[1,.15]],u):curve([[0,.15],[.34,.72],[.60,.48],[1,0]],u);
  if(part==='Thigh')return [-t*.76,0,s*.055];if(part==='Shin')return [t*1.48,0,0];if(part==='Foot')return [-t*.55,0,0];if(part==='Arm')return [-t*.65,0,s*.19*t];if(part==='Forearm')return [-.20-t*.65,0,0];if(bone==='Chest')return [t*.23,0,0];return [0,0,0];
 }
 if(name==='Sit'||name==='StandUp'||name==='Drive'){
  const t=name==='Drive'?1:name==='Sit'?smooth(u):1-smooth(u);
  if(part==='Thigh')return [-1.54*t,0,s*.08*t];if(part==='Shin')return [1.55*t,0,0];if(part==='Foot')return [-.08*t,0,0];if(part==='Arm')return [-(name==='Drive'?1.1:.20)*t,0,s*.09];if(part==='Forearm')return [-(name==='Drive'?.90:.46)*t,0,0];if(bone==='Chest')return [.06*t,0,0];return [0,0,0];
 }
 if(name==='Sleep')return bone==='Chest'?[.008*Math.sin(a),0,0]:part==='Arm'?[-.08,0,s*.12]:part==='Forearm'?[-.20,0,0]:[0,0,0];
 if(name==='Wave'){const h=Math.sin(pi*u);if(s===1){if(part==='Arm')return [-.68*h,0,1.55*h];if(part==='Forearm')return [-.92*h,.16*Math.sin(a*3)*h,0];if(part==='Hand')return [0,0,.25*Math.sin(a*4)*h]}return idle()}
 if(name==='Door'||name==='Interact'||name==='Work'){const h=name==='Door'?Math.sin(pi*u):.75+.12*Math.sin(a);if(bone==='Chest')return [.06*h,.08*h,0];if(part==='Arm')return [-(name==='Work'?.92:.72)*h,0,s*.10];if(part==='Forearm')return [-.84*h,0,0];if(part==='Hand')return [-.12*h,0,0];return idle()}
 return [0,0,0];
}
export function hipsOffset(name,u){const a=u*2*pi;if(name==='Walk')return [.018*Math.sin(a),-.025+.018*Math.cos(a*2),0];if(name==='Run')return [.022*Math.sin(a),-.025+.035*Math.cos(a*2),0];if(name==='Land')return [0,-.095*Math.sin(pi*u),0];if(name==='Idle')return [.008*Math.sin(a),.004*Math.sin(a),0];return [0,0,0]}
export const motionNames=Object.keys(MOTIONS);
