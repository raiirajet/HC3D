import {Capacitor} from '@capacitor/core';
import {Filesystem,Directory} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
export function pdfBase64(bytes:Uint8Array){let data='';for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(data)}
export async function deliverPdf(bytes:Uint8Array){
 if(bytes.length<5||new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-')throw Error('Ungültige PDF-Datei');
 const name='homecraft-grundriss.pdf';
 if(Capacitor.isNativePlatform()){
  const path='homecraft-'+Date.now()+'/'+name;
  const file=await Filesystem.writeFile({path,data:pdfBase64(bytes),directory:Directory.Cache,recursive:true});
  const share=await Share.canShare();if(!share.value)throw Error('Auf diesem Gerät ist kein Teilen-Dialog verfügbar.');
  await Share.share({title:'HomeCraft Grundriss',files:[file.uri],dialogTitle:'PDF speichern oder teilen'});return
 }
 const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
