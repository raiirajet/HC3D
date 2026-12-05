// RC183–186: reusable interaction rules, independent of DOM and persistence.
export const TAP_SLOP=10,DRAG_SLOP=8,HOLD_MS=520;
export function tapMatches(start,end,{slop=TAP_SLOP}={}){return !!start&&!!end&&start.id===end.id&&[start.x,start.y,end.x,end.y].every(Number.isFinite)&&Math.hypot(end.x-start.x,end.y-start.y)<=slop}
export function splitAxis(width,height){return width>=600&&width>=height*1.3?'horizontal':'vertical'}
export function splitRatio(value,width,height,axis=splitAxis(width,height)){const span=(axis==='horizontal'?width:height)-12;if(!Number.isFinite(span)||span<=0)return .5;const minimum=Math.min(.42,Math.max(.22,100/span));return Math.min(1-minimum,Math.max(minimum,Number.isFinite(value)?value:.5))}
export function backLayer(s){return ['modal','valley','edit3d','draft','inspector','floating','focus','project'].find(k=>s[k])||'home'}
export function shortcutFor(key,{ctrl=false,meta=false,shift=false,editable=false,modal=false,repeat=false}={}){if(editable||modal||repeat)return null;const k=String(key).toLowerCase();if(ctrl||meta){if(k==='z')return shift?'redo':'undo';if(k==='y')return 'redo';if(k==='k')return 'tools';return null}if(k==='escape')return 'back';if(k==='f')return 'fit';if(k==='v')return 'select';if(k==='h')return 'pan';return null}
