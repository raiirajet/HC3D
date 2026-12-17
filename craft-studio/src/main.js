import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {STLExporter} from 'three/addons/exporters/STLExporter.js';
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Capacitor} from '@capacitor/core';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {blank,object,History,load,KEY,clone,snap,validPolygon,validate} from './model.js';
import './style.css';
const $=id=>document.getElementById(id);
$('app').innerHTML=`<header><div class="brand"><img src="./icon.svg" alt=""><strong>Craft Studio 3D</strong></div><button id="undo" aria-label="Rückgängig" title="Rückgängig">↶</button><button id="redo" aria-label="Wiederholen" title="Wiederholen">↷</button><button id="objects" aria-label="Objekte und Eigenschaften">Objekte</button><button id="menu" aria-label="Projekt und Export">☰</button></header>
<main id="workspace"><div id="viewport" aria-label="3D-Arbeitsfläche"></div><div id="fatal" hidden></div>
<div id="tools" role="toolbar" aria-label="Modellierung"><button id="navigate">Orbit</button><button id="select">Wählen</button><button id="add">＋ Körper</button><button id="draw">Skizze</button><button id="move">Bewegen</button><button id="rotate">Drehen</button><button id="scale">Skalieren</button></div>
<div id="views" role="toolbar" aria-label="Ansichten"><button data-view="front">Vorn</button><button data-view="top">Oben</button><button data-view="right">Rechts</button><button data-view="iso">3D</button><button id="fit">Fokus</button></div>
<div id="cursor" hidden>⊕</div><div id="nav"><button id="precision" aria-pressed="false">⊕ Präzision</button><button id="snap" aria-pressed="true">Magnet 10 cm</button></div>
<div id="pad" hidden aria-label="Präzisionscursor"><span></span><button data-step="0,-1" aria-label="Cursor nach oben">↑</button><span></span><button data-step="-1,0" aria-label="Cursor nach links">←</button><button id="confirm" aria-label="Cursor bestätigen">✓</button><button data-step="1,0" aria-label="Cursor nach rechts">→</button><span></span><button data-step="0,1" aria-label="Cursor nach unten">↓</button><span></span></div>
<section id="sketch" hidden aria-label="Skizze"><label>Ebene <select id="plane"><option>XZ</option><option>XY</option><option>YZ</option></select></label><label>Versatz m <input id="offset" type="number" value="0" step=".1"></label><label>Tiefe m <input id="depth" type="number" value=".3" min=".001" step=".1"></label><span id="points">0 Punkte</span><button id="pop">− Punkt</button><button id="extrude">Extrudieren</button><button id="cancel">Abbrechen</button></section>
<aside id="panel" hidden aria-label="Objekte und Eigenschaften"></aside></main><footer><span id="status" role="status" aria-live="polite">Bereit</span><span id="count">0 Objekte · m</span></footer>
<dialog id="primitive"><h2>Grundkörper</h2><div class="buttons"><button data-kind="box">Würfel</button><button data-kind="sphere">Kugel</button><button data-kind="cylinder">Zylinder</button><button data-kind="cone">Kegel</button><button data-kind="torus">Ring</button><button data-kind="capsule">Kapsel</button><button data-close="primitive">Schliessen</button></div></dialog>
<dialog id="project"><h2>Projekt & Austausch</h2><label>Projektname<input id="title" maxlength="120"></label><div class="buttons"><button id="rename">Name übernehmen</button><button id="new">Neues Projekt</button><button id="backup">JSON sichern</button><button id="restore">JSON öffnen</button><button id="import">3D importieren</button><button data-export="glb">GLB</button><button data-export="obj">OBJ</button><button data-export="stl">STL</button><button data-export="png">PNG</button><button data-close="project">Schliessen</button></div><p>Offline · Meter · Y nach oben. GLB/OBJ/STL exportieren sichtbare Körper; STL enthält keine Materialien. Import übernimmt Geometrie, keine Animationen oder Texturen.</p><p>Navigation: 1 Finger drehen, 2 Finger schieben/zoomen. Skizze: Ebene antippen oder Präzisionscursor bestätigen. Maus: links drehen, rechts schieben, Rad zoomen. Entf löscht Auswahl, Strg/Z macht rückgängig.</p></dialog><input id="file" type="file" hidden>`;
const status=s=>{$('status').textContent=s};
const restored=load(localStorage);const history=new History(restored.doc);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})}
catch(e){$('fatal').hidden=false;$('fatal').textContent='WebGL ist auf diesem Gerät nicht verfügbar. Bitte aktualisiere Browser oder Android System WebView.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
$('viewport').append(renderer.domElement);
const canvas=renderer.domElement,scene=new T.Scene();scene.background=new T.Color('#172536');
const camera=new T.PerspectiveCamera(42,1,.005,20000);camera.position.set(5,4,6);
const orbit=new OrbitControls(camera,canvas);orbit.target.set(0,.2,0);orbit.enableDamping=true;orbit.dampingFactor=.12;orbit.minDistance=.04;orbit.maxDistance=10000;orbit.update();
const gizmo=new TransformControls(camera,canvas);gizmo.setSize(.8);scene.add(gizmo.getHelper());
const model=new T.Group();scene.add(model);
const grid=new T.GridHelper(100,200,0x507b90,0x2d4658);scene.add(grid);scene.add(new T.AxesHelper(2));
scene.add(new T.HemisphereLight(0xdfeeff,0x46546b,2.1));const sun=new T.DirectionalLight(0xffecd4,3);sun.position.set(4,8,5);scene.add(sun);const fill=new T.DirectionalLight(0x8bc7ff,1.4);fill.position.set(-4,2,-5);scene.add(fill);
let selected=null, mode='navigate',step=.1,precision=false,cursor=[.5,.5],points=[],draftPlane='XZ',draftOffset=0,sketchVisual=new T.Group(),selectionBox=null,gesture=null,activePointers=new Set(),busy=false,importMode='json';
scene.add(sketchVisual);
const meshes=new Map();const ray=new T.Raycaster();
function disposeGroup(group){for(const c of [...group.children]){group.remove(c);c.traverse(n=>{n.geometry?.dispose();if(n.material){for(const m of [].concat(n.material))m.dispose()}})}}
function geometry(o){
 switch(o.kind){
 case 'box':return new T.BoxGeometry(1,1,1);case 'sphere':return new T.SphereGeometry(.5,40,24);case 'cylinder':return new T.CylinderGeometry(.5,.5,1,40);case 'cone':return new T.ConeGeometry(.5,1,40);case 'torus':return new T.TorusGeometry(.35,.15,16,48);case 'capsule':return new T.CapsuleGeometry(.3,.4,12,24);
 case 'extrude':{const shape=new T.Shape();o.points.forEach((p,i)=>i?shape.lineTo(...p):shape.moveTo(...p));shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:o.depth,bevelEnabled:false,steps:1});if(o.plane==='XZ'){g.rotateX(-Math.PI/2);g.translate(0,o.offset,0)}if(o.plane==='XY')g.translate(0,0,o.offset);if(o.plane==='YZ'){g.rotateY(Math.PI/2);g.translate(o.offset,0,0)}return g}
 case 'mesh':{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.vertices,3));g.computeVertexNormals();return g}
 }
}
function material(o){return new T.MeshStandardMaterial({color:o.color,roughness:o.roughness,metalness:o.metalness,opacity:o.opacity,transparent:o.opacity<1,side:T.DoubleSide,depthWrite:o.opacity===1})}
function rebuild(){
 gizmo.detach();if(selectionBox){scene.remove(selectionBox);selectionBox.geometry.dispose();selectionBox.material.dispose();selectionBox=null}disposeGroup(model);meshes.clear();
 for(const o of history.doc.objects){const mesh=new T.Mesh(geometry(o),material(o));mesh.name=o.name;mesh.userData.id=o.id;mesh.position.fromArray(o.p);mesh.rotation.set(...o.r);mesh.scale.fromArray(o.s);mesh.visible=!o.hidden;model.add(mesh);meshes.set(o.id,mesh)}
 if(!meshes.has(selected))selected=null;refreshSelection();renderPanel();$('count').textContent=history.doc.objects.length+' Objekte · m';$('undo').disabled=!history.past.length;$('redo').disabled=!history.future.length;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(history.doc));return true}catch(e){status('Speicher voll oder gesperrt. Bitte JSON sichern.');return false}}
