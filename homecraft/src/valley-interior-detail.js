import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyPBR} from './environment/pbr-library.js';
import {disposeMaterial} from './graphics.js';
import * as T from 'three';
import {material,box,ell,mesh,bake} from './valley-realism.js';
// Decoration is bounded by the original catalog dimensions. No new physics or save data.
export function interiorDetail(o,quality='medium'){
 const {width:w,height:h,depth:d,kind}=o;if(![w,h,d].every(v=>Number.isFinite(v)&&v>0))return null;
 const g=new T.Group(),metal=material(0x9ba2a4,{metalness:.72,roughness:.27}),black=material(0x252a2e),cream=material(0xe6ddd0),wood=material(0x8c6d51),cloth=material(0xa69a8d),screen=material(0x223746,{emissive:0x315974,emissiveIntensity:.3});
 const b=(m,x,y,z,a,e,f)=>box(g,m,x*w,y*h,z*d,a*w,e*h,f*d);const cushion=(m,x,y,z,a,e,f)=>mesh(g,new RoundedBoxGeometry(a*w,e*h,f*d,2,Math.min(a*w,e*h,f*d)*.22),m,x*w,y*h,z*d);
 const e=(m,x,y,z,a,e,f)=>ell(g,m,x*w,y*h,z*d,a*w,e*h,f*d);
 if(['sofa','armchair','cornerSofa','bed','single'].includes(kind)){
  const bed=kind==='bed'||kind==='single';const y=bed?.56:.43;
  for(const x of [-.31,.31]){cushion(cloth,x,y,-.10,.22,.035,.5);cushion(cream,x,y+.025,-.20,.19,.04,.22)}if(quality==='high')applyPBR(cloth,'cloth',{quality:'high'});
  for(let i=0;i<7;i++)b(cloth,-.36+i*.12,y+.045,.26,.08,.012,.18);if(quality==='high'){for(const x of [-.40,.40])b(cream,x,y+.028,.12,.012,.012,.48);if(!bed)for(const x of [-.32,.32])cushion(cloth,x,y+.075,-.22,.16,.10,.13)}
 }else if(['fridge','oven','washer','dishwasher','microwave'].includes(kind)){
  for(let i=0;i<5;i++)b(black,-.23+i*.11,.84,.49,.065,.025,.014);
  b(screen,.12,.9,.49,.22,.08,.015);b(metal,.32,.60,.49,.035,.26,.015);
  if(kind==='fridge')b(black,0,.34,.49,.94,.015,.012);if(quality==='high'&&kind==='washer'){const ring=mesh(g,new T.TorusGeometry(Math.min(w,h)*.23,Math.min(w,h)*.018,8,32),metal,0,h*.45,d*.493);e(black,0,.45,.486,.20,.19,.009);}
 }else if(['kitchen','sink','basin','island','hob'].includes(kind)){
  for(const x of [-.25,.25]){b(metal,x,.65,.49,.24,.025,.018);b(black,x,.43,.49,.42,.010,.01)}
  if(kind==='sink'||kind==='basin'){b(metal,0,.96,-.20,.20,.055,.24);e(black,0,.97,-.20,.063,.012,.063)}
  else if(kind==='hob'){for(const x of [-.23,.23])for(const z of [-.23,.23]){const ring=mesh(g,new T.TorusGeometry(Math.min(w,d)*.13,.006,6,24),metal,x*w,h*.99,z*d);ring.rotation.x=-Math.PI/2}}
 }else if(['toilet','bath','shower','showerGlass'].includes(kind)){
  if(kind==='toilet')b(metal,0,.98,-.24,.18,.025,.12);
  else if(kind==='bath'){b(metal,0,.96,-.43,.25,.035,.06);b(black,0,.08,-.23,.09,.012,.09)}
  else{b(metal,-.43,.60,-.43,.04,.45,.04);b(metal,-.40,.83,-.30,.12,.025,.16);b(metal,-.42,.39,-.42,.10,.05,.10)}
 }else if(['desk','table','coffee'].includes(kind)){
  b(wood,.25,.972,-.20,.23,.035,.23);b(cream,.25,.99,-.20,.19,.012,.19);if(quality==='high')applyPBR(wood,'wood',{quality:'high'});
  b(black,-.23,.97,-.20,.20,.04,.11);if(quality==='high'){for(let i=0;i<5;i++)b(cream,.25,.999,-.26+i*.025,.13,.002,.003);}
 }else if(['chair','bench','officeChair'].includes(kind)){for(const x of [-.37,.37])b(cloth,x,.53,0,.018,.012,.66);b(cloth,0,.53,.31,.74,.012,.018);
 }else if(['wardrobe','cabinet','sanCabinet','bookcase','shelf','dresser','upper'].includes(kind)){
  if(kind==='wardrobe'||kind==='sanCabinet'){for(const x of [-.07,.07])b(metal,x,.53,.485,.018,.13,.025);b(black,0,.50,.488,.008,.88,.012)}else for(let i=0;i<4;i++)b(metal,.0,.16+i*.20,.49,.25,.025,.012);if(kind==='bookcase'||kind==='shelf'){const covers=[0x78634d,0x6a7c70,0x80606c].map(c=>material(c));for(let j=0;j<3;j++)for(let i=0;i<5;i++)b(covers[(i+j)%3],-.34+i*.15,.25+j*.24,-.16,.10,.11+(i%2)*.04,.28)}
 }else if(['lamp','ceilinglamp','pendant'].includes(kind)){const glow=material(0xffe0b0,{emissive:0xffc46e,emissiveIntensity:o.on===false?0:.55});const y=kind==='lamp'?.82:.10;e(glow,0,y,0,.20,.025,.20);for(const x of [-.25,.25])b(metal,x,y,0,.015,.09,.015);
 }else if(['kitBase','kitDrawer','kitSink','kitCook','kitDish','kitUpper','kitTall','kitFridge','kitOven','kitIsland','sanWC','sanVanity','sanDouble','sanWalkin','sanCorner','sanTub','sanTowel'].includes(kind)){// Existing parametric fixtures already provide exact handles and cavities. Add only trim inside bounds.
 if(['kitDish','kitFridge','kitOven'].includes(kind)){b(screen,.16,.86,.489,.16,.045,.009);for(let i=0;i<3;i++)b(metal,-.23+i*.09,.86,.489,.045,.018,.009)}else{for(const x of [-.40,.40])b(metal,x,.08,-.40,.025,.018,.025)}
 }else{for(const m of [metal,black,cream,wood,cloth,screen])disposeMaterial(m);return null;}
 // Dispose materials not referenced by generated meshes.
 const used=new Set(g.children.map(o=>o.material));for(const m of [metal,black,cream,wood,cloth,screen])if(!used.has(m))disposeMaterial(m);
 bake(g);const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3());if(!bounds.isEmpty()){const f=Math.min(1,w/Math.max(size.x,1e-6),h/Math.max(size.y,1e-6),d/Math.max(size.z,1e-6));g.scale.setScalar(f);g.updateMatrixWorld(true);const a=new T.Box3().setFromObject(g);g.position.set(Math.max(-w/2-a.min.x,Math.min(w/2-a.max.x,0)),Math.max(-a.min.y,Math.min(h-a.max.y,0)),Math.max(-d/2-a.min.z,Math.min(d/2-a.max.z,0)))}g.userData.interiorDetail=true;return g;
}
export function enrichInterior(root,project,quality){if(quality==='low')return 0;const items=new Map(project.levels.flatMap(l=>l.objects.map(o=>[o.id,o]))),targets=[];root.traverse(n=>{if(n.userData.objectId&&items.has(n.userData.objectId))targets.push(n)});let count=0;for(const target of targets){const item=items.get(target.userData.objectId);if(item.hidden||item.modelData||item.modelId||target.children.some(c=>c.userData.interiorDetail))continue;const detail=interiorDetail(item,quality);if(detail){target.add(detail);count++}}return count}
