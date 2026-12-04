import './style.css';
import {empty,sanitize,history,distance,project,snapPoint,validWall,clamp} from './model.js';
import {createView} from './view3d.js';
const $=id=>document.getElementById(id),key='hc3d-clean-v1';
let initial=empty(),storageOk=true;try{const raw=localStorage.getItem(key);if(raw)initial=sanitize(JSON.parse(raw));}catch{storageOk=false;}
const hist=history(initial),svg=$('plan'),workspace=$('workspace');let tool='wall',magnet=true,selected=null,zoom=54,offset={x:0,y:0},initialized=false,gesture=null,preview=null,visible=false,full=false,ratio=.42,view=null;
const ns='http://www.w3.org/2000/svg';
function node(tag,attrs,parent){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e;}
const screen=p=>({x:p.x*zoom+offset.x,y:p.y*zoom+offset.y});
function local(e){const r=svg.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
const world=p=>({x:(p.x-offset.x)/zoom,y:(p.y-offset.y)/zoom});
function line(g,a,b,attrs){const p=screen(a),q=screen(b);return node('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,...attrs},g);}
function label(g,a,b){const p=screen(a),q=screen(b);const t=node('text',{x:(p.x+q.x)/2,y:(p.y+q.y)/2-9,'text-anchor':'middle','font-size':12,fill:'#254155',stroke:'#f8fafc','stroke-width':3,'paint-order':'stroke'},g);t.textContent=distance(a,b).toFixed(2)+' m';}
function status(s){$('status').textContent=s+(storageOk?'':' · Speicher nicht verfügbar');}
function draw(){const m=hist.value,g=$('walls'),d=$('draft');g.replaceChildren();d.replaceChildren();
 const step=zoom*(zoom<30?1:0.5);$('grid').setAttribute('width',step);$('grid').setAttribute('height',step);$('grid').setAttribute('x',offset.x%step);$('grid').setAttribute('y',offset.y%step);$('gridPath').setAttribute('d','M '+step+' 0 L 0 0 0 '+step);
 for(const w of m.walls){const active=w.id===selected;line(g,w.a,w.b,{stroke:active?'#09858a':'#33485d','stroke-width':Math.max(3,m.thickness*zoom),'stroke-linecap':'square'});if(active||zoom>45)label(g,w.a,w.b);}
 if(gesture?.kind==='wall'&&preview){line(d,gesture.a,preview.point,{stroke:'#0b868d','stroke-width':2,'stroke-dasharray':'7 5'});label(d,gesture.a,preview.point);const p=screen(preview.point);node('circle',{cx:p.x,cy:p.y,r:5,fill:'#fff',stroke:'#0b868d','stroke-width':2},d);}
 $('scale').textContent='1 m = '+Math.round(zoom)+' px · '+m.walls.length+' Wände';$('undo').disabled=!hist.canUndo;$('redo').disabled=!hist.canRedo;
 const w=m.walls.find(w=>w.id===selected);$('selection').hidden=!w;if(w)$('selectedLength').textContent=distance(w.a,w.b).toFixed(2)+' m';}
function save(){try{localStorage.setItem(key,JSON.stringify(hist.value));storageOk=true;}catch{storageOk=false;}}
function changed(){save();draw();if(view)view.update(hist.value);status('Gespeichert · '+hist.value.walls.length+' Wände');}
function commit(m){hist.commit(m);changed();}
function fit(){const rect=svg.getBoundingClientRect();if(!rect.width||!rect.height)return;const walls=hist.value.walls;if(!walls.length){zoom=54;offset={x:rect.width/2,y:rect.height/2};}else{const xs=walls.flatMap(w=>[w.a.x,w.b.x]),ys=walls.flatMap(w=>[w.a.y,w.b.y]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);zoom=clamp(Math.min((rect.width-90)/Math.max(x1-x0,1),(rect.height-100)/Math.max(y1-y0,1)),12,240);offset={x:rect.width/2-(x0+x1)/2*zoom,y:rect.height/2-(y0+y1)/2*zoom};}draw();}
new ResizeObserver(()=>{if(!initialized&&svg.clientWidth&&svg.clientHeight){initialized=true;fit();}else draw();}).observe(svg);
function zoomAt(f,p){const a=world(p);zoom=clamp(zoom*f,12,240);offset={x:p.x-a.x*zoom,y:p.y-a.y*zoom};draw();}
for(const [id,f] of [['plus',1.25],['minus',.8]])$(id).onclick=()=>zoomAt(f,{x:svg.clientWidth/2,y:svg.clientHeight/2});$('fit').onclick=fit;
svg.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.deltaY<0?1.12:.89,local(e));},{passive:false});
svg.addEventListener('pointerdown',e=>{if(gesture||e.button!==0)return;const p=local(e),q=world(p);svg.setPointerCapture(e.pointerId);
 if(tool==='wall'){gesture={kind:'wall',id:e.pointerId,a:snapPoint(q,hist.value.walls,null,zoom,magnet).point};preview={point:gesture.a,kind:''};selected=null;}
 else if(tool==='pan')gesture={kind:'pan',id:e.pointerId,p,offset:{...offset}};
 else{const near=hist.value.walls.map(w=>({w,d:distance(q,project(q,w.a,w.b))})).sort((a,b)=>a.d-b.d)[0];selected=near&&near.d<=Math.max(12/zoom,hist.value.thickness/2)?near.w.id:null;gesture={kind:'select',id:e.pointerId};}draw();});
