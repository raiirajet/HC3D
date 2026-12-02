// Presentation-only helpers: never mutate the plan or save schema.
export function projectPreview(p){
 const walls=p.levels?.[0]?.walls||[],points=walls.flatMap(w=>[w.a,w.b]).filter(v=>Number.isFinite(v?.x)&&Number.isFinite(v?.y));
 if(!points.length)return '<div class="hcPlanEmpty">Noch kein Grundriss</div>';
 const xs=points.map(v=>v.x),ys=points.map(v=>v.y),minX=Math.min(...xs),minY=Math.min(...ys),width=Math.max(.1,Math.max(...xs)-minX),height=Math.max(.1,Math.max(...ys)-minY),scale=Math.min(148/width,88/height),x=v=>((164-width*scale)/2+(v.x-minX)*scale).toFixed(2),y=v=>((104-height*scale)/2+(v.y-minY)*scale).toFixed(2);
 return '<svg class="hcPlanThumb" viewBox="0 0 164 104" role="img" aria-label="Grundrissvorschau"><rect width="164" height="104" rx="8" fill="var(--ui-soft)"/>'+walls.filter(w=>[w.a,w.b].every(v=>Number.isFinite(v?.x)&&Number.isFinite(v?.y))).map(w=>'<line x1="'+x(w.a)+'" y1="'+y(w.a)+'" x2="'+x(w.b)+'" y2="'+y(w.b)+'" stroke="var(--ui-ink)" stroke-width="2" stroke-linecap="round"/>').join('')+'</svg>';
}
export function projectDate(value){return Number.isFinite(value)&&Math.abs(value)<=8640000000000000?new Intl.DateTimeFormat('de-CH',{day:'2-digit',month:'2-digit',year:'numeric'}).format(value):'Datum unbekannt'}
export function homeNavigation(icon){return '<nav class="hcMainNav" aria-label="Hauptnavigation">'+[['overview','home','Übersicht'],['projects','file','Projekte'],['build','wall','Bauen'],['world','landscape','Spielwelt'],['profile','settings','Profil']].map(([id,glyph,label])=>'<button type="button" data-home-nav="'+id+'">'+icon(glyph)+'<span>'+label+'</span></button>').join('')+'</nav>'}
export const materialGroups=['Parkett & Holz','Laminat','Fliesen','Teppich','Naturstein','Beton','Fassaden','Dach','Gras','Kies','Asphalt','Wandfarben','Weitere'];
export function materialGroup(m){const s=(m.id+' '+m.name).toLowerCase();for(const [group,re] of [['Laminat',/laminat|laminate/],['Parkett & Holz',/oak|walnut|wood|parquet|parkett|eiche|nussbaum|holz|plank/],['Fliesen',/tile|fliese|ceramic/],['Teppich',/carpet|teppich/],['Dach',/roof|dach|schiefer|slate/],['Gras',/grass|rasen|wiese/],['Kies',/gravel|kies/],['Asphalt',/asphalt/],['Beton',/concrete|beton/],['Fassaden',/brick|fassade|ziegel/],['Wandfarben',/paint|farbe|plaster|putz/],['Naturstein',/stone|marmor|marble|granite|stein/]])if(re.test(s))return group;return 'Weitere'}
export function bindPremiumDialog(modal){
 const previous=document.activeElement,section=modal.querySelector('[role="dialog"]'),close=modal.querySelector('[data-close]');
 if(!section||!close)return;
 const focusable=()=>[...section.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')].filter(e=>e.getClientRects().length&&e.tabIndex>=0);
 // Only trap the top dialog; existing direct removal and Android back remain compatible.
 modal.addEventListener('keydown',e=>{if([...document.querySelectorAll('.modal')].at(-1)!==modal)return;if(e.key==='Escape'){e.preventDefault();close.click()}else if(e.key==='Tab'){const list=focusable(),first=list[0],last=list.at(-1);if(!first)return;if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
 close.addEventListener('click',()=>{if(previous?.isConnected)previous.focus({preventScroll:true})});
 // Focus on open without invoking the mobile keyboard.
 close.focus({preventScroll:true});
}
