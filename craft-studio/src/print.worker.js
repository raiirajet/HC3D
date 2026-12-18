import {printReport} from './print.js';
self.onmessage=e=>{try{self.postMessage({result:printReport(e.data.vertices,e.data.bed,e.data.options)})}catch(err){self.postMessage({error:err.message})}};