svg.addEventListener('pointermove',e=>{if(!gesture||e.pointerId!==gesture.id)return;const p=local(e);if(gesture.kind==='wall'){preview=snapPoint(world(p),hist.value.walls,gesture.a,zoom,magnet);const a=gesture.a,b=preview.point;const angle=Math.round(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI);status(distance(a,b).toFixed(2)+' m · '+angle+'° '+preview.kind);}else if(gesture.kind==='pan'){offset={x:gesture.offset.x+p.x-gesture.p.x,y:gesture.offset.y+p.y-gesture.p.y};}draw();});
function finish(e,accept){if(!gesture||e.pointerId!==gesture.id)return;const g=gesture;gesture=null;preview=null;
 if(accept&&g.kind==='wall'){const b=snapPoint(world(local(e)),hist.value.walls,g.a,zoom,magnet).point;if(validWall(g.a,b)){commit({...hist.value,walls:[...hist.value.walls,{id:crypto.randomUUID(),a:g.a,b}]});return;}}draw();}
svg.addEventListener('pointerup',e=>finish(e,true));svg.addEventListener('pointercancel',e=>finish(e,false));svg.addEventListener('lostpointercapture',e=>finish(e,false));
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{tool=b.dataset.tool;gesture=null;preview=null;selected=null;for(const t of document.querySelectorAll('[data-tool]'))t.setAttribute('aria-pressed',String(t===b));status({wall:'Wand ziehen',select:'Wand antippen',pan:'Plan ziehen'}[tool]);draw();};
$('snap').onclick=()=>{magnet=!magnet;$('snap').setAttribute('aria-pressed',String(magnet));status('Magnet '+(magnet?'aktiv':'aus'));};
$('undo').onclick=()=>{hist.undo();selected=null;changed();};$('redo').onclick=()=>{hist.redo();selected=null;changed();};$('remove').onclick=()=>{const id=selected;selected=null;commit({...hist.value,walls:hist.value.walls.filter(w=>w.id!==id)});};
function layout(){const v=$('viewPane'),p=$('planPane');v.hidden=!visible;$('divider').hidden=!visible||full;workspace.classList.toggle('full',full);$('app').classList.toggle('is-full',full);p.style.flex=visible&&!full?'1 1 0':'1';v.style.flex=visible&&!full?String(ratio/(1-ratio))+' 1 0':'1';$('preview').textContent=visible?'3D schliessen':'3D öffnen';$('preview').setAttribute('aria-pressed',String(visible));$('full').textContent=full?'Verkleinern':'Vollbild';if(visible){try{if(!view){view=createView($('scene'));view.update(hist.value);view.show();view.fit();}else view.show();}catch(e){$('sceneError').hidden=false;}}else view?.hide();}
function open3d(on){visible=on;full=false;layout();}
$('preview').onclick=()=>open3d(!visible);$('close3d').onclick=()=>open3d(false);$('full').onclick=()=>{full=!full;layout();};$('fit3d').onclick=()=>view?.fit();
const divider=$('divider');let resizing=null;
divider.addEventListener('pointerdown',e=>{resizing=e.pointerId;divider.setPointerCapture(e.pointerId);});
divider.addEventListener('pointermove',e=>{if(resizing!==e.pointerId)return;const r=workspace.getBoundingClientRect(),horizontal=getComputedStyle(workspace).flexDirection==='row';ratio=clamp(horizontal?(r.right-e.clientX)/r.width:(r.bottom-e.clientY)/r.height,.22,.78);layout();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])divider.addEventListener(event,()=>resizing=null);
divider.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();ratio=clamp(ratio+(['ArrowUp','ArrowLeft'].includes(e.key)?.05:-.05),.22,.78);layout();}});
const dialog=$('projectDialog');$('menu').onclick=()=>{const m=hist.value;$('projectName').value=m.name;$('height').value=m.height;$('thickness').value=m.thickness;dialog.showModal();$('menu').setAttribute('aria-expanded','true');};
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{$('menu').setAttribute('aria-expanded','false');const m=hist.value,next={...m,name:$('projectName').value.trim()||'Mein Haus',height:clamp(Number($('height').value)||2.7,2,5),thickness:clamp(Number($('thickness').value)||.2,.08,.6)};if(next.name!==m.name||next.height!==m.height||next.thickness!==m.thickness)commit(next);});
$('reset').onclick=()=>{if(confirm('Neuen leeren Plan erstellen? Der bisherige Plan bleibt bis zum Neustart über Rückgängig erreichbar.')){const m=empty();$('projectName').value=m.name;$('height').value=m.height;$('thickness').value=m.thickness;selected=null;commit(m);dialog.close();fit();}};
draw();layout();