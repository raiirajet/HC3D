// RC163–166: local +Y (Three.js +Z) is the front for reviewed models.
// Only explicitly mapped assets are rotated automatically. Unknown GLBs stay free.
const WALL=new Set('sofa armchair cornerSofa bed single bunk wardrobe cabinet dresser kitchen fridge sink toilet basin shelf bookcase washer oven dishwasher upper tv kitBase kitDrawer kitSink kitCook kitDish kitUpper kitTall kitFridge kitOven sanWC sanVanity sanDouble sanCabinet pro_chaise pro_rocker pro_daybed pro_bunk pro_openBookcase pro_displayCabinet pro_shoeBench pro_rangeCooker pro_wineCooler pro_laundryTower pro_vanityRound pro_saunaBench pro_mirrorCabinet pro_serverRack'.split(' '));
const MOUNT=new Set('socket switch picture mirror radiator vent towelRack sanTowel pro_wallSconce'.split(' '));
const HEIGHT={socket:.3,switch:1.1,picture:1.4,mirror:1.2,radiator:.15,vent:1.8,towelRack:.8,sanTowel:.15,pro_wallSconce:1.65,upper:1.45,kitUpper:1.45};
export const normalRotation=a=>((a%360)+360)%360;
export function furnitureProfile(o){
 if(!o||o.kind==='custom')return {mode:'free'};
 const mode=MOUNT.has(o.kind)?'mount':WALL.has(o.kind)?'wall':'free';
 return {mode,front:90,clearance:mode==='mount'?.006:.025,elevation:HEIGHT[o.kind]};
}
export function furnitureFront(o){
 const p=furnitureProfile(o);if(p.mode==='free')return null;
 const a=(o.rotation+p.front)*Math.PI/180,sign=o.mirrorY?-1:1;
 return {x:Math.cos(a)*sign,y:Math.sin(a)*sign};
}
function frame(w){
 const dx=w.b.x-w.a.x,dy=w.b.y-w.a.y,len=Math.hypot(dx,dy);
 if(!Number.isFinite(len)||len<.05||!Number.isFinite(w.thickness))return null;
 return {len,ux:dx/len,uy:dy/len,nx:-dy/len,ny:dx/len};
}
function wallPose(w,f,o,t,side,profile){
 const half=o.width/2,lo=half+.012,hi=f.len-half-.012;
 if(hi<lo)return null;
 t=Math.max(lo,Math.min(hi,t));
 const lower=o.elevation||0,upper=lower+o.height;
 if((w.openings||[]).some(a=>Math.abs(a.t-t)<(a.width+o.width)/2+.025&&lower<a.bottom+a.height&&upper>a.bottom))return null;
 if(profile.mode==='mount'&&(lower<0||upper>w.height+.000001))return null;
 const nx=f.nx*side,ny=f.ny*side,offset=w.thickness/2+o.depth/2+profile.clearance;
 const rotation=normalRotation(Math.atan2(ny,nx)*180/Math.PI-profile.front+(o.mirrorY?180:0));
 const x=w.a.x+f.ux*t+nx*offset,y=w.a.y+f.uy*t+ny*offset;
 const gx=x-nx*(o.depth/2+profile.clearance),gy=y-ny*(o.depth/2+profile.clearance);
 return {x,y,rotation,wallId:w.id,side,t,guide:{axis:'wall',a:{x:gx-f.ux*half,y:gy-f.uy*half},b:{x:gx+f.ux*half,y:gy+f.uy*half}}};
}
// Rank by distance from the actual or intended back edge, never by centreline alone.
// The previous wall gets a bounded release radius; switching sides is never sticky.
export function snapFurnitureWall(l,o,raw,threshold=.25,{previous,accept=()=>true}={}){
 const profile=furnitureProfile(o);
 if(profile.mode==='free'||o.locked||!Number.isFinite(threshold)||threshold<=0||![raw.x,raw.y,o.width,o.depth,o.height,o.rotation].every(Number.isFinite))return null;
 const rad=o.rotation*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad),hits=[];
 for(const w of l.walls){
  const f=frame(w);if(!f)continue;
  const dx=raw.x-w.a.x,dy=raw.y-w.a.y,t=dx*f.ux+dy*f.uy,d=dx*f.nx+dy*f.ny;
  if(Math.abs(d)<1e-7)continue;
  const side=d>0?1:-1,sticky=previous?.wallId===w.id&&previous?.side===side,reach=threshold*(sticky?1.5:1);
  const pose=wallPose(w,f,o,t,side,profile);if(!pose||Math.abs(pose.t-t)>reach)continue;
  const support=Math.abs(f.nx*c+f.ny*s)*o.width/2+Math.abs(-f.nx*s+f.ny*c)*o.depth/2;
  const gap=Math.min(Math.abs(Math.abs(d)-w.thickness/2-support-profile.clearance),Math.abs(Math.abs(d)-w.thickness/2-o.depth/2-profile.clearance));
  if(gap>reach)continue;
  hits.push({...pose,score:gap+Math.abs(pose.t-t)+(sticky?-threshold*.35:0),movement:Math.hypot(pose.x-raw.x,pose.y-raw.y)});
 }
 hits.sort((a,b)=>a.score-b.score||a.movement-b.movement||String(a.wallId).localeCompare(String(b.wallId)));
 return hits.find(h=>accept({...o,x:h.x,y:h.y,rotation:h.rotation},h))||null;
}
// Wall-first candidates for automatic furnishing. Limit sampling per wall.
export function* wallFurniturePositions(l,o,room){
 const profile=furnitureProfile(o);if(profile.mode==='free'||o.locked)return;
 const ids=room?.edgeWallIds?new Set(room.edgeWallIds):null;
 for(const w of l.walls){
  if(ids&&!ids.has(w.id))continue;
  const f=frame(w);if(!f||f.len<o.width+.024)continue;
  const lo=o.width/2+.012,hi=f.len-lo,steps=Math.min(40,Math.max(1,Math.ceil((hi-lo)/.2)));
  for(let i=0;i<=steps;i++)for(const side of [1,-1]){
   const pose=wallPose(w,f,o,lo+(hi-lo)*i/steps,side,profile);
   if(pose)yield {...o,x:pose.x,y:pose.y,rotation:pose.rotation};
  }
 }
}
