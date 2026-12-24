import {activityState,applyActivity} from './valley-activities.js';
import {editedFurniture} from './valley-next.js';
import {newSave,purchase,trade,validateSave as validateLand} from './valley-core.js';
import {readBuilding,placeBuilding,makeDesign} from './valley-house.js';
import {copy} from './core.js';
import {validateNeeds,validateCheckpoint} from './valley-life.js';
import {profile,siteNear} from './valley-world-life.js';
import {tradeSite,applyTradeNeeds,ruleFor,inventory} from './valley-economy.js';
import {isOpen,validateRelations,socialAction,SOCIAL,RESIDENTS,TOPICS} from './valley-town.js';
import {advanceClock,climateAt} from './valley-climate.js';
import {ownedModel,validateVehicle,vehicleRule,vehicleAction,homeParking,nearVehicle} from './valley-vehicle.js';
import {validateJob,startJob,answerJob,rewardType,dailyCount} from './valley-jobs.js';
import {validateFamily,advanceFamily,familyAction,familyLedger,atHome} from './valley-family.js';
import {starterClaimed,starterOptions} from './valley-starter.js';
import {validateProgress,gainSkill,advanceGarden,harvestYield,saleBonusPercent,payBonusPercent,RECIPES,recipeUnlocked,questFor,QUEST_KINDS,festivalAt,JOB_SKILL,skillForTrade,GARDEN_BEDS} from './valley-progress.js';

function validateSave(input){const s=validateLand(input),b=readBuilding({...s,building:input.building});if(b)s.building=b;if(input.life==null&&Object.keys(familyLedger(s.ledger)).length)throw Error('Haushaltsdaten fehlen.');if(input.life==null&&ownedModel(s.ledger))throw Error('Fahrzeugstand fehlt.');if(input.life!=null){if(!Number.isSafeInteger(input.life.revision)||input.life.revision<1)throw Error('Ungültige Lebensrevision');s.life={revision:input.life.revision,needs:validateNeeds(input.life.needs),profile:profile(input.life.profile),checkpoint:validateCheckpoint(input.life.checkpoint),relations:validateRelations(input.life.relations),car:validateVehicle(input.life.car,ownedModel(s.ledger),s.plotId),job:validateJob(input.life.job),family:validateFamily(input.life.family,s.ledger),activities:activityState(input.life.activities),progress:validateProgress(input.life.progress)}}return s}
export function openValley(){return new Promise((resolve,reject)=>{const req=indexedDB.open('homecraft-valley',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves',{keyPath:'id'});req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db)};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Andere Spielland-Ansicht blockiert den Speicher.'))})}
export function listValley(db){return new Promise((resolve,reject)=>{const tx=db.transaction('saves'),req=tx.objectStore('saves').getAll();req.onsuccess=()=>{try{resolve(req.result.map(validateSave))}catch(e){reject(e)}};req.onerror=()=>reject(req.error)})}
function write(db,id,fn){return new Promise((resolve,reject)=>{let result,error;const tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),req=store.get(id);req.onsuccess=()=>{try{result=fn(req.result);store.put(result)}catch(e){error=e;tx.abort()}};tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(error||tx.error||Error('Speichern fehlgeschlagen.'))})}
export function createValley(db,input){return write(db,input.id,old=>{if(old){const s=validateSave(old);if(s.plotId!==input.plotId||s.name!==input.name.trim()||s.mode!==input.mode||s.seed!==input.seed)throw Error('Vorgangs-ID wird bereits verwendet.');return s}return newSave(input)})}
export function buyValley(db,q,id){return write(db,q.saveId,old=>purchase(validateSave(old),q,id))}
export function restoreValley(db,data){const s=validateSave(data);return write(db,s.id,old=>{if(old)throw Error('Spielstand existiert bereits. Bestehende Daten werden nicht überschrieben.');return s})}

export function buildValley(db,request){return write(db,request.saveId,old=>placeBuilding(validateSave(old),request))}