function mutate(fn,msg){if(busy||gizmo.dragging)return false;try{if(history.change(fn)){rebuild();if(save())status(msg||'Gespeichert');return true}return false}catch(e){status(e.message);return false}}
function pick(id){selected=id;refreshSelection();renderPanel()}
function refreshSelection(){
 gizmo.detach();if(selectionBox){scene.remove(selectionBox);selectionBox.geometry.dispose();selectionBox.material.dispose();selectionBox=null}
 const o=history.doc.objects.find(o=>o.id===selected),m=meshes.get(selected);if(!m||o.hidden)return;
 selectionBox=new T.BoxHelper(m,0x86f7df);scene.add(selectionBox);
 if(!o.locked&&['move','rotate','scale'].includes(mode)){gizmo.setMode({move:'translate',rotate:'rotate',scale:'scale'}[mode]);gizmo.attach(m)}
}
function setMode(m){mode=m;for(const id of ['navigate','select','draw','move','rotate','scale'])$(id).setAttribute('aria-pressed',String(m===id));$('sketch').hidden=m!=='draw';if(m!=='draw')clearSketchVisual();else{$('panel').hidden=true;updateSketch()}refreshSelection();status(m==='draw'?'Punkte auf Arbeitsebene setzen':m==='navigate'?'Orbit · Zwei Finger: Pan / Zoom':'Objekt wählen oder Eigenschaften ändern')}
function edit(id,fn,msg){return mutate(d=>{const o=d.objects.find(o=>o.id===id);if(o)fn(o)},msg)}
function add(kind){const pos=orbit.target.toArray().map(v=>snap(v,step));pos[1]=snap(Math.max(.5,pos[1]),step);const o=object(kind,{p:pos});if(mutate(d=>d.objects.push(o),'Grundkörper erstellt')){pick(o.id);setMode('move');$('panel').hidden=false}if($('primitive').open)$('primitive').close()}
function remove(){const id=selected,o=history.doc.objects.find(o=>o.id===id);if(!o||o.locked){status('Kein bearbeitbares Objekt gewählt');return}if(mutate(d=>d.objects=d.objects.filter(o=>o.id!==id),'Objekt gelöscht'))pick(null)}
function duplicate(){const o=history.doc.objects.find(o=>o.id===selected);if(!o)return;const n=object(o.kind,{...clone(o),id:crypto.randomUUID(),name:(o.name+' Kopie').slice(0,120),locked:false,p:[o.p[0]+.2,o.p[1],o.p[2]]});if(mutate(d=>d.objects.push(n),'Dupliziert'))pick(n.id)}
function el(tag,text,parent){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(parent)parent.append(n);return n}
function btn(parent,label,fn){const b=el('button',label,parent);b.addEventListener('click',fn);return b}
function field(parent,label,type,value,onChange,attrs={}){const l=el('label',label,parent);const i=el('input',undefined,l);i.type=type;i.value=value;Object.assign(i,attrs);i.addEventListener('change',()=>onChange(i.value));return i}
function renderPanel(){const p=$('panel');p.replaceChildren();const row=el('div',undefined,p);row.className='buttons';btn(row,'Schliessen',()=>p.hidden=true);el('h2','Objekte',p);for(const o of history.doc.objects){const r=el('div',undefined,p);r.className='objectrow';const b=btn(r,o.name,()=>pick(o.id));b.setAttribute('aria-pressed',String(o.id===selected));btn(r,o.hidden?'Einblenden':'Ausblenden',()=>edit(o.id,n=>n.hidden=!n.hidden,'Sichtbarkeit geändert'));}const o=history.doc.objects.find(o=>o.id===selected);if(!o){el('p','Wähle einen Körper oder erstelle einen neuen.',p);return}
 el('h2','Eigenschaften',p);field(p,'Name','text',o.name,v=>edit(o.id,n=>n.name=v.slice(0,120)),{maxLength:120,disabled:o.locked});
 for(const [label,key,factor] of [['Position (m)','p',1],['Drehung (°)','r',180/Math.PI],['Skalierung (Faktor)','s',1]]){el('h2',label,p);const r=el('div',undefined,p);r.className='fields';['X','Y','Z'].forEach((axis,i)=>field(r,axis,'number',Number((o[key][i]*factor).toFixed(5)),v=>{if(v.trim()===''){renderPanel();return}const num=Number(v)/factor;if(!edit(o.id,n=>n[key][i]=num))renderPanel()},{step:'any',disabled:o.locked}))}
 el('h2','Material',p);field(p,'Farbe','color',o.color,v=>edit(o.id,n=>n.color=v),{disabled:o.locked});for(const [l,k,min] of [['Rauheit','roughness',0],['Metallisch','metalness',0],['Deckkraft','opacity',.05]])field(p,l,'number',o[k],v=>{if(v.trim()&&!edit(o.id,n=>n[k]=Number(v)))renderPanel()},{min,max:1,step:.05,disabled:o.locked});
 const presets=el('div',undefined,p);presets.className='buttons';for(const [n,c,r,m,a] of [['Holz','#b48b60',.75,0,1],['Metall','#b2b9c7',.24,.9,1],['Kunststoff','#4db6b8',.42,0,1],['Glas (transparent)','#a1d8e5',.12,0,.25]]){const b=btn(presets,n,()=>edit(o.id,x=>Object.assign(x,{color:c,roughness:r,metalness:m,opacity:a})));b.disabled=o.locked}
 const actions=el('div',undefined,p);actions.className='buttons';btn(actions,o.locked?'Entsperren':'Sperren',()=>edit(o.id,n=>n.locked=!n.locked));btn(actions,'Duplizieren',duplicate);btn(actions,'Löschen',remove).disabled=o.locked;
}
gizmo.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;if(!e.value&&gizmo.object){const mesh=gizmo.object,id=mesh.userData.id,props={p:mesh.position.toArray(),r:[mesh.rotation.x,mesh.rotation.y,mesh.rotation.z],s:mesh.scale.toArray()};queueMicrotask(()=>{if(!edit(id,o=>Object.assign(o,props),'Transformation gespeichert'))rebuild()})}});
gizmo.addEventListener('objectChange',()=>{selectionBox?.update()});
function updateSnap(){gizmo.setTranslationSnap(step||null);gizmo.setRotationSnap(step?Math.PI/12:null);gizmo.setScaleSnap(step||null);$('snap').setAttribute('aria-pressed',String(step>0));$('snap').textContent=step?'Magnet 10 cm':'Magnet aus'}
function view(dir){const t=orbit.target.clone(),dist=Math.max(.4,camera.position.distanceTo(t));const v={front:[0,0,1],top:[0,1,.00001],right:[1,0,0],iso:[1,.8,1]}[dir];camera.position.copy(t).add(new T.Vector3(...v).normalize().multiplyScalar(dist));orbit.update()}
function fit(){const visible=[...meshes.values()].filter(m=>m.visible),target=meshes.get(selected),items=target?.visible?[target]:visible;const box=new T.Box3();for(const m of items)box.expandByObject(m);if(box.isEmpty()){orbit.target.set(0,0,0);camera.position.set(5,4,6)}else{const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()).length(),dir=camera.position.clone().sub(orbit.target).normalize();orbit.target.copy(center);camera.position.copy(center).addScaledVector(dir,Math.max(.1,size/Math.tan(T.MathUtils.degToRad(camera.fov/2))))}orbit.update()}
function coordinates(x,y){const rect=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera)}
function hitPlane(x,y){coordinates(x,y);const normal=new T.Vector3(...({XZ:[0,1,0],XY:[0,0,1],YZ:[1,0,0]}[draftPlane]));const p=ray.ray.intersectPlane(new T.Plane(normal,-draftOffset),new T.Vector3());if(!p||p.length()>10000)return null;const xy={XZ:[p.x,-p.z],XY:[p.x,p.y],YZ:[-p.z,p.y]}[draftPlane];return xy.map(v=>snap(v,step))}
function world(p){return new T.Vector3(...({XZ:[p[0],draftOffset,-p[1]],XY:[p[0],p[1],draftOffset],YZ:[draftOffset,p[1],-p[0]]}[draftPlane]))}
function clearSketchVisual(){disposeGroup(sketchVisual)}
function updateSketch(){clearSketchVisual();const g=new T.GridHelper(20,40,0x69a2b4,0x476475);if(draftPlane==='XY'){g.rotateX(Math.PI/2);g.position.z=draftOffset}if(draftPlane==='YZ'){g.rotateZ(Math.PI/2);g.position.x=draftOffset}if(draftPlane==='XZ')g.position.y=draftOffset+.002;sketchVisual.add(g);const v=points.map(world);if(v.length>1)sketchVisual.add(new T.Line(new T.BufferGeometry().setFromPoints(v),new T.LineBasicMaterial({color:0x8effdf,depthTest:false})));for(const p of v){const dot=new T.Mesh(new T.SphereGeometry(.025,10,8),new T.MeshBasicMaterial({color:0x8effdf,depthTest:false}));dot.position.copy(p);sketchVisual.add(dot)}$('points').textContent=points.length+' Punkte';$('plane').disabled=points.length>0;$('offset').disabled=points.length>0;$('extrude').disabled=points.length<3}
function act(x,y){if(mode==='draw'){const p=hitPlane(x,y);if(!p){status('Arbeitsebene nicht getroffen – Ansicht ändern');return}if(points.length>=512){status('Maximal 512 Punkte');return}if(points.at(-1)?.every((v,i)=>Math.abs(v-p[i])<1e-8)){status('Punkt bereits gesetzt');return}points.push(p);updateSketch();status('Punkt: '+p.map(v=>v.toFixed(3)).join(' / ')+' m');return}if(mode!=='navigate'){coordinates(x,y);const h=ray.intersectObjects([...meshes.values()].filter(m=>m.visible),false)[0];pick(h?.object.userData.id??null);if(h)status('Ausgewählt: '+h.object.name)}}
canvas.addEventListener('pointerdown',e=>{activePointers.add(e.pointerId);if(activePointers.size===1)gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),multi:false,gizmo:gizmo.axis!==null&&gizmo.enabled&&!!gizmo.object};else if(gesture)gesture.multi=true});
function end(e,cancel=false){activePointers.delete(e.pointerId);if(gesture?.id===e.pointerId){const g=gesture;gesture=null;if(!cancel&&!g.multi&&!g.gizmo&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<7&&performance.now()-g.time<650&&e.button===0&&!precision)act(e.clientX,e.clientY)}}
canvas.addEventListener('pointerup',e=>end(e));canvas.addEventListener('pointercancel',e=>end(e,true));canvas.addEventListener('lostpointercapture',e=>end(e,true));window.addEventListener('blur',()=>{activePointers.clear();gesture=null});
function cursorUpdate(){$('cursor').style.left=(cursor[0]*100)+'%';$('cursor').style.top=(cursor[1]*100)+'%'}
$('precision').onclick=()=>{precision=!precision;$('precision').setAttribute('aria-pressed',String(precision));$('pad').hidden=!precision;$('cursor').hidden=!precision;if(precision){$('panel').hidden=true;if(mode==='navigate')setMode('select')}cursorUpdate()};
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.step.split(',').map(Number),r=canvas.getBoundingClientRect();cursor=[Math.max(.02,Math.min(.98,cursor[0]+x*3/r.width)),Math.max(.02,Math.min(.98,cursor[1]+y*3/r.height))];cursorUpdate()});
$('confirm').onclick=()=>{const r=canvas.getBoundingClientRect();act(r.left+cursor[0]*r.width,r.top+cursor[1]*r.height)};
$('plane').onchange=()=>{draftPlane=$('plane').value;updateSketch();view({XZ:'top',XY:'front',YZ:'right'}[draftPlane])};$('offset').onchange=()=>{const n=Number($('offset').value);if(Number.isFinite(n)&&Math.abs(n)<=10000){draftOffset=n;updateSketch()}else $('offset').value=draftOffset};
$('pop').onclick=()=>{points.pop();updateSketch()};$('cancel').onclick=()=>{points=[];setMode('navigate')};
$('extrude').onclick=()=>{const depth=Number($('depth').value);if(!validPolygon(points)){status('Geschlossene, nicht selbstschneidende Kontur erforderlich');return}if(!Number.isFinite(depth)||depth<.001||depth>10000){status('Tiefe zwischen 0.001 und 10000 m');return}const o=object('extrude',{p:[0,0,0],points:clone(points),plane:draftPlane,offset:draftOffset,depth});if(mutate(d=>d.objects.push(o),'Skizze extrudiert')){points=[];pick(o.id);setMode('move');view('iso')}};
for(const m of ['navigate','select','draw','move','rotate','scale'])$(m).onclick=()=>setMode(m);
$('add').onclick=()=>$('primitive').showModal();document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>add(b.dataset.kind));document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));$('fit').onclick=fit;$('snap').onclick=()=>{step=step?0:.1;updateSnap()};$('objects').onclick=()=>{$('panel').hidden=!$('panel').hidden;renderPanel()};
function undo(redo=false){if(busy||gizmo.dragging)return;if(redo?history.redo():history.undo()){rebuild();if(save())status(redo?'Wiederholt':'Rückgängig')}}
$('undo').onclick=()=>undo();$('redo').onclick=()=>undo(true);
$('menu').onclick=()=>{$('title').value=history.doc.title;$('project').showModal()};$('rename').onclick=()=>mutate(d=>d.title=$('title').value.slice(0,120),'Projektname gespeichert');$('new').onclick=()=>{if(confirm('Neues Projekt? Sichere das bisherige Projekt zuerst als JSON.')){points=[];mutate(d=>Object.assign(d,blank()),'Neues Projekt');pick(null);setMode('navigate');$('project').close()}};
function safeName(){return history.doc.title.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,60)||'CraftStudio'}
async function output(blob,ext){const name=safeName()+'.'+ext;if(Capacitor.isNativePlatform()){const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)});const result=await Filesystem.writeFile({path:Date.now()+'-'+name,data,directory:Directory.Cache});await Share.share({title:name,files:[result.uri]})}else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}status('Export bereit: '+name)}
async function runTask(fn){if(busy)return;busy=true;try{await fn()}catch(e){status('Fehler: '+e.message)}finally{busy=false}}
$('backup').onclick=()=>runTask(()=>output(new Blob([JSON.stringify(history.doc)],{type:'application/json'}),'json'));
$('restore').onclick=()=>{importMode='json';$('file').accept='.json';$('file').click()};$('import').onclick=()=>{importMode='mesh';$('file').accept='.glb,.obj,.stl';$('file').click()};
async function readMesh(file){
 const ext=file.name.toLowerCase().split('.').pop();let group;
 if(ext==='stl'){group=new T.Mesh(new STLLoader().parse(await file.arrayBuffer()),new T.MeshStandardMaterial({color:0x87b9ca}))}
 else if(ext==='obj')group=new OBJLoader().parse(await file.text());
 else if(ext==='glb'){const manager=new T.LoadingManager();manager.setURLModifier(url=>{if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('Externe GLB-Ressourcen werden nicht geladen');return url});group=(await new GLTFLoader(manager).parseAsync(await file.arrayBuffer(),'')).scene}
 else throw Error('Nur GLB, OBJ und STL werden unterstützt');
 const out=[];let total=0;group.updateMatrixWorld(true);
 try{group.traverse(n=>{if(!n.isMesh)return;const g=n.geometry,p=g.getAttribute('position');if(!p)return;const count=g.index?.count??p.count;total+=count;if(total>300000||out.length>=500)throw Error('Import überschreitet Geometrie-Limit');const vertices=[],v=new T.Vector3();for(let i=0;i<count;i++){v.fromBufferAttribute(p,g.index?g.index.getX(i):i).applyMatrix4(n.matrixWorld);vertices.push(v.x,v.y,v.z)}const mat=Array.isArray(n.material)?n.material[0]:n.material;out.push(object('mesh',{name:(n.name||file.name).slice(0,120),p:[0,0,0],vertices,color:mat?.color?'#'+mat.color.getHexString():'#67b9ce'}))})}finally{group.traverse(n=>{n.geometry?.dispose();for(const m of [].concat(n.material||[])){for(const val of Object.values(m))if(val?.isTexture)val.dispose();m.dispose()}})}
 if(!out.length)throw Error('Keine Dreiecksgeometrie gefunden');return out;
}
$('file').onchange=async()=>{const file=$('file').files[0],kind=importMode;$('file').value='';if(!file||busy)return;busy=true;try{if(file.size>25*1024*1024)throw Error('Datei grösser als 25 MB');if(kind==='json'){const doc=validate(JSON.parse(await file.text()));if(!confirm('Aktives Projekt durch Import ersetzen?'))return;history.apply(doc)}else{const objects=await readMesh(file);history.change(d=>d.objects.push(...objects));selected=objects[0].id}points=[];rebuild();if(save())status('Import erfolgreich');$('project').close();fit()}catch(e){status('Import abgebrochen: '+e.message)}finally{busy=false}};
document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>runTask(async()=>{const ext=b.dataset.export;if(ext==='png'){renderer.render(scene,camera);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG konnte nicht erzeugt werden');await output(blob,ext);return}
 const group=new T.Group();for(const m of meshes.values())if(m.visible)group.add(m.clone());if(!group.children.length)throw Error('Keine sichtbaren Körper');group.updateMatrixWorld(true);let data;if(ext==='glb')data=await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:true});if(ext==='obj')data=new OBJExporter().parse(group);if(ext==='stl')data=new STLExporter().parse(group,{binary:true});await output(new Blob([data],{type:'application/octet-stream'}),ext)}));
window.addEventListener('keydown',e=>{if(e.target.matches?.('input,select,textarea')||document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey)}else if(e.key==='Delete')remove();else if(e.key==='Escape'){points=[];setMode('navigate')}else if(e.key==='Enter'&&precision)$('confirm').click()});
function resize(){const r=$('viewport').getBoundingClientRect();if(!r.width||!r.height)return;camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false)}
new ResizeObserver(resize).observe($('viewport'));resize();rebuild();setMode('navigate');updateSnap();if(restored.error)status(restored.error);
renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera)});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);status('Grafikkontext verloren. Projekt bleibt lokal gespeichert.')});canvas.addEventListener('webglcontextrestored',()=>{renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera)});status('Grafikkontext wiederhergestellt')});
if(import.meta.env.PROD&&!Capacitor.isNativePlatform()&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>status('Offline-Cache nicht verfügbar'));
