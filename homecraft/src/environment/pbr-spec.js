// HC3D original procedural PBR library, version 16. No external assets.
export const PBR_VERSION=16;
export const MATERIALS=Object.freeze({
 cloth:{label:'Stoff',color:0xb8aca0,roughness:.87,metallic:0,normal:.36,wet:.80},
 leather:{label:'Leder',color:0x77553c,roughness:.66,metallic:0,normal:.44,wet:.62},
 rubber:{label:'Gummi',color:0x34373b,roughness:.88,metallic:0,normal:.28,wet:.65},
 skin:{label:'Haut',color:0xc68c65,roughness:.70,metallic:0,normal:.12,wet:.85},
 hair:{label:'Haar',color:0x4a3429,roughness:.68,metallic:0,normal:.26,wet:.76},
 paintedMetal:{label:'Lackiertes Metall',color:0x536c82,roughness:.27,metallic:.22,normal:.07,wet:.83,clearcoat:.72},
 concrete:{label:'Beton',color:0xb4b1a9,roughness:.89,metallic:0,normal:.48,wet:.51},
 stone:{label:'Stein',color:0xada295,roughness:.81,metallic:0,normal:.64,wet:.48},
 wood:{label:'Holz',color:0xa17b52,roughness:.71,metallic:0,normal:.39,wet:.58},
 roof:{label:'Dachziegel',color:0xa0644b,roughness:.80,metallic:0,normal:.55,wet:.50},
 plaster:{label:'Putz',color:0xe3dfd5,roughness:.94,metallic:0,normal:.28,wet:.65},
 glass:{label:'Glas',color:0x9bb8cc,roughness:.14,metallic:0,normal:.015,wet:.80},
 asphalt:{label:'Asphalt',color:0x65696d,roughness:.91,metallic:0,normal:.49,wet:.39},
 earth:{label:'Erde',color:0x80654a,roughness:.95,metallic:0,normal:.61,wet:.57},
 grass:{label:'Gras',color:0x789754,roughness:.94,metallic:0,normal:.40,wet:.67}
});
export const MATERIAL_PROFILES=Object.freeze({low:{size:64,detail:false,anisotropy:1},medium:{size:128,detail:true,anisotropy:2},high:{size:256,detail:true,anisotropy:4},ultra:{size:256,detail:true,anisotropy:8}});
export const profileKey=q=>q==='standard'?'medium':Object.hasOwn(MATERIAL_PROFILES,q)?q:'medium';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>x*x*(3-2*x),TAU=2*Math.PI;
const hash=(x,y,seed)=>{let h=Math.imul(x+seed,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
export function periodicNoise(u,v,n,seed=17,m=n){let x=u*n,y=v*m,i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y)),wrap=(x,k)=>((x%k)+k)%k,h=(x,y)=>hash(wrap(x,n),wrap(y,m),seed);return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)}
export function pbrSample(kind,u,v){
 const d=MATERIALS[kind];if(!d)throw Error('Unknown V16 material '+kind);
 u=fract(u);v=fract(v);const a=periodicNoise(u,v,4,19),b=periodicNoise(u,v,16,31),c=periodicNoise(u,v,64,51),grain=periodicNoise(u,v,128,81),n=.5*a+.3*b+.2*c;let h=.5+.22*(n-.5),shade=1+.13*(n-.5),rough=d.roughness+.10*(c-.5),ao=1;
 const wave=(x,y)=>Math.sin(TAU*(u*x+v*y));
 if(kind==='cloth'){const weave=wave(48,0)*wave(0,48);h=.5+.10*weave+.12*(c-.5);shade=.92+.055*weave+.08*n}
 if(kind==='leather'){h=.5+.28*(c-.5)+.10*(grain-.5);shade=.91+.09*n-.035*(1-c)}
 if(kind==='rubber'){h=.5+.16*(grain-.5)+.05*wave(16,16);shade=.94+.04*b}
 if(kind==='skin'){h=.5+.075*(grain-.5)+.04*(c-.5);shade=.97+.025*n}
 if(kind==='hair'){const strand=Math.sin(TAU*(u*56+.22*wave(0,3)));h=.5+.10*strand+.05*(c-.5);shade=.92+.04*strand+.05*b}
 if(kind==='paintedMetal'){h=.5+.015*(grain-.5);shade=.985+.01*n;rough=d.roughness+.018*(c-.5)}
 if(kind==='concrete'){h=.5+.23*(c-.5)+.13*(grain-.5);shade=.85+.18*n;ao=.91+.09*c}
 if(kind==='stone'||kind==='roof'){const rows=kind==='roof'?8:6,cols=kind==='roof'?10:6,row=Math.floor(v*rows),x=fract(u*cols+(row%2)*.5),y=fract(v*rows),edge=Math.min(x,1-x,y,1-y),seam=smooth(clamp(edge/.045));h=.24+.39*seam+.08*(c-.5);shade=.65+.28*seam+.07*b;ao=.67+.33*seam;rough+=.06*(1-seam)}
 if(kind==='wood'){const bend=.25*wave(0,2)+.3*periodicNoise(u,v,6,29,3),fiber=Math.sin(TAU*(u*34+bend)),fine=periodicNoise(u,v,96,61,5);h=.5+.095*fiber+.16*(fine-.5);shade=.90+.06*fiber+.07*fine+.04*a}
 if(kind==='plaster'){h=.5+.10*(c-.5)+.07*(grain-.5);shade=.95+.06*n}
 if(kind==='glass'){h=.5;shade=.995;rough=.14;ao=1}
 if(kind==='asphalt'){h=.5+.28*(grain-.5)+.15*(c-.5);shade=.82+.16*n+.035*(grain-.5);ao=.90+.10*c}
 if(kind==='earth'){h=.5+.31*(b-.5)+.23*(c-.5);shade=.76+.23*n;ao=.83+.17*c}
 if(kind==='grass'){h=.48+.25*(b-.5)+.23*(grain-.5);shade=.82+.18*n;ao=.88+.12*c}
 return {height:clamp(h),shade:clamp(shade,.45,1),roughness:clamp(rough,.06,1),metallic:d.metallic,ao:clamp(ao,.5,1)};
}
export function createMapBytes(kind,size){
 if(![64,128,256,512].includes(size))throw RangeError('V16 texture size');
 const h=new Float32Array(size*size),base=new Uint8Array(size*size*4),normal=new Uint8Array(base.length),orm=new Uint8Array(base.length),at=(x,y)=>((y+size)%size)*size+(x+size)%size,byte=x=>Math.round(clamp(x)*255);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const p=pbrSample(kind,x/size,y/size),i=at(x,y),k=i*4;h[i]=p.height;const shade=byte(p.shade);base.set([shade,shade,shade,255],k);orm.set([byte(p.ao),byte(p.roughness),byte(p.metallic),255],k)}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=(h[at(x-1,y)]-h[at(x+1,y)])*2,dy=(h[at(x,y-1)]-h[at(x,y+1)])*2,len=Math.hypot(dx,dy,1);normal.set([byte(.5+.5*dx/len),byte(.5+.5*dy/len),byte(.5+.5/len),255],at(x,y)*4)}
 return {base,normal,orm};
}
