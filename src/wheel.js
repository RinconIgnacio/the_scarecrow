// A tin pinwheel from the fair of 1928. A boy carries it there (src/kids.js), and sixty years later it stands in his empty chair (src/house-world.js).
import * as T from 'three';
import { PI, V } from './kit.js';

const { cos, sin } = Math, a = V(), b = V(), c = V(), n = V();
const SHEET = [1024, 640], RED = [248, 516], PALE = [376, 516], WOOD = [504, 516], SIDE = 104; // where its paint is in j-kids-masks, in pixels
/** Six bent vanes, red and pale, on a stick, and a nail. Its middle is the middle of the vanes, they look along z. fan: what turns */
export function pinwheel(paint) {
  const P = [], N = [], U = [], I = [];
  const grid = (rows, cols, f, [x, y]) => { const o = P.length / 3; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { f(a, i / rows, j / cols); f(b, i / rows + .01, j / cols); f(c, i / rows, j / cols + .01); n.crossVectors(b.sub(a), c.sub(a)).normalize(); P.push(...a); N.push(...n); U.push((x + 8 + SIDE * j / cols) / SHEET[0], 1 - (y + 8 + SIDE * i / rows) / SHEET[1]); } for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const q = o + i * (cols + 1) + j; I.push(q, q + cols + 1, q + 1, q + 1, q + cols + 1, q + cols + 2); } };
  const made = () => { const g = new T.BufferGeometry(); for (const [k, v, m] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', P.map(() => 1), 3]]) g.setAttribute(k, new T.Float32BufferAttribute(v, m)); g.setIndex(I.slice()); P.length = N.length = U.length = I.length = 0; const o = new T.Mesh(g, paint); o.castShadow = o.receiveShadow = true; return o; };
  const wheel = new T.Group(), fan = wheel.fan = new T.Group();
  for (let i = 0; i < 6; i++) grid(4, 5, (o, u, v) => { const w = i * PI / 3 + v * 1.18 * (.35 + .65 * u), r = .006 + .052 * u * (1 - .10 * v * v); o.set(cos(w) * r, sin(w) * r, .004 + .021 * u * sin(v * 2.1) * (.4 + .6 * v)); }, i % 2 ? PALE : RED);
  grid(3, 8, (o, u, v) => { const w = v * 2 * PI, r = .0065 * cos(u * PI / 2 * .98); o.set(cos(w) * r, sin(w) * r, .010 + .006 * sin(u * PI / 2)); }, PALE); fan.add(made());
  grid(3, 7, (o, u, v) => { const w = v * 2 * PI, r = .0042 - .0008 * u; o.set(sin(w) * r, .012 - .232 * u, cos(w) * r - .004); }, WOOD); wheel.add(made(), fan); return wheel;
}
