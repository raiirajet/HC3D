import {autoUnwrap} from './uv-editor.js';
self.onmessage=e=>{try{self.postMessage({result:autoUnwrap(e.data)})}catch(err){self.postMessage({error:err.message})}};
