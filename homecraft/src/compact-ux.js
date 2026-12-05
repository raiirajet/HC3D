// RC191–194: compact navigation, no action IDs removed or duplicated.
export const essentialMenu=['level','roof','materials','objectsList','checkProject','display','valleyDirect','export'];
export function menuMatch(id,label,group,index,category,query=''){
 const q=query.trim().toLocaleLowerCase('de-CH');
 if(q)return (label+' '+group).toLocaleLowerCase('de-CH').includes(q);
 return category==='all'||category==='quick'&&essentialMenu.includes(id)||category==='g'+index;
}
const priorities={object:['edit','edit3d','rotate','color','duplicate','measure','lock'],wall:['edit','wallLength','measure','wallShift','color','vertices'],opening:['edit','door','measure','color'],room:['edit','furnish','color','rename','measure'],parcel:['edit','parcel','measure','center']};
export function contextOrder(type,actions){const p=priorities[type]||['edit','measure','color','center'];const rank=id=>{const i=p.indexOf(id);return id==='delete'?10000:i<0?100:i};return [...actions].sort((a,b)=>rank(a[0])-rank(b[0]))}
