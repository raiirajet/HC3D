import {tapMatches} from './professional-ux.js';
import {livePlacement} from './valley-living.js';
import {footprint} from './core.js';
import {photoFor,photoPath} from './photo-materials.js';
import {isQuaternius} from './characters/quaternius-spec.js';
import {importQuaternius} from './characters/quaternius-assets.js';
import {extensionStrip,expansionLimit} from './display-geometry.js';
import buildInfo from '../package.json';
import {setGameDisplay,preferLandscape,setLandscape} from './game-display.js';
import {ROUTES,activityState,activityTarget,milestones} from './valley-activities.js';
import {plots,area,quote,buildingZone,RULES} from './valley-core.js';
import {openValley,listValley,createValley,buyValley,restoreValley,buildValley,saveLife} from './valley-storage.js';
import {valleyScene} from './valley-scene.js';
import {characterPreview} from './valley-character-preview.js';
import {makeDesign,inspectDesign,evaluatePlacement,decodeHousePackage} from './valley-house.js';
import './valley.css';
import {uiIcon} from './menu-ui.js';
import {hudPreferences} from './premium-ui.js';
import {PROFILE_COLORS,PROFILE_OPTIONS,profile,CHARACTER_PRESETS,randomCharacter} from './valley-world-life.js';
import {ECONOMY,ITEMS,CAPACITY,inventory,ruleFor,tradeSite,tradeSummary,FURNITURE_PRICES} from './valley-economy.js';
import {object as createProjectObject,rooms,contains,materials} from './core.js';
import {findFurniturePosition,furnitureFits} from './studio-next.js';
import {renovationSummary,buildStageSummary,retainFurniture} from './valley-next.js';
import {HOURS,isOpen,RESIDENTS,relationshipLabel,residentDialogue,residentAt} from './valley-town.js';
import {climateAt,SEASONS,MAX_DAY} from './valley-climate.js';
import {MODELS,CAR_PAINTS,TANK,vehicleRule,homeParking} from './valley-vehicle.js';
import {JOBS,career,dailyCount,rewardType,targetFor} from './valley-jobs.js';
import {FAMILY_COSTS,ageLabel,familyPosition} from './valley-family.js';
import {starterClaimed,starterOptions,STARTER_CASH} from './valley-starter.js';
import {QUALITY,loadQuality} from './valley-presentation.js';
import {drawMinimap,destinations} from './valley-minimap.js';
import {activeMoodlets,initialWishes,checkWishes,WISH_POOL} from './valley-moods.js';
const fmt=n=>new Intl.NumberFormat('de-CH').format(n);
export async function openValleyMode(app,onBack,{designs=[],preferredDesignId=null,onRenovate=null}={}){
 let db,world,closed=false,busy=false,s=null,q=null,selected='HC-01',requestId=crypto.randomUUID();const root=document.createElement('section');root.className='valley';root.innerHTML='<div class="valley-head"><button id="vBack">‹ Hausplaner</button><div class="hcValleyBrand"><img class="hcBrandEmblem" src="./brand/homecraft-emblem.webp" alt="" width="34" height="34"><span><strong>HomeCraft Valley</strong><small> SPIELLAND · DASHBOARD</small></span></div><button id="vOverview">Karte</button></div><div class="valley-body"><div class="valley-map"><div id="vScene"></div><div class="valley-caption">Grün: Eigentum / Startfläche · gestrichelt: Reserve / Bauzone · Gold: Kaufvorschau</div><button id="vFocus">Grundstück ansehen</button><div id="vLifeHud" hidden><div class="vLifeTop"><span id="vLifeLocation">Draussen</span><span id="vLifeTime">08:00</span><span id="vModelState" aria-live="polite"></span><span id="vLifeBalance"></span><button id="vDashboard" aria-label="Dashboard öffnen">☰ Dashboard</button></div><div id="vClimateHud" aria-label="Spielkalender und Wetter"></div><div id="vCarHud" hidden></div><div id="vJobHud" hidden></div><div id="vActivityHud" hidden></div><div id="vMiniWrap" hidden><canvas id="vMiniMap" width="300" height="200" aria-label="Karte der Spielwelt"></canvas><span id="vNavInfo"></span></div><div id="vMoodletsBar" class="vMoodletsBar"></div><div id="vNeeds"></div><section id="vDashboardPanel" hidden role="dialog" aria-label="HomeCraft Dashboard"><header class="vDashHeader"><div><small>HOMECRAFT VALLEY</small><h2>Mein Dashboard</h2></div><button id="vDashboardClose">✕ Zurück</button></header><div id="vDashStats"></div><div id="vWishesCard" class="vWishesCard"></div><div id="vStarterCard" hidden><div><strong>Dein kostenloses Starterpaket</strong><small>5’000 HC · Auto · Haustier · Vorräte · Bekanntschaft</small></div><button id="vStarter">Geschenk öffnen</button></div><div class="vDashCategory"><h3>🏠 Mein Zuhause &amp; Alltag</h3><div class="vDashGrid"><button id="vCharacter"><b>♙</b><strong>Meine Figur</strong><small>Aussehen &amp; Sichtbarkeit</small></button><button id="vFurnish" hidden><b>⌂</b><strong>Einrichten</strong><small>Möbel kaufen &amp; umstellen</small></button><button id="vInventory" hidden><b>▣</b><strong>Inventar</strong><small>Vorräte &amp; Gegenstände</small></button><button id="vFamily" hidden><b>♥</b><strong>Haushalt</strong><small>Familie &amp; Haustiere</small></button><button id="vProperty"><b>⌂</b><strong>Mein Eigentum</strong><small>Haus, Auto &amp; Zutritt</small></button></div></div><div class="vDashCategory"><h3>🏙️ Nachbarschaft &amp; Karriere</h3><div class="vDashGrid"><button id="vPeople" hidden><b>♧</b><strong>Bewohner</strong><small>Kontakte &amp; NPCs</small></button><button id="vJobs" hidden><b>★</b><strong>Karriere</strong><small>Berufe &amp; Aufträge</small></button><button id="vCar" hidden><b>▰</b><strong>Mobilität</strong><small>Mein Auto &amp; Service</small></button><button id="vActivities"><b>✦</b><strong>Spielmodi &amp; Ziele</strong><small>Routen · Rekorde · Erfolge</small></button></div></div><div class="vDashCategory"><h3>⚙️ Welt &amp; Einstellungen</h3><div class="vDashGrid"><button id="vNav"><b>⌖</b><strong>Navigation</strong><small>Karte &amp; Ziele</small></button><button id="vWeather"><b>☀</b><strong>Wetter</strong><small>Kalender &amp; Jahreszeiten</small></button><button id="vPhoto"><b>◉</b><strong>Fotomodus</strong><small>Perspektive &amp; Belichtung</small></button><button id="vGraphics"><b>⚙</b><strong>Grafik</strong><small>Qualität &amp; Leistung</small></button><button id="vSound"><b>♫</b><strong>Sound</strong><small>Musiklos · Spielgeräusche</small></button></div></div><button id="vDashBuild" class="vPrimary">Speichern &amp; Grundstück / Bauen</button></section><div class="vLifeExtras vContextActions"><button id="vTrade" hidden></button><button id="vLiveFurnish" hidden>Einrichten</button><button id="vJobStep" hidden>Aufgabe</button><button id="vDrive" hidden>Einsteigen</button><button id="vCarCamera" hidden>Kamera</button><button id="vWalkCamera">Kamera</button><button id="vRun">Rennen</button><button id="vJump">Springen</button><button id="vTalk" hidden></button><button id="vVisit" hidden>Ort entdecken</button></div><div id="vEconomyPanel" hidden role="dialog" aria-label="Spielland Menü"><div class="hcValleyPanelHead"><h3 id="vEconomyTitle"></h3><button id="vEconomyClose" aria-label="Schliessen">✕</button></div><p id="vEconomyInfo"></p><div id="vEconomyActions"></div><div class="hcValleyPanelFoot"><button id="vEconomyDashboard">Zum Dashboard</button></div></div><section id="vPhotoPanel" hidden><strong>Fotomodus</strong><label>Brennweite / Sichtfeld<input id="vPhotoFov" type="range" min="28" max="75" value="48"></label><label>Belichtung<input id="vPhotoExposure" type="range" min=".6" max="1.6" step=".05" value="1.05"></label><button id="vPhotoSave">Foto speichern</button><button id="vPhotoClose">Zurück zum Spiel</button><small id="vPhotoStatus" role="status"></small></section><div id="vCharacterPanel" hidden role="dialog" aria-label="Deine Figur"><div class="hcValleyPanelHead"><h3>Deine Figur</h3><button id="vCharacterClose" aria-label="Figur bearbeiten schliessen">✕</button></div><div id="vProfilePreview" aria-label="Charaktervorschau"></div><div id="vProfileFields"></div><label class="vAvatarToggle"><input id="vHideAvatar" type="checkbox"> Spielfigur in Spielansicht ausblenden</label><button id="vCharacterDone">Übernehmen</button><button id="vCharacterCancel">Abbrechen / Dashboard</button></div><p id="vLifeNotice" role="status"></p><div id="vDesktopControlsHint" class="vDesktopControlsHint">WASD: Laufen · E: Interagieren · Leertaste: Springen · Shift: Rennen</div><div class="vLifeControls"><div id="vJoystick" role="group" aria-label="Bewegungssteuerung"><div id="vStick"></div></div><button id="vInteract" disabled>Interagieren</button></div><button id="vEndLife" hidden>Bauen / Speichern</button></div></div><aside class="valley-panel"><div id="vSetup"><h2>Dein Land. Dein Zuhause.</h2><label>Spielstand laden<select id="vSaves"><option value="">Neues Spiel</option></select></label><div id="vNew"><label>Name<input id="vName" maxlength="80" value="Mein Zuhause"></label><label>Spieltyp<select id="vMode"><option value="life">Leben</option><option value="sandbox">Sandbox</option></select></label><label>Startparzelle<select id="vPlot"></select></label><div class="valley-stat"><strong>500 m²</strong><small>Startland kostenlos · 250’000 HC Test-Startguthaben · zusätzlich kostenloses Starterpaket im Lebensmodus</small></div><button id="vCreate" class="vPrimary">Welt starten</button></div><button id="vLoad">Spielstand öffnen</button><label class="vImport">Sicherung importieren<input id="vImport" type="file" accept=".json,application/json"></label></div><div id="vOwned" hidden><small>DEIN GRUNDSTÜCK</small><h2 id="vTitle"></h2><div class="valley-stats"><div class="valley-stat"><small>Eigentum</small><strong id="vArea"></strong></div><div class="valley-stat"><small>Guthaben</small><strong id="vBalance"></strong></div></div><p id="vSize"></p><button class="vPrimary" id="vStartLife">▶ Spielen &amp; erkunden</button><button id="vOpenStartDashboard">Dashboard &amp; Figur einrichten</button><button id="vStartGift" class="vGift" hidden>🎁 Kostenloses Starterpaket öffnen</button><h3>Land erweitern</h3><p>50 HC pro neuem m² · kein Echtgeld</p><label>Grenze<select id="vSide"><option value="right">Rechts / Osten</option><option value="left">Links / Westen</option><option value="back">Hinten / Süden</option></select></label><label>Zusätzliche Meter<input id="vMeters" type="number" min="0" max="50" step="1" value="4"></label><input id="vMeterSlider" type="range" min="0" max="50" step="1" value="4" aria-label="Zusätzliche Meter – Live-Vorschau"><div class="vLandPreview"><svg id="vLandPreview" role="img" aria-label="Grundstück und hinzugekaufte Fläche" viewBox="0 0 280 190"></svg><div class="vLandLegend"><span>Grün: Eigentum</span><span>Gold: neue Fläche</span></div><button id="vFocusQuote" disabled>3D-Kaufvorschau ansehen</button></div><p id="vQuote" class="valley-quote" role="status" aria-live="polite"></p><button id="vBuy" class="vPrimary" disabled>Erweiterung kaufen</button><button id="vCancel">Vorschau zurücksetzen</button><details><summary>Buchungsjournal</summary><ol id="vLedger"></ol></details><button id="vExport">Spielstand sichern</button><button id="vSwitch">Spielstände wechseln</button><section class="valley-house"><small>HAUSINTEGRATION</small><h3>Mein Haus</h3><p id="vHouseCurrent"></p><label>Entwurf aus Hausplaner<select id="vDesign"><option value="">Entwurf auswählen</option></select></label><button id="vPreviewHouse">Hausvorschau</button><label class="vImport">Hauspaket importieren<input id="vHouseImport" type="file" accept=".json,application/json"></label><button id="vMoveHouse" hidden>Platziertes Haus verschieben</button><button id="vRenovate" hidden>Umbau im Hausplaner</button><div id="vPlacement" hidden><p>Position relativ zur Bauzone · Meter</p><div class="valley-stats"><label>Ost / West<input id="vHouseX" type="number" step="0.1" min="-50" max="100"></label><label>Nord / Süd<input id="vHouseZ" type="number" step="0.1" min="-50" max="100"></label></div><label>Drehung<select id="vHouseRot"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label><p id="vHouseCheck" role="status" class="valley-quote"></p><div id="vBuildSummary" class="valley-note"></div><button id="vKeepFurniture" hidden>Fehlende bestehende Möbel übernehmen</button><button id="vPlaceHouse" class="vPrimary" disabled>Haus platzieren</button><button id="vCancelHouse">Vorschau abbrechen</button></div><p class="valley-note">Gebäudeplatzierung in dieser Entwicklungsphase kostenlos. Erster spielbarer Lebensmodus verfügbar. Grundstücksflächen aus dem Entwurf werden nicht importiert. Spielstände werden lokal unverschlüsselt gespeichert.</p></section></div><p id="vMessage" role="status" aria-live="polite"></p></aside></div>';app.replaceChildren(root);const $=id=>root.querySelector('#'+id);
 const icons={vCharacter:'user',vFurnish:'furniture',vInventory:'archive',vFamily:'heart',vProperty:'home',vPeople:'users',vJobs:'briefcase',vCar:'car',vActivities:'flag',vNav:'map',vWeather:'sun',vPhoto:'photo',vGraphics:'settings',vSound:'volume'};for(const [id,icon] of Object.entries(icons)){const b=$(id)?.querySelector('b');if(b){b.innerHTML=uiIcon(icon);b.setAttribute('aria-hidden','true')}}for(const heading of root.querySelectorAll('.vDashCategory h3'))heading.textContent=heading.textContent.replace(/^[^\p{L}\p{N}]+/u,'');$('vDashboard').innerHTML=uiIcon('menu')+'<span>Dashboard</span>';$('vDashboardClose').innerHTML=uiIcon('back')+' Zurück';$('vCharacterClose').onclick=()=>{closeProfile();openDashboard()};const dash=$('vDashboardPanel');dash.insertBefore($('vWishesCard'),$('vDashBuild'));
 const settings=document.createElement('details');settings.className='hcHudSettings';settings.innerHTML='<summary>Spielanzeige & Steuerung</summary><label>Joystick-Grösse <input id="hcJoySize" type="range" min="76" max="144" step="4"></label><label>Joystick-Deckkraft <input id="hcJoyOpacity" type="range" min="25" max="100" step="5"></label><label class="hcHudCheck"><input id="hcShowNeeds" type="checkbox"> Bedürfnisse anzeigen</label><label class="hcHudCheck"><input id="hcShowDiagnostics" type="checkbox"> Technische Modelldetails anzeigen</label>'; $('vDashBuild').before(settings);let pref;try{pref=hudPreferences(JSON.parse(localStorage.getItem('homecraft.hudPreferences')||'{}'))}catch{pref=hudPreferences()}const setHud=()=>{root.style.setProperty('--hc-joy-size',pref.size+'px');root.style.setProperty('--hc-joy-opacity',String(pref.opacity/100));root.classList.toggle('hc-hide-needs',!pref.needs);root.classList.toggle('hc-show-diagnostics',pref.diagnostics);$('hcJoySize').value=pref.size;$('hcJoyOpacity').value=pref.opacity;$('hcShowNeeds').checked=pref.needs;$('hcShowDiagnostics').checked=pref.diagnostics;};setHud();settings.addEventListener('input',()=>{pref=hudPreferences({size:Number($('hcJoySize').value),opacity:Number($('hcJoyOpacity').value),needs:$('hcShowNeeds').checked,diagnostics:$('hcShowDiagnostics').checked});setHud();try{localStorage.setItem('homecraft.hudPreferences',JSON.stringify(pref))}catch{}});
 const mapButton=document.createElement('button');mapButton.type='button';mapButton.className='hcMapZoom';mapButton.setAttribute('aria-label','Minikarte vergrössern');mapButton.setAttribute('aria-pressed','false');mapButton.innerHTML=uiIcon('fit');$('vMiniWrap').append(mapButton);mapButton.onclick=()=>{const on=root.classList.toggle('hc-map-expanded');mapButton.setAttribute('aria-pressed',String(on));mapButton.setAttribute('aria-label',on?'Minikarte verkleinern':'Minikarte vergrössern')};
 const dialogue=document.createElement('dialog');
 dialogue.id='vConversation';
 dialogue.setAttribute('aria-labelledby','vConversationName');
 dialogue.innerHTML=`<header><div><strong id="vConversationName"></strong><small id="vConversationRole"></small></div><button id="vConversationClose" type="button" autofocus>Schliessen</button></header>
 <div id="vConversationLines" aria-live="polite"></div>
 <div id="vConversationChoices"><button type="button" data-topic="greet">Freut mich!</button><button type="button" data-topic="chat">Wie läuft dein Tag?</button></div>
 <small id="vConversationStatus" role="status"></small>`;
 $('vLifeHud').append(dialogue);
 let conversation=null,conversationCooldown=null;
 let activeWishes=initialWishes(3);
 const recentActions={};
 function triggerAction(actionKey){
  if(!actionKey)return;
  if(actionKey==='drinkCoffee'||actionKey==='buyCoffee')recentActions.coffee=Date.now();
  if(actionKey==='familyPlay'||actionKey==='pet')recentActions.pet=Date.now();
  if(actionKey==='social'||actionKey==='talk'||actionKey==='greet'||actionKey==='chat')recentActions.social=Date.now();
  const {remaining,fulfilled}=checkWishes(activeWishes,actionKey);
  if(fulfilled){
   activeWishes=remaining;
   world?.playSound('success');
   checkpointLife('wish_'+fulfilled.id);
  }
  if(lastHud)lifeHud(lastHud);
 }
 const message=t=>{$('vMessage').textContent=t};const freshId=()=>crypto.randomUUID();let draft=null,info=null,placement=null,houseRequest=null,playing=false,sessionPending=null,lifeSaving=false,autoTimer=null,profileOpen=false,economyOpen=false,dashboardOpen=false,ambientOn=false,lastHud=null,lifeKeys=new Set(),lifePointer=null;const importedDesigns=new Map();for(const p of designs)$('vDesign').add(new Option(p.name,p.id));if(designs.some(p=>p.id===preferredDesignId))$('vDesign').value=preferredDesignId;$('vPreviewHouse').disabled=!designs.length;
 const close=()=>{if(conversation){closeConversation();return}if(photoOpen){closePhoto();return}if(profileOpen){closeProfile();openDashboard();return}if(economyOpen){closeEconomy();openDashboard();return}if(dashboardOpen){closeDashboard();return}if(playing){openDashboard();return}if(sessionPending){endLife();return}if(busy){message('Speichervorgang läuft.');return}closed=true;panelWatch.disconnect();world?.destroy();db?.close();onBack()};$('vBack').onclick=close;
 const select=id=>{if(s){message('Dieses Spiel besitzt '+s.plotId+'. Andere Parzellen sind nicht kaufbar.');return}selected=id;$('vPlot').value=id;world?.update(null,selected,null)};
 function makeWorld(seed){world?.destroy();world=null;try{world=valleyScene($('vScene'),seed,select);world.update(s,selected,q);if(s){world.setBuilding(s.building);world.focus(s.plotId);showHouse();$('vFocusQuote').disabled=!q}}catch(e){$('vScene').textContent='3D-Ansicht nicht verfügbar. Grundstücksverwaltung bleibt nutzbar.';console.error(e)}}
 for(const p of plots())$('vPlot').add(new Option(p.id+' · 500 m² · Gehweganschluss',p.id));$('vPlot').onchange=e=>select(e.target.value);$('vOverview').onclick=()=>world?.overview();$('vFocus').onclick=()=>world?.focus(s?.plotId||selected);
 let saves=[];async function refresh(){saves=await listValley(db);$('vSaves').replaceChildren(new Option('Neues Spiel',''),...saves.map(x=>new Option(x.name+' · '+x.plotId+' · '+fmt(area(x.rect))+' m²',x.id)));$('vSaves').onchange();} $('vSaves').onchange=()=>{const old=$('vSaves').value;$('vNew').hidden=!!old;$('vLoad').hidden=!old};
 function drawLandPreview(save,offer){const svg=$('vLandPreview'),plot=plots().find(p=>p.id===save.plotId),r=save.rect,R=plot.reserve,k=Math.min(240/R.w,150/R.d),ox=(280-R.w*k)/2,oy=12,X=x=>ox+(x-R.x)*k,Y=z=>oy+(z-R.z)*k;
 const rect=(r,fill,stroke,dash='')=>'<rect x="'+X(r.x)+'" y="'+Y(r.z)+'" width="'+r.w*k+'" height="'+r.d*k+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
 const strip=offer?extensionStrip(r,offer.target,offer.side):null,target=offer?.target||r;
 svg.innerHTML=rect(R,'#e9eee7','#87998d','5 3')+rect(r,'#6f9866','#345c3d')+(strip?rect(strip,'#efbe52','#936611'):'')+rect(target,'none','#405d45','3 2')+'<text x="140" y="181" text-anchor="middle" fill="currentColor" font-size="12">'+target.w+' × '+target.d+' m · '+fmt(area(target))+' m²</text>';
 }
 function recalc(){q=null;$('vBuy').disabled=true;$('vFocusQuote').disabled=true;if(!s)return;const side=$('vSide').value,reserve=plots().find(p=>p.id===s.plotId).reserve,max=Math.min(50,expansionLimit(s,reserve,side)),raw=$('vMeters').value,n=Number(raw);$('vMeters').max=max;$('vMeterSlider').max=max;$('vMeterSlider').value=String(Math.max(0,Math.min(max,Number.isFinite(n)?n:0)));$('vMeterSlider').disabled=max===0;
 try{if(raw===''||n===0){$('vQuote').textContent='Keine Erweiterung ausgewählt · '+fmt(area(s.rect))+' m² Eigentum';$('vBuy').textContent='Erweiterung kaufen'}else{q=quote(s,side,n);$('vQuote').textContent=fmt(q.oldArea)+' → '+fmt(q.newArea)+' m² · +'+fmt(q.delta)+' m² | '+fmt(q.cost)+' HC | Rest: '+fmt(q.remaining)+' HC'+(q.remaining<0?' · Guthaben reicht nicht':'');$('vBuy').disabled=busy||q.remaining<0;$('vBuy').textContent='Kaufen · '+fmt(q.cost)+' HC';$('vFocusQuote').disabled=!world}}catch(e){$('vQuote').textContent=e.message+' Maximal '+max+' m auf dieser Seite.';$('vBuy').textContent='Erweiterung kaufen'}drawLandPreview(s,q);world?.update(s,selected,q)}

 function owned(value){s=value;q=null;resetHouse();showHouse();$('vSetup').hidden=true;$('vOwned').hidden=false;$('vTitle').textContent=s.name+' · '+s.plotId;$('vArea').textContent=fmt(area(s.rect))+' m²';$('vBalance').textContent=fmt(s.balance)+' HC';$('vStartGift').hidden=s.mode!=='life'||starterClaimed(s.ledger);$('vStartGift').disabled=!world;const b=buildingZone(s.rect);$('vSize').textContent=s.rect.w+' × '+s.rect.d+' m · Bauzone '+fmt(area(b))+' m² · Reserve maximal 2’000 m²';$('vLedger').replaceChildren(...s.ledger.slice().reverse().map(e=>{const li=document.createElement('li');li.textContent=e.type==='starter'?'Startland +500 m² · kostenlos'+(e.amount?' · Testbonus +'+fmt(e.amount)+' HC':''):ruleFor(e.type)?ruleFor(e.type).label+' · '+(e.amount>0?'+':'')+fmt(e.amount)+' HC':'+'+fmt(e.delta)+' m² · '+fmt(e.amount)+' HC';return li}));recalc()}
 async function action(fn){if(busy||!db||closed)return;busy=true;root.setAttribute('aria-busy','true');for(const id of ['vCreate','vLoad','vBuy','vSwitch','vImport','vExport','vPlaceHouse'])$(id).disabled=true;message('');try{await fn()}catch(e){message(e.message||'Speichern fehlgeschlagen.')}finally{busy=false;root.removeAttribute('aria-busy');for(const id of ['vCreate','vLoad','vSwitch','vImport','vExport'])$(id).disabled=false;if(s){recalc();if(draft)checkHouse()}}}
 $('vCreate').onclick=()=>action(async()=>{const input={id:requestId,name:$('vName').value,mode:$('vMode').value,seed:1,plotId:selected};const value=await createValley(db,input);requestId=freshId();owned(value);makeWorld(value.seed);message('Spielstand gespeichert. 500 m² wurden einmalig zugeteilt.')});
 $('vLoad').onclick=()=>action(async()=>{const value=(await listValley(db)).find(x=>x.id===$('vSaves').value);if(!value)throw Error('Spielstand nicht gefunden.');owned(value);makeWorld(value.seed);message('Spielstand geladen.')});
 $('vSide').onchange=()=>{if(!s)return;const max=expansionLimit(s,plots().find(p=>p.id===s.plotId).reserve,$('vSide').value);$('vMeters').value=String(Math.min(max,Math.max(0,Number($('vMeters').value)||0)));recalc()};$('vMeters').oninput=()=>{if(s)recalc()};$('vMeterSlider').oninput=()=>{$('vMeters').value=$('vMeterSlider').value;recalc()};$('vFocusQuote').onclick=()=>{if(q)world?.focusQuote(q)};$('vCancel').onclick=()=>{$('vMeters').value='0';recalc();message('Vorschau verworfen. Nichts gekauft.')};
 $('vBuy').onclick=()=>{if(busy||!q||q.remaining<0)return;const offer=q;if(!confirm('Zusätzliche '+fmt(offer.delta)+' m² für '+fmt(offer.cost)+' HC kaufen?'))return;const id=freshId();action(async()=>{const value=await buyValley(db,offer,id);$('vMeters').value='0';owned(value);message('Kauf erfolgreich gespeichert.');})};
 $('vSwitch').onclick=()=>action(async()=>{await refresh();resetHouse();s=null;q=null;requestId=freshId();$('vSetup').hidden=false;$('vOwned').hidden=true;$('vSaves').value='';$('vSaves').onchange();makeWorld(1)});
 $('vExport').onclick=()=>{if(!s)return;const url=URL.createObjectURL(new Blob([JSON.stringify({format:'homecraft-valley-v1',save:s},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=s.id+'-valley.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)};
 $('vImport').onchange=()=>{const file=$('vImport').files[0];if(!file)return;action(async()=>{try{if(file.size>4000000)throw Error('Sicherung zu gross.');const data=JSON.parse(await file.text());if(data.format!=='homecraft-valley-v1')throw Error('Unbekanntes Sicherungsformat.');await restoreValley(db,data.save);await refresh();message('Sicherung importiert.')}finally{$('vImport').value=''}})};

 function showHouse(){const b=s?.building;$('vStartLife').disabled=!world;$('vOpenStartDashboard').disabled=!world;$('vStartGift').disabled=!world;$('vHouseCurrent').textContent=b?b.design.source.name+' · Hausrevision '+b.revision+' · '+b.design.source.levels.length+' Geschoss(e)':'Noch kein Haus platziert.';$('vMoveHouse').hidden=!b;$('vRenovate').hidden=!b||!onRenovate;$('vPreviewHouse').disabled=(!designs.length&&!importedDesigns.size)||!world}
 function resetHouse(){draft=null;info=null;placement=null;houseRequest=null;$('vPlacement').hidden=true;world?.setPreview(null)}
 function transform(){const zone=buildingZone(s.rect);return {x:zone.x+Number($('vHouseX').value),z:zone.z+Number($('vHouseZ').value),rotation:Number($('vHouseRot').value)}}
 function checkHouse(){if(!draft||!s)return;$('vPlaceHouse').disabled=true;try{if(!$('vHouseX').value||!$('vHouseZ').value)throw Error('Bitte beide Positionswerte eingeben.');if(!world)throw Error('3D-Vorschau ist nicht verfügbar.');const t=transform(),bounds=world.positionPreview(t);if(!bounds)throw Error('3D-Vorschau fehlt.');placement=evaluatePlacement(s,draft,t,bounds,info);world.stylePreview(placement.ok);const margins=Object.entries(placement.margins).map(([k,v])=>({west:'W',east:'O',north:'N',south:'S'})[k]+': '+v.toFixed(2)+' m').join(' · ');$('vHouseCheck').textContent=(placement.ok?'✓ Platzierung gültig. ':'✕ '+placement.errors.join(' '))+' | Hülle '+placement.width.toFixed(2)+' × '+placement.depth.toFixed(2)+' m | '+margins+(placement.warnings.length?' | Hinweise: '+placement.warnings.join(' '):'');$('vHouseCheck').dataset.valid=String(placement.ok);$('vPlaceHouse').disabled=busy||!placement.ok}catch(e){placement=null;$('vHouseCheck').textContent=e.message;$('vHouseCheck').dataset.valid='false'}}
 function startHouse(d,t){if(!world||!s)throw Error('3D-Vorschau nicht verfügbar.');resetHouse();const details=inspectDesign(d.source),zone=buildingZone(s.rect);const summary=renovationSummary(s.building?.design,d),stage=buildStageSummary(d);$('vKeepFurniture').hidden=!s.building||!summary.removed;$('vBuildSummary').textContent=stage.map(q=>q.name+': '+q.count+' '+q.unit).join(' · ')+(s.building?' · Möbel: '+summary.retained+' erhalten, '+summary.added+' neu, '+summary.removed+' entfallen':'');t=t||{x:zone.x+zone.w/2,z:zone.z+zone.d/2,rotation:0};world.setPreview(d,t);draft=d;info=details;houseRequest=freshId();$('vHouseX').value=(t.x-zone.x).toFixed(2);$('vHouseZ').value=(t.z-zone.z).toFixed(2);$('vHouseRot').value=String(t.rotation);$('vPlacement').hidden=false;world.focus(s.plotId);checkHouse()}
 $('vPreviewHouse').onclick=()=>{if(busy)return;try{const key=$('vDesign').value,imported=importedDesigns.get(key);if(imported){startHouse(imported);return}const p=designs.find(p=>p.id===key);if(!p)throw Error('Bitte zuerst einen Hausentwurf auswählen.');startHouse(makeDesign(p,freshId()))}catch(e){resetHouse();message(e.message)}};
 $('vHouseImport').onchange=async()=>{const input=$('vHouseImport'),file=input.files[0],saveId=s?.id;if(!file)return;try{if(busy||closed||!s)return;if(file.size>2000000)throw Error('Hauspaket zu gross.');const d=decodeHousePackage(await file.text());if(closed||busy||s?.id!==saveId)return;if(importedDesigns.size>=20)throw Error('Maximal 20 Hauspakete pro Sitzung.');const key='package:'+freshId();importedDesigns.set(key,d);$('vDesign').add(new Option(d.source.name+' · Paket',key));$('vDesign').value=key;showHouse();startHouse(d);message('Hauspaket geladen. Erst nach Bestätigung wird es platziert.')}catch(e){message(e.message)}finally{input.value=''}};
 $('vMoveHouse').onclick=()=>{if(busy||!s?.building)return;try{startHouse(s.building.design,s.building.transform)}catch(e){resetHouse();message(e.message)}};
 for(const id of ['vHouseX','vHouseZ','vHouseRot'])$(id).oninput=()=>{houseRequest=freshId();checkHouse()};
 $('vCancelHouse').onclick=()=>{if(!busy)resetHouse()};
 $('vKeepFurniture').onclick=()=>{if(busy||!draft||!s?.building)return;try{const t=transform(),q=retainFurniture(s.building.design,draft,freshId());if(!q.count){message('Keine zusätzlichen Möbel passen in den neuen Grundriss. '+q.skipped.join(' · '));return}startHouse(q.design,t);message(q.count+' Möbel übernommen. '+(q.skipped.length?'Nicht übernommen: '+q.skipped.join(' · '):'Alle passenden Möbel erhalten.'))}catch(e){message(e.message)}};
 $('vPlaceHouse').onclick=()=>{if(busy||!draft||!placement?.ok)return;checkHouse();const diff=renovationSummary(s.building?.design,draft);if(!placement?.ok||!confirm(s.building?'Bisheriges Haus ersetzen? '+diff.retained+' Objekte bleiben, '+diff.removed+' entfallen, '+diff.added+' kommen hinzu. Spielinventar, Guthaben, Haushalt und Fahrzeug bleiben erhalten.':'Haus auf dem Grundstück platzieren?'))return;const request={saveId:s.id,plotId:s.plotId,landRevision:s.revision,buildingRevision:s.building?.revision||0,design:draft,transform:transform(),requestId:houseRequest};action(async()=>{const v=await buildValley(db,request);s=v;resetHouse();world.setBuilding(v.building);showHouse();message('Hausrevision '+v.building.revision+' gespeichert. Originalentwurf unverändert.')})};
 $('vRenovate').onclick=()=>{if(busy||!s?.building||!onRenovate)return;if(!confirm('Eine separate Umbaukopie im Hausplaner öffnen? Das platzierte Haus bleibt erhalten.'))return;try{onRenovate(s.building.design.source,()=>{closed=true;world?.destroy();db?.close()})}catch(e){message(e.message)}};

 const needsNames={hunger:'🍔 Sättigung',energy:'⚡ Energie',hygiene:'🧼 Hygiene',comfort:'🛋 Komfort'};
 for(const [key,name] of Object.entries(needsNames)){const row=document.createElement('div');row.className='vNeed';const label=document.createElement('span');label.textContent=name;const bar=document.createElement('progress');bar.id='vNeed-'+key;bar.max=100;bar.value=85;bar.setAttribute('aria-label',name);row.append(label,bar);$('vNeeds').append(row)}
 let mapOn=true,mapMode='town',navTarget='home';function updateMap(h){$('vMiniWrap').hidden=!mapOn;if(!mapOn)return;const info=drawMinimap($('vMiniMap'),s,h,mapMode,navTarget);$('vNavInfo').textContent=info?info.label+' · '+Math.round(info.distance)+' m · '+info.direction+' · Luftlinie':'Karte · N oben'}
 function lifeHud(h){lastHud=h;const model=$('vModelState'),state=h.characterOrigin?.startsWith('rowan-v20-lod')?'Rowan V20 · LOD '+h.characterOrigin.at(-1)+' (RC96)':h.characterOrigin?.startsWith('rowan-v15-lod')?'Rowan V15 · LOD '+h.characterOrigin.at(-1)+' (Ersatz)':h.characterOrigin?.startsWith('rowan-v14-lod')?'Rowan V14 · LOD '+h.characterOrigin.at(-1)+' (Pilot)':h.characterOrigin?.startsWith('rowan-v13-lod')?'Rowan V13 · LOD '+h.characterOrigin.at(-1)+' (Pilot)':h.characterOrigin?.startsWith('rowan-v12-lod')?'Rowan V12 · LOD '+h.characterOrigin.at(-1)+' (Pilot)':h.characterOrigin?.startsWith('rowan-v11-lod')?'Rowan V11 · LOD '+h.characterOrigin.at(-1)+' (Pilot)':h.characterOrigin==='rowan-v6'?'Rowan V6 (Ersatz)':h.characterOrigin==='rowan-v5'?'Rowan V5 (Ersatz)':h.characterOrigin==='rowan-v4'?'Rowan V4 (Ersatz)':h.characterOrigin==='rowan-fallback'?'Rowan-Ersatz':h.characterRig==='procedural-skinned'?'3D Standard ✓':h.characterRig==='toon-articulated'?'Cartoon':h.characterError?'Ersatzmodell':'3D lädt …';const modelText=buildInfo.version.replace('1.0.0-rc.','RC')+' · '+state;if(model.textContent!==modelText)model.textContent=modelText;model.title=h.characterError||((h.characterOrigin||'')+' · '+(h.characterTriangles||0)+' Dreiecke');const active=h.activities?.active,target=activityTarget(h.activities);$("vActivityHud").hidden=!active;$("vVisit").hidden=!h.activityNear;$("vVisit").disabled=lifeSaving||!!h.action||h.driving;if(active)$("vActivityHud").textContent=ROUTES[active.id].name+" · "+(active.index+1)+"/"+ROUTES[active.id].points.length+" · "+target.label+" · "+Math.round(Math.hypot(target.x-h.state.x,target.z-h.state.z))+" m";updateMap(h);if(dashboardOpen)refreshDashboard(h);$('vDashboard').disabled=profileOpen||economyOpen;root.classList.toggle('valley-submenu-open',profileOpen||economyOpen);$('vNav').disabled=lifeSaving||profileOpen||economyOpen;$('vGraphics').disabled=lifeSaving||profileOpen||economyOpen||h.driving;$('vLifeBalance').textContent=fmt(h.balance)+' HC';$('vTrade').hidden=!h.site;$('vTrade').textContent=(h.site==='work'?'Jobbörse':'Markt')+(h.site&&!isOpen(h.site,h.needs.minute)?' · geschlossen':'');$('vTrade').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vInventory').hidden=s.mode!=='life';$('vInventory').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vPeople').hidden=s.mode!=='life';$('vPeople').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vTalk').hidden=!h.resident;$('vTalk').textContent=h.resident?h.resident.name+' ansprechen':'';$('vTalk').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vLifeLocation').textContent=h.inside?h.level:'Draussen';const m=Math.floor(h.needs.minute);$('vLifeTime').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');const c=h.climate;if(c)$('vClimateHud').textContent=c.seasonName+' · Tag '+c.seasonDay+'/7 · Jahr '+c.year+' · '+c.name+' · '+c.temperature+' °C';$('vWeather').disabled=lifeSaving||!!h.action||profileOpen||economyOpen||h.driving;$('vCar').hidden=s.mode!=='life'||h.driving;$('vCar').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vDrive').hidden=!h.carNear&&!h.driving;$('vDrive').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vDrive').textContent=h.driving?'Aussteigen':'Einsteigen';$('vCarCamera').hidden=!h.driving;$('vCarCamera').disabled=lifeSaving;$('vCarCamera').textContent='Kamera: '+({chase:'Folge',orbit:'frei',cockpit:'Cockpit'})[h.carCamera];$('vWalkCamera').hidden=h.driving;$('vWalkCamera').textContent='Kamera: '+({orbit:'3D',first:'Ich',top:'Oben'})[h.walkCamera];$('vRun').hidden=h.driving||h.inside;$('vRun').textContent=h.running?'Gehen':'Rennen';$('vJump').hidden=h.driving||h.inside;$('vJump').disabled=!!h.action;$('vFamily').hidden=s.mode!=='life'||h.driving;$('vFamily').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vJobs').hidden=s.mode!=='life'||h.driving;$('vJobs').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vJobStep').hidden=!h.jobNear;$('vJobStep').disabled=lifeSaving||!!h.action||profileOpen||economyOpen;$('vJobHud').hidden=!h.job;if(h.job){const t=targetFor(h.job),distance=Math.round(Math.hypot(t.x-h.state.x,t.z-h.state.z));$('vJobHud').textContent=JOBS[h.job.kind].name+' · '+(h.job.index+1)+'/3 · '+t.label+' · '+distance+' m · Ziel '+t.x+'/'+t.z;}$('vCarHud').hidden=!h.driving;if(h.driving)$('vCarHud').textContent=Math.round(h.speed)+' km/h · Tank '+h.car.fuel.toFixed(1)+'/'+TANK+' L · Zustand '+Math.round(100-h.car.wear)+' %';$('vCharacter').disabled=!!h.driving||lifeSaving;$('vPeople').hidden=s.mode!=='life'||h.driving;$('vInventory').hidden=s.mode!=='life'||h.driving;$('vFurnish').hidden=s.mode!=='life'||!s.building||h.driving;$('vLiveFurnish').hidden=s.mode!=='life'||!s.building||!h.inside||h.driving;for(const k of Object.keys(needsNames))$('vNeed-'+k).value=h.needs[k];const moodBar=$('vMoodletsBar');if(moodBar){moodBar.replaceChildren();for(const m of activeMoodlets(h.needs,recentActions)){const pill=document.createElement('span');pill.className='vMoodletPill '+m.mood;pill.textContent=m.icon+' '+m.label;pill.title=m.desc;moodBar.append(pill)}}$('vInteract').disabled=!h.near||!!h.action;$('vInteract').textContent=h.action?h.action+' …':h.near||'Interagieren';if(h.message){$('vLifeNotice').textContent=h.message;if(h.message.endsWith(' abgeschlossen.'))triggerAction(h.message.replace(' abgeschlossen.',''));}}
 function stopInput(){lifeKeys.clear();world?.setRunning(false);lifePointer=null;$('vStick').style.transform='translate(0px,0px)';world?.setLifeInput(0,0)}
 function keyInput(){const x=(lifeKeys.has('d')||lifeKeys.has('arrowright')?1:0)-(lifeKeys.has('a')||lifeKeys.has('arrowleft')?1:0),y=(lifeKeys.has('w')||lifeKeys.has('arrowup')?1:0)-(lifeKeys.has('s')||lifeKeys.has('arrowdown')?1:0);world?.setLifeInput(x,y)}
 function onKey(e){if(!playing)return;if(e.type==='keydown'&&e.key==='Escape'&&!e.repeat){e.preventDefault();close();return}if(e.target?.closest?.('input,select,textarea,[contenteditable="true"]')){if(e.type==='keyup'){lifeKeys.delete(e.key.toLowerCase());keyInput()}return}if(conversation||profileOpen||economyOpen||dashboardOpen||lifeSaving||photoOpen)return;const k=e.key.toLowerCase();if(k===' '&&e.type==='keydown'&&!e.repeat){world.jump();e.preventDefault();return}if(k==='e'&&e.type==='keydown'&&!e.repeat){if(lastHud?.resident&&!lastHud.near)openConversation();else world.lifeInteract();e.preventDefault();return}if(!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return;e.preventDefault();if(e.type==='keydown')lifeKeys.add(k);else lifeKeys.delete(k);keyInput()}
 function bindKeys(on){const fn=on?'addEventListener':'removeEventListener';window[fn]('keydown',onKey);window[fn]('keyup',onKey);window[fn]('blur',stopInput);document[fn]('visibilitychange',stopInput)}
 const joy=$('vJoystick');function joyMove(e){if(lifePointer!==e.pointerId)return;const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,range=r.width*.32,len=Math.hypot(dx,dy),scale=Math.min(1,range/Math.max(.001,len));$('vStick').style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';world?.setLifeInput(dx*scale/range,-dy*scale/range)}
 joy.onpointerdown=e=>{if(!playing||profileOpen||economyOpen||dashboardOpen||lifeSaving||photoOpen||lifePointer!==null)return;lifePointer=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)};joy.onpointermove=joyMove;joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(lifePointer===e.pointerId)stopInput()};
 $('vInteract').onclick=()=>{if(!profileOpen&&!economyOpen&&!dashboardOpen&&!lifeSaving)world?.lifeInteract()};
 root.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('button').disabled)world?.playSound('tap')},true);
 $('vStartLife').onclick=()=>{if(busy||!world||!s||sessionPending)return;try{resetHouse();q=null;world.update(s,selected,null);root.classList.add('valley-playing');setGameDisplay(true);$('vLifeHud').hidden=false;$('vNeeds').hidden=s.mode==='sandbox';$('vLifeNotice').textContent='';playing=true;ambientOn=world.soundSettings().ambient;world.startLife(s,lifeHud);bindKeys(true);autoTimer=setInterval(()=>checkpointLife(),15000);document.addEventListener('visibilitychange',visibilitySave)}catch(e){playing=false;root.classList.remove('valley-playing');setGameDisplay(false);$('vLifeHud').hidden=true;world?.stopLife();message(e.message)}};
 async function endLife(){if(busy||lifeSaving)return;closeConversation();closePhoto();if(profileOpen)closeProfile();if(economyOpen)closeEconomy();if(dashboardOpen)closeDashboard();if(playing){clearInterval(autoTimer);autoTimer=null;document.removeEventListener('visibilitychange',visibilitySave);stopInput();bindKeys(false);sessionPending=world.stopLife();playing=false}if(!sessionPending)return;lifeSaving=true;$('vEndLife').disabled=true;$('vEndLife').hidden=false;$('vLifeNotice').textContent='Lebensstand wird gespeichert …';try{s=await saveLife(db,s.id,sessionPending);sessionPending=null;$('vEndLife').hidden=true;root.classList.remove('valley-playing');setGameDisplay(false);$('vLifeHud').hidden=true;world.focus(s.plotId);owned(s);message('Lebensstand gespeichert.')}catch(e){$('vEndLife').hidden=false;$('vLifeNotice').textContent='Speichern fehlgeschlagen: '+e.message+' – erneut versuchen.'}finally{lifeSaving=false;$('vEndLife').disabled=false}}

 function visibilitySave(){if(document.hidden)checkpointLife()}
 async function checkpointLife(type=null,social=null,jobAction=null,familyAction=null,starter=null,activity=null,furnitureChange=null){if(!playing||lifeSaving||profileOpen||economyOpen||dashboardOpen||photoOpen||!world||!s||(conversation&&!social))return;const session=world.lifeSnapshot();if(!session)return;if(type){const r=ruleFor(type);if(!r?.furniture&&!r?.wish){if(!tradeSite(type,lastHud?.site)||lastHud?.action||lastHud?.driving)return;}session.trade={type,id:freshId()};if(!type.startsWith('wish_'))triggerAction(type);}if(furnitureChange)session.furnitureChange=furnitureChange;if(social){if(lastHud?.resident?.id!==social.id||lastHud?.action)return;session.social=social;triggerAction('social');}if(jobAction){if(lastHud?.driving||lastHud?.action)return;session.jobAction=jobAction}if(familyAction){if(lastHud?.driving||lastHud?.action)return;session.familyAction=familyAction;triggerAction(familyAction.type);}if(starter){if(lastHud?.driving||lastHud?.action)return;session.starter=starter}if(activity){if(lastHud?.driving||lastHud?.action)return;session.activity=activity}lifeSaving=true;stopInput();world.pauseLife(true,{preserveJump:true});$('vEndLife').disabled=true;$('vTrade').disabled=true;try{const before=s, v=await saveLife(db,s.id,session);s=v;if(type||social||jobAction||familyAction||starter||activity||furnitureChange)world.playSound(v.balance<before.balance?'spend':familyAction&&familyAction.type==='play'?'pet':'success');world.acknowledgeLife(v,{replaceNeeds:!!type||!!social||!!jobAction||!!familyAction||!!starter});$('vLifeNotice').textContent=type?ruleFor(type).label+' · '+tradeSummary(type):social?'':jobAction?(jobAction.type==='cancel'?'Auftrag abgebrochen.':jobAction.type==='start'?'Auftrag angenommen. Folge der goldenen Markierung.':v.life.job?(v.life.job.errors>(before.life?.job?.errors||0)?'Noch nicht richtig. Versuche es erneut.':'Station abgeschlossen. Nächstes Ziel aufsuchen.'):'Auftrag abgeschlossen · +'+fmt(v.balance-before.balance)+' HC'):familyAction?'Haushalt aktualisiert'+(v.balance!==before.balance?' · '+fmt(v.balance-before.balance)+' HC':'')+'.':starter?'Starterpaket erhalten · +5’000 HC':activity?(activity.type==='cancel'?'Route beendet.':v.life.activities.active?'Route aktiv · folge der Markierung.':'Route abgeschlossen!'):furnitureChange?.action==='finish'?'Oberflächen gespeichert.':'';return v}catch(e){world?.playSound('deny');if(social)throw e;$('vLifeNotice').textContent='Speichern fehlgeschlagen: '+e.message}finally{lifeSaving=false;world.pauseLife(!!conversation);$('vEndLife').disabled=false;if(lastHud)lifeHud(lastHud);if(dashboardRequested){dashboardRequested=false;openDashboard()}}}
 function refreshDashboard(h){const bag=inventory(s),members=h.family?.members||[],car=h.car;const stats=$('vDashStats');stats.replaceChildren();for(const [label,value] of [['Guthaben',fmt(h.balance)+' HC'],['Grundstück',fmt(area(s.rect))+' m²'],['Inventar',Object.values(bag).reduce((a,b)=>a+b,0)+'/12'],['Fahrzeug',car?MODELS[car.model].name:'Keines'],['Haushalt',members.length+' Mitglieder'],['Kontakte',Object.keys(h.relations||{}).length]]){const box=document.createElement('div'),a=document.createElement('small'),b=document.createElement('strong');a.textContent=label;b.textContent=value;box.append(a,b);stats.append(box)}const wishesCard=$('vWishesCard');if(wishesCard){wishesCard.replaceChildren();const title=document.createElement('h4');title.textContent='🌟 Aktuelle Wünsche & Lebensziele';const list=document.createElement('div');list.className='vWishList';for(const w of activeWishes){const item=document.createElement('div');item.className='vWishItem';const left=document.createElement('strong');left.textContent=w.icon+' '+w.label;const right=document.createElement('span');right.className='vWishReward';right.textContent='+'+w.reward+' HC';item.append(left,right);list.append(item)}wishesCard.append(title,list)}$('vStarterCard').hidden=s.mode!=='life'||starterClaimed(s.ledger);$('vStarter').disabled=!!h.driving||!!h.action||lifeSaving}
 let dashboardRequested=false;function openDashboard(){if(!playing||profileOpen||economyOpen||photoOpen||conversation||!lastHud)return;if(lifeSaving){dashboardRequested=true;return}dashboardRequested=false;stopInput();dashboardOpen=true;world.pauseLife(true);$('vDashboardPanel').hidden=false;root.classList.add('valley-dashboard-open');refreshDashboard(lastHud);$('vDashboardClose').focus({preventScroll:true})}
 function closeDashboard(){dashboardRequested=false;if(!dashboardOpen)return;dashboardOpen=false;$('vDashboardPanel').hidden=true;root.classList.remove('valley-dashboard-open');world?.pauseLife(false);$('vDashboard').focus({preventScroll:true})}
 $('vDashboard').onclick=openDashboard;$('vDashboardClose').onclick=closeDashboard;$('vOpenStartDashboard').onclick=()=>{$('vStartLife').click();if(playing)openDashboard()};
 function openStarter(){if(!dashboardOpen||lifeSaving||lastHud?.driving||lastHud?.action||starterClaimed(s.ledger))return;const h=lastHud,o=starterOptions(s,inventory(s),h.car,h.family||{members:[]});closeDashboard();stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent='Dein Willkommenspaket';$('vEconomyInfo').textContent='Einmal pro Spielstand · kostenlos · +5’000 HC · bis zu 4 Proviant und 2 Kaffee. '+(o.car?'Valley City mit vollem Tank am eigenen Stellplatz. ':'Dein bestehendes Auto bleibt erhalten. ')+(o.pet?'Wähle ein Haustier.':'Dein Haushalt hat bereits drei Haustiere.');const list=$('vEconomyActions');list.replaceChildren();const field=(label,node)=>{const l=document.createElement('label');l.textContent=label;l.append(node);list.append(l);return node},pet=document.createElement('select');pet.add(new Option('Katze','cat'));pet.add(new Option('Hund','dog'));field('Haustier',pet);const name=field('Tiername',document.createElement('input'));name.value='Milo';name.maxLength=32;pet.disabled=name.disabled=!o.pet;const friend=document.createElement('select');for(const r of RESIDENTS)friend.add(new Option(r.name+' · '+r.job,r.id));field('Erste Bekanntschaft (mindestens 25 Punkte)',friend);const b=document.createElement('button');b.textContent='Kostenlos erhalten';b.className='vPrimary';b.onclick=()=>{if(!name.value.trim())return;const a={pet:pet.value,name:name.value.trim(),friend:friend.value};closeEconomy();checkpointLife(null,null,null,null,a)};list.append(b);$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 $('vStarter').onclick=openStarter;$('vStartGift').onclick=()=>{$('vStartLife').click();if(playing){openDashboard();openStarter()}};
 $('vEconomyDashboard').onclick=()=>{closeEconomy();openDashboard()};
 let cleanupLivePlacement=null;
 function closeEconomy(){if(!economyOpen)return;cleanupLivePlacement?.();cleanupLivePlacement=null;world?.endFurnishPreview();root.classList.remove('valley-furnishing');economyOpen=false;$('vEconomyPanel').hidden=true;world?.pauseLife(false);if(lastHud)lifeHud(lastHud)}
 
 
 const FURNITURE_CATALOG = [
  {kind:'sofa', name:'Sofa', icon:'🛋️', cat:'living'},
  {kind:'armchair', name:'Sessel', icon:'🪑', cat:'living'},
  {kind:'chair', name:'Holzstuhl', icon:'🪑', cat:'living'},
  {kind:'table', name:'Esstisch', icon:'🪑', cat:'living'},
  {kind:'coffee', name:'Couchtisch', icon:'☕', cat:'living'},
  {kind:'tv', name:'Fernseher', icon:'📺', cat:'living'},
  {kind:'plant', name:'Zimmerpflanze', icon:'🌿', cat:'living'},
  {kind:'lamp', name:'Stehlampe', icon:'💡', cat:'living'},
  {kind:'rug', name:'Wollteppich', icon:'🧶', cat:'living'},
  {kind:'bench', name:'Sitzbank', icon:'🪑', cat:'living'},
  {kind:'bed', name:'Doppelbett', icon:'🛏️', cat:'bedroom'},
  {kind:'single', name:'Einzelbett', icon:'🛏️', cat:'bedroom'},
  {kind:'wardrobe', name:'Kleiderschrank', icon:'🚪', cat:'bedroom'},
  {kind:'cabinet', name:'Kommode', icon:'🗄️', cat:'bedroom'},
  {kind:'shelf', name:'Bücherregal', icon:'📚', cat:'bedroom'},
  {kind:'desk', name:'Schreibtisch & PC', icon:'💻', cat:'bedroom'},
  {kind:'kitchen', name:'Küchenzeile', icon:'🍳', cat:'kitchen'},
  {kind:'fridge', name:'Kühlschrank', icon:'🧊', cat:'kitchen'},
  {kind:'oven', name:'Backofen', icon:'🔥', cat:'kitchen'},
  {kind:'hob', name:'Kochfeld', icon:'🍳', cat:'kitchen'},
  {kind:'sink', name:'Spülbecken', icon:'🚰', cat:'kitchen'},
  {kind:'bath', name:'Badewanne', icon:'🛁', cat:'bath'},
  {kind:'shower', name:'Duschkabine', icon:'🚿', cat:'bath'},
  {kind:'toilet', name:'Toilette / WC', icon:'🚽', cat:'bath'},
  {kind:'basin', name:'Waschtisch', icon:'🧴', cat:'bath'},
  {kind:'washer', name:'Waschmaschine', icon:'🧺', cat:'bath'},
  {kind:'mirror', name:'Wandspiegel', icon:'🪞', cat:'bath'}
 ];

 function openLivePlacement(floor,original,action,price=0){
  if(!economyOpen||lifeSaving||!world.beginFurnishPreview(floor.id))return;
  root.classList.add('valley-furnishing');const list=$('vEconomyActions');list.replaceChildren();$('vEconomyTitle').textContent=original.name+' · Platzierung';
  $('vEconomyInfo').textContent=action==='add'?'Erst platzieren, dann '+fmt(price)+' HC bezahlen.':'Möbel verschieben · kostenlos.';
  let o={...original},magnet=true,last=null,drag=null;
  const section=document.createElement('section');section.className='vFurnishSection vLivePlacement';list.append(section);
  const pts=floor.walls.flatMap(w=>[w.a,w.b]),x0=Math.min(...pts.map(q=>q.x))-.4,y0=Math.min(...pts.map(q=>q.y))-.4,w=Math.max(1,Math.max(...pts.map(q=>q.x))-x0+.4),h=Math.max(1,Math.max(...pts.map(q=>q.y))-y0+.4);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',[x0,y0,w,h].join(' '));svg.setAttribute('aria-label','Grundriss: Möbel antippen und ziehen');svg.classList.add('vPlacementPlan');section.append(svg);
  const ns='http://www.w3.org/2000/svg',shape=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
  const fields=document.createElement('div');fields.className='vPlacementFields';section.append(fields);
  const field=(name,key)=>{const l=document.createElement('label');l.textContent=name;const e=document.createElement('input');e.type='number';e.step=key==='rotation'?'5':'.05';e.setAttribute('aria-label',name);l.append(e);fields.append(l);return e};const x=field('X (m)','x'),y=field('Y (m)','y'),rot=field('Drehung °','rotation');
  const options=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=true;options.append(check,document.createTextNode(' Wandmagnet & automatische Drehung'));section.append(options);
  const msg=document.createElement('p');msg.setAttribute('role','status');section.append(msg);
  const row=document.createElement('div');row.className='vPlacementButtons';section.append(row);
  const button=(name,fn,primary=false)=>{const b=document.createElement('button');b.type='button';b.textContent=name;if(primary)b.className='vPrimary';b.onclick=fn;row.append(b);return b};
  const apply=button(action==='add'?'Kaufen · '+fmt(price)+' HC':'Position speichern',async()=>{if(!last?.report.ok||lifeSaving)return;const change={action,levelId:floor.id,object:last.candidate};closeEconomy();await checkpointLife(action==='add'?'furnBuy_'+original.kind:null,null,null,null,null,null,change)},true);
  button('90° drehen',()=>{o.rotation=(o.rotation+90)%360;magnet=false;check.checked=false;update(o)});
  button('Abbrechen',()=>{closeEconomy();openFurnish(floor.id)});
  function update(point){
   try{last=livePlacement(s,floor.id,o,point,{magnet,previous:last?.hit,player:lastHud?.state});o={...last.candidate};x.value=Number(o.x.toFixed(3));y.value=Number(o.y.toFixed(3));rot.value=Number(o.rotation.toFixed(2));const color=last.report.ok?(last.report.issues.length?'#c08c28':'#1ca577'):'#dd4c64';svg.replaceChildren(shape('rect',{x:x0,y:y0,width:w,height:h,fill:'#e4e6e2'}));
    for(const a of floor.walls)svg.append(shape('line',{x1:a.a.x,y1:a.a.y,x2:a.b.x,y2:a.b.y,stroke:'#46575a','stroke-width':a.thickness}));
    for(const a of floor.walls)for(const z of a.openings){const len=Math.hypot(a.b.x-a.a.x,a.b.y-a.a.y),at=t=>({x:a.a.x+(a.b.x-a.a.x)*t/len,y:a.a.y+(a.b.y-a.a.y)*t/len}),u=at(z.t-z.width/2),v=at(z.t+z.width/2);svg.append(shape('line',{x1:u.x,y1:u.y,x2:v.x,y2:v.y,stroke:z.type==='door'?'#efe5ce':'#9bcedb','stroke-width':a.thickness+.015}))}
    for(const a of floor.objects.filter(a=>!a.hidden&&a.id!==o.id))svg.append(shape('polygon',{points:footprint(a).map(q=>q.x+','+q.y).join(' '),fill:'#9ba7a7',stroke:'#667878','stroke-width':.025}));
    svg.append(shape('polygon',{points:footprint(o).map(q=>q.x+','+q.y).join(' '),fill:color,'fill-opacity':.55,stroke:color,'stroke-width':.06}));const a=o.rotation*Math.PI/180,sign=o.mirrorY?-1:1;svg.append(shape('line',{x1:o.x,y1:o.y,x2:o.x-Math.sin(a)*sign*o.depth*.65,y2:o.y+Math.cos(a)*sign*o.depth*.65,stroke:'#245eba','stroke-width':.065}));
    msg.textContent=last.report.issues[0]?.message||'Platz frei';msg.dataset.state=last.report.ok?(last.report.issues.length?'warning':'clear'):'blocked';apply.disabled=!last.report.ok||(action==='add'&&s.balance<price);world.previewLiveFurniture(o,last.report,action==='move');
   }catch(e){last=null;apply.disabled=true;msg.textContent=e.message}
  }
  function fromSvg(e){const m=svg.getScreenCTM();if(!m)return null;const q=svg.createSVGPoint();q.x=e.clientX;q.y=e.clientY;const p=q.matrixTransform(m.inverse());return {x:p.x,y:p.y}}
  svg.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();svg.setPointerCapture(e.pointerId);drag=e.pointerId;const q=fromSvg(e);if(q)update(q)};svg.onpointermove=e=>{if(drag===e.pointerId){const q=fromSvg(e);if(q)update(q)}};svg.onpointerup=svg.onpointercancel=()=>{drag=null};
  const numeric=()=>{if(![x,y,rot].every(e=>e.value!==''&&Number.isFinite(e.valueAsNumber))){apply.disabled=true;return}o.rotation=((rot.valueAsNumber%360)+360)%360;update({x:x.valueAsNumber,y:y.valueAsNumber})};x.onchange=y.onchange=rot.onchange=numeric;check.onchange=()=>{magnet=check.checked;update(o)};
  // World canvas raycast works while the placement panel is open; the SVG is the touch fallback.
  const canvas=root.querySelector('#vScene canvas');if(canvas){const onWorld=e=>{if(!root.classList.contains('valley-furnishing')||!section.isConnected){canvas.removeEventListener('pointerdown',onWorld,true);canvas.removeEventListener('pointermove',onWorld,true);return}if(e.type==='pointerdown'){if(e.button!==0)return;drag=e.pointerId;try{canvas.setPointerCapture(e.pointerId)}catch{}}else if(drag!==e.pointerId||!e.buttons)return;e.preventDefault();e.stopImmediatePropagation();const q=world.furnishPoint(e.clientX,e.clientY);if(q)update(q)};canvas.addEventListener('pointerdown',onWorld,true);canvas.addEventListener('pointermove',onWorld,true);cleanupLivePlacement=()=>{canvas.removeEventListener('pointerdown',onWorld,true);canvas.removeEventListener('pointermove',onWorld,true);try{if(drag!==null&&canvas.hasPointerCapture(drag))canvas.releasePointerCapture(drag)}catch{}}}
  update(o);
 }
 function openFurnish(levelId=null){
  if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action||lastHud?.driving||s.mode!=='life'||!s.building)return;
  stopInput();
  economyOpen=true;
  world.pauseLife(true);
  $('vEconomyTitle').textContent='Möbel & Einrichten · Live-Kaufmodus';
  $('vEconomyInfo').textContent='Guthaben: '+fmt(s.balance)+' HC · Neue Möbel kaufen, drehen oder für 70% verkaufen.';
  const list=$('vEconomyActions');
  list.replaceChildren();
  const b=s.building, p=b.design.source, floor=p.levels.find(l=>l.id===(typeof levelId==='string'?levelId:lastHud?.state?.level))||p.levels[0], objs=floor.objects||[];
  const floorSelect=document.createElement('select');floorSelect.setAttribute('aria-label','Geschoss wählen');for(const l of p.levels)floorSelect.add(new Option(l.name,l.id));floorSelect.value=floor.id;floorSelect.onchange=()=>{closeEconomy();openFurnish(floorSelect.value)};list.append(floorSelect);
  $('vEconomyInfo').textContent+=' · Geschoss: '+floor.name;

  const rr=rooms(floor);
  if(rr.length){
   const section=document.createElement('section');section.className='vFurnishSection';
   const title=document.createElement('h4');title.textContent='Boden & Decke · Materialbibliothek';section.append(title);
   const note=document.createElement('p');note.textContent='Gleiche Materialien wie im Hausplaner. Oberflächenwechsel kostenlos; Parkett bleibt nur auf dem Boden.';section.append(note);
   function field(labelText,element){const label=document.createElement('label');label.textContent=labelText;label.append(element);section.append(label);return element}
   const room=field('Raum',document.createElement('select'));room.id='vFinishRoom';for(const r of rr)room.add(new Option(r.name+' · '+r.area.toFixed(1)+' m²',r.id));
   const f=field('Bodenbelag',document.createElement('select')),c=field('Deckenbelag',document.createElement('select'));f.id='vFinishFloor';c.id='vFinishCeiling';
   for(const m of materials){f.add(new Option(m.name,m.id));c.add(new Option(m.name,m.id))}
   const size=field('Texturmass (m)',document.createElement('input')),rotation=field('Verlegerichtung (°)',document.createElement('input'));size.type=rotation.type='number';size.min='.05';size.max='20';size.step='.05';rotation.min='-360';rotation.max='360';rotation.step='5';
   const preview=document.createElement('div');preview.className='vFurnishGrid';section.append(preview);
   function swatches(){preview.replaceChildren();for(const sel of [f,c]){const m=materials.find(m=>m.id===sel.value);if(!m)continue;const item=document.createElement('div');item.className='vFurnishCard';const photo=photoFor(m.id),tile=document.createElement(photo?'img':'div');tile.style.cssText='width:100%;height:72px;border-radius:7px;object-fit:cover;background:'+m.color;if(photo){tile.src=photoPath(photo.asset);tile.alt=m.name}const name=document.createElement('small');name.textContent=m.name;item.append(tile,name);preview.append(item)}}
   function sync(){const r=rr.find(r=>r.id===room.value);if(!r)return;f.value=r.floor;c.value=r.ceiling;size.value=r.tileSize;rotation.value=r.rotation;swatches()}
   room.onchange=sync;f.onchange=()=>{const p=photoFor(f.value);if(p)size.value=p.meters;swatches()};c.onchange=swatches;sync();
   const apply=document.createElement('button');apply.id='vFinishApply';apply.className='vPrimary';apply.type='button';apply.textContent='Oberflächen übernehmen';
   apply.onclick=()=>{if(!size.value||!rotation.value||!size.checkValidity()||!rotation.checkValidity()){ $('vEconomyInfo').textContent='Bitte gültiges Texturmass und gültige Drehung eingeben.';return}const change={action:'finish',levelId:floor.id,roomId:room.value,floor:f.value,ceiling:c.value,tileSize:Number(size.value),rotation:Number(rotation.value)};closeEconomy();checkpointLife(null,null,null,null,null,null,change)};section.append(apply);list.append(section)
  }
  if(objs.length>0){
   const sec=document.createElement('div');
   sec.className='vFurnishSection';
   sec.innerHTML='<h4>🏠 Im Haus vorhanden ('+objs.length+')</h4>';
   const objList=document.createElement('div');
   objList.className='vFurnishExistingList';
   for(const o of objs.filter(o=>Object.hasOwn(FURNITURE_PRICES,o.kind)&&!o.locked&&!o.hidden)){
    const item=FURNITURE_CATALOG.find(c=>c.kind===o.kind)||{name:o.name||o.kind,icon:'🛋️'};
    const row=document.createElement('div');
    row.className='vResidentRow vFurnishRow';
    const label=document.createElement('span');
    label.textContent=item.icon+' '+(o.name||item.name)+' ('+o.x.toFixed(1)+'/'+o.y.toFixed(1)+' m)';
    const btnWrap=document.createElement('div');
    btnWrap.className='vFurnishRowActions';
    const rotBtn=document.createElement('button');
    rotBtn.textContent='Platzieren / drehen';
    rotBtn.type='button';
    rotBtn.onclick=()=>openLivePlacement(floor,o,'move');
    const price=FURNITURE_PRICES[o.kind]||100;
    const refund=Math.round(price*0.7);
    const sellBtn=document.createElement('button');
    sellBtn.textContent='Verkaufen (+'+refund+' HC)';
    sellBtn.type='button';
    sellBtn.onclick=()=>{if(!confirm((o.name||item.name)+' für '+refund+' HC verkaufen?'))return;closeEconomy();checkpointLife('furnSell_'+o.kind,null,null,null,null,null,{action:'remove',objectId:o.id,levelId:floor.id});};
    btnWrap.append(rotBtn,sellBtn);
    row.append(label,btnWrap);
    objList.append(row);
   }
   sec.append(objList);
   list.append(sec);
  }

  const buySec=document.createElement('div');
  buySec.className='vFurnishSection';
  buySec.innerHTML='<h4>🛍️ Möbelkatalog kaufen</h4>';
  
  // Category tabs
  const tabWrap=document.createElement('div');
  tabWrap.className='vFurnishCategoryTabs';
  let activeCat='all';
  const grid=document.createElement('div');
  grid.className='vFurnishGrid';

  function renderGrid(){
   grid.replaceChildren();
   const filtered=activeCat==='all'?FURNITURE_CATALOG:FURNITURE_CATALOG.filter(c=>c.cat===activeCat);
   for(const item of filtered){
    const price=FURNITURE_PRICES[item.kind]||100;
    const card=document.createElement('div');
    card.className='vFurnishCard';
    const title=document.createElement('strong');
    title.textContent=item.icon+' '+item.name;
    const priceTag=document.createElement('span');
    priceTag.className='vFurnishPrice';
    priceTag.textContent=price+' HC';
    const bBtn=document.createElement('button');
    bBtn.type='button';
    bBtn.className='vPrimary';
    bBtn.textContent='Platzieren & kaufen';
    bBtn.disabled=s.balance<price||!Object.hasOwn(FURNITURE_PRICES,item.kind);
    bBtn.onclick=()=>{
     const r=rr[0],center=r?r.points.reduce((q,v)=>({x:q.x+v.x/r.points.length,y:q.y+v.y/r.points.length}),{x:0,y:0}):null;if(!center){$('vEconomyInfo').textContent='Kein geschlossener Raum auf diesem Geschoss.';return}const newObj=findFurniturePosition(floor,item.kind)||createProjectObject(item.kind,center);openLivePlacement(floor,newObj,'add',price);
    };
    card.append(title,priceTag,bBtn);
    grid.append(card);
   }
  }

  const cats=[['all','Alle'],['living','🛋️ Wohnen'],['bedroom','🛏️ Schlafen'],['kitchen','🍳 Küche'],['bath','🚿 Bad']];
  for(const [cId,cName] of cats){
   const tBtn=document.createElement('button');
   tBtn.type='button';
   tBtn.textContent=cName;
   tBtn.className='vFurnishCatBtn'+(activeCat===cId?' active':'');
   tBtn.onclick=()=>{
    activeCat=cId;
    tabWrap.querySelectorAll('.vFurnishCatBtn').forEach(b=>b.classList.remove('active'));
    tBtn.classList.add('active');
    renderGrid();
   };
   tabWrap.append(tBtn);
  }
  buySec.append(tabWrap,grid);
  list.append(buySec);
  renderGrid();

  $('vEconomyPanel').hidden=false;
  lifeHud(lastHud);
 }

 function openEconomy(kind){if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action||s.mode!=='life')return;const bag=inventory(s),total=Object.values(bag).reduce((a,b)=>a+b,0);const choices=kind==='inventory'?['eatSnack','drinkCoffee']:Object.keys(ECONOMY).filter(k=>ECONOMY[k].site===kind&&!ECONOMY[k].vehicle&&!ECONOMY[k].cooldown&&!ECONOMY[k].contract);if(!choices.length)return;stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent=kind==='work'?'Jobbörse · Werkstatt':kind==='meal'?'Markt · Verpflegung':'Dein Inventar';$('vEconomyInfo').textContent=(HOURS[kind]?'Öffnungszeiten '+HOURS[kind].label+' · '+(isOpen(kind,lastHud.needs.minute)?'Geöffnet':'Geschlossen')+' · ':'')+fmt(s.balance)+' HC · '+total+'/'+CAPACITY+' Plätze · '+Object.entries(bag).map(([k,v])=>ITEMS[k]+': '+v).join(' · ');const lastWork=s.ledger.filter(e=>ruleFor(e.type)?.cooldown).at(-1);$('vEconomyActions').replaceChildren(...choices.map(type=>{const r=ruleFor(type),b=document.createElement('button');b.type='button';b.textContent=r.label+' · '+tradeSummary(type);b.disabled=!!r.site&&!isOpen(r.site,lastHud.needs.minute)||s.balance+r.amount<0||r.quantity>0&&total>=CAPACITY||r.quantity<0&&bag[r.item]<1||!!r.cooldown&&(lastHud.needs.energy<Math.abs(r.energy)+5||lastHud.needs.hunger<Math.abs(r.hunger)+5||!!lastWork&&Date.now()-lastWork.time<60000);b.onclick=()=>{if(!confirm(r.label+'? '+tradeSummary(type)))return;closeEconomy();checkpointLife(type)};return b}));$('vEconomyPanel').hidden=false;lifeHud(lastHud);if(kind==='work'&&lastWork&&Date.now()-lastWork.time<60000)$('vEconomyInfo').textContent+=' · Nächste Schicht nach 60 Sekunden; Menü danach neu öffnen.'}
 $('vTrade').onclick=()=>lastHud?.site==='work'?openJobs():openEconomy(lastHud?.site);
 $('vInventory').onclick=()=>openEconomy('inventory');$('vFurnish').onclick=openFurnish;$('vLiveFurnish').onclick=openFurnish;
 $('vEconomyClose').onclick=closeEconomy;
 // A separate backdrop intercepts outside taps without moving the player. Furnishing retains canvas access.
 const backdrop=document.createElement('div');backdrop.className='vPanelBackdrop';backdrop.hidden=true;$('vLifeHud').prepend(backdrop);let panelTap=null;const activePanel=()=>profileOpen?'profile':economyOpen&&!root.classList.contains('valley-furnishing')?'economy':dashboardOpen?'dashboard':null;const updateBackdrop=()=>{backdrop.hidden=!activePanel()};const panelWatch=new MutationObserver(updateBackdrop);panelWatch.observe(root,{attributes:true,attributeFilter:['class']});for(const id of ['vDashboardPanel','vEconomyPanel','vCharacterPanel'])panelWatch.observe($(id),{attributes:true,attributeFilter:['hidden']});backdrop.onpointerdown=e=>{panelTap=e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY,panel:activePanel()}:null};backdrop.onpointercancel=()=>panelTap=null;backdrop.onpointerup=e=>{const a=panelTap;panelTap=null;if(!tapMatches(a,{id:e.pointerId,x:e.clientX,y:e.clientY})||a.panel!==activePanel())return;e.preventDefault();if(a.panel==='profile')closeProfile();else if(a.panel==='economy')closeEconomy();else if(a.panel==='dashboard')closeDashboard()};
 function openPeople(){
  if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action||s.mode!=='life')return;
  stopInput();
  economyOpen=true;
  world.pauseLife(true);
  $('vEconomyTitle').textContent='Bewohner von HomeCraft Valley';
  $('vEconomyInfo').textContent='Bekanntschaften wachsen durch Gespräche. Bewohner leben im westlichen Wohnquartier und besuchen tagsüber den Ortskern.';
  const list=$('vEconomyActions');
  list.replaceChildren();
  for(const person of RESIDENTS){
   const row=document.createElement('div'),score=s.life?.relations?.[person.id]?.score||0;
   row.className='vResidentRow';
   const now=residentAt(person,lastHud.needs.minute);row.textContent=person.name+' · '+person.job+' · '+relationshipLabel(score)+' ('+score+'/100) · '+now.activity;
   list.append(row);
  }
  $('vEconomyPanel').hidden=false;
  lifeHud(lastHud);
 }
 function addDialogueLine(name,text){
  const line=document.createElement('p'),speaker=document.createElement('strong');
  speaker.textContent=name;
  line.append(speaker,document.createTextNode(text));
  const lines=$('vConversationLines');
  lines.append(line);
  lines.scrollTop=lines.scrollHeight;
 }
 function openConversation(){
  if(!playing||conversation||lifeSaving||profileOpen||economyOpen||dashboardOpen||photoOpen)return;
  const resident=world.beginConversation();
  if(!resident)return;
  const relation=s.life?.relations?.[resident.id];
  conversation={resident,lines:residentDialogue(resident,lastHud.needs.minute,relation?.score)};
  stopInput();
  $('vConversationName').textContent=resident.name;
  $('vConversationRole').textContent=resident.job+' · '+relationshipLabel(relation?.score);
  $('vConversationLines').replaceChildren();
  addDialogueLine(resident.name,conversation.lines.opening);world.speakConversation(conversation.lines.opening);
  const wait=relation?.last?Math.max(0,30000-(Date.now()-relation.last)):0;
  const choices=$('vConversationChoices'),status=$('vConversationStatus');
  choices.hidden=wait>0;
  for(const button of choices.querySelectorAll('button'))button.disabled=false;
  status.textContent=wait?'Ihr habt euch gerade unterhalten. In Kürze könnt ihr weiterreden.':'';
  if(wait)conversationCooldown=setTimeout(()=>{choices.hidden=false;status.textContent=''},wait);
  dialogue.showModal();
 }
 function closeConversation(){
  if(!conversation||lifeSaving)return;
  clearTimeout(conversationCooldown);
  conversationCooldown=null;
  conversation=null;
  dialogue.close();
  world.endConversation();
 }
 async function replyToResident(event){
  const button=event.target.closest('button[data-topic]');
  if(!button||!conversation||lifeSaving)return;
  const type=button.dataset.topic,{resident,lines}=conversation;
  const choices=$('vConversationChoices'),closeButton=$('vConversationClose'),status=$('vConversationStatus');
  const buttons=Array.from(choices.querySelectorAll('button'));
  for(const choice of buttons)choice.disabled=true;
  closeButton.disabled=true;
  status.textContent='Antwort wird gespeichert …';
  try{
   const updated=await checkpointLife(null,{id:resident.id,type});
   if(!updated)throw Error('Das Gespräch ist nicht mehr verfügbar.');
   addDialogueLine('Du',button.textContent);
   addDialogueLine(resident.name,lines[type]);world.speakConversation(lines[type]);
   choices.hidden=true;
   const score=updated.life.relations[resident.id].score;
   status.textContent=relationshipLabel(score)+' · '+score+'/100';
  }catch(error){
   status.textContent=error.message;
   for(const choice of buttons)choice.disabled=false;
  }finally{
   closeButton.disabled=false;
   if(choices.hidden)closeButton.focus();
  }
 }
 $('vConversationChoices').onclick=replyToResident;
 $('vConversationClose').onclick=closeConversation;
 dialogue.oncancel=event=>{event.preventDefault();closeConversation()};
 function openWeather(){if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action)return;const c=lastHud?.climate;if(!c)return;stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent='Kalender & Wetter';$('vEconomyInfo').textContent=c.seasonName+' · Tag '+c.seasonDay+'/7 · Jahr '+c.year+' · '+c.name+' · '+c.temperature+' °C';const list=$('vEconomyActions');list.replaceChildren();const forecast=document.createElement('p'),future=climateAt(s.seed,Math.min(MAX_DAY,c.day+Math.floor((lastHud.needs.minute+c.nextIn)/1440)),(lastHud.needs.minute+c.nextIn)%1440);forecast.textContent='Nächster Wetterabschnitt: '+future.name+' in '+Math.ceil(c.nextIn)+' Spielminuten.';list.append(forecast);for(let day=1;day<=3;day++){const noon=climateAt(s.seed,Math.min(MAX_DAY,c.day+day),720),row=document.createElement('p');row.textContent='Spieltag +'+day+' · 12:00 · '+noon.seasonName+' · '+noon.name+' · '+noon.temperature+' °C';list.append(row)}const sound=document.createElement('button');sound.textContent=ambientOn?'Umgebungsgeräusche ausschalten':'Umgebungsgeräusche einschalten';sound.onclick=()=>{ambientOn=world.toggleAmbient();sound.textContent=ambientOn?'Umgebungsgeräusche ausschalten':'Umgebungsgeräusche einschalten'};list.append(sound);if(s.mode==='sandbox')for(const [i,name] of SEASONS.entries()){const b=document.createElement('button');b.textContent=name+' ansehen';b.onclick=()=>{world.previewSeason(i);closeEconomy()};list.append(b)}$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 function openCar(){if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action||lastHud?.driving||s.mode!=='life')return;const h=lastHud,c=h.car,p=homeParking(s.plotId);stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent='Mobilität · Autohaus & Service';$('vEconomyInfo').textContent=c?MODELS[c.model].name+' · '+c.fuel.toFixed(1)+' L · '+c.km.toFixed(2)+' km · Zustand '+Math.round(100-c.wear)+' % · Parkposition '+Math.round(c.x)+' / '+Math.round(c.z)+' · Entfernung '+Math.round(Math.hypot(c.x-h.state.x,c.z-h.state.z))+' m':'Noch kein Fahrzeug. Autohaus am Dorfplatz (329 / 316).';const list=$('vEconomyActions');list.replaceChildren();const info=document.createElement('p');info.textContent='Servicepunkt: 310 / 317 · Dein Stellplatz: '+p.x+' / '+p.z+' · 5 L Treibstoff: 15 HC';list.append(info);if(c){const label=document.createElement('label'),sel=document.createElement('select'),button=document.createElement('button');label.textContent='Lackfarbe · kostenlos';sel.add(new Option('Original',''));for(const [value,name] of Object.entries(CAR_PAINTS))sel.add(new Option(name,value));sel.value=c.paint||'';label.append(sel);button.textContent='Lackierung übernehmen';button.disabled=!h.carNear;button.onclick=async()=>{const next=sel.value||undefined,old=c.paint;closeEconomy();try{world.setCarPaint(next);if(!await checkpointLife())world.setCarPaint(old)}catch(e){$('vLifeNotice').textContent=e.message}};list.append(label,button)}const actions=c?['carSell_'+c.model,'carFuel','carService']:Object.keys(MODELS).map(k=>'carBuy_'+k);for(const type of actions){const rule=vehicleRule(type),b=document.createElement('button');b.textContent=ruleFor(type).label+' · '+tradeSummary(type);b.disabled=s.balance+rule.amount<0||(rule.kind==='buy'?!h.dealer:!h.carNear||(rule.kind==='sell'?!h.dealer:!h.station)||(rule.kind==='fuel'&&c.fuel>TANK-5));b.onclick=()=>{if(confirm(b.textContent+'?')){closeEconomy();checkpointLife(type)}};list.append(b)}$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 $('vCar').onclick=openCar;$('vCarCamera').onclick=()=>world?.cycleCarCamera();$('vWalkCamera').onclick=()=>world?.cycleWalkCamera();$('vRun').onclick=()=>world?.setRunning(!lastHud?.running);$('vJump').onclick=()=>{if(!lifeSaving&&!profileOpen&&!economyOpen&&!dashboardOpen&&!photoOpen)world?.jump()};$('vDrive').onclick=()=>{if(!lifeSaving&&!profileOpen&&!economyOpen&&!dashboardOpen){stopInput();world.toggleDrive()}};
 function openActivities(){if(!playing||lifeSaving||!lastHud||lastHud.driving||lastHud.action)return;stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent='Spielmodi & Ziele';const state=activityState(s.life?.activities),list=$('vEconomyActions');list.replaceChildren();$('vEconomyInfo').textContent='Lebensmodus und Sandbox bleiben erhalten. Wähle eine freiwillige Route; kein Echtgeld und keine Veränderung deiner Besitzrechte.';const add=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;list.append(b)};const act=req=>{closeEconomy();checkpointLife(null,null,null,null,null,req)};if(state.active)add('Aktive Route abbrechen: '+ROUTES[state.active.id].name,()=>act({type:'cancel'}));else for(const [id,r] of Object.entries(ROUTES)){const rec=state.records[id];add(r.name+' · '+r.points.length+' Orte'+(rec?' · '+rec.count+'× abgeschlossen'+(rec.best!==null?' · Bestzeit '+Math.round(rec.best/1000)+' s':''):''),()=>act({type:'start',id}))}for(const m of milestones(s)){const p=document.createElement('p');p.textContent=(m.done?'✓ ':'○ ')+m.label;list.append(p)}$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 let photoOpen=false;function openPhoto(){if(!playing||lifeSaving||!lastHud||lastHud.driving||lastHud.action)return;stopInput();photoOpen=true;world.pauseLife(true);root.classList.add('valley-photo');const p=$('vPhotoPanel');p.hidden=false;$('vPhotoFov').value='48';$('vPhotoExposure').value='1.05';$('vPhotoStatus').textContent='';world.photoSettings({fov:48,exposure:1.05})}function closePhoto(){if(!photoOpen)return;photoOpen=false;root.classList.remove('valley-photo');$('vPhotoPanel').hidden=true;world?.photoSettings();world?.pauseLife(false)}$('vActivities').onclick=openActivities;$('vPhoto').onclick=openPhoto;$('vVisit').onclick=()=>{const a=lastHud?.activities?.active;if(a&&lastHud.activityNear)checkpointLife(null,null,null,null,null,{type:'visit',id:a.id,index:a.index})};$('vPhotoClose').onclick=closePhoto;$('vPhotoFov').oninput=$('vPhotoExposure').oninput=()=>world?.photoSettings({fov:Number($('vPhotoFov').value),exposure:Number($('vPhotoExposure').value)});$('vPhotoSave').onclick=()=>{try{const data=world?.takePhoto();if(!data)return;const a=document.createElement('a');a.href=data;a.download='HomeCraft-Valley-'+Date.now()+'.png';a.click();$('vPhotoStatus').textContent='Bild an Download-Funktion übergeben.'}catch(e){$('vPhotoStatus').textContent='Foto nicht verfügbar: '+e.message}};
 function openPresentation(kind){if(!playing||lifeSaving||profileOpen||economyOpen||!lastHud||kind==='graphics'&&lastHud.driving)return;stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent=kind==='map'?'Karte & Navigation':'Grafik & Leistung';$('vEconomyInfo').textContent=kind==='map'?'Zielrichtung und Luftlinie, keine automatische Routenführung.':'Grafikprofil: '+QUALITY[lastHud.quality||loadQuality()].label+' · '+(lastHud.fps||'–')+' FPS (Momentaufnahme) · '+(lastHud.renderStats?.calls??'–')+' Draw Calls · '+(lastHud.renderStats?.triangles??'–')+' Dreiecke · '+(lastHud.renderStats?.frameMs||'–')+' ms/Frame · P50 '+(lastHud.renderStats?.p50||'–')+' ms · P95 '+(lastHud.renderStats?.p95||'–')+' ms · Renderfaktor '+(lastHud.renderStats?.pixelRatio?.toFixed(2)||'–')+' · '+(lastHud.renderStats?.chunks??0)+' Wiesenabschnitte · '+(lastHud.renderStats?.instances??0)+' Grasbüschel · Texturen (Schätzung): '+((lastHud.renderStats?.textureBytesEstimate||0)/1048576).toFixed(1)+' MiB · Modell-Ladezeit '+(lastHud.renderStats?.modelLoadMs||'–')+' ms';const list=$('vEconomyActions');list.replaceChildren();function add(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;list.append(b)}if(kind==='map'){add(mapOn?'Minimap ausblenden':'Minimap einblenden',()=>{mapOn=!mapOn;closeEconomy()});add(mapMode==='town'?'Gesamte Welt anzeigen':'Dorfkarte anzeigen',()=>{mapMode=mapMode==='town'?'world':'town';mapOn=true;closeEconomy()});for(const d of destinations(s,lastHud))add((navTarget===d.id?'✓ ':'')+d.label,()=>{navTarget=d.id;if(d.id==='lake')mapMode='world';mapOn=true;closeEconomy()});add('Navigation beenden',()=>{navTarget=null;closeEconomy()})}else {add(preferLandscape()?'Bildschirm: Querformat (wechseln)':'Bildschirm: Automatisch (wechseln)',()=>{setLandscape(!preferLandscape());closeEconomy()});for(const [key,q] of Object.entries(QUALITY))add((lastHud.quality===key?'✓ ':'')+q.label+' · '+q.particles+' Wetterpartikel'+(q.shadows?' · Schatten':''),()=>{world.setQuality(key);closeEconomy()})}$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 function openSound(){
   if(!playing||lifeSaving||profileOpen||economyOpen||!world)return;
   stopInput();
   economyOpen=true;
   world.pauseLife(true);
   $('vEconomyTitle').textContent='Sound & Lautstärke';
   $('vEconomyInfo').textContent='Passe Wetter, Umgebung und Spielgeräusche für dieses Gerät an.';
   const list=$('vEconomyActions');
   list.replaceChildren();
   const prefs=world.soundSettings();
   const status=document.createElement('p');
   status.id='vSoundStatus';
   status.setAttribute('role','status');
   const add=(label,k,range=false)=>{
     const row=document.createElement('label'), input=document.createElement('input');
     row.append(label);
     if(range){
       input.type='range';
       input.min=0;
       input.max=1;
       input.step=.01;
       input.value=prefs[k];
       input.setAttribute('aria-valuetext',Math.round(prefs[k]*100)+' %');
     }else{
       input.type='checkbox';
       input.checked=prefs[k];
     }
     input.oninput=()=>{
       const next=world.configureSound({[k]:range?Number(input.value):input.checked});
       ambientOn=next.ambient;
       if(range)input.setAttribute('aria-valuetext',Math.round(next[k]*100)+' %');
       status.textContent='';
     };
     row.append(input);
     list.append(row);
   };
   add('Sound aktiv','enabled');
   add('Umgebung & Wetter','ambient');
   add('Spielgeräusche','effects');
   add('Gesamtlautstärke','master',true);
   add('Lautstärke der Umgebung','ambience',true);
   add('Lautstärke der Spielgeräusche','effectVolume',true);
   const test=document.createElement('button');
   test.textContent='Testton abspielen';
   test.onclick=async()=>{
     test.disabled=true;
     status.textContent='Audio wird geprüft …';
     try{
       const result=await world.testSound();
       const messages={
         playing:'Testton wird abgespielt. Falls du nichts hörst, prüfe die Medienlautstärke und die Audioausgabe deines Geräts.',
         'sound-disabled':'Aktiviere «Sound aktiv», um den Testton zu hören.',
         'effects-disabled':'Aktiviere «Spielgeräusche», um den Testton zu hören.',
         'volume-zero':'Erhöhe die Gesamtlautstärke und die Lautstärke der Spielgeräusche.',
         unavailable:'Audio konnte nicht gestartet werden. Tippe erneut auf «Testton abspielen».'
       };
       status.textContent=messages[result]||messages.unavailable;
     }finally{test.disabled=false}
   };
   list.append(test,status);
   $('vEconomyPanel').hidden=false;
   lifeHud(lastHud);
 }
 function openProperty(){if(!playing||lifeSaving||profileOpen||economyOpen||!s)return;stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent='Mein Eigentum · Privat';$('vEconomyInfo').textContent='Eigentümer: '+s.name+' · '+s.plotId;const list=$('vEconomyActions');list.replaceChildren();for(const text of ['Grundstück: '+fmt(area(s.rect))+' m² – privat',s.building?'Haus: '+s.building.design.source.name+' – nur du bedienst die Türen':'Haus: noch nicht platziert',lastHud?.car?'Auto: '+MODELS[lastHud.car.model].name+' – nur du darfst einsteigen':'Auto: noch nicht vorhanden','Fremde Bewohner und Verkehr dürfen dein Grundstück nicht betreten. Haushaltsmitglieder bleiben in der ersten Version im Aussenbereich.','Andere Häuser, Parzellen und Verkehrsfahrzeuge sind nicht zugänglich. Die Regeln gelten im lokalen Einzelspieler-Spiel.']){const p=document.createElement('p');p.textContent=text;list.append(p)}$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 $('vSound').onclick=openSound;$('vProperty').onclick=openProperty;
 $('vNav').onclick=()=>openPresentation('map');$('vGraphics').onclick=()=>openPresentation('graphics');
 function openFamily(){if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action||lastHud?.driving||s.mode!=='life')return;const h=lastHud,f=h.family||{members:[],events:[]},members=f.members,home=h.home,partner=members.find(m=>m.kind==='partner');stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent='Mein Zuhause · Haushalt';$('vEconomyInfo').textContent=members.length+' Haushaltsmitglieder · '+fmt(s.balance)+' HC gemeinsames Budget · '+(home?'Zuhause':'Pflege und Adoption zuhause möglich');const list=$('vEconomyActions');list.replaceChildren();function add(text){const p=document.createElement('p');p.textContent=text;list.append(p)}function button(label,disabled,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=fn;list.append(b)}function send(a){closeEconomy();checkpointLife(null,null,null,a)}
 if(!s.building)add('Platziere zuerst dein eigenes Haus.');if(!partner){const r=h.resident,score=h.relations?.[r?.id]?.score||0;add('Partnerschaft: 90 Beziehungspunkte und persönliches Gespräch mit einem Bewohner.');button(r?'Partnerschaft mit '+r.name+' eingehen ('+score+'/90)':'Kein Bewohner in Reichweite',!r||score<90||!s.building,()=>{if(confirm('Gemeinsamen Haushalt mit '+r.name+' gründen?'))send({type:'partner',id:r.id})})}
 for(const [kind,label] of [['child','Kind aufnehmen'],['cat','Katze adoptieren'],['dog','Hund adoptieren']]){const type='family'+kind[0].toUpperCase()+kind.slice(1),cost=-FAMILY_COSTS[type],full=kind==='child'?members.filter(m=>m.kind==='child').length>=3:members.filter(m=>m.kind==='cat'||m.kind==='dog').length>=3;button(label+' · '+cost+' HC',!home||!s.building||full||s.balance<cost||kind==='child'&&!partner,()=>{const name=prompt('Name',kind==='child'?'Alex':kind==='cat'?'Milo':'Luna');if(name?.trim())send({type:kind,id:freshId(),name:name.trim()})})}
 for(const [i,m] of members.entries()){const p=document.createElement('div');p.className='vFamilyMember';const title=document.createElement('strong');title.textContent=m.name+' · '+({partner:'Partner/in',child:'Kind',cat:'Katze',dog:'Hund'})[m.kind]+' · '+ageLabel(m,h.needs.day);p.append(title);for(const [k,label] of [['hunger','Sättigung'],['care','Pflege'],['joy','Freude']]){const line=document.createElement('label');line.textContent=label+' '+Math.round(m[k])+' %';const bar=document.createElement('progress');bar.max=100;bar.value=m[k];line.append(bar);p.append(line)}list.append(p);const pet=m.kind==='cat'||m.kind==='dog';for(const [type,label,cost] of [['meal',pet?'Füttern':'Gemeinsam essen',pet?12:20],['care',pet?'Fellpflege':'Pflegen',8],['play',pet?'Streicheln / spielen':'Gemeinsame Freizeit',0]])button(label+(cost?' · '+cost+' HC':''),!home||s.balance<cost,()=>send({type,id:m.id,requestId:freshId()}));if(pet)button('Trainieren · 5 Spielminuten',!home,()=>send({type:'train',id:m.id,requestId:freshId()}));if(m.kind==='dog')button('Spaziergang simulieren',!home,()=>send({type:'walk',id:m.id,requestId:freshId()}))}
 if(f.events.length){add('Lebensgeschichte');for(const e of [...f.events].reverse().slice(0,10))add('Spieltag '+(e.day+1)+' · '+e.text)}$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 $('vFamily').onclick=openFamily;
 function openJobs(task=false){if(!playing||lifeSaving||profileOpen||economyOpen||lastHud?.action||lastHud?.driving||s.mode!=='life')return;const h=lastHud,j=h.job,t=targetFor(j);if(task&&(!j||!h.jobNear))return;stopInput();economyOpen=true;world.pauseLife(true);$('vEconomyTitle').textContent=task?t.label:'Jobbörse & Karriere';const list=$('vEconomyActions');list.replaceChildren();const count=dailyCount(s.ledger,h.needs.day);$('vEconomyInfo').textContent=task?t.question+' · Fehler: '+j.errors:'Tagesziel '+Math.min(3,count)+'/3 · 250 HC Bonus · Fehlerfreier Auftrag +50 HC';
 function button(label,disabled,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.onclick=fn;list.append(b)}
 function send(a){closeEconomy();checkpointLife(null,null,a)}
 if(task){t.choices.forEach((choice,i)=>button(choice,false,()=>send({type:'answer',id:j.id,index:j.index,answer:i})))}else{if(j){const p=document.createElement('p');p.textContent='Aktiv: '+JOBS[j.kind].name+' · '+t.label+' · Station '+(j.index+1)+'/3 · Ziel '+t.x+'/'+t.z+(JOBS[j.kind].car?' · Fahrt: '+Math.round(((h.car?.km||0)-j.startKm)*1000)+'/60 m':'');list.append(p);button('Arbeitsstation öffnen',!h.jobNear,()=>{closeEconomy();openJobs(true)});button('Auftrag abbrechen',false,()=>{if(confirm('Auftrag ohne Lohn abbrechen?'))send({type:'cancel',id:j.id})})}
 for(const [id,k] of Object.entries(JOBS)){const c=career(s.ledger,id),reward=ruleFor(rewardType(s.ledger,id,1)).amount;const p=document.createElement('div');p.className='vResidentRow';p.textContent=k.name+' · '+c.title+' · '+c.xp+' XP · '+c.count+' Aufträge · '+reward+' HC Grundlohn';list.append(p);button(k.name+' starten',!!j||h.site!=='work'||!isOpen('work',h.needs.minute)||(k.car&&!h.car)||h.needs.energy<-k.energy+5||h.needs.hunger<-k.hunger+5,()=>send({type:'start',kind:id,id:freshId()}))}
 }$('vEconomyPanel').hidden=false;lifeHud(lastHud)}
 $('vJobs').onclick=()=>openJobs();$('vJobStep').onclick=()=>openJobs(true);
 $('vWeather').onclick=openWeather;
 $('vPeople').onclick=openPeople;$('vTalk').onclick=openConversation;
 const profileFields=$('vProfileFields'),fieldMap={},colorControls={};const presetLabel=document.createElement('label'),presetSelect=document.createElement('select');presetLabel.textContent='Charaktervorlage';presetSelect.add(new Option('Individuell',''));CHARACTER_PRESETS.forEach((v,i)=>presetSelect.add(new Option(v.name,String(i))));presetLabel.append(presetSelect);profileFields.append(presetLabel);const presetActions=document.createElement('div');presetActions.className='vPresetActions';const shuffle=document.createElement('button'),restore=document.createElement('button');shuffle.type=restore.type='button';shuffle.textContent='Zufällig';restore.textContent='Gespeichert';presetActions.append(shuffle,restore);profileFields.append(presetActions);for(const [k,colors] of Object.entries({...PROFILE_COLORS,suit:['#ffffff','#d2d8e1','#a7c5e8','#e5b2b0','#b8d1a3','#b9a4d9']})){
 const label=document.createElement('div');label.className='vColorField';const title=({skin:'Haut',shirt:'Oberteil',pants:'Hose',hair:'Haare',suit:'Originalanzug · Farbton'})[k];
 const name=document.createElement('span');name.textContent=title;const sel=document.createElement('select');sel.dataset.profileField=k;sel.setAttribute('aria-label',title+' · Farbpalette');
 const picker=document.createElement('input');picker.type='color';picker.setAttribute('aria-label',title+' · freie Farbe wählen');picker.dataset.colorPicker=k;
 const swatches=document.createElement('div');swatches.className='vColorSwatches';const names=({skin:['Hell','Warm','Mittel','Braun','Dunkel'],shirt:['Petrol','Blau','Rot','Ocker','Oliv','Creme'],pants:['Dunkelblau','Anthrazit','Braun','Graublau'],hair:['Dunkelbraun','Braun','Blond','Schwarz','Kupfer'],suit:['Original','Silber','Blau','Rosé','Grün','Violett']})[k];
 const set=value=>{if(![...sel.options].some(o=>o.value===value)){const old=sel.querySelector('[data-custom]');old?.remove();const opt=new Option('Eigene Farbe',value);opt.dataset.custom='1';sel.add(opt)}sel.value=value;picker.value=value;for(const b of swatches.children)b.setAttribute('aria-pressed',String(b.dataset.color===value))};
 for(const [i,c] of colors.entries()){sel.add(new Option(names[i],c));const b=document.createElement('button');b.type='button';b.dataset.color=c;b.style.backgroundColor=c;b.setAttribute('aria-label',title+' · '+names[i]);b.title=names[i];b.onclick=()=>{set(c);sel.dispatchEvent(new Event('change'))};swatches.append(b)}
 picker.addEventListener('change',()=>{set(picker.value);sel.dispatchEvent(new Event('change'))});sel.addEventListener('change',()=>set(sel.value));label.append(name,swatches,picker,sel);profileFields.append(label);fieldMap[k]=sel;colorControls[k]={set,picker,swatches,label};
}const hairLabel=document.createElement('label');hairLabel.textContent='Frisur';const hairSelect=document.createElement('select');for(const [v,n] of [['short','Kurz'],['long','Lang'],['bald','Glatze'],['bun','Dutt'],['wavy','Wellig'],['ponytail','Pferdeschwanz'],['bob','Bob'],['fringe','Pony'],['sidepart','Seitenscheitel'],['spiky','Strubbel'],['braid','Zopf']])hairSelect.add(new Option(n,v));hairSelect.dataset.profileField='hairStyle';hairLabel.append(hairSelect);profileFields.append(hairLabel);fieldMap.hairStyle=hairSelect;const names={style:['3D-Stil','Anime realistisch','Cartoon rund','Rowan V20 – empfohlen','Quaternius – Superhero Male','Quaternius – Superhero Female'],build:['Körperbau','Schmal','Normal','Athletisch','Kräftig'],outfit:['Kleidung','Freizeit','Jacke','Sport','Strickjacke','Hoodie','Mantel','Bluse','Schlafanzug'],accessory:['Accessoire','Keines','Brille','Uhr'],shoes:['Schuhe','Dunkel','Weiss','Braun'],eyes:['Augenfarbe','Braun','Blau','Grün','Grau'],face:['Gesichtsform','Weich','Markant','Rund'],bottom:['Hose','Jeans','Chino','Shorts','Jogginghose'],shoeStyle:['Schuhtyp','Sneaker','Boots','Slipper','Sandalen'],rowanOutfit:['Rowan Outfit','Automatisch (Profil)','Freizeit / Streetwear','Outdoor / Explorer','Sport','Arbeitskleidung'],rowanShoes:['Rowan Schuhe','Passend zum Outfit','Sneaker','Wanderboots','Arbeitsschuhe'],rowanGear:['Rowan Ausrüstung','Passend zum Outfit','Keine','Jacke','Rucksack','Cap','Jacke + Rucksack','Jacke + Rucksack + Cap']};for(const [k,labels] of Object.entries(names)){const label=document.createElement('label'),sel=document.createElement('select');label.textContent=labels[0];sel.dataset.profileField=k;PROFILE_OPTIONS[k].forEach((v,i)=>sel.add(new Option(labels[i+1],v)));label.append(sel);profileFields.append(label);fieldMap[k]=sel}
 const originalPanel=document.createElement('div');originalPanel.hidden=true;originalPanel.className='vNote';const originalHint=document.createElement('p');originalHint.textContent='Originalfigur ist in der APK/PWA enthalten. Kein Import nötig. Originaltexturen, Frisur und Animationen. Anzug und Haare sind färbbar; separate Ober-/Unterteile und Körperformen sind bei diesem Modell noch nicht verfügbar.';const originalInput=document.createElement('input');originalInput.type='file';originalInput.hidden=true;originalInput.accept='.glb,model/gltf-binary';originalInput.setAttribute('aria-label','Quaternius Originalmodell importieren');const originalStatus=document.createElement('p');originalStatus.setAttribute('role','status');originalPanel.append(originalHint,originalInput,originalStatus);profileFields.prepend(originalPanel);originalInput.onchange=async()=>{const file=originalInput.files?.[0],style=fieldMap.style.value;if(!file||!isQuaternius(style))return;originalInput.disabled=true;try{await importQuaternius(file,style);originalStatus.textContent='Originalmodell lokal gespeichert: '+file.name;if(profileOpen&&fieldMap.style.value===style)updateProfilePreview()}catch(e){originalStatus.textContent=e.message}finally{originalInput.value='';originalInput.disabled=false}};
 let preview3D=null;function updateProfilePreview(){const p=Object.fromEntries(Object.entries(fieldMap).map(([k,e])=>[k,e.value]));originalPanel.hidden=!isQuaternius(p.style);for(const [k,e] of Object.entries(fieldMap)){const isModule=k.startsWith('rowan');if(isModule)e.parentElement.hidden=p.style!=='rowan';if(k!=='style')e.disabled=isQuaternius(p.style)?!['suit','hair'].includes(k):k==='suit'||(isModule?p.style!=='rowan':p.style==='rowan'&&!['skin','hair','hairStyle','shirt','pants','shoes','build','eyes','face'].includes(k));if(colorControls[k]){const c=colorControls[k];c.label.hidden=k==='suit'?!isQuaternius(p.style):isQuaternius(p.style)&&!['hair'].includes(k);c.picker.disabled=e.disabled;for(const b of c.swatches.children)b.disabled=e.disabled;c.set(e.value)}}const box=$('vProfilePreview');try{preview3D??=characterPreview(box);preview3D.update(p);return}catch(e){preview3D?.destroy();preview3D=null;console.warn('3D preview fallback',e)}box.replaceChildren();const figure=document.createElement('div');figure.className='vProfileFigure';for(const k of ['skin','shirt','pants','hair'])figure.style.setProperty('--'+k,p[k]);figure.dataset.hair=p.hairStyle;for(const k of ['head','hair','body','legs']){const el=document.createElement('i');el.className=k;figure.append(el)}box.append(figure)}for(const e of Object.values(fieldMap))e.addEventListener('change',()=>{presetSelect.value='';updateProfilePreview()});function applyDraft(value){const p=profile(value);for(const [k,e] of Object.entries(fieldMap)){if(colorControls[k])colorControls[k].set(p[k]);else e.value=p[k]}updateProfilePreview()}presetSelect.addEventListener('change',()=>{if(presetSelect.value==='')return;const preset=CHARACTER_PRESETS[Number(presetSelect.value)];if(preset)applyDraft({...preset.profile,style:fieldMap.style.value})});shuffle.onclick=()=>{presetSelect.value='';const p=randomCharacter();p.style=fieldMap.style.value;applyDraft(p)};restore.onclick=()=>{presetSelect.value='';applyDraft(lastHud?.profile)};
 function closeProfile(){if(!profileOpen)return;preview3D?.destroy();preview3D=null;profileOpen=false;$('vCharacterPanel').hidden=true;root.classList.remove('valley-submenu-open');world?.pauseLife(false)}
 $('vCharacter').onclick=()=>{if(!playing||lifeSaving||economyOpen||lastHud?.action||lastHud?.driving)return;if(profileOpen){closeProfile();return}const p=profile(lastHud?.profile);presetSelect.value='';for(const [k,e] of Object.entries(fieldMap)){if(colorControls[k])colorControls[k].set(p[k]);else e.value=p[k]}$('vHideAvatar').checked=!!lastHud.hideAvatar;updateProfilePreview();stopInput();profileOpen=true;world.pauseLife(true);$('vCharacterPanel').hidden=false;root.classList.add('valley-submenu-open')};
 $('vCharacterCancel').onclick=()=>{closeProfile();openDashboard()};$('vCharacterDone').onclick=()=>{if(!profileOpen)return;try{world.setProfile(Object.fromEntries(Object.entries(fieldMap).map(([k,e])=>[k,e.value])));world.setAvatarHidden($('vHideAvatar').checked);closeProfile();checkpointLife()}catch(e){$('vLifeNotice').textContent=e.message}};
 for(const id of ['vCharacter','vFurnish','vInventory','vPeople','vWeather','vNav','vGraphics','vCar','vJobs','vFamily','vSound','vProperty','vActivities','vPhoto']){const button=$(id),fn=button.onclick;button.onclick=e=>{if(dashboardOpen)closeDashboard();fn?.(e)}}$('vEndLife').onclick=endLife;$('vDashBuild').onclick=endLife;
 $('vCreate').disabled=$('vLoad').disabled=$('vImport').disabled=true;makeWorld(1);try{db=await openValley();if(closed){db.close();return close}await refresh();$('vCreate').disabled=$('vLoad').disabled=$('vImport').disabled=false}catch(e){if(!closed)message('Speicher nicht verfügbar: '+e.message)}return close;
}
