import {collisionReport} from './collision.js';
import {printReport} from './print.js';
import {supportPillars} from './supports.js';
self.onmessage=e=>{try{self.postMessage({result:e.data.collision?collisionReport(e.data.vertices,e.data.others):e.data.support?supportPillars(e.data.vertices,e.data.options):printReport(e.data.vertices,e.data.bed,e.data.options)})}catch(err){self.postMessage({error:err.message})}};
