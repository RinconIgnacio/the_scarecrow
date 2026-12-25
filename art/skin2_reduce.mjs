// Step 2. Seven million triangles down to a game's worth, most of them in the face and hands.   node skin2_reduce.mjs
import fs from 'node:fs'; import { MeshoptSimplifier as S } from '../../prologue/node_modules/meshoptimizer/index.js';
await S.ready; const o = new URL('out/', import.meta.url).pathname, rd = (f, T) => { const b = fs.readFileSync(o + f); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const P = rd('fine.pos', Float32Array), I = rd('fine.tri', Uint32Array), R = rd('fine.reg', Uint8Array), want = [38000, 17000, 4600, 17000, 7000, 15000], out = [];
want.forEach((n, r) => { const t = []; for (let i = 0; i < R.length; i++) if (R[i] === r) t.push(I[i * 3], I[i * 3 + 1], I[i * 3 + 2]); const [s, e] = S.simplify(new Uint32Array(t), P, 3, n * 3, .02, ['LockBorder']); console.log(r, t.length / 3, '->', s.length / 3, 'error', e.toFixed(5)); for (const i of s) out.push(i); });
const [f, e] = S.simplify(new Uint32Array(out), P, 3, Math.round(out.length / 3 * .93) * 3, .0016); console.log('all', out.length / 3, '->', f.length / 3, e.toFixed(5));
const map = new Map(), pos = [], idx = new Uint32Array(f.length); f.forEach((v, i) => { let k = map.get(v); if (k === undefined) { map.set(v, k = map.size); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } idx[i] = k; });
fs.writeFileSync(o + 'low.pos', Buffer.from(new Float32Array(pos).buffer)); fs.writeFileSync(o + 'low.tri', Buffer.from(idx.buffer)); console.log('verts', map.size);
