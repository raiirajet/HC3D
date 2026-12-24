import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CRAFT_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:900,height:850},hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4173/');await page.locator('#viewport canvas').waitFor();await page.getByText('0 Objekte · m').waitFor();
 const click=id=>page.locator('#'+id).click(),tool=value=>page.locator('#sketchTool').selectOption(value);
 const rect=await page.locator('#viewport').boundingBox(),pos=(x,y)=>[rect.x+rect.width*x,rect.y+rect.height*y],tap=(x,y)=>page.touchscreen.tap(...pos(x,y));
 const count=n=>page.getByText(n+' Punkte',{exact:true}).waitFor(),doc=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('craft-studio.project.v1')));
 await click('draw');await click('snap');await tool('rectangle');await tap(.34,.38);await tap(.68,.73);await count(4);
 await click('sketchUndo');await count(0);await click('sketchRedo');await count(4);
 await click('sketchHole');await tool('circle');await tap(.5,.54);await tap(.55,.54);await count(64);
 await tool('curve');await click('sketchEdit');await page.locator('#sketchPointIndex').selectOption('1');const u=Number(await page.locator('#sketchU').inputValue());await page.locator('#sketchU').fill(String(u+.01));await click('sketchPointApply');await count(64);
 await click('extrude');await page.getByText('1 Objekte · m').waitFor();const o=(await doc()).objects[0];assert.equal(o.points.length,4);assert.equal(o.holes[0].length,64);
 await click('draw');await tool('arc');await tap(.35,.55);await tap(.46,.41);await tap(.57,.55);assert.ok(Number((await page.locator('#points').textContent()).split(' ')[0])>3);await click('cancel');
 await click('draw');await tool('spline');await tap(.35,.55);await tap(.46,.41);await tap(.57,.55);await click('sketchFinish');assert.ok(Number((await page.locator('#points').textContent()).split(' ')[0])>3);await click('cancel');
 await click('draw');await tool('freehand');
 // Explicit pointer stream exercises native-compatible pen and finger paths.
 for(const pointerType of ['pen','touch']){
  const pts=[[.32,.43],[.42,.46],[.52,.51],[.62,.57]].map(p=>pos(...p));
  // Real CDP touch input for a finger; mouse dispatch with pen pointer type for stylus.
  const cdp=await page.context().newCDPSession(page);
  if(pointerType==='touch'){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pts[0][0],y:pts[0][1]}]});for(const p of pts.slice(1)){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p[0],y:p[1]}]});await page.waitForTimeout(35)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x:pts[0][0],y:pts[0][1],button:'left',buttons:1,clickCount:1,pointerType:'pen'});for(const p of pts.slice(1)){await cdp.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p[0],y:p[1],buttons:1,pointerType:'pen'});await page.waitForTimeout(35)}await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pts.at(-1)[0],y:pts.at(-1)[1],button:'left',buttons:0,clickCount:1,pointerType:'pen'})}
  assert.ok(Number((await page.locator('#points').textContent()).split(' ')[0])>=2);await click('sketchUndo');await count(0);await cdp.detach()
 }
 await click('cancel');await click('add');await page.locator('[data-kind=box]').click();await page.getByText('2 Objekte · m').waitFor();await page.locator('#panel').getByRole('button',{name:'Schliessen',exact:true}).click();await click('fit');await click('draw');await click('sketchSurface');await tap(.5,.5);assert.match(await page.locator('#sketchHint').textContent(),/Oberflächenebene/);
 await tool('rectangle');await tap(.43,.46);await tap(.57,.58);await count(4);await click('extrude');await page.getByText('3 Objekte · m').waitFor();assert.ok((await doc()).objects.at(-1).sketchFrame);await page.reload();await page.getByText('3 Objekte · m').waitFor();assert.deepEqual(errors,[]);await page.screenshot({path:'studio-sketch.png'});console.log('Drawing: rectangle, circular hole, curve edits, arc, spline, undo/redo, pen, finger, surface extrusion and persistence passed');
}finally{await browser.close()}
