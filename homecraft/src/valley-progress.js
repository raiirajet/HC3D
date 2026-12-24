// RC152 progression: skills, garden/fishing/cooking state, NPC quests and festivals.
// Pure state logic; money/items always move through the ledger trades in valley-economy.js.
import {calendar} from './valley-climate.js';

export const SKILLS=Object.freeze({
 cooking:{label:'Kochen',icon:'🍳'},
 garden:{label:'Garten',icon:'🌱'},
 craft:{label:'Handwerk',icon:'🔨'},
 fitness:{label:'Fitness',icon:'🏃'},
 social:{label:'Soziales',icon:'💬'}
});
export const SKILL_IDS=Object.freeze(Object.keys(SKILLS));
const MAX_XP=100000;
// Level thresholds: level 1 at 0 XP, each further level needs 100*level XP more.
export function skillLevel(xp){let level=1,need=100,rest=Math.max(0,xp|0);while(rest>=need&&level<10){rest-=need;level++;need=100*level}return level}
export function skillProgress(xp){const level=skillLevel(xp);let spent=0;for(let l=1;l<level;l++)spent+=100*l;const need=level>=10?0:100*level;return {level,xp,into:Math.max(0,xp-spent),need,next:level>=10?null:spent+need}}
export function emptySkills(){return {cooking:0,garden:0,craft:0,fitness:0,social:0}}
export function validateSkills(input){
 if(input==null)return emptySkills();
 if(typeof input!=='object'||Array.isArray(input))throw Error('Ungültige Fähigkeiten.');
 const out=emptySkills();
 for(const id of SKILL_IDS){const v=input[id]??0;if(!Number.isSafeInteger(v)||v<0||v>MAX_XP)throw Error('Ungültige Fähigkeit.');out[id]=v}
 return out;
}
export function gainSkill(skills,id,amount){
 const next=validateSkills(skills);
 if(!Object.hasOwn(SKILLS,id)||!Number.isSafeInteger(amount)||amount<0)throw Error('Ungültiger Erfahrungsgewinn.');
 const before=skillLevel(next[id]);
 next[id]=Math.min(MAX_XP,next[id]+amount);
 const level=skillLevel(next[id]);
 return {skills:next,level,leveledUp:level>before};
}
// Concrete effects of skill levels.
export const payBonusPercent=skills=>Math.min(25,(skillLevel(validateSkills(skills).craft)-1)*3+(skillLevel(validateSkills(skills).social)-1)*2);
export const harvestYield=skills=>2+Math.floor((skillLevel(validateSkills(skills).garden)-1)/2); // 2..6 vegetables
export const saleBonusPercent=skills=>Math.min(30,(skillLevel(validateSkills(skills).social)-1)*4+(skillLevel(validateSkills(skills).garden)-1)*2);
export const RECIPES=Object.freeze({
 vegPan:{label:'Gemüsepfanne',trade:'cookVegPan',level:1,needs:{veg:1},hunger:55},
 fishDish:{label:'Fischgericht',trade:'cookFishDish',level:2,needs:{fish:1,veg:1},hunger:75},
 feast:{label:'Festmahl',trade:'cookFeast',level:3,needs:{fish:1,veg:2,coffee:1},hunger:95}
});
export function recipeUnlocked(skills,id){const r=RECIPES[id];return !!r&&skillLevel(validateSkills(skills).cooking)>=r.level}

// --- Garden: up to 6 beds on the own plot. Stage 0 seed, 1 sprout, 2 growing, 3 ripe.
export const GARDEN_BEDS=6;
export function validateGarden(input){
 if(input==null)return [];
 if(!Array.isArray(input)||input.length>GARDEN_BEDS)throw Error('Ungültige Gartenbeete.');
 return input.map(bed=>{
  if(!bed||typeof bed.id!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(bed.id)||bed.crop!=='veg'
   ||!Number.isSafeInteger(bed.stage)||bed.stage<0||bed.stage>3
   ||!Number.isSafeInteger(bed.plantedDay)||bed.plantedDay<0||bed.plantedDay>1000000
   ||!Number.isSafeInteger(bed.wateredDay)||bed.wateredDay<-1||bed.wateredDay>1000000)throw Error('Ungültiges Gartenbeet.');
  return {id:bed.id,crop:'veg',stage:bed.stage,plantedDay:bed.plantedDay,wateredDay:bed.wateredDay};
 });
}
// Growth happens on day change: a watered bed grows one stage per day; rain waters automatically.
export function advanceGarden(garden,day,raining=false){
 return validateGarden(garden).map(bed=>{
  let {stage,wateredDay}=bed;
  if(raining&&stage<3)wateredDay=Math.max(wateredDay,day-1);
  while(stage<3&&wateredDay>=bed.plantedDay+stage&&day>bed.plantedDay+stage){stage++}
  return {...bed,stage,wateredDay};
 });
}
export const bedLabel=bed=>['Saat','Keimling','Wächst','Reif zur Ernte'][bed.stage];

