// Fewer triangles, good for both poses at once: node thin.mjs in.json. Each part comes as points in the first pose, points in the second, its picture's coordinates, triangles, and (stay) which points have to be left. One error for all parts (times `much`; hands have their own, `fix`), found so that all of them together have `want` triangles.
import { MeshoptSimplifier as S } from '../../node_modules/meshoptimizer/meshopt_simplifier.js';
import fs from 'node:fs';
await S.ready; const j = JSON.parse(fs.readFileSync(process.argv[2])), b = fs.readFileSync(j.bin).buffer; let at = 0; const f = n => { const a = new Float32Array(b, at, n); at += n * 4; return a; }, u = n => { const a = new Uint32Array(b, at, n); at += n * 4; return a; };
for (const p of j.parts) { p.pos = f(p.n * 3); p.att = f(p.n * p.k); p.idx = u(p.t * 3); p.lock = j.stay ? Uint8Array.from(u(p.n)) : null; }
const cut = e => j.parts.map(p => { const w = 1 / p.size, W = [w, w, w, w * p.uv, w * p.uv].slice(0, p.k); return p.keep ? p.idx : S.simplifyWithAttributes(p.idx, p.pos, 3, p.att, p.k, W, p.lock, 0, p.fix || e * p.much, ['ErrorAbsolute', 'RegularizeLight'])[0]; }), count = o => o.reduce((n, i) => n + i.length / 3, 0);
let lo = .0002, hi = .03, best; for (let i = 0; i < 11; i++) { const e = Math.sqrt(lo * hi), o = cut(e); if (count(o) > j.want) lo = e; else { hi = e; best = o; } }
fs.writeFileSync(j.out, Buffer.concat(best.map(i => Buffer.from(i.buffer, i.byteOffset, i.byteLength)))); console.log(JSON.stringify({ error: +hi.toFixed(5), counts: best.map(i => i.length / 3) }));
