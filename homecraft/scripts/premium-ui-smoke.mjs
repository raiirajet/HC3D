import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept('RC153 smoke'));await page.goto('http://127.0.0.1:4173/');await page.locator('.hcMainNav').waitFor();assert.equal(await page.locator('[data-home-nav]').count(),5);assert.equal(await page.locator('[data-home-template]').count(),6);for(const size of [{width:360,height:780},{width:897,height:411},{width:1280,height:800}]){await page.setViewportSize(size);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));const boxes=await page.locator('.hcMainNav button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));assert.ok(boxes.every(h=>h>=48));await page.screenshot({path:'rc153-ui-home-'+size.width+'.png'})}
// Home chrome must not overlap the scrollable content, including native safe areas.
for(const [width,height,top,bottom,left,right] of [[320,568,24,24,0,0],[360,640,0,0,0,0],[411,897,32,24,0,0],[897,411,0,20,28,16],[1280,800,0,0,0,0]]){
 await page.setViewportSize({width,height});
 await page.evaluate(([top,bottom,left,right])=>{const root=document.documentElement;root.classList.add('native-app');for(const [k,v] of Object.entries({top,bottom,left,right}))root.style.setProperty('--hc-native-'+k,v+'px')},[top,bottom,left,right]);
 const layout=await page.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect().toJSON();return{header:b('.hcHomeHeader'),main:b('.hcHomeMain'),nav:b('.hcMainNav'),app:b('#app'),buttons:[...document.querySelectorAll('.hcMainNav button')].map(n=>n.getBoundingClientRect().toJSON())}});
 assert.ok(Math.abs(layout.app.height-height)<=2,JSON.stringify(layout));
 assert.ok(layout.header.top>=-1&&layout.header.bottom<=layout.main.top+1,JSON.stringify(layout));
 assert.ok(layout.main.height>0&&layout.main.bottom<=height+1);
 const headerActions=await page.locator('.hcHomeHeader button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,label:n.getAttribute('aria-label'),border:getComputedStyle(n).borderTopColor}}));
 assert.equal(headerActions.length,3);
 assert.ok(headerActions.every(b=>b.width>=48&&b.height>=48&&b.left>=left-1&&b.right<=width-right+1&&b.top>=top-1&&b.bottom<=layout.header.bottom+1&&b.label&&b.border==='rgba(0, 0, 0, 0)'),JSON.stringify(headerActions));
 assert.ok(headerActions.every((b,i)=>i===0||b.left>=headerActions[i-1].right-1));
 assert.equal(await page.locator('.hcBrandTitle').evaluate(n=>getComputedStyle(n).fontWeight),'700');

 if(width<1000){assert.ok(layout.main.bottom<=layout.nav.top+1,JSON.stringify(layout));assert.ok(Math.abs(layout.nav.bottom-height)<=2,JSON.stringify(layout))}
 else assert.ok(layout.nav.right<=layout.main.left+1,JSON.stringify(layout));
 assert.ok(layout.buttons.every(b=>b.height>=48&&b.bottom<=height-bottom+1&&b.left>=left-1&&b.right<=width-right+1),JSON.stringify(layout));
 assert.ok(await page.evaluate(()=>document.querySelector('.hcHomeMain').scrollWidth<=document.querySelector('.hcHomeMain').clientWidth+1));
 await page.locator('[data-home-nav="projects"]').click();
 assert.ok(await page.locator('.hcHomeMain').evaluate(e=>e.scrollHeight<=e.clientHeight+1||e.scrollTop>0));
 await page.locator('[data-home-nav="overview"]').click();
 assert.equal(await page.locator('.hcHomeMain').evaluate(e=>e.scrollTop),0);
 await page.screenshot({path:'rc162-home-compact-'+width+'x'+height+'.png'});
}
await page.evaluate(()=>{const root=document.documentElement;root.classList.remove('native-app');for(const k of ['top','bottom','left','right'])root.style.removeProperty('--hc-native-'+k)});

