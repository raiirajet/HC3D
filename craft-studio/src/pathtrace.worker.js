import {renderTrace} from './pathtrace.js';
self.onmessage=e=>{try{renderTrace(e.data,(pixels,sample)=>self.postMessage({pixels,sample},[pixels.buffer]));self.postMessage({done:true})}catch(err){self.postMessage({error:err.message})}};
