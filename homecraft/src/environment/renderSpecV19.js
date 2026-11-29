// Shared, deterministic art direction. Simulation weather/time remain authoritative.
export const RENDER_VERSION=19;
export const RENDER_PROFILES=Object.freeze({
 low:{extent:0,shadowRadius:0,bias:0,normalBias:0,environment:false,water:0,reflectionSize:0,reflectionInterval:0,contact:0},
 medium:{extent:48,shadowRadius:1,bias:-.00019,normalBias:.018,environment:false,water:1,reflectionSize:0,reflectionInterval:0,contact:96},
 high:{extent:62,shadowRadius:1.5,bias:-.00015,normalBias:.016,environment:true,water:2,reflectionSize:384,reflectionInterval:.20,contact:192},
 ultra:{extent:76,shadowRadius:2,bias:-.00012,normalBias:.014,environment:true,water:2,reflectionSize:512,reflectionInterval:.14,contact:320}
});
export const renderProfile=q=>RENDER_PROFILES[q]||RENDER_PROFILES.medium;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
export function renderState(minute,climate={},altitude=0){
 const m=((Number.isFinite(minute)?minute:720)%1440+1440)%1440,s=clamp(Math.floor(climate.season||0),0,3),rise=[360,300,420,480][s],set=[1080,1200,1080,960][s],p=m>=rise&&m<=set?(m-rise)/(set-rise):m<rise?-(rise-m)/(1440-set+rise):(m-set)/(1440-set+rise)+1;
 const angle=p*Math.PI,raw=Math.sin(angle),day=clamp(raw),twilight=1-smooth(0,.24,Math.abs(raw)),cloud=clamp(climate.cloud??.18),weather=climate.type||'clear',wet=weather==='rain'||weather==='storm',snow=weather==='snow';
 const sun=[Math.cos(angle)*.88,raw,-.48],length=Math.hypot(...sun);
 const fogBase=clamp(climate.fog??.0011,.0008,.018),heightFade=1-.35*smooth(4,100,altitude),fog=clamp(fogBase*heightFade*(1+.18*(1-day)),.0006,.018);
 return {day,twilight,cloud,wet,snow,weather,angle,sunDirection:sun.map(x=>x/length),direct:day<.004?0:day*2.25*(1-.75*cloud),hemi:.21+day*(.80+.22*cloud)+twilight*.10,environment:.08+day*(.24+.06*cloud),lamp:(1-smooth(.12,.48,day))*17,fog,waterRoughness:clamp(.17+.13*(climate.wind||0)+(wet?.09:0),.14,.50),waterNormal:clamp(.25+.17*(climate.wind||0),.18,.65),halo:(.12+.20*twilight)*(1-.90*cloud),precipitationOpacity:wet?.46:snow?.75:0};
}
export const REFERENCE_STATES=Object.freeze({morning:{minute:390,type:'clear',cloud:.18,fog:.0015,wind:.25},noon:{minute:720,type:'clear',cloud:.18,fog:.0011,wind:.3},evening:{minute:1050,type:'clear',cloud:.18,fog:.0018,wind:.35},night:{minute:60,type:'clear',cloud:.15,fog:.0013,wind:.2},rain:{minute:720,type:'rain',cloud:.9,fog:.006,wind:.8}});
export function shadowPosition(anchor,direction,mapSize,extent){
 // Quantize in the orthonormal light plane, not in world XZ.
 const [x,y,z]=direction,L=Math.hypot(x,y,z)||1,dir=[x/L,y/L,z/L],r0=[dir[2],0,-dir[0]],rL=Math.hypot(...r0)||1,right=r0.map(v=>v/rL),up=[dir[1]*right[2]-dir[2]*right[1],dir[2]*right[0]-dir[0]*right[2],dir[0]*right[1]-dir[1]*right[0]],a=[anchor.x,anchor.y??anchor.height??0,anchor.z],dot=(b,c)=>b.reduce((s,v,i)=>s+v*c[i],0),step=extent/Math.max(1,mapSize),r=dot(a,right),u=dot(a,up),dr=Math.round(r/step)*step-r,du=Math.round(u/step)*step-u;
 return {x:a[0]+right[0]*dr+up[0]*du,y:a[1]+right[1]*dr+up[1]*du,z:a[2]+right[2]*dr+up[2]*du};
}
