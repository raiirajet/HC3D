import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CRAFT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:412,height:850},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4173/');await page.locator('#viewport canvas').waitFor();
 const click=id=>page.locator('#'+id).click(),tool=v=>page.locator('#sketchTool').selectOption(v);
 const count=n=>page.getByText(n+' Punkte',{exact:true}).waitFor(),doc=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('craft-studio.project.v1')));
 await click('draw2d');await page.locator('#draftCanvas').waitFor();
 const pos=async(x,y)=>{const r=await page.locator('#draftCanvas').boundingBox();return [r.x+r.width*x,r.y+r.height*y]},tap=async(x,y)=>page.touchscreen.tap(...await pos(x,y));
 await tool('line');for(const p of [[.28,.25],[.68,.25],[.68,.45],[.47,.45],[.47,.72],[.28,.72]])await tap(...p);
 await count(6);await click('sketchClose');await page.waitForFunction(()=>!document.querySelector('#hybridCommit').disabled);
 assert.match(await page.locator('#solidBadge').textContent(),/Vorschau/);assert.equal((await doc())?.objects.length??0,0);
 await page.locator('#hybridDepth').fill('1.25');await page.waitForFunction(()=>document.querySelector('#solidBadge').textContent.includes('1.25'));
 await page.locator('[data-layout="2d"]').click();await page.locator('#viewport').waitFor({state:'hidden'});await count(6);
 await page.locator('[data-layout="3d"]').click();await page.locator('#draftPane').waitFor({state:'hidden'});await count(6);
 await page.locator('[data-layout=split]').click();await page.locator('#draftCanvas').waitFor();await click('sketchUndo');await page.waitForFunction(()=>document.querySelector('#hybridCommit').disabled);await click('sketchRedo');await page.waitForFunction(()=>!document.querySelector('#hybridCommit').disabled);
 await page.screenshot({path:'studio-hybrid.png'});await click('hybridCommit');await page.getByText('1 Objekte · m').waitFor();const d=await doc();assert.equal(d.objects[0].depth,1.25);assert.equal(d.objects[0].points.length,6);assert.ok(d.parametric.some(f=>f.kind==='extrude'));
 await click('draw2d');await tool('rectangle');await tap(.3,.3);await tap(.6,.65);await count(4);await click('hybridCommit');await page.getByText('2 Objekte · m').waitFor();
 await click('draw2d');await tool('freehand');const cdp=await page.context().newCDPSession(page);const ps=await Promise.all([[.3,.4],[.4,.35],[.5,.45],[.6,.5]].map(p=>pos(...p)));
 await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x:ps[0][0],y:ps[0][1],button:'left',buttons:1,clickCount:1,pointerType:'pen',force:.7});
 for(const p of ps.slice(1))await cdp.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p[0],y:p[1],buttons:1,pointerType:'pen',force:.7});
 await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:ps.at(-1)[0],y:ps.at(-1)[1],button:'left',buttons:0,clickCount:1,pointerType:'pen'});assert.ok(Number((await page.locator('#points').textContent()).split(' ')[0])>=2);await click('sketchUndo');await count(0);
 await page.setViewportSize({width:900,height:650});await page.locator('#draftCanvas').waitFor();const a=await page.locator('#draftPane').boundingBox(),b=await page.locator('#viewport').boundingBox();assert.ok(a.x<b.x&&Math.abs(a.y-b.y)<5);
 assert.deepEqual(errors,[]);console.log('Hybrid mobile and landscape: concave drawing, ghost, depth, synchronized layouts, history, extrusion, rectangle and stylus passed');
}finally{await browser.close()}
