import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,trade,validateSave,compactLedger} from '../src/valley-core.js';
import {inventory,CAPACITY} from '../src/valley-economy.js';
import {career} from '../src/valley-jobs.js';
import {ownedModel} from '../src/valley-vehicle.js';
import {familyLedger,validateFamily,advanceFamily,partnerActivity,childActivity} from '../src/valley-family.js';
import {starterClaimed} from '../src/valley-starter.js';
import {createWalker,checkpoint} from '../src/valley-life.js';
import {applyLifeSession} from '../src/valley-storage.js';
import {familyPosition} from '../src/valley-family.js';
import {RESIDENTS,residentAt,availableTopics,topicDialogue} from '../src/valley-town.js';
import {skillLevel,skillProgress,gainSkill,validateProgress,advanceGarden,harvestYield,recipeUnlocked,festivalAt,nextFestival,questFor} from '../src/valley-progress.js';
import {project,rectangle,addOpening} from '../src/core.js';
import {makeDesign,placeBuilding} from '../src/valley-house.js';

const base=()=>newSave({id:'prog',name:'Progress',plotId:'HC-01'});
function withHouse(s){
 const p=project('Home');rectangle(p.levels[0],{x:0,y:0},{x:8,y:8});addOpening(p.levels[0].walls[0],4,'door',1,2.1,0);
 return placeBuilding(s,{saveId:s.id,plotId:s.plotId,landRevision:s.revision,buildingRevision:0,design:makeDesign(p,'design-prog'),transform:{x:s.rect.x+10,z:s.rect.z+12,rotation:0},requestId:'house'});
}
function sessionAt(s,{x,z,day=0,minute=600}){
 const w=createWalker(s);
 w.state={x,z,height:0,level:w.ground};
 w.needs={...w.needs,day,minute};
 return checkpoint(w);
}
const home=s=>familyPosition(s.plotId);

test('journal compaction: long-term save never dead-ends and derived state survives',()=>{
 let s=base();
 s=trade(s,'starterKit','welcome:kit');
 s=trade(s,'starterCar','welcome:car');
 s=trade(s,'buySnack','snack-keep');
 for(let i=0;i<4600;i++)s=trade(s,'wish_wish_coffee','pad'+i,1000000+i*1000);
 assert.ok(s.ledger.length<1200,'ledger compacted, got '+s.ledger.length);
 assert.equal(s.ledger[1].type,'archive');
 const v=validateSave(JSON.parse(JSON.stringify(s)));
 assert.equal(v.balance,s.balance);assert.equal(v.revision,s.revision);
 assert.equal(inventory(v).snack,1);
 assert.equal(ownedModel(v.ledger),'city');
 assert.equal(starterClaimed(v.ledger),true);
 const more=trade(v,'buyCoffee','after-archive');
 assert.equal(more.revision,v.revision+1);
 assert.equal(validateSave(more).balance,more.balance);
 // folded ids stay idempotent
 assert.equal(trade(v,'wish_wish_coffee','pad0',99999999).revision,v.revision);
 // tampered archive is rejected
 const bad=JSON.parse(JSON.stringify(s));bad.ledger[1].amount+=1000;
 assert.throws(()=>validateSave(bad),/Archiv/);
});

test('compaction keeps career counts and family ownership',()=>{
 let s=base();
 s=trade(s,'job_gardener_0_1','job:0:a1');
 s=trade(s,'familyCat','family:cat:milo');
 const folded=compactLedger({...s,ledger:[s.ledger[0],...s.ledger.slice(1),...Array.from({length:50},(_,i)=>({id:'pad'+i,type:'wish_wish_coffee',amount:60,delta:0,revision:s.revision+1+i,plotId:s.plotId,time:i}))],revision:s.revision+50,balance:s.balance+3000},10);
 assert.equal(career(folded.ledger,'gardener').count,1);
 assert.equal(familyLedger(folded.ledger).milo,'cat');
 assert.equal(validateSave(folded).balance,folded.balance);
});

test('skills: levels, xp gain and recipe unlocks',()=>{
 assert.equal(skillLevel(0),1);assert.equal(skillLevel(100),2);assert.equal(skillLevel(300),3);
 assert.deepEqual(skillProgress(350),{level:3,xp:350,into:50,need:300,next:600});
 const g=gainSkill(undefined,'cooking',120);
 assert.equal(g.level,2);assert.equal(g.leveledUp,true);
 assert.equal(recipeUnlocked(g.skills,'vegPan'),true);
 assert.equal(recipeUnlocked(g.skills,'fishDish'),true);
 assert.equal(recipeUnlocked(g.skills,'feast'),false);
 assert.equal(harvestYield({garden:0}),2);
 assert.ok(harvestYield({garden:2000})>2);
 assert.deepEqual(validateProgress(undefined).skills,{cooking:0,garden:0,craft:0,fitness:0,social:0});
 assert.throws(()=>validateProgress({skills:{cooking:-1}}));
});

