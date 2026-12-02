export const QUATERNIUS_STYLES=Object.freeze(['quaternius-male','quaternius-female']);
export const isQuaternius=style=>QUATERNIUS_STYLES.includes(style);
export const requiredQuaterniusClips=Object.freeze(['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Jump_Start','Jump_Loop','Jump_Land','Driving_Loop','Sitting_Idle_Loop','Idle_Talking_Loop','Interact']);
export function quaterniusClip({moving=false,run=false,jump=0,jumpPhase,driving=false,pose='idle',speaking=false,greeting=false}={}){
 if(driving)return 'Driving_Loop';
 if(jump>0){const phase=Number.isFinite(jumpPhase)?jumpPhase:.5;return phase<.2?'Jump_Start':phase>.8?'Jump_Land':'Jump_Loop'}
 if(pose==='sit')return speaking?'Sitting_Talking_Loop':'Sitting_Idle_Loop';
 if(pose==='sleep')return 'Idle_Loop';
 if(pose==='use'||greeting)return 'Interact';
 if(speaking)return 'Idle_Talking_Loop';
 return moving?(run?'Sprint_Loop':'Walk_Loop'):'Idle_Loop';
}
export function checkQuaterniusBytes(bytes,style){
 if(!isQuaternius(style))throw Error('Unbekannte Quaternius-Figur');
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<24||bytes.byteLength>25*1024*1024)throw Error('GLB muss zwischen 24 Byte und 25 MB gross sein.');
 const v=new DataView(bytes),n=v.getUint32(12,true);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.byteLength||v.getUint32(16,true)!==0x4e4f534a||n>bytes.byteLength-20)throw Error('Ungültige GLB-Datei.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
 if(j.buffers?.length!==1||j.buffers.some(b=>b.uri)||j.images?.some(i=>i.uri||i.bufferView===undefined)||!j.skins?.some(s=>s.joints?.length===65)||!j.nodes?.some(n=>style==='quaternius-male'?/superhero_male/i.test(n.name):/superhero_female/i.test(n.name))||requiredQuaterniusClips.some(name=>!j.animations?.some(a=>a.name===name)))throw Error('Bitte die passende, für HomeCraft vorbereitete GLB-Datei verwenden.');
 return j;
}
