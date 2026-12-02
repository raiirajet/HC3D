// Curated CC0 photographic surfaces. Source files are downloaded at build time, never at runtime.
export const photoMaterials=Object.freeze([
 {id:'photo-oak',asset:'oak_wood_planks',name:'Eiche Natur',pattern:'oak',color:'#b98e65',meters:1.2,aliases:['oak','wood-2']},
 {id:'photo-rustic',asset:'raw_wooden_floor_01',name:'Rustikale Holzdielen',pattern:'oak',color:'#a88f72',meters:2,aliases:[]},
 {id:'photo-herringbone',asset:'herringbone_parquet',name:'Fischgrätparkett',pattern:'herringbone',color:'#b4946f',meters:3.4,aliases:['herringbone-2']},
 {id:'photo-parquet',asset:'wood_floor',name:'Schmales Stabparkett',pattern:'oak',color:'#b48e6d',meters:1.7,aliases:[]},
 {id:'photo-dark',asset:'plank_flooring_04',name:'Dunkle Holzdielen',pattern:'wood',color:'#79604a',meters:2,aliases:['wood-4']},
 {id:'photo-country',asset:'wooden_floor_02',name:'Landhausdielen mit Astlöchern',pattern:'wood',color:'#bfa17b',meters:2,aliases:[]},
 {id:'photo-walnut',asset:'walnut_veneer_02',name:'Nussbaumfurnier',pattern:'walnut',color:'#85664c',meters:1,aliases:[]},
 {id:'photo-grass',asset:'grass_ground',name:'Wiese',pattern:'grass',color:'#749457',meters:2.4,aliases:['grass']},
 {id:'photo-gravel',asset:'gravel_floor_03',name:'Kies',pattern:'gravel',color:'#d2c7b4',meters:1.5,aliases:['gravel-1']},
 {id:'photo-concrete',asset:'concrete_floor_01',name:'Beton',pattern:'concrete',color:'#a3a5a3',meters:2,aliases:['concrete']},
 {id:'photo-marble',asset:'marble_tiles_02',name:'Marmorfliesen',pattern:'marble',color:'#e5e1db',meters:2,aliases:['marble']},
 {id:'photo-stone',asset:'stone_tiles',name:'Natursteinpflaster',pattern:'stone',color:'#a9a297',meters:2,aliases:['stone-1']},
 {id:'photo-paving',asset:'floor_pavement',name:'Pflasterplatten',pattern:'tile',color:'#bdb9ad',meters:2,aliases:[]},
 {id:'photo-ceramic',asset:'floor_tiles_08',name:'Keramikfliesen',pattern:'tile',color:'#c9ced0',meters:2,aliases:['tile']},
 {id:'photo-asphalt',asset:'asphalt_floor',name:'Asphalt',pattern:'concrete',color:'#595e62',meters:2,aliases:[]},
 {id:'photo-plaster',asset:'white_plaster_02',name:'Weisser Fassadenputz',pattern:'plaster',color:'#f5f3eb',meters:1,aliases:['plaster-1']},
 {id:'photo-roof',asset:'clay_roof_tiles_02',name:'Ton-Dachziegel',pattern:'brick',color:'#aa795a',meters:2,aliases:[]}
].map(Object.freeze));
const ids=new Map(photoMaterials.flatMap(x=>[x.id,...x.aliases].map(id=>[id,x])));
export const photoFor=id=>ids.get(id)||null;
export function photoForSurface(m){return m?.photoDisabled?null:photoFor(m?.id)}
export function photoPath(asset,channel='color',quality='standard'){return './materials/photo/'+asset+'/'+(quality==='high'?'2k':'1k')+'/'+channel+'.jpg'}
export const photoChannels=Object.freeze({color:'Diffuse',normal:'nor_gl',rough:'Rough'});
export const photoResolutions=Object.freeze(['1k','2k']);
