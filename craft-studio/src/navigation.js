import * as T from 'three';
const AXIS=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)];
export const FOV=42;
export function cameraMotion(camera,target,translation,rotation,sensitivity=1){
 const distance=Math.max(.04,camera.position.distanceTo(target));
 const scale=Math.max(.04,camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:distance)*.025*sensitivity;
 const delta=new T.Vector3(...translation).multiplyScalar(scale).applyQuaternion(camera.quaternion);
 camera.position.add(delta);
 for(let i=0;i<3;i++)if(rotation[i])camera.quaternion.multiply(new T.Quaternion().setFromAxisAngle(AXIS[i],rotation[i]*.045*sensitivity));
 camera.quaternion.normalize();
 target.copy(camera.position).add(new T.Vector3(0,0,-distance).applyQuaternion(camera.quaternion));
 camera.up.set(0,1,0).applyQuaternion(camera.quaternion);
 camera.updateMatrixWorld(true);
}
export function setOrthoFrustum(camera,aspect,height){const h=Math.max(.0001,height)/2;camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix()}
export function viewHeight(camera,target){return camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:2*camera.position.distanceTo(target)*Math.tan(T.MathUtils.degToRad(FOV/2))}
export function transferCamera(from,to,target,aspect){
 const h=viewHeight(from,target),dir=from.position.clone().sub(target).normalize();
 to.position.copy(from.position);to.quaternion.copy(from.quaternion);to.up.copy(from.up);
 if(to.isOrthographicCamera){to.zoom=1;setOrthoFrustum(to,aspect,h)}else{to.aspect=aspect;to.position.copy(target).addScaledVector(dir,h/(2*Math.tan(T.MathUtils.degToRad(FOV/2))));to.updateProjectionMatrix()}
 to.updateMatrixWorld(true);
}
