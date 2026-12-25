// The rooms of his workshop under the mill (WORKSHOP.md): limewashed brick, scrubbed boards, black iron. The only tidy place in this story.
// The line shaft under the beams is his foot made visible: belts, a white line round the shaft and a rag in every room say whether he sews. Numbers: work-map.js. Pictures: art/shop/paint.py
import * as T from 'three';
import { PI, Pile, STARS, V, air, card, clamp, lerp, seeds, skin, soft } from './kit.js';
import { dice, phone } from './load.js';
import { PHOTO, photograph } from './photo.js';
import { BOXES, DOOR, HIGH, LAMPS, NODES, PAIRS, PLATFORM, ROOM, SHAFT, WINDOW } from './work-map.js';

const { abs, cos, floor, hypot, max, min, sin } = Math, X = V(1, 0, 0), Z = V(0, 0, 1), M4 = () => new T.Matrix4();
const BRICK = 2.025, BOARDS = 2, ROW = 2 / 12; // how much wall and floor one picture shows, and how wide a board is
// What a thing is made of is a colour on its corners, so that all wood of a room is one mesh and all metal another. Wood: factors on the pine of the picture
const OILED = [.54, .43, .355], DARK = [.32, .275, .245], TAR = [.085, .09, .10], WHITE = [1.12, 1.36, 1.85], PALE = [.95, .92, .9], BLACK = [.030, .031, .034], STEEL = [.30, .31, .32], BRASS = [.44, .29, .10], GREEN = [.018, .050, .036], CHALK = [.46, .45, .42], LONG = [0, 1], CORD = [.035, .028, .022], HAFT = [.21, .115, .055];

