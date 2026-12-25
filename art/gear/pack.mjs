// out/hard.npz, shade.npz and soft.npz, as art/gear/flat.py laid them side by side, become assets/models/s-gear.glb. node art/gear/pack.mjs
import { Document } from '@gltf-transform/core';
import { meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname, bin = fs.readFileSync(OUT + 'gear.bin'), doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), sum = {}, facts = {}; await MeshoptSimplifier.ready;
const KEEP = { long: .82, square: .85, table: .70, cotton: .66, gallery: .60, press: .62, choir: .44, wheel: .7, hand: .7, pedal: .55, card: .7, bobbin: .55, plate: .5, platform: .55, weight: .6, chair: .64, hanger: .3, lamp: .86, glass: .7, shearA: .62, shearB: .62, stitch: .8 };
for (const f of ['machine', 'drum', 'press', 'hoist', 'shelf']) facts[f] = JSON.parse(fs.readFileSync(`${OUT}${f}.json`));
for (const [name, { v, f, at, soft }] of Object.entries(JSON.parse(fs.readFileSync(OUT + 'gear.json')))) {
  let o = at; const take = (T, n) => { const a = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); o += n * T.BYTES_PER_ELEMENT; return a; }, acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
  const P = take(Float32Array, v * 3), N = take(Float32Array, v * 3), M = take(Uint16Array, v * 2), C = take(Uint8Array, v * 4), X = soft ? take(Uint16Array, v * 2) : take(Uint8Array, v * 4); let I = take(Uint32Array, f * 3); const keep = KEEP[name] ?? 1;
  if (keep < 1) { const k = new Float32Array(v * 9); for (let i = 0; i < v; i++) k.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], C[i * 4] / 255, C[i * 4 + 1] / 255, C[i * 4 + 2] / 255, C[i * 4 + 3] / 255, M[i * 2] / 8192, M[i * 2 + 1] / 8192], i * 9);
    const lock = Uint8Array.from({ length: v }, (_, i) => { const [x, y, z] = P.subarray(i * 3); return +(name === 'table' && z < -3.6 && y > (x > .85 ? .8 : .952) || name === 'lamp' && y > -.17 || name === 'press' && X[i * 4 + 2] === 70 || name === 'gallery' && (X[i * 4 + 2] === 140 || X[i * 4 + 2] === 40 && y > .85)); }); if (name === 'stitch') { const one = I.length / 8, out = []; let n = 1e9; const parts = Array.from({ length: 8 }, (_, i) => MeshoptSimplifier.simplifyWithAttributes(I.slice(i * one, (i + 1) * one), P, 3, k, 9, [.1, .1, .1, 0, 0, 0, 0, 0, 0], null, Math.round(one * keep / 3) * 3, .5, [])[0]); for (const p of parts) n = Math.min(n, p.length); if (parts.every(p => p.length === n)) { for (const p of parts) out.push(...p); I = Uint32Array.from(out); } }
    else I = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, k, 9, [.12, .12, .12, .6, .6, .6, .15, .10, .10], lock, Math.round(I.length * keep / 3) * 3, .02, [])[0]; }
  const p = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_1', acc('VEC2', M, true)).setAttribute('COLOR_0', acc('VEC4', C, true)).setIndices(acc('SCALAR', I)); p.setAttribute(soft ? 'TEXCOORD_0' : '_MADE', acc(soft ? 'VEC2' : 'VEC4', X, true)); sum[name] = I.length / 3;
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
}
scene.setExtras(facts); await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14 })); const b = await io.writeBinary(doc), name = process.argv[2] ?? 's-gear'; fs.writeFileSync(new URL(`../../assets/models/${name}.glb`, import.meta.url), b); console.log(name, b.length >> 10, 'KB', JSON.stringify(sum), 'together', Object.values(sum).reduce((a, n) => a + n, 0));
