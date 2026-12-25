// out/flat.bin (from build.py) becomes assets/models/b-flat.glb, the pictures of paint.py become assets/tex/b-*.webp. node art/flat/pack.mjs [model]    node art/flat/pack.mjs map: the measures of src/home-map.js for Blender
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import { io } from '../../tools/pack.mjs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/', import.meta.url).pathname, what = process.argv[2];
if (what === 'map') { const { HALL, BEDROOM, FRONT, PASS, WINDOW, ROBE, WALL, HIGH, STREET } = await import('../../src/home-map.js'); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + 'map.json', JSON.stringify({ HALL, BEDROOM, FRONT, PASS, WINDOW, ROBE, WALL, HIGH, STREET })); process.exit(); }
const bin = fs.readFileSync(OUT + 'flat.bin'), meta = JSON.parse(fs.readFileSync(OUT + 'flat.json')), doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
for (const [name, { v, f, at }] of Object.entries(meta)) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('TEXCOORD_1', acc('VEC2', take(Uint8Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/b-flat.glb', b); console.log('b-flat.glb', b.length >> 10, 'KB', Object.values(meta).reduce((n, m) => n + m.f, 0), 'triangles');
if (what !== 'model') for (const [from, name, quality] of [['flat_n', 'b-flat_n', 90], ['flat_r', 'b-flat_r', 62], ['paper', 'b-paper', 66]]) { const i = await sharp(OUT + from + '.png').webp({ quality, smartSubsample: true, effort: 6 }).toFile(TO + `tex/${name}.webp`); console.log(name, i.width, i.height, i.size >> 10, 'KB'); }
