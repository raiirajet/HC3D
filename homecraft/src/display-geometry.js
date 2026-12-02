// One consistent depth hierarchy for planner surfaces (metres).
export const BASE_GROUND_OFFSET=-.055;
export function landscapeOffset(index){return -.012+Math.max(0,Math.min(299,index))*.00015}
export function extensionStrip(current,target,side){
 if(!current||!target)return null;
 if(side==='left')return {x:target.x,z:current.z,w:current.x-target.x,d:current.d};
 if(side==='right')return {x:current.x+current.w,z:current.z,w:target.w-current.w,d:current.d};
 if(side==='back')return {x:current.x,z:current.z+current.d,w:current.w,d:target.d-current.d};
 return null;
}
export function expansionLimit(save,reserve,side){
 const r=save.rect;if(side==='left')return Math.max(0,Math.floor(r.x-reserve.x));
 if(side==='right')return Math.max(0,Math.floor(reserve.x+reserve.w-r.x-r.w));
 if(side==='back')return Math.max(0,Math.floor(reserve.z+reserve.d-r.z-r.d));
 return 0;
}
