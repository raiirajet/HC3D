import {autoUnwrap} from './uv-editor.js';
import {optimizeUV} from './uv-optimize.js';
self.onmessage=e=>{try{const d=e.data;self.postMessage({result:Array.isArray(d)?autoUnwrap(d):optimizeUV(d.vertices,d.uv,d.padding)})}catch(err){self.postMessage({error:err.message})}};
