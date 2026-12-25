// The last step for the old man: out/don.glb becomes assets/models/v-don.glb, his pictures assets/tex/v-don*.webp. node art/don/pack.mjs
import { dedup, weld, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { io, sharp } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/', import.meta.url).pathname, doc = await io.read(OUT + 'don.glb'), kind = fs.readFileSync(OUT + 'kind.u8'); let sum = 0;
{ const a = doc.getRoot().listMeshes().find(m => m.getName() === 'cloth').listPrimitives()[0].getAttribute('COLOR_0'), b = a.getArray(); for (let i = 0; i < kind.length; i++) b[i * 4 + 3] = kind[i]; a.setArray(b); } // which cloth: 36 for each
await doc.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 15, quantizeNormal: 10, quantizeTexcoord: 15, quantizeWeight: 8 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/v-don.glb', b); console.log('v-don.glb', b.length, 'bytes', doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0), 'triangles');
for (const [from, name, o] of [['skin', 'v-don', { quality: 80 }], ['skin_n', 'v-don_n', { quality: 72 }], ['cloth', 'v-don-cloth', { quality: 74 }], ['cloth_n', 'v-don-cloth_n', { quality: 58 }], ['hair', 'v-don-hair', { quality: 70, alphaQuality: 80 }]]) { const i = await sharp(OUT + from + '.png').webp({ smartSubsample: true, effort: 6, ...o }).toFile(TO + `tex/${name}.webp`); sum += i.size; console.log(name, i.width, i.height, i.size); }
console.log('pictures', sum, 'bytes');