/** A pile that knows what each corner is made of. */
class Stuff extends Pile {
  c = []; tone = BLACK; hubs = []; hide = []; // sides nobody can see: axis * 2, and one more for the far one
  quad(...a) { super.quad(...a); for (let i = 0; i < 4; i++) this.c.push(...this.tone); }
  add(g, ...a) { super.add(g.index ? g : numbered(g), ...a); for (let i = g.attributes.position.count; i--;) this.c.push(...this.tone); return this; }
  box(...a) { return this.hide.length ? this.beam(...a) : super.box(...a); }
  as(tone) { this.tone = tone; return this; }
  /** Sawn wood: every side is cut out of one single board of the picture, so no joint runs through a beam. */
  beam(x, y, z, w, h, d, q) {
    const s = [w / 2, h / 2, d / 2], v = V(), put = a => { v.set(...a); if (q) v.applyQuaternion(q); return [v.x + x, v.y + y, v.z + z]; }, u0 = this.roll() * 2;
    for (let ax = 0; ax < 3; ax++) for (const f of [-1, 1]) {
      if (this.hide.includes(ax * 2 + (f > 0))) continue; let a = (ax + 1) % 3, b = (ax + 2) % 3; if (s[b] > s[a]) [a, b] = [b, a]; if (s[b] < .002) continue; const row = (floor(this.roll() * 12) + .5) * ROW, k = min(1, .145 / (2 * s[b])), n = V(); n.setComponent(ax, f); if (q) n.applyQuaternion(q);
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const e = [0, 0, 0]; e[ax] = f * s[ax]; e[a] = i * s[a]; e[b] = j * s[b]; return e; }); this.quad(...c.map(put), [n.x, n.y, n.z], ...c.map(e => [e[a] + u0, row + e[b] * k]));
    }
    return this;
  }
  /** A round thing: [[radius, along], ...] turned about an axis through p. */
  turn(profile, p, axis = V(0, 1, 0), sides = 14) { const g = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides); return this.add(lean(g), M4().compose(V(...p), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis), V(1, 1, 1)), .4, .2); }
  /** Cut out of a sheet: a drawing in the plane x y, deep in z. */
  cut(points, p, deep, holes = [], edge = .0012, m) { // its back lies on something and is left out
    const at = m ?? M4().makeTranslation(...p), v = V(), e = deep > .0055 ? edge : 0, ccw = l => T.ShapeUtils.isClockWise(l) ? l.slice().reverse() : l, all = [ccw(points.map(a => new T.Vector2(...a))), ...holes.map(h => ccw(h.map(a => new T.Vector2(...a))).reverse())], put = (x, y, z) => { v.set(x, y, z).applyMatrix4(at); return [v.x, v.y, v.z]; }, way = (x, y, z) => { v.set(x, y, z).transformDirection(at); return [v.x, v.y, v.z]; };
    const inner = all.map(l => l.map((q, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], u = new T.Vector2(q.y - a.y, a.x - q.x).normalize(), w = new T.Vector2(b.y - q.y, q.x - b.x).normalize(), k = min(2, 1 / max(.3, 1 + u.dot(w))); return new T.Vector2(q.x - (u.x + w.x) * k * e, q.y - (u.y + w.y) * k * e); }));
    const k = this.p.length / 3, flat = inner.flat(), front = way(0, 0, 1); for (const q of flat) { this.p.push(...put(q.x, q.y, deep)); this.n.push(...front); this.t.push(q.x, q.y); this.c.push(...this.tone); } for (const f of T.ShapeUtils.triangulateShape(inner[0], inner.slice(1))) this.i.push(...f.map(i => i + k));
    all.forEach((l, j) => l.forEach((q, i) => { const h = (i + 1) % l.length, b = l[h], c = inner[j][i], d = inner[j][h], x = b.y - q.y, y = q.x - b.x, t = [[q.x, 0], [b.x, 0], [b.x, .01], [q.x, .01]]; this.quad(put(q.x, q.y, 0), put(b.x, b.y, 0), put(b.x, b.y, deep - e), put(q.x, q.y, deep - e), way(x, y, 0), ...t); if (e) { const n = hypot(x, y) || 1; this.quad(put(q.x, q.y, deep - e), put(b.x, b.y, deep - e), put(d.x, d.y, deep), put(c.x, c.y, deep), way(x / n, y / n, 1), ...t); } })); return this;
  }
  /** A line painted round a closed drawing, off away from it. */
  line(points, p, off = .006, wide = .0042) { const n = points.length, area = points.reduce((s, a, i) => { const b = points[(i + 1) % n]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), f = area > 0 ? 1 : -1, at = points.map((a, i) => { const b = points[(i + n - 1) % n], c = points[(i + 1) % n], t = V(c[0] - b[0], c[1] - b[1]).normalize(); return [a, [t.y * f, -t.x * f]]; }); const P = ([a, m], o) => [a[0] + m[0] * o + p[0], a[1] + m[1] * o + p[1], p[2]]; at.forEach((a, i) => { const b = at[(i + 1) % n]; this.quad(P(a, off), P(b, off), P(b, off + wide), P(a, off + wide), [0, 0, 1], [0, 0], [.1, 0], [.1, .1], [0, .1]); }); return this; }
  /** Takes in what turns: made about its own y at 0, laid along x or z through at. It is one mesh with all other iron of the room and turned by the shader. */
  spun(q, axis, at, fast = 1) { const k = this.p.length / 3, v = V(), turn = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis === 'x' ? X : Z), hub = axis === 'x' ? [at[1], at[2], fast] : [at[0], at[1], -fast]; for (let i = 0; i < q.p.length; i += 3) { v.set(q.p[i], q.p[i + 1], q.p[i + 2]).applyQuaternion(turn); this.p.push(v.x + at[0], v.y + at[1], v.z + at[2]); v.set(q.n[i], q.n[i + 1], q.n[i + 2]).applyQuaternion(turn); this.n.push(v.x, v.y, v.z); } this.t.push(...q.t); this.c.push(...q.c); this.i.push(...q.i.map(i => i + k)); this.hubs.push([k, q.p.length / 3, hub]); }
  geometry() { const g = super.geometry(); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); if (this.hubs.length) { const a = new Float32Array(this.p.length); for (const [k, n, h] of this.hubs) for (let i = k; i < k + n; i++) a.set(h, i * 3); g.setAttribute('hub', new T.BufferAttribute(a, 3)); } return g; }
}
const lean = g => { const p = g.attributes.position, i = g.index.array, out = [], same = (a, b) => abs(p.getX(a) - p.getX(b)) + abs(p.getY(a) - p.getY(b)) + abs(p.getZ(a) - p.getZ(b)) < 1e-6; for (let k = 0; k < i.length; k += 3) if (!same(i[k], i[k + 1]) && !same(i[k + 1], i[k + 2]) && !same(i[k], i[k + 2])) out.push(i[k], i[k + 1], i[k + 2]); g.setIndex(out); return g; }; // the middle of a round end has no width
const numbered = g => { g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const ring = (x, y, a, b, n = 18, from = 0, to = 2 * PI) => Array.from({ length: n }, (_, i) => { const w = from + (to - from) * i / (to - from > 6.2 ? n : n - 1); return [x + a * cos(w), y + b * sin(w)]; });

// skin() of the mill with pictures of my own. Bricks are only ever moved by whole bricks, and no two boards of a floor are the same
const PICK = /\{ float k = n1\.a \* 7\.[^}]*\}/, LAID = {
  still: '{ gA = gB = vec2(0.); gM = 0.; }',
  brick: '{ float k = n1.a * 7., i = floor(k); vec2 N = vec2(9., 14.); gA = floor(sin(vec2(3., 7.) * i) * N) / N; gB = floor(sin(vec2(3., 7.) * (i + 1.)) * N) / N; gM = smoothstep(.25, .75, k - i); }',
  floor: `float seam; { float j = floor(gW.y * 12.), t = (gW.x - .125 + floor(hash(vec2(j, 3.7)) * 8.) * .25) * .5, s = floor(t); gA = gB = vec2(floor(hash(vec2(j, s + 1.3)) * 4.) / 4., floor(hash(vec2(s + 9.1, j)) * 12.) / 12.); gM = 0.; t -= s; float w = 2. * (abs(gX.x) + abs(gY.x)); seam = 1. - (1. - smoothstep(.0011, .0011 + max(.0014, w), min(t, 1. - t) * 4.)) * min(1., .003 / w); }`,
};
function surface(tex, what, laid, o) {
  const name = what === 'floor' ? 'boards' : 'lime', m = skin({ [`w-${name}`]: tex[`s-shop-${what}`], [`w-${name}_n`]: tex[`s-shop-${what}_n`], [`w-${name}_r`]: tex[`s-shop-${what}_r`] }, { tex: name, shift: [1, 1], dry: 1, size: what === 'floor' ? BOARDS : BRICK, ...o }), make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = s => { make(s); s.fragmentShader = s.fragmentShader.replace(PICK, LAID[laid]).replace('mix(.6, 1.3, n2.r) * mix(.8, 1.15, n1.g)', what === 'lime' ? 'mix(.86, 1.10, n2.r) * mix(.92, 1.06, n1.g)' : 'mix(.74, 1.2, n2.r) * mix(.88, 1.1, n1.g)').replace('damp = 1. - smoothstep(rise * .5, rise, y + (n2.g - .5) * 1.1);', 'damp = 0.;').replace('(n2.g - .5) * .3))', '(n2.g - .5) * .08))').replace('gShade = mix(.3, 1.', 'gShade = mix(.5, 1.'); if (laid === 'still') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(diffuseColor.rgb * vColor.rgb, vec3(.41, .40, .375) * pow(max(dot(diffuseColor.rgb, vec3(.3, .5, .2)) / .24, .001), .5), step(1.5, vColor.b)); /* limewash hides the grain */'); if (laid === 'floor') s.fragmentShader = s.fragmentShader.replace('vec3 c = two(map).rgb;', 'vec3 c = two(map).rgb * mix(.10, 1., seam);'); }; m.customProgramCacheKey = () => `${key()} ${laid}`; m.vertexColors = laid === 'still'; return m;
}
const wood = (tex, o) => surface(tex, 'floor', 'still', { sat: .9, ...o });
const uTurn = { value: 0 }, turning = m => { m.onBeforeCompile = s => { s.uniforms.uTurn = uTurn; const spin = v => `if (hub.z > 0.) ${v}.yz = mat2(cos(ht), sin(ht), -sin(ht), cos(ht)) * ${v}.yz; else if (hub.z < 0.) ${v}.xy = mat2(cos(ht), sin(ht), -sin(ht), cos(ht)) * ${v}.xy;`, at = 'float ht = mod(uTurn * abs(hub.z), 6.2831853);'; // hub: the middle in the two other ways, and how fast; less than 0 about z
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTurn; attribute vec3 hub;').replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n{ ${at} ${spin('objectNormal')} }`).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ ${at} vec3 mid = hub.z > 0. ? vec3(0., hub.xy) : vec3(hub.xy, 0.), hv = transformed - mid; ${spin('hv')} transformed = hv + mid; }`); }; m.customProgramCacheKey = () => 'turning'; return m; };
let castIron; const ironShade = turning(new T.MeshDepthMaterial()), iron = tex => { if (castIron) return castIron; for (const k of ['s-shop-iron_n', 's-shop-iron_r']) tex[k].repeat.set(3.3, 3.3); return castIron = turning(new T.MeshStandardMaterial({ vertexColors: true, normalMap: tex['s-shop-iron_n'], roughnessMap: tex['s-shop-iron_r'], metalnessMap: tex['s-shop-iron_r'], metalness: .45, roughness: .95, side: T.DoubleSide })); };
const TEX = ['s-shop-lime', 's-shop-lime_n', 's-shop-lime_r', 's-shop-floor', 's-shop-floor_n', 's-shop-floor_r', 's-shop-duck', 's-shop-duck_n', 's-shop-iron_n', 's-shop-iron_r', 's-shop-maize', 'j-photo'];
const solid = (to, g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };

/** Where feet have gone for a hundred years the boards are pale, under his bales and boxes they are not. */
function trodden(r) {
  const n = 96, a = new Uint8Array(n * n * 4), ways = PAIRS.map(([p, q]) => [...NODES[p], ...NODES[q]]), under = Object.values(BOXES);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = lerp(r.x0, r.x1, i / (n - 1)), z = lerp(r.z0, r.z1, j / (n - 1)); let d = 9; for (const [ax, az, bx, bz] of ways) { const ex = bx - ax, ez = bz - az, k = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1); d = min(d, hypot(x - ax - ex * k, z - az - ez * k)); } let g = .84 - .5 * soft(d, .15, 1.1); for (const [bx, bz, w, h] of under) if (abs(x - bx) < w / 2 && abs(z - bz) < h / 2) g = .22; const k = (j * n + i) * 4; a[k] = 0; a[k + 1] = 255 * g; a[k + 2] = 0; a[k + 3] = 255; }
  const t = new T.DataTexture(a, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

// ---------- the shaft ---------------------------------------------------------------------------------------------------------------------------
const WHEEL = .20; // all belts run as fast as the rim of the wheels on the long shaft
/** A wheel of cast iron with a flat rim and five spokes, about its own axis at 0. */
function wheel(p, at, r, wide = .085, spokes = 5) {
  const h = wide / 2, t = .012, n = r > .12 ? 18 : 12; p.as(BLACK).turn([[r - t, -h], [r, -h * .9], [r, h * .9], [r - t, h], [r - t, -h]], [0, at, 0], V(0, 1, 0), n).turn([[.03, -h * 1.1], [.052, -h * 1.1], [.052, h * 1.1], [.03, h * 1.1]], [0, at, 0], V(0, 1, 0), 6);
  if (r > .12) { p.hide = [0, 1]; for (let i = 0; i < spokes; i++) { const w = i / spokes * 2 * PI; p.beam(cos(w) * (r + .04) / 2, at, sin(w) * (r + .04) / 2, r - .05, .018, .034, new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -w)); } p.hide = []; } else p.turn([[.04, 0], [r - t, 0]], [0, at, 0], V(0, 1, 0), n);
}
/** One belt round two wheels. axis: the way both turn about. Gives where it is after s metres: p on the belt, n away from the wheels. */
class Belt {
  constructor(axis, at, a, ra, b, rb) { // a, b: [y, the other way] of the two middles
    Object.assign(this, { axis, at, a, ra, b, rb }); const d = [b[0] - a[0], b[1] - a[1]], D = hypot(...d), f = Math.atan2(d[1], d[0]), g = Math.acos((ra - rb) / D), S = Math.sqrt(D * D - (ra - rb) ** 2); // in the plane (y, other)
    this.parts = [[ra * (2 * PI - 2 * g), a, ra, f + g], [S, a, ra, f - g, b, rb], [rb * 2 * g, b, rb, f - g], [S, b, rb, f + g, a, ra]]; this.long = this.parts.reduce((s, p) => s + p[0], 0);
  }
  /** Turning about x takes y to z, turning about z takes y to -x: [y, other] goes the right way round in both. */
  put(s, p, n) { s = ((s % this.long) + this.long) % this.long; let i = 0; while (i < 3 && s > this.parts[i][0]) s -= this.parts[i++][0]; const [l, c, r, w, e, q] = this.parts[i], W = e ? w : w + s / r, k = e ? s / l : 0, cy = cos(W), co = sin(W), y = e ? lerp(c[0] + r * cy, e[0] + q * cy, k) : c[0] + r * cy, o = e ? lerp(c[1] + r * co, e[1] + q * co, k) : c[1] + r * co; if (this.axis === 'x') { p.set(this.at, y, o); n.set(0, cy, co); } else { p.set(-o, y, this.at); n.set(-co, cy, 0); } return p; }
  ribbon(out, wide = .055) {
    const p = V(), n = V(), at = []; let s = 0; for (const [l, , , , e] of this.parts) { const m = e ? 3 : 9; for (let i = 0; i < m; i++) at.push(s + l * i / m); s += l; } at.push(this.long - 1e-5);
    at.forEach((s, i) => { this.put(s, p, n); for (const k of [-1, 1]) { const o = k * wide / 2; out.p.push(p.x + n.x * .003 + (this.axis === 'x' ? o : 0), p.y + n.y * .003, p.z + n.z * .003 + (this.axis === 'z' ? o : 0)); out.n.push(n.x, n.y, n.z); out.t.push(s, (k + 1) / 2, this.long); } if (i) { const b = out.p.length / 3 - 4; out.i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } });
  }
}
/** Tied to a belt by one end: five knots on a string. On a running belt it jumps, on a still one it hangs within half a second. */
class Rag {
  static N = 6; constructor(belt, from) { this.belt = belt; this.from = from; this.p = Array.from({ length: Rag.N }, () => V()); this.q = this.p.map(() => V()); this.n = V(); this.w = belt.axis === 'x' ? X : Z; this.fresh = true; }
  step(dt, go) {
    const { p, q, n } = this, N = Rag.N, L = .24 / (N - 1); this.belt.put(this.from + go, p[0], n); p[0].addScaledVector(n, .008); if (this.fresh) { this.fresh = false; for (let i = 1; i < N; i++) { p[i].copy(p[0]); p[i].y -= L * i; q[i].copy(p[i]); } }
    const keep = Math.exp(-dt * 5.5); for (let i = 1; i < N; i++) { const a = p[i], b = q[i], vx = (a.x - b.x) * keep, vy = (a.y - b.y) * keep, vz = (a.z - b.z) * keep; b.copy(a); a.x += vx; a.y += vy - 9.8 * dt * dt; a.z += vz; }
    for (let k = 0; k < 5; k++) for (let i = 1; i < N; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = hypot(dx, dy, dz) || 1e-4, f = (d - L) / d * (i === 1 ? 1 : .5); b.x -= dx * f; b.y -= dy * f; b.z -= dz * f; if (i > 1) { a.x += dx * f; a.y += dy * f; a.z += dz * f; } }
  }
  /** Two tails of one strip, 4 cm wide. */
  draw(P, N, o) { const { p, w } = this, d = Rag.t ??= V(), m = Rag.m ??= V(); for (let t = 0; t < 2; t++) for (let i = 0; i < Rag.N; i++) { d.copy(p[min(i + 1, Rag.N - 1)]).sub(p[max(0, i - 1)]).normalize(); m.crossVectors(w, d); const s = i / (Rag.N - 1), mid = (t ? 1 : -1) * (.004 + .019 * s), half = .013 + .005 * s, lift = (t ? .012 : -.010) * s * s; for (const k of [-1, 1]) { const j = o + (t * Rag.N + i) * 2 + (k > 0 ? 1 : 0), a = mid + k * half; P.setXYZ(j, p[i].x + w.x * a + m.x * lift, p[i].y + w.y * a + m.y * lift, p[i].z + w.z * a + m.z * lift); N.setXYZ(j, m.x, m.y, m.z); } } }
}

// ---------- the sky, the field and the road -----------------------------------------------------------------------------------------------------
const DAY = `uniform float uDay, uTime, uCar; vec3 day(vec3 a, vec3 b, vec3 c) { return mix(mix(a, b, clamp(uDay, 0., 1.)), c, clamp(uDay - 1., 0., 1.)); }`;
const outside = (u, vertexShader, fragmentShader, o = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: T.DoubleSide, ...o });
const ROADX = 59.5, GROUND = -1.15, headlight = c => 3.8 + (-15.8 + 26 * clamp(c, 0, 1)) * 4.68; // z of the car on the far road, from north to south: seen from the window it stands where the light of the lead comes from

// ---------- the two flaps -----------------------------------------------------------------------------------------------------------------------
/** The two flaps over the platform. On their own as well: the yard of the mill shows them from outside. open: 0..1. */
export class Flaps {
  static needs = { tex: ['s-shop-floor', 's-shop-floor_n', 's-shop-floor_r', 's-shop-iron_n', 's-shop-iron_r'] }; open = 0;
  constructor(assets) {
    const g = this.g = new T.Group(), { tex } = assets, boards = wood(tex), metal = iron(tex);
    this.two = [0, 1].map(i => {
      const o = new T.Group(), w = new Stuff(), m = new Stuff(), s = i ? -1 : 1, W = 1.04, box = (p, x0, x1, y, z0, z1, h) => p.beam(s * (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0); w.roll = dice(31 + i); w.as(OILED);
      // seven boards. A grating in the middle ones lets the air in, and a little sky
      const at = [0, .15, .30, .45, .60, .75, .90, W]; for (let k = 0; k < 7; k++) { const [a, b] = [at[k] + .003, at[k + 1] - .003]; if (k > 2 && k < 5) { box(w, a, b, .03, -1.095, -.52, .034); box(w, a, b, .03, .52, 1.095, .034); } else box(w, a, b, .03, -1.095, 1.095, .034); }
      w.as(DARK); for (const z of [-.86, .86]) box(w, .05, 1.0, -.002, z - .06, z + .06, .03); for (const z of [-.49, .49]) box(w, .05, 1.0, -.002, z - .045, z + .045, .03);
      m.as(BLACK); for (const x of [.485, .56, .635, .71]) m.box(s * (x - .073 + .075), .03, 0, .012, .022, 1.02); for (const z of [-.25, 0, .25]) m.box(s * .6, .026, z, .31, .010, .03);
      for (const z of [-.86, .86]) { m.box(s * .36, .052, z, .72, .008, .055); m.turn([[.016, -.05], [.016, .05]], [0, .05, z], Z, 8); for (const x of [.14, .4, .64]) m.turn([[.012, 0], [.011, .006], [0, .008]], [s * x, .056, z], V(0, 1, 0), 6); } m.turn([[.030, -.006], [.042, -.006], [.042, .006], [.030, .006], [.030, -.006]], [s * .92, .058, 0], V(0, 1, 0), 14);
      solid(o, w.geometry(), boards); solid(o, m.geometry(), metal); o.position.x = i ? 1.05 : -1.05; g.add(o); return o;
    });
  }
  update() { this.two.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * this.open * 1.9; }); }
}

