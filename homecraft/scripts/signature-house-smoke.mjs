import assert from 'node:assert/strict';
export async function signatureHouseSmoke(browser){
 const ctx=await browser.newContext({viewport:{width:411,height:897},isMobile:true,hasTouch:true});
 try{
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/?plannerAudit=1');
  await page.locator('#signatureStart').waitFor();
  await page.waitForFunction(()=>{const i=document.querySelector('.hcSignatureHero img');return i?.complete&&i.naturalWidth===360});
  await page.screenshot({path:'signature-home-mobile.png'});
  await page.locator('#help').tap();await page.locator('.modal').waitFor();
  const dlg=await page.locator('.modal .dialog').boundingBox();
  assert.ok(dlg.y>4,'Mobile dialog should leave a tappable backdrop');
  await page.touchscreen.tap(10,Math.max(2,Math.floor(dlg.y/2)));
  assert.equal(await page.locator('.modal').count(),0);

  await page.locator('#exampleGallery').tap();await page.getByRole('dialog',{name:'Beispielhäuser'}).waitFor();
  const gallery=page.getByRole('dialog',{name:'Beispielhäuser'});assert.equal(await gallery.locator('.hcExampleCard').count(),6);assert.equal(await gallery.locator('.hcExampleCard svg').count(),6);assert.equal(await page.locator('[data-home-template]').count(),6);
  await page.locator('[data-template="example-bungalow"]').tap();await page.locator('#svg [data-wall]').first().waitFor();assert.match(await page.locator('#name').textContent(),/Gartenbungalow/);assert.equal(await page.locator('#levels option').count(),1);assert.ok(await page.locator('#svg [data-room]').count()>=5);
  await page.locator('#back').click();await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');
  await page.locator('#signatureStart').tap();
  await page.locator('#svg [data-wall]').first().waitFor();
  assert.match(await page.locator('#name').textContent(),/HomeCraft Haus/);
  assert.equal(await page.locator('#levels option').count(),2);
  await page.screenshot({path:'signature-ground-floor.png'});
  for(const size of [{width:360,height:640},{width:411,height:897},{width:897,height:411}]){await page.setViewportSize(size);const layout=await page.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();return {editor:box('.editor').toJSON(),workspace:box('.workspace').toJSON(),status:box('.editorStatus').toJSON(),height:innerHeight,width:innerWidth}});assert.ok(Math.abs(layout.editor.height-layout.height)<=2,JSON.stringify({size,...layout}));assert.ok(layout.workspace.height>layout.height*.40);assert.ok(layout.status.bottom<=layout.height+1);assert.ok(layout.editor.width<=layout.width+1)}await page.setViewportSize({width:411,height:897});
  await page.locator('#levels').selectOption({label:'Obergeschoss'});
  assert.ok(await page.locator('#svg [data-room]').count()>=3);
  await page.screenshot({path:'signature-upper-floor.png'});
  await page.locator('[data-mode="3d"]').tap();await page.locator('#scene canvas').waitFor();
  await page.locator('[data-tool="views"]').evaluate(e=>e.click());await page.locator('[data-view="outside"]').click();
  assert.ok(!(await page.locator('#status').textContent()).includes('3D konnte nicht'));
  const audit=JSON.parse(await page.locator('#scene canvas').getAttribute('data-wall-audit'));
  assert.ok(audit.checked>=40,JSON.stringify(audit));assert.deepEqual(audit.failures,[]);
  await page.screenshot({path:'signature-3d.png'});
  await page.locator('[data-mode="2d"]').tap();
  await page.locator('#smartMore').tap();await page.locator('[data-palette-tool="objectsList"]').tap();
  await page.locator('[data-find-object]').first().tap();await page.locator('#hcInspectorClose').waitFor();
  await page.locator('#hcInspectorClose').tap();assert.ok(await page.locator('#inspector').evaluate(e=>e.classList.contains('hidden')));
  await page.locator('#smartMore').tap();await page.locator('[data-palette-tool="objectsList"]').tap();
  await page.locator('[data-find-object]').first().tap();await page.locator('#hcInspectorClose').waitFor();
  await page.keyboard.press('Escape');assert.ok(await page.locator('#inspector').evaluate(e=>e.classList.contains('hidden')));
  await page.locator('[data-mode="3d"]').tap();await page.locator('#scene canvas').waitFor();
  await page.locator('#zoomIn').tap();await page.locator('#zoomOut').tap();


  await page.locator('#back').click();await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await ctx.setOffline(true);await page.reload();await page.locator('#lastProject').tap();await page.locator('#svg [data-wall]').first().waitFor();assert.equal(await page.locator('#levels option').count(),2);assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
