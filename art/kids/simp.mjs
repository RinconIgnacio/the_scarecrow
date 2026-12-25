// node simp.mjs dir target [LockBorder]: like ../her/simp.mjs, but the edge of the piece can stay as it is, so that it still fits what lies next to it
import { MeshoptSimplifier as S } from 'meshoptimizer'; import fs from 'node:fs'; await S.ready;
const [d, n, ...flags] = process.argv.slice(2), f = k => { const b = fs.readFileSync(`${d}/${k}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, P = new Float32Array(f('pos.f32')), U = new Float32Array(f('uv.f32')), T = new Uint32Array(f('tri.u32'));
const [o, e] = S.simplifyWithAttributes(T, P, 3, U, 2, [.4, .4], null, n * 3, .05, flags); fs.writeFileSync(`${d}/out.u32`, Buffer.from(o.buffer, o.byteOffset, o.byteLength)); console.log('simplified', T.length / 3, '->', o.length / 3, 'error', e);
