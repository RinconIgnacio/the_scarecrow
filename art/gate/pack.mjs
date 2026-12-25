// out/gate.bin (from build.py) becomes assets/models/k-gate.glb, the pictures of wood.py, words.py and iron.py become assets/tex/k-gate*.webp. node art/gate/pack.mjs
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'gate.bin'), meta = JSON.parse(fs.readFileSync(OUT + 'gate.json'));
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(); let sum = 0;
for (const [name, { v, f, at }] of Object.entries(meta)) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('TEXCOORD_1', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 16 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/k-gate.glb', b); console.log('k-gate.glb', b.length >> 10, 'KB', Object.values(meta).reduce((n, m) => n + m.f, 0), 'triangles');
for (const [from, name, size, quality] of [['wood', 'k-gate', 1024, 58], ['wood_n', 'k-gate_n', 1024, 41], ['words', 'k-gate-words_r', 1024, 33], ['iron', 'k-gate-iron', 512, 76], ['iron_r', 'k-gate-iron_r', 512, 52]]) { const i = await sharp(OUT + from + '.png').resize(size, size).webp({ quality, smartSubsample: true, effort: 6 }).toFile(TO + `tex/${name}.webp`); sum += i.size; console.log(name, i.width, i.height, i.size >> 10, 'KB'); }
console.log('pictures', sum >> 10, 'KB');
