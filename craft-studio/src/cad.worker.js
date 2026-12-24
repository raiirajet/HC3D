import {booleanMesh,booleanBatch} from './cad.js';
self.onmessage=({data})=>{try{self.postMessage({result:data.bodies?booleanBatch(data.bodies,data.op):booleanMesh(data.a,data.b,data.op)})}catch(e){self.postMessage({error:e.message})}};