export function saveLife(db,id,session){return write(db,id,old=>applyLifeSession(validateSave(old),session))}
export function applyLifeSession(s,session){if((s.life?.revision||0)!==session.expectedRevision||(s.building?.revision||0)!==session.buildingRevision||s.revision!==session.landRevision)throw Error('Spielstand wurde in anderer Ansicht geändert. Bitte neu laden.');const cp=validateCheckpoint(session.checkpoint);if(!cp||cp.buildingRevision!==session.buildingRevision)throw Error('Ungültiger Positionsspeicher');let n=s,needs=validateNeeds(session.needs),relations=validateRelations(s.life?.relations),car=validateVehicle(session.car,ownedModel(s.ledger),s.plotId);const previous=validateVehicle(s.life?.car,ownedModel(s.ledger),s.plotId);if(car&&previous&&(car.fuel>previous.fuel+1e-6||car.wear<previous.wear-1e-6||car.km<previous.km-1e-6))throw Error('Ungültige Fahrzeugänderung.');if(car&&previous&&car.paint!==previous.paint&&!nearVehicle(cp.state,car))throw Error('Lackierung nur am eigenen Fahrzeug möglich.');let activities=activityState(s.life?.activities),job=validateJob(s.life?.job),family=advanceFamily(validateFamily(s.life?.family,s.ledger),needs),progress=validateProgress(s.life?.progress);progress={...progress,garden:advanceGarden(progress.garden,needs.day||0,(climateAt(s.seed,needs.day||0,needs.minute).wet||0)>0)};const xp=(id,amount)=>{progress={...progress,skills:gainSkill(progress.skills,id,amount).skills};return progress.skills};if([session.trade,session.social,session.jobAction,session.familyAction,session.starter,session.activity,session.progress].filter(Boolean).length>1)throw Error('Nur eine Aktion pro Speichervorgang.');if(session.trade){const {type,id}=session.trade,rule=ruleFor(type);if(!rule?.furniture&&!rule?.wish){if(!tradeSite(type,siteNear(cp.state.x,cp.state.z))||s.mode!=='life')throw Error('Wirtschaftsvorgang nur am Eingang möglich.');if(rule?.site&&!isOpen(rule.site,needs.minute))throw Error('Geschäft geschlossen. Bitte Öffnungszeiten beachten.');if(rule?.starter)throw Error('Starterpaket nur im Dashboard.');if(rule?.progress)throw Error('Diese Aktion nur über Leben & Fähigkeiten.');if(rule?.family)throw Error('Bitte Haushaltsmenü verwenden.');if(rule?.contract||rule?.cooldown)throw Error('Bitte einen interaktiven Arbeitsauftrag abschliessen.');}else{if(s.mode!=='life')throw Error('Möbelkauf nur im Lebensmodus.');if(rule?.furniture&&!s.building)throw Error('Zuerst ein Haus aufstellen.');}const exists=s.ledger.find(e=>e.id===id);if(exists)throw Error('Vorgang bereits verbucht.');if(vehicleRule(type)){if(job?.kind==='courier'&&vehicleRule(type).kind==='sell')throw Error('Kurierauftrag zuerst abschliessen oder abbrechen.');car=vehicleAction(s,car,type,cp.state)}needs=applyTradeNeeds(needs,type);n=trade(s,type,id);const trained=skillForTrade(type);if(trained)xp(trained[0],trained[1])}if(session.furnitureChange||ruleFor(session.trade?.type)?.furniture){if([session.social,session.jobAction,session.familyAction,session.starter,session.activity].some(Boolean))throw Error('Möbelaktion nicht mit anderen Aktionen kombinieren');const building=editedFurniture(s,session.furnitureChange,session.trade?.type||null,'furn:'+Date.now());n={...n,building};cp.buildingRevision=building.revision;}if(session.social){if(s.mode!=='life')throw Error('Soziale Aktionen nur im Lebensmodus.');if(family.members.some(m=>m.kind==='partner'&&m.id===session.social.id))throw Error('Partner ist im gemeinsamen Haushalt.');const a=session.social,score=relations[a.id]?.score||0;
if(a.type==='topic'){const topic=(TOPICS[a.id]||[]).find(t=>t.id===a.topic);if(!topic||score<topic.min)throw Error('Dieses Thema ist noch nicht verfügbar.');const known=progress.topics[a.id]||[];progress={...progress,topics:{...progress.topics,[a.id]:[...new Set([...known,a.topic])]}};xp('social',known.includes(a.topic)?6:14)}
else if(a.type==='gift'){const giftType={snack:'giftSnack',coffee:'giftCoffee',veg:'giftVeg',fish:'giftFish',dish:'giftDish'}[a.item];if(!giftType||!validRequest(a.requestId))throw Error('Ungültiges Geschenk.');n=trade(n,giftType,'gift:'+a.id+':'+a.requestId);progress={...progress,gifts:{...progress.gifts,[a.id]:(progress.gifts[a.id]||0)+1}};xp('social',10)}
else if(a.type==='invite'){if(!s.building)throw Error('Für eine Einladung brauchst du ein eigenes Haus.');if(!validRequest(a.requestId))throw Error('Ungültige Einladung.');n=trade(n,'inviteMeal','invite:'+a.id+':'+a.requestId);needs=applyTradeNeeds(needs,'inviteMeal');progress={...progress,invites:{...progress.invites,[a.id]:needs.day||0}};xp('social',16)}
else if(a.type==='quest'){if(a.phase==='accept'){if(progress.quest)throw Error('Zuerst den aktiven Bewohnerwunsch erfüllen.');progress={...progress,quest:questFor(a.id,needs.day||0)}}else if(a.phase==='complete'){const q=progress.quest;if(!q||q.npc!==a.id)throw Error('Kein aktiver Wunsch von diesem Bewohner.');const kind=QUEST_KINDS[q.kind],bag=inventory(n);if(bag[kind.item]<kind.count)throw Error('Du brauchst '+kind.count+'× '+kind.label+'.');if(!validRequest(a.requestId))throw Error('Ungültige Abgabe.');const consume={snack:'giftSnack',coffee:'giftCoffee',veg:'giftVeg',fish:'giftFish',dish:'giftDish'}[kind.item];for(let i=0;i<kind.count;i++)n=trade(n,consume,'questitem:'+a.requestId+':'+i);n=trade(n,'questReward_'+q.kind,'quest:'+a.requestId);progress={...progress,quest:null,questsDone:progress.questsDone+1};xp('social',20)}else throw Error('Ungültige Wunschaktion.')}
else xp('social',6);
const result=socialAction(relations,a,cp.state,needs.minute);relations=result.relations;if(a.type!=='invite')needs=advanceClock(needs,SOCIAL[a.type].minute)}if(session.jobAction){if(s.mode!=='life')throw Error('Aufträge nur im Lebensmodus.');const a=session.jobAction;if(a.type==='start'){if(!isOpen('work',needs.minute))throw Error('Jobbörse geschlossen.');job=startJob(job,a,s,needs,Math.abs(cp.state.height)<.7&&siteNear(cp.state.x,cp.state.z)==='work',car)}else if(a.type==='cancel'){if(!job||job.id!==a.id)throw Error('Auftrag nicht gefunden.');job=null}else if(a.type==='answer'){const result=answerJob(job,a,cp.state,car);job=result.job;if(result.completed){const j=result.completed,type=rewardType(s.ledger,j.kind,j.errors),day=needs.day;needs=applyTradeNeeds(needs,type);n=trade(s,type,'job:'+day+':'+j.id);xp(JOB_SKILL[j.kind]||'craft',25);const bonus=payBonusPercent(progress.skills);if(bonus>=12)n=trade(n,'skillBonus2','skillbonus:'+j.id);else if(bonus>=6)n=trade(n,'skillBonus','skillbonus:'+j.id);if(dailyCount(n.ledger,day)===3&&!n.ledger.some(e=>e.id==='daily:'+day))n=trade(n,'jobDaily','daily:'+day)}}else throw Error('Unbekannte Auftragsaktion.')}if(session.familyAction){if(s.mode!=='life')throw Error('Haushalt nur im Lebensmodus.');const r=familyAction(family,session.familyAction,s,needs,cp.state,relations);if(s.ledger.some(e=>e.id===r.id))throw Error('Haushaltsaktion bereits verbucht.');n=trade(s,r.type,r.id);family=r.family;needs=advanceClock(needs,5);xp(session.familyAction.type==='meal'||session.familyAction.type==='sharedMeal'?'cooking':'social',8)}if(session.starter){if(s.mode!=='life'||starterClaimed(s.ledger))throw Error('Starterpaket bereits eingelöst oder nicht verfügbar.');const a=session.starter;if(!['cat','dog'].includes(a.pet)||!RESIDENTS.some(r=>r.id===a.friend))throw Error('Ungültige Starter-Auswahl.');const name=typeof a.name==='string'?a.name.trim():'';if(!name||name.length>32||/[\x00-\x1f\x7f]/.test(name))throw Error('Tiername: 1–32 Zeichen.');const o=starterOptions(s,inventory(s),car,family);n=trade(s,'starterKit','welcome:kit');let slots=o.slots;for(const [type,max] of [['starterSnack',4],['starterCoffee',2]])for(let i=1;i<=max&&slots>0;i++,slots--)n=trade(n,type,'welcome:'+type+':'+i);if(o.car){n=trade(n,'starterCar','welcome:car');car={model:'city',...homeParking(s.plotId),fuel:35,wear:0,km:0}}if(o.pet&&!family.members.some(m=>m.id==='welcome-pet')){n=trade(n,a.pet==='cat'?'starterCat':'starterDog','welcome:pet');const now=(needs.day||0)*1440+needs.minute;family={...family,members:[...family.members,{id:'welcome-pet',kind:a.pet,name,joined:needs.day||0,hunger:95,care:95,joy:95,last:0}],events:[...family.events,{day:needs.day||0,text:name+' ist als Starter-Haustier eingezogen.'}].slice(-100),updated:Math.max(family.updated,now)}}const old=relations[a.friend];relations={...relations,[a.friend]:{score:Math.max(old?.score||0,25),last:old?.last||0}}}if(session.activity){const beforeRecords=Object.values(activities.records).reduce((sum,r)=>sum+r.count,0);activities=applyActivity(activities,session.activity,cp.state,s.seed);if(Object.values(activities.records).reduce((sum,r)=>sum+r.count,0)>beforeRecords)xp('fitness',20)}if(session.progress){const out=applyProgressAction({s,n,progress,needs,state:cp.state,relations,xp,action:session.progress});n=out.n;progress=out.progress;needs=out.needs;relations=out.relations}
family=advanceFamily(family,needs);return {...n,life:{revision:session.expectedRevision+1,needs,profile:profile(session.profile),checkpoint:cp,relations,car,job,family,activities,progress}}}

