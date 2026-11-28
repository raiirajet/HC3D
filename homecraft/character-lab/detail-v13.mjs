// Original HC3D V13, shared bind-space specifications (metres).
export const HAIR_STYLES=['short','long','bun','wavy'];
export function fingerV13(s,i){
 const thumb=i===4;
 return {x:s*(thumb?.303:.313+i*.0205),y:thumb?.898:.847,z:thumb?.035:.014,l:[.066,.076,.069,.055,.051][i],dx:thumb?-s*.026:s*(i-1.5)*.0055,r:thumb?.010:.0078};
}
export function addHairV13({material,loft,ell,face,lod}){
 const result={};
 for(const style of HAIR_STYLES){
  const m=material('V13 hair '+style,0x392820,.76),h=material('V13 hair '+style+' highlight',0x5a4030,.73);
  result[style]=[m,h];
  const base=[[1.644,.109,.104,0,-.016],[1.700,.114,.111,0,-.015],[1.754,.110,.108,0,-.015],[1.800,.085,.088,0,-.016],[1.835,.045,.050,0,-.017],[1.846,.003,.004,0,-.017]];
  // Raised front hairline and asymmetric part, opaque scalp cap.
  loft(m,base,face,64,5,(p,a)=>{const t=Math.max(0,1-(p[1]-1.644)/.17),front=Math.max(0,Math.cos(a));return [p[0]+.0016*Math.sin(a*22),p[1]+front*t*(.098+.008*Math.cos(a*3))+.002*Math.sin(a*17),p[2]+.0015*Math.cos(a*23)]});
  const count=style==='short'?17:style==='bun'?14:20;
  for(let i=0;i<count;i++){
   const a=2*Math.PI*i/count,front=Math.cos(a),side=Math.sin(a),x=.101*side,z=-.018+.101*front;
   if(style==='short'||style==='bun'){
    const y=1.652+Math.max(0,front)*.105+(i%3)*.006;
    loft(i%5===0?h:m,[[y,.0014,.0017,x*1.03,z],[y+.025,.010,.009,x*1.06,z+.006*front],[1.77,.016,.012,x*.83,z*.82-.006],[1.814,.014,.012,x*.52+.010,z*.58-.009],[1.844,.002,.003,.014,-.021]],face,12,2);
   }else{
    if(front>.54)continue; // preserve forehead and the front of the ears
    const end=style==='long'?1.386+(i%4)*.017:1.535+(i%4)*.014,wave=style==='wavy'?.014:.006,sideOffset=Math.sign(side||1)*.023;
    loft(i%5===0?h:m,[[end,.002,.003,x+sideOffset,z-.035],[end+.05,.013,.011,x+sideOffset+wave,z-.030],[1.60,.015,.013,x+sideOffset-wave,z-.021],[1.66,.016,.013,x+sideOffset+wave,z-.012],[1.73,.017,.015,x*.96,z],[1.79,.012,.009,x*.74,z*.8],[1.837,.002,.003,x*.3,-.022]],face,14,3);
   }
  }
  // Layered swept fringe. Keep eyes free; distinct strand tips and part.
  for(let i=0;i<9;i++){const x=-.072+i*.018;loft(i%4===0?h:m,[[1.742+(i%3)*.004,.001,.002,x,.084],[1.769,.010,.007,x+.012,.092],[1.805,.015,.011,x+.019,.068],[1.837,.010,.009,x*.55+.018,.025],[1.850,.002,.002,.018,-.018]],face,12,3)}
  if(style==='bun'){
   ell(m,[0,1.788,-.122],[.060,.057,.054],face,28);
   for(let i=0;i<7;i++){const x=(i-3)*.014;loft(i%3===0?h:m,[[1.750,.001,.002,x,-.142],[1.765,.012,.010,x,-.165],[1.795,.013,.012,x*.85,-.171],[1.828,.008,.009,x*.5,-.147],[1.840,.002,.003,0,-.126]],face,12,2)}
  }
 }
 return result;
}
export function skinToneFactor(x,y,z){
 const g=(v,s)=>Math.exp(-((v/s)**2)),cheek=g(Math.abs(x)-.052,.025)*g(y-1.673,.025)*Math.max(0,Math.min(1,(z-.04)/.035)),knuckle=g(y-.78,.045)*g(Math.abs(x)-.31,.08),noise=.985+.015*Math.sin(x*129+y*97+z*157);
 return [noise*(.98+.02*cheek),noise*(.98-.10*cheek-.035*knuckle),noise*(.96-.12*cheek-.025*knuckle)];
}