test('garden growth needs watering days, rain helps',()=>{
 let garden=[{id:'b1',crop:'veg',stage:0,plantedDay:0,wateredDay:0}];
 garden=advanceGarden(garden,1,false);assert.equal(garden[0].stage,1);
 garden=advanceGarden(garden,2,false);assert.equal(garden[0].stage,1,'no water, no growth');
 garden=[{...garden[0],wateredDay:1}];
 garden=advanceGarden(garden,2,false);assert.equal(garden[0].stage,2);
 garden=advanceGarden(garden,3,true);assert.equal(garden[0].stage,3,'rain waters');
});

test('festivals and quests are deterministic',()=>{
 assert.equal(festivalAt(6).name,'Frühlingsfest');
 assert.equal(festivalAt(13).name,'Sommerfest');
 assert.equal(festivalAt(0),null);
 assert.equal(nextFestival(0).day,6);
 assert.deepEqual(questFor('lea',0),questFor('lea',0));
});

test('npc topics unlock with friendship and remember',()=>{
 assert.equal(availableTopics('lea',0).length,1);
 assert.equal(availableTopics('lea',50).length,3);
 const first=topicDialogue(RESIDENTS[0],'beete',[]);
 const again=topicDialogue(RESIDENTS[0],'beete',['beete']);
 assert.equal(first.again,false);assert.equal(again.again,true);
 assert.ok(again.text.length>first.text.length);
});

test('family: partner schedule, child school, homework and shared meal',async()=>{
 assert.equal(partnerActivity(600),'Bei der Arbeit / unterwegs');
 assert.equal(childActivity({kind:'child',joined:0,schoolDay:-1},{day:10,minute:600}),'In der Schule');
 const {familyAction}=await import('../src/valley-family.js');
 let s=withHouse(base());
 const r=RESIDENTS[0],pos={...residentAt(r,600),height:0},needs={day:0,minute:600};
 let a=familyAction(validateFamily(null),{type:'partner',id:r.id},s,needs,pos,{[r.id]:{score:90}});
 s=trade(s,a.type,a.id);
 let b=familyAction(a.family,{type:'child',id:'kid1',name:'Alex'},s,needs,{...home(s),height:0},{});
 s=trade(s,b.type,b.id);
 s={...s,life:{revision:1,needs:{hunger:85,energy:85,hygiene:85,comfort:85,minute:600,day:10},relations:{},car:null,job:null,family:b.family,activities:{active:null,records:{},visited:[]}}};
 const atHomeSession=()=>{const w=createWalker(s);w.state={...home(s),height:0,level:w.ground};w.needs={...w.needs,day:10,minute:840};return checkpoint(w)};
 s=applyLifeSession(s,{...atHomeSession(),familyAction:{type:'homework',id:'kid1',requestId:'hw1'}});
 assert.equal(s.life.family.members.find(m=>m.id==='kid1').schoolDay,10);
 assert.throws(()=>applyLifeSession(s,{...atHomeSession(),familyAction:{type:'homework',id:'kid1',requestId:'hw2'}}),/erledigt/);
 const before=s.balance;
 s=applyLifeSession(s,{...atHomeSession(),familyAction:{type:'sharedMeal',requestId:'meal1'}});
 assert.equal(s.balance,before-20);
 assert.ok(s.life.family.members.every(m=>m.hunger>=45),'shared meal restores hunger');
 const aged=advanceFamily(s.life.family,{day:30,minute:600});
 assert.ok(aged.events.some(e=>/Teenager/.test(e.text)),'aging event recorded');
});

test('garden, fishing, cooking and market sale through life sessions',()=>{
 let s=withHouse(base());
 const go=(x,z,day=0,minute=600)=>sessionAt(s,{x,z,day,minute});
 s=applyLifeSession(s,{...go(344,309.6),trade:{type:'buySeeds',id:'seeds1'}});
 assert.equal(inventory(s).seeds,2);
 const h=home(s);
 s=applyLifeSession(s,{...go(h.x,h.z),progress:{type:'plant',requestId:'bed1'}});
 assert.equal(s.life.progress.garden.length,1);
 assert.equal(inventory(s).seeds,1);
 assert.ok(s.life.progress.skills.garden>0);
 s=applyLifeSession(s,{...go(h.x,h.z,0),progress:{type:'water',bed:'bed1',requestId:'w0'}});
 s=applyLifeSession(s,{...go(h.x,h.z,1),progress:{type:'water',bed:'bed1',requestId:'w1'}});
 assert.equal(s.life.progress.garden[0].stage,1);
 s=applyLifeSession(s,{...go(h.x,h.z,2),progress:{type:'water',bed:'bed1',requestId:'w2'}});
 s=applyLifeSession(s,{...go(h.x,h.z,3),progress:{type:'harvest',bed:'bed1',requestId:'h1'}});
 assert.equal(s.life.progress.garden.length,0);
 assert.ok(inventory(s).veg>=2,'harvested veg: '+inventory(s).veg);
 s=applyLifeSession(s,{...go(650,390,3),progress:{type:'fish',requestId:'f1'}});
 assert.equal(inventory(s).fish,1);
 assert.throws(()=>applyLifeSession(s,{...go(h.x,h.z,3),progress:{type:'fish',requestId:'f2'}}),/Seeufer/);
 s=applyLifeSession(s,{...go(h.x,h.z,3),progress:{type:'cook',recipe:'vegPan',requestId:'c1'}});
 assert.equal(inventory(s).dish,1);
 assert.ok(s.life.progress.skills.cooking>0);
 const before=s.balance;
 s=applyLifeSession(s,{...go(344,309.6,3),progress:{type:'sell',item:'fish',requestId:'s1'}});
 assert.equal(s.balance,before+55);
 assert.equal(inventory(s).fish,0);
 assert.equal(validateSave(JSON.parse(JSON.stringify(s))).balance,s.balance);
});

