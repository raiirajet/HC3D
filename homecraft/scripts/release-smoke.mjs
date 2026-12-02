
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const context=await browser.newContext({viewport:{width:411,height:897},isMobile:true,hasTouch:true}),page=await context.newPage(),url='http://127.0.0.1:4173/';const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/THREE\.WebGLProgram|Shader Error|VALIDATE_STATUS/.test(m.text()))errors.push(m.text())});page.on('dialog',d=>d.accept('Offline test'));await page.goto(url);assert.equal(await page.locator('#homeGuide,#plannerEntry').count(),0);await page.locator('#help').click();await page.locator('#guideSkip').click();await page.locator('#new').click();await page.locator('#newProjectName').fill('Offline test');await page.locator('#newProjectTemplate').selectOption('studio');await page.locator('#newProjectSubmit').click();await page.locator('[data-wall]').first().waitFor();await page.locator('#menu').click();await page.locator('[data-act="checkProject"]').click();await page.locator('[data-close]').click();await page.locator('#back').click();await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);await page.reload();await page.locator('#lastProject').click();await page.locator('[data-wall]').first().waitFor();await page.locator('[data-mode="3d"]').click();await page.locator('#scene canvas').waitFor();await page.locator('[data-mode="2d"]').click();await page.locator('#back').click();await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');await context.setOffline(false);await page.reload();await page.locator('[data-open]').first().waitFor();const second=await context.newPage();await second.goto(url);await second.locator('[data-open]').first().waitFor();await page.locator('[data-copy]').first().click();await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');await second.locator('[data-copy]').first().click();await second.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='error');await page.reload();assert.equal(await page.locator('[data-open]').count(),2);await second.close();
async function openDashboard(){const panel=page.locator('#vDashboardPanel');if(await panel.isVisible())return;await page.locator('#vDashboard').click();await panel.waitFor({state:'visible',timeout:60000})}
// Valley D3: actual mobile UI, save and load. Seed a controlled position to avoid
// timing-dependent joystick navigation during CI software-rendered WebGL.
await page.locator('#valleyEntry').tap();
await page.locator('#vScene canvas').waitFor();
await page.locator('#vName').fill('Valley D3 smoke');
await page.locator('#vCreate').click();
await page.locator('#vOwned').waitFor();
await page.locator('#vSide').selectOption('right');await page.locator('#vMeters').fill('4');
assert.match(await page.locator('#vQuote').textContent(),/500.*600.*100/);assert.match(await page.locator('#vQuote').textContent(),/5[’'\s,.]?000/);assert.equal(await page.locator('#vLandPreview rect[fill="#efbe52"]').count(),1);assert.match(await page.locator('#vArea').textContent(),/500/);
await page.locator('#vMeters').fill('99');assert.equal(await page.locator('#vBuy').isDisabled(),true);assert.equal(await page.locator('#vLandPreview rect[fill="#efbe52"]').count(),0);
await page.locator('#vMeterSlider').evaluate(e=>{e.value='2';e.dispatchEvent(new Event('input',{bubbles:true}))});assert.match(await page.locator('#vQuote').textContent(),/550/);
await page.locator('#vCancel').click();assert.equal(await page.locator('#vBuy').isDisabled(),true);assert.match(await page.locator('#vArea').textContent(),/500/);
// Capture the real passive save so the input checks do not depend on the timer phase.
await page.evaluate(()=>{
 const setIntervalNormally=window.setInterval;
 window.setInterval=function(callback,delay,...args){
  if(delay===15000){
   window.runPassiveCheckpointForSmoke=callback;
   window.setInterval=setIntervalNormally;
  }
  return setIntervalNormally.call(window,callback,delay,...args);
 };
});
async function runPassiveCheckpoint(){
 const revision=await page.evaluate(async()=>{
  const endLife=document.querySelector('#vEndLife');
  const deadline=performance.now()+60000;
  while(endLife.disabled&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,25));
  return (await window.runPassiveCheckpointForSmoke())?.life?.revision;
 });
 assert.ok(Number.isInteger(revision),'The passive checkpoint saved a life revision');
}
await page.locator('#vStartLife').click();
await page.waitForFunction(()=>{const c=document.querySelector('#vScene canvas');return c?.dataset.characterRig==='glb-skinned'&&c.dataset.characterOrigin?.startsWith('rowan-v20-lod')&&c.dataset.continuousWardrobe==='true'},{},{timeout:60000});await page.setViewportSize({width:897,height:411});await page.screenshot({path:'homecraft-character-live.png'});await page.setViewportSize({width:411,height:897});

// Exercise the actual new Rowan model in preview and live world, then restore the standard avatar.
await context.setOffline(true);
await openDashboard();await page.locator('#vCharacter').click();
await page.locator('[data-profile-field="style"]').selectOption('rowan');
await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.characterOrigin?.startsWith('rowan-v20-lod'),{},{timeout:60000});
await page.getByLabel('Gesichtsausdruck').selectOption('blink');await page.waitForFunction(()=>JSON.parse(document.querySelector('#vProfilePreview canvas')?.dataset.faceChannels||'{}').Blink_L===1);await page.getByLabel('Gesichtsausdruck').selectOption('neutral');
for(const style of ['short','long','bun','wavy','bald']){await page.locator('[data-profile-field="hairStyle"]').selectOption(style);await page.waitForFunction(style=>{const c=document.querySelector('#vProfilePreview canvas'),d=JSON.parse(c?.dataset.hairDetail91||'{}');return c?.dataset.characterOrigin?.startsWith('rowan-v20-lod')&&c.dataset.hairStyle===style&&d.materials===8},style,{timeout:60000});await page.getByLabel('Kamerawinkel').selectOption('0');await page.locator('#vProfilePreview canvas').screenshot({path:'rc91-hair-'+style+'.png'});}
await page.locator('[data-profile-field="hairStyle"]').selectOption('wavy');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.hairStyle==='wavy');for(const pose of ['open','fist','grip','pinch','point','wheel']){await page.getByLabel('Handpose').selectOption(pose);await page.waitForFunction(pose=>{const c=document.querySelector('#vProfilePreview canvas'),d=JSON.parse(c?.dataset.handDetail94||'{}'),n=JSON.parse(c?.dataset.nailDetail94||'{}');return c?.dataset.handPose===pose&&d.settled&&d.joints===20&&n.digits===10},pose,{timeout:60000});await page.locator('#vProfilePreview canvas').screenshot({path:'rc94-hand-'+pose+'.png'})}await page.getByLabel('Handpose').selectOption('relaxed');
await page.locator('[data-profile-field="build"]').selectOption('athletic');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.rowanBuild==='athletic');await page.locator('[data-profile-field="eyes"]').selectOption('blue');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.rowanEyes==='blue');
await page.locator('[data-profile-field="face"]').selectOption('angular');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.rowanFace==='angular');await page.getByLabel('Gesichtsausdruck').selectOption('smile');await page.waitForFunction(()=>JSON.parse(document.querySelector('#vProfilePreview canvas')?.dataset.faceChannels||'{}').Smile>.8);await page.getByLabel('Gesichtsausdruck').selectOption('neutral');await page.waitForFunction(()=>{const d=JSON.parse(document.querySelector('#vProfilePreview canvas')?.dataset.faceDetail90||'{}');return d.noseVertices>0&&d.iris>0&&d.lips===2});await page.getByLabel('Kamerawinkel').selectOption('0');await page.locator('#vProfilePreview canvas').screenshot({path:'rc90-face-front.png'});await page.getByLabel('Kamerawinkel').selectOption('90');await page.locator('#vProfilePreview canvas').screenshot({path:'rc90-face-side.png'});await page.getByLabel('Kamerawinkel').selectOption('0');
for(const tone of ['#f2c4a0','#70452f','#c68c65']){await page.locator('[data-profile-field="skin"]').selectOption(tone);await page.waitForFunction(()=>{const d=JSON.parse(document.querySelector('#vProfilePreview canvas')?.dataset.skinDetail92||'{}');return d.materials>=3&&d.geometries>=3},{},{timeout:60000});await page.locator('#vProfilePreview canvas').screenshot({path:'rc92-skin-'+tone.slice(1)+'.png'})}
for(const outfit of ['street','outdoor','sport','work']){await page.locator('[data-profile-field="rowanOutfit"]').selectOption(outfit);await page.waitForFunction(outfit=>{const c=document.querySelector('#vProfilePreview canvas'),d=JSON.parse(c?.dataset.clothDetail93||'{}');return c?.dataset.rowanOutfit===outfit&&d.materials>=20&&d.kinds.includes('denim')},outfit,{timeout:60000});await page.locator('#vProfilePreview canvas').screenshot({path:'rc93-outfit-'+outfit+'.png'})}
for(const light of ['studio','daylight','evening']){await page.getByLabel('Beleuchtung').selectOption(light);await page.waitForFunction(light=>{const c=document.querySelector('#vProfilePreview canvas');return c?.dataset.lightProfile96===light&&JSON.parse(c.dataset.lightDetail96||'{}').materials>20},light);await page.locator('#vProfilePreview canvas').screenshot({path:'rc96-light-'+light+'.png'})}await page.getByLabel('Beleuchtung').selectOption('studio');
await page.getByRole('button',{name:'Bewegung: Stand',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.motionState==='Walk');await page.locator('#vProfilePreview canvas').screenshot({path:'rc95-walk.png'});await page.getByRole('button',{name:'Bewegung: Gehen',exact:true}).click();await page.waitForFunction(()=>{const c=document.querySelector('#vProfilePreview canvas'),t=JSON.parse(c?.dataset.gaitTransition95||'{}');return c?.dataset.motionState==='Run'&&t.synced&&t.from==='Walk'});await page.locator('#vProfilePreview canvas').screenshot({path:'rc95-run.png'});await page.getByRole('button',{name:'Bewegung: Rennen',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.motionState==='Idle');
await page.locator('[data-profile-field="rowanOutfit"]').selectOption('work');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.rowanOutfit==='work');await page.locator('[data-profile-field="rowanShoes"]').selectOption('trail');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.rowanShoes==='trail');await page.locator('[data-profile-field="rowanGear"]').selectOption('backpack');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.rowanGear==='backpack');
await page.locator('#vCharacterDone').click();
await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.characterOrigin?.startsWith('rowan-v20-lod'),{},{timeout:60000});
await page.waitForFunction(()=>{const c=document.querySelector('#vScene canvas');return c?.dataset.rowanOutfit==='work'&&c.dataset.rowanShoes==='trail'&&c.dataset.rowanGear==='backpack'&&c.dataset.rowanBuild==='athletic'&&c.dataset.rowanEyes==='blue'&&c.dataset.rowanFace==='angular'});
if(await page.locator('#vDashboardPanel').isVisible())await page.locator('#vDashboardClose').click();await page.locator('#vEndLife').waitFor({state:'attached'});await page.waitForFunction(()=>!document.querySelector('#vEndLife')?.disabled);const serial=Number(await page.locator('#vScene canvas').getAttribute('data-jump-serial'))||0;await page.locator('#vJump').click();await page.waitForFunction(n=>Number(document.querySelector('#vScene canvas')?.dataset.jumpSerial)>n,serial,{timeout:30000});await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.jumpTrace==='Jump,Land',{},{timeout:120000});
assert.equal(await page.locator('#vScene canvas').getAttribute('data-pbr-version'),'16');await page.setViewportSize({width:897,height:411});await page.screenshot({path:'homecraft-rowan-v16-live.png'});await page.screenshot({path:'v17-residential-live.png'});await page.setViewportSize({width:411,height:897});await context.setOffline(false);
await openDashboard();await page.locator('#vCharacter').click();
assert.equal(await page.locator('[data-profile-field="build"]').inputValue(),'athletic');assert.equal(await page.locator('[data-profile-field="eyes"]').inputValue(),'blue');assert.equal(await page.locator('[data-profile-field="face"]').inputValue(),'angular');assert.equal(await page.locator('[data-profile-field="rowanOutfit"]').inputValue(),'work');assert.equal(await page.locator('[data-profile-field="rowanShoes"]').inputValue(),'trail');assert.equal(await page.locator('[data-profile-field="rowanGear"]').inputValue(),'backpack');await page.locator('[data-profile-field="style"]').selectOption('realistic');await page.locator('#vCharacterDone').click();
await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.characterOrigin==='packaged',{},{timeout:60000});
assert.ok(await page.locator('html').evaluate(e=>e.classList.contains('hc-game-active')));
await page.setViewportSize({width:897,height:411});
await page.waitForFunction(()=>{const c=document.querySelector('#vScene canvas');return c&&c.clientWidth>=window.innerWidth-2&&c.clientHeight>=window.innerHeight-2});
await page.setViewportSize({width:411,height:897});
const runButton=page.locator('#vRun');
assert.ok(await page.locator('#vLifeTime').isVisible());
assert.ok(await page.locator('#vMiniMap').isVisible());
assert.ok(await page.locator('#vInteract').isVisible());
assert.equal(await page.locator('.vLifeTop').getByText(/RC\d+|LOD/).count(),0);
const needsBox=await page.locator('#vNeeds').boundingBox();
const mapBox=await page.locator('#vMiniWrap').boundingBox();
assert.ok(needsBox.x+needsBox.width<=mapBox.x);
await page.keyboard.down('ShiftLeft');
assert.equal(await runButton.getAttribute('aria-pressed'),'true');
await runPassiveCheckpoint();
assert.equal(await runButton.getAttribute('aria-pressed'),'true');
await page.keyboard.down('ShiftLeft');
await page.keyboard.down('ShiftRight');
await page.keyboard.up('ShiftLeft');
assert.equal(await runButton.getAttribute('aria-pressed'),'true');
await page.keyboard.up('ShiftRight');
assert.equal(await runButton.getAttribute('aria-pressed'),'false');
await page.keyboard.down('Shift');
await page.evaluate(()=>window.dispatchEvent(new FocusEvent('blur')));
assert.equal(await runButton.getAttribute('aria-pressed'),'false');
await page.keyboard.up('Shift');
await page.locator('#vWalkCamera').click();assert.match(await page.locator('#vWalkCamera').textContent(),/Ich/);await page.locator('#vWalkCamera').click();assert.match(await page.locator('#vWalkCamera').textContent(),/Oben/);await page.locator('#vWalkCamera').click();await runButton.tap();
await page.locator('#vRun[aria-pressed="true"]').waitFor({timeout:6000});
await runPassiveCheckpoint();
assert.equal(await runButton.getAttribute('aria-pressed'),'true');
await page.keyboard.press('Shift');
assert.equal(await runButton.getAttribute('aria-pressed'),'true');
await runButton.tap();
await page.locator('#vRun[aria-pressed="false"]').waitFor({timeout:6000});
await page.locator('#vJump').click();
await openDashboard();await page.locator('#vActivities').click();await page.locator('#vEconomyActions button').filter({hasText:'Dorfrundgang'}).click();await page.locator('#vActivityHud').waitFor();assert.match(await page.locator('#vActivityHud').textContent(),/Dorfrundgang/);await openDashboard();await page.locator('#vActivities').click();await page.locator('#vEconomyActions button').filter({hasText:'Aktive Route abbrechen'}).click();await page.locator('#vActivityHud').waitFor({state:'hidden'});await openDashboard();await page.locator('#vPhoto').click();await page.locator('#vPhotoPanel').waitFor();await page.locator('#vPhotoClose').click();await openDashboard();await page.locator('#vGraphics').click();assert.match(await page.locator('#vEconomyInfo').textContent(),/Grafikprofil/);await page.getByText('Technische Modelldetails',{exact:true}).click();assert.match(await page.locator('#vGraphicsModelState').textContent(),/RC\d+ · .*Dreiecke/);await page.locator('#vEconomyActions button').filter({hasText:'Niedrig'}).click();await openDashboard();await page.locator('#vNav').click();await page.locator('#vEconomyActions button').filter({hasText:'Markt'}).click();await page.locator('#vMiniMap').waitFor();assert.match(await page.locator('#vNavInfo').textContent(),/Luftlinie/);await openDashboard();await page.locator('#vFamily').click();assert.match(await page.locator('#vEconomyInfo').textContent(),/0 Haushaltsmitglieder/);assert.ok(await page.locator('#vEconomyActions button').filter({hasText:'Katze adoptieren'}).isDisabled());await page.locator('#vEconomyClose').click();
await openDashboard();await page.locator('#vJobs').click();assert.match(await page.locator('#vEconomyInfo').textContent(),/Tagesziel 0\/3/);assert.equal(await page.locator('#vEconomyActions button').count(),6);assert.ok(await page.locator('#vEconomyActions button').filter({hasText:'Architekt starten'}).count());await page.locator('#vEconomyClose').click();
await openDashboard();await page.locator('#vWeather').click();assert.match(await page.locator('#vEconomyInfo').textContent(),/Frühling/);await page.locator('#vEconomyClose').click();
await openDashboard();await page.locator('#vPeople').click();
assert.equal(await page.locator('.vResidentRow').count(),6);
await page.locator('#vEconomyClose').click();
await openDashboard();await page.locator('#vInventory').click();
assert.match(await page.locator('#vEconomyInfo').textContent(),/0\/12/);
await page.locator('#vEconomyClose').click();
await openDashboard();await page.locator('#vDashBuild').click();
await page.locator('#vOwned').waitFor();
await page.locator('#vBack').click();
await page.locator('#valleyEntry').waitFor();
await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('homecraft-valley',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),all=store.getAll();all.onsuccess=()=>{const s=all.result.find(x=>x.name==='Valley D3 smoke');if(!s?.life){tx.abort();return} s.life.needs.minute=600;s.life.needs.hunger=10;s.life.checkpoint={buildingRevision:0,state:{x:286.5,z:346,height:0,level:null}};store.put(s)};tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('Valley fixture failed'))}}}));
await page.locator('#valleyEntry').click();
await page.locator('#vSaves option').nth(1).waitFor({state:'attached'});
await page.locator('#vSaves').selectOption({index:1});
await page.locator('#vLoad').click();
await page.locator('#vStartLife').click();
const hungerMeter=page.getByRole('progressbar',{name:'Sättigung – niedrig'});
await hungerMeter.waitFor();
const needWarning=page.locator('.vNeedLow').filter({has:hungerMeter}).getByText('Niedrig',{exact:true});
await needWarning.waitFor();
await page.locator('#vWalkCamera').click();
assert.match(await page.locator('#vWalkCamera').textContent(),/Ich/);
await page.locator('#vTalk').click();
const dialogue=page.getByRole('dialog',{name:'Lea'});
await dialogue.getByText(/Ich bin Lea/).waitFor();await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.renderState==='ready');await page.screenshot({path:'homecraft-park-dialogue.png'});await page.screenshot({path:'v17-park-live.png'});
await dialogue.getByRole('button',{name:'Wie läuft dein Tag?'}).click();
await dialogue.getByText(/Beete im Park/).waitFor();
assert.match(await dialogue.locator('#vConversationStatus').textContent(),/8\/100/);
await dialogue.getByRole('button',{name:'Schliessen'}).click();
await dialogue.waitFor({state:'hidden'});
assert.match(await page.locator('#vWalkCamera').textContent(),/Ich/);
await page.locator('#vTalk').click();
await dialogue.getByText(/gerade unterhalten/).waitFor();
await page.keyboard.press('Escape');
await dialogue.waitFor({state:'hidden'});
await openDashboard();await page.locator('#vPeople').click();
assert.match(await page.locator('.vResidentRow').filter({hasText:'Lea'}).textContent(),/8\/100/);
await page.locator('#vEconomyClose').click();
await openDashboard();await page.locator('#vDashBuild').click();
await page.locator('#vOwned').waitFor();
await page.locator('#vBack').click();
await page.locator('#valleyEntry').waitFor();
// D5: purchase via UI, enter, exit and persist. Position fixture is local to test.
await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('homecraft-valley',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),all=store.getAll();all.onsuccess=()=>{const s=all.result.find(x=>x.name==='Valley D3 smoke');if(!s?.life){tx.abort();return}s.life.checkpoint={buildingRevision:0,state:{x:329,z:316,height:0,level:null}};store.put(s)};tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('D5 fixture failed'))}}}));
await page.locator('#valleyEntry').click();await page.locator('#vSaves option').nth(1).waitFor({state:'attached'});await page.locator('#vSaves').selectOption({index:1});await page.locator('#vLoad').click();await page.locator('#vStartLife').click();await openDashboard();await page.locator('#vCar').click();await page.locator('#vEconomyActions button').filter({hasText:'Valley City kaufen'}).click();await page.locator('#vDrive').waitFor();await page.locator('#vDrive').click();await page.locator('#vCarHud').waitFor();await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.vehicleTransition==='enter');await page.waitForFunction(()=>{const c=document.querySelector('#vScene canvas');return c?.dataset.vehicleTransition===''&&c.dataset.driverVisible==='true'},{},{timeout:60000});await page.screenshot({path:'rc87-driver-live.png'});assert.match(await page.locator('#vCarHud').textContent(),/20.0\/35 L/);await page.locator('#vCarCamera').click();assert.match(await page.locator('#vCarCamera').textContent(),/frei/);await page.locator('#vDrive').click();await page.locator('#vCarHud').waitFor({state:'hidden'});await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.vehicleTransition==='');await openDashboard();await page.locator('#vDashBuild').click();await page.locator('#vOwned').waitFor();assert.match(await page.locator('#vBalance').textContent(),/18.500|18’500|18'500/);await page.locator('#vBack').click();await page.locator('#valleyEntry').waitFor();
// D6: persisted job acceptance and first working station; no immediate income.
// The mechanic job requires more hunger than the low-need fixture above.
await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('homecraft-valley',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),all=store.getAll();all.onsuccess=()=>{const s=all.result.find(x=>x.name==='Valley D3 smoke');if(!s?.life){tx.abort();return}s.life.needs.minute=600;s.life.needs.hunger=85;s.life.checkpoint={buildingRevision:0,state:{x:296,z:306.6,height:0,level:null}};store.put(s)};tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('D6 fixture failed'))}}}));
await page.locator('#valleyEntry').click();await page.locator('#vSaves option').nth(1).waitFor({state:'attached'});await page.locator('#vSaves').selectOption({index:1});await page.locator('#vLoad').click();await page.locator('#vStartLife').click();
await page.locator('#vTrade').click();await page.locator('#vEconomyActions button').filter({hasText:'Mechaniker starten'}).click();await page.locator('#vJobStep').waitFor();await page.locator('#vJobStep').click();await page.locator('#vEconomyActions button').filter({hasText:'Fehler prüfen'}).click();
await page.waitForFunction(()=>document.querySelector('#vJobHud')?.textContent.includes('2/3'));await openDashboard();await page.locator('#vDashBuild').click();await page.locator('#vOwned').waitFor();assert.match(await page.locator('#vBalance').textContent(),/18.500|18’500|18'500/);await page.locator('#vBack').click();await page.locator('#valleyEntry').waitFor();
await page.locator('#valleyEntry').click();await page.locator('#vSaves option').nth(1).waitFor({state:'attached'});await page.locator('#vSaves').selectOption({index:1});await page.locator('#vLoad').click();await page.locator('#vStartLife').click();assert.match(await page.locator('#vJobHud').textContent(),/2\/3/);await openDashboard();await page.locator('#vJobs').click();await page.locator('#vEconomyActions button').filter({hasText:'Auftrag abbrechen'}).click();await page.locator('#vJobHud').waitFor({state:'hidden'});await openDashboard();await page.locator('#vDashBuild').click();await page.locator('#vOwned').waitFor();await page.locator('#vBack').click();await page.locator('#valleyEntry').waitFor();
// Dashboard layout, character editor and one-time gift on a fresh save.
await page.setViewportSize({width:900,height:420});await page.locator('#valleyEntry').click();await page.locator('#vName').fill('Starter smoke');await page.locator('#vCreate').click();await page.locator('#vOpenStartDashboard').click();await context.setOffline(true);await page.locator('#vCharacter').click();await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.characterOrigin?.startsWith('rowan-v20-lod'),{},{timeout:60000});await context.setOffline(false);await page.locator('[data-profile-field="style"]').selectOption('cartoon');await page.waitForFunction(()=>document.querySelector('#vProfilePreview canvas')?.dataset.characterRig==='toon-articulated');await page.locator('#vHideAvatar').check();await page.locator('#vCharacterDone').click();await openDashboard();await page.locator('#vStarter').click();await page.locator('#vEconomyActions button').filter({hasText:'Kostenlos erhalten'}).click();await page.waitForFunction(()=>document.querySelector('#vLifeNotice')?.textContent.includes('Starterpaket erhalten'));await openDashboard();assert.ok(await page.locator('#vStarterCard').isHidden());assert.match(await page.locator('#vDashStats').textContent(),/30.000|30’000|30'000/);assert.match(await page.locator('#vDashStats').textContent(),/Valley City/);await page.locator('#vDashboardClose').click();assert.ok(await page.locator('#vCharacter').isHidden());const joystick=await page.locator('#vJoystick').boundingBox();assert.ok(joystick.y+joystick.height<=420);await openDashboard();await page.locator('#vDashBuild').click();await page.locator('#vOwned').waitFor();await page.locator('#vBack').click();await page.locator('#valleyEntry').waitFor();
// Audio feedback follows the persisted mixer settings. The browser verifies that
// the Web Audio context runs. The device and its speaker require a manual test.
await page.locator('#valleyEntry').click();
const starterSave=page.locator('#vSaves option').filter({hasText:'Starter smoke'});
await starterSave.waitFor({state:'attached'});
await page.locator('#vSaves').selectOption(await starterSave.getAttribute('value'));
await page.locator('#vLoad').click();
await page.locator('#vOpenStartDashboard').click();
await page.locator('#vProperty').click();
assert.match(await page.locator('#vEconomyActions').textContent(),/Valley City.*nur du darfst einsteigen/);
await page.locator('#vEconomyDashboard').click();
await page.locator('#vSound').click();
const testTone=page.getByRole('button',{name:'Testton abspielen'});
const soundStatus=page.locator('#vSoundStatus');
const soundEnabled=page.getByRole('checkbox',{name:'Sound aktiv',exact:true});
const effectsEnabled=page.getByRole('checkbox',{name:'Spielgeräusche',exact:true});
for(const [control,message] of [[soundEnabled,'Aktiviere «Sound aktiv»'],[effectsEnabled,'Aktiviere «Spielgeräusche»']]){
  await control.uncheck();
  await testTone.click();
  await soundStatus.filter({hasText:message}).waitFor();
  await control.check();
}
await testTone.click();
await soundStatus.filter({hasText:'Testton wird abgespielt'}).waitFor();
await page.locator('#vEconomyDashboard').click();
await page.locator('#vDashBuild').click();
await page.locator('#vOwned').waitFor();
await page.locator('#vBack').click();
await page.locator('#valleyEntry').waitFor();
// Unified RC23: direct editor transfer, placement, persistence, renovation copy.
await page.setViewportSize({width:900,height:700});assert.ok(await page.locator('#plannerProjects').isVisible());await page.locator('[data-open]').first().click();
await page.locator('#menu').click();await page.locator('[data-act="valleyDirect"]').click();await page.locator('#vName').fill('Unified house smoke');await page.locator('#vMode').selectOption('sandbox');await page.locator('#vCreate').click();await page.locator('#vOwned').waitFor();
assert.notEqual(await page.locator('#vDesign').inputValue(),'');await page.locator('#vPreviewHouse').click();await page.locator('#vPlacement').waitFor();assert.match(await page.locator('#vHouseCheck').textContent(),/Platzierung gültig/);await page.locator('#vPlaceHouse').click();await page.waitForFunction(()=>document.querySelector('#vMessage')?.textContent.includes('Hausrevision 1 gespeichert'));assert.match(await page.locator('#vHouseCurrent').textContent(),/Hausrevision 1/);
// Reopen a placed home at known walkable positions to exercise the door and cutaway.
const valleyHome='Unified house smoke';
for(const [local,expected] of [[{x:4.5,z:5.65},'Draussen'],[{x:1,z:3.6},'Erdgeschoss']]){
  await page.locator('#vBack').click();
  await page.locator('#valleyEntry').waitFor();
  await page.evaluate(({name,local})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('homecraft-valley',1);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),all=store.getAll();
      all.onsuccess=()=>{
        const save=all.result.find(s=>s.name===name),house=save?.building;
        if(!house){tx.abort();return}
        const {x,z,rotation}=house.transform,angle=rotation*Math.PI/180;
        const dx=local.x-house.design.origin.x,dz=local.z-house.design.origin.z;
        const state={x:x+dx*Math.cos(angle)-dz*Math.sin(angle),z:z+dx*Math.sin(angle)+dz*Math.cos(angle),height:0,level:house.design.source.levels[0].id};
        save.life={revision:1,...save.life,checkpoint:{buildingRevision:house.revision,state}};
        store.put(save);
      };
      tx.oncomplete=()=>{db.close();resolve()};
      tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('Placed home fixture failed'))};
    };
  }),{name:valleyHome,local});
  await page.locator('#valleyEntry').click();
  const saveOption=page.locator('#vSaves option').filter({hasText:valleyHome});
  await saveOption.waitFor({state:'attached'});
  await page.locator('#vSaves').selectOption(await saveOption.getAttribute('value'));
  await page.locator('#vLoad').click();
  await page.locator('#vStartLife').click();
  await page.locator('#vLifeLocation').filter({hasText:expected}).waitFor();
  if(expected==='Draussen'){
    await page.locator('#vInteract').filter({hasText:'Tür öffnen'}).click();
    await page.locator('#vLifeNotice').filter({hasText:'Tür geöffnet.'}).waitFor();
    await page.locator('#vInteract').filter({hasText:'Tür schliessen'}).click();
    await page.locator('#vLifeNotice').filter({hasText:'Tür geschlossen.'}).waitFor();
  }
  await openDashboard();
  await page.locator('#vDashBuild').click();
  await page.locator('#vOwned').waitFor();
}
await page.locator('#vRenovate').click();await page.locator('#name').waitFor();assert.match(await page.locator('#name').textContent(),/Umbau/);await page.locator('#back').click();await page.locator('#valleyEntry').waitFor();assert.equal(await page.locator('[data-open]').count(),3);
// V18 new editable reference house, actual planner and transfer to game.
await page.locator('#new').click();await page.locator('#newProjectName').fill('Offline test');await page.locator('#newProjectTemplate').selectOption('v18-reference');await page.locator('#newProjectSubmit').click();await page.locator('[data-wall]').first().waitFor();await page.locator('[data-mode="3d"]').click();await page.locator('#scene canvas').waitFor();await page.screenshot({path:'v18-reference-planner.png'});await page.locator('[data-mode="2d"]').click();await page.locator('#menu').click();await page.locator('[data-act="valleyDirect"]').click();await page.locator('#vName').fill('V18 reference smoke');await page.locator('#vMode').selectOption('sandbox');await page.locator('#vCreate').click();await page.locator('#vOwned').waitFor();await page.locator('#vPreviewHouse').click();await page.locator('#vPlacement').waitFor();assert.match(await page.locator('#vHouseCheck').textContent(),/Platzierung gültig/);await page.locator('#vPlaceHouse').click();await page.waitForFunction(()=>document.querySelector('#vMessage')?.textContent.includes('Hausrevision 1 gespeichert'));await page.screenshot({path:'v18-reference-exterior.png'});await page.locator('#vStartLife').click();await page.waitForFunction(()=>document.querySelector('#vScene canvas')?.dataset.architectureVersion==='18');await page.screenshot({path:'v18-reference-life.png'});
await openDashboard();await page.locator('#vDashBuild').click();await page.locator('#vOwned').waitFor();await page.locator('#vBack').click();await page.locator('#valleyEntry').waitFor();
await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open('homecraft-valley',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('saves','readwrite'),store=tx.objectStore('saves'),all=store.getAll();all.onsuccess=()=>{const s=all.result.find(x=>x.name==='V18 reference smoke'),h=s?.building;if(!h){tx.abort();return}const dx=3.8-h.design.origin.x,dz=2.3-h.design.origin.z,a=h.transform.rotation*Math.PI/180;const state={x:h.transform.x+dx*Math.cos(a)-dz*Math.sin(a),z:h.transform.z+dx*Math.sin(a)+dz*Math.cos(a),height:0,level:h.design.source.levels[0].id};s.life={revision:1,...s.life,checkpoint:{buildingRevision:h.revision,state}};store.put(s)};tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('V18 reference interior fixture failed'))}}}));
await page.locator('#valleyEntry').click();const v18Save=page.locator('#vSaves option').filter({hasText:'V18 reference smoke'});await v18Save.waitFor({state:'attached'});await page.locator('#vSaves').selectOption(await v18Save.getAttribute('value'));await page.locator('#vLoad').click();await page.locator('#vStartLife').click();await page.locator('#vLifeLocation').filter({hasText:'Erdgeschoss'}).waitFor();await openDashboard();await page.locator('#vGraphics').click();await page.locator('#vEconomyActions button').filter({hasText:/Hoch ·/}).click();await page.waitForFunction(()=>{const c=document.querySelector('#vScene canvas');return c?.dataset.renderQuality==='high'&&c.dataset.interiorLevel&&Number(c.dataset.interiorLightCandidates)>=3&&Number(c.dataset.interiorLights)>0},{},{timeout:60000});await page.screenshot({path:'v18-reference-interior.png',timeout:120000});
await page.waitForFunction(()=>{try{const m=JSON.parse(document.querySelector('#vScene canvas')?.dataset.performance||'{}');return m.p50>0&&m.p95>0&&m.textureBytesEstimate>0}catch{return false}},{},{timeout:120000});await page.waitForFunction(()=>{const c=document.querySelector('#vScene canvas');return Number.isFinite(Number(c?.dataset.cameraBoom))&&Number(c.dataset.cameraBoom)>=0&&Number(c.dataset.cameraBoom)<=1});const sample=await page.locator('#vScene canvas').getAttribute('data-performance');await (await import('node:fs/promises')).writeFile('v20-browser-performance.json',JSON.stringify({environment:'CI Chromium SwiftShader, not physical Android',reference:'V18 house interior, high',sample:JSON.parse(sample)},null,2));
assert.deepEqual(errors,[]);console.log('Mobile viewport, offline PWA, persistence and stale-tab conflict passed')}finally{await browser.close()}
