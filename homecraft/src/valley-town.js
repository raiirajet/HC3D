// Deterministic offline town; residents and traffic are reconstructed from game time.
const point=(x,z)=>({x,z});
export const HOMES=Object.freeze([420,485,550].map((z,i)=>Object.freeze({id:'home-'+i,x:298,z,w:12,d:10,door:point(305,z),color:[0xdcc5a7,0xb6c7b6,0xc8b8a9][i]})));
export const HOURS=Object.freeze({work:Object.freeze({open:480,close:1080,label:'08:00–18:00'}),meal:Object.freeze({open:420,close:1200,label:'07:00–20:00'})});
export function isOpen(site,minute){const h=HOURS[site];return !!h&&Number.isFinite(minute)&&minute>=h.open&&minute<h.close}
const locations={work:point(296,309),meal:point(344,312),park:point(288,346),square:point(326,315)};
const residentData=[
 ['lea','Lea','Gärtnerin',0,'park',0,'#64784d','long'],
 ['noah','Noah','Mechaniker',0,'work',12,'#476ca8','short'],
 ['mia','Mia','Händlerin',1,'meal',24,'#a84f55','long'],
 ['elias','Elias','Kurier',1,'square',36,'#bc8a43','short'],
 ['sara','Sara','Floristin',2,'park',48,'#ece2d3','long'],
 ['luca','Luca','Verkäufer',2,'meal',60,'#367f82','short']
];
export const RESIDENTS=Object.freeze(residentData.map(([id,name,job,home,work,offset,shirt,hairStyle],i)=>Object.freeze({id,name,job,home,work,offset,profile:Object.freeze({skin:['#f2c4a0','#a66f50','#d9a076','#70452f','#c68c65','#d9a076'][i],shirt,pants:['#344457','#38383e','#80674d','#64808b'][i%4],hair:['#805739','#332924','#c49c54','#231f20','#a84d35'][i%5],hairStyle:i===4?'bun':i===2?'wavy':hairStyle,eyes:['green','brown','blue','grey','brown','green'][i],outfit:['cardigan','jacket','blouse','hoodie','coat','casual'][i],face:['soft','angular','round','angular','soft','round'][i],bottom:['chinos','jeans','chinos','joggers','jeans','shorts'][i],shoeStyle:['loafer','boot','sneaker','sneaker','boot','sandal'][i],build:['slim','athletic','regular','athletic','slim','regular'][i],accessory:['none','watch','glasses','watch','none','glasses'][i],shoes:['brown','dark','white','white','brown','dark'][i]})})));
const homePoint=r=>point(HOMES[r.home].door.x+.8,HOMES[r.home].z+(r.offset%24)/12);
function destination(r){const p=locations[r.work];return r.offset>=48?point(p.x+1.8,p.z):p}
function route(r,dest){const h=homePoint(r),end=destination(r),side=315.7+(r.offset%24)/60;const join=dest==='park'?345.5:315;
return [h,point(side,h.z),point(side,join),point(end.x,join),end]}
function pathAt(path,t){const lengths=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.z-path[i].z)),total=lengths.reduce((a,b)=>a+b,0);let left=Math.max(0,Math.min(1,t))*total;for(let i=0;i<lengths.length;i++){if(left<=lengths[i]&&lengths[i]>0){const a=path[i],b=path[i+1],u=left/lengths[i];return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,dx:(b.x-a.x)/lengths[i],dz:(b.z-a.z)/lengths[i]}}left-=lengths[i]}return {...path.at(-1),dx:0,dz:1}}
const stationary=(p,activity)=>({...p,dx:0,dz:1,moving:false,activity});
export function residentAt(r,minute){const t=((minute%1440)+1440)%1440,o=r.offset,depart=390+o,arrive=540+o,leave=900+o,back=1050+o,home=homePoint(r),path=route(r,r.work);if(t<depart||t>=back)return stationary(home,t>=1260||t<360?'Zuhause / Nachtruhe':'Feierabend');if(t<arrive)return {...pathAt(path,(t-depart)/(arrive-depart)),moving:true,activity:'Unterwegs zur Arbeit'};if(t<leave)return stationary(destination(r),r.work==='park'?'Im Park':r.work==='square'?'Am Dorfplatz':'Bei der Arbeit');return {...pathAt([...path].reverse(),(t-leave)/(back-leave)),moving:true,activity:'Auf dem Heimweg'}}
export function nearResident(state,minute,excluded=null){if(!state||Math.abs(state.height)>.7)return null;let best=null;for(const r of RESIDENTS){if(r.id===excluded)continue;const p=residentAt(r,minute),d=Math.hypot(p.x-state.x,p.z-state.z);if(d<=2.4&&(!best||d<best.distance))best={id:r.id,name:r.name,job:r.job,activity:p.activity,distance:d}}return best}
export const SOCIAL=Object.freeze({greet:Object.freeze({label:'Begrüssen',gain:3,minute:1}),chat:Object.freeze({label:'Unterhalten',gain:8,minute:5}),topic:Object.freeze({label:'Thema besprechen',gain:6,minute:5}),gift:Object.freeze({label:'Geschenk geben',gain:12,minute:2}),invite:Object.freeze({label:'Zu mir einladen',gain:18,minute:45}),quest:Object.freeze({label:'Wunsch besprechen',gain:4,minute:2})});
export function validateRelations(input){if(input==null)return {};if(typeof input!=='object'||Array.isArray(input))throw Error('Ungültige Bekanntschaften.');const out={};for(const [id,value] of Object.entries(input)){if(!RESIDENTS.some(r=>r.id===id)||!value||!Number.isSafeInteger(value.score)||value.score<0||value.score>100||!Number.isSafeInteger(value.last)||value.last<0)throw Error('Ungültige Bekanntschaft.');out[id]={score:value.score,last:value.last}}return out}
export function relationshipLabel(score=0){return score>=75?'Gute Freunde':score>=40?'Freunde':score>=10?'Bekannt':'Fremd'}
export function socialAction(relations,request,state,minute,now=Date.now()){const result=validateRelations(relations);const rule=Object.hasOwn(SOCIAL,request?.type)?SOCIAL[request.type]:null;const r=RESIDENTS.find(x=>x.id===request?.id);if(!rule||!r||!Number.isSafeInteger(now)||now<0)throw Error('Ungültige soziale Aktion.');const p=residentAt(r,minute);if(!state||Math.abs(state.height)>.7||Math.hypot(state.x-p.x,state.z-p.z)>2.4)throw Error('Bewohner nicht in Reichweite.');const old=result[r.id];if(old&&now-old.last<30000)throw Error('Bitte 30 Sekunden bis zur nächsten Unterhaltung warten.');result[r.id]={score:Math.min(100,(old?.score||0)+rule.gain),last:now};return {relations:result,minute:(minute+rule.minute)%1440}}
export const CARS=Object.freeze([0,1,2,3].map((i)=>Object.freeze({id:'car-'+i,z:345.5+i*65,color:[0x577eaa,0xb74e47,0xe6e2d6,0x4a555a][i],offset:i*41})));
export function carAt(car,minute){const t=((minute+car.offset)%240+240)%240/240;const z=car.z,a=330,b=534,lane=1.45; // Each car has its own residential road; turn within the road at each end.
 const path=[point(a,z-lane),point(b,z-lane),point(b+1.45,z),point(b,z+lane),point(a,z+lane),point(a-1.45,z),point(a,z-lane)];
 return pathAt(path,t)}

