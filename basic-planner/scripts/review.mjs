import {chromium} from 'playwright';import assert from 'node:assert/strict';
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto('http://localhost:4173');
 // Seed a legacy schema-1 record directly through import, then exercise the real UI and IndexedDB backup.
 const walls=[{id:'a',a:{x:0,y:0},b:{x:10,y:0}},{id:'b',a:{x:10,y:0},b:{x:10,y:8}},{id:'c',a:{x:10,y:8},b:{x:0,y:8}},{id:'d',a:{x:0,y:8},b:{x:0,y:0}}].map(w=>({...w,thickness:.2,height:2.5}));
 const old={schema:1,id:'legacy',name:'Legacy Haus',walls,measures:[],updated:1};
 await p.locator('#file').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});await p.locator('#name').waitFor();assert.equal(await p.locator('[data-wall]').count(),4);await p.waitForFunction(()=>document.querySelector('#status')?.textContent==='Gespeichert');
 await p.locator('#floorMenu').click();await p.locator('#copyFloor').check();await p.locator('#addUpper').click();await p.locator('#floorClose').click();await p.waitForFunction(()=>document.querySelector('#status')?.textContent==='Gespeichert');
 await p.locator('#more').click();await p.locator('#projectName').fill('Revision B');await p.locator('#rename').click();await p.waitForFunction(()=>document.querySelector('#status')?.textContent==='Gespeichert');
 await p.locator('#floorMenu').click();await p.locator('[data-floor="0"]').click();await p.waitForFunction(()=>document.querySelector('#status')?.textContent==='Gespeichert');
 await p.locator('#more').click();await p.locator('#restoreBackup').click();await p.waitForFunction(()=>document.querySelector('#name')?.textContent==='Legacy Haus');await p.waitForFunction(()=>document.querySelector('#status')?.textContent==='Gespeichert');
 assert.equal(await p.locator('#floorMenu').textContent(),'1. OG ▾');await p.locator('#undo').click();assert.equal(await p.locator('#name').textContent(),'Revision B');await p.waitForFunction(()=>document.querySelector('#status')?.textContent==='Gespeichert');
 await p.locator('#back').click();await p.locator('[data-open]').waitFor();await p.reload();await p.locator('[data-open]').click();assert.equal(await p.locator('#name').textContent(),'Revision B');assert.equal(await p.locator('#floorMenu').textContent(),'EG ▾');
 await p.setViewportSize({width:320,height:568});await p.locator('#floorMenu').click();await p.locator('#floorClose').click();assert.ok(await p.locator('#plan').evaluate(e=>e.clientWidth>0&&e.clientHeight>100));await p.screenshot({path:'basic-review-small.png'});
 await p.setViewportSize({width:740,height:360});await p.locator('#three').click();await p.locator('#scene canvas').waitFor();await p.locator('#floorMenu').click();await p.locator('#allFloors').check();await p.locator('#floorClose').click();assert.equal(await p.locator('#scene').getAttribute('data-floors'),'2');await p.screenshot({path:'basic-review-landscape.png'});await p.locator('#two').click();assert.deepEqual(errors,[]);
}finally{await b.close()}
