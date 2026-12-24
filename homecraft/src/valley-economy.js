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
 drinkCoffee:{label:'Kaffee trinken',amount:0,item:'coffee',quantity:-1,energy:15,minute:5},
 buySeeds:{label:'Samen kaufen (2×)',amount:-15,site:'meal',item:'seeds',quantity:2},
 eatDish:{label:'Selbstgekochtes essen',amount:0,item:'dish',quantity:-1,hunger:60,comfort:15,minute:10}
};
// RC152 progression trades: only via the progress/social session actions, never as free shop trades.
const progressEntries={
 plantSeed:{label:'Samen säen',amount:0,item:'seeds',quantity:-1,minute:10,energy:-4},
 fishCatch:{label:'Fisch fangen',amount:0,item:'fish',quantity:1,minute:30,energy:-8,hunger:-5},
 sellVeg:{label:'Gemüse verkaufen',amount:60,item:'veg',quantity:-1},
 sellFish:{label:'Fisch verkaufen',amount:55,item:'fish',quantity:-1},
 sellDish:{label:'Gericht verkaufen',amount:110,item:'dish',quantity:-1},
 saleBonus:{label:'Marktbonus (Fähigkeiten)',amount:20},
 saleBonus2:{label:'Marktbonus gross (Fähigkeiten)',amount:40},
 skillBonus:{label:'Fähigkeiten-Bonus',amount:30},
 skillBonus2:{label:'Fähigkeiten-Bonus gross',amount:60},
 cookVegPan:{label:'Gemüsepfanne kochen',amount:0,items:[{item:'veg',quantity:-1},{item:'dish',quantity:1}],minute:20,energy:-5},
 cookFishDish:{label:'Fischgericht kochen',amount:0,items:[{item:'fish',quantity:-1},{item:'veg',quantity:-1},{item:'dish',quantity:1}],minute:25,energy:-6},
 cookFeast:{label:'Festmahl kochen',amount:0,items:[{item:'fish',quantity:-1},{item:'veg',quantity:-2},{item:'coffee',quantity:-1},{item:'dish',quantity:1}],minute:40,energy:-10},
 giftSnack:{label:'Proviant verschenken',amount:0,item:'snack',quantity:-1},
 giftCoffee:{label:'Kaffee verschenken',amount:0,item:'coffee',quantity:-1},
 giftVeg:{label:'Gemüse verschenken',amount:0,item:'veg',quantity:-1},
 giftFish:{label:'Fisch verschenken',amount:0,item:'fish',quantity:-1},
 giftDish:{label:'Gericht verschenken',amount:0,item:'dish',quantity:-1},
 inviteMeal:{label:'Einladung zum Essen',amount:-30,minute:45,hunger:20,comfort:10},
 festivalReward:{label:'Dorffest-Belohnung',amount:100,minute:60,comfort:20},
 questReward_veg:{label:'Bewohnerwunsch erfüllt',amount:180},
 questReward_fish:{label:'Bewohnerwunsch erfüllt',amount:170},
 questReward_dish:{label:'Bewohnerwunsch erfüllt',amount:220},
 questReward_snack:{label:'Bewohnerwunsch erfüllt',amount:120}
};
for(let n=2;n<=6;n++)progressEntries['harvestVeg'+n]={label:'Gemüse ernten ('+n+'×)',amount:0,item:'veg',quantity:n,minute:15,energy:-6};
for(const [k,v] of Object.entries(progressEntries))entries[k]={...v,progress:true};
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
export const ITEMS=Object.freeze({snack:'Proviant',coffee:'Kaffee',seeds:'Samen',veg:'Gemüse',fish:'Fisch',dish:'Gericht'});
export const CAPACITY=24;
export const TRADE=Object.freeze(Object.fromEntries(Object.entries(ECONOMY).map(([k,v])=>[k,v.amount])));
export function ruleFor(type){return Object.hasOwn(ECONOMY,type)?ECONOMY[type]:null}
export function inventory(save){const counts=Object.fromEntries(Object.keys(ITEMS).map(k=>[k,0]));for(const e of save.ledger){if(e.type==='archive'&&e.summary?.inventory){for(const [k,v] of Object.entries(e.summary.inventory))if(k in counts)counts[k]+=v;continue}const r=ruleFor(e.type);if(r?.item)counts[r.item]+=r.quantity;if(r?.items)for(const part of r.items)counts[part.item]+=part.quantity}return counts}
export function ruleItems(rule){return rule?.items||(rule?.item?[{item:rule.item,quantity:rule.quantity}]:[])}
export function tradeSite(type,site){const rule=ruleFor(type);return !!rule&&(!rule.site||rule.site===site)}
export function tradeSummary(type){const r=ruleFor(type);if(!r)return '';const parts=[];if(r.amount)parts.push((r.amount>0?'+':'')+r.amount+' HC');for(const [key,name] of [['energy','Energie'],['hunger','Sättigung']])if(r[key])parts.push((r[key]>0?'+':'')+r[key]+' '+name);if(r.minute)parts.push('+'+r.minute+' Spielmin.');for(const part of ruleItems(r))if(part.quantity>0)parts.push('+'+part.quantity+' '+ITEMS[part.item]);return parts.join(' · ')}
export function applyTradeNeeds(needs,type){const r=ruleFor(type);if(!r)throw Error('Unbekannter Wirtschaftsvorgang.');if(r.cooldown&&(needs.energy<Math.abs(r.energy)+5||needs.hunger<Math.abs(r.hunger)+5))throw Error('Zu müde oder hungrig für diese Arbeit.');const cap=v=>Math.max(0,Math.min(100,v));const out={...advanceClock(needs,r.minute||0),energy:cap(needs.energy+(r.energy||0)),hunger:cap(needs.hunger+(r.hunger||0))};if(r.comfort)out.comfort=cap((needs.comfort??85)+r.comfort);if(r.hygiene)out.hygiene=cap((needs.hygiene??85)+r.hygiene);return out}