// ---------- the rooms ---------------------------------------------------------------------------------------------------------------------------
const SLOT = [-1.60, -1.40, 2.74, 3.26]; // the belt from his machine goes through the wall here
const PANES = [-10.6, -8.2, -3.8, -1.4, 8.1, 10.7].map(z => [z - .75, z + .75, 2.30, 3.02]); // the small windows of the gallery, high up
export class Shop {
  static needs = { tex: TEX };
  run = 1; light = 1; sewn = 0; hatch = 0; day = 0; car = 0; doors = Object.fromEntries(Object.keys(DOOR).map(k => [k, 0])); rooms = {}; turned = 0;
  constructor(assets) {
    const { tex } = assets, g = this.g = new T.Group(); this.u = { uDay: { value: 0 }, uCar: { value: 0 }, uTime: air.uTime, uNoise: air.uNoise, uGo: { value: 0 }, uAt: { value: 0 }, uLight: { value: 1 } }; this.metal = iron(tex);
    const lots = this.lots = {}; for (const k in ROOM) { g.add(this.rooms[k] = new T.Group()); lots[k] = { lime: new Pile(), floor: new Pile(), wood: new Stuff(), iron: new Stuff(), glow: new Stuff(), belts: [], rags: [] }; lots[k].wood.roll = dice(40 + k.length); }
    for (const k in ROOM) this.shell(k, ROOM[k], lots[k]); this.roofs(lots); this.lamps(lots); this.shafts_(lots); this.tools(lots.table); this.picture(tex, lots.table); this.hatches(lots.press, tex); this.outdoors(tex);
    this.boards = wood(tex); const beltSkin = this.beltSkin(), linen = new T.MeshStandardMaterial({ color: 0xbdb8ab, roughness: .95, side: T.DoubleSide }); this.glass = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); this.linen = [];
    for (const k in ROOM) {
      const r = ROOM[k], to = this.rooms[k], l = lots[k]; solid(to, l.lime.geometry(), surface(tex, 'lime', 'brick', { kind: 'WALL', room: r, tint: [.80, .80, .79], bump: 1.15 })); solid(to, l.floor.geometry(), surface(tex, 'floor', 'floor', { kind: 'FLOOR', room: r, paint: trodden(r), tint: k === 'press' ? [.68, .66, .63] : [.74, .72, .69], sat: .85 }), false);
      solid(to, l.wood.geometry(), this.boards); solid(to, l.iron.geometry(), this.metal).customDepthMaterial = ironShade; if (l.glow.p.length) solid(to, l.glow.geometry(), this.glass, false).receiveShadow = false;
      if (l.belts.length) { const o = { p: [], n: [], t: [], i: [] }; for (const b of l.belts) b.ribbon(o, b.wide); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); q.setAttribute('loop', new T.Float32BufferAttribute(o.t, 3)); q.setIndex(o.i); solid(to, q, beltSkin); }
      const n = l.rags.length, per = Rag.N * 4, q = new T.BufferGeometry(), idx = []; q.setAttribute('position', new T.BufferAttribute(new Float32Array(n * per * 3), 3).setUsage(T.DynamicDrawUsage)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * per * 3), 3).setUsage(T.DynamicDrawUsage)); for (let a = 0; a < n; a++) for (let t = 0; t < 2; t++) for (let i = 0; i + 1 < Rag.N; i++) { const b = a * per + (t * Rag.N + i) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } q.setIndex(idx); const m = solid(to, q, linen); m.frustumCulled = false; this.linen.push({ rags: l.rags, P: q.attributes.position, N: q.attributes.normal, room: to });
    }
    this.flakes(); this.leaves(tex); this.canvas(tex); this.halos(); delete this.lots; this.update(0);
  }

  // ---- walls, floors, frames
  shell(k, r, { lime, floor: boards, wood: w, iron: m }) {
    const long = k === 'gallery' || k === 'press'; boards.sheet('y', 0, 1, r.x0, r.x1, r.z0, r.z1, [], long);
    for (const [axis, at, face, a, b] of [['x', r.x0, 1, r.z0, r.z1], ['x', r.x1, -1, r.z0, r.z1], ['z', r.z0, 1, r.x0, r.x1], ['z', r.z1, -1, r.x0, r.x1]]) {
      const doors = Object.entries(DOOR).filter(([, e]) => e.along === axis && (axis === 'x' ? abs(e.x0 - at) < .02 || abs(e.x1 - at) < .02 : abs(e.z0 - at) < .02 || abs(e.z1 - at) < .02) && (axis === 'x' ? e.z0 > a - .1 && e.z1 < b + .1 : e.x0 > a - .1 && e.x1 < b + .1)).map(([n, e]) => axis === 'x' ? [e.z0, e.z1, n] : [e.x0, e.x1, n]).sort((p, q) => p[0] - q[0]), holes = doors.map(([p, q]) => [p - .034, q + .034, -.1, HIGH + .034]), east = k === 'gallery' && axis === 'x' && at === r.x1, panes = east ? [[WINDOW.z0, WINDOW.z1, WINDOW.y0, WINDOW.y1], ...PANES] : [];
      if (axis === 'z' && (k === 'table' && face > 0 || k === 'cotton' && face < 0)) holes.push(SLOT); holes.push(...panes); lime.sheet(axis, at, face, a, b, 0, r.h, holes);
      const put = (u0, u1, y0, y1, deep, ends = []) => { w.hide = [2, (axis === 'x' ? 0 : 4) + (face < 0), ...ends]; const n = at + face * deep / 2; axis === 'x' ? w.beam(n, (y0 + y1) / 2, (u0 + u1) / 2, deep, y1 - y0, u1 - u0) : w.beam((u0 + u1) / 2, (y0 + y1) / 2, n, u1 - u0, y1 - y0, deep); w.hide = []; };
      // a tarred skirting, and a frame round every door
      w.as(TAR); const ENDS = axis === 'x' ? [4, 5] : [0, 1]; let u = a; for (const [p, q] of [...doors, [b + .095, 0]]) { if (p - .095 - u > .05) { for (let s = u; s < p - .1; s += 4) { put(s, min(s + 4, p - .095), 0, .15, .020, ENDS); put(s, min(s + 4, p - .095), .15, .168, .012, ENDS); } } u = q + .095; }
      w.as(OILED); for (const [p, q] of doors) { put(p - .095, p - .004, 0, HIGH + .004, .022); put(q + .004, q + .095, 0, HIGH + .004, .022); put(p - .12, q + .12, HIGH + .004, HIGH + .115, .028); }
      if (east) for (const [y0, y1] of [[-.3, .3], [r.h - .3, r.h + .3]]) m.as(BLACK).quad([at + .06, y0, a - .3], [at + .06, y0, b + .3], [at + .06, y1, b + .3], [at + .06, y1, a - .3], [1, 0, 0], [0, 0], [1, 0], [1, 1], [0, 1]); // no headlight gets in where the wall meets floor and ceiling
      if (east) for (const [z0, z1, y0, y1] of panes) this.window(lime, w, m, r.x1, z0, z1, y0, y1);
    }
    // the lining of a door and its worn sill: each room makes its own half of the wall
    for (const e of Object.values(DOOR)) for (const f of [0, 1]) {
      const x = e.along === 'x', out = f ? .3 : -.3, mx = (e.x0 + e.x1) / 2, mz = (e.z0 + e.z1) / 2, qx = x ? (f ? e.x1 : e.x0) + out : mx, qz = x ? mz : (f ? e.z1 : e.z0) + out; if (qx < r.x0 || qx > r.x1 || qz < r.z0 || qz > r.z1) continue;
      const dx = e.x1 - e.x0, dz = e.z1 - e.z0, cx = mx + (x ? (f - .5) * dx / 2 : 0), cz = mz + (x ? 0 : (f - .5) * dz / 2), seam = (x ? 0 : 4) + 1 - f, wx = x ? dx / 2 : .034, wz = x ? .034 : dz / 2; w.as(OILED);
      for (const s of [-1, 1]) { w.hide = [2, 3, seam, (x ? 4 : 0) + (s > 0)]; w.beam(cx + (x ? 0 : s * (dx / 2 + .017)), HIGH / 2, cz + (x ? s * (dz / 2 + .017) : 0), wx, HIGH, wz); }
      w.hide = [3, seam, x ? 4 : 0, x ? 5 : 1]; w.beam(cx, HIGH + .017, cz, x ? dx / 2 : dx + .068, .034, x ? dz + .068 : dz / 2); w.hide = [2, seam, x ? 4 : 0, x ? 5 : 1]; w.as(PALE).beam(cx + (x ? (f - .5) * .01 : 0), -.004, cz + (x ? 0 : (f - .5) * .01), x ? dx / 2 + .01 : dx, .016, x ? dz : dz / 2 + .01); w.hide = [];
    }
  }
  /** A deep opening with round bars, limewashed up to the iron. */
  window(lime, w, m, x, z0, z1, y0, y1) {
    const d = .30, big = z1 - z0 > 2; for (const [z, f] of [[z0, 1], [z1, -1]]) lime.sheet('z', z, f, x, x + d, y0, y1); lime.sheet('y', y1, -1, x, x + d, z0, z1); lime.quad([x, y0, z0], [x + d, y0 + .05, z0], [x + d, y0 + .05, z1], [x, y0, z1], [-.16, .98, 0], [0, z0], [d, z0], [d, z1], [0, z1]);
    if (big) w.as(PALE).beam(x + .02, y0 - .012, (z0 + z1) / 2, .22, .034, z1 - z0 + .16); m.as(BLACK); const n = Math.round((z1 - z0) / (big ? .20 : .19)); for (let i = 1; i < n; i++) m.turn([[.014, y0], [.014, y1]], [x + .15, 0, z0 + (z1 - z0) * i / n], V(0, 1, 0), big ? 7 : 4); for (const y of big ? [y0 + .5, y1 - .5] : [(y0 + y1) / 2]) { m.hide = [1, 4, 5]; m.box(x + .15, y, (z0 + z1) / 2, .012, .048, z1 - z0); if (big) { m.hide = [1, 2, 3]; for (let i = 1; i < n; i++) m.beam(x + .143, y, z0 + (z1 - z0) * i / n, .012, .020, .020); } m.hide = []; }
  }

  // ---- what is overhead. Every room has a roof of its own, one knows it by that too
  roofs({ table, cotton, gallery, press, choir }) {
    const boards = (l, r, along, holes = [], y = r.h) => l.wood.as(WHITE).sheet('y', y, -1, r.x0, r.x1, r.z0, r.z1, holes, along);
    { const r = ROOM.table, w = table.wood; boards(table, r, false); w.hide = [3, 4, 5]; for (let x = r.x0 + .25; x < r.x1; x += .5) w.beam(x, r.h - .07, 0, .07, .14, 9); w.hide = [0, 1]; w.as(DARK); for (const z of [-1.5, 1.5]) w.beam(0, r.h - .24, z, 13, .20, .22); w.hide = []; table.iron.as(BLACK); for (const z of [-1.5, 1.5]) for (const x of [-4.3, 0, 4.3]) { table.iron.box(x, r.h - .24, z - .114, .06, .30, .008); table.iron.box(x, r.h - .24, z + .114, .06, .30, .008); table.iron.box(x, r.h - .344, z, .06, .008, .236); } }
    { const r = ROOM.cotton, w = cotton.wood; boards(cotton, r, true); w.hide = [0, 1, 3]; for (let z = r.z0 + .3; z < r.z1; z += .55) w.beam(0, r.h - .08, z, 13, .16, .075); w.hide = [4, 5]; w.as(DARK); for (const x of [-4.6, -1.7, 1.2, 4.1]) { w.beam(x, r.h - .30, -8.9, .26, .28, 8.2); for (const [z, s] of [[r.z0, 1], [r.z1, -1]]) { w.beam(x, r.h - .85, z + s * .07, .20, .86, .14); w.beam(x, r.h - .72, z + s * .42, .14, .14, .92, new T.Quaternion().setFromAxisAngle(X, s * -.80)); } } w.hide = []; }
    { const r = ROOM.gallery, w = gallery.wood; boards(gallery, r, true); w.hide = [0, 1, 3]; w.as(DARK); for (let i = 0; i < 11; i++) { const z = r.z0 + .85 + i * 2.38; w.beam((r.x0 + r.x1) / 2, r.h - .10, z, r.x1 - r.x0, .20, .18); for (const [x, s] of [[r.x0, 1], [r.x1, -1]]) w.beam(x + s * .055, r.h - .30, z, .11, .22, .15); } w.hide = []; }
    { const r = ROOM.choir, w = choir.wood; boards(choir, r, false); w.hide = [3, 4, 5]; w.as(DARK); for (let i = 0; i < 7; i++) { const x = -13.1 + i * 2.8; w.beam(x, r.h - .13, 8.65, .20, .26, 7.7); for (const [z, s] of [[r.z0, 1], [r.z1, -1]]) { w.hide = [3, s > 0 ? 4 : 5]; w.beam(x, r.h - .92, z + s * .07, .16, 1.32, .14); w.hide = []; w.beam(x, r.h - 1.62, z + s * .10, .20, .09, .20); w.hide = LONG; let a = [r.h - 1.35, .14]; for (const b of [[r.h - .86, .34], [r.h - .50, .66], [r.h - .26, 1.12]]) { w.bar([x, a[0], z + s * a[1]], [x, b[0], z + s * b[1]], .13, .12); a = b; } w.hide = [3, 4, 5]; } } w.hide = []; }
    { // flat arches of brick between black girders, and a piece of plain boards round the hatch
      const r = ROOM.press, P = PLATFORM, w = press.wood, m = press.iron, x0 = r.x0, x1 = r.x1, cx = (x0 + x1) / 2, W = x1 - x0, zs = -10.28, n = 9, b = (r.z1 - zs) / n, up = .20; w.as(WHITE).sheet('y', r.h, -1, x0, x1, r.z0, zs, [[P.x0, P.x1, P.z0, P.z1]], false);
      for (let i = 0; i < n; i++) { const z0 = zs + i * b; for (let k = 0; k < 7; k++) { const f = t => [z0 + b * t, r.h - up + up * (1 - (2 * t - 1) ** 2)], [za, ya] = f(k / 7), [zb, yb] = f((k + 1) / 7), l = hypot(zb - za, yb - ya); press.lime.quad([x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], [0, -(zb - za) / l, (yb - ya) / l], [x0, za], [x1, za], [x1, zb], [x0, zb]); } m.as(BLACK); m.hide = [0, 1, 2, 3]; m.box(cx, r.h - up - .10, z0, W, .20, .014); m.hide = [0, 1]; m.box(cx, r.h - up - .20, z0, W, .018, .15); m.hide = []; }
      for (let i = 0; i <= n; i += 1) for (const [x, s] of [[x0, 1], [x1, -1]]) if (i < n) m.turn([[0, .032], [.032, .024], [.12, 0]], [x, r.h - .62, zs + i * b], V(s, 0, 0), 8);
      for (const z of [P.z0 - .06, P.z1 + .06]) w.as(OILED).beam((P.x0 + P.x1) / 2, r.h - .02, z, 2.34, .16, .12); for (const x of [P.x0 - .06, P.x1 + .06]) w.beam(x, r.h - .02, (P.z0 + P.z1) / 2, .12, .16, 2.2);
    }
  }

  // ---- lamps
  lamps(lots) {
    const shade = (l, [x, y, z], r, k = 1) => { const h = r * .62; l.iron.as(GREEN).turn([[.020, h + .10], [.035, h + .08], [.036, h + .02], [r * .42, h], [r * .80, h * .52], [r + .003, .008], [r + .004, -.004]], [x, y, z], undefined, 15); l.iron.as(BRASS).turn([[.012, h + .13], [.018, h + .125], [.018, h + .098]], [x, y, z], undefined, 8);
      const g = l.glow, inside = [[r - .002, .000, .30], [r * .79, h * .50, .55], [r * .41, h - .006, 1.0], [.030, h + .01, 1.2]]; for (let i = 0; i < 3; i++) { const a = inside[i], b = inside[i + 1], at = g.c.length; g.as([1, 1, 1]).turn([[a[0], a[1]], [b[0], b[1]]], [x, y, z], undefined, 15); for (let j = at; j < g.c.length; j += 3) { const t = ((j - at) / 3) % 2 ? b[2] : a[2]; g.c[j] = .62 * t * k; g.c[j + 1] = .46 * t * k; g.c[j + 2] = .27 * t * k; } } g.as([3.4 * k, 2.5 * k, 1.35 * k]).add(new T.SphereGeometry(r * .20, 8, 4), M4().makeTranslation(x, y + .012, z)); };
    this.spots = []; for (const [id, r, k = id] of [['table', .20], ['cotton', .24], ['press', .24], ['press2', .20, 'press'], ['choir', .22], ['choir2', .20, 'choir'], ['gallery', .19]]) { const p = LAMPS[id], l = lots[k], h = ROOM[k].h - (k === 'press' ? .1 : k === 'gallery' ? 0 : .14); shade(l, p, r); l.iron.as(CORD).pipe([[p[0], p[1] + r * .62 + .12, p[2]], [p[0], h, p[2]]], .0045, false, 0, 4); l.iron.as(CHALK).turn([[0, -.045], [.030, -.04], [.05, 0]], [p[0], h, p[2]], undefined, 10); this.spots.push([k, p, r]); }
    // over his needle: a small one on an arm of brass pipe
    const n = LAMPS.needle, l = lots.table; shade(l, [n[0], n[1] + .005, n[2]], .085, .9); l.iron.as(BRASS).pipe([[.80, 1.50, -4.495], [.80, 1.50, -4.36], [.52, 1.62, -4.10], [n[0], 1.60, n[2]], [n[0], n[1] + .15, n[2]]], .0075, false, .05, 8); l.iron.turn([[.04, 0], [.038, .012], [.012, .016]], [.80, 1.50, -4.5], Z, 14); this.spots.push(['table', n, .07]);
  }

  // ---- shafts, wheels, belts, rags
  shafts_(lots) {
    const R = .032, line = (k, axis, y, at, u0, u1, wheels, rests, top) => { // one straight piece in one room
      const p = new Stuff(), m = lots[k].iron, dir = axis === 'x' ? X : Z, place = u => axis === 'x' ? [u, y, at] : [at, y, u]; p.as([.15, .155, .16]).turn([[0, u0], [R, u0], [R, u1], [0, u1]], [0, 0, 0], undefined, 8); // turned about y here, laid down below
      const n = Math.ceil((u1 - u0) / .1); p.as(CHALK); for (let i = 0; i < n; i++) { const f = t => { const w = t * PI / 4, u = u0 + t * .1; return [[cos(w) * (R + .0012), min(u, u1), sin(w) * (R + .0012)], [cos(w) * (R + .0012), min(u + .044, u1), sin(w) * (R + .0012)], [cos(w), 0, sin(w)]]; }, a = f(i), b = f(i + 1); p.quad(a[0], b[0], b[1], a[1], [cos((i + .5) * PI / 4), 0, sin((i + .5) * PI / 4)], [0, 0], [.1, 0], [.1, .1], [0, .1]); }
      for (const [u, r, wide] of wheels) wheel(p, u, r, wide);
      m.spun(p, axis, axis === 'x' ? [0, y, at] : [at, y, 0]);
      for (const u of rests) { const [x, , z] = place(u), h = top - y; m.as(BLACK).turn([[.034, -.05], [.064, -.04], [.064, .04], [.034, .05]], [x, y, z], dir, 8); if (typeof top !== 'number') continue; for (const s of [-1, 1]) { const o2 = s * (.05 + min(.16, h * .3)); m.hide = LONG; m.bar(axis === 'x' ? [x, y, z + s * .05] : [x + s * .05, y, z], axis === 'x' ? [x, top, z + o2] : [x + o2, top, z], .045, .016); } m.hide = [3]; m.box(x, top - .008, z, axis === 'x' ? .09 : .2 + min(.32, h * .6), .016, axis === 'x' ? .2 + min(.32, h * .6) : .09); m.hide = []; m.turn([[.014, 0], [.020, .045], [0, .05]], [x, y + .055, z], undefined, 5); }
    };
    const box = (k, x, y, z, h = .34) => { const m = lots[k].iron.as(BLACK); m.box(x, y, z, .30, h, .30); for (const s of [-1, 1]) { m.box(x, y + s * h * .3, z, .33, .022, .33); m.turn([[.10, 0], [.05, .035]], [x + s * .15, y, z], V(s, 0, 0), 12); m.turn([[.10, 0], [.05, .035]], [x, y, z + s * .15], V(0, 0, s), 12); } };
    const plate = (k, axis, x, y, z, s) => lots[k].iron.as(BLACK).turn([[.034, .018], [.15, .010], [.155, 0]], [x, y, z], axis === 'x' ? V(s, 0, 0) : V(0, 0, s), 12);
    const Y = SHAFT.y, sz = SHAFT.z, sx = SHAFT.x, C = -4.25; // C: the short shaft over his machine
    // a wheel that only keeps the belt tight hangs in the belt with a weight under it
    const tight = (k, b, r) => { const m = lots[k].iron, [y, o] = b.b, dir = b.axis === 'x' ? X : Z, at = b.axis === 'x' ? [b.at, y, o] : [-o, y, b.at], q = new Stuff(); wheel(q, 0, r, .06); m.spun(q, b.axis, at, WHEEL / r); for (const s of [-1, 1]) { const e = V(...at).addScaledVector(dir, s * .045); m.as(BLACK).bar([e.x, e.y + .02, e.z], [e.x, e.y - r - .05, e.z], .022, .007); } const e = V(...at); m.box(e.x, e.y - r - .05, e.z, b.axis === 'x' ? .10 : .024, .010, b.axis === 'x' ? .024 : .10); m.turn([[0, -.17], [.052, -.16], [.055, -.06], [.012, -.035], [.010, 0]], [e.x, e.y - r - .05, e.z], undefined, 10); };
    const belt = (rooms, b, wide = .055, rag = null, from = 0) => { b.wide = wide; for (const k of rooms) lots[k].belts.push(b); if (rag) lots[rag].rags.push(new Rag(b, from), new Rag(b, from + b.long / 2)) /* one of the two is always in sight */; return b; };
    // the long shaft along x, through three rooms
    line('press', 'x', Y, sz, -14, -6.66, [[-9, WHEEL]], [-12.4, -8.1], ROOM.press.h - .40); line('cotton', 'x', Y, sz, -6.64, 6.64, [[-1.5, WHEEL]], [-4.6, -1.7 + .45, 1.6, 4.1], ROOM.cotton.h - .16); line('gallery', 'x', Y, sz, 6.66, 14, [[11.4, WHEEL]], [8.3, 12.9], ROOM.gallery.h);
    // the long shaft along z, through the other three
    line('cotton', 'z', Y, sx, -12.5, -4.66, [[-7.15, WHEEL]], [-11.4, -8.3], ROOM.cotton.h - .16); line('table', 'z', Y, sx, -4.64, 4.64, [], [-1.5, 1.5], ROOM.table.h - .34); line('choir', 'z', Y, sx, 4.66, 12, [[7, WHEEL]], [6.2, 10.4], ROOM.choir.h); box('cotton', sx, Y, sz);
    for (const [k, x, s] of [['press', -6.8, -1], ['cotton', -6.5, 1], ['cotton', 6.5, -1], ['gallery', 6.8, 1]]) plate(k, 'x', x, Y, sz, s); for (const [k, z, s] of [['cotton', -4.8, -1], ['table', -4.5, 1], ['table', 4.5, -1], ['choir', 4.8, 1]]) plate(k, 'z', sx, Y, z, s);
    // his foot: from the wheel of the machine up to a short shaft on the wall, and through the wall to the long one
    line('table', 'x', Y, C, -1.78, .70, [[-1.5, .16], [.42, WHEEL, .06]], [-1.0, .12], null); for (const x of [-1.0, .12]) { const m = lots.table.iron.as(BLACK); m.box(x, Y - .06, -4.36, .05, .02, .28); m.box(x, Y - .12, -4.49, .07, .42, .02); m.bar([x, Y - .30, -4.48], [x, Y - .07, -4.26], .03, .012); }
    { const w = [lots.table.wood, lots.cotton.wood]; for (const q of w) { q.as(OILED); for (const x of [SLOT[0] + .01, SLOT[1] - .01]) q.beam(x, Y, -4.65, .02, .52, .34); for (const y of [SLOT[2] + .01, SLOT[3] - .01]) q.beam(-1.5, y, -4.65, .2, .02, .34); } }
    belt(['table', 'cotton'], new Belt('x', -1.5, [Y, sz], WHEEL, [Y, C], .16), .055, 'cotton', .3); belt(['table'], new Belt('x', .42, [Y, C], WHEEL, [.95, -4.1], .075), .034, 'table', .5);
    { const b = belt(['cotton'], new Belt('z', -7.15, [Y, -sx], WHEEL, [.72, -sx], .13), .055, 'cotton', 1.1), m = lots.cotton.iron, q = new Stuff(); wheel(q, 0, .13, .075); q.as(STEEL).turn([[0, -.2], [.018, -.2], [.018, .09], [0, .09]], [0, 0, 0], undefined, 8); m.spun(q, 'z', [sx, .72, b.at], WHEEL / .13); m.as(BLACK); for (const s of [-1, 1]) m.bar([sx + s * .16, .02, b.at + .10], [sx, .72, b.at + .10], .05, .02); m.box(sx, .01, b.at + .10, .46, .02, .08); }
    tight('gallery', belt(['gallery'], new Belt('x', 11.4, [Y, sz], WHEEL, [1.95, sz], .10), .055, 'gallery', .4), .10);
    { const b = belt(['press'], new Belt('x', -9, [Y, sz], WHEEL, [1.35, sz + .06], .15), .055, 'press', .6), m = lots.press.iron, q = new Stuff(); wheel(q, 0, .15, .075); q.as(STEEL).turn([[0, -.09], [.018, -.09], [.018, .09], [0, .09]], [0, 0, 0], undefined, 8); m.spun(q, 'x', [b.at, 1.35, sz + .06], WHEEL / .15); m.as(BLACK); for (const s of [-1, 1]) m.bar([b.at + s * .075, 1.35, sz + .04], [b.at + s * .075, 1.35, -5.68], .02, .06); }
    tight('choir', belt(['choir'], new Belt('z', 7, [Y, -sx], WHEEL, [1.95, -sx], .10), .055, 'choir', .2), .10);
    // three side shafts, so that one sees a belt from every corner: along the wall of the press hall, over the heads of the choir, before the barred window
    box('press', -7.12, Y, sz); line('press', 'z', Y, -7.12, sz, 2.6, [[-1.2, .15]], [-3.4, 1.6], ROOM.press.h - .40); tight('press', belt(['press'], new Belt('z', -1.2, [Y, 7.12], .15, [2.42, 7.12], .08), .05, 'press', .1), .08);
    box('choir', sx, Y, 5.25); line('choir', 'x', Y, 5.25, sx, 1.6, [[-.2, .15]], [-4.9, .7], ROOM.choir.h - .26); tight('choir', belt(['choir'], new Belt('x', -.2, [Y, 5.25], .15, [2.55, 5.25], .07), .05, 'choir', .3), .07);
    box('gallery', 14.12, 3.15, sz, .52); line('gallery', 'z', 3.27, 14.18, sz, 6.6, [[5.56, .11]], [-2.6, 1.0, 6.2], ROOM.gallery.h); tight('gallery', belt(['gallery'], new Belt('z', 5.56, [3.27, -14.18], .11, [1.45, -14.18], .07), .045, 'gallery', .7), .07);
  }
  beltSkin() { const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .62, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { uGo: this.u.uGo, uNoise: air.uNoise }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 loop; varying vec3 vLoop;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLoop = loop;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGo; uniform sampler2D uNoise; varying vec3 vLoop;').replace('#include <map_fragment>', `
      float L = vLoop.z, at = mod(vLoop.x - uGo, L), v = vLoop.y; vec4 n = texture2D(uNoise, vec2(at * .9, v * .06)), k = texture2D(uNoise, vec2(at * 6., v * .8)); vec3 c = mix(vec3(.095, .052, .028), vec3(.26, .155, .080), n.r * .75 + k.g * .25); c *= mix(.55, 1., smoothstep(0., .10, min(v, 1. - v)));
      float j = abs(at - .12), lace = step(j, .035) * step(.35, fract(v * 5. + .5 * step(at, .12))) * step(.12, v) * step(v, .88); c = mix(c, vec3(.36, .31, .23), lace); c *= mix(.35, 1., smoothstep(.0015, .004, j)); c = mix(c, vec3(.42, .34, .24), step(abs(mod(at, .42) - .21), .022) * .6); /* pale places at even steps, so that one sees it run */ diffuseColor.rgb = c;`); }; m.customProgramCacheKey = () => 'belt'; return m; }

  // ---- his board of tools: each hangs on its nail in its own outline. One is empty
  tools({ wood: w, iron: m }) {
    const [cx, cy, z] = [1.6, 1.55, -4.5]; w.as([.17, .22, .235]); for (let i = 0; i < 5; i++) { w.hide = [0, 1, 4]; w.beam(cx, cy - .28 + i * .14, z + .012, 1.2, .1395, .024); } w.hide = [4]; w.as(DARK); for (const s of [-1, 1]) { w.beam(cx, cy + s * .355, z + .017, 1.25, .024, .034); w.beam(cx + s * .612, cy, z + .017, .024, .70, .034); } w.hide = [];
    const f = z + .0245, nail = (x, y) => m.as(STEEL).turn([[.0016, 0], [.0016, .020], [.0044, .0215], [0, .023]], [x, y, f], Z, 5), hang = (x, y, out, parts) => { const p = [cx + x, cy + y, f + .0006]; m.as(CHALK).line(out, p); for (const [tone, pts, deep, off = .004, holes] of parts) m.as(tone).cut(pts, [p[0], p[1], f + off], deep, holes); }, up = (pts) => pts.concat(pts.slice().reverse().map(([x, y]) => [-x, y])), tall = (...a) => up(a);
    { const head = [[-.052, .075], [-.052, .098], [-.02, .104], [.028, .104], [.058, .092], [.058, .082], [.028, .076], [.012, .074]], out = [[-.056, .070], [-.056, .102], [-.02, .108], [.030, .108], [.062, .096], [.062, .078], [.013, .070], [.013, -.09], [.016, -.13], [.010, -.142], [-.010, -.142], [-.016, -.13], [-.013, -.09], [-.013, .070]]; hang(-.49, .06, out, [[HAFT, tall([.009, .10], [.010, -.05], [.014, -.12], [.009, -.138]), .016], [STEEL, head, .022, .001]]); nail(cx - .49 + .024, cy + .06 + .062); nail(cx - .49 - .024, cy + .06 + .062); }
    const loops = (s, r) => [ring(-s, -.052, r, r * 1.35, 12), ring(s, -.052, r, r * 1.35, 12)], scissors = (x, y, k) => { const q = a => a.map(([u, v]) => [u * k, v * k]), [l, r] = loops(.021, .0125), [L, R] = loops(.021, .019), blade = s => [[-.009 * s, -.02], [0, .015], [.0005 * s, .098], [.004 * s, .06], [.009 * s, .012], [.005 * s, -.03]]; const out = [[0, .102], [.010, .02], [.010, -.024], [.030, -.024], [.044, -.040], [.044, -.066], [.030, -.082], [.012, -.082], [0, -.066], [-.012, -.082], [-.030, -.082], [-.044, -.066], [-.044, -.040], [-.030, -.024], [-.010, -.024], [-.010, .02]]; hang(x, y, q(out).map(([u, v]) => [u, -v]), [[STEEL, q(blade(1)).map(([u, v]) => [u, -v]), .003], [STEEL, q(blade(-1)).map(([u, v]) => [u, -v]), .003, .007], [BLACK, q(L).map(([u, v]) => [u, -v]), .005, .004, [q(l).map(([u, v]) => [u, -v])]], [BLACK, q(R).map(([u, v]) => [u, -v]), .005, .004, [q(r).map(([u, v]) => [u, -v])]]]); m.as(BRASS).turn([[.0045, 0], [.004, .003], [0, .004]], [cx + x, cy + y, f + .010], Z, 8); nail(cx + x - .021 * k, cy + y + .056 * k); }; scissors(-.335, .10, .95); scissors(-.225, .13, .70);
    { const out = [[-.022, .11], [-.010, .118], [.010, .118], [.022, .11], [.026, .05], [.012, .015], [.024, -.03], [.028, -.085], [.020, -.09], [0, -.03], [-.020, -.09], [-.028, -.085], [-.024, -.03], [-.012, .015], [-.026, .05]].map(([x, y]) => [x, -y]); hang(-.105, .11, out, [[BLACK, [[-.012, -.015], [.012, -.015], [.024, .03], [.026, .084], [.020, .086], [.012, .04], [0, .012], [-.012, .04], [-.020, .086], [-.026, .084], [-.024, .03]], .009], [STEEL, [[-.012, -.012], [-.020, -.05], [-.016, -.105], [0, -.114], [.016, -.105], [.020, -.05], [.012, -.012]], .008]]); nail(cx - .105 - .001, cy + .11 + .016); }
    // the empty one: tailor's shears, 24 cm. They lie beside his elbow
    { const o = [[.004, -.128], [.012, -.06], [.015, -.004], [.013, .022], [.030, .036], [.044, .062], [.042, .096], [.026, .112], [.010, .104], [.003, .080], [-.006, .082], [-.012, .100], [-.026, .106], [-.040, .092], [-.042, .066], [-.030, .040], [-.012, .022], [-.014, -.004], [-.010, -.06]], p = [cx + .055, cy + .09, f + .0006]; m.as(CHALK).line(o, p, 0, .0045); m.line(ring(.023, .072, .010, .021, 14), p, 0, .003); m.line(ring(-.025, .072, .008, .016, 14), p, 0, .003); nail(p[0] + .023, p[1] + .088); }
    for (const [i, x] of [.17, .215, .26].entries()) { const l = .055 + i * .012; hang(x, .13 - i * .006, tall([.008, .055], [.010, .02], [.005, -.004], [.0025, -l - .02]), [[HAFT, tall([.0065, .052], [.009, .02], [.005, 0]), .013], [STEEL, tall([.0016, .002], [.0004, -l - .016]), .003, .008]]); nail(cx + x, cy + .13 - i * .006 + .058); }
    { const out = tall([.012, .088], [.013, -.012], [.007, -.03], [.024, -.050], [.027, -.074], [.016, -.096]); hang(.355, .10, out, [[HAFT, tall([.009, .084], [.010, .01], [.005, -.016]), .014], [STEEL, Array.from({ length: 48 }, (_, i) => { const a = i * PI / 24, r = i % 2 ? .0265 : .0225; return [cos(a) * r, sin(a) * r - .072]; }), .002, .010]]); nail(cx + .355, cy + .10 + .072); }
    { const c = ring(.0, 0, .085, .115, 14, -1.25, 1.35), d = ring(0, 0, .055, .10, 14, -1.25, 1.35).reverse(), pts = c.concat(d).map(([x, y]) => [x - .055, y]); hang(.50, .07, pts, [[BRASS, pts, .003, .006]]); nail(cx + .50 - .002, cy + .07 + .083); }
    hang(-.17, -.17, [[-.36, -.017], [.36, -.017], [.36, .017], [-.36, .017]], [[[.42, .31, .17], [[-.36, -.017], [.36, -.017], [.36, .017], [-.36, .017]], .006]]); for (let i = 1; i < 72; i++) { const x = cx - .53 + i * .01, y = cy - .153, l = i % 10 ? i % 5 ? .006 : .010 : .016, z = f + .0103; m.as(BLACK).quad([x - .0004, y - l, z], [x + .0004, y - l, z], [x + .0004, y, z], [x - .0004, y, z], [0, 0, 1], [0, 0], [.01, 0], [.01, .01], [0, .01]); } nail(cx - .50, cy - .17); nail(cx + .16, cy - .17);
    { const out = [[-.05, -.03], [.05, -.03], [.056, 0], [.05, .03], [-.05, .03], [-.056, 0]]; hang(.42, -.19, [[-.055, .035], [.055, .035], [.055, -.032], [.016, -.036], [.014, -.115], [-.014, -.115], [-.016, -.036], [-.055, -.032]], [[HAFT, tall([.010, 0], [.012, -.108]), .018], [[.33, .22, .12], out, .046, .001]]); nail(cx + .42 + .03, cy - .19 - .036); nail(cx + .42 - .03, cy - .19 - .036); }
    for (let i = 0; i < 4; i++) { const x = .26 + .022 * i - .03, l = .06 + .015 * i; hang(x, -.20, tall([.0022, .03], [.0028, .02], [.0008, -l]), [[STEEL, tall([.0016, .03], [.0022, .02], [.0003, -l]), .003, .003]]); nail(cx + x, cy - .20 + .030); }
  }

  /** The photograph of 1928 over his machine. One white stitch over every face but the two children's. */
  picture(tex, { iron: m }) {
    const at = [-.55, 1.75, -4.498], o = photograph(tex['j-photo'], .7); o.position.set(...at); this.rooms.table.add(o); m.as(CHALK); for (const [px, py, l, a] of [[518, 238, .030, .22], [328, 232, .026, -.30], [78, 205, .024, .15], [772, 220, .028, -.18], [990, 190, .022, .34]]) { const x = at[0] + (px / 1024 - .5) * PHOTO[0], y = at[1] + (.5 - py / 737) * PHOTO[1], z = at[2] + .0098, [u, v] = [cos(a) * l / 2, sin(a) * l / 2]; m.bar([x - u, y - v, z + .0006], [x + u, y + v, z + .0006], .0017, .0014); }
    m.as(BRASS).turn([[.003, 0], [.003, .018], [.007, .019], [.006, .023], [0, .024]], [at[0], at[1] + .262, -4.5], Z, 8); for (const s of [-1, 1]) m.as(CORD).bar([at[0], at[1] + .262, -4.488], [at[0] + s * .17, at[1] + .192, -4.488], .0022, .0022);
  }

  // ---- the hatch, and what hangs above it
  hatches({ lime, wood: w }, tex) {
    const P = PLATFORM, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2, x0 = P.x0 - .42, x1 = P.x1 + .42, y0 = P.up + .06, y1 = P.up + 1.2; w.as(WHITE); for (const [x, f] of [[x0, 1], [x1, -1]]) w.sheet('x', x, f, P.z0, P.z1, y0, y1); for (const [z, f] of [[P.z0, 1], [P.z1, -1]]) w.sheet('z', z, f, x0, x1, y0, y1); w.sheet('y', y0, 1, x0, P.x0, P.z0, P.z1); w.sheet('y', y0, 1, P.x1, x1, P.z0, P.z1);
    this.flaps = new Flaps({ tex }); this.flaps.g.position.set(cx, P.up, cz); this.rooms.press.add(this.flaps.g);
  }
  outdoors(tex) {
    const u = this.u, G = this.rooms.gallery, sky = outside(u, 'varying vec3 vAt; void main() { vAt = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.); }', `uniform sampler2D uNoise; varying vec3 vAt; ${DAY} ${STARS}
      void main() { vec3 n = normalize(vAt - cameraPosition); float y = n.y, a = atan(n.z, n.x), low = exp(-max(0., y) * 5.); vec3 c = mix(day(vec3(.010, .018, .042), vec3(.13, .15, .19), vec3(.105, .105, .145)), day(vec3(.050, .070, .115), vec3(.30, .33, .36), vec3(1.9, .52, .11)), low);
        vec2 q = vec2(a * .8 + uTime * .0012, y * 2.6 + .1), o = n.xz / (.3 + max(y, 0.)) + uTime * .0012; float w = texture2D(uNoise, q * vec2(.35, 1.)).r * .6 + texture2D(uNoise, q * vec2(.9, 2.7) + .3).g * .4; w = mix(w, texture2D(uNoise, o * vec2(.55, .9)).r * .6 + texture2D(uNoise, o * vec2(1.7, 2.6) + .3).g * .4, smoothstep(.45, .7, y)); /* straight up the clouds lie flat: round the pole they would all run into one point */ float cl = smoothstep(.42, .72, w); c = mix(c, day(vec3(.026, .034, .055), vec3(.21, .225, .25), vec3(1.15, .40, .24)) * (.6 + .8 * low), cl * .75);
        float px = length(fwidth(n)); c += stars(n, 58., px, .0017, 1.1) * (1. - cl) * smoothstep(.04, .2, y) * (1. - clamp(uDay, 0., 1.)); 
        float t = .012 + .016 * texture2D(uNoise, vec2(a * .9, .37)).r + .006 * texture2D(uNoise, vec2(a * 7., .11)).g; c = mix(c, day(vec3(.008, .012, .019), vec3(.075, .085, .09), vec3(.16, .045, .03)), smoothstep(px, -px, y - t)); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`); const plain = (g, m, to = G) => { const o = new T.Mesh(g, m); o.frustumCulled = false; to.add(o); return o; };
    this.sky = plain(new T.CylinderGeometry(150, 150, 150, 40, 1, true, .15, PI - .3).translate(14, 60, 0), sky); this.up = plain(new T.PlaneGeometry(4, 3.2).rotateX(PI / 2).translate((PLATFORM.x0 + PLATFORM.x1) / 2, PLATFORM.up + 1.22, (PLATFORM.z0 + PLATFORM.z1) / 2), sky, this.rooms.press);
    // the ground, the bank of the road with its posts, and the strip of maize before it
    const p = new Stuff(), flat = (x0, x1, y0, y1, z0, z1) => p.quad([x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], [0, 1, 0], [0, 0], [1, 0], [1, 1], [0, 1]); p.as([.35, .30, .22]); flat(14.85, 55, GROUND, GROUND, -150, 150); p.as([.42, .40, .28]); flat(55, 57.4, GROUND, .62, -150, 150); p.as([1.05, .95, .80]); flat(57.4, 62, .62, .62, -150, 150); p.as([.3, .3, .2]); flat(62, 160, .5, -.5, -150, 150); p.as([.16, .14, .12]); for (let z = -98; z < 110; z += 19) { p.box(63.4, 3.9, z, .22, 6.8, .22); p.box(63.4, 6.7, z, .14, .14, 1.9); }
    plain(p.geometry(), outside(u, 'attribute vec3 color; varying vec3 vAt, vC; void main() { vAt = position; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `uniform sampler2D uNoise; uniform float uAt; varying vec3 vAt, vC; ${DAY} void main() { float d = vAt.z - uAt, n = texture2D(uNoise, vAt.xz * .05).r * .5 + texture2D(uNoise, vAt.xz * .31).g * .5; vec3 c = vC * (.55 + .9 * n) * day(vec3(.026, .036, .060), vec3(.22, .24, .26), vec3(.62, .20, .09)); c += vC * vec3(1.7, 1.25, .75) * uCar * exp(-abs(vAt.x - 60.) * .22) * smoothstep(-1., 3., d) * exp(-max(0., d) * .075) * .8; c = mix(c, day(vec3(.020, .030, .050), vec3(.24, .27, .30), vec3(.75, .22, .08)), smoothstep(30., 170., length(vAt.xz)) * .8); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`)); tex['s-shop-maize'].wrapT = T.ClampToEdgeWrapping; const q = new T.BufferGeometry(), P = [], U = [], I = []; [[16.9, 0], [17.9, .37], [19, .71], [20.3, .13], [22, .52], [24.2, .9], [26.6, .27], [29, .64]].forEach(([x, o], i) => { const b = P.length / 3, h = 2.75 * (1 + .06 * sin(i * 7)), y = GROUND + .02 * i; for (const [z, v] of [[-34, 0], [40, 0], [40, 1], [-34, 1]]) { P.push(x, y + v * h, z); U.push(z / 6.67 + o, v, i); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('at', new T.Float32BufferAttribute(U, 3)); q.setIndex(I);
    plain(q, outside({ ...u, map: { value: tex['s-shop-maize'] } }, 'attribute vec3 at; varying vec3 vAt, vU; void main() { vAt = position; vU = at; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `uniform sampler2D map, uNoise; uniform float uAt; varying vec3 vAt, vU; ${DAY} void main() { vec2 q = vU.xy; float w = texture2D(uNoise, vec2(vAt.z * .035 - uTime * .035, uTime * .02 + vU.z * .13)).r - .5; q.x += w * .050 * q.y * q.y; q.y *= 1. + .34 * (texture2D(uNoise, vec2(vAt.z * .11 + vU.z * .37, vU.z * .21)).g - .35); vec4 t = texture2D(map, q); if (t.a < .45) discard; float far = vU.z / 7.; vec3 c = t.rgb * t.r * day(vec3(.10, .14, .19), vec3(.42, .45, .38), vec3(.62, .22, .09)) * mix(.12, 1., q.y * q.y) * mix(.75, 1., far) + day(vec3(.004, .006, .010), vec3(.03, .035, .04), vec3(.10, .03, .012)) * far * 2.;
      float eye = cameraPosition.z + (vAt.z - cameraPosition.z) / max(1., vAt.x - cameraPosition.x) * (59.5 - cameraPosition.x); /* where on the road one looks through this leaf */ c += vec3(1.5, 1.1, .62) * uCar * (.10 + t.r) * q.y * (exp(-pow((eye - uAt) / 7., 2.)) * .9 + .025 * exp(-abs(eye - uAt) * .04)); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`)); // two headlights, with the damp air round them
    const lights = card(3); lights.setAttribute('id', new T.InstancedBufferAttribute(new Float32Array([0, 1, 2]), 1)); this.cars = plain(lights, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute float id; uniform float uAt; varying vec2 v; varying float k; void main() { v = uv * 2. - 1.; k = id; vec4 e = viewMatrix * vec4(${ROADX.toFixed(1)}, 1.55, uAt + (id < 1.5 ? (id - .5) * 1.5 : 0.), 1.); e.xy += position.xy * (id < 1.5 ? 3.4 : 26.); gl_Position = projectionMatrix * e; }`, fragmentShader: `${DAY} varying vec2 v; varying float k; void main() { float r = length(v); vec3 c = vec3(1., .86, .60) * uCar * (k < 1.5 ? exp(-r * r * 160.) * 9. + exp(-r * 7.) * 1.3 * (1. - r) : exp(-r * 4.5) * .16 * max(0., 1. - r)); gl_FragColor = vec4(max(vec3(0.), c), 1.); }` }));
  }

  // ---- doors
  leaves(tex) {
    this.leaf = {}; this.under = {}; const grow = (v, k) => v.map(a => a * k), glow = new T.ShaderMaterial({ uniforms: { k: { value: 1 } }, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float k; varying vec2 v; void main() { float a = max(0., v.y); gl_FragColor = vec4(vec3(.30, .20, .10) * k * (exp(-a * 9.) * .9 + .10 * exp(-a * 2.5)) * (1. - a) * (1. - smoothstep(.70 - .25 * a, 1., abs(v.x))), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); let n = 0;
    for (const [k, e] of Object.entries(DOOR)) {
      const across = e.along === 'x', wide = across ? e.z1 - e.z0 : e.x1 - e.x0, o = new T.Group(); if (k !== 'tp') {
        // thick on the side it opens to, so that it clears its frame at every angle
        const s = across ? -1 : 1, off = across ? .045 : .012, x0 = across ? -.036 : 0, x1 = wide - off - .009, y0 = .012, y1 = HIGH - .008, w = new Stuff(), m = new Stuff(), row = (n * 5 % 12) * ROW, u0 = n * .5, t = .030, back = s * .008, front = s * (.008 + t); w.roll = dice(60 + n); n++; o.position.set(across ? e.x0 : e.x0 + off, 0, across ? e.z0 + off : e.z0); o.userData.yaw = across ? -PI / 2 : 0;
        const face = (z, f) => w.as(grow(OILED, 1.6)).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, f], ...[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [y + u0, x + row + .04])); face(front, s); face(back, -s); for (const x of [x0, x1]) w.beam(x + (x === x0 ? .001 : -.001), (y0 + y1) / 2, (front + back) / 2, .002, y1 - y0, t); for (const y of [y0, y1]) w.beam((x0 + x1) / 2, y + (y === y0 ? .001 : -.001), (front + back) / 2, x1 - x0, .002, t);
        w.as(grow(OILED, 1.3)); const b = back - s * .011; for (const y of [.25, 1.25, 2.06]) w.beam((x0 + x1) / 2, y, b, x1 - x0 - .06, .13, .022); w.bar([x0 + .12, .32, b], [x1 - .12, 1.18, b], .02, .115); // the boards turn their back to the side it opens to
        for (const y of [.25, 2.06]) { m.as(BLACK).cut([[x0, -.021], [.50, -.013], [.545, -.022], [.58, 0], [.545, .022], [.50, .013], [x0, .021]], [0, y, 0], .005, [], .001, M4().makeTranslation(0, y, front - (s < 0 ? .005 : 0))); m.turn([[.011, -.045], [.011, .045]], [across ? x0 + .004 : -.002, y, front], undefined, 8); for (const x of [.08, .24, .42]) m.turn([[.010, 0], [.006, .005], [0, .005]], [x, y, front + s * .005], V(0, 0, s), 6); }
        for (const [z, f] of [[front, s], [b - s * .011, -s]]) { m.as([.25, .165, .065]); if (f === s) { m.box(x1 - .10, 1.18, z + f * .001, .085, .30, .003); for (const [u, v] of [[-.034, -.14], [.034, -.14], [-.034, .14], [.034, .14]]) m.as([.30, .20, .07]).turn([[.0045, 0], [0, .0028]], [x1 - .10 + u, 1.18 + v, z + f * .003], V(0, 0, f), 6); } else m.box(x1 - .13, 1.25, z + f * .0015, .10, .13, .003); }
        solid(o, w.geometry(), this.boards); solid(o, m.geometry(), this.metal); o.rotation.y = o.userData.yaw; this.g.add(this.leaf[k] = o);
      }
      // light from next door on the boards under a shut door
      const q = new Pile(), cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, a = wide / 2; for (const d of [-1, 1]) { const P = (u, v) => across ? [cx + d * v, .0075, cz + u] : [cx + u, .0075, cz + d * v]; q.quad(P(-a, .05), P(a, .05), P(a * 1.25, .75), P(-a * 1.25, .75), [0, 1, 0], [-1, 0], [1, 0], [1, 1], [-1, 1]); }
      const l = new T.Mesh(q.geometry(), glow.clone()); l.renderOrder = 2; this.g.add(this.under[k] = l);
    }
  }
  /** Sail cloth nailed over the way to the press hall, two halves with one long seam. It is ripped open from below. */
  canvas(tex) {
    for (const k of ['s-shop-duck', 's-shop-duck_n']) tex[k].repeat.set(1 / .16, 1 / .16); const m = new T.MeshStandardMaterial({ map: tex['s-shop-duck'], normalMap: tex['s-shop-duck_n'], roughness: .95, side: T.DoubleSide, color: 0xe6dfcf }), e = DOOR.tp, nx = 9, ny = 22, zm = (e.z0 + e.z1) / 2, half = (e.z1 - e.z0) / 2, g = new T.BufferGeometry(), n = (nx + 1) * (ny + 1) * 2, uv = new Float32Array(n * 2), at = [];
    for (let s = 0; s < 2; s++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = at.length; at.push([s ? 1 : -1, i / nx, j / ny]); uv[k * 2] = (s ? 1 : -1) * (1 - i / nx) * half; uv[k * 2 + 1] = j / ny * HIGH; } const idx = []; for (let s = 0; s < 2; s++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = s * (nx + 1) * (ny + 1) + j * (nx + 1) + i; s ? idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1) : idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); this.cloth = { g, at, e, zm, half, was: -1 }; const o = solid(this.g, g, m); o.frustumCulled = false; const N = 34, t = new T.InstancedMesh(new T.CylinderGeometry(.0024, .0024, .044, 3, 1, true), new T.MeshStandardMaterial({ color: 0xc4beb0, roughness: .9 }), N * 2); t.castShadow = false; t.frustumCulled = false; this.g.add(t); this.stitches = t; this.leaf.tp = new T.Group(); this.leaf.tp.userData.yaw = 0; this.leaf.tp.add(o, t); this.g.add(this.leaf.tp);
    const nails = new Stuff(); nails.as(BRASS); for (let i = 0; i < 18; i++) for (const s of [-1, 1]) nails.turn([[.0065, 0], [0, .0035]], [-6.545, .06 + i * .127, zm + s * (half - .008)], X, 5); for (let i = 0; i < 12; i++) nails.turn([[.0065, 0], [0, .0035]], [-6.545, HIGH - .012, zm - half + .05 + i * .1], X, 6); solid(this.leaf.tp, nails.geometry(), this.metal, false);
  }
  /** Where a point of the cloth is. side -1 or 1, s from its frame (0) to the seam (1), v from the floor (0) to the top (1). */
  hangs(side, s, v, out) {
    const { zm, half } = this.cloth, rip = this.sewn, tip = rip * 1.16, k = soft(tip - v, 0, .20) * (1 - soft(v, .84, 1)), y = v * HIGH + .012 * (1 - v), pull = s * (1 - .80 * k), fold = sin(s * PI * 4 + v * 1.7 + side) * .055 * k * soft(s, 0, .25), sag = sin(s * PI * .5) * .018 * sin(v * PI) * (1 - k); // shut it hangs a little from its nails
    return out.set(-6.548 - fold * (side > 0 ? 1 : .9) - k * .05 * s + sag * .6 + .004 * sin(v * 23 + side) * s * (1 - k) - .010 * k, y + .05 * k * s * (1 - v), zm + side * half * (1 - pull) + side * .0008);
  }
  rips() {
    const c = this.cloth; if (c.was === this.sewn) return; c.was = this.sewn; const P = c.g.attributes.position, a = this.a_ ??= V(), b = this.b_ ??= V(); c.at.forEach(([d, s, v], i) => { this.hangs(d, s, v, a); P.setXYZ(i, a.x, a.y, a.z); }); P.needsUpdate = true; c.g.computeVertexNormals();
    const N = this.stitches.count / 2, m = M4(), q = new T.Quaternion(), one = V(1, 1, 1), up = V(0, 1, 0), d = V(); for (let i = 0; i < N; i++) { const v = .012 + .976 * i / (N - 1), cut = soft(this.sewn * 1.16 - v, 0, .02); this.hangs(-1, .965, v, a); this.hangs(1, .965, min(1, v + .010), b); if (cut > .5) { b.copy(a); b.y -= .02; b.z -= .012; } a.x += .004; b.x += .004; d.subVectors(b, a); const l = d.length(); q.setFromUnitVectors(up, d.normalize()); m.compose(a.add(b).multiplyScalar(.5), q, one.set(1, max(.3, l / .043), 1)); this.stitches.setMatrixAt(i * 2, m); one.set(1, 1, 1); if (cut > .5) { this.hangs(1, .975, v, a); a.x += .004; a.y -= .008; m.compose(a, q.identity(), one.set(1, .3, 1)); } else { d.set(0, .0, 1); this.hangs(-1, .965, v, a); this.hangs(1, .965, v, b); a.x += .0035; b.x += .0035; d.subVectors(b, a).normalize(); q.setFromUnitVectors(up, d); m.compose(a.add(b).multiplyScalar(.5), q, one.set(.8, .9, .8)); } this.stitches.setMatrixAt(i * 2 + 1, m); } this.stitches.instanceMatrix.needsUpdate = true;
  }

  // ---- small things
  halos() { const d = new Uint8Array(64 * 64 * 4); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const r = hypot(i - 31.5, j - 31.5) / 31.5, k = max(0, 1 - r), v = 255 * (.75 * Math.exp(-r * 9) + .25 * Math.exp(-r * 3.2)) * soft(k, 0, .5); d.set([v, v, v, 255], (j * 64 + i) * 4); } const t = new T.DataTexture(d, 64, 64); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; this.haze = new T.SpriteMaterial({ map: t, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); for (const [k, p, r] of this.spots) { const s = new T.Sprite(this.haze); s.position.set(...p); s.scale.setScalar(r * 6); this.rooms[k].add(s); } }
  /** Cotton in the air of the store, only where its lamp shines. */
  flakes() { if (phone) return; const n = 170, q = card(n), roll = dice(17); q.setAttribute('seed', seeds(roll, n, 4)); const [lx, ly, lz] = LAMPS.cotton, m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 seed; uniform float uTime, uLight; varying vec2 v; varying float k; void main() { v = position.xy * 2.; vec3 p = vec3(mix(-6., 6., seed.x), 3.9 * fract(seed.y - uTime * (.012 + .012 * seed.w)), mix(-12.6, -5., seed.z)); p.xz += .22 * vec2(sin(uTime * .23 + seed.w * 40.), cos(uTime * .19 + seed.x * 31.)); vec3 d = p - vec3(${lx}, ${ly}, ${lz.toFixed(1)}); k = uLight * smoothstep(.1, .9, 1.4 - p.y / 3.6) * .9 / (1. + dot(d, d) * .28); vec4 e = viewMatrix * vec4(p, 1.); k *= smoothstep(.25, .8, -e.z); float r = mix(.004, .011, seed.w * seed.w), a = seed.y * 6. + uTime * .3; e.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * (position.xy * vec2(1., .45 + .5 * seed.x)) * r * 2.; gl_Position = projectionMatrix * e; }`, fragmentShader: 'varying vec2 v; varying float k; void main() { float r = length(v); gl_FragColor = vec4(vec3(1., .84, .62) * k * smoothstep(1., .2, r), 1.); }' }); const o = new T.Mesh(q, m); o.frustumCulled = false; this.rooms.cotton.add(o); }
  shows(set) { for (const k in this.rooms) this.rooms[k].visible = set.has(k); for (const [k, a, b] of NEXT) this.leaf[k].visible = this.under[k].visible = set.has(a) || set.has(b); }
  update(dt) {
    const u = this.u; this.turned += dt * this.run * 1.3 * 2 * PI; const go = this.turned * WHEEL; u.uGo.value = go; uTurn.value = this.turned;
    const h = min(dt, 1 / 30); for (const { rags, P, N, room } of this.linen) { if (!room.visible) continue; rags.forEach((r, i) => { if (h > 0) for (let k = 0; k < 2; k++) r.step(h / 2, go - (k ? 0 : dt * this.run * 1.3 * PI * WHEEL)); else r.step(1 / 240, go); r.draw(P, N, i * Rag.N * 4); }); P.needsUpdate = N.needsUpdate = true; }
    const lit = .10 + this.light; this.glass.color.setScalar(lit); this.haze.color.setRGB(.60 * lit, .42 * lit, .22 * lit); u.uLight.value = this.light; u.uDay.value = clamp(this.day, 0, 2); u.uCar.value = sin(PI * clamp(this.car, 0, 1)); u.uAt.value = headlight(this.car); this.cars.visible = this.car > 0 && this.car < 1;
    for (const k in this.leaf) { const o = this.leaf[k]; if (k !== 'tp') o.rotation.y = o.userData.yaw + this.doors[k] * 1.45; const s = (1 - soft(k === 'tp' ? this.sewn : this.doors[k], 0, .12)) * this.light; this.under[k].material.uniforms.k.value = s; } this.rips(); this.flaps.open = this.hatch; this.flaps.update(dt);
  }
}
const NEXT = Object.entries(DOOR).map(([k, e]) => { const at = (x, z) => Object.keys(ROOM).find(r => x > ROOM[r].x0 && x < ROOM[r].x1 && z > ROOM[r].z0 && z < ROOM[r].z1), x = (e.x0 + e.x1) / 2, z = (e.z0 + e.z1) / 2; return e.along === 'x' ? [k, at(e.x0 - .5, z), at(e.x1 + .5, z)] : [k, at(x, e.z0 - .5), at(x, e.z1 + .5)]; });
