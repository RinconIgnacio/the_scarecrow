// Run from the repository root with meshoptimizer 0.25.0 available to Node.
// Only rebuild the topology of the Hide surface. The face stays untouched.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {MeshoptSimplifier}=require('meshoptimizer');
const data=fs.readFileSync('assets/creeper.glb');
const size=data.readUInt32LE(12);
const root=JSON.parse(data.subarray(20,size+20));
const body=root.meshes[0].primitives.find(p=>root.materials[p.material].name==='Hide');
function read(id,Type,component){
 const part=root.accessors[id],view=root.bufferViews[part.bufferView];
 assert.equal(part.componentType,component);
 assert(!view.byteStride&&!part.sparse);
 const start=data.byteOffset+28+size+(view.byteOffset||0)+(part.byteOffset||0);
 return new Type(data.buffer,start,part.count*(part.type==='VEC3'?3:1));
}
MeshoptSimplifier.ready.then(()=>{
 const positions=read(body.attributes.POSITION,Float32Array,5126);
 const source=read(body.indices,Uint32Array,5125);
 const [indices,error]=MeshoptSimplifier.simplify(source,positions,3,24000*3,.004,['Prune']);
 assert(error<=.004&&indices.length>0&&indices.length<source.length);
 fs.writeFileSync('assets/creeper-lod.bin',Buffer.from(indices.buffer,indices.byteOffset,indices.byteLength));
 console.log(source.length/3,'triangles reduced to',indices.length/3);
});
