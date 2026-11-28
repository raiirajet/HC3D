// Original V12 face surfaces. No external character or texture assets.
const pi=Math.PI,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),g=(x,s)=>Math.exp(-((x/s)**2));
export const FACE_CHANNELS=['Blink_L','Blink_R','Smile','Frown','JawOpen','BrowUp','BrowDown','LookLeft','LookRight','LookUp','LookDown'];
// Canonical anatomical locations in the original Rowan sculpt space; warp maps to rig space.
export const EYE={x:.045,y:1.670,z:.073,rx:.024,ry:.014,rz:.016};
const eyeZ=(u,v)=>EYE.z+EYE.rz*Math.sqrt(Math.max(0,1-(u/EYE.rx)**2-(v/EYE.ry)**2));
export function faceReliefV12(X,Y){
 const a=Math.abs(X),eye=g(a-.045,.024),mouth=g(X,.033);
 return .031*g(X,.021)*g(Y-1.625,.033)+.013*g(X,.017)*g(Y-1.662,.039)
 +.011*g(a-.016,.011)*g(Y-1.615,.011)-.0038*g(a-.013,.005)*g(Y-1.610,.004)
 -.012*eye*g(Y-1.670,.015)+.010*g(a-.046,.032)*g(Y-1.694,.012)
 +.011*g(a-.061,.026)*g(Y-1.645,.020)-.005*g(a-.090,.020)*g(Y-1.714,.027)
 +.0065*mouth*g(Y-1.575,.017)-.003*g(X,.006)*g(Y-1.589,.009)
 +.004*g(a-.010,.007)*g(Y-1.588,.008)+.006*g(X,.045)*g(Y-1.538,.015)
 +.0012*Math.sin(X*28)*g(Y-1.650,.075);
}
// A continuous tessellated parametric patch with morph deltas stored per vertex.
export function addFaceV12({parts,material,warp,head,ell,face,skin,hair,lip,dark,white,iris,lod}){
 const lid=material('V12 eyelid skin',0xd9a078,.67),crease=material('V12 lash line',0x54392d,.92),brow=material('V12 eyebrow',0x392820,.85),upper=material('V12 upper lip',0xa25d52,.66),lower=material('V12 lower lip',0xb77968,.60),oral=material('V12 mouth interior',0x39232b,.9),ear=material('V12 ear cartilage',0xd9a078,.67),earShade=material('V12 concha',0xb67c68,.8);
 const N=[48,36,28][lod],M=[10,8,6][lod];
 function patch(mat,cols,rows,sample){
  const d=parts[mat],off=d.p.length/3;d.custom??={};
  for(let v=0;v<=rows;v++)for(let u=0;u<=cols;u++){
   const a=u/cols,b=v/rows,{p,targets={}}=sample(a,b),q=warp(p,'face'),id=d.p.length/3;
   d.p.push(...q);d.uv.push(a,b);d.j.push(head,0,0,0);d.w.push(1,0,0,0);d.n.push(0,0,0);
   for(const [name,target] of Object.entries(targets)){const r=warp(target,'face');(d.custom[name]??=new Map()).set(id,r.map((x,k)=>x-q[k]))}
  }
  for(let v=0;v<rows;v++)for(let u=0;u<cols;u++){
   const a=off+v*(cols+1)+u,b=a+1,c=a+cols+1,e=c+1;
   // Parameterization is x then y. Face patches are front-facing; cartilage may turn sideways.
   for(const tri of [[a,b,c],[b,e,c]]){
    const [i,j,k]=tri,A=d.p.slice(i*3,i*3+3),B=d.p.slice(j*3,j*3+3).map((x,l)=>x-A[l]),C=d.p.slice(k*3,k*3+3).map((x,l)=>x-A[l]),n=[B[1]*C[2]-B[2]*C[1],B[2]*C[0]-B[0]*C[2],B[0]*C[1]-B[1]*C[0]];
    if(Math.hypot(...n)<1e-12)continue;const sign=n[2]<0?-1:1;d.i.push(i,...(sign>0?[j,k]:[k,j]));for(const id of tri)for(let l=0;l<3;l++)d.n[id*3+l]+=n[l]*sign;
   }
  }
  for(let id=off;id<d.p.length/3;id++){const n=d.n.slice(id*3,id*3+3),l=Math.hypot(...n);d.n.splice(id*3,3,...(l?n.map(x=>x/l):[0,0,1]))}
 }
 for(const s of [-1,1]){
  const cx=s*EYE.x,cy=EYE.y,blink=s<0?'Blink_L':'Blink_R';
  ell(white,[cx,cy,EYE.z],[EYE.rx,EYE.ry,EYE.rz],face,48);
  // Curved iris/pupil/catchlight geometry on the same eyeball surface.
  function disc(mat,r,offX=0,offY=0,bias=.0004){
   patch(mat,N,6,(u,v)=>{const a=u*pi*2,radius=r*(.001+.999*v),x=offX+Math.cos(a)*radius,y=offY+Math.sin(a)*radius,point=(dx,dy)=>[cx+x+dx,cy+y+dy,eyeZ(x+dx,y+dy)+bias];return {p:point(0,0),targets:{LookLeft:point(-.0045,0),LookRight:point(.0045,0),LookUp:point(0,.003),LookDown:point(0,-.003)}}})
  }
  disc(iris,.0087,0,0,.0005);disc(dark,.0043,0,0,.0010);disc(white,.0016,-.0025,.003,.0015);
  // Upper and lower lids share the same closing seam at cy. At full closure both
  // cover the entire front hemisphere, with margin beyond the globe silhouette.
  for(const upperLid of [true,false]){
   const sign=upperLid?1:-1;
   function lidPoint(u,v,closed){
    const x=(u*2-1)*.0255,arc=Math.sqrt(Math.max(0,1-(x/.0255)**2)),inner=closed?0:sign*(upperLid?.0105:.0085)*arc;
    const outer=sign*.017*arc,yy=inner+(outer-inner)*v;
    const surface=eyeZ(x,yy),zz=surface+.0019+v*.001;
    return [cx+x,cy+yy,zz];
   }
   patch(lid,N,M,(u,v)=>({p:lidPoint(u,v,false),targets:{[blink]:lidPoint(u,v,true)}}));
   patch(crease,N,2,(u,v)=>{const a=lidPoint(u,0,false),b=lidPoint(u,0,true);a[1]+=sign*v*.00075;b[1]+=sign*v*.00075;a[2]+=.00025;b[2]+=.00025;return {p:a,targets:{[blink]:b}}});
  }
  // A single curved brow ribbon with taper rather than rows of beads.
  patch(brow,N,4,(u,v)=>{const x=(u*2-1)*.025,shape=Math.sin(u*pi),y=1.695+.006*shape+(v-.5)*.004*shape+s*x*.04,z=.080+.010*shape,p=[cx+x,y,z];return {p,targets:{BrowUp:[p[0],p[1]+.008*shape,p[2]],BrowDown:[p[0],p[1]-.005*shape,p[2]+.001]}}});
  // Sculpted ear rim/concha with continuous radial contours, not separate spheres.
  patch(ear,40,10,(u,v)=>{const a=u*pi*2,r=.10+.90*v,y=1.638+Math.sin(a)*.034*r,z=-.001+Math.cos(a)*.019*r,x=s*(.099+.018*Math.sin(pi*v)+.005*v);return {p:[x,y,z]}});
  patch(earShade,28,6,(u,v)=>{const a=u*pi*2,r=.08+.92*v;return {p:[s*.112,1.639+Math.sin(a)*.015*r,.006+Math.cos(a)*.008*r]}});
 }
 // Upper/lower lip surfaces and interior: continuous tapered ribbons, with
 // the philtrum and nasal wings already shaped into the fused body field.
 function mouthPoint(u,v,kind){
  const x=(u*2-1)*.029,a=Math.abs(x/.029),t=Math.max(0,1-a*a),bow=.0028*g(a-.28,.19)-.0012*g(a,.16),line=1.572+.0016*a*a;
  const up=kind==='upper',inside=kind==='inside',y=inside?line+(v-.5)*.002*t:line+(up?1:-1)*v*(up?.0045+bow:.0065)*t;
  const z=.087+.009*t+(inside?-.0008:.0015*Math.sin(pi*v)*t);
  return [x,y,z];
 }
 for(const [mat,kind] of [[upper,'upper'],[lower,'lower'],[oral,'inside']]){
  patch(mat,N,M,(u,v)=>{const p=mouthPoint(u,v,kind),[x,y,z]=p,t=Math.max(0,1-(x/.029)**2),corner=Math.abs(x/.029),smile=[x*1.04,y+.006*corner,z+.0006*t],frown=[x*.98,y-.0045*corner,z],jaw=[x,y-(kind==='upper'?0:kind==='inside'?.012*v:.012)*t,z];return {p,targets:{Smile:smile,Frown:frown,JawOpen:jaw}}});
 }
 return {lid,crease,brow,upper,lower,oral,ear,earShade};
}
export function bodyFaceDelta(x,y,z,name,warp){
 const [_,eyeY]=warp([0,1.670,0],'face'),mouthY=warp([0,1.572,0],'face')[1],browY=warp([0,1.695,0],'face')[1],front=cl((z-.045)/.035),eye=g(Math.abs(x)-.045*.89,.023)*g(y-eyeY,.017)*front,mouth=g(x,.032)*g(y-mouthY,.019)*front,brow=g(Math.abs(x)-.045*.89,.027)*g(y-browY,.017)*front;
 if(y<1.55||y>1.77)return [0,0,0];
 if(name==='Blink_L'||name==='Blink_R')return [0,0,0]; // lids close; the eyeball must retain volume
 if(name==='Smile')return [Math.sign(x)*mouth*.0015,mouth*cl(Math.abs(x)/.025)*.005,eye*.0008];
 if(name==='Frown')return [0,-mouth*cl(Math.abs(x)/.024)*.004,0];
 if(name==='JawOpen')return [0,-.010*mouth*cl((mouthY+.002-y)/.012),0];
 if(name==='BrowUp')return [0,brow*.006,0];if(name==='BrowDown')return [0,-brow*.004,brow*.001];
 return [0,0,0];
}
