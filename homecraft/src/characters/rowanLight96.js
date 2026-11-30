import * as T from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0));
export const PREVIEW_LIGHTS96=Object.freeze({
 studio:{key:2.25,fill:.46,rim:1.12,hemi:.98,keyColor:0xffe9d3,fillColor:0xe4efff,rimColor:0xd1e6ff,sky:0xf0f4ff,ground:0x777b82,exposure:1.04},
 daylight:{key:2.8,fill:.28,rim:.48,hemi:1.08,keyColor:0xfff0dc,fillColor:0xdcecff,rimColor:0xe3f0ff,sky:0xdbe9f7,ground:0x82907a,exposure:1.02},
 evening:{key:1.72,fill:.52,rim:.82,hemi:.78,keyColor:0xffb477,fillColor:0xadc9ff,rimColor:0xffd5a5,sky:0x9baad0,ground:0x665e63,exposure:1.10}
});
export function previewLight96(key){return PREVIEW_LIGHTS96[key]||PREVIEW_LIGHTS96.studio}
export function applyPreviewLight96(lights,renderer,key){
 const p=previewLight96(key);
 for(const n of ['key','fill','rim']){lights[n].intensity=p[n];lights[n].color.set(p[n+'Color'])}
 lights.hemi.intensity=p.hemi;lights.hemi.color.set(p.sky);lights.hemi.groundColor.set(p.ground);renderer.toneMappingExposure=p.exposure;
 return p;
}
// Character-only material response. No extra lights or environment allocations.
export function characterEnvironment96(materialName){
 const n=String(materialName||'').toLowerCase();
 if(/skin|eyelid|ear cartilage|concha|lip|fingernail/.test(n))return .54;
 if(/hair|eyebrow/.test(n))return .66;
 if(/hardware|eyelet|zipper/.test(n))return 1.05;
 if(/iris|sclera|eye white/.test(n))return .75;
 if(/v14 |cloth|denim|canvas/.test(n))return .78;
 return .8;
}
export function applyCharacterLight96(model){
 const seen=new Set();let count=0;
 model.traverse(o=>{for(const m of [].concat(o.material||[])){
  if(!m?.isMeshStandardMaterial||seen.has(m))continue;seen.add(m);
  m.envMapIntensity=characterEnvironment96(m.name);count++;
 }});
 return {materials:count};
}
export function contactStyle96({jump=0,day=1,shadows=false,quality='medium'}={}){
 const h=clamp(jump),d=clamp(day),base=(shadows?.18:.32)*(.60+.40*d);
 return {bodyOpacity:base*(1-.75*h),bodyScale:1+h*.85,footOpacity:quality==='low'?0:base*.95*(1-clamp(h/.12)),footScale:1+h*.45};
}
