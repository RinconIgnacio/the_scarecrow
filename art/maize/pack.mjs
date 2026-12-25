// out/maize.bin and the two pictures (from build.py and picture.py) become assets/models/k-maize.glb, assets/tex/k-maize.webp and k-maize_n.webp. node art/maize/pack.mjs [try]. try: into out/assets, to look at them first (dev/maize.html?try)
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { io, sharp } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = process.argv[2] === 'try' ? OUT + 'assets/' : new URL('../../assets/', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'maize.bin'), meta = JSON.parse(fs.readFileSync(OUT + 'maize.json')); for (const d of ['models', 'tex']) fs.mkdirSync(TO + d, { recursive: true });
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), mat = doc.createMaterial('maize').setDoubleSided(true).setRoughnessFactor(.82).setMetallicFactor(0);
for (const [name, { v, f, at }] of Object.entries(meta)) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const p = doc.createPrimitive().setMaterial(mat).setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/k-maize.glb', b); console.log('k-maize.glb', b.length >> 10, 'KB', Object.values(meta).reduce((n, m) => n + m.f, 0), 'triangles');
for (const [n, q] of [['k-maize', 86], ['k-maize_n', 88]]) { const i = await sharp(OUT + n + '.png').webp({ quality: q, smartSubsample: true }).toFile(`${TO}tex/${n}.webp`); console.log(n + '.webp', i.width, 'x', i.height, i.size >> 10, 'KB'); }
