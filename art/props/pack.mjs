// out/props.bin (from build.py) and the sheets become what the game loads. node art/props/pack.mjs
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { io, sharp } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'props.bin'), meta = JSON.parse(fs.readFileSync(OUT + 'props.json'));
if (!process.argv.includes('shape')) for (const [n, q] of [['p-all', 82], ['p-all_n', 84], ['p-all_r', 78], ['p-glass_r', 84]]) { const i = await sharp(OUT + n + '.png').webp({ quality: q, smartSubsample: true }).toFile(`${TO}tex/${n}.webp`); console.log(n, i.width, i.height, i.size >> 10, 'KB'); }
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
for (const [name, { v, f, at, pivot }] of Object.entries(meta)) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)).setExtras({ pivot }));
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 16 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/p-all.glb', b); console.log('p-all.glb', b.length >> 10, 'KB');
