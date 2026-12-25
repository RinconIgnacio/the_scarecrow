// out/van.bin (from build.py) becomes assets/models/n-van.glb. Its paint is the picture of w-van.glb, which the mill has loaded anyway. node art/cargo/pack.mjs
import { Document } from '@gltf-transform/core';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, TO = new URL('../../assets/models/n-van.glb', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'van.bin'), sum = [], doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene();
for (const [name, { v, f, at }] of Object.entries(JSON.parse(fs.readFileSync(OUT + 'van.json')))) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const P = take(Float32Array, v * 3), N = take(Float32Array, v * 3), U = take(Uint16Array, v * 2), C = take(Uint8Array, v * 4); let I = take(Uint32Array, f * 3);
  if (name === 'body') { // the old skin has more triangles in its grille than it needs
    const skin = [], rest = [], k = new Float32Array(v * 5); for (let i = 0; i < v; i++) k.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2] / 65535, U[i * 2 + 1] / 65535], i * 5); for (let i = 0; i < I.length; i += 3) (C[I[i] * 4] ? rest : skin).push(I[i], I[i + 1], I[i + 2]);
    const [less, off] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(skin), P, 3, k, 5, [.25, .25, .25, 2, 2], null, Math.round(skin.length * .75 / 3) * 3, .0016, ['LockBorder']); console.log('skin', skin.length / 3, '->', less.length / 3, 'off by', (off * 4.8).toFixed(4), 'm'); I = Uint32Array.from([...rest, ...less]);
  }
  if (name === 'coat') { const n = I.length - 192 * 3; I = Uint32Array.from([...MeshoptSimplifier.simplify(I.slice(0, n), P, 3, 2700 * 3, .02)[0], ...I.slice(n)]); } // its collar stays whole
  sum.push([name, I.length / 3]); const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_0', acc('VEC2', U, true)).setAttribute('COLOR_0', acc('VEC4', C, true)).setIndices(acc('SCALAR', I));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 15, quantizeNormal: 10, quantizeTexcoord: 16 })); const b = await io.writeBinary(doc); fs.writeFileSync(TO, b); console.log('n-van.glb', b.length >> 10, 'KB', Object.fromEntries(sum), 'with four wheels', sum.reduce((n, [k, t]) => n + t * (k === 'wheel' ? 4 : 1), 0));
