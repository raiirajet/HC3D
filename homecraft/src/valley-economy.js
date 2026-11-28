// Fixed, offline-only economy. Inventory is reconstructed from the same ledger as the wallet.
import {advanceClock} from './valley-climate.js';
import {MODELS,vehicleRule} from './valley-vehicle.js';
import {JOBS,jobRule} from './valley-jobs.js';
import {FAMILY_COSTS} from './valley-family.js';
import {STARTER_RULES} from './valley-starter.js';
import {WISH_POOL} from './valley-moods.js';
const entries={
 work:{label:'Werkstattschicht',amount:350,site:'work',energy:-15,hunger:-10,minute:60,cooldown:true},
 garden:{label:'Gartenpflege',amount:240,site:'work',energy:-10,hunger:-8,minute:40,cooldown:true},
 delivery:{label:'Lieferdienst',amount:480,site:'work',energy:-24,hunger:-15,minute:90,cooldown:true},
 meal:{label:'Warme Mahlzeit',amount:-35,site:'meal',hunger:35,minute:10},
 buySnack:{label:'Proviant kaufen',amount:-22,site:'meal',item:'snack',quantity:1},
 buyCoffee:{label:'Kaffee kaufen',amount:-18,site:'meal',item:'coffee',quantity:1},
 eatSnack:{label:'Proviant essen',amount:0,item:'snack',quantity:-1,hunger:25,minute:5},
 drinkCoffee:{label:'Kaffee trinken',amount:0,item:'coffee',quantity:-1,energy:15,minute:5}
};
for(const [id,m] of Object.entries(MODELS)){entries['carBuy_'+id]={label:m.name+' kaufen',amount:-m.price,vehicle:true};entries['carSell_'+id]={label:m.name+' verkaufen',amount:m.resale,vehicle:true}}
entries.carFuel={label:'5 Liter tanken',amount:-15,vehicle:true};entries.carService={label:'Fahrzeugservice',amount:-180,vehicle:true};
for(const [id,j] of Object.entries(JOBS))for(let l=0;l<3;l++)for(let p=0;p<2;p++){const key='job_'+id+'_'+l+'_'+p;entries[key]={label:j.name+' · Auftrag',amount:jobRule(key).amount,energy:j.energy,hunger:j.hunger,minute:j.minute,cooldown:true,contract:true}}
entries.jobDaily={label:'Tagesziel · 3 Aufträge',amount:250,contract:true};
for(const [key,amount] of Object.entries(FAMILY_COSTS))entries[key]={label:({familyPartner:'Einzug',familyChild:'Familienzuwachs',familyCat:'Katze adoptieren',familyDog:'Hund adoptieren',familyMeal:'Familienmahlzeit',familyFeed:'Tierfutter',familyCare:'Pflege',familyPlay:'Freizeit'})[key],amount,family:true};
for(const [key,rule] of Object.entries(STARTER_RULES))entries[key]={...rule,starter:true};
export const FURNITURE_PRICES=Object.freeze({sofa:320,armchair:160,chair:60,table:180,coffee:90,bed:450,single:240,wardrobe:260,cabinet:140,kitchen:220,fridge:360,sink:180,toilet:150,bath:350,shower:320,desk:190,plant:45,lamp:70,rug:80,tv:280,shelf:140,washer:250,oven:240,hob:160,mirror:65,bench:120});
for(const [kind,price] of Object.entries(FURNITURE_PRICES)){entries['furnBuy_'+kind]={label:'Möbel kaufen: '+kind,amount:-price,furniture:true};entries['furnSell_'+kind]={label:'Möbel verkaufen: '+kind,amount:Math.round(price*.7),furniture:true};}
for(const w of WISH_POOL)entries['wish_'+w.id]={label:'Wunsch: '+w.label,amount:w.reward,wish:true};
export const ECONOMY=Object.freeze(Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,Object.freeze(v)])));
export const ITEMS=Object.freeze({snack:'Proviant',coffee:'Kaffee'});
export const CAPACITY=12;
export const TRADE=Object.freeze(Object.fromEntries(Object.entries(ECONOMY).map(([k,v])=>[k,v.amount])));
export function ruleFor(type){return Object.hasOwn(ECONOMY,type)?ECONOMY[type]:null}
export function inventory(save){const counts={snack:0,coffee:0};for(const e of save.ledger){const r=ruleFor(e.type);if(r?.item)counts[r.item]+=r.quantity}return counts}
export function tradeSite(type,site){const rule=ruleFor(type);return !!rule&&(!rule.site||rule.site===site)}
export function tradeSummary(type){const r=ruleFor(type);if(!r)return '';const parts=[];if(r.amount)parts.push((r.amount>0?'+':'')+r.amount+' HC');for(const [key,name] of [['energy','Energie'],['hunger','Sättigung']])if(r[key])parts.push((r[key]>0?'+':'')+r[key]+' '+name);if(r.minute)parts.push('+'+r.minute+' Spielmin.');if(r.item&&r.quantity>0)parts.push('+1 '+ITEMS[r.item]);return parts.join(' · ')}
export function applyTradeNeeds(needs,type){const r=ruleFor(type);if(!r)throw Error('Unbekannter Wirtschaftsvorgang.');if(r.cooldown&&(needs.energy<Math.abs(r.energy)+5||needs.hunger<Math.abs(r.hunger)+5))throw Error('Zu müde oder hungrig für diese Arbeit.');const cap=v=>Math.max(0,Math.min(100,v));return {...advanceClock(needs,r.minute||0),energy:cap(needs.energy+(r.energy||0)),hunger:cap(needs.hunger+(r.hunger||0))}}
