import {playerOverlapsFurniture} from './valley-living.js';
import {object as catalogObject} from './core.js';
import {copy,rooms,contains,materials} from './core.js';
import {makeDesign,evaluatePlacement} from './valley-house.js';
import {FURNITURE_PRICES} from './valley-economy.js';
import {furnitureFits} from './studio-next.js';
// Atomic furniture edits share the existing ledger and building revision. Never accept arbitrary object replacement.
export function editedFurniture(save,change,tradeType=null,revisionId='furniture',player=null){
 const b=save.building;if(!b||save.mode!=='life'||!change||!['add','move','remove','finish'].includes(change.action))throw Error('Ungültige Möbelaktion');const p=copy(b.design.source),l=p.levels.find(l=>l.id===(change.levelId||p.levels[0].id));if(!l)throw Error('Geschoss fehlt');
 if(change.action==='finish'){
  if(tradeType)throw Error('Materialwechsel darf nicht mit einer Buchung kombiniert werden.');
  const room=rooms(l).find(r=>r.id===change.roomId);
  if(!room||!materials.some(m=>m.id===change.floor)||!materials.some(m=>m.id===change.ceiling)||!Number.isFinite(change.tileSize)||change.tileSize<.05||change.tileSize>20||!Number.isFinite(change.rotation)||Math.abs(change.rotation)>360)throw Error('Ungültige Raummaterialien');
  l.roomSettings={...l.roomSettings,[room.id]:{...l.roomSettings?.[room.id],floor:change.floor,ceiling:change.ceiling,tileSize:change.tileSize,rotation:change.rotation}};
  const d=makeDesign(p,revisionId),q=evaluatePlacement(save,d,b.transform);if(!q.ok)throw Error(q.errors.join(' '));return {...b,revision:b.revision+1,design:d};
 }
 const old=l.objects.find(o=>o.id===(change.objectId||change.object?.id)),priced=k=>Object.hasOwn(FURNITURE_PRICES,k);
 if(change.action==='remove'){if(!old||old.locked||!priced(old.kind)||tradeType!=='furnSell_'+old.kind)throw Error('Verkauf passt nicht zum Möbel');l.objects=l.objects.filter(o=>o.id!==old.id)}
 else {let o;if(change.action==='add'){const a=change.object;if(!a||!priced(a.kind)||tradeType!=='furnBuy_'+a.kind||typeof a.id!=='string'||p.levels.some(l=>l.objects.some(q=>q.id===a.id)))throw Error('Kauf passt nicht zum Möbel');o={...catalogObject(a.kind,{x:a.x,y:a.y}),id:a.id,rotation:a.rotation,elevation:a.elevation??0};if(!Number.isFinite(o.elevation)||o.elevation<0||o.elevation>l.height)throw Error('Ungültige Montagehöhe')}else{if(!old||old.locked||old.hidden||tradeType||!priced(old.kind))throw Error('Möbel kann nicht verschoben werden');const a=change.object;o={...old,x:a.x,y:a.y,rotation:a.rotation}}
 if(![o.x,o.y,o.rotation].every(Number.isFinite))throw Error('Ungültige Möbelposition');const room=rooms(l).find(r=>contains(r.points,o));if(!furnitureFits(l,room,o))throw Error('Möbel kollidiert, blockiert eine Tür oder liegt ausserhalb eines Raums');if(playerOverlapsFurniture(b,l,o,player))throw Error('Spielfigur steht auf der Stellfläche.');if(change.action==='add')l.objects.push(o);else l.objects[l.objects.indexOf(old)]=o}
 const d=makeDesign(p,revisionId);const q=evaluatePlacement(save,d,b.transform);if(!q.ok)throw Error(q.errors.join(' '));return {...b,revision:b.revision+1,design:d};
}
export function renovationSummary(oldDesign,nextDesign){const a=oldDesign?.source,b=nextDesign?.source;if(!b)return null;const objects=p=>new Map((p?.levels||[]).flatMap(l=>l.objects.map(o=>[o.id,{...o,level:l.id}])));const old=objects(a),next=objects(b);return {retained:[...old.keys()].filter(id=>next.has(id)).length,removed:[...old.keys()].filter(id=>!next.has(id)).length,added:[...next.keys()].filter(id=>!old.has(id)).length,levels:b.levels.length}}
export function buildStageSummary(design){const p=design.source;return [{name:'Fundament / Boden',count:p.levels.length,unit:'Geschosse'},{name:'Rohbau',count:p.levels.reduce((n,l)=>n+l.walls.length,0),unit:'Wände'},{name:'Dach',count:p.roofBodies?.length||p.roofPatches?.length||(p.roof&&p.roof!=='none'?1:0),unit:'Dachkörper / Flächen'},{name:'Innenausbau',count:p.levels.reduce((n,l)=>n+l.objects.length,0),unit:'Objekte'}]}

export function retainFurniture(oldDesign,nextDesign,revisionId){const p=copy(nextDesign.source),old=oldDesign?.source;if(!old)throw Error('Kein bestehendes Haus');const allIds=new Set(p.levels.flatMap(l=>l.objects.map(o=>o.id)));let count=0;const skipped=[];for(const prev of old.levels){const l=p.levels.find(q=>q.id===prev.id);for(const o of prev.objects){if(allIds.has(o.id)||!Object.hasOwn(FURNITURE_PRICES,o.kind))continue;if(!l){skipped.push(o.name+' (Geschoss fehlt)');continue}const r=rooms(l).find(r=>contains(r.points,o));if(!furnitureFits(l,r,o)){skipped.push(o.name+' (kein passender Platz)');continue}l.objects.push(copy(o));allIds.add(o.id);count++}}return {design:makeDesign(p,revisionId),count,skipped}}
