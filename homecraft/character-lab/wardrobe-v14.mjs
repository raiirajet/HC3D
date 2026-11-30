// Original modular wardrobe geometry. All modules share the existing 38-bone bind space.
export function addWardrobeV14({material,loft,ell,body,face,rigid,blend,folds,hips,chest,sides,setRegion}){
 const groups={},surfaces={cotton:[],canvas:[],sport:[],denim:[],leather:[],rubber:[],metal:[],knit:[]};
 function mat(group,slot,hex,type,rough=.85,metal=0){const m=material('V14 '+group+' '+slot,hex,rough,metal);(groups[group]??=[]).push(m);surfaces[type].push(m);return m}
 const configs={
 street:{top:0x426983,bottom:0x293b50,accent:0xd6d9df,cloth:'cotton',trouser:'denim',width:1.00,long:true},
 outdoor:{top:0x68714c,bottom:0x756b52,accent:0xb99b64,cloth:'canvas',trouser:'canvas',width:1.06,long:true},
 sport:{top:0x2c7b83,bottom:0x303945,accent:0xf1aa46,cloth:'sport',trouser:'sport',width:.94,long:false},
 work:{top:0x36536a,bottom:0x344353,accent:0xffb54c,cloth:'canvas',trouser:'canvas',width:1.04,long:true}
 };
 const torso=[[.91,.151,.100,0,0],[.95,.174,.109,0,0],[1.04,.171,.113,0,0],[1.16,.185,.118,0,0],[1.30,.204,.127,0,.005],[1.40,.212,.115,0,0],[1.46,.183,.095,0,0],[1.51,.081,.066,0,0]];
 const sleeves=s=>[[.943,.044,.040,s*.341,.014],[.99,.054,.048,s*.333,.013],[1.10,.065,.060,s*.311,.008],[1.17,.065,.060,s*.298,.008],[1.27,.079,.071,s*.272,0],[1.39,.075,.074,s*.239,0],[1.46,.061,.057,s*.224,0],[1.49,.039,.039,s*.207,0]];
 const legs=s=>[[.112,.073,.069,s*.117,.014],[.17,.081,.075,s*.116,.014],[.28,.086,.080,s*.115,.003],[.39,.088,.081,s*.113,.004],[.52,.089,.084,s*.113,.013],[.62,.102,.090,s*.109,.006],[.76,.107,.099,s*.105,0],[.88,.102,.100,s*.103,0],[.98,.086,.087,s*.101,0]];
 const size=(rows,n)=>rows.map(([y,x,z,cx,cz])=>[y,x*n,z*n,cx,cz]);
 const weights=({a,e,h,t,n,f})=>({aw:p=>p[1]>1.32?blend(chest,a,(1.48-p[1])/.16):p[1]>1.04?blend(a,e,(1.24-p[1])/.17):blend(e,h,(1-p[1])/.09),lw:p=>p[1]>.82?blend(hips,t,(.96-p[1])/.15):p[1]>.39?blend(t,n,(.61-p[1])/.20):blend(n,f,(.18-p[1])/.09),fw:p=>blend(f,n,(p[1]-.13)/.09)});
 for(const [id,c] of Object.entries(configs)){
  const top=mat(id,'top',c.top,c.cloth),bottom=mat(id,'pants',c.bottom,c.trouser),accent=mat(id,'trim',c.accent,c.cloth,.92),dark=mat(id,'seams',id==='work'?0x27333a:0x353d42,c.trouser,.96),hardware=mat(id,'hardware',0xa8afb2,'metal',.38,.65);
  setRegion('torso');loft(top,size(torso,c.width),body,36,3,folds);
  loft(accent,[[.93,.159*c.width,.107*c.width,0,0],[.949,.175*c.width,.112*c.width,0,0],[.963,.174*c.width,.112*c.width,0,0]],body,28,2);
  loft(accent,[[1.467,.098*c.width,.077*c.width,0,0],[1.493,.080*c.width,.067*c.width,0,0],[1.508,.074*c.width,.060*c.width,0,0]],body,28,2);
  loft(bottom,size([[.80,.115,.083,0,0],[.85,.17,.106,0,0],[.92,.176,.109,0,0],[.97,.161,.102,0,0]],c.width),rigid(hips),32,3,folds);
  loft(dark,[[.922,.175*c.width,.112*c.width,0,0],[.945,.176*c.width,.114*c.width,0,0],[.965,.166*c.width,.106*c.width,0,0]],rigid(hips),32,2);
  ell(hardware,[0,.944,.118*c.width],[.021,.012,.007],rigid(hips),16);
  for(const side of sides){
   const {s,a,e,h,t,n,f}=side,{aw,lw}=weights(side);setRegion('arm',s);
   const sl=c.long?sleeves(s):sleeves(s).slice(4);
   loft(top,size(sl,c.width),aw,30,3,folds);
   const cuffY=c.long?.945:1.27,cuffX=s*(c.long?.341:.272),cuffR=c.long?.046:.079;
   loft(accent,[[cuffY-.006,cuffR*c.width,(cuffR-.004)*c.width,cuffX,c.long?.014:0],[cuffY+.021,(cuffR+.006)*c.width,cuffR*c.width,cuffX,c.long?.014:0]],aw,24,2);
   setRegion('leg',s);loft(bottom,size(legs(s),c.width),lw,30,3,folds);
   loft(dark,[[.12,.074*c.width,.070*c.width,s*.117,.014],[.16,.082*c.width,.076*c.width,s*.116,.014]],lw,24,2);
   if(id==='outdoor'||id==='work'){
    loft(dark,[[.61,.033,.026,s*.178,.036],[.64,.043,.033,s*.181,.036],[.75,.044,.033,s*.184,.036],[.78,.034,.025,s*.178,.036]],lw,18,2);
    loft(accent,[[.745,.042,.006,s*.181,.069],[.767,.043,.007,s*.181,.070]],lw,18,2);
    loft(dark,[[.47,.033,.006,s*.115,.085*c.width],[.49,.044,.008,s*.115,.091*c.width],[.54,.046,.008,s*.115,.095*c.width],[.56,.035,.006,s*.115,.091*c.width]],lw,20,2);
   }else if(id==='sport'){
    loft(accent,[[.18,.005,.005,s*.187,.012],[.39,.005,.005,s*.192,.004],[.60,.006,.005,s*.200,.005],[.88,.006,.005,s*.196,0]],lw,10,2);
   }else{
    loft(dark,[[.70,.031,.005,s*.117,.093],[.75,.036,.006,s*.117,.099],[.79,.031,.005,s*.117,.102]],lw,16,2);
   }
   setRegion('torso');
   if(id==='outdoor'||id==='work'){
    loft(dark,[[1.17,.043,.008,s*.115,.120*c.width],[1.21,.055,.010,s*.115,.123*c.width],[1.27,.052,.010,s*.115,.130*c.width],[1.29,.043,.008,s*.115,.127*c.width]],body,20,2);
    loft(accent,[[1.268,.044,.005,s*.115,.141*c.width],[1.28,.044,.005,s*.115,.142*c.width]],body,16,2);
   }
   if(id==='work')loft(accent,[[1.31,.200,.006,0,.131],[1.34,.204,.006,0,.132]],body,28,2);
  }
  if(id==='outdoor'||id==='work'||id==='street'){loft(hardware,[[.98,.002,.002,0,.119*c.width],[1.17,.002,.002,0,.131*c.width],[1.40,.002,.002,0,.119*c.width]],body,10,2);ell(hardware,[.009,1.31,.137*c.width],[.005,.012,.005],body,14)}
 }
 for(const [id,hex,soleColor,high] of [['sneaker',0x6a7681,0xd6d7d2,false],['trail',0x70624d,0x303a33,true],['safety',0x34373d,0x20262b,true]]){
  const upper=mat('shoe-'+id,'upper',hex,'leather',id==='sneaker'?.68:.78),sole=mat('shoe-'+id,'sole',soleColor,'rubber',.95),lace=mat('shoe-'+id,'laces',id==='safety'?0xffb54c:0xc4b8a0,'cotton',.94),eyelet=mat('shoe-'+id,'eyelets',0x929ba0,'metal',.42,.7);
  for(const side of sides){
   const {s,f}=side,{fw}=weights(side);setRegion('leg',s);
   loft(sole,[[.008,.065,.140,s*.117,.065],[.019,.075,.147,s*.117,.065],[.043,.076,.149,s*.117,.064],[.055,.069,.139,s*.117,.064]],rigid(f),30,3);
   loft(upper,[[.047,.069,.140,s*.117,.064],[.071,.070,.132,s*.117,.061],[.098,.066,.109,s*.117,.049],[.132,.058,.073,s*.117,.023],...(high?[[.19,.060,.058,s*.117,.012],[.215,.058,.053,s*.117,.012]]:[[.155,.055,.056,s*.117,.015]])],fw,30,3);
   if(id==='safety')ell(upper,[s*.117,.080,.144],[.068,.035,.065],rigid(f),22);
   for(let j=0;j<5;j++){const y=.105+j*.013,z=.152-j*.016;ell(lace,[s*.117,y,z],[.029,.0028,.0045],fw,14);for(const k of [-1,1])ell(eyelet,[s*.117+k*.029,y,z],[.0038,.004,.0027],fw,10)}
   for(let j=0;j<5;j++)ell(sole,[s*.117,.021,-.035+j*.041],[.073,.007,.011],rigid(f),12);
  }
 }
 const jacket=mat('gear-jacket','outer',0x52614d,'canvas',.93),jtrim=mat('gear-jacket','trim',0x313d39,'knit',.96),jmetal=mat('gear-jacket','zipper',0xb1b7b9,'metal',.4,.7);
 setRegion('torso');loft(jacket,size(torso,1.15),body,38,4,folds);
 loft(jtrim,[[.927,.176,.115,0,0],[.948,.199,.132,0,0],[.974,.197,.130,0,0]],body,32,2);
 loft(jtrim,[[1.47,.103,.082,0,0],[1.50,.090,.075,0,0],[1.526,.080,.067,0,0]],body,32,2);
 loft(jmetal,[[.97,.003,.003,0,.139],[1.18,.003,.003,0,.144],[1.40,.003,.003,0,.137]],body,12,2);ell(jmetal,[.010,1.28,.152],[.006,.014,.005],body,14);
 for(const side of sides){const {s}=side,{aw}=weights(side);setRegion('arm',s);loft(jacket,size(sleeves(s),1.17),aw,32,4,folds);loft(jtrim,[[.939,.052,.047,s*.342,.014],[.963,.056,.050,s*.339,.014]],aw,22,2)}
 const bag=mat('gear-backpack','canvas',0x827455,'canvas',.96),strap=mat('gear-backpack','strap',0x49483c,'canvas',.93),bmetal=mat('gear-backpack','hardware',0x9ca5a5,'metal',.42,.65);
 setRegion('torso');const back=rigid(chest);
 loft(bag,[[.99,.106,.049,0,-.166],[1.04,.148,.081,0,-.183],[1.19,.162,.093,0,-.193],[1.34,.145,.082,0,-.183],[1.39,.102,.055,0,-.161]],back,32,3,folds);
 loft(bag,[[1.035,.108,.03,0,-.260],[1.085,.124,.041,0,-.277],[1.17,.117,.036,0,-.272],[1.20,.102,.023,0,-.261]],back,24,2);
 for(const {s} of sides){
  loft(strap,[[1.04,.015,.012,s*.132,.104],[1.19,.020,.012,s*.146,.147],[1.33,.021,.015,s*.136,.137],[1.43,.024,.019,s*.114,.090],[1.47,.021,.020,s*.106,.020]],back,16,2);
  ell(bmetal,[s*.144,1.18,.164],[.023,.015,.008],back,16);
 }
 const cap=mat('gear-cap','fabric',0x505a54,'canvas',.90),visor=mat('gear-cap','visor',0x303c3d,'canvas',.94);
 setRegion('face');loft(cap,[[1.717,.113,.109,0,-.014],[1.75,.118,.115,0,-.014],[1.80,.113,.110,0,-.016],[1.847,.084,.084,0,-.016],[1.876,.036,.039,0,-.014],[1.885,.003,.004,0,-.014]],face,48,4);
 loft(visor,[[1.720,.083,.067,0,.092],[1.727,.088,.071,0,.094],[1.732,.083,.067,0,.092]],face,32,2);
 setRegion('torso');return {groups,surfaces};
}
