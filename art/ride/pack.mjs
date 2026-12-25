// out/*.bin (from the scripts beside this one) becomes assets/models/j-ride.glb, the pictures become assets/tex/j-ride*.webp. node art/ride/pack.mjs [model|pictures] [try]: only one of them; try: into out/try, for dev/ride.html?try
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, [ONLY, TRY] = process.argv.slice(2), TO = new URL(TRY ? './out/try/' : '../../assets/', import.meta.url).pathname, put = (f, b) => { fs.writeFileSync(f + '.part', b); fs.renameSync(f + '.part', f); }; // the game reads them while we work
for (const d of ['models', 'tex']) fs.mkdirSync(TO + d, { recursive: true });
if (ONLY !== 'pictures') {
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), all = {};
for (const file of ['camera', 'under', 'top', 'beasts', 'organ', 'man']) {
  if (!fs.existsSync(OUT + file + '.bin')) continue; const bin = fs.readFileSync(OUT + file + '.bin'), meta = JSON.parse(fs.readFileSync(OUT + file + '.json'));
  for (const [name, { v, f, at }] of Object.entries(meta)) {
    let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
    const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Float32Array, v * 3))).setAttribute('NORMAL', acc('VEC3', take(Float32Array, v * 3))); for (const k of [0, 1, 2]) p.setAttribute('TEXCOORD_' + k, acc('VEC2', take(Uint16Array, v * 2), true)); p.setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setIndices(acc('SCALAR', take(Uint32Array, f * 3)));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p))); all[name] = f;
  }
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10, quantizeTexcoord: 16 })); const b = await io.writeBinary(doc); put(TO + 'models/j-ride.glb', b); console.log('j-ride.glb', b.length >> 10, 'KB', all);
}
if (ONLY !== 'model') { let sum = 0; for (const [from, name, w, h, quality] of [['tiles', 'j-ride', 1024, 1536, 62], ['tiles_r', 'j-ride_r', 1024, 1536, 47], ['paint', 'j-ride-paint', 1024, 1024, 66], ['beasts', 'j-ride-beasts', 2048, 2048, 62], ['beasts_n', 'j-ride-beasts_n', 2048, 2048, 42]]) { if (!fs.existsSync(OUT + from + '.png')) continue; const i = await sharp(OUT + from + '.png').resize(w, h).webp({ quality, smartSubsample: true, effort: 6 }).toBuffer(); put(TO + `tex/${name}.webp`, i); sum += i.length; console.log(name, i.length >> 10, 'KB'); } console.log('pictures', sum >> 10, 'KB'); }
