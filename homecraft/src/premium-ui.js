import {tapMatches,splitAxis,splitRatio} from './professional-ux.js';
// Presentation-only helpers: never mutate the plan or save schema.
const thumbnails=new Map();
export function clearProjectThumbnails(){thumbnails.clear()}
export function validProjectThumbnail(v){return typeof v==='string'&&v.length<=150000&&/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)}
export function captureProjectThumbnail(p,view){try{const canvas=view.renderer.domElement;if(!view.root||!canvas.width||!canvas.height||!view.el.clientWidth||!view.el.clientHeight)return false;view.renderer.render(view.scene,view.cam);const thumb=document.createElement('canvas');thumb.width=320;thumb.height=Math.max(100,Math.min(240,Math.round(320*canvas.height/canvas.width)));const ctx=thumb.getContext('2d');if(!ctx)return false;ctx.drawImage(canvas,0,0,thumb.width,thumb.height);const url=thumb.toDataURL('image/webp',.72);if(!validProjectThumbnail(url))return false;p.previewImage=url;thumbnails.delete(p.id);thumbnails.set(p.id,{updated:p.updated,url});while(thumbnails.size>16)thumbnails.delete(thumbnails.keys().next().value);return true}catch{return false}}
export function projectPreview(p){
 if(validProjectThumbnail(p.previewImage))return '<img class="hcPlanThumb hcRenderedThumb" alt="3D-Projektvorschau" src="'+p.previewImage+'" width="320" height="200" loading="lazy">';const cached=thumbnails.get(p.id);if(cached&&cached.updated===p.updated)return '<img class="hcPlanThumb hcRenderedThumb" alt="3D-Projektvorschau" src="'+cached.url+'" width="320" height="200">';
 const walls=p.levels?.[0]?.walls||[],points=walls.flatMap(w=>[w.a,w.b]).filter(v=>Number.isFinite(v?.x)&&Number.isFinite(v?.y));
 if(!points.length)return '<div class="hcPlanEmpty">Noch kein Grundriss</div>';
 const xs=points.map(v=>v.x),ys=points.map(v=>v.y),minX=Math.min(...xs),minY=Math.min(...ys),width=Math.max(.1,Math.max(...xs)-minX),height=Math.max(.1,Math.max(...ys)-minY),scale=Math.min(148/width,88/height),x=v=>((164-width*scale)/2+(v.x-minX)*scale).toFixed(2),y=v=>((104-height*scale)/2+(v.y-minY)*scale).toFixed(2);
 return '<svg class="hcPlanThumb" viewBox="0 0 164 104" role="img" aria-label="Grundrissvorschau"><rect width="164" height="104" rx="8" fill="var(--ui-soft)"/>'+walls.filter(w=>[w.a,w.b].every(v=>Number.isFinite(v?.x)&&Number.isFinite(v?.y))).map(w=>'<line x1="'+x(w.a)+'" y1="'+y(w.a)+'" x2="'+x(w.b)+'" y2="'+y(w.b)+'" stroke="var(--ui-ink)" stroke-width="2" stroke-linecap="round"/>').join('')+'</svg>';
}
export function projectDate(value){return Number.isFinite(value)&&Math.abs(value)<=8640000000000000?new Intl.DateTimeFormat('de-CH',{day:'2-digit',month:'2-digit',year:'numeric'}).format(value):'Datum unbekannt'}
export function homeNavigation(icon){return '<nav class="hcMainNav" aria-label="Hauptnavigation">'+[['overview','home','Übersicht'],['projects','file','Projekte'],['build','wall','Bauen'],['world','landscape','Spielwelt'],['profile','user','Profil']].map(([id,glyph,label])=>'<button type="button" data-home-nav="'+id+'" aria-current="'+(id==='overview'?'page':'false')+'">'+icon(glyph)+'<span>'+label+'</span></button>').join('')+'</nav>'}
export const materialGroups=['Parkett & Holz','Laminat','Fliesen','Teppich','Naturstein','Beton','Fassaden','Dach','Gras','Kies','Asphalt','Wandfarben','Weitere'];
export function materialGroup(m){const s=(m.id+' '+m.name).toLowerCase();for(const [group,re] of [['Laminat',/laminat|laminate/],['Parkett & Holz',/oak|walnut|wood|parquet|parkett|eiche|nussbaum|holz|plank/],['Fliesen',/tile|fliese|ceramic/],['Teppich',/carpet|teppich/],['Dach',/roof|dach|schiefer|slate/],['Gras',/grass|rasen|wiese/],['Kies',/gravel|kies/],['Asphalt',/asphalt/],['Beton',/concrete|beton/],['Fassaden',/brick|fassade|ziegel/],['Wandfarben',/paint|farbe|plaster|putz/],['Naturstein',/stone|marmor|marble|granite|stein/]])if(re.test(s))return group;return 'Weitere'}
const dialogBindings=new WeakMap();
function dialogTop(){return [...document.querySelectorAll('.modal')].at(-1)}
export function bindPremiumDialog(modal){
 if(dialogBindings.has(modal))return;
 const previous=document.activeElement,section=modal.querySelector('[role="dialog"]'),close=modal.querySelector('[data-close]');
 if(!section||!close)return;dialogBindings.set(modal,true);
 const focusable=()=>[...section.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')].filter(e=>e.getClientRects().length&&e.tabIndex>=0);
 const app=document.getElementById('app'),wasInert=app?.inert;if(app)app.inert=true;
 let backdrop=null,eligible=false;
 modal.addEventListener('pointerdown',e=>{eligible=false;backdrop=e.target===modal&&e.button===0&&e.isPrimary!==false?{id:e.pointerId,x:e.clientX,y:e.clientY}:null});
 modal.addEventListener('pointercancel',()=>{backdrop=null;eligible=false});
 modal.addEventListener('pointerup',e=>{eligible=e.target===modal&&tapMatches(backdrop,{id:e.pointerId,x:e.clientX,y:e.clientY});backdrop=null});
 modal.addEventListener('click',e=>{if(e.target!==modal)return;e.stopImmediatePropagation();if(dialogTop()===modal&&eligible){eligible=false;e.preventDefault();close.click()}else eligible=false});
 modal.addEventListener('keydown',e=>{if(dialogTop()!==modal)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.click()}else if(e.key==='Tab'){const list=focusable(),first=list[0],last=list.at(-1);if(!first){e.preventDefault();return}if(e.shiftKey&&(document.activeElement===first||!section.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!section.contains(document.activeElement))){e.preventDefault();first.focus()}}});
 // Most existing editors remove dialogs directly on Apply. Observe actual removal,
 // so those paths and nested dialogs restore focus just like the close button.
 const observer=new MutationObserver(()=>{if(modal.isConnected)return;observer.disconnect();const top=dialogTop();if(app&&!top)app.inert=false;if(previous?.isConnected&&(!top||top.contains(previous)))previous.focus({preventScroll:true});else if(top&&!top.contains(document.activeElement))top.querySelector('[data-close]')?.focus({preventScroll:true})});observer.observe(document.body,{childList:true});
 close.focus({preventScroll:true});
}
export function bindAdaptiveSplit(workspace,{onResize=()=>{},storage=globalThis.localStorage}={}){
 const bar=document.createElement('button');bar.type='button';bar.id='hcSplitHandle';bar.className='hcSplitHandle';bar.setAttribute('role','separator');bar.setAttribute('aria-label','Grösse der 2D- und 3D-Ansicht ändern');bar.hidden=true;bar.innerHTML='<span></span>';workspace.querySelector('#plan').after(bar);
 let preferred=.5,axis='vertical',drag=null;try{const n=Number(storage.getItem('homecraft.splitRatio'));if(n>0&&n<1)preferred=n}catch{}
 const refresh=()=>{const active=workspace.classList.contains('split'),w=workspace.clientWidth,h=workspace.clientHeight;bar.hidden=!active;axis=splitAxis(w,h);workspace.dataset.splitAxis=axis;const v=splitRatio(preferred,w,h,axis);workspace.style.setProperty('--hc-plan-ratio',String(v));bar.setAttribute('aria-orientation',axis==='horizontal'?'vertical':'horizontal');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow',String(Math.round(v*100)));bar.setAttribute('aria-valuetext',Math.round(v*100)+' Prozent Grundriss');if(active)onResize()};
 const set=v=>{preferred=splitRatio(v,workspace.clientWidth,workspace.clientHeight,axis);refresh();try{storage.setItem('homecraft.splitRatio',String(preferred))}catch{}};
 bar.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();drag={id:e.pointerId,axis};bar.setPointerCapture(e.pointerId)};
 bar.onpointermove=e=>{if(drag?.id!==e.pointerId||drag.axis!==axis)return;const r=workspace.getBoundingClientRect();set(axis==='horizontal'?(e.clientX-r.left)/r.width:(e.clientY-r.top)/r.height)};
 bar.onpointerup=bar.onpointercancel=bar.onlostpointercapture=()=>drag=null;
 bar.ondblclick=()=>set(.5);bar.onkeydown=e=>{const delta={ArrowLeft:-.05,ArrowUp:-.05,ArrowRight:.05,ArrowDown:.05}[e.key];if(delta){e.preventDefault();set(preferred+delta)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();set(e.key==='Home'?0:1)}};
 const ro=new ResizeObserver(refresh);ro.observe(workspace);return {refresh,destroy:()=>ro.disconnect()};
}