const validRequest=id=>typeof id==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(id);
const LAKE={x:650,z:390},SQUARE={x:326,z:315};
function applyProgressAction({s,n,progress,needs,state,relations,xp,action:a}){
 if(s.mode!=='life')throw Error('Nur im Lebensmodus.');
 if(!a||typeof a.type!=='string'||!validRequest(a.requestId))throw Error('Ungültige Aktion.');
 const day=needs.day||0,home=atHome(state,s.plotId),id='prog:'+a.type+':'+a.requestId;const gain=(skill,amount)=>{progress={...progress,skills:xp(skill,amount)}};
 const doTrade=(type,tradeId=id)=>{needs=applyTradeNeeds(needs,type);n=trade(n,type,tradeId)};
 if(a.type==='plant'){
  if(!home)throw Error('Säen geht nur auf deinem Grundstück.');
  if(progress.garden.length>=GARDEN_BEDS)throw Error('Alle '+GARDEN_BEDS+' Beete sind belegt.');
  doTrade('plantSeed');
  progress={...progress,garden:[...progress.garden,{id:a.requestId,crop:'veg',stage:0,plantedDay:day,wateredDay:-1}]};
  gain('garden',8);
 }else if(a.type==='water'){
  if(!home)throw Error('Giessen geht nur auf deinem Grundstück.');
  const bed=progress.garden.find(b=>b.id===a.bed);
  if(!bed)throw Error('Beet nicht gefunden.');
  if(bed.stage>=3)throw Error('Dieses Beet ist schon reif.');
  if(bed.wateredDay===day)throw Error('Heute schon gegossen.');
  progress={...progress,garden:progress.garden.map(b=>b.id===a.bed?{...b,wateredDay:day}:b)};
  needs={...advanceClock(needs,5),energy:Math.max(0,needs.energy-2)};
  gain('garden',4);
 }else if(a.type==='harvest'){
  if(!home)throw Error('Ernten geht nur auf deinem Grundstück.');
  const bed=progress.garden.find(b=>b.id===a.bed);
  if(!bed)throw Error('Beet nicht gefunden.');
  if(bed.stage<3)throw Error('Noch nicht reif. Täglich giessen, dann wächst es.');
  doTrade('harvestVeg'+harvestYield(progress.skills));
  progress={...progress,garden:progress.garden.filter(b=>b.id!==a.bed)};
  gain('garden',15);
 }else if(a.type==='fish'){
  if(Math.abs(state.height)>.7||Math.hypot(state.x-LAKE.x,state.z-LAKE.z)>15)throw Error('Angeln geht am Seeufer (östlich, bei der Naturwanderung).');
  doTrade('fishCatch');
  gain('fitness',6);
 }else if(a.type==='cook'){
  if(!home||!s.building)throw Error('Kochen geht zuhause in deinem Haus.');
  const recipe=RECIPES[a.recipe];
  if(!recipe)throw Error('Unbekanntes Rezept.');
  if(!recipeUnlocked(progress.skills,a.recipe))throw Error(recipe.label+' braucht Kochstufe '+recipe.level+'.');
  doTrade(recipe.trade);
  gain('cooking',18);
 }else if(a.type==='sell'){
  const type={veg:'sellVeg',fish:'sellFish',dish:'sellDish'}[a.item];
  if(!type)throw Error('Das kann nicht verkauft werden.');
  if(siteNear(state.x,state.z)!=='meal')throw Error('Verkaufen geht am Markt.');
  if(!isOpen('meal',needs.minute))throw Error('Markt geschlossen (07:00–20:00).');
  doTrade(type);
  const bonus=saleBonusPercent(progress.skills);
  if(bonus>=20)n=trade(n,'saleBonus2',id+':bonus');else if(bonus>=10)n=trade(n,'saleBonus',id+':bonus');
  gain('social',5);
 }else if(a.type==='festival'){
  const fest=festivalAt(day);
  if(!fest)throw Error('Heute ist kein Dorffest. Feste sind am letzten Tag jeder Jahreszeit.');
  if(progress.festivalDay===day)throw Error('Du warst heute schon am '+fest.name+'.');
  if(Math.abs(state.height)>.7||Math.hypot(state.x-SQUARE.x,state.z-SQUARE.z)>14)throw Error('Das '+fest.name+' ist am Dorfplatz.');
  doTrade('festivalReward');
  progress={...progress,festivalDay:day};
  relations=Object.fromEntries(Object.entries(relations).map(([k,v])=>[k,{...v,score:Math.min(100,v.score+3)}]));
  gain('social',15);
 }else throw Error('Unbekannte Aktion.');
 return {n,progress,needs,relations};
}
