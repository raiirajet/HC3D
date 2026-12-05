import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {project,rectangle,object} from '../src/core.js';
const p=project('RC178 3D test'),l=p.levels[0];rectangle(l,{x:0,y:0},{x:8,y:6});
const a=object('chair',{x:2,y:3}),b=object('chair',{x:5,y:3});l.objects=[a,b];
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1100,height:780}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.dismiss());
 await page.goto('http://127.0.0.1:4173/?plannerAudit=1');await page.locator('#import').waitFor();
 const chooser=page.waitForEvent('filechooser');await page.locator('#import').click();await(await chooser).setFiles({name:'direct3d.homecraft',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(p))});
 const plan=page.locator('#svg [data-object="'+a.id+'"]');await plan.waitFor({state:'attached'});
 const pose=()=>plan.evaluate(e=>e.parentElement.getAttribute('transform'));
 const original=await pose();await page.locator('[data-mode="3d"]').click();await page.locator('[data-hc-camera="top"]').click();
 const canvas=page.locator('#scene canvas');
 const targets=async()=>JSON.parse(await canvas.getAttribute('data-furniture-targets')||'[]');
 await page.waitForFunction(id=>JSON.parse(document.querySelector('#scene canvas')?.dataset.furnitureTargets||'[]').some(q=>q.id===id),a.id);
 await page.locator('#hc3DEditToggle').click();
 async function select(){const t=(await targets()).find(q=>q.id===a.id),r=await canvas.boundingBox();assert.ok(t&&r);await page.mouse.click(r.x+t.x*r.width,r.y+t.y*r.height);await page.locator('#hc3DSize:enabled').waitFor()}
 await select();await page.locator('#hc3DSize').click();await page.locator('[data-direct-field="width"]').fill('50');assert.equal(await page.locator('#hc3DApply').isDisabled(),true);assert.equal(await pose(),original);await page.locator('#hc3DCancel').click();assert.equal(await pose(),original);
 await page.locator('#hc3DSize').click();await page.locator('[data-direct-field="rotation"]').fill('90');assert.equal(await pose(),original);assert.equal(await page.locator('#hc3DApply').isDisabled(),false);await page.locator('#hc3DApply').click();assert.match(await pose(),/rotate\(90\)/);
 await page.locator('#undo').click();assert.equal(await pose(),original);await page.locator('[data-hc-camera="top"]').click();await select();
 const ts=await targets(),ta=ts.find(q=>q.id===a.id),tb=ts.find(q=>q.id===b.id),r=await canvas.boundingBox();assert.ok(ta&&tb&&r);const x=r.x+ta.x*r.width,y=r.y+ta.y*r.height,dx=(tb.x-ta.x)*r.width,dy=(tb.y-ta.y)*r.height;
 await page.locator('[data-direct-mode="move"]').click();await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-dx/3,y-dy/3,{steps:8});assert.equal(await pose(),original);await page.mouse.up();assert.notEqual(await pose(),original);
 await page.locator('#undo').click();assert.equal(await pose(),original);await page.locator('[data-hc-camera="top"]').click();await select();
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:8});await page.mouse.up();assert.equal(await pose(),original);
 await page.screenshot({path:'rc178-direct-3d.png'});assert.deepEqual(errors,[]);
}finally{await browser.close()}
