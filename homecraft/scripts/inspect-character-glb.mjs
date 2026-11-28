// Technical acceptance gate for locally bundled, uncompressed glTF 2.0 characters.
// Deliberately not a replacement for artistic review or the Khronos validator.
import {createHash} from 'node:crypto';
const assert=(ok,msg)=>{if(!ok)throw new Error('GLB: '+msg)};
const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const bytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
const methods={5120:'readInt8',5121:'readUInt8',5122:'readInt16LE',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'};
export function inspectCharacterGLB(b){
 assert(Buffer.isBuffer(b)&&b.length>=28,'truncated header');
 assert(b.readUInt32LE(0)===0x46546c67&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length,'invalid header');
 const n=b.readUInt32LE(12), off=20+n;
 assert(n%4===0&&off+8<=b.length&&b.readUInt32LE(16)===0x4e4f534a,'invalid JSON chunk');
 const j=JSON.parse(b.subarray(20,off).toString('utf8'));
 const size=b.readUInt32LE(off),start=off+8;
 assert(size%4===0&&b.readUInt32LE(off+4)===0x004e4942&&start+size===b.length,'invalid BIN chunk');
 assert(j.asset?.version==='2.0'&&j.buffers?.length===1&&!j.buffers[0].uri&&j.buffers[0].byteLength<=size,'expected embedded glTF 2.0 buffer');
 const views=j.bufferViews??[],acc=j.accessors??[];
 for(const [i,v] of views.entries()){
   const o=v.byteOffset??0;
   assert(v.buffer===0&&Number.isSafeInteger(o)&&o>=0&&Number.isSafeInteger(v.byteLength)&&v.byteLength>=0&&o+v.byteLength<=j.buffers[0].byteLength,'bufferView '+i+' out of range');
 }
 function accessor(id,type,components){
   const a=acc[id],v=views[a?.bufferView];
   assert(a&&v&&!a.sparse&&a.type===type&&components.includes(a.componentType),'unsupported accessor '+id+' ('+type+')');
   const unit=bytes[a.componentType], w=width[a.type], stride=v.byteStride??unit*w, offset=a.byteOffset??0;
   assert(Number.isSafeInteger(a.count)&&a.count>0&&Number.isSafeInteger(offset)&&offset>=0&&offset%unit===0&&Number.isSafeInteger(stride)&&stride>=unit*w&&stride%unit===0&&offset+(a.count-1)*stride+unit*w<=v.byteLength,'accessor '+id+' out of range');
   const base=start+(v.byteOffset??0)+offset;
   return {a,get:(i,k=0)=>b[methods[a.componentType]](base+i*stride+k*unit)};
 }
 function normalized(a,v){
   return a.componentType===5126?v:a.componentType===5121?v/255:v/65535;
 }
 const skins=j.skins??[],nodes=j.nodes??[];
 assert(skins.length===1&&skins[0].joints?.length>0,'expected one skeleton');
 const joints=skins[0].joints;
 assert(new Set(joints).size===joints.length&&joints.every(k=>Number.isInteger(k)&&nodes[k]),'invalid joint references');
 const ib=accessor(skins[0].inverseBindMatrices,'MAT4',[5126]);
 assert(ib.a.count===joints.length,'inverse bind count');
 for(let i=0;i<ib.a.count;i++)for(let k=0;k<16;k++)assert(Number.isFinite(ib.get(i,k)),'nonfinite inverse bind matrix');
 let vertices=0,triangles=0,primitiveCount=0,degenerate=0;
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 const activeMeshes=new Set(nodes.filter(n=>n.skin===0&&Number.isInteger(n.mesh)).map(n=>n.mesh));
 assert(activeMeshes.size>0,'no mesh bound to skeleton');
 for(const id of activeMeshes){
   const mesh=j.meshes?.[id]; assert(mesh?.primitives?.length,'missing mesh');
   for(const p of mesh.primitives){
     assert((p.mode??4)===4,'expected triangles');
     assert(j.materials?.[p.material],'invalid material');
     const at=p.attributes??{},pos=accessor(at.POSITION,'VEC3',[5126]),norm=accessor(at.NORMAL,'VEC3',[5126]),uv=accessor(at.TEXCOORD_0,'VEC2',[5126,5121,5123]),joint=accessor(at.JOINTS_0,'VEC4',[5121,5123]),weight=accessor(at.WEIGHTS_0,'VEC4',[5126,5121,5123]),indices=accessor(p.indices,'SCALAR',[5121,5123,5125]);
     const count=pos.a.count; assert([norm,uv,joint,weight].every(x=>x.a.count===count),'attribute count mismatch');
     assert(!at.JOINTS_1&&!at.WEIGHTS_1&&at.JOINTS_1===undefined&&at.WEIGHTS_1===undefined,'more than four influences');
     assert(weight.a.componentType===5126||weight.a.normalized===true,'integer weights must be normalized');
     for(let i=0;i<count;i++){
       for(let k=0;k<3;k++){const v=pos.get(i,k);assert(Number.isFinite(v)&&Number.isFinite(norm.get(i,k)),'nonfinite vertex');min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v)}
       for(let k=0;k<2;k++)assert(Number.isFinite(uv.get(i,k)),'nonfinite UV');
       let sum=0;for(let k=0;k<4;k++){const w=normalized(weight.a,weight.get(i,k));assert(Number.isFinite(w)&&w>=0&&w<=1,'invalid weight');assert(joint.get(i,k)<joints.length,'joint index out of range');sum+=w}
       assert(Math.abs(sum-1)<=0.005,'weights not normalized');
     }
     assert(indices.a.count%3===0,'incomplete triangle');
     for(let i=0;i<indices.a.count;i+=3){const a=indices.get(i),c=indices.get(i+1),d=indices.get(i+2);assert(a<count&&c<count&&d<count,'vertex index out of range');if(a===c||a===d||c===d)degenerate++}
     for(const t of p.targets??[]){for(const [semantic,idx] of Object.entries(t)){
       const a=acc[idx];assert(a?.type==='VEC3'&&a.componentType===5126&&a.count===count,'morph count mismatch: '+semantic);
       // glTF sparse morphs may omit the base buffer entirely (implicit zero).
       if(a.bufferView!==undefined){
         const v=views[a.bufferView],o=a.byteOffset??0,stride=v?.byteStride??12;
         assert(v&&Number.isSafeInteger(o)&&o>=0&&o%4===0&&Number.isSafeInteger(stride)&&stride>=12&&stride%4===0&&o+(count-1)*stride+12<=v.byteLength,'morph base out of range');
         for(let i=0;i<count;i++)for(let k=0;k<3;k++)assert(Number.isFinite(b.readFloatLE(start+(v.byteOffset??0)+o+i*stride+k*4)),'nonfinite morph');
       }
       if(a.sparse){
         const sp=a.sparse,iv=views[sp.indices?.bufferView],vv=views[sp.values?.bufferView],ct=sp.indices?.componentType,unit=bytes[ct],io=sp.indices?.byteOffset??0,vo=sp.values?.byteOffset??0;
         assert(iv&&vv&&[5121,5123,5125].includes(ct)&&Number.isSafeInteger(sp.count)&&sp.count>0&&sp.count<=count,'invalid sparse morph');
         assert(Number.isSafeInteger(io)&&io>=0&&io%unit===0&&io+sp.count*unit<=iv.byteLength&&Number.isSafeInteger(vo)&&vo>=0&&vo%4===0&&vo+sp.count*12<=vv.byteLength,'sparse morph out of range');
         let prev=-1;
         for(let i=0;i<sp.count;i++){
           const k=b[methods[ct]](start+(iv.byteOffset??0)+io+i*unit);
           assert(k>prev&&k<count,'sparse morph index out of range or unordered');prev=k;
           for(let c=0;c<3;c++)assert(Number.isFinite(b.readFloatLE(start+(vv.byteOffset??0)+vo+i*12+c*4)),'nonfinite sparse morph');
         }
       }
     }}
     vertices+=count;triangles+=indices.a.count/3;primitiveCount++;
   }
 }
 const clips=(j.animations??[]).map(a=>a.name);
 for(const name of ['Idle','Walk','Run','Wave','Jump','Sit','Interact','Sleep'])assert(clips.includes(name),'missing clip '+name);
 for(const a of j.animations??[]){
   for(const s of a.samplers??[]){
     const t=accessor(s.input,'SCALAR',[5126]);let prev=-Infinity;
     for(let i=0;i<t.a.count;i++){const x=t.get(i);assert(Number.isFinite(x)&&x>=0&&x>prev,'invalid animation times');prev=x}
   }
   for(const c of a.channels??[])assert(a.samplers?.[c.sampler]&&nodes[c.target?.node],'invalid animation channel');
 }
 for(const im of j.images??[]){assert(!im.uri&&views[im.bufferView]&&im.mimeType,'texture must be embedded')}
 for(const t of j.textures??[])assert(j.images?.[t.source],'invalid texture source');
 const height=max[1]-min[1];assert(height>=1.65&&height<=2.05,'unexpected character height '+height);
 return {sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length,vertices,triangles,primitiveCount,bones:joints.length,materials:j.materials?.length??0,textures:j.images?.length??0,clips,bounds:{min,max,height},repeatedIndexTriangles:degenerate};
}