const residentTopics=Object.freeze({
 lea:'Ich kümmere mich um die Beete im Park. Im Frühling halte ich Ausschau nach den ersten Wildblumen.',
 noah:'In der Werkstatt ist einiges los. Heute nehme ich mir noch Zeit für eine Probefahrt.',
 mia:'Am Markt treffe ich jeden Tag andere Leute. Morgens mag ich es dort am liebsten.',
 elias:'Als Kurier bin ich ständig unterwegs. Am Dorfplatz mache ich gern eine kurze Pause.',
 sara:'Ich sammle im Park Ideen für neue Blumensträusse. Die Farben ändern sich mit der Jahreszeit.',
 luca:'Ich bin oft am Markt. Dort hört man immer zuerst, was im Dorf los ist.'
});

export function residentDialogue(resident,minute,score=0){
 const greeting=minute<600?'Guten Morgen!':minute>=1080?'Guten Abend!':'Hoi!';
 const opening=greeting+' '+(score>=40?'Schön, dass du wieder da bist.':score>=10?'Schön, dich wiederzusehen.':'Ich bin '+resident.name+'.');
 const chat=({
  'Unterwegs zur Arbeit':'Ich bin gerade auf dem Weg zur Arbeit. Ein kurzer Schwatz geht aber.',
  'Auf dem Heimweg':'Ich mache mich langsam auf den Heimweg. Schön, dich noch zu treffen.',
  'Zuhause / Nachtruhe':'Hier draussen ist es jetzt schön ruhig. Ich bleibe nur noch kurz.',
  'Feierabend':'Für heute habe ich Feierabend. Jetzt nehme ich mir etwas Zeit für mich.'
 })[resident.activity]??residentTopics[resident.id];
 return {opening,greet:'Freut mich auch. Wir sehen uns bestimmt wieder im Tal.',chat};
}

