import {openingCatalog,wallLocal,type Wall,type Opening,type Point} from './model.ts';
import * as T from 'three';
import {batchOpaque} from './mesh-batch.ts';
export function openingSymbol(w:Wall,o:Opening,screen:(p:Point)=>Point,scale:number,selected=false,preview=false):string{
 const a=screen(wallLocal(w,o.offset-o.width/2)),b=screen(wallLocal(w,o.offset+o.width/2)),width=o.width*scale,thick=w.thickness*scale,angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 const color=selected||preview?'#2563eb':'#536779',y=o.inward?1:-1;
 let h='<g class="openingSymbol" data-opening="'+o.id.replace(/[^a-zA-Z0-9_-]/g,'')+'" transform="translate('+a.x+' '+a.y+') rotate('+angle+')" stroke="'+color+'" stroke-width="1.2" fill="none" opacity="'+(preview?.7:1)+'">';
 h+='<path d="M0 '+(-thick/2)+'V'+(thick/2)+' M'+width+' '+(-thick/2)+'V'+(thick/2)+'"/>';
 if(o.kind==='slidingDoor'||o.kind==='patioWindow'){h+='<rect x="0" y="'+(-thick/2)+'" width="'+width+'" height="'+thick+'" fill="#e4edf2"/><path d="M0 -2H'+(width*.58)+' M'+(width*.42)+' 2H'+width+'" stroke-width="2"/>'}
 else if(openingCatalog[o.kind].door){const double=o.kind==='doubleDoor',leaf=double?width/2:width;
 const swing=(x:number,dir:number)=>'<path d="M'+x+' 0V'+(leaf*y)+' M'+x+' '+(leaf*y)+'A'+leaf+' '+leaf+' 0 0 '+(dir*y>0?0:1)+' '+(x+leaf*dir)+' 0"/>';
 h+=double?swing(0,1)+swing(width,-1):swing(o.flip?width:0,o.flip?-1:1);
 }else{h+='<rect width="'+width+'" height="'+thick+'" y="'+(-thick/2)+'" fill="#dcecf4"/><path d="M0 -2H'+width+'M0 2H'+width+(o.kind==='doubleWindow'?'M'+width/2+' '+(-thick/2)+'V'+(thick/2):'')+'"/>'}
 return h+'</g>'
}
// Parametric profiles, real jamb/reveal geometry, leaf panels, glazing and hardware.
export function openingMesh(w:Wall,o:Opening):T.Group{
 const g=new T.Group(),center=wallLocal(w,o.offset);g.position.set(center.x,o.sill,center.y);g.rotation.y=-Math.atan2(w.b.y-w.a.y,w.b.x-w.a.x);
 const W=o.width,H=o.height,D=w.thickness,frame=Math.min(.055,W/12,H/10),door=openingCatalog[o.kind].door,sliding=o.kind==='slidingDoor'||o.kind==='patioWindow',dark=o.kind==='entryDoor'||o.kind==='patioWindow',frameColor=dark?'#48535b':'#e7e6e1',leafColor=o.kind==='entryDoor'?'#52616b':'#e9e5dd';
 const materials=new Map<string,T.MeshStandardMaterial>();
 const box=(x:number,y:number,z:number,a:number,b:number,c:number,color:string,glass=false)=>{if(Math.min(a,b,c)<=0)return;const key=color+':'+glass;let mat=materials.get(key);if(!mat){mat=new T.MeshStandardMaterial({color,roughness:glass?.09:color==='#a1a8af'?.3:.58,metalness:glass?.05:color==='#a1a8af'?.7:.04,transparent:glass,opacity:glass?.26:1,depthWrite:!glass});materials.set(key,mat)}const mesh=new T.Mesh(new T.BoxGeometry(a,b,c),mat);mesh.position.set(x,y,z);mesh.castShadow=!glass;mesh.receiveShadow=true;g.add(mesh)};
 const profileDepth=D+.018;
 for(const side of [-1,1])box(side*(W/2-frame/2),H/2,0,frame,H,profileDepth,frameColor);
 box(0,H-frame/2,0,W-2*frame,frame,profileDepth,frameColor);
 if(!door||sliding)box(0,frame/2,0,W-2*frame,frame,profileDepth,frameColor);
 // Recessed gasket gives the frame a legible reveal instead of a flat white rectangle.
 const gasket='#8b959a',seal=Math.min(.008,frame/4);for(const side of [-1,1])box(side*(W/2-frame-seal/2),H/2,0,seal,H-frame,Math.min(.065,D),gasket);box(0,H-frame-seal/2,0,W-2*frame,seal,Math.min(.065,D),gasket);
 // Narrow trim strips on both faces; actual opening remains in wall mesh.
 for(const side of [-1,1]){const z=side*(D/2+.012);for(const x of [-1,1])box(x*(W/2-frame/2),H/2,z,frame+.024,H+.018,.024,frameColor);box(0,H-frame/2,z,W+.018,frame+.018,.024,frameColor)}
 const innerW=W-frame*2,innerH=H-frame-(door&&!sliding?.012:frame),y0=(door&&!sliding?.012:frame);
 const handle=(x:number,y:number,z:number)=>{box(x,y,z,.035,.12,.018,'#a1a8af');box(x+(x>0?-.045:.045),y+.015,z+(z>0?.025:-.025),.10,.018,.025,'#a1a8af')};
 if(door&&!sliding){const n=o.kind==='doubleDoor'?2:1;for(let i=0;i<n;i++){const ww=innerW/n-.008,x=-innerW/2+innerW/n*(i+.5);box(x,y0+innerH/2,0,ww,innerH,.044,leafColor);const hingeX=n===2?x+(i===0?-1:1)*ww*.49:x+(o.flip?1:-1)*ww*.49;for(const hy of [.18,innerH-.18])if(hy>0&&hy<innerH)box(hingeX,y0+hy,o.inward?.03:-.03,.018,.075,.025,'#a1a8af');if(o.kind==='entryDoor')box(x-.15,y0+innerH/2,.024,.045,innerH*.8,.012,'#8997a0');const hx=n===2?x+(i===0?ww*.4:-ww*.4):x+(o.flip?-1:1)*ww*.4;for(const z of [-.032,.032])handle(hx,Math.min(1.05,H*.55),z)}}
 else if(door&&sliding){box(0,y0+innerH/2,0,innerW-.012,innerH,.042,leafColor);for(const side of [-1,1])box(innerW*.39,Math.min(1.05,H*.55),side*.028,.025,.14,.02,'#a1a8af')}
 else {const n=o.kind==='doubleWindow'||o.kind==='patioWindow'?2:1;for(let i=0;i<n;i++){const ww=innerW/n,x=-innerW/2+ww*(i+.5),sash=.026,z=sliding?(i===0?-.022:.022):0;for(const k of [-1,1])box(x+k*(ww/2-sash/2),y0+innerH/2,z,sash,innerH,.055,frameColor);for(const k of [-1,1])box(x,y0+innerH/2+k*(innerH/2-sash/2),z,ww,sash,.055,frameColor);box(x,y0+innerH/2,z,ww-2*sash,innerH-2*sash,.012,'#a8c7d7',true);const bead=Math.min(.009,sash/2);for(const side of [-1,1])box(x+side*(ww/2-sash-bead/2),y0+innerH/2,z,bead,innerH-2*sash,.026,gasket);if(o.kind!=='fullWindow')box(x+ww*.36,y0+innerH/2,z+.041,.018,.095,.02,'#a1a8af')}if(o.sill>.05)box(0,-.018,0,W+.06,.036,D+.08,'#d7d9d8')}
 return batchOpaque(g)
}
