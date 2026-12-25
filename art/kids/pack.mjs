// The last step for the two children: out/boy.glb and out/girl.glb become assets/models/j-kids.glb, their pictures assets/tex/j-kids*.webp. node art/kids/pack.mjs [only pictures whose name holds this]
import { dedup, weld, meshopt, mergeDocuments, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { io, sharp } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/', import.meta.url).pathname, only = process.argv[2] ?? '', docs = []; let sum = 0;
for (const who of ['boy', 'girl']) {
  const doc = await io.read(`${OUT}${who}.glb`), root = doc.getRoot(), top = doc.createNode(who), scene = root.listScenes()[0];
  for (const n of scene.listChildren()) { scene.removeChild(n); top.addChild(n); } scene.addChild(top); docs.push(doc);
}
const doc = docs[0]; mergeDocuments(doc, docs[1]); const root = doc.getRoot(), [a, b] = root.listScenes(); for (const n of b.listChildren()) { b.removeChild(n); a.addChild(n); } b.dispose();
await doc.transform(unpartition(), dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeWeight: 8 }));
const bytes = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/j-kids.glb', bytes); console.log('j-kids.glb', bytes.length, 'bytes', Object.fromEntries(root.listMeshes().map(m => [m.getName(), m.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0)])));
for (const [from, name, o] of [['boy', 'boy', { quality: 80 }], ['boy_n', 'boy_n', { quality: 74 }], ['girl', 'girl', { quality: 80 }], ['girl_n', 'girl_n', { quality: 74 }], ['boy-limbs', 'boy-limbs', { quality: 80 }], ['boy-limbs_n', 'boy-limbs_n', { quality: 74 }], ['girl-limbs', 'girl-limbs', { quality: 80 }], ['girl-limbs_n', 'girl-limbs_n', { quality: 74 }], ['boy-cloth', 'boy-cloth', { quality: 76, alphaQuality: 100 }], ['boy-cloth_n', 'boy-cloth_n', { quality: 72 }], ['girl-cloth', 'girl-cloth', { quality: 76, alphaQuality: 100 }], ['girl-cloth_n', 'girl-cloth_n', { quality: 72 }], ['hair', 'hair', { quality: 72, alphaQuality: 80 }], ['masks', 'masks', { quality: 80 }], ['masks_n', 'masks_n', { quality: 70 }]]) {
  if (!fs.existsSync(`${OUT}${from}.png`) || !name.includes(only)) continue; const i = await sharp(`${OUT}${from}.png`).webp({ smartSubsample: true, effort: 6, ...o }).toFile(`${TO}tex/j-kids-${name}.webp`); sum += i.size; console.log(name, i.width, i.height, i.size);
}
console.log('pictures', sum, 'bytes');
