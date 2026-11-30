import * as T from 'three';
import {resolveWardrobe} from './rowanWardrobeSpec.js';
// Selection operates only on module meshes, never on the underlying skin.
export function applyRowanWardrobe(model,p={}){
 const chosen=resolveWardrobe(p),groups=new Map(),active=new Set([chosen.outfit,'shoe-'+chosen.shoe,...(chosen.jacket?['gear-jacket']:[]),...(chosen.backpack?['gear-backpack']:[]),...(chosen.cap?['gear-cap']:[])]);
 model.traverse(o=>{if(!o.isMesh)return;const m=o.material,name=m?.name||'',match=/^V14 (\S+) (.+)$/.exec(name);if(!match)return;const [,group,slot]=match;(groups.get(group)||groups.set(group,[]).get(group)).push(o);o.visible=active.has(group);
  m.userData.rowanBaseColor??=m.color.clone();m.color.copy(m.userData.rowanBaseColor);
  const tint=slot==='top'?p.shirt:slot==='pants'?p.pants:slot==='upper'?({dark:'#292c30',white:'#e5e4dd',brown:'#6c4a37'})[p.shoes]:null;
  if(tint)m.color.lerp(new T.Color(tint),slot==='upper'?.72:.86);
 });
 const essentials=[chosen.outfit,'shoe-'+chosen.shoe],ok=essentials.every(k=>groups.has(k)&&groups.get(k).length>=2);
 // On incomplete wardrobe, reject the model in the loader before hiding a single body part.
 if(!ok)throw Error('V14 incomplete outfit '+essentials.join('/'));
 model.traverse(o=>{if(o.isMesh&&/^V13 hair /.test(o.material?.name||'')){if(o.userData.hairVisible===undefined)o.userData.hairVisible=o.visible;o.visible=chosen.cap?false:o.userData.hairVisible}});
 return chosen;
}
export function hasWardrobeModules(model){const names=new Set();model.traverse(o=>{if(o.isMesh)names.add(o.material?.name)});return ['street','outdoor','sport','work'].every(k=>names.has('V14 '+k+' top')&&names.has('V14 '+k+' pants'))&&['sneaker','trail','safety'].every(k=>names.has('V14 shoe-'+k+' upper')&&names.has('V14 shoe-'+k+' sole'))&&['V14 gear-jacket outer','V14 gear-backpack canvas','V14 gear-cap fabric'].every(n=>names.has(n))}
