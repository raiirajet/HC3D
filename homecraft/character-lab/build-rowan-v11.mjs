// Rowan V11 engineering pilot — continuous indexed skin, three detail levels.
import {continuousBody,bodyTopology} from './continuous-body-v11.mjs';
import {inspectCharacterGLB} from '../scripts/inspect-character-glb.mjs';
const lod=Number(process.argv[2]??0);if(![0,1,2].includes(lod))throw Error('LOD must be 0, 1 or 2');
const detailScale=[1,.66,.43][lod];
import {writeFileSync} from 'node:fs';
const P=Math.PI,cl=x=>Math.max(0,Math.min(1,x)),g=(x,s)=>Math.exp(-((x/s)**2)),mix=(a,b,t)=>a+(b-a)*t;
const mats=[],parts=[],bones=[];
function material(name,hex,r=.8,m=0){const rgb=[16,8,0].map(s=>((hex>>s)&255)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);mats.push({name,pbrMetallicRoughness:{baseColorFactor:[...rgb,1],roughnessFactor:r,metallicFactor:m}});parts.push({p:[],n:[],j:[],w:[],uv:[],i:[]});return mats.length-1}
const skin=material('Skin',0xd9a078,.62),hair=material('Chestnut',0x392820,.66),hi=material('Hair highlights',0x604535),white=material('Sclera',0xfff3df,.36),iris=material('Iris',0x647b58,.34),dark=material('Pupil',0x211c20,.48),lip=material('Lips',0xa25d52),jacket=material('Petrol canvas',0xffffff),panel=material('Reinforcement',0x4c503b),trim=material('Sand accents',0x8e785a),pants=material('Cargo twill',0xffffff),pocket=material('Pockets',0x4c5d6b),boot=material('Leather',0x6e6250,.72),sole=material('Rubber',0x282b31),metal=material('Hardware',0xaab6bd,.35,.6),shirt=material('Graphite',0xffffff);
// The same anatomical transform is applied to both the rest geometry and joint positions.
const fusedSkin=material('Rowan V11 continuous skin',0xd9a078,.62);
const landmarks={sole:0.008,ankle:0.112,knee:0.535,hip:0.965,waist:1.08,shoulder:1.445,elbow:1.135,wrist:0.875,chin:1.555,skull:1.81,hair:1.842};
function mapY(y,knots){let i=0;while(i<knots.length-2&&y>knots[i+1][0])i++;let [a,b]=knots[i],[c,d]=knots[i+1];return mix(b,d,(y-a)/(c-a))}
const torsoY=[[.79,.815],[.94,.965],[1.04,1.065],[1.38,1.39],[1.44,1.445],[1.51,1.493]];
const legY=[[.008,.008],[.115,.112],[.52,.535],[.94,.965],[.98,1.005]];
const armY=[[.77,.697],[.847,.786],[.925,.875],[1.16,1.135],[1.44,1.445],[1.49,1.495]];
let region='torso',sideSign=1;
function warp(p,kind=region,s=sideSign){let [x,y,z]=p;
 if(kind==='face')return [x*.89,1.555+(y-1.505)*(.255/.306),z*.94];
 if(kind==='neck')return [x*.91,mapY(y,[[1.43,1.43],[1.49,1.49],[1.56,1.555],[1.60,1.60]]),z*.94];
 if(kind==='arm'){let c=s*(.22+cl((1.44-y)/.515)*.122),delta=x-c;return [c*.91+delta*(y<.925?1.04:.91),mapY(y,armY),z*.96]}
 if(kind==='leg'){let c=s*(.104+cl((.94-y)/.825)*.013);return [c*.98+(x-c)*(y<.23?.88:.97),mapY(y,legY),z*(y<.23?.92:1)]}
 return [x*.98,mapY(y,torsoY),z];
}
const beanie=material('Olive rib knit',0x514b39,.99),bag=material('Weathered canvas backpack',0x75664e,.98),strap=material('Brown webbing',0x594735,.95),phone=material('Headphones rubber',0x353a38,.62),badge=material('Enamel pin',0xb5a279,.55);
const nail=material('Fingernails',0xc5937f,.49),stitch=material('Denim topstitch',0x958875,.95);
function bone(name,parent,p){let kind=name==='Root'?'root':name==='Head'?'face':name==='Neck'?'neck':/Arm|Forearm|Hand|Finger/.test(name)?'arm':/Thigh|Shin|Foot/.test(name)?'leg':'torso';bones.push({name,parent,p:kind==='root'?p:warp(p,kind,name[0]==='L'?-1:1)});return bones.length-1}
const root=bone('Root',-1,[0,0,0]),hips=bone('Hips',root,[0,.94,0]),spine=bone('Spine',hips,[0,1.15,0]),chest=bone('Chest',spine,[0,1.38,0]),neck=bone('Neck',chest,[0,1.49,0]),head=bone('Head',neck,[0,1.60,0]),sides=[];
const rigid=b=>()=>[[b,1]],blend=(a,b,t)=>{t=cl(t);t=t*t*(3-2*t);return [[a,1-t],[b,t]]},body=p=>p[1]<1.19?blend(hips,spine,(p[1]-.98)/.21):blend(spine,chest,(p[1]-1.19)/.21),face=rigid(head);
function loft(m,R,w,N=24,S=3,shape=p=>p){N=Math.max(8,Math.round(N*detailScale));S=Math.max(1,Math.round(S*detailScale));let r=[],p=[],f=[];for(let i=0;i<R.length-1;i++){let a=R[i],b=R[i+1],u=R[Math.max(i-1,0)],v=R[Math.min(i+2,R.length-1)];for(let k=0;k<S;k++){let t=k/S;r.push(a.map((x,j)=>j===0?mix(x,b[j],t):.5*(2*x+(-u[j]+b[j])*t+(2*u[j]-5*x+4*b[j]-v[j])*t*t+(-u[j]+3*x-3*b[j]+v[j])*t*t*t)))}}r.push(R.at(-1));for(let [y,rx,rz,x,z] of r)for(let j=0;j<=N;j++){let a=j/N*2*P;p.push(shape([x+Math.sin(a)*Math.max(.0005,rx),y,z+Math.cos(a)*Math.max(.0005,rz)],a))}for(let i=0;i<r.length-1;i++)for(let j=0;j<N;j++){let a=i*(N+1)+j,b=a+1;f.push(a,b,a+N+1,b,b+N+1,a+N+1)}let b=p.length,t=b+1;p.push([r[0][3],r[0][0],r[0][4]],[r.at(-1)[3],r.at(-1)[0],r.at(-1)[4]]);for(let j=0;j<N;j++){let a=(r.length-1)*(N+1)+j,c=a+1;f.push(b,j+1,j,t,a,c)}
 const original=p;p=p.map(v=>warp(v));let n=p.map(()=>[0,0,0]),d=parts[m],off=d.p.length/3;for(let i=0;i<f.length;i+=3){let [a,b,c]=f.slice(i,i+3),u=p[b].map((x,k)=>x-p[a][k]),v=p[c].map((x,k)=>x-p[a][k]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(let j of [a,b,c])q.forEach((x,k)=>n[j][k]+=x)}for(let k=0;k<r.length;k++){let a=k*(N+1),b=a+N,nn=n[a].map((x,j)=>x+n[b][j]);n[a]=nn;n[b]=nn.slice()}p.forEach((v,i)=>{let a=w(original[i]),sum=a.reduce((s,q)=>s+q[1],0);while(a.length<4)a.push([0,0]);d.p.push(...v);d.uv.push(i<b?i%(N+1)/N:0.5,(original[i][1])*4);d.n.push(...n[i].map(x=>x/(Math.hypot(...n[i])||1)));d.j.push(...a.map(q=>q[0]));d.w.push(...a.map(q=>q[1]/sum))});d.i.push(...f.map(x=>x+off))}
function ell(m,c,r,w,N=18){let rows=N<=16?5:N<=24?8:10;loft(m,Array.from({length:rows+1},(_,i)=>{let a=-P/2+i/rows*P;return [c[1]+r[1]*Math.sin(a),r[0]*Math.cos(a),r[2]*Math.cos(a),c[0],c[2]]}),w,N,1)}
const folds=(p,a)=>{let d=.0015*Math.sin(a*7+p[1]*95)+.0030*Math.sin(a*3+p[1]*37)*Math.sin(a*5-p[1]*21);return [p[0]+d*Math.sin(a),p[1],p[2]+d*Math.cos(a)]};
loft(jacket,[[.91,.15,.098,0,0],[.95,.173,.108,0,0],[1.04,.170,.111,0,0],[1.16,.184,.117,0,0],[1.30,.202,.126,0,.005],[1.40,.211,.113,0,0],[1.46,.184,.093,0,0],[1.51,.079,.064,0,0]],body,40,4,folds);
loft(shirt,[[.96,.083,.018,0,.112],[1.12,.088,.020,0,.116],[1.29,.083,.020,0,.126],[1.41,.073,.015,0,.112],[1.48,.063,.009,0,.075]],body,20);
// Open jacket: two raised zipper edges and the exposed striped shirt.
for(let s of [-1,1]){loft(metal,[[.97,.002,.002,s*.087,.137],[1.13,.002,.002,s*.092,.142],[1.30,.002,.002,s*.088,.151],[1.40,.002,.002,s*.078,.131]],body,10);ell(metal,[s*.09,1.25,.15],[.004,.012,.004],body);}

region='neck';
// Trapezius-to-neck transition; sloping shoulder roots and a visible neck above the collar.
if(false)loft(skin,[[1.425,.087,.068,0,-.006],[1.46,.077,.062,0,-.005],[1.49,.064,.056,0,-.003],[1.52,.057,.052,0,0],[1.56,.057,.054,0,.002],[1.60,.052,.053,0,.004]],p=>p[1]<1.50?blend(chest,neck,(p[1]-1.45)/.05):blend(neck,head,(p[1]-1.52)/.08),40,5);
region='torso';
loft(pants,[[.80,.115,.083,0,0],[.85,.17,.106,0,0],[.92,.176,.109,0,0],[.97,.161,.102,0,0]],rigid(hips),32);
loft(panel,[[.922,.173,.111,0,0],[.95,.174,.112,0,0],[.968,.164,.104,0,0]],rigid(hips),32);ell(metal,[0,.945,.118],[.026,.014,.007],rigid(hips));
for(let s of [-1,1]){let k=s<0?'L':'R',a=bone(k+'Arm',chest,[s*.22,1.44,0]),e=bone(k+'Forearm',a,[s*.30,1.16,.008]),h=bone(k+'Hand',e,[s*.342,.925,.014]),t=bone(k+'Thigh',hips,[s*.104,.94,0]),n=bone(k+'Shin',t,[s*.113,.52,.012]),f=bone(k+'Foot',n,[s*.117,.115,.014]),digits=[];sides.push({s,a,e,h,t,n,f,digits});sideSign=s;region='torso';
 const aw=p=>p[1]>1.32?blend(chest,a,(1.48-p[1])/.16):p[1]>1.04?blend(a,e,(1.24-p[1])/.17):blend(e,h,(1-p[1])/.09),lw=p=>p[1]>.82?blend(hips,t,(.96-p[1])/.15):p[1]>.39?blend(t,n,(.61-p[1])/.20):blend(n,f,(.18-p[1])/.09),fw=p=>blend(f,n,(p[1]-.13)/.09);
 loft(trim,[[.97,.003,.003,s*.052,.12],[1.13,.003,.003,s*.056,.121],[1.29,.003,.003,s*.065,.139],[1.4,.003,.003,s*.071,.124]],body,12);
 loft(panel,[[1.19,.048,.008,s*.115,.113],[1.21,.057,.01,s*.115,.12],[1.27,.056,.01,s*.115,.128],[1.28,.048,.008,s*.115,.12]],body,20);
 loft(trim,[[1.265,.046,.003,s*.115,.139],[1.275,.046,.003,s*.115,.139]],body,16);
 region='arm';
 loft(jacket,[[.943,.045,.04,s*.341,.014],[.99,.055,.048,s*.333,.013],[1.10,.066,.059,s*.311,.008],[1.17,.065,.06,s*.298,.008],[1.27,.079,.070,s*.272,0],[1.39,.074,.072,s*.239,0],[1.46,.060,.056,s*.224,0],[1.49,.038,.038,s*.207,0]],aw,32,4,folds);
 loft(panel,[[.933,.046,.043,s*.342,.014],[.95,.049,.045,s*.34,.014],[.986,.052,.047,s*.334,.014]],aw,20);
 if(false)loft(skin,[[.835,.029,.016,s*.345,.013],[.85,.041,.022,s*.344,.014],[.878,.042,.024,s*.344,.014],[.904,.033,.021,s*.343,.014],[.93,.026,.018,s*.342,.014]],p=>blend(h,e,(p[1]-.91)/.035),24,4);
 for(let i=0;i<5;i++){let thumb=i===4,x=s*(thumb?.308:.319+i*.017),y=thumb?.895:.847,z=thumb?.031:.014,l=[.065,.076,.069,.055,.05][i],dx=thumb?-s*.023:s*(i-1.5)*.003,b=bone(k+'Finger'+i,h,[x,y,z]),m=bone(k+'Finger'+i+'Mid',b,[x+dx*.5,y-l*.53,z+.006]),r=thumb?.0105:.009;digits.push(b,m);
 if(false)loft(skin,[[y-l,.002,.002,x+dx,z+.014],[y-l*.9,r*.72,r*.7,x+dx*.9,z+.013],[y-l*.56,r*.9,r*.84,x+dx*.55,z+.006],[y-l*.25,r,r*.9,x+dx*.25,z],[y+.008,r*.85,r*.82,x,z]],p=>p[1]>y-.019?blend(h,b,(y+.008-p[1])/.027):blend(b,m,(y-l*.32-p[1])/(l*.42)),14,2);ell(nail,[x+dx*.88,y-l*.83,z+.014+r*.64],[r*.58,l*.105,.0016],rigid(m),12)}
 region='leg';
 loft(pants,[[.112,.073,.068,s*.117,.014],[.17,.080,.074,s*.116,.014],[.28,.086,.079,s*.115,.003],[.39,.088,.080,s*.113,.004],[.52,.089,.084,s*.113,.013],[.62,.101,.089,s*.109,.006],[.76,.106,.098,s*.105,0],[.88,.101,.099,s*.103,0],[.98,.084,.085,s*.101,0]],lw,32,4,folds);
 loft(pocket,[[.62,.042,.032,s*.178,.035],[.65,.05,.04,s*.181,.035],[.75,.049,.04,s*.184,.035],[.78,.044,.031,s*.178,.035]],lw,20);
 loft(stitch,[[.64,.002,.002,s*.220,.05],[.70,.002,.002,s*.226,.05],[.76,.002,.002,s*.224,.05]],lw,8,2);
 loft(pocket,[[.47,.033,.006,s*.115,.089],[.49,.044,.008,s*.115,.09],[.54,.046,.008,s*.115,.095],[.56,.035,.006,s*.115,.095]],lw,20,2);
 loft(sole,[[.008,.064,.139,s*.117,.065],[.019,.073,.146,s*.117,.065],[.043,.074,.148,s*.117,.064],[.055,.069,.139,s*.117,.064]],rigid(f),32);
 loft(boot,[[.046,.068,.139,s*.117,.064],[.071,.069,.132,s*.117,.061],[.098,.064,.108,s*.117,.049],[.132,.057,.072,s*.117,.023],[.19,.059,.058,s*.117,.012],[.215,.057,.053,s*.117,.012]],fw,32);
 for(let j=0;j<5;j++){let y=.105+j*.017,z=.151-j*.019;ell(trim,[s*.117,y,z],[.026,.003,.004],fw,16)}
}
region='torso';
// Folded hood, padded backpack, flap and front pockets, all weighted to the torso.
loft(panel,[[1.27,.12,.04,0,-.106],[1.38,.16,.075,0,-.108],[1.46,.13,.073,0,-.105],[1.51,.085,.052,0,-.055]],body,32,3);
loft(bag,[[.98,.10,.046,0,-.14],[1.03,.148,.079,0,-.164],[1.17,.157,.092,0,-.178],[1.31,.143,.081,0,-.171],[1.38,.10,.055,0,-.144]],body,32,4,folds);
loft(bag,[[1.03,.103,.029,0,-.247],[1.08,.124,.041,0,-.254],[1.16,.117,.036,0,-.248],[1.19,.102,.023,0,-.239]],body,24,3);
loft(strap,[[1.24,.126,.022,0,-.241],[1.31,.138,.028,0,-.235],[1.36,.10,.014,0,-.20]],body,24,3);
for(let s of [-1,1]){
 loft(strap,[[1.03,.013,.010,s*.129,.079],[1.19,.019,.011,s*.142,.115],[1.33,.021,.013,s*.135,.107],[1.43,.023,.017,s*.113,.073],[1.47,.021,.019,s*.105,.015]],body,16,2);
 // rear webbing and buckles
 loft(strap,[[1.04,.013,.007,s*.076,-.293],[1.16,.014,.008,s*.076,-.295],[1.28,.013,.008,s*.076,-.267]],body,12);
 ell(metal,[s*.076,1.15,-.303],[.017,.015,.007],body,16);
 ell(badge,[s*.119,1.34,.129],[.014,.014,.005],body,16);
 // Headphone ear cups and their inner pads at the base of the neck.
 ell(phone,[s*.073,1.48,.046],[.031,.038,.022],body,24);
 ell(metal,[s*.073,1.48,.064],[.025,.029,.006],body,18);
}
// Knit cap and hair are in the same head coordinate system.
region='face';
if(false)loft(skin,[[1.505,.02,.025,0,.019],[1.526,.044,.050,0,.016],[1.556,.071,.073,0,.006],[1.603,.091,.091,0,-.004],[1.651,.104,.099,0,-.008],[1.7,.104,.099,0,-.012],[1.748,.093,.088,0,-.015],[1.791,.061,.06,0,-.014],[1.811,.006,.009,0,-.013]],face,64,6,(p,a)=>{let [x,y,z]=p,F=Math.max(0,Math.cos(a))**5;return [x,y,z+F*(.037*g(x,.021)*g(y-1.626,.037)+.013*g(x,.017)*g(y-1.664,.047)-.006*g(Math.abs(x)-.047,.026)*g(y-1.671,.018)+.009*g(Math.abs(x)-.046,.035)*g(y-1.695,.016)+.012*g(Math.abs(x)-.059,.029)*g(y-1.645,.023)-.004*g(Math.abs(x)-.065,.021)*g(y-1.59,.020)+.008*g(x,.043)*g(y-1.574,.021)-.003*g(x,.013)*g(y-1.591,.009))]});
// The eyes sit in the sculpted sockets instead of projecting like beads.
for(let s of [-1,1]){let x=s*.045;
 ell(skin,[s*.105,1.638,-.003],[.021,.037,.018],face,24);
 ell(lip,[s*.117,1.64,.008],[.006,.021,.006],face);
 ell(skin,[s*.119,1.625,.009],[.005,.009,.006],face);
 ell(dark,[x,1.670,.081],[.026,.0108,.0055],face,32);
 ell(white,[x,1.670,.084],[.023,.0087,.0055],face,32);
 ell(iris,[x,1.670,.0905],[.0085,.0085,.0026],face,28);
 ell(dark,[x,1.670,.093],[.0045,.005,.0013],face,24);
 ell(white,[x-.0025,1.674,.094],[.0019,.0019,.0008],face);
 // upper and lower eyelids follow the contour and blend into the cheek
 for(let i=0;i<7;i++){let u=(i-3)/3,xx=x+u*.023,arc=Math.sqrt(Math.max(0,1-u*u)),zz=.082+.005*arc;
  ell(skin,[xx,1.670+.010*arc,zz],[.0055,.0028,.004],face,12);
  ell(skin,[xx,1.670-.010*arc,zz-.001],[.0055,.0024,.0035],face,12)}
 for(let i=0;i<8;i++){let u=(i-3.5)/3.5;ell(hair,[x+u*.025,1.695+.005*(1-u*u),.084+.004*(1-u*u)],[.005,.0028,.0035],face,12)}
 ell(skin,[s*.015,1.617,.112],[.010,.007,.009],face,24);
 ell(lip,[s*.013,1.613,.119],[.004,.002,.0015],face);
}
// Mouth contour follows the curved muzzle; smaller lips with a defined cupid's bow.
for(let i=0;i<13;i++){let u=(i-6)/6,x=u*.028,z=.089+.008*(1-u*u),top=1.575+.002*Math.abs(u)-.001*Math.exp(-((u/.19)**2));
 ell(lip,[x,top,z],[.0042,.0026*(1-.45*Math.abs(u)),.0028],face,14);
 ell(dark,[x,1.572,z+.0014],[.0037,.0011,.0012],face,12);
 ell(lip,[x,1.568+.002*u*u,z],[.0042,.003*(1-.55*Math.abs(u)),.0027],face,14);
}

loft(hair,[[1.643,.108,.101,0,-.018],[1.70,.112,.109,0,-.016],[1.755,.104,.105,0,-.017],[1.803,.079,.080,.008,-.014],[1.838,.04,.047,.018,-.012],[1.85,.002,.003,.025,-.009]],face,56,5,(p,a)=>[p[0]+.002*Math.sin(a*15+p[1]*90),p[1]+Math.max(0,Math.cos(a))*(1-cl((p[1]-1.643)/.12))*(.092+.009*Math.sin(a*4)),p[2]]);
for(let i=0;i<7;i++){let x=-.067+i*.02;loft(i%3===0?hi:hair,[[1.731,.003,.003,x,.073],[1.755,.014,.013,x+.009,.079],[1.79,.018,.017,x+.02,.063],[1.82,.013,.016,x+.03,.025],[1.844,.002,.003,x+.032,-.008]],face,18,3)}
// Restore context for the rig export; all vertices are in the corrected rest pose.
// Low-profile beanie, rolled brim and vertical knit ribs.
region='face';
loft(beanie,[[1.735,.111,.106,0,-.012],[1.76,.118,.112,0,-.014],[1.80,.111,.106,0,-.016],[1.85,.086,.085,0,-.017],[1.886,.039,.045,0,-.015],[1.899,.003,.004,0,-.014]],face,64,4,(p,a)=>{let r=.0014*Math.cos(a*64);return [p[0]+r*Math.sin(a),p[1],p[2]+r*Math.cos(a)]});
loft(beanie,[[1.728,.113,.108,0,-.012],[1.737,.121,.115,0,-.012],[1.767,.121,.115,0,-.013],[1.775,.114,.109,0,-.014]],face,64,3,(p,a)=>{let r=.0019*Math.cos(a*32);return [p[0]+r*Math.sin(a),p[1],p[2]+r*Math.cos(a)]});
ell(badge,[.064,1.753,.086],[.018,.010,.003],face,16);
// Tapered strands extend below the knit cap, especially around temples and nape.
region='face';
for(let s of [-1,1])for(let i=0;i<7;i++){let x=s*(.070+i*.004),y=1.635+(i%3)*.009,z=.055-i*.019;
 loft(i%4===0?hi:hair,[[y-.025,.001,.001,x+s*.016,z-.015],[y,.009,.005,x+s*.012,z-.008],[1.700,.011,.007,x,z],[1.735,.008,.006,x*.94,z]],face,12,3)}
for(let i=0;i<9;i++){let x=(i-4)*.018;loft(i%4===0?hi:hair,[[1.595+(i%3)*.008,.001,.001,x,-.071],[1.635,.009,.006,x+.005,-.095],[1.70,.013,.008,x,-.11],[1.737,.006,.005,x*.94,-.10]],face,12,3)}
region='torso';
parts[fusedSkin]=continuousBody({warp,bones,sides,root,hips,spine,chest,neck,head,lod});
const topology={...bodyTopology(parts[fusedSkin]),removedIslands:parts[fusedSkin].removedIslands};
if(topology.components!==1||topology.openEdges!==0||topology.nonManifoldEdges!==0)throw Error('V11 skin topology '+JSON.stringify(topology));
let chunks=[],views=[],accessors=[],offset=0;function put(a,c,t,target){let pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}let b=c===5126?new Float32Array(a):c===5121?new Uint8Array(a):c===5125?new Uint32Array(a):new Uint16Array(a),raw=Buffer.from(b.buffer),i=views.length;views.push({buffer:0,byteOffset:offset,byteLength:raw.length,...(target?{target}:{})});chunks.push(raw);offset+=raw.length;let j=accessors.length;accessors.push({bufferView:i,componentType:c,count:a.length/({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[t]),type:t});return j}
// Deterministic per-vertex cloth coloration; no copyrighted texture assets.
function linear(hex){return [16,8,0].map(s=>((hex>>s)&255)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)}
function clothColor(m,x,y,z){let h=Math.sin(x*32+y*29+z*37)+.72*Math.sin(x*71-y*51+z*19)+.35*Math.cos(x*117+y*89-z*74),noise=.92+.08*Math.sin(x*197+y*213+z*179);let hex=m===jacket?(h>1?0x837b58:h>.1?0x686c4f:h>-.8?0x505940:0x3b4435):m===pants?(0x536779):(Math.floor(y*43)%3===0?0x947047:0x594537);let fade=m===pants?.82+.18*Math.exp(-(((y-.55)/.23)**2)):1;return linear(hex).map(v=>v*noise*fade)}
// Embedded PNG normal and roughness maps, deterministic original procedural surfaces.
const images=[],textures=[],samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];
function png(w,h,fn){let raw=new Uint8Array(h*(w*4+1));for(let y=0;y<h;y++)for(let x=0;x<w;x++)raw.set(fn(x,y),y*(w*4+1)+1+x*4);
 function be(n){return [n>>>24,(n>>>16)&255,(n>>>8)&255,n&255]}function chunk(name,data){let a=Array.from(name,c=>c.charCodeAt(0)).concat(Array.from(data)),crc=0xffffffff;for(let x of a){crc^=x;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}return [...be(data.length),...a,...be((crc^0xffffffff)>>>0)]}
 let z=[0x78,0x01],a=1,b=0;for(let i=0;i<raw.length;i+=65535){let n=Math.min(65535,raw.length-i),last=i+n===raw.length;z.push(last?1:0,n&255,n>>>8,(~n)&255,((~n)>>>8)&255,...raw.slice(i,i+n))}for(let v of raw){a=(a+v)%65521;b=(b+a)%65521}z.push(...be((b<<16)|a));return new Uint8Array([137,80,78,71,13,10,26,10,...chunk('IHDR',[...be(w),...be(h),8,6,0,0,0]),...chunk('IDAT',z),...chunk('IEND',[])])}
