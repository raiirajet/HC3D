// Original, editable Rowan V11 implicit surface source. Metres, Y up, +Z forward.
// The connected skin replaces isolated neck, skull, palms and finger shells.
// This is an engineering mesh, not a manually retopologized DCC/sculpt asset.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const gaussian=(v,s)=>Math.exp(-((v/s)**2));
const smooth=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h)};
const blend=(a,b,t)=>{t=clamp(t);t=t*t*(3-2*t);return [[a,1-t],[b,t]]};
const rigid=a=>()=>[[a,1]];
const corners=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
export function continuousBody({warp,bones,sides,root,hips,spine,chest,neck,head,lod=0}){
 const shapes=[];
 // Build an editable loft field using the same landmark transformation as the V6 rig and garments.
 function ring(rows,region,side,weights,k=.012,relief=null){
   const r=rows.map(([y,rx,rz,x,z])=>{const c=warp([x,y,z],region,side),a=warp([x+rx,y,z],region,side),b=warp([x,y,z+rz],region,side);return [c[1],Math.max(.0008,Math.abs(a[0]-c[0])),Math.max(.0008,Math.abs(b[2]-c[2])),c[0],c[2]]});
   const lo=r[0][0],hi=r.at(-1)[0],xmin=Math.min(...r.map(q=>q[3]-q[1]))-.04,xmax=Math.max(...r.map(q=>q[3]+q[1]))+.04,zmin=Math.min(...r.map(q=>q[4]-q[2]))-.04,zmax=Math.max(...r.map(q=>q[4]+q[2]))+.05;
   function distance(x,y,z){
     const box=Math.max(lo-y,y-hi,xmin-x,x-xmax,zmin-z,z-zmax);
     if(box>.035)return box;
     const yy=clamp(y,lo,hi);let i=0;while(i<r.length-2&&yy>r[i+1][0])i++;
     const a=r[i],b=r[i+1],t=(yy-a[0])/(b[0]-a[0]),rx=mix(a[1],b[1],t),rz=mix(a[2],b[2],t),cx=mix(a[3],b[3],t),cz=mix(a[4],b[4],t);
     let zz=z-cz;if(relief&&zz>0)zz-=relief(x,yy,zz,rx,rz);
     return Math.max((Math.hypot((x-cx)/rx,zz/rz)-1)*Math.min(rx,rz),lo-y,y-hi);
   }
   shapes.push({distance,weights,k});
 }
 const torsoWeights=y=>y<1.20?blend(hips,spine,(y-1.03)/.20):blend(spine,chest,(y-1.20)/.18);
 ring([[.80,.106,.075,0,0],[.87,.145,.093,0,0],[.95,.151,.091,0,0],[1.05,.136,.086,0,0],[1.17,.152,.096,0,0],[1.30,.179,.105,0,.002],[1.40,.183,.096,0,-.002],[1.46,.147,.078,0,0],[1.51,.065,.052,0,0]],'torso',1,torsoWeights,.022);
 ring([[1.425,.071,.056,0,-.006],[1.46,.067,.055,0,-.005],[1.49,.060,.051,0,-.003],[1.52,.055,.049,0,0],[1.56,.055,.051,0,.002],[1.60,.049,.049,0,.004]],'neck',1,y=>y<1.51?blend(chest,neck,(y-1.45)/.06):blend(neck,head,(y-1.51)/.09),.014);
 // The sculpted V6 facial landmarks are retained within the fused head/neck field.
 ring([[1.505,.020,.025,0,.019],[1.526,.044,.050,0,.016],[1.556,.071,.073,0,.006],[1.603,.091,.091,0,-.004],[1.651,.104,.099,0,-.008],[1.70,.104,.099,0,-.012],[1.748,.093,.088,0,-.015],[1.791,.061,.060,0,-.014],[1.811,.003,.004,0,-.013]],'face',1,y=>blend(neck,head,(y-1.55)/.055),.011,(x,y,z,rx,rz)=>{
   const X=x/.89,Y=1.505+(y-1.555)*(.306/.255),F=clamp(z/rz)**5;
   return .94*F*(.037*gaussian(X,.021)*gaussian(Y-1.626,.037)+.013*gaussian(X,.017)*gaussian(Y-1.664,.047)-.006*gaussian(Math.abs(X)-.047,.026)*gaussian(Y-1.671,.018)+.009*gaussian(Math.abs(X)-.046,.035)*gaussian(Y-1.695,.016)+.012*gaussian(Math.abs(X)-.059,.029)*gaussian(Y-1.645,.023)+.008*gaussian(X,.043)*gaussian(Y-1.574,.021)-.003*gaussian(X,.013)*gaussian(Y-1.591,.009));
 });
 for(const {s,a,e,h,t,n,f,digits} of sides){
   ring([[.90,.024,.018,s*.343,.014],[.94,.027,.022,s*.341,.014],[1.04,.040,.034,s*.322,.012],[1.16,.046,.041,s*.30,.008],[1.23,.051,.045,s*.284,.004],[1.32,.060,.051,s*.259,0],[1.40,.058,.053,s*.237,0],[1.46,.050,.047,s*.224,0],[1.49,.034,.033,s*.207,0]],'arm',s,y=>y>1.30?blend(chest,a,(1.46-y)/.16):y>1.01?blend(a,e,(1.23-y)/.18):blend(e,h,(1.00-y)/.125),.012);
   ring([[.835,.028,.015,s*.345,.013],[.850,.039,.019,s*.344,.014],[.878,.039,.021,s*.344,.014],[.904,.032,.019,s*.343,.014],[.94,.024,.017,s*.342,.014]],'arm',s,y=>blend(h,e,(y-.85)/.055),.006);
   for(let i=0;i<5;i++){
     const thumb=i===4,x=s*(thumb?.308:.319+i*.017),y=thumb?.895:.847,z=thumb?.031:.014,l=[.065,.076,.069,.055,.05][i],dx=thumb?-s*.023:s*(i-1.5)*.003,r=thumb?.009:.0076,b=digits[i*2],m=digits[i*2+1],by=bones[b].p[1],my=bones[m].p[1];
     ring([[y-l,.0015,.0015,x+dx,z+.014],[y-l*.90,r*.72,r*.70,x+dx*.9,z+.013],[y-l*.56,r*.9,r*.84,x+dx*.55,z+.006],[y-l*.25,r,r*.86,x+dx*.25,z],[y+.013,r*.90,r*.82,x,z]],'arm',s,Y=>Y>by-.025?blend(h,b,(by+.009-Y)/.034):blend(b,m,(by-.023-Y)/Math.max(.015,by-my)),.0028);
   }
   ring([[.112,.045,.044,s*.117,.014],[.17,.052,.051,s*.116,.013],[.28,.066,.066,s*.115,.001],[.39,.067,.064,s*.113,.004],[.52,.066,.062,s*.113,.013],[.62,.075,.071,s*.109,.006],[.76,.083,.077,s*.105,0],[.88,.082,.078,s*.103,0],[.98,.068,.069,s*.101,0]],'leg',s,y=>y>.82?blend(hips,t,(.98-y)/.17):y>.37?blend(t,n,(.63-y)/.19):blend(n,f,(.20-y)/.09),.016);
   ring([[.025,.043,.102,s*.117,.061],[.044,.057,.112,s*.117,.065],[.071,.056,.105,s*.117,.060],[.097,.051,.080,s*.117,.043],[.13,.045,.050,s*.117,.021],[.18,.046,.045,s*.116,.014]],'leg',s,y=>blend(f,n,(y-.11)/.10),.010);
 }
 const field=(x,y,z)=>{let d=.15;for(const s of shapes)d=smooth(d,s.distance(x,y,z),s.k);return d};
 function skinWeights(x,y,z){
   const distances=shapes.map(s=>s.distance(x,y,z)),best=Math.min(...distances),sigma=y<.90&&Math.abs(x)>.25?.004:.012,weights=new Map();
   for(let i=0;i<shapes.length;i++){if(distances[i]-best>sigma*4)continue;const w=Math.exp(-(distances[i]-best)/sigma);for(const [joint,value] of shapes[i].weights(y))weights.set(joint,(weights.get(joint)||0)+value*w)}
   const top=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=top.reduce((n,a)=>n+a[1],0);while(top.length<4)top.push([root,0]);return top.map(([j,w])=>[j,w/sum]);
 }
 // Surface nets: one shared vertex per intersected cell; faces share indexed edges.
 const step=[.0075,.012,.018][lod],origin=[-.42,-.02,-.18],upper=[.42,1.85,.23],N=upper.map((v,i)=>Math.ceil((v-origin[i])/step)+1),[nx,ny,nz]=N;
 const idx=(x,y,z)=>x+nx*(y+ny*z),samples=new Float32Array(nx*ny*nz),ids=new Int32Array(samples.length).fill(-1);
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)samples[idx(x,y,z)]=field(origin[0]+x*step,origin[1]+y*step,origin[2]+z*step);
 const p=[],n=[],uv=[],j=[],w=[],i=[];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   const vals=corners.map(([a,b,c])=>samples[idx(x+a,y+b,z+c)]),inside=vals.filter(v=>v<0).length;if(inside===0||inside===8)continue;
   const sum=[0,0,0];let count=0;
   for(const [a,b] of edges){if((vals[a]<0)===(vals[b]<0))continue;const t=vals[a]/(vals[a]-vals[b]);for(let k=0;k<3;k++)sum[k]+=mix(corners[a][k],corners[b][k],t);count++}
   const v=sum.map((a,k)=>origin[k]+([x,y,z][k]+a/count)*step);ids[idx(x,y,z)]=p.length/3;p.push(...v);
   const eps=step*.33,grad=[0,1,2].map(k=>{const a=v.slice(),b=v.slice();a[k]+=eps;b[k]-=eps;return field(...a)-field(...b)}),len=Math.hypot(...grad)||1;n.push(...grad.map(x=>x/len));
   // Continuous cylindrical UV projection, sufficient for the inherited tiling microtexture.
   uv.push(Math.atan2(v[0],v[2])/(2*Math.PI)+.5,v[1]*4);
   for(const [joint,weight] of skinWeights(...v)){j.push(joint);w.push(weight)}
 }
 function quad(c,forward){const [a,b,d,e]=c.map(q=>ids[idx(...q)]);if(Math.min(a,b,d,e)<0)throw Error('open body grid boundary');if(forward)i.push(a,b,d,a,d,e);else i.push(a,d,b,a,e,d)}
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
   const inside=samples[idx(x,y,z)]<0;
   if(inside!==(samples[idx(x+1,y,z)]<0))quad([[x,y-1,z-1],[x,y,z-1],[x,y,z],[x,y-1,z]],inside);
   if(inside!==(samples[idx(x,y+1,z)]<0))quad([[x-1,y,z-1],[x-1,y,z],[x,y,z],[x,y,z-1]],inside);
   if(inside!==(samples[idx(x,y,z+1)]<0))quad([[x-1,y-1,z],[x,y-1,z],[x,y,z],[x-1,y,z]],inside);
 }
 if(!p.length||p.length/3>=65536)throw Error('continuous body vertex count');
 return {p,n,uv,j,w,i};
}
export function bodyTopology(part){
 const count=part.p.length/3,parents=Array.from({length:count},(_,i)=>i),edges=new Map();
 function find(i){while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i}
 for(let k=0;k<part.i.length;k+=3){const a=part.i[k],b=part.i[k+1],c=part.i[k+2];for(const [u,v] of [[a,b],[b,c],[c,a]]){const key=Math.min(u,v)*count+Math.max(u,v);edges.set(key,(edges.get(key)||0)+1);parents[find(u)]=find(v)}}
 return {vertices:count,triangles:part.i.length/3,components:new Set(parents.map((_,i)=>find(i))).size,openEdges:[...edges.values()].filter(x=>x===1).length,nonManifoldEdges:[...edges.values()].filter(x=>x>2).length};
}
