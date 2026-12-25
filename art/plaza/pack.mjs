// out/*.bin (from the scripts that model) become assets/models/j-plaza.glb, the drawn pictures become assets/tex/j-plaza*.webp. node art/plaza/pack.mjs [model]
import { Document } from '@gltf-transform/core';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = process.env.TO ?? new URL('../../assets/', import.meta.url).pathname, PARTS = ['fronts', 'steps', 'row', 'stalls', 'dress'].filter(n => fs.existsSync(OUT + n + '.json'));
const OFF = { fronts: .003, steps: .0015, row: .0014, stalls: .0018, dress: .004 }, KEEP = ['stand', 'head', 'prize', 'wheel']; await MeshoptSimplifier.ready;
/** Takes out the triangles nobody would miss: nothing moves by more than off metres */
const fewer = (P, N, U, W, C, I, off) => {
  const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); const size = Math.max(...hi.map((v, i) => v - lo[i])), n = P.length / 3, A = new Float32Array(n * 10), k = [.004, .004, .004, .02, .02, .01, .01, .01, .01, .01].map(v => v / size);
  for (let i = 0; i < n; i++) A.set([...N.subarray(i * 3, i * 3 + 3), U[i * 2] / 4096, U[i * 2 + 1] / 4096, W[i * 2] / 255, W[i * 2 + 1] / 255, C[i * 4] / 255, C[i * 4 + 1] / 255, C[i * 4 + 2] / 255], i * 10);
  return MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 10, k, null, 0, off, ['ErrorAbsolute'])[0];
};
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(); let sum = 0, tris = 0;
for (const part of PARTS) { const bin = fs.readFileSync(`${OUT}${part}.bin`); for (const [name, { v, f, at }] of Object.entries(JSON.parse(fs.readFileSync(`${OUT}${part}.json`)))) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf); const P = take(Float32Array, v * 3), N = take(Float32Array, v * 3), U = take(Uint16Array, v * 2), W = take(Uint8Array, v * 2), C = take(Uint8Array, v * 4), all = take(Uint32Array, f * 3), I = KEEP.includes(name) ? all : fewer(P, N, U, W, C, all, OFF[part]); W.forEach((n, i) => W[i] = Math.round(n / 255 * 63)); if (part === 'fronts') U.forEach((n, i) => U[i] = Math.min(16383, Math.round(n / 4))); /* small numbers pack better: src/plaza.js makes them big again */ tris += I.length / 3; console.log(name.padEnd(10), f, I.length / 3);
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_0', acc('VEC2', U, true)).setAttribute('TEXCOORD_1', acc('VEC2', W, true)).setAttribute('COLOR_0', acc('VEC4', C, true)).setIndices(acc('SCALAR', I));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
} }
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 15 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/j-plaza.glb', b); console.log('j-plaza.glb', b.length >> 10, 'KB', tris, 'triangles');
if (!process.argv.includes('model')) { for (const [from, name, w, h, quality] of [['atlas', 'j-plaza', 1024, 1024, 74], ['canvas', 'j-plaza-canvas', 1536, 808, 66], ['wall_r', 'j-plaza-wall_r', 1024, 1024, 62], ['feet_n', 'j-plaza-feet_n', 1024, 1024, 70], ['flags_r', 'j-plaza-flags_r', 1024, 360, 60]]) { if (!fs.existsSync(`${OUT}${from}.png`)) continue; const i = await sharp(`${OUT}${from}.png`).resize(w, h).webp({ quality, smartSubsample: true, effort: 6 }).toFile(`${TO}tex/${name}.webp`); sum += i.size; console.log(name, i.width, i.height, i.size >> 10, 'KB'); } console.log('pictures', sum >> 10, 'KB'); }
