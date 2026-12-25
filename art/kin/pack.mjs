// out/kin.bin (atlas.py) becomes assets/models/s-kin.glb, the pictures assets/tex/s-kin*.webp. Every thing gets a second list of triangles over the same points, for more than five metres. node art/kin/pack.mjs
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { reorder } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { MeshoptSimplifier as S } from '../../node_modules/meshoptimizer/meshopt_simplifier.js';
import sharp from 'sharp';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
await S.ready; const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/', import.meta.url).pathname, FAR = { 'h-lips': 90, bowl: 160, frame: 264, legs: 300, page: 60 };
const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), root = doc.createNode('kin'); scene.addChild(root); const acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
const meta = JSON.parse(fs.readFileSync(OUT + 'kin.json')), bin = fs.readFileSync(OUT + 'kin.bin'); let o = 0, near = 0, far = 0; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; };
for (const [name, m] of Object.entries(meta.all)) {
  const { v, t } = m, p = take(Int16Array, v * 3), go = take(Int16Array, v * 3), uv = take(Uint16Array, v * 2), c = take(Uint8Array, v * 4), s = take(Uint8Array, v * 4), i = take(Uint32Array, t * 3), P = Float32Array.from(p, x => x / meta.q), want = (FAR[name] ?? (name.startsWith('h-') ? 260 : 700)) * 3;
  let f = want >= i.length ? i : S.simplify(i, P, 3, want, .2, ['Permissive', 'Prune'])[0]; if (f.length > want * 1.3) f = S.simplifySloppy(i, P, 3, null, want, .2)[0];
  const at = { POSITION: acc('VEC3', p), TEXCOORD_0: acc('VEC2', uv, true), COLOR_0: acc('VEC4', c, true), _SHADE: acc('VEC4', s, true) }; if (go.some(x => x)) at._OPEN = acc('VEC3', go);
  const q = k => { const r = doc.createPrimitive().setIndices(acc('SCALAR', k)); for (const n in at) r.setAttribute(n, at[n]); return r; }; root.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(q(i)))); root.addChild(doc.createNode(name + '_far').setMesh(doc.createMesh(name + '_far').addPrimitive(q(f)))); near += t; far += f.length / 3; m.far = f.length / 3;
}
{ // the cloth: the same points lie flat in its picture, in metres
  const { v, t, a, b } = JSON.parse(fs.readFileSync(OUT + 'cloth.json')), f = (n, T) => { const q = fs.readFileSync(OUT + n); return new T(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)); }, x = f('cloth.x', Float32Array), uv = f('cloth.uv', Float32Array), i = f('cloth.f', Uint32Array), n = new Float32Array(v * 3); for (let k = 0; k < i.length; k += 3) { const [p, q, r] = [0, 1, 2].map(j => i[k + j] * 3), d = j => [x[q + j] - x[p + j], x[r + j] - x[p + j]], [X, Y, Z] = [d(0), d(1), d(2)], N = [Y[0] * Z[1] - Z[0] * Y[1], Z[0] * X[1] - X[0] * Z[1], X[0] * Y[1] - Y[0] * X[1]]; for (const e of [p, q, r]) for (let j = 0; j < 3; j++) n[e + j] += N[j]; } for (let k = 0; k < v; k++) { const l = Math.hypot(n[k * 3], n[k * 3 + 1], n[k * 3 + 2]) || 1; for (let j = 0; j < 3; j++) n[k * 3 + j] /= l; }
  const c = S.simplifyWithAttributes(i, x, 3, n, 3, [.012, .012, .012], null, 3500 * 3, .1, ['ErrorAbsolute', 'RegularizeLight'])[0], p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', Int16Array.from(x, q => Math.round(q * 8192)))).setAttribute('NORMAL', acc('VEC3', Int8Array.from(n, q => Math.round(q * 127)), true)).setAttribute('TEXCOORD_0', acc('VEC2', Int16Array.from(uv, q => Math.round(q * 8192)))).setIndices(acc('SCALAR', c)); root.addChild(doc.createNode('cloth').setMesh(doc.createMesh('cloth').addPrimitive(p))); meta.cloth = { q: 8192, a, b, t: c.length / 3 }; console.log('cloth', c.length / 3);
}
root.setExtras(meta); doc.createExtension(KHRMeshQuantization).setRequired(true); await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const b = await io.writeBinary(doc); fs.writeFileSync(TO + 'models/s-kin.glb', b); console.log('s-kin.glb', b.length >> 10, 'KB', near, far, 'triangles', JSON.stringify(Object.fromEntries(Object.entries(meta.all).map(([k, m]) => [k, [m.t, m.far]]))));
for (const [name, quality] of [['s-kin', 90], ['s-kin_n', 84]]) { const i = await sharp(OUT + name + '.png').webp({ quality, smartSubsample: true, effort: 6 }).toFile(TO + `tex/${name}.webp`); console.log(name, i.width, i.size >> 10, 'KB'); }
