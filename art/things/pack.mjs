// out/hard.npz and out/coats.npz, as art/things/flat.py laid them side by side, become assets/models/b-things.glb. node art/things/pack.mjs
import { Document } from '@gltf-transform/core';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'things.bin'), doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), sum = {}, KEEP = { still: .41, body: .54, receiver: .57, plug: .8, hat: .52, cage: .64, blades: .8, bulb: .5, glow: .5 };
for (const [name, { v, f, at, coat }] of Object.entries(JSON.parse(fs.readFileSync(OUT + 'things.json')))) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const P = take(Float32Array, v * 3), N = take(Float32Array, v * 3), M = take(Uint16Array, v * 2), C = take(Uint8Array, v * 4), X = coat ? take(Uint16Array, v * 2) : take(Uint8Array, v * 4); let I = take(Uint32Array, f * 3);
  if (KEEP[name] < 1) { const k = new Float32Array(v * 7); for (let i = 0; i < v; i++) k.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], C[i * 4] / 255, C[i * 4 + 1] / 255, C[i * 4 + 2] / 255, X[i * 4 + 2] / 32], i * 7); I = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, k, 7, [.2, .2, .2, 1, 1, 1, 1], Uint8Array.from({ length: v }, (_, i) => +(name === 'still' && P[i * 3] < -.29 && Math.abs(P[i * 3 + 2] + 3.45) < .06)), Math.round(I.length * KEEP[name] / 3) * 3, { cage: .015, bulb: .03, glow: .03, body: .006 }[name] ?? .004, [])[0]; }
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_1', acc('VEC2', M, true)).setAttribute('COLOR_0', acc('VEC4', C, true)).setIndices(acc('SCALAR', I)); p.setAttribute(coat ? 'TEXCOORD_0' : '_MADE', acc(coat ? 'VEC2' : 'VEC4', X, true)); sum[name] = I.length / 3;
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14 })); const b = await io.writeBinary(doc); fs.writeFileSync(new URL('../../assets/models/b-things.glb', import.meta.url), b); console.log('b-things.glb', b.length >> 10, 'KB', JSON.stringify(sum), 'together', Object.values(sum).reduce((a, n) => a + n, 0));
