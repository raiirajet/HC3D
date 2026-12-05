// RC187–190: bounded resource usage and recovery policy.
import {isVault} from './vault.js';
export const RECOVERY_LIMIT=8*1024*1024;
export function sameStorageMode(a,b){
 if(Array.isArray(a)&&Array.isArray(b))return true;
 return isVault(a)&&isVault(b)&&a.salt.every((v,i)=>v===b.salt[i]);
}
export function checkpointPayload(previous,next,revision,now=Date.now()){
 if(!Number.isSafeInteger(revision)||revision<0||!sameStorageMode(previous,next))return null;
 let bytes;try{bytes=isVault(previous)?previous.cipher.byteLength+64:JSON.stringify(previous).length*2}catch{return null}
 if(bytes>RECOVERY_LIMIT)return null;
 return {format:'homecraft-recovery-v1',revision,savedAt:now,payload:previous};
}
export function recoveryPayload(record,current){if(record?.format!=='homecraft-recovery-v1'||!Number.isSafeInteger(record.revision)||record.revision<0||!Number.isFinite(record.savedAt)||!sameStorageMode(record.payload,current))return null;return record.payload}
export function renderPixelRatio(width,height,requested,maxPixels=3200000){if(![width,height,requested,maxPixels].every(Number.isFinite)||width<=0||height<=0||requested<=0||maxPixels<=0)return 1;return Math.min(requested,Math.max(.5,Math.sqrt(maxPixels/(width*height))))}
export function previewKey(level,originals,candidates,color,transform){return JSON.stringify([level,color,transform,originals.map(o=>[o.id,o.width,o.depth,o.height,!!o.mirrorX,!!o.mirrorY]),candidates.map(o=>[o.id,o.x,o.y,o.width,o.depth,o.height,o.rotation,o.elevation||0])])}
export function trimHistory(list,{limit=100,bytes=24*1024*1024}={}){while(list.length>limit)list.shift();let size=0;for(let i=list.length-1;i>=0;i--){try{size+=JSON.stringify(list[i]).length*2}catch{size=Infinity}if(size>bytes){if(i===list.length-1)list.splice(0,i);else list.splice(0,i+1);break}}return list}
