// Sims-inspired moodlets and dynamic whimsical life wishes.
export const WISH_POOL=Object.freeze([
 {id:'wish_coffee',label:'Einen Kaffee geniessen',icon:'☕',reward:60,match:a=>a==='drinkCoffee'||a==='buyCoffee'},
 {id:'wish_snack',label:'Einen Snack essen',icon:'🥪',reward:50,match:a=>a==='eatSnack'||a==='Essen'||a==='meal'},
 {id:'wish_shower',label:'Duschen oder baden',icon:'🚿',reward:75,match:a=>a==='Duschen'||a==='Baden'||a==='Waschen'},
 {id:'wish_tv',label:'Fernsehen schauen',icon:'📺',reward:80,match:a=>a==='Fernsehen'},
 {id:'wish_read',label:'Ein Buch lesen',icon:'📖',reward:70,match:a=>a==='Buch lesen'||a==='Am Computer arbeiten'},
 {id:'wish_pet',label:'Mit Haustier spielen',icon:'🐾',reward:80,match:a=>a==='familyPlay'||a==='familyFeed'||a==='pet'},
 {id:'wish_talk',label:'Mit einem Nachbarn sprechen',icon:'💬',reward:90,match:a=>a==='talk'||a==='greet'||a==='chat'||a==='social'},
 {id:'wish_furnish',label:'Neues Möbelstück kaufen',icon:'🛋',reward:120,match:a=>typeof a==='string'&&a.startsWith('furnBuy_')},
 {id:'wish_cook',label:'Mahlzeit kochen',icon:'🍳',reward:85,match:a=>a==='Kochen'||a==='Mahlzeit kochen'}
]);

export function activeMoodlets(needs,recentActions={}){
 const list=[];
 if(needs.energy>=80)list.push({id:'rested',label:'Ausgeruht',icon:'🌟',mood:'positive',desc:'Viel Energie für den Tag'});
 if(needs.hunger>=80)list.push({id:'fed',label:'Feinschmecker',icon:'😋',mood:'positive',desc:'Bestens gesättigt'});
 if(needs.hygiene>=85)list.push({id:'clean',label:'Frisch & Gepflegt',icon:'✨',mood:'positive',desc:'Frisch wie der Frühlingsmorgen'});
 if(needs.comfort>=85)list.push({id:'comfy',label:'Tiefenentspannt',icon:'🛋',mood:'positive',desc:'Purer Wohnkomfort'});
 if(recentActions.coffee&&Date.now()-recentActions.coffee<120000)list.push({id:'caffeine',label:'Koffeinkick',icon:'⚡',mood:'positive',desc:'Hellwach und motiviert'});
 if(recentActions.pet&&Date.now()-recentActions.pet<180000)list.push({id:'petlove',label:'Tierfreund',icon:'🐾',mood:'positive',desc:'Glücklich mit deinen Haustieren'});
 if(recentActions.social&&Date.now()-recentActions.social<180000)list.push({id:'social',label:'Gesellig',icon:'💬',mood:'positive',desc:'Schönes Gespräch geführt'});
 if(needs.energy<20)list.push({id:'tired',label:'Erschöpft',icon:'💤',mood:'negative',desc:'Braucht dringend Schlaf'});
 if(needs.hunger<20)list.push({id:'hungry',label:'Ausgehungert',icon:'🍔',mood:'negative',desc:'Braucht dringend etwas zu essen'});
 if(needs.hygiene<20)list.push({id:'dirty',label:'Schmuddelig',icon:'🧼',mood:'negative',desc:'Zeit für eine Dusche'});
 if(needs.comfort<20)list.push({id:'uncomfy',label:'Verspannt',icon:'🥀',mood:'negative',desc:'Braucht Erholung auf Sofa oder Sessel'});
 return list;
}

export function initialWishes(count=3){
 return WISH_POOL.slice(0,count).map(w=>({id:w.id,label:w.label,icon:w.icon,reward:w.reward}));
}

export function checkWishes(currentWishes=[],actionType){
 if(!actionType||!Array.isArray(currentWishes)||!currentWishes.length)return {remaining:currentWishes,fulfilled:null};
 const fulfilledIndex=currentWishes.findIndex(w=>{
  const orig=WISH_POOL.find(p=>p.id===w.id);
  return orig?orig.match(actionType):false;
 });
 if(fulfilledIndex===-1)return {remaining:currentWishes,fulfilled:null};
 const fulfilled=currentWishes[fulfilledIndex];
 const unused=WISH_POOL.filter(p=>!currentWishes.some(w=>w.id===p.id)&&p.id!==fulfilled.id);
 const nextWish=unused.length?unused[Math.floor(Math.random()*unused.length)]:WISH_POOL[0];
 const remaining=currentWishes.map((w,idx)=>idx===fulfilledIndex?{id:nextWish.id,label:nextWish.label,icon:nextWish.icon,reward:nextWish.reward}:w);
 return {remaining,fulfilled};
}
