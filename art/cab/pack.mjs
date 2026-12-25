// out/NAME.bin and out/NAME.json (from dump.py) become assets/models/v-NAME.glb. node art/cab/pack.mjs cab
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/models/', import.meta.url).pathname;
for (const file of process.argv.slice(2)) {
  const bin = fs.readFileSync(`${OUT}${file}.bin`), meta = JSON.parse(fs.readFileSync(`${OUT}${file}.json`)), doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
  for (const [name, { v, f, at, ...extra }] of Object.entries(meta)) {
    let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
    const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('TEXCOORD_1', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)).setExtras(extra));
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 16 })); const b = await io.writeBinary(doc); fs.writeFileSync(`${TO}v-${file}.glb`, b); console.log(`v-${file}.glb`, b.length >> 10, 'KB', Object.values(meta).reduce((n, m) => n + m.f, 0), 'triangles');
}
