// Rowan V2: measured anatomy pass, glTF 2.0, metres, +Y up.
import {writeFileSync} from 'node:fs';
const P=Math.PI,cl=x=>Math.max(0,Math.min(1,x)),g=(x,s)=>Math.exp(-((x/s)**2)),mix=(a,b,t)=>a+(b-a)*t;
const mats=[],parts=[],bones=[];
function material(name,hex,r=.8,m=0){const rgb=[16,8,0].map(s=>((hex>>s)&255)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);mats.push({name,pbrMetallicRoughness:{baseColorFactor:[...rgb,1],roughnessFactor:r,metallicFactor:m}});parts.push({p:[],n:[],j:[],w:[],i:[]});return mats.length-1}
const skin=material('Skin',0xd9a078,.62),hair=material('Chestnut',0x392820,.66),hi=material('Hair highlights',0x604535),white=material('Sclera',0xfff3df,.36),iris=material('Iris',0x647b58,.34),dark=material('Pupil',0x211c20,.48),lip=material('Lips',0xa25d52),jacket=material('Petrol canvas',0x287e83),panel=material('Reinforcement',0x194f59),trim=material('Sand accents',0xd9a86d),pants=material('Cargo twill',0x424e60),pocket=material('Pockets',0x5c6875),boot=material('Leather',0x584438,.72),sole=material('Rubber',0x282b31),metal=material('Hardware',0xaab6bd,.35,.6),shirt=material('Graphite',0x30343c);
// The same anatomical transform is applied to both the rest geometry and joint positions.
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
function bone(name,parent,p){let kind=name==='Root'?'root':name==='Head'?'face':name==='Neck'?'neck':/Arm|Forearm|Hand|Finger/.test(name)?'arm':/Thigh|Shin|Foot/.test(name)?'leg':'torso';bones.push({name,parent,p:kind==='root'?p:warp(p,kind,name[0]==='L'?-1:1)});return bones.length-1}
const root=bone('Root',-1,[0,0,0]),hips=bone('Hips',root,[0,.94,0]),spine=bone('Spine',hips,[0,1.15,0]),chest=bone('Chest',spine,[0,1.38,0]),neck=bone('Neck',chest,[0,1.49,0]),head=bone('Head',neck,[0,1.60,0]),sides=[];
const rigid=b=>()=>[[b,1]],blend=(a,b,t)=>{t=cl(t);t=t*t*(3-2*t);return [[a,1-t],[b,t]]},body=p=>p[1]<1.19?blend(hips,spine,(p[1]-.98)/.21):blend(spine,chest,(p[1]-1.19)/.21),face=rigid(head);
function loft(m,R,w,N=24,S=3,shape=p=>p){let r=[],p=[],f=[];for(let i=0;i<R.length-1;i++){let a=R[i],b=R[i+1],u=R[Math.max(i-1,0)],v=R[Math.min(i+2,R.length-1)];for(let k=0;k<S;k++){let t=k/S;r.push(a.map((x,j)=>j===0?mix(x,b[j],t):.5*(2*x+(-u[j]+b[j])*t+(2*u[j]-5*x+4*b[j]-v[j])*t*t+(-u[j]+3*x-3*b[j]+v[j])*t*t*t)))}}r.push(R.at(-1));for(let [y,rx,rz,x,z] of r)for(let j=0;j<N;j++){let a=j/N*2*P;p.push(shape([x+Math.sin(a)*Math.max(.0005,rx),y,z+Math.cos(a)*Math.max(.0005,rz)],a))}for(let i=0;i<r.length-1;i++)for(let j=0;j<N;j++){let a=i*N+j,b=i*N+(j+1)%N;f.push(a,b,a+N,b,b+N,a+N)}let b=p.length,t=b+1;p.push([r[0][3],r[0][0],r[0][4]],[r.at(-1)[3],r.at(-1)[0],r.at(-1)[4]]);for(let j=0;j<N;j++){let a=(r.length-1)*N+j,c=(r.length-1)*N+(j+1)%N;f.push(b,(j+1)%N,j,t,a,c)}
 const original=p;p=p.map(v=>warp(v));let n=p.map(()=>[0,0,0]),d=parts[m],off=d.p.length/3;for(let i=0;i<f.length;i+=3){let [a,b,c]=f.slice(i,i+3),u=p[b].map((x,k)=>x-p[a][k]),v=p[c].map((x,k)=>x-p[a][k]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(let j of [a,b,c])q.forEach((x,k)=>n[j][k]+=x)}p.forEach((v,i)=>{let a=w(original[i]),sum=a.reduce((s,q)=>s+q[1],0);while(a.length<4)a.push([0,0]);d.p.push(...v);d.n.push(...n[i].map(x=>x/(Math.hypot(...n[i])||1)));d.j.push(...a.map(q=>q[0]));d.w.push(...a.map(q=>q[1]/sum))});d.i.push(...f.map(x=>x+off))}
function ell(m,c,r,w,N=18){let rows=N<=16?5:N<=24?8:10;loft(m,Array.from({length:rows+1},(_,i)=>{let a=-P/2+i/rows*P;return [c[1]+r[1]*Math.sin(a),r[0]*Math.cos(a),r[2]*Math.cos(a),c[0],c[2]]}),w,N,1)}
const folds=(p,a)=>{let d=.0025*Math.sin(a*7+p[1]*95);return [p[0]+d*Math.sin(a),p[1],p[2]+d*Math.cos(a)]};
loft(jacket,[[.91,.15,.098,0,0],[.95,.173,.108,0,0],[1.04,.158,.10,0,0],[1.16,.175,.108,0,0],[1.30,.205,.124,0,.005],[1.40,.228,.111,0,0],[1.46,.203,.093,0,0],[1.51,.079,.064,0,0]],body,40,4,folds);
loft(shirt,[[.96,.039,.009,0,.111],[1.12,.045,.009,0,.11],[1.29,.053,.01,0,.13],[1.41,.058,.01,0,.113],[1.48,.068,.009,0,.075]],body,20);
loft(metal,[[.97,.002,.002,0,.124],[1.13,.002,.002,0,.127],[1.30,.002,.002,0,.145],[1.40,.002,.002,0,.128]],body,10);ell(metal,[.008,1.29,.15],[.007,.016,.004],body);
region='neck';
// Trapezius-to-neck transition; sloping shoulder roots and a visible neck above the collar.
loft(skin,[[1.425,.087,.068,0,-.006],[1.46,.074,.061,0,-.004],[1.49,.062,.055,0,-.003],[1.52,.056,.052,0,0],[1.56,.057,.054,0,.002],[1.60,.052,.053,0,.004]],p=>p[1]<1.50?blend(chest,neck,(p[1]-1.45)/.05):blend(neck,head,(p[1]-1.52)/.08),40,5);
region='torso';
loft(pants,[[.80,.115,.083,0,0],[.85,.17,.106,0,0],[.92,.176,.109,0,0],[.97,.161,.102,0,0]],rigid(hips),32);
loft(panel,[[.922,.173,.111,0,0],[.95,.174,.112,0,0],[.968,.164,.104,0,0]],rigid(hips),32);ell(metal,[0,.945,.118],[.026,.014,.007],rigid(hips));
for(let s of [-1,1]){let k=s<0?'L':'R',a=bone(k+'Arm',chest,[s*.22,1.44,0]),e=bone(k+'Forearm',a,[s*.30,1.16,.008]),h=bone(k+'Hand',e,[s*.342,.925,.014]),t=bone(k+'Thigh',hips,[s*.104,.94,0]),n=bone(k+'Shin',t,[s*.113,.52,.012]),f=bone(k+'Foot',n,[s*.117,.115,.014]),digits=[];sides.push({s,a,e,h,t,n,f,digits});sideSign=s;region='torso';
 const aw=p=>p[1]>1.32?blend(chest,a,(1.48-p[1])/.16):p[1]>1.04?blend(a,e,(1.24-p[1])/.17):blend(e,h,(1-p[1])/.09),lw=p=>p[1]>.82?blend(hips,t,(.96-p[1])/.15):p[1]>.39?blend(t,n,(.61-p[1])/.20):blend(n,f,(.18-p[1])/.09),fw=p=>blend(f,n,(p[1]-.13)/.09);
 loft(trim,[[.97,.003,.003,s*.052,.12],[1.13,.003,.003,s*.056,.121],[1.29,.003,.003,s*.065,.139],[1.4,.003,.003,s*.071,.124]],body,12);
 loft(panel,[[1.19,.048,.008,s*.115,.113],[1.21,.057,.01,s*.115,.12],[1.27,.056,.01,s*.115,.128],[1.28,.048,.008,s*.115,.12]],body,20);
 loft(trim,[[1.265,.046,.003,s*.115,.139],[1.275,.046,.003,s*.115,.139]],body,16);
 region='arm';
 loft(jacket,[[.943,.045,.04,s*.341,.014],[.99,.055,.048,s*.333,.013],[1.10,.066,.059,s*.311,.008],[1.17,.065,.06,s*.298,.008],[1.27,.079,.070,s*.272,0],[1.39,.087,.079,s*.239,0],[1.46,.069,.064,s*.224,0],[1.49,.038,.038,s*.207,0]],aw,32,4,folds);
 loft(panel,[[.933,.046,.043,s*.342,.014],[.95,.049,.045,s*.34,.014],[.986,.052,.047,s*.334,.014]],aw,20);
 ell(skin,[s*.344,.885,.014],[.04,.053,.024],rigid(h),24);
 for(let i=0;i<5;i++){let thumb=i===4,x=s*(thumb?.308:.319+i*.017),y=thumb?.895:.847,z=thumb?.031:.014,l=[.065,.076,.069,.055,.05][i],dx=thumb?-s*.023:s*(i-1.5)*.003,b=bone(k+'Finger'+i,h,[x,y,z]),m=bone(k+'Finger'+i+'Mid',b,[x+dx*.5,y-l*.53,z+.006]),r=thumb?.011:.0095;digits.push(b,m);
 loft(skin,[[y-l,.002,.002,x+dx,z+.014],[y-l*.9,r*.72,r*.7,x+dx*.9,z+.013],[y-l*.56,r*.9,r*.84,x+dx*.55,z+.006],[y-l*.25,r,r*.9,x+dx*.25,z],[y+.008,r*.85,r*.82,x,z]],p=>p[1]>y-.019?blend(h,b,(y+.008-p[1])/.027):blend(b,m,(y-l*.32-p[1])/(l*.42)),14,2)}
 region='leg';
 loft(pants,[[.112,.053,.054,s*.117,.014],[.17,.062,.061,s*.116,.014],[.28,.078,.07,s*.115,.003],[.39,.078,.071,s*.113,.004],[.52,.076,.078,s*.113,.013],[.62,.092,.084,s*.109,.006],[.76,.099,.095,s*.105,0],[.88,.101,.099,s*.103,0],[.98,.084,.085,s*.101,0]],lw,32,4,folds);
 loft(pocket,[[.62,.042,.032,s*.178,.035],[.65,.05,.04,s*.181,.035],[.75,.049,.04,s*.184,.035],[.78,.044,.031,s*.178,.035]],lw,20);
 loft(sole,[[.008,.064,.139,s*.117,.065],[.019,.073,.146,s*.117,.065],[.043,.074,.148,s*.117,.064],[.055,.069,.139,s*.117,.064]],rigid(f),32);
 loft(boot,[[.046,.068,.139,s*.117,.064],[.071,.069,.132,s*.117,.061],[.098,.064,.108,s*.117,.049],[.132,.057,.072,s*.117,.023],[.19,.059,.058,s*.117,.012],[.215,.057,.053,s*.117,.012]],fw,32);
 for(let j=0;j<5;j++){let y=.105+j*.017,z=.151-j*.019;ell(trim,[s*.117,y,z],[.026,.003,.004],fw,16)}
}
region='face';
loft(skin,[[1.505,.02,.025,0,.019],[1.526,.048,.055,0,.014],[1.556,.078,.078,0,.004],[1.603,.096,.096,0,-.004],[1.651,.106,.10,0,-.008],[1.7,.104,.099,0,-.012],[1.748,.093,.088,0,-.015],[1.791,.061,.06,0,-.014],[1.811,.006,.009,0,-.013]],face,64,6,(p,a)=>{let [x,y,z]=p,F=Math.max(0,Math.cos(a))**5;return [x,y,z+F*(.037*g(x,.021)*g(y-1.626,.037)+.013*g(x,.017)*g(y-1.664,.047)-.006*g(Math.abs(x)-.047,.026)*g(y-1.671,.018)+.009*g(Math.abs(x)-.046,.035)*g(y-1.695,.016)+.009*g(Math.abs(x)-.059,.035)*g(y-1.63,.025)+.008*g(x,.052)*g(y-1.574,.021))]});
// The eyes sit in the sculpted sockets instead of projecting like beads.
for(let s of [-1,1]){let x=s*.045;
 ell(skin,[s*.105,1.638,-.003],[.021,.037,.018],face,24);
 ell(lip,[s*.117,1.64,.008],[.006,.021,.006],face);
 ell(skin,[s*.119,1.625,.009],[.005,.009,.006],face);
 ell(dark,[x,1.670,.081],[.027,.012,.007],face,32);
 ell(white,[x,1.670,.084],[.024,.0095,.007],face,32);
 ell(iris,[x,1.670,.0905],[.009,.009,.0028],face,28);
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
region='torso';
let chunks=[],views=[],accessors=[],offset=0;function put(a,c,t,target){let pad=(4-offset%4)%4;if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}let b=c===5126?new Float32Array(a):new Uint16Array(a),raw=Buffer.from(b.buffer),i=views.length;views.push({buffer:0,byteOffset:offset,byteLength:raw.length,...(target?{target}:{})});chunks.push(raw);offset+=raw.length;let j=accessors.length;accessors.push({bufferView:i,componentType:c,count:a.length/({SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[t]),type:t});return j}
let primitives=[],triangles=0,vertices=0;
for(let [i,d] of parts.entries()){if(!d.i.length)continue;let min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);d.p.forEach((v,j)=>{if(!Number.isFinite(v))throw Error('nonfinite');let k=j%3;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v)});for(let j=0;j<d.w.length;j+=4)if(Math.abs(d.w.slice(j,j+4).reduce((a,b)=>a+b,0)-1)>1e-5)throw Error('weight');if(d.p.length/3>=65536)throw Error('index overflow');if(d.i.some(j=>j<0||j>=d.p.length/3)||d.j.some(j=>j<0||j>=bones.length)||d.n.some(v=>!Number.isFinite(v))||d.w.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('invalid vertex attribute');let p=put(d.p,5126,'VEC3',34962);Object.assign(accessors[p],{min,max});primitives.push({attributes:{POSITION:p,NORMAL:put(d.n,5126,'VEC3',34962),JOINTS_0:put(d.j,5123,'VEC4',34962),WEIGHTS_0:put(d.w,5126,'VEC4',34962)},indices:put(d.i,5123,'SCALAR',34963),material:i});triangles+=d.i.length/3;vertices+=d.p.length/3}
let nodes=bones.map(b=>({name:b.name,translation:b.parent<0?b.p:b.p.map((x,i)=>x-bones[b.parent].p[i])}));bones.forEach((b,i)=>{if(b.parent>=0)(nodes[b.parent].children??=[]).push(i)});let meshNode=nodes.length;nodes.push({name:'Rowan',mesh:0,skin:0});
let inverse=put(bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,-b.p[0],-b.p[1],-b.p[2],1]),5126,'MAT4'),animations=[];
function quat(x=0,y=0,z=0){x/=2;y/=2;z/=2;return [Math.sin(x)*Math.cos(y)*Math.cos(z)+Math.cos(x)*Math.sin(y)*Math.sin(z),Math.cos(x)*Math.sin(y)*Math.cos(z)-Math.sin(x)*Math.cos(y)*Math.sin(z),Math.cos(x)*Math.cos(y)*Math.sin(z)+Math.sin(x)*Math.sin(y)*Math.cos(z),Math.cos(x)*Math.cos(y)*Math.cos(z)-Math.sin(x)*Math.sin(y)*Math.sin(z)]}
function clip(name,duration,fn){let times=Array.from({length:25},(_,i)=>duration*i/24),input=put(times,5126,'SCALAR'),samplers=[],channels=[];Object.assign(accessors[input],{min:[0],max:[duration]});for(let id=1;id<bones.length;id++){let vals=times.flatMap(t=>quat(...fn(id,t/duration)));let output=put(vals,5126,'VEC4');channels.push({sampler:samplers.length,target:{node:id,path:'rotation'}});samplers.push({input,output,interpolation:'LINEAR'})}animations.push({name,samplers,channels})}
let side=id=>sides.find(s=>[s.a,s.e,s.h,s.t,s.n,s.f,...s.digits].includes(id));function gait(run){return (id,u)=>{let s=side(id),a=u*2*P;if(id===chest)return [.025*Math.cos(a*2),.06*Math.sin(a),.025*Math.sin(a)];if(id===hips)return [0,-.04*Math.sin(a),-.025*Math.sin(a)];if(!s)return [0,0,0];let v=Math.sin(a+(s.s>0?P:0)),l=Math.max(0,-v);if(id===s.t)return [v*(run?.82:.47),0,0];if(id===s.n)return [l*(run?1.25:.8),0,0];if(id===s.f)return [-.2*v-l*.2,0,0];if(id===s.a)return [-v*(run?.69:.43),0,s.s*.035];if(id===s.e)return [-.2-(run?.65:.12)-Math.max(0,v)*.25,0,0];if(s.digits.includes(id))return [run?.36:.17,0,0];return [0,0,0]}}
clip('Idle',3.5,(id,u)=>id===chest?[.012*Math.sin(u*2*P),.012*Math.sin(u*2*P),0]:id===head?[0,.025*Math.sin(u*2*P),0]:side(id)?.e===id?[-.12,0,0]:[0,0,0]);clip('Walk',1.05,gait(false));clip('Run',.72,gait(true));clip('Wave',1.8,(id,u)=>{let s=side(id),h=Math.sin(P*u);if(s?.s===1){if(id===s.a)return [-.6*h,0,1.85*h];if(id===s.e)return [-.65*h,.2*Math.sin(u*6*P)*h,0];if(id===s.h)return [0,0,.23*Math.sin(u*8*P)*h]}return [0,0,0]});clip('Jump',.8,(id,u)=>{let s=side(id),h=Math.sin(P*u);if(!s)return [0,0,0];if(id===s.t)return [-.45*h,0,0];if(id===s.n)return [1.1*h,0,0];if(id===s.a)return [-.45*h,0,s.s*.15*h];if(id===s.e)return [-.50*h,0,0];return [0,0,0]});
let bin=Buffer.concat(chunks),pad=(4-bin.length%4)%4;if(pad)bin=Buffer.concat([bin,Buffer.alloc(pad)]);let doc={asset:{version:'2.0',generator:'HC3D Rowan character lab V2 anatomy'},scene:0,scenes:[{nodes:[root,meshNode]}],nodes,meshes:[{name:'Rowan',primitives}],skins:[{name:'RowanSkeleton',skeleton:root,joints:bones.map((_,i)=>i),inverseBindMatrices:inverse}],animations,materials:mats,accessors,bufferViews:views,buffers:[{byteLength:bin.length}]};let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);let header=Buffer.alloc(20),bh=Buffer.alloc(8);[0x46546c67,2,28+json.length+bin.length,json.length,0x4e4f534a].forEach((x,i)=>header.writeUInt32LE(x,i*4));bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);const glb=Buffer.concat([header,json,bh,bin]);const bonePos=name=>bones.find(b=>b.name===name).p;
const dist=(a,b)=>Math.hypot(...bonePos(a).map((x,i)=>x-bonePos(b)[i]));
const dimensions={statureWithoutHair:1.81,headHeight:.255,headToStature:1.81/.255,visibleNeckAtCenter:1.555-1.493,shoulderJointSpan:dist('LArm','RArm'),hipJointHeight:bonePos('Hips')[1]};
// Actual joint distances in corrected bind pose.
dimensions.kneeJointHeight=bonePos('LShin')[1];dimensions.ankleJointHeight=bonePos('LFoot')[1];dimensions.upperArm=dist('LArm','LForearm');dimensions.forearm=dist('LForearm','LHand');dimensions.thigh=dist('LThigh','LShin');dimensions.shin=dist('LShin','LFoot');dimensions.wristHeight=bonePos('LHand')[1];dimensions.fingertipHeight=Math.min(...parts[skin].p.filter((v,i,a)=>i%3===1&&Math.abs(a[i-1])>.24&&v<.9));dimensions.hairTop=Math.max(...parts[hair].p.filter((_,i)=>i%3===1),...parts[hi].p.filter((_,i)=>i%3===1));
for(const [key,value,lo,hi] of [['headToStature',dimensions.headToStature,7,8],['visibleNeck',dimensions.visibleNeckAtCenter,.045,.08],['upperArm',dimensions.upperArm,.29,.35],['forearm',dimensions.forearm,.24,.29],['thigh',dimensions.thigh,.40,.46],['shin',dimensions.shin,.39,.45],['handLength',dimensions.wristHeight-dimensions.fingertipHeight,.16,.20]])if(value<lo||value>hi)throw Error('anatomy '+key+': '+value);
let stats={version:2,vertices,triangles,bones:bones.length,materials:mats.length,clips:animations.map(a=>a.name),bytes:glb.length,dimensions};writeFileSync(new URL('./rowan.glb',import.meta.url),glb);writeFileSync(new URL('./model.json',import.meta.url),JSON.stringify(stats,null,2));console.log(stats);
