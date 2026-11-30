// Stable persisted V14 identifiers. The existing profile fields remain unchanged.
export const ROWAN_OUTFITS=['auto','street','outdoor','sport','work'];
export const ROWAN_SHOES=['auto','sneaker','trail','safety'];
export const ROWAN_GEAR=['auto','none','jacket','backpack','cap','jacket-backpack','full'];
export const OUTFIT_DEFS=Object.freeze({
 street:{label:'Freizeit / Streetwear',shoe:'sneaker',gear:'none'},
 outdoor:{label:'Outdoor / Explorer',shoe:'trail',gear:'backpack'},
 sport:{label:'Sport',shoe:'sneaker',gear:'none'},
 work:{label:'Arbeitskleidung',shoe:'safety',gear:'none'}
});
export function resolveWardrobe(p={}){
 const legacy={casual:'street',hoodie:'street',cardigan:'street',blouse:'street',pajamas:'street',jacket:'outdoor',coat:'outdoor',sport:'sport'};
 const outfit=Object.hasOwn(OUTFIT_DEFS,p.rowanOutfit)?p.rowanOutfit:legacy[p.outfit]||'street',def=OUTFIT_DEFS[outfit];
 const shoe=ROWAN_SHOES.includes(p.rowanShoes)&&p.rowanShoes!=='auto'?p.rowanShoes:p.rowanShoes==='auto'||p.rowanShoes===undefined?def.shoe:def.shoe;
 const gear=ROWAN_GEAR.includes(p.rowanGear)&&p.rowanGear!=='auto'?p.rowanGear:def.gear;
 return {outfit,shoe,gear,jacket:['jacket','jacket-backpack','full'].includes(gear),backpack:['backpack','jacket-backpack','full'].includes(gear),cap:['cap','full'].includes(gear)};
}
