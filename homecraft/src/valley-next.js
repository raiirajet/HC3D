import {copy,rooms,contains} from './core.js';
import {makeDesign,evaluatePlacement} from './valley-house.js';
import {FURNITURE_PRICES} from './valley-economy.js';
import {furnitureFits} from './studio-next.js';
// Atomic furniture edits share the existing ledger and building revision. Never accept arbitrary object replacement.
export function editedFurniture(save,change,tradeType=null,revisionId='furniture'){
 const b=save.building;if(!b||save.mode!=='life'||!change||!['add','move','remove'].includes(change.action))throw Error('Ungültige Möbelaktion');const p=copy(b.design.source),l=p.levels.find(l=>l.id===(change.levelId||p.levels[0].id));if(!l)throw Error('Geschoss fehlt');
 const old=l.objects.find(o=>o.id===(change.objectId||change.object?.id)),priced=k=>Object.hasOwn(FURNITURE_PRICES,k);
 if(change.action==='remove'){if(!old||old.locked||!priced(old.kind)||tradeType!=='furnSell_'+old.kind)throw Error('Verkauf passt nicht zum Möbel');l.objects=l.objects.filter(o=>o.id!==old.id)}
 else {let o;if(change.action==='add'){o=copy(change.object);if(!o||!priced(o.kind)||tradeType!=='furnBuy_'+o.kind||p.levels.some(l=>l.objects.some(a=>a.id===o.id)))throw Error('Kauf passt nicht zum Möbel')}else{if(!old||old.locked||tradeType||!priced(old.kind))throw Error('Möbel kann nicht verschoben werden');const a=change.object;o={...old,x:a.x,y:a.y,rotation:a.rotation}}
 if(![o.x,o.y,o.rotation].every(Number.isFinite))throw Error('Ungültige Möbelposition');const room=rooms(l).find(r=>contains(r.points,o));if(!furnitureFits(l,room,o))throw Error('Möbel kollidiert, blockiert eine Tür oder liegt ausserhalb eines Raums');if(change.action==='add')l.objects.push(o);else l.objects[l.objects.indexOf(old)]=o}
 const d=makeDesign(p,revisionId);const q=evaluatePlacement(save,d,b.transform);if(!q.ok)throw Error(q.errors.join(' '));return {...b,revision:b.revision+1,design:d};
}
export function renovationSummary(oldDesign,nextDesign){const a=oldDesign?.source,b=nextDesign?.source;if(!b)return null;const objects=p=>new Map((p?.levels||[]).flatMap(l=>l.objects.map(o=>[o.id,{...o,level:l.id}])));const old=objects(a),next=objects(b);return {retained:[...old.keys()].filter(id=>next.has(id)).length,removed:[...old.keys()].filter(id=>!next.has(id)).length,added:[...next.keys()].filter(id=>!old.has(id)).length,levels:b.levels.length}}
export function buildStageSummary(design){const p=design.source;return [{name:'Fundament / Boden',count:p.levels.length,unit:'Geschosse'},{name:'Rohbau',count:p.levels.reduce((n,l)=>n+l.walls.length,0),unit:'Wände'},{name:'Dach',count:p.roofBodies?.length||p.roofPatches?.length||(p.roof&&p.roof!=='none'?1:0),unit:'Dachkörper / Flächen'},{name:'Innenausbau',count:p.levels.reduce((n,l)=>n+l.objects.length,0),unit:'Objekte'}]}
