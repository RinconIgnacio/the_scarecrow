// The boots she wears, out of h-body.glb: every triangle of her under 21 cm. node art/things/dump.mjs
import { io } from '../../tools/pack.mjs';
import { dequantize } from '@gltf-transform/functions';
import fs from 'node:fs';
const doc = await io.read(new URL('../../assets/models/h-body.glb', import.meta.url).pathname); await doc.transform(dequantize()); const P = [], F = [];
for (const n of doc.getRoot().listNodes()) { if (n.getName() !== 'whole') continue; const p = n.getMesh().listPrimitives()[0], a = p.getAttribute('POSITION'), i = p.getIndices().getArray(), sk = n.getSkin(), m = sk.getInverseBindMatrices(), j = p.getAttribute('JOINTS_0'), w = p.getAttribute('WEIGHTS_0'); console.log(sk.listJoints().length, a.getCount());
  const all = Array.from({ length: a.getCount() }, (_, k) => { const e = a.getElement(k, []), J = j.getElement(k, []), W = w.getElement(k, []), o = [0, 0, 0]; for (let q = 0; q < 4; q++) { if (!W[q]) continue; const B = m.getElement(J[q], []), M = sk.listJoints()[J[q]].getWorldMatrix(), v = [0, 1, 2].map(r => B[r] * e[0] + B[r + 4] * e[1] + B[r + 8] * e[2] + B[r + 12]); for (let r = 0; r < 3; r++) o[r] += W[q] * (M[r] * v[0] + M[r + 4] * v[1] + M[r + 8] * v[2] + M[r + 12]); } return o; });
  P.push(...all); F.push(...i); const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of all) v.forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); console.log(lo, hi); }
fs.writeFileSync(new URL('./out/body.json', import.meta.url), JSON.stringify({ P, F }));
