// out/crowd.bin and out/masks.bin (from atlas.py and masks.py) become assets/models/j-crowd.glb, the pictures assets/tex/j-crowd*.webp. node art/crowd/pack.mjs [dry]
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { reorder } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = process.argv[2] === 'dry' ? OUT + 'ship/' : new URL('../../assets/', import.meta.url).pathname; for (const d of ['models', 'tex']) fs.mkdirSync(TO + d, { recursive: true });
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), root = doc.createNode('crowd'), all = {}; let sum = 0; scene.addChild(root);
const acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
for (const f of ['crowd', 'masks']) { if (!fs.existsSync(OUT + f + '.json')) continue; const meta = JSON.parse(fs.readFileSync(OUT + f + '.json')), bin = fs.readFileSync(OUT + f + '.bin'); let o = 0; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; };
  for (const [name, { v, t }] of Object.entries(meta.people ?? meta.masks)) { const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', take(Int16Array, v * 3)));
    if (f === 'crowd') p.setAttribute('_THERE', acc('VEC3', take(Int16Array, v * 3))).setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)).setAttribute('COLOR_0', acc('VEC4', take(Uint8Array, v * 4), true)).setAttribute('_SHADE', acc('VEC4', take(Uint8Array, v * 4), true)).setAttribute('JOINTS_0', acc('VEC4', take(Uint8Array, v * 4))).setAttribute('WEIGHTS_0', acc('VEC4', take(Uint8Array, v * 4), true));
    else { if (meta.masks[name].two) p.setAttribute('_THERE', acc('VEC3', take(Int16Array, v * 3))); p.setAttribute('TEXCOORD_0', acc('VEC2', take(Uint16Array, v * 2), true)); }
    p.setIndices(acc('SCALAR', take(Uint32Array, t * 3))); root.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p))); sum += t; } Object.assign(all, meta); }
root.setExtras(all); doc.createExtension(KHRMeshQuantization).setRequired(true);
await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/j-crowd.glb', b); console.log('j-crowd.glb', b.length >> 10, 'KB', sum, 'triangles'); sum = 0;
for (const [name, size, quality] of [['j-crowd', 2048, 80], ['j-crowd_n', 2048, 66], ['j-crowd-mask', 2048, 84], ['j-crowd-mask_n', 2048, 70]]) { if (!fs.existsSync(OUT + name + '.png')) continue; const i = await sharp(OUT + name + '.png').resize(size, size).webp({ quality, smartSubsample: true, effort: 6 }).toFile(TO + `tex/${name}.webp`); sum += i.size; console.log(name, i.width, i.size >> 10, 'KB'); }
console.log('pictures', sum >> 10, 'KB');