// Simulate the home-specific values supplied by the native bridge. Existing tests
// above still exercise full conservative fallback insets.
await page.setViewportSize({width:411,height:897});
await page.evaluate(()=>{const root=document.documentElement;root.classList.add('native-app');root.style.setProperty('--hc-native-top','44px');root.style.setProperty('--hc-native-bottom','32px')});
const conservative=await page.locator('.hcHomeMain').boundingBox();
await page.evaluate(()=>{const root=document.documentElement;root.classList.add('hc-home-cutout-inline');root.style.setProperty('--hc-home-top','0px');root.style.setProperty('--hc-home-bottom','6px');root.style.setProperty('--hc-home-cutout-lane','176px')});
const compact=await page.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect().toJSON();return{main:b('.hcHomeMain'),header:b('.hcHomeHeader'),title:b('.hcBrandTitle'),privacy:b('#privacy'),theme:b('#theme'),nav:b('.hcMainNav')}});
assert.ok(compact.main.height>=conservative.height+50,JSON.stringify({compact,conservative}));
assert.ok(compact.title.right<=184+1&&compact.privacy.left>=227&&compact.theme.right<=411,JSON.stringify(compact));
assert.ok(compact.main.bottom<=compact.nav.top+1&&Math.abs(compact.nav.bottom-897)<=2);
await page.screenshot({path:'rc162-ui-home-immersive.png'});
await page.evaluate(()=>document.documentElement.style.setProperty('--hc-home-header-height','62px'));
const tall=await page.locator('.hcHomeHeader').boundingBox();assert.ok(tall.height>=62&&tall.height<=63,JSON.stringify(tall));
await page.screenshot({path:'rc162-ui-home-tall-cutout.png'});
await page.evaluate(()=>{const root=document.documentElement;root.classList.remove('native-app','hc-home-cutout-inline');for(const k of ['--hc-native-top','--hc-native-bottom','--hc-home-top','--hc-home-bottom','--hc-home-cutout-lane','--hc-home-header-height'])root.style.removeProperty(k)});
await page.setViewportSize({width:1280,height:800});
await page.locator('#theme').click();assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('dark')));await page.screenshot({path:'rc153-ui-dark.png'});await page.locator('[data-home-nav="profile"]').click();await page.getByRole('dialog',{name:'Profil & Einstellungen'}).waitFor();await page.keyboard.press('Escape');assert.equal(await page.locator('.modal').count(),0);await page.locator('[data-home-nav="build"]').click();await page.locator('[data-template="family"]').click();await page.locator('#svg [data-wall]').first().waitFor();await page.setViewportSize({width:390,height:844});await page.screenshot({path:'rc153-ui-planner.png'});assert.equal(await page.locator('.hcMainNav').count(),0);assert.equal(await page.locator('[data-mode="2d"]').getAttribute('aria-pressed'),'true');await page.locator('#menu').click();await page.locator('#menuCategory').selectOption('all');await page.locator('[data-act="materials"]').click();await page.locator('#matSearch').fill('Eiche');assert.ok(await page.locator('.hcMaterialCard').count()>0);await page.locator('.hcMaterialFavorite').first().click();await page.locator('#matSearch').fill('');await page.locator('#matGroup').selectOption('Favoriten');assert.equal(await page.locator('.hcMaterialCard').count(),1);await page.screenshot({path:'rc153-ui-materials.png'});await page.locator('.hcMaterialUse').first().click();await page.locator('#hcMaterialFace').selectOption('slabEdge');await page.locator('#hcMaterialApply').click();await page.locator('#status').getByText('Material zugewiesen.').waitFor();await page.locator('[data-mode="3d"]').click();await page.locator('#scene canvas').waitFor();await page.locator('[data-hc-camera="top"]').click();await page.locator('[data-hc-camera="layers"]').click();await page.locator('#hcShowWalls').uncheck();await page.locator('#hcShowWalls').check();await page.locator('[data-close]').click();await page.screenshot({path:'rc156-ui-3d.png'});await page.locator('#back').click();await page.locator('.hcProjectCard').first().waitFor();assert.ok(await page.locator('.hcRenderedThumb').count()>0);assert.match(await page.locator('.hcRenderedThumb').first().getAttribute('src'),/^data:image\//);await page.waitForFunction(()=>document.querySelector('#saveIndicator')?.dataset.state==='ok');await page.reload();await page.locator('.hcRenderedThumb').first().waitFor();await page.locator('#hcProjectSearch').fill('kein Treffer 123');assert.equal(await page.locator('.hcProjectCard:visible').count(),0);await page.locator('#hcProjectSearch').fill('');assert.equal(await page.locator('.hcProjectCard:visible').count(),1);await page.locator('#hcProjectSort').selectOption('name');await page.screenshot({path:'rc156-ui-projects.png'});assert.deepEqual(errors,[])}finally{await browser.close()}
