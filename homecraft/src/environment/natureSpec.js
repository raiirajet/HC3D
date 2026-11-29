// V17: deterministic decorative scatter; never modifies height or navigation.
export const NATURE_VERSION=17, CELL_SIZE=16;
export const NATURE_BUDGETS=Object.freeze([{radius:0,chunks:0,grass:0,details:0,flowers:0},{radius:42,chunks:12,grass:2100,details:180,flowers:45},{radius:60,chunks:20,grass:4800,details:420,flowers:110},{radius:84,chunks:32,grass:8000,details:700,flowers:180}]);
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export function shoreDistance(x,z){return Math.hypot((x-760)/70,(z-390)/48)}
export function natureZone(x,z){const d=shoreDistance(x,z);return d>1.04&&d<1.43?'shore':x>=270&&x<=307&&z>=326&&z<=380?'park':x>320&&x<590&&z>300&&z<650?'residential':'meadow'}
export function landscapeSample(x,z,y=0){
 const patch=.5+.5*Math.sin(x*.085+Math.cos(z*.11)*1.7)*Math.cos(z*.092+x*.041),fine=.5+.5*Math.sin(x*.41+Math.cos(z*.36))*Math.cos(z*.51-x*.14),shore=shoreDistance(x,z);
 const earth=shore<1.5?1-smooth(1.06,1.39,shore):smooth(.72,.98,patch)*.40;
 return {patch,fine,earth:clamp(earth),density:clamp(.30+.68*patch-.30*earth),rock:clamp(smooth(2,8,y)*.42+earth*.25),short:clamp(.72-.40*patch+earth*.25)};
}
export function chooseNatureLOD(distance,detail,previous=-1){let next=detail===0?2:distance<18&&detail>=2?0:distance<36?1:2;if(previous>=0&&detail>=2){if(next>previous&&distance<(previous===0?21:40))next=previous;if(next<previous&&distance>(previous===2?32:15))next=previous}return next}
export function seasonNature(season,wet=false){const s=Number.isInteger(season)&&season>=0&&season<=3?season:0;return {grass:[0xffffff,0xe4e4c5,0xd0b887,0xd9dfd9][s],leaf:[0xffffff,0xdee2b0,0xd0a260,0xa9b4a9][s],grassScale:[1,.88,.60,.22][s],deciduous:[1,1,.65,.08][s],flowers:s===0?1:s===1?.65:0,wet:!!wet}}
export function allocateNatureBudget(counts,limit){let left=Math.max(0,Math.floor(limit));return counts.map(n=>{const v=Math.min(left,Math.max(0,Math.floor(n)));left-=v;return v})}
