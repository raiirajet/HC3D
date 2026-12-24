import {TRADE,ruleFor,ruleItems,inventory,CAPACITY} from './valley-economy.js';
import {checkVehicleLedger} from './valley-vehicle.js';
import {checkJobLedger} from './valley-jobs.js';
import {checkFamilyLedger} from './valley-family.js';
import {checkStarterLedger} from './valley-starter.js';
export {TRADE};
export const RULES=Object.freeze({"worldSize":1024,"chunkSize":64,"starterArea":500,"price":50,"startBalance":25000,"sideSetback":2,"frontSetback":3,"backSetback":2,"version":1});
export function area(r){return r.w*r.d}
export function within(a,b){return a.x>=b.x&&a.z>=b.z&&a.x+a.w<=b.x+b.w&&a.z+a.d<=b.z+b.d}
export function intersects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.z<b.z+b.d&&a.z+a.d>b.z}
export function fail(code,message){throw Object.assign(new Error(message),{code})}

// RC152 ledger compaction: old entries fold into one archive entry so long-term saves never dead-end.
// The archive keeps balance/area sums, inventory, career counts, family/vehicle/starter state,
// the last cooldown time and hashes of folded ids, protected by a checksum.
export const LEDGER_COMPACT_AT=4500,LEDGER_KEEP=1000;
export function hashId(id){let h=0x811c9dc5;for(let i=0;i<id.length;i++){h^=id.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
function archiveChecksum(e){const text=JSON.stringify([e.amount,e.delta,e.revision,e.summary]);let h=0x811c9dc5;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
export function archiveOf(ledger){return ledger?.[1]?.type==='archive'?ledger[1]:null}
export function idWasBooked(ledger,id){return ledger.some(e=>e.id===id)||(archiveOf(ledger)?.summary.ids||[]).includes(hashId(id))}
export function compactLedger(s,keep=LEDGER_KEEP){
 if(!Array.isArray(s.ledger)||s.ledger.length<=keep+1)return s;
 const fold=s.ledger.slice(1,s.ledger.length-keep),kept=s.ledger.slice(s.ledger.length-keep);
 const plot=plots().find(p=>p.id===s.plotId);if(!plot)fail('NO_ACCESS','Grundstück fehlt.');
 const summary={inventory:{},jobs:{},family:{},vehicle:null,starter:false,lastCooldown:0,ids:[],rect:{...plot.starter}};
 let amount=0,delta=0;
 for(const e of fold){
  amount+=e.amount;delta+=e.delta;summary.ids.push(hashId(e.id));
  if(e.type==='archive'){
   const old=e.summary;
   for(const [k,v] of Object.entries(old.inventory||{}))summary.inventory[k]=(summary.inventory[k]||0)+v;
   for(const [k,v] of Object.entries(old.jobs||{}))summary.jobs[k]=(summary.jobs[k]||0)+v;
   Object.assign(summary.family,old.family||{});
   if(old.vehicle!==undefined)summary.vehicle=old.vehicle;
   summary.starter=summary.starter||!!old.starter;
   summary.lastCooldown=Math.max(summary.lastCooldown,old.lastCooldown||0);
   summary.ids.push(...(old.ids||[]));
   summary.rect={...old.rect};
   continue;
  }
  const rule=ruleFor(e.type);
  if(rule)for(const part of ruleItems(rule))summary.inventory[part.item]=(summary.inventory[part.item]||0)+part.quantity;
  const job=/^job_([a-z]+)_[012]_[01]$/.exec(e.type);if(job)summary.jobs[job[1]]=(summary.jobs[job[1]]||0)+1;
  if(e.type==='starterKit')summary.starter=true;
  if(e.type==='starterCar')summary.vehicle='city';
  else if(e.type.startsWith('carBuy_'))summary.vehicle=e.type.slice(7);
  else if(e.type.startsWith('carSell_'))summary.vehicle=null;
  if(e.type==='starterCat'||e.type==='starterDog')summary.family['welcome-pet']=e.type==='starterCat'?'cat':'dog';
  const fam=/^family:(partner|child|cat|dog):([A-Za-z0-9-]{1,80})$/.exec(e.id);
  if(fam&&e.type==='family'+fam[1][0].toUpperCase()+fam[1].slice(1))summary.family[fam[2]]=fam[1];
  if(rule?.cooldown)summary.lastCooldown=Math.max(summary.lastCooldown,e.time||0);
  if(e.type==='expansion'){const r=summary.rect;if(e.side==='left'){r.x-=e.meters;r.w+=e.meters}else if(e.side==='right')r.w+=e.meters;else r.d+=e.meters}
 }
 for(const k of Object.keys(summary.inventory))if(!summary.inventory[k])delete summary.inventory[k];
 const archive={id:'archive:'+fold.at(-1).revision,type:'archive',amount,delta,revision:fold.at(-1).revision,plotId:s.plotId,time:fold.at(-1).time||0,summary};
 archive.check=archiveChecksum(archive);
 return {...s,ledger:[s.ledger[0],archive,...kept]};
}
const maybeCompact=s=>s.ledger.length>=LEDGER_COMPACT_AT?compactLedger(s):s;
function validArchive(e,s){
 const m=e?.summary;
 if(!e||e.type!=='archive'||e.plotId!==s.plotId||!Number.isSafeInteger(e.amount)||!Number.isSafeInteger(e.delta)
  ||!Number.isSafeInteger(e.revision)||e.revision<1||e.check!==archiveChecksum(e)||!m||typeof m!=='object'
  ||!m.rect||['x','z','w','d'].some(k=>!Number.isFinite(m.rect[k]))||area(m.rect)!==500+e.delta
  ||!Array.isArray(m.ids)||m.ids.some(x=>typeof x!=='string')
  ||typeof m.inventory!=='object'||typeof m.jobs!=='object'||typeof m.family!=='object')fail('INVALID_SAVE','Archiviertes Journal ist beschädigt.');
 const plot=plots().find(p=>p.id===s.plotId);
 if(!plot||!within(m.rect,plot.reserve))fail('INVALID_SAVE','Archivierte Fläche ist beschädigt.');
 return e;
}
export function plots(){return Array.from({length:16},(_,i)=>{const x=350+i%4*48,z=350+Math.floor(i/4)*65;return {id:'HC-'+String(i+1).padStart(2,'0'),reserve:{x,z,w:40,d:50},starter:{x:x+10,z,w:20,d:25},front:'north',anchor:{x:x+20,z:z-0.75},spawn:{x:x+20,z:z-0.75}}})}
export function roads(){const nodes=[{id:'square',x:320,z:315},...Array.from({length:4},(_,i)=>[{id:'west'+i,x:320,z:345.5+i*65},{id:'east'+i,x:542,z:345.5+i*65}]).flat()];const edges=[{a:'square',b:'west0'},...Array.from({length:3},(_,i)=>({a:'west'+i,b:'west'+(i+1)})),...Array.from({length:4},(_,i)=>({a:'west'+i,b:'east'+i}))].map(e=>({...e,width:6,sidewalk:1.5,type:'residential',direction:'both'}));return {nodes,edges}}
export function chunks(){return Array.from({length:256},(_,i)=>({id:i%16+':'+Math.floor(i/16),x:i%16*64,z:Math.floor(i/16)*64,size:64}))}
export function height(x,z,seed=1){const edge=Math.max(0,Math.min(1,(Math.hypot(Math.max(0,280-x,x-575),Math.max(0,280-z,z-620)))/85));const lake=Math.max(0,1-Math.hypot((x-760)/100,(z-390)/72));return edge*edge*(3+4*Math.sin(x*.014+seed%17)*Math.cos(z*.013)+3*Math.cos(z*.007+x*.009))-lake*18}
export function buildingZone(r){return {x:r.x+2,z:r.z+3,w:r.w-4,d:r.d-5}}
export function newSave({id,name,mode='life',seed=1,plotId}){const p=plots().find(p=>p.id===plotId);if(!p||typeof id!=='string'||!id||id.length>128||typeof name!=='string'||!name.trim()||name.trim().length>80||!['life','sandbox'].includes(mode)||!Number.isSafeInteger(seed))fail('INVALID_SAVE','Ungültige Spielstanddaten.');return {schema:1,worldVersion:1,worldId:'homecraft-valley',id,ownerId:id,name:name.trim(),mode,seed,revision:0,plotId,rect:{...p.starter},balance:RULES.startBalance,ledger:[{id:'starter:'+id,type:'starter',amount:0,delta:500,revision:0,plotId,time:Date.now()}],created:Date.now()}}
export function quote(s,side,meters){if(!['left','right','back'].includes(side)||!Number.isSafeInteger(meters)||meters<1||meters>50)fail('INVALID_STRIP','Wähle eine zulässige Seite und ganze Meter.');const p=plots().find(p=>p.id===s.plotId);if(!p)fail('NO_ACCESS','Grundstück fehlt.');const r={...s.rect};if(side==='left'){r.x-=meters;r.w+=meters}else if(side==='right')r.w+=meters;else r.d+=meters;if(!within(r,p.reserve)||r.z!==p.starter.z)fail('OUTSIDE_RESERVE','Die Erweiterung überschreitet die Reserve.');const delta=area(r)-area(s.rect),cost=delta*RULES.price;return {saveId:s.id,plotId:s.plotId,revision:s.revision,side,meters,target:r,oldArea:area(s.rect),newArea:area(r),delta,cost,remaining:s.balance-cost}}
export function purchase(s,q,id){if(typeof id!=='string'||!id||id.length>128||!q||q.saveId!==s.id||q.plotId!==s.plotId)fail('NO_ACCESS','Ungültiger Kauf.');const existing=s.ledger.find(e=>e.id===id);if(!existing&&idWasBooked(s.ledger,id))return s;if(existing){if(existing.type!=='expansion'||existing.side!==q.side||existing.meters!==q.meters||existing.revision!==q.revision+1)fail('REQUEST_CONFLICT','Vorgangs-ID bereits anderweitig genutzt.');return s}if(q.revision!==s.revision)fail('STALE_REVISION','Das Angebot ist veraltet. Bitte neu berechnen.');s=maybeCompact(s);const fresh=quote(s,q.side,q.meters);if(fresh.remaining<0)fail('INSUFFICIENT_FUNDS','Nicht genügend HomeCredits.');return {...s,revision:s.revision+1,rect:fresh.target,balance:fresh.remaining,ledger:[...s.ledger,{id,type:'expansion',side:fresh.side,meters:fresh.meters,amount:-fresh.cost,delta:fresh.delta,revision:s.revision+1,plotId:s.plotId,time:Date.now()}]}}
export function validateSave(s){if(!s||s.schema!==1||s.worldVersion!==1||s.worldId!=='homecraft-valley'||s.ownerId!==s.id||!Array.isArray(s.ledger)||s.ledger.length<1||s.ledger.length>10000)fail('INVALID_SAVE','Spielstandformat nicht unterstützt.');let reconstructed=newSave(s);const first=s.ledger[0];if(!first||first.id!=='starter:'+s.id||first.type!=='starter'||first.delta!==500||first.amount!==0||first.revision!==0||first.plotId!==s.plotId)fail('INVALID_SAVE','Startzuteilung ist beschädigt.');let startIndex=1;if(s.ledger[1]?.type==='archive'){const a=validArchive(s.ledger[1],s);reconstructed={...reconstructed,balance:reconstructed.balance+a.amount,revision:a.revision,rect:{...a.summary.rect},ledger:[reconstructed.ledger[0],a]};startIndex=2}for(const e of s.ledger.slice(startIndex)){if(!e||!(e.type==='expansion'||ruleFor(e.type))||e.plotId!==s.plotId||e.revision!==reconstructed.revision+1||reconstructed.ledger.some(x=>x.id===e.id))fail('INVALID_SAVE','Buchungsjournal ist beschädigt.');if(e.type==='expansion'){const q=quote(reconstructed,e.side,e.meters);if(e.delta!==q.delta||e.amount!==-q.cost)fail('INVALID_SAVE','Buchungsbetrag stimmt nicht.');reconstructed=purchase(reconstructed,q,e.id)}else{if(e.delta!==0||e.amount!==TRADE[e.type]||!Number.isSafeInteger(e.time)||e.time<0)fail('INVALID_SAVE','Ungültige Wirtschaftsbuche.');reconstructed=trade(reconstructed,e.type,e.id,e.time)}}if(s.balance!==reconstructed.balance||s.revision!==reconstructed.revision||!s.rect||['x','z','w','d'].some(k=>s.rect[k]!==reconstructed.rect[k]))fail('INVALID_SAVE','Fläche oder Guthaben stimmen nicht mit dem Journal überein.');const mapped={...reconstructed,created:Number.isFinite(s.created)?s.created:Date.now(),ledger:s.ledger.map(e=>e.type==='archive'?{id:e.id,type:e.type,amount:e.amount,delta:e.delta,revision:e.revision,plotId:e.plotId,time:Number.isFinite(e.time)?e.time:0,summary:e.summary,check:e.check}:{id:e.id,type:e.type,amount:e.amount,delta:e.delta,revision:e.revision,plotId:e.plotId,...(e.type==='expansion'?{side:e.side,meters:e.meters}:{}),time:Number.isFinite(e.time)?e.time:0})};return maybeCompact(mapped)}

export function trade(s,type,id,time=Date.now()){if(s.mode!=='life'||!Object.hasOwn(TRADE,type)||typeof id!=='string'||!id||id.length>128||!Number.isSafeInteger(time)||time<0)fail('INVALID_TRADE','Ungültiger Wirtschaftsvorgang.');const prior=s.ledger.find(e=>e.id===id);if(prior){if(prior.type!==type)fail('REQUEST_CONFLICT','Vorgangs-ID bereits verwendet.');return s}if(idWasBooked(s.ledger,id))return s;s=maybeCompact(s);const amount=TRADE[type];if(s.balance+amount<0)fail('INSUFFICIENT_FUNDS','Nicht genügend HomeCredits.');const rule=ruleFor(type);checkVehicleLedger(s,type);checkJobLedger(s,type,id);checkFamilyLedger(s,type,id);checkStarterLedger(s,type,id);const parts=ruleItems(rule);if(parts.length){const bag=inventory(s);for(const part of parts)if(part.quantity<0&&bag[part.item]<-part.quantity)fail('ITEM_MISSING','Dieser Vorrat ist nicht vorhanden.');const net=parts.reduce((a,part)=>a+part.quantity,0);if(Object.values(bag).reduce((a,b)=>a+b,0)+net>CAPACITY)fail('INVENTORY_FULL','Inventar ist voll.');}if(rule.cooldown){const previous=s.ledger.filter(e=>ruleFor(e.type)?.cooldown).at(-1);const lastCooldown=previous?.time||archiveOf(s.ledger)?.summary.lastCooldown||0;if(lastCooldown&&time-lastCooldown<60000)fail('WORK_COOLDOWN','Die nächste Schicht ist frühestens nach einer Minute möglich.')}return {...s,balance:s.balance+amount,revision:s.revision+1,ledger:[...s.ledger,{id,type,amount,delta:0,revision:s.revision+1,plotId:s.plotId,time}]}}
