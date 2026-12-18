import {diagnose} from './mesh-diagnostics.js';
self.onmessage=e=>{try{self.postMessage({result:diagnose(e.data)})}catch(err){self.postMessage({error:err.message})}};