// RC152 conversation topics with memory: each resident has three topics, deeper ones need friendship.
export const TOPICS=Object.freeze({
 lea:[{id:'beete',label:'Deine Beete im Park',min:0,text:'Die Beete brauchen im Frühling viel Pflege, dafür blüht es den ganzen Sommer. Giessen am Morgen ist das halbe Geheimnis.'},{id:'saatgut',label:'Saatgut-Tipps',min:10,text:'Für den Anfang: Samen am Markt kaufen, säen, täglich giessen. Nach drei Tagen kannst du ernten – und am Markt verkaufen.'},{id:'traumgarten',label:'Dein Traumgarten',min:40,text:'Irgendwann möchte ich einen grossen Gemeinschaftsgarten fürs ganze Dorf. Du wärst mein erster Helfer, versprochen.'}],
 noah:[{id:'werkstatt',label:'In der Werkstatt',min:0,text:'Heute kam ein Auto mit seltsamem Geräusch. Meistens ist es etwas Kleines – man muss nur genau hinhören.'},{id:'auto',label:'Mein Auto pflegen',min:10,text:'Regelmässiger Service spart Geld. Und nie mit fast leerem Tank losfahren, das rächt sich immer.'},{id:'probefahrt',label:'Deine Probefahrt',min:40,text:'Die Strecke am See entlang ist meine Lieblingsrunde. Wenn du magst, fahren wir sie einmal zusammen.'}],
 mia:[{id:'markt',label:'Am Markt',min:0,text:'Morgens ist am Markt am meisten los. Frisches Gemüse und Fisch gehen immer am schnellsten weg.'},{id:'preise',label:'Gute Preise erzielen',min:10,text:'Selbstgekochte Gerichte bringen am Markt am meisten. Und wer freundlich ist, bekommt Stammkunden.'},{id:'stand',label:'Dein eigener Stand',min:40,text:'Ich spare für einen grösseren Marktstand. Dann stelle ich deine Ernte gleich vorne hin.'}],
 elias:[{id:'kurier',label:'Als Kurier unterwegs',min:0,text:'Ich kenne jede Strasse im Tal. Die ruhigste Route geht am Park vorbei, die schnellste über den Dorfplatz.'},{id:'pakete',label:'Lustige Pakete',min:10,text:'Einmal habe ich einen Gartenzwerg geliefert, der grösser war als ich. Der Empfänger war begeistert.'},{id:'pause',label:'Deine Lieblingspause',min:40,text:'Am Seeufer, kurz vor Sonnenuntergang. Da sitze ich, schaue aufs Wasser und vergesse alle Pakete.'}],
 sara:[{id:'blumen',label:'Blumen der Saison',min:0,text:'Jede Jahreszeit hat ihre Farben. Im Herbst liebe ich die warmen Töne, im Frühling das frische Grün.'},{id:'strauss',label:'Einen Strauss binden',min:10,text:'Weniger ist mehr: drei Sorten, locker gebunden. Und die Stiele schräg anschneiden, dann hält er länger.'},{id:'fest',label:'Blumen fürs Dorffest',min:40,text:'Fürs nächste Dorffest mache ich die Dekoration. Komm unbedingt vorbei, es wird wunderschön.'}],
 luca:[{id:'dorfnews',label:'Was gibt es Neues?',min:0,text:'Am Markt hört man alles zuerst. Neulich hat jemand ein riesiges Gemüsebeet angelegt, heisst es.'},{id:'verkauf',label:'Verkaufstipps',min:10,text:'Freundlich bleiben, ehrlich bleiben. Und kleine Geschenke an Nachbarn zahlen sich immer aus.'},{id:'plaene',label:'Deine Pläne',min:40,text:'Ich möchte irgendwann einen kleinen Dorfladen führen. Mit Produkten von hier, von Leuten wie dir.'}]
});
export function availableTopics(residentId,score=0,remembered=[]){
 return (TOPICS[residentId]||[]).filter(t=>score>=t.min).map(t=>({...t,remembered:remembered.includes(t.id)}));
}
export function topicDialogue(resident,topicId,remembered=[]){
 const topic=(TOPICS[resident.id]||[]).find(t=>t.id===topicId);
 if(!topic)return null;
 const again=remembered.includes(topicId);
 return {topic,again,text:(again?'Darüber haben wir schon gesprochen – schön, dass es dich weiter interessiert. ':'')+topic.text};
}
