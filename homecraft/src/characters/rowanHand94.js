import * as T from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const profiles=Object.freeze({
 open:[.02,.025,.025,.035,.06],relaxed:[.18,.22,.29,.36,.20],fist:[.93,1.04,1.12,1.15,.68],
 grip:[.66,.80,.89,.96,.53],wave:[.045,.065,.085,.13,.23],
 pinch:[.63,.24,.33,.42,.76],point:[.05,.99,1.04,1.08,.53],wheel:[.71,.82,.91,.94,.42]
});
export const HAND_POSES94=Object.freeze(Object.keys(profiles));
// Two existing joints per digit. Thumb opposition and finger splay mirror left/right.
export function digitAngles94(pose,i,mid=false,side='R'){
 const amount=(profiles[pose]||profiles.relaxed)[i]??0,thumb=i===4,sign=side==='L'?1:-1;
 if(thumb)return [amount*(mid?.90:.82),mid?0:sign*amount*.38,mid?0:-sign*(.10+amount*.23)];
 const spread=pose==='open'?.065:pose==='wave'?.046:pose==='point'?.015:.012;
 return [amount*(mid?1.06:1),0,mid?0:sign*(i-1.5)*spread];
}
// Preserve the authored, skinned nail topology and assign subtle tip tint per
// distal bone, avoiding any change to the skin or inverse bind matrices.
export function applyNails94(model,skin='#d9a076'){
 const seen=new Set(),mats=new Set(),base=new T.Color(skin);let vertices=0,digits=0;
 model.traverse(o=>{
  if(!o.isSkinnedMesh||o.material?.name!=='Fingernails')return;
  const g=o.geometry,m=o.material,p=g?.attributes.position,j=g?.attributes.skinIndex,w=g?.attributes.skinWeight;
  if(!mats.has(m)){mats.add(m);m.color.copy(base).lerp(new T.Color(0xe7b9af),.36);m.roughness=.53;m.metalness=0;m.needsUpdate=true}
  if(!p||!j||!w||seen.has(g)||g.userData.rowanNails94) return;seen.add(g);
  const bounds=new Map(),ids=new Int32Array(p.count);ids.fill(-1);
  for(let i=0;i<p.count;i++){
   let idx=-1,max=-1;for(let k=0;k<4;k++){const weight=w.getComponent(i,k);if(weight>max){idx=j.getComponent(i,k);max=weight}}
   if(!/^[LR]Finger[0-4]Mid$/.test(o.skeleton?.bones[idx]?.name||''))continue;ids[i]=idx;
   const y=p.getY(i),b=bounds.get(idx)||[y,y];b[0]=Math.min(b[0],y);b[1]=Math.max(b[1],y);bounds.set(idx,b);
  }
  if(!bounds.size)return;digits+=bounds.size;const rgb=new Float32Array(p.count*3);rgb.fill(1);
  for(let i=0;i<p.count;i++){const b=bounds.get(ids[i]);if(!b)continue;const t=clamp((p.getY(i)-b[0])/Math.max(.0001,b[1]-b[0])),tip=1-clamp(t/.24);
   rgb.set([.93+.07*tip,.88+.12*tip,.87+.13*tip],i*3);vertices++}
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.userData.rowanNails94=true;m.vertexColors=true;m.needsUpdate=true;
 });
 return {materials:mats.size,vertices,digits};
}