test('npc topic, gift, invite, quest and festival through life sessions',()=>{
 let s=withHouse(base());
 const r=RESIDENTS[0],pos=residentAt(r,600);
 const atResident=(day=0)=>sessionAt(s,{x:pos.x,z:pos.z,day,minute:600});
 const resetCooldown=()=>{if(s.life?.relations?.[r.id])s={...s,life:{...s.life,relations:{...s.life.relations,[r.id]:{...s.life.relations[r.id],last:0}}}}};
 s=applyLifeSession(s,{...atResident(),social:{id:r.id,type:'topic',topic:'beete'}});
 assert.deepEqual(s.life.progress.topics[r.id],['beete']);
 assert.ok(s.life.relations[r.id].score>=6);
 resetCooldown();
 s=applyLifeSession(s,{...sessionAt(s,{x:344,z:309.6,minute:600}),trade:{type:'buySnack',id:'sn1'}});
 s=applyLifeSession(s,{...atResident(),social:{id:r.id,type:'gift',item:'snack',requestId:'g1'}});
 assert.equal(inventory(s).snack,0);
 assert.equal(s.life.progress.gifts[r.id],1);
 resetCooldown();
 s=applyLifeSession(s,{...atResident(),social:{id:r.id,type:'quest',phase:'accept'}});
 assert.equal(s.life.progress.quest.npc,r.id);
 assert.equal(s.life.progress.quest.kind,'veg');
 resetCooldown();
 assert.throws(()=>applyLifeSession(s,{...atResident(),social:{id:r.id,type:'quest',phase:'complete',requestId:'q1'}}),/brauchst/);
 // grow the quest vegetables
 const h=home(s),go=(x,z,day=0)=>sessionAt(s,{x,z,day,minute:600});
 s=applyLifeSession(s,{...go(344,309.6),trade:{type:'buySeeds',id:'seeds2'}});
 s=applyLifeSession(s,{...go(h.x,h.z),progress:{type:'plant',requestId:'bedq'}});
 for(const d of [0,1,2])s=applyLifeSession(s,{...go(h.x,h.z,d),progress:{type:'water',bed:'bedq',requestId:'wq'+d}});
 s=applyLifeSession(s,{...go(h.x,h.z,3),progress:{type:'harvest',bed:'bedq',requestId:'hq'}});
 resetCooldown();
 const before=s.balance;
 s=applyLifeSession(s,{...sessionAt(s,{x:residentAt(r,600).x,z:residentAt(r,600).z,day:3,minute:600}),social:{id:r.id,type:'quest',phase:'complete',requestId:'q2'}});
 assert.equal(s.life.progress.quest,null);
 assert.equal(s.life.progress.questsDone,1);
 assert.equal(s.balance,before+180);
 // festival on day 6 at the square
 const festBefore=s.balance;
 s=applyLifeSession(s,{...sessionAt(s,{x:326,z:315,day:6,minute:720}),progress:{type:'festival',requestId:'fest1'}});
 assert.equal(s.balance,festBefore+100);
 assert.equal(s.life.progress.festivalDay,6);
 assert.throws(()=>applyLifeSession(s,{...sessionAt(s,{x:326,z:315,day:6,minute:720}),progress:{type:'festival',requestId:'fest2'}}),/schon/);
 assert.equal(validateSave(JSON.parse(JSON.stringify(s))).balance,s.balance);
});

test('old saves without progress load with defaults',()=>{
 let s=base();
 const w=createWalker(s);
 s=applyLifeSession(s,checkpoint(w));
 assert.deepEqual(s.life.progress.skills,{cooking:0,garden:0,craft:0,fitness:0,social:0});
 assert.deepEqual(s.life.progress.garden,[]);
 const legacy=JSON.parse(JSON.stringify(s));delete legacy.life.progress;
 const w2=createWalker(legacy);
 const restored=applyLifeSession(legacy,checkpoint(w2));
 assert.ok(restored.life.progress.skills);
 assert.ok(CAPACITY>=24);
});
