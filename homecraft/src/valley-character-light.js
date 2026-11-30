import * as T from 'three';
import {contactStyle96} from './characters/rowanLight96.js';
// Soft local contact shading, no dynamic light or shadow-map allocation.
export function contactPixels(size=32){const pixels=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2)),i=(y*size+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0;pixels[i+3]=Math.round(255*Math.max(0,1-r)**2)}return pixels}
export function characterContactShadow(scene){
 const map=new T.DataTexture(contactPixels(64),64,64,T.RGBAFormat);map.needsUpdate=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;
 const create=(w,d)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=2;scene.add(m);return m};
 const shadow=create(.94,.78),feet=[create(.36,.42),create(.36,.42)];
 return {update(state,{visible=true,jump=0,day=1,shadows=false,quality='medium',footPositions=[]}={}){
  shadow.visible=!!state&&visible;for(const f of feet)f.visible=false;if(!shadow.visible)return {feet:0};
  const p=contactStyle96({jump,day,shadows,quality});shadow.position.set(state.x,state.height+.045,state.z);shadow.scale.setScalar(p.bodyScale);shadow.material.opacity=p.bodyOpacity;
  let count=0;for(let i=0;i<2;i++){const v=footPositions[i],f=feet[i];if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.z)||p.footOpacity<=.001)continue;
   // Elevated/swinging feet do not cast an artificial dark spot on the ground.
   const height=Math.max(0,v.y-(state.height+.104));if(height>.14)continue;
   f.visible=true;f.position.set(v.x,state.height+.048,v.z);f.scale.setScalar(p.footScale);f.material.opacity=p.footOpacity*(1-height/.14);count++;
  }return {feet:count};
 },dispose(){for(const m of [shadow,...feet]){m.removeFromParent();m.geometry.dispose();m.material.dispose()}map.dispose()}};
}