function imageTexture(name,raw){let pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}const bytes=Buffer.from(raw),v=views.length;views.push({buffer:0,byteOffset:offset,byteLength:bytes.length});offset+=bytes.length;chunks.push(bytes);let i=images.length;images.push({name,bufferView:v,mimeType:'image/png'});textures.push({sampler:0,source:i});return textures.length-1}
function surface(name,height,rough,scale){let N=64;let normal=imageTexture(name+' normal',png(N,N,(x,y)=>{let dx=(height(x+1,y)-height(x-1,y))*scale,dy=(height(x,y+1)-height(x,y-1))*scale,l=Math.hypot(dx,dy,1);return [Math.round(127.5*(1-dx/l)),Math.round(127.5*(1-dy/l)),Math.round(127.5*(1+1/l)),255]}));let orm=imageTexture(name+' roughness',png(N,N,(x,y)=>[255,Math.round(Math.max(0,Math.min(255,rough+height(x,y)*9))),0,255]));return {normal,orm}}
const weave=(x,y)=>Math.sin(x*P/2)*Math.sin(y*P/2),twill=(x,y)=>Math.sin((x+y*2)*P/3)*.7+.3*Math.sin(y*P/2),knit=(x,y)=>Math.sin(x*P/3)*(.7+.3*Math.cos(y*P/3)),grain=(x,y)=>Math.sin(x*2*P/3+y*P/4)*Math.cos(y*2*P/3);
for(let [indices,s] of [[[jacket,bag,strap,shirt],surface('Canvas weave',weave,220,.26)],[[pants,pocket],surface('Denim twill',twill,222,.34)],[[beanie],surface('Rib knit',knit,237,.42)],[[skin,fusedSkin],surface('Skin microdetail',grain,174,.09)],[[hair,hi],surface('Fine hair strands',(x,y)=>Math.sin(x*P/2+.20*Math.sin(y*P/8)),178,.24)],[[boot],surface('Leather grain',(x,y)=>Math.sin(x*P/3)*Math.cos(y*P/4),196,.20)]]){
 for(let i of indices){mats[i].normalTexture={index:s.normal,scale:(i===skin||i===fusedSkin)?.22:.75};mats[i].pbrMetallicRoughness.metallicRoughnessTexture={index:s.orm};mats[i].pbrMetallicRoughness.roughnessFactor=1}
}
const morphNames=['Blink','Smile','JawOpen'];
function morphDelta(m,x,y,z,kind){if(y<1.55||y>1.76||z<.055||![skin,fusedSkin,lip,white,iris,dark].includes(m))return [0,0,0];const eyeY=warp([0,1.670,0],'face')[1],mouthY=warp([0,1.572,0],'face')[1],eyeX=.045*.89;let eye=g(Math.abs(x)-eyeX,.024)*g(y-eyeY,.013),mouth=g(x,.031)*g(y-mouthY,.018),front=cl((z-.055)/.025);if(kind==='Blink'){const factor=[white,iris,dark].includes(m)&&Math.abs(y-eyeY)<.012?1:eye;return [0,-(y-eyeY)*factor*front*.96,0]}if(kind==='Smile')return [Math.sign(x)*mouth*front*.0015,mouth*front*cl(Math.abs(x)/.025)*.006,mouth*.001];return [0,-.012*mouth*front*cl((mouthY+.003-y)/.009),0]}
function morphAccessor(d,m,kind){let ids=[],vals=[];for(let i=0;i<d.p.length;i+=3){let v=morphDelta(m,...d.p.slice(i,i+3),kind);if(Math.hypot(...v)>.00008){ids.push(i/3);vals.push(...v)}}let a={componentType:5126,count:d.p.length/3,type:'VEC3',min:[0,0,0],max:[0,0,0]};for(let i=0;i<vals.length;i++){let j=i%3;a.min[j]=Math.min(a.min[j],vals[i]);a.max[j]=Math.max(a.max[j],vals[i])}if(ids.length){let ct=d.p.length/3>=65536?5125:5123,ix=put(ids,ct,'SCALAR'),va=put(vals,5126,'VEC3');a.sparse={count:ids.length,indices:{bufferView:accessors[ix].bufferView,componentType:ct},values:{bufferView:accessors[va].bufferView}}}let id=accessors.length;accessors.push(a);return id}
function normalizedByte(a,type){let id=put(a,5121,type,34962);accessors[id].normalized=true;return id}
function byteWeights(a){let out=[];for(let i=0;i<a.length;i+=4){let exact=a.slice(i,i+4).map(v=>v*255),q=exact.map(Math.floor),remainder=255-q.reduce((s,v)=>s+v,0),order=[0,1,2,3].sort((a,b)=>(exact[b]-q[b])-(exact[a]-q[a]));for(let j=0;j<remainder;j++)q[order[j]]++;if(q.reduce((s,v)=>s+v,0)!==255)throw Error('quantized weight sum');out.push(...q)}return out}
let primitives=[],triangles=0,vertices=0;
for(let [i,d] of parts.entries()){if(!d.i.length)continue;let min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);d.p.forEach((v,j)=>{if(!Number.isFinite(v))throw Error('nonfinite');let k=j%3;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v)});for(let j=0;j<d.w.length;j+=4)if(Math.abs(d.w.slice(j,j+4).reduce((a,b)=>a+b,0)-1)>1e-5)throw Error('weight');if(d.p.length/3>=4294967296)throw Error('index overflow');if(d.i.some(j=>j<0||j>=d.p.length/3)||d.j.some(j=>j<0||j>=bones.length)||d.n.some(v=>!Number.isFinite(v))||d.w.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('invalid vertex attribute');let p=put(d.p,5126,'VEC3',34962);Object.assign(accessors[p],{min,max});let colors=[];if([jacket,pants,shirt].includes(i)){for(let k=0;k<d.p.length;k+=3)colors.push(...clothColor(i,...d.p.slice(k,k+3)))}primitives.push({attributes:{POSITION:p,NORMAL:put(d.n,5126,'VEC3',34962),TEXCOORD_0:put(d.uv,5126,'VEC2',34962),JOINTS_0:put(d.j,5121,'VEC4',34962),WEIGHTS_0:normalizedByte(byteWeights(d.w),'VEC4'),...(colors.length?{COLOR_0:normalizedByte(colors.flatMap((v,i)=>i%3===2?[Math.round(cl(v)*255),255]:[Math.round(cl(v)*255)]),'VEC4')}:{})},indices:put(d.i,d.p.length/3>=65536?5125:5123,'SCALAR',34963),material:i,targets:morphNames.map(name=>({POSITION:morphAccessor(d,i,name)}))});triangles+=d.i.length/3;vertices+=d.p.length/3}
let nodes=bones.map(b=>({name:b.name,translation:b.parent<0?b.p:b.p.map((x,i)=>x-bones[b.parent].p[i])}));bones.forEach((b,i)=>{if(b.parent>=0)(nodes[b.parent].children??=[]).push(i)});let meshNode=nodes.length;nodes.push({name:'Rowan',mesh:0,skin:0});
let inverse=put(bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,-b.p[0],-b.p[1],-b.p[2],1]),5126,'MAT4'),animations=[];
function quat(x=0,y=0,z=0){x/=2;y/=2;z/=2;return [Math.sin(x)*Math.cos(y)*Math.cos(z)+Math.cos(x)*Math.sin(y)*Math.sin(z),Math.cos(x)*Math.sin(y)*Math.cos(z)-Math.sin(x)*Math.cos(y)*Math.sin(z),Math.cos(x)*Math.cos(y)*Math.sin(z)+Math.sin(x)*Math.sin(y)*Math.cos(z),Math.cos(x)*Math.cos(y)*Math.cos(z)-Math.sin(x)*Math.sin(y)*Math.sin(z)]}
function clip(name,duration,fn){let times=Array.from({length:25},(_,i)=>duration*i/24),input=put(times,5126,'SCALAR'),samplers=[],channels=[];Object.assign(accessors[input],{min:[0],max:[duration]});for(let id=1;id<bones.length;id++){let vals=times.flatMap(t=>quat(...fn(id,t/duration)));let output=put(vals,5126,'VEC4');channels.push({sampler:samplers.length,target:{node:id,path:'rotation'}});samplers.push({input,output,interpolation:'LINEAR'})}animations.push({name,samplers,channels})}
let side=id=>sides.find(s=>[s.a,s.e,s.h,s.t,s.n,s.f,...s.digits].includes(id));function gait(run){return (id,u)=>{let s=side(id),a=u*2*P;if(id===chest)return [run?.10:.025,.065*Math.sin(a),.025*Math.sin(a)];if(id===hips)return [run?.045:0,-.055*Math.sin(a),-.032*Math.sin(a)];if(id===head)return [run?-.06:-.015,-.025*Math.sin(a),-.012*Math.sin(a)];if(!s)return [0,0,0];let v=Math.sin(a+(s.s>0?P:0)),l=Math.max(0,-v);if(id===s.t)return [v*(run?.82:.47),0,0];if(id===s.n)return [l*(run?1.25:.8),0,0];if(id===s.f)return [-.2*v-l*.2,0,0];if(id===s.a)return [-v*(run?.72:.40),-.045*v,s.s*.055];if(id===s.e)return [-.2-(run?.65:.12)-Math.max(0,v)*.25,0,0];if(s.digits.includes(id))return [run?.36:.17,0,0];return [0,0,0]}}
clip('Idle',4.2,(id,u)=>{let s=side(id),a=u*2*P;if(id===hips)return [0,.012*Math.sin(a),.018*Math.sin(a)];if(id===chest)return [.014*Math.sin(a),.012*Math.sin(a),-.012*Math.sin(a)];if(id===head)return [0,.035*Math.sin(a),.008*Math.sin(a)];if(s?.e===id)return [-.16,0,0];if(s?.a===id)return [-.025,0,s.s*.06];if(s?.digits.includes(id))return [.12,0,0];return [0,0,0]});clip('Walk',1.05,gait(false));clip('Run',.72,gait(true));clip('Wave',1.8,(id,u)=>{let s=side(id),h=Math.sin(P*u);if(s?.s===1){if(id===s.a)return [-.6*h,0,1.85*h];if(id===s.e)return [-.65*h,.2*Math.sin(u*6*P)*h,0];if(id===s.h)return [0,0,.23*Math.sin(u*8*P)*h]}return [0,0,0]});clip('Jump',.8,(id,u)=>{let s=side(id),h=Math.sin(P*u);if(!s)return [0,0,0];if(id===s.t)return [-.45*h,0,0];if(id===s.n)return [1.1*h,0,0];if(id===s.a)return [-.45*h,0,s.s*.15*h];if(id===s.e)return [-.50*h,0,0];return [0,0,0]});
clip('Sit',1,(id)=>{let s=side(id);return s?(id===s.t?[-1.57,0,0]:id===s.n?[1.57,0,0]:id===s.e?[-.4,0,0]:[0,0,0]):[0,0,0]});
clip('Interact',1.5,(id,u)=>{let s=side(id);return s?(id===s.a?[-.65-.08*Math.sin(u*2*P),0,s.s*.05]:id===s.e?[-.8,0,0]:[0,0,0]):[0,0,0]});
clip('Sleep',2,(id)=>[0,0,0]);
let bin=Buffer.concat(chunks),pad=(4-bin.length%4)%4;if(pad)bin=Buffer.concat([bin,Buffer.alloc(pad)]);let doc={asset:{version:'2.0',generator:'HC3D Rowan V11 continuous body LOD'+lod},scene:0,scenes:[{nodes:[root,meshNode]}],nodes,meshes:[{name:'Rowan',primitives,weights:[0,0,0],extras:{targetNames:morphNames}}],skins:[{name:'RowanSkeleton',skeleton:root,joints:bones.map((_,i)=>i),inverseBindMatrices:inverse}],animations,materials:mats,images,textures,samplers,accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);let header=Buffer.alloc(20),bh=Buffer.alloc(8);[0x46546c67,2,28+json.length+bin.length,json.length,0x4e4f534a].forEach((x,i)=>header.writeUInt32LE(x,i*4));bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);const glb=Buffer.concat([header,json,bh,bin]);const bonePos=name=>bones.find(b=>b.name===name).p;
const dist=(a,b)=>Math.hypot(...bonePos(a).map((x,i)=>x-bonePos(b)[i]));
const dimensions={statureWithoutHair:1.81,headHeight:.255,headToStature:1.81/.255,visibleNeckAtCenter:1.555-1.493,shoulderJointSpan:dist('LArm','RArm'),hipJointHeight:bonePos('Hips')[1]};
// Actual joint distances in corrected bind pose.
dimensions.kneeJointHeight=bonePos('LShin')[1];dimensions.ankleJointHeight=bonePos('LFoot')[1];dimensions.upperArm=dist('LArm','LForearm');dimensions.forearm=dist('LForearm','LHand');dimensions.thigh=dist('LThigh','LShin');dimensions.shin=dist('LShin','LFoot');dimensions.wristHeight=bonePos('LHand')[1];dimensions.fingertipHeight=Math.min(...parts[fusedSkin].p.filter((v,i,a)=>i%3===1&&Math.abs(a[i-1])>.24&&v<.9));dimensions.hairTop=Math.max(...parts[hair].p.filter((_,i)=>i%3===1),...parts[hi].p.filter((_,i)=>i%3===1));dimensions.hatTop=Math.max(...parts[beanie].p.filter((_,i)=>i%3===1));
for(const [key,value,lo,hi] of [['headToStature',dimensions.headToStature,7,8],['visibleNeck',dimensions.visibleNeckAtCenter,.045,.08],['upperArm',dimensions.upperArm,.29,.35],['forearm',dimensions.forearm,.24,.29],['thigh',dimensions.thigh,.40,.46],['shin',dimensions.shin,.39,.45],['handLength',dimensions.wristHeight-dimensions.fingertipHeight,.14,.22]])if(value<lo||value>hi)throw Error('anatomy '+key+': '+value);
let stats={version:11,lod,topology,inspection:inspectCharacterGLB(glb),morphs:morphNames,textures:textures.length,vertices,triangles,bones:bones.length,materials:mats.length,clips:animations.map(a=>a.name),bytes:glb.length,dimensions};writeFileSync(new URL('./rowan-v11-lod'+lod+'.glb',import.meta.url),glb);writeFileSync(new URL('./model-v11-lod'+lod+'.json',import.meta.url),JSON.stringify(stats,null,2));console.log(stats);
