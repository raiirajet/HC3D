// Pure geometry and SVG for non-interactive underlays and a bounded floating preview.
export function lowerLevel(levels,current){return current?levels.filter(q=>q.z<current.z).sort((a,b)=>b.z-a.z)[0]||null:null}
export function clampPreview(rect,width,height){const W=Math.max(0,width),H=Math.max(0,height),clamp=(n,min,max)=>Math.max(min,Math.min(max,n));const w=clamp(rect.w,Math.min(180,W),W),h=clamp(rect.h,Math.min(120,H),H);return {x:clamp(rect.x,0,W-w),y:clamp(rect.y,0,H-h),w,h}}
export function ghostMarkup(lower,rooms,X,Y,zoom,esc){
 const pt=q=>X(q.x)+','+Y(q.y);
 let h='<g data-floor-ghost="'+esc(lower.id)+'" pointer-events="none" aria-hidden="true">';
 for(const r of rooms){const c=r.points.reduce((a,q)=>({x:a.x+q.x/r.points.length,y:a.y+q.y/r.points.length}),{x:0,y:0});h+='<polygon data-ghost-room="1" points="'+r.points.map(pt).join(' ')+'" fill="#7a98bb" fill-opacity=".09" stroke="#6786aa" stroke-opacity=".55" stroke-dasharray="4 4"/><text x="'+X(c.x)+'" y="'+Y(c.y)+'" text-anchor="middle" fill="#54718e" fill-opacity=".85" font-size="11" stroke="#f9faf8" stroke-width="2.5" paint-order="stroke">'+esc(r.name)+' · '+r.area.toFixed(1)+' m²</text>'}
 for(const w of lower.walls){const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y,len=Math.hypot(dx,dy);if(!len)continue;const at=t=>({x:w.a.x+dx*t/len,y:w.a.y+dy*t/len});h+='<line data-ghost-wall="1" x1="'+X(w.a.x)+'" y1="'+Y(w.a.y)+'" x2="'+X(w.b.x)+'" y2="'+Y(w.b.y)+'" stroke="#6480b0" stroke-opacity=".46" stroke-dasharray="5 4" stroke-width="'+Math.max(2,w.thickness*zoom)+'"/>';for(const o of w.openings||[]){const a=at(o.t-o.width/2),b=at(o.t+o.width/2);h+='<line data-ghost-opening="'+esc(o.type)+'" x1="'+X(a.x)+'" y1="'+Y(a.y)+'" x2="'+X(b.x)+'" y2="'+Y(b.y)+'" stroke="'+(o.type==='window'?'#4596b4':'#9b8066')+'" stroke-opacity=".75" stroke-width="3"/>'}}
 return h+'</g>';
}

// Plan zoom/focus controls occupy the top rail; a floating preview must never cover them.
export function previewRailHeight(height){return height>=170?52:Math.max(0,Math.min(52,height-100))}
export function clampStudioPreview(rect,width,height){const rail=previewRailHeight(height),r=clampPreview({...rect,y:rect.y-rail},width,Math.max(0,height-rail));return {...r,y:r.y+rail}}