// --- NPC quests: one active request at a time, rotating deterministically per resident/day.
export const QUEST_KINDS=Object.freeze({
 veg:{label:'Frisches Gemüse',item:'veg',count:2,reward:180},
 fish:{label:'Fangfrischer Fisch',item:'fish',count:1,reward:170},
 dish:{label:'Selbstgekochtes Gericht',item:'dish',count:1,reward:220},
 snack:{label:'Proviant für unterwegs',item:'snack',count:2,reward:120}
});
export function questFor(residentId,day){
 const kinds=Object.keys(QUEST_KINDS);
 let hash=0;for(const ch of residentId)hash=(hash*31+ch.charCodeAt(0))>>>0;
 const kind=kinds[(hash+Math.floor(day/7))%kinds.length];
 return {npc:residentId,kind,day,...QUEST_KINDS[kind]};
}
export function validateQuest(input){
 if(input==null)return null;
 if(!input||typeof input.npc!=='string'||!Object.hasOwn(QUEST_KINDS,input.kind)
  ||!Number.isSafeInteger(input.day)||input.day<0||input.day>1000000)throw Error('Ungültiger Bewohnerwunsch.');
 return {npc:input.npc,kind:input.kind,day:input.day};
}

// --- Village festivals: last day of each season (seasonDay 7) at the square.
export const FESTIVALS=Object.freeze(['Frühlingsfest','Sommerfest','Erntefest','Winterfest']);
export function festivalAt(day){
 const cal=calendar(day);
 return cal.seasonDay===7?{name:FESTIVALS[cal.season],season:cal.season,day}:null;
}
export function nextFestival(day){
 for(let d=day;d<=day+7;d++){const f=festivalAt(d);if(f)return f}
 return null;
}

// --- Whole progress state stored in save.life.progress (old saves: undefined -> defaults).
export function emptyProgress(){
 return {skills:emptySkills(),garden:[],quest:null,questsDone:0,topics:{},gifts:{},invites:{},festivalDay:-1};
}
const idMap=(input,max)=>{
 if(input==null)return {};
 if(typeof input!=='object'||Array.isArray(input))throw Error('Ungültiger Fortschritt.');
 const out={};
 for(const [key,value] of Object.entries(input)){
  if(!/^[a-z0-9-]{1,40}$/.test(key)||!Number.isSafeInteger(value)||value<0||value>max)throw Error('Ungültiger Fortschritt.');
  out[key]=value;
 }
 return out;
};
export function validateProgress(input){
 if(input==null)return emptyProgress();
 if(typeof input!=='object'||Array.isArray(input))throw Error('Ungültiger Fortschritt.');
 const topics={};
 if(input.topics!=null){
  if(typeof input.topics!=='object'||Array.isArray(input.topics))throw Error('Ungültige Gesprächsthemen.');
  for(const [npc,list] of Object.entries(input.topics)){
   if(!/^[a-z0-9-]{1,40}$/.test(npc)||!Array.isArray(list)||list.length>12
    ||list.some(t=>typeof t!=='string'||!/^[a-z0-9-]{1,40}$/.test(t)))throw Error('Ungültige Gesprächsthemen.');
   topics[npc]=[...new Set(list)];
  }
 }
 if(!Number.isSafeInteger(input.questsDone??0)||(input.questsDone??0)<0||(input.questsDone??0)>100000)throw Error('Ungültiger Fortschritt.');
 if(!Number.isSafeInteger(input.festivalDay??-1)||(input.festivalDay??-1)<-1||(input.festivalDay??-1)>1000000)throw Error('Ungültiger Fortschritt.');
 return {
  skills:validateSkills(input.skills),
  garden:validateGarden(input.garden),
  quest:validateQuest(input.quest??null),
  questsDone:input.questsDone??0,
  topics,
  gifts:idMap(input.gifts,100000),
  invites:idMap(input.invites,1000000),
  festivalDay:input.festivalDay??-1
 };
}
// Which skill an existing action trains.
export const JOB_SKILL=Object.freeze({gardener:'garden',mechanic:'craft',builder:'craft',architect:'craft',seller:'social',courier:'fitness'});
export function skillForTrade(type){
 if(type==='garden')return ['garden',12];
 if(type==='work')return ['craft',12];
 if(type==='delivery')return ['fitness',14];
 if(type==='meal')return ['cooking',4];
 return null;
}
