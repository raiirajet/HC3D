import assert from 'node:assert/strict';
import {plannerMaterialsFixture} from './planner-materials-fixture.mjs';
const url='http://127.0.0.1:4173/';
export async function plannerMaterialsSmoke(browser){
 const fixture=plannerMaterialsFixture();
 for(const mobile of [false,true]){
  const ctx=await browser.newContext({viewport:mobile?{width:411,height:897}:{width:1280,height:800},isMobile:mobile,hasTouch:mobile});
  try{
   const page=await ctx.newPage(),errors=[],dialogs=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss()});
   await page.goto(url);await page.locator('#new').waitFor();
   assert.equal(await page.locator('#plannerEntry,#homeGuide,#lastProject').count(),0);
   assert.match(await page.locator('#new').getAttribute('class'),/primary/);
   for(const id of ['#valleyEntry','#new']){const b=await page.locator(id).boundingBox();assert.ok(b&&b.y+b.height<=(mobile?897:800))}
   const chooser=page.waitForEvent('filechooser');await page.locator('#import').click();
   await (await chooser).setFiles({name:'materials.homecraft',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
   await page.waitForFunction(()=>document.querySelector('#svg')||document.querySelector('#homeToast')?.textContent?.includes('Speicherfehler')).catch(e=>{throw Error('Fixture import failed: '+JSON.stringify(dialogs)+'; '+e.message)});
   assert.deepEqual(dialogs,[]);
   await page.locator('#svg [data-landscape]').first().waitFor();
   assert.equal(await page.locator('#svg [data-landscape]').count(),4);
   const fills=await page.locator('#svg [data-landscape]').evaluateAll(es=>es.map(e=>e.getAttribute('fill')));
   assert.ok(fills.every(f=>f.startsWith('url(#planMaterial')));
   assert.equal(await page.locator('#svg [data-parcel]').getAttribute('fill'),fills[0]);
   assert.match(await page.locator('#svg [data-room]').first().getAttribute('fill'),/^url\(#planMaterial/);const urls=await page.locator('#svg pattern image').evaluateAll(es=>es.map(e=>e.getAttribute('href')));assert.ok(urls.some(u=>u.includes('/oak_wood_planks/1k/color.jpg')));assert.ok(urls.some(u=>u.includes('/grass_ground/1k/color.jpg')));
   const period=async()=>Number(await page.locator('#svg pattern[id^="planMaterial"]').first().getAttribute('width'));
   const old=await period();await page.locator('#zoomIn').click();assert.ok(await period()>old);
   const pattern=page.locator('#svg pattern[id^="planMaterial"]').first();
   assert.match(await pattern.getAttribute('patternTransform'),/^translate\(/);
   await page.locator('#fitCanvas').click();
   await page.screenshot({path:'planner-materials-'+(mobile?'mobile':'desktop')+'-2d.png'});
   await page.locator('#smartMore').click();await page.locator('[data-palette-tool="landscape"]').click();await page.locator('[data-draw="gravel"]').click();
   const b=await page.locator('#svg').boundingBox();await page.mouse.click(b.x+b.width*.25,b.y+b.height*.25);await page.mouse.move(b.x+b.width*.45,b.y+b.height*.45);
   await page.waitForFunction(()=>document.querySelector('#draftPreview [data-live-preview]')?.getAttribute('fill')?.startsWith('url(#draftMaterial'));
   await page.locator('#draftAbort').click();
   await page.locator('[data-mode="3d"]').click();await page.locator('#scene canvas').waitFor();
   await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/oak_wood_planks/2k/normal.jpg')));assert.ok(!(await page.locator('#status').textContent()).includes('3D konnte nicht'));
   await page.screenshot({path:'planner-materials-'+(mobile?'mobile':'desktop')+'-3d.png'});
   await page.locator('#back').click();await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');
   await page.locator('#lastProject').waitFor();assert.match(await page.locator('#lastProject').getAttribute('class'),/primary/);
   if(!mobile){await page.locator('#lastProject').focus();await page.keyboard.press('Enter');await page.locator('#svg [data-landscape]').first().waitFor();await page.locator('#back').click();await page.locator('#valleyEntry').focus();await page.keyboard.press('Enter');await page.locator('#vScene canvas').waitFor();}
   else{await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await ctx.setOffline(true);await page.reload();const offline=await page.evaluate(async()=>{const r=await fetch('./materials/photo/oak_wood_planks/1k/color.jpg');return {ok:r.ok,type:r.headers.get('content-type'),size:(await r.arrayBuffer()).byteLength}});assert.ok(offline.ok&&offline.size>10000);await page.locator('#lastProject').tap();await page.locator('#svg [data-landscape]').first().waitFor();assert.equal(await page.locator('#svg [data-landscape]').count(),4);await page.locator('[data-mode="3d"]').tap();await page.locator('#scene canvas').waitFor();assert.ok(!(await page.locator('#status').textContent()).includes('3D konnte nicht'));}
   assert.deepEqual(errors,[]);assert.deepEqual(dialogs,[]);
  }catch(e){const page=ctx.pages()[0];if(page){await page.screenshot({path:'planner-materials-'+(mobile?'mobile':'desktop')+'-failure.png'}).catch(()=>{});}throw e;}finally{await ctx.close()}
 }
}
