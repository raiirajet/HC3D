// Expression state is absolute, never incrementally applied to a previous head/eye rotation.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0));
export const FACE_CHANNELS=['Blink_L','Blink_R','Smile','Frown','JawOpen','BrowUp','BrowDown','LookLeft','LookRight','LookUp','LookDown'];
export function createRowanFaceMotion(){
 let time=0,headYaw=0,eyesX=0,eyesY=0,smile=0,frown=0,jaw=0,browUp=0,browDown=0;
 return {update(dt,motion={}){
  dt=clamp(dt,0,.1);time+=dt;const blend=1-Math.exp(-dt*12),gaze=clamp(Number(motion.gaze),-.45,.45),pitch=clamp(Number(motion.gazePitch),-.18,.18),targetHead=clamp(gaze*.65,-.30,.30);
  headYaw+=(targetHead-headYaw)*blend;eyesX+=(clamp((gaze-headYaw)/.16,-1,1)-eyesX)*blend;eyesY+=(clamp(pitch/.18,-1,1)-eyesY)*blend;
  const blink=Math.max(0,1-Math.abs((time%4.3)-2.8)/.115),mode=motion.expression||'neutral';
  smile+=(clamp(mode==='smile'?1:mode==='frown'?0:motion.greeting?.45:.08)-smile)*blend;
  frown+=((mode==='frown'?.85:0)-frown)*blend;
  jaw+=((mode==='talk'||motion.speaking?.15+.60*Math.abs(Math.sin(time*12)):0)-jaw)*blend;
  browUp+=((mode==='surprise'?.75:motion.greeting?.22:0)-browUp)*blend;browDown+=((mode==='frown'?.65:0)-browDown)*blend;
  const left=motion.blinkLeft===undefined?(mode==='blink'?1:blink):clamp(Number(motion.blinkLeft)),right=motion.blinkRight===undefined?(mode==='blink'?1:blink):clamp(Number(motion.blinkRight));
  return {headYaw,channels:{Blink_L:left,Blink_R:right,Blink:Math.max(left,right),Smile:smile,Frown:frown,JawOpen:jaw,BrowUp:browUp,BrowDown:browDown,LookLeft:Math.max(0,-eyesX),LookRight:Math.max(0,eyesX),LookUp:Math.max(0,eyesY),LookDown:Math.max(0,-eyesY)},speechMode:motion.speaking||mode==='talk'?'approximate':'none'};
 }};
}
export function applyRowanFace(meshes,channels){for(const mesh of meshes)for(const [name,value] of Object.entries(channels)){const idx=mesh.morphTargetDictionary?.[name];if(idx!==undefined&&mesh.morphTargetInfluences)mesh.morphTargetInfluences[idx]=clamp(value)}}
