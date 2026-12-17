import {booleanMesh} from './cad.js';
self.onmessage=({data})=>{try{self.postMessage({result:booleanMesh(data.a,data.b,data.op)})}catch(e){self.postMessage({error:e.message})}};
