import {planarBRep} from './brep.js';
import {sectionMesh} from './section.js';import {measureBody} from './measurement.js';import {bevelMultiple,topology} from './topology.js';
self.onmessage=e=>{try{const d=e.data,result=d.op==='brep'?planarBRep(d.vertices):d.op==='section'?sectionMesh(d.vertices,d.normal,d.offset,{split:d.split}):d.op==='measure'?measureBody(d.vertices):d.op==='bevel'?bevelMultiple(topology(d.vertices),d.indices,d.radius,d.segments):null;if(!result)throw Error('Unbekanntes Präzisionswerkzeug');self.postMessage({result})}catch(err){self.postMessage({error:err.message})}};
