// out/farm.bin (from build.py) becomes assets/models/v-farm.glb, the pictures of paint.py and atlas.py become assets/tex/v-farm*.webp. node art/farm/pack.mjs
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = process.env.TO ?? new URL('../../assets/', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'farm.bin'), meta = JSON.parse(fs.readFileSync(OUT + 'farm.json')), all = !process.argv.includes('model');
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(); let sum = 0;
for (const [name, { v, f, at }] of Object.entries(meta)) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('TEXCOORD_1', acc('VEC2', take(Uint8Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 15 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/v-farm.glb', b); console.log('v-farm.glb', b.length >> 10, 'KB', Object.values(meta).reduce((n, m) => n + m.f, 0), 'triangles');
if (all) for (const [from, name, w, h, quality] of [['atlas', 'v-farm', 1024, 1024, 72], ['paint_r', 'v-farm-paint_r', 1024, 1024, 58], ['paper_r', 'v-farm-paper_r', 1024, 1024, 66], ['lace_r', 'v-farm-lace_r', 512, 1536, 60], ['fold_n', 'v-farm-fold_n', 1024, 1024, 84]]) { const i = await sharp(OUT + from + '.png').resize(w, h).webp({ quality, smartSubsample: true, effort: 6 }).toFile(TO + `tex/${name}.webp`); sum += i.size; console.log(name, i.width, i.height, i.size >> 10, 'KB'); }
if (all) console.log('pictures', sum >> 10, 'KB');
