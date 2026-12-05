import {chromium} from 'playwright';import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:760}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept(d.type()==='prompt'?'RC190 Recovery':''));
 const read=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const q=indexedDB.open('homecraft-v1',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('state','readonly'),s=tx.objectStore('state'),p=s.get('projects'),r=s.get('recovery'),v=s.get('revision');tx.oncomplete=()=>{db.close();resolve({projects:p.result,recovery:r.result,revision:v.result})};tx.onabort=()=>{db.close();reject(tx.error)}}}));
 await page.goto('http://127.0.0.1:4173/');await page.locator('#signatureStart').click();await page.locator('#svg [data-wall]').first().waitFor();await page.locator('#saveIndicator[data-state="ok"]').waitFor();
 await page.locator('#back').click();await page.locator('#homeBackup').waitFor();await page.locator('#saveIndicator[data-state="ok"]').waitFor();
 const original=await read();assert.ok(Array.isArray(original.projects)&&original.projects.length===1);assert.equal(original.recovery.format,'homecraft-recovery-v1');assert.equal(original.recovery.revision,original.revision-1);assert.equal(original.recovery.payload[0].id,original.projects[0].id);
 await page.locator('#homeBackup').click();await page.locator('#recoveryCopies:enabled').waitFor();await page.locator('#recoveryCopies').click();await page.locator('#saveIndicator[data-state="ok"]').waitFor();
 const copied=await read();assert.equal(copied.projects.length,2);assert.equal(new Set(copied.projects.map(p=>p.id)).size,2);assert.ok(copied.projects.some(p=>p.id===original.projects[0].id));
 await page.locator('#privacy').click();await page.locator('#vaultPass').fill('RC190-test-vault-passphrase');await page.locator('#vaultConfirm').fill('RC190-test-vault-passphrase');await page.locator('#vaultEnable').click();await page.locator('.modal').waitFor({state:'detached'});
 const encrypted=await read();assert.equal(encrypted.projects.format,'homecraft-vault-v1');assert.equal(encrypted.recovery,undefined,'plaintext recovery must be removed atomically on vault activation');
 await page.reload();await page.locator('#unlockPass').fill('RC190-test-vault-passphrase');await page.locator('#unlockSubmit').click();await page.locator('#homeBackup').waitFor();assert.equal(await page.locator('[data-project-id]').count(),2);assert.deepEqual(errors,[]);
 await page.screenshot({path:'rc190-recovery.png'});
}finally{await browser.close()}