const SHEET_STATES=['compact','half','full'];
export function sheetStep(current,direction){const i=SHEET_STATES.indexOf(current);return SHEET_STATES[Math.max(0,Math.min(2,(i<0?1:i)+direction))]}
export function bindContextSheet(modal){
 const section=modal.querySelector('.dialog'),header=section?.querySelector('.dialogHeader');if(!header)return;
 const controls=document.createElement('div');controls.className='hcSheetControls';controls.setAttribute('role','group');controls.setAttribute('aria-label','Menühöhe');
 const set=state=>{section.dataset.sheet=state;for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.sheetSize===state))};
 for(const [state,label] of [['compact','Kompakt'],['half','Halb'],['full','Voll']]){const b=document.createElement('button');b.type='button';b.dataset.sheetSize=state;b.textContent=label;b.onclick=()=>set(state);controls.append(b)}header.after(controls);set('half');let drag=null;header.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,input,select'))return;drag={id:e.pointerId,y:e.clientY};header.setPointerCapture(e.pointerId)});header.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId&&Math.abs(e.clientY-drag.y)>35)set(sheetStep(section.dataset.sheet,e.clientY<drag.y?1:-1));drag=null});header.addEventListener('pointercancel',()=>drag=null);header.addEventListener('lostpointercapture',()=>drag=null);
}
const RECENT_KEY='homecraft.materialRecent';
export function recentMaterials(storage=globalThis.localStorage){try{const a=JSON.parse(storage.getItem(RECENT_KEY)||'[]');return Array.isArray(a)?a.filter(v=>typeof v==='string').slice(0,12):[]}catch{return []}}
export function rememberMaterial(id,storage=globalThis.localStorage){if(typeof id!=='string'||!id)return;try{storage.setItem(RECENT_KEY,JSON.stringify([id,...recentMaterials(storage).filter(v=>v!==id)].slice(0,12)))}catch{}}
export function bindMaterialPreview(root,{select,scale,rotation,preview,texture,photo}){
 const s=root.querySelector(select),m=root.querySelector(scale),r=root.querySelector(rotation),v=root.querySelector(preview);if(!s||!m||!r||!v)return;
 let last=null;const draw=()=>{if(last!==s.value){last=s.value;const node=texture(last);node.className='hcFinishSample';v.replaceChildren(node)}const n=Number(m.value),angle=Number(r.value);v.style.setProperty('--finish-zoom',String(Number.isFinite(n)?Math.max(.5,Math.min(4,1/Math.max(.05,n))):1));v.style.setProperty('--finish-angle',(Number.isFinite(angle)?angle:0)+'deg')};
 s.addEventListener('change',()=>{const p=photo(s.value);if(p)m.value=p.meters;draw()});m.addEventListener('input',draw);r.addEventListener('input',draw);draw();
}
export function hudPreferences(raw={}){const n=(v,min,max,f)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):f;return {size:n(raw.size,76,144,108),opacity:n(raw.opacity,25,100,75),needs:raw.needs!==false,diagnostics:raw.diagnostics===true}}

export function filterProjectCards(projects,query='',sort='recent'){const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('ß','ss').trim();const q=norm(query);return projects.filter(p=>norm(p.name).includes(q)).slice().sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'de-CH'):sort==='levels'?(b.levels.length-a.levels.length)||a.name.localeCompare(b.name,'de-CH'):(Number(b.updated)||0)-(Number(a.updated)||0))}
export function plannerHaptic(){try{if(localStorage.getItem('homecraft.plannerHaptic')==='true')navigator.vibrate?.(12)}catch{}}
