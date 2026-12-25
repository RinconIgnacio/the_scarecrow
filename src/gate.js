// The farm gate across the track, everything that hangs on it, and the fence along the field. The story sets numbers from 0 to 1, update(dt) gives them their weight. Built by tools/build-gate.sh.
import * as T from 'three';
import { PI, UP, V, baked, clamp, lerp, soft } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dice } from './load.js';

const HINGE = -1.9, OPEN = 1.652, BOARD = [1.58, 1.196, 0], HOOK = V(1.869, 1.1106, .043), NAIL = V(1.985, 1.128, .144), LINKS = 34, PITCH = .038, FRAMES = 97, BODY = -.0905, SEAT = -.041, CROWN = .0235, LONG = .092, DOWN = V(0, -1, 0);

/** The earth heaped round the foot of a pole, and how high it stands at x, z: [x, z, where it starts, where it ends, how high]. */
const FEET = [[-2.05, 37, .10, .42, .055], [2.05, 37, .10, .42, .05]], wavy = (g, [X, Z]) => Math.sin(g * 2 + X * 7 + Z) * .5 + Math.sin(g * 5 + X * 3) * .3 + Math.sin(g * 3 - X) * .4, heap = (x, z, at) => { const g = Math.atan2(z - at[1], x - at[0]), t = clamp((Math.hypot(x - at[0], z - at[1]) - at[2]) / (at[3] * (1 + .28 * wavy(g, at)) - at[2]), 0, 1); return .022 + at[4] * (1 + .35 * wavy(g + 1, at)) * (1 - t) ** 1.7; };

/** Something that hangs. at: the angle, v: how fast it turns. */
const hang = (s, pull, drag, dt, force, stop = -9, back = .3) => { for (let t = dt; t > 1e-6; t -= 1 / 240) { const h = Math.min(t, 1 / 240); s.v += (force - pull * Math.sin(s.at) - drag * s.v) * h; s.at += s.v * h; if (s.at < stop) { s.at = stop; s.v = s.v < -.05 ? -back * s.v : 0; } } };

/** The chain comes off once, before anybody looks, and chain = 0..1 plays it back: where each link is, then the crown of the padlock and its foot, FRAMES times. */
function falls() {
  const n = LINKS + 2, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), out = new Float32Array(FRAMES * n * 3), K = LINKS, F = LINKS + 1, w = i => i < LINKS ? 1 : .09, put = (i, x, y, z) => { P[i * 3] = Q[i * 3] = x; P[i * 3 + 1] = Q[i * 3 + 1] = y; P[i * 3 + 2] = Q[i * 3 + 2] = z; };
  // tied: from the padlock round the end of the gate, behind both, round the post and back over the nail
  const way = [[1.862, 1.105, .05], [1.836, 1.03, .03], [1.834, .99, 0], [1.85, .985, -.034], [1.90, 1.0, -.07], [1.94, 1.02, -.118], [2.05, 1.03, -.122], [2.16, 1.045, -.118], [2.172, 1.055, 0], [2.16, 1.07, .118], [2.06, 1.09, .124], [NAIL.x, NAIL.y, NAIL.z], [1.93, 1.112, .10], [1.876, 1.106, .05]].map(p => V(...p)), c = new T.CatmullRomCurve3(way), v = V();
  for (let i = 0; i < LINKS; i++) { c.getPointAt(i / (LINKS - 1), v); put(i, v.x, v.y, v.z); } put(K, HOOK.x, HOOK.y, HOOK.z); put(F, HOOK.x, HOOK.y - .1, HOOK.z);
  let tied = true, held = true, grip = HOOK.clone(), lean = 0, rough = 0; const near = (i, x, y, z, k) => { const j = i * 3; P[j] += (x - P[j]) * k; P[j + 1] += (y - P[j + 1]) * k; P[j + 2] += (z - P[j + 2]) * k; };
  const pull = (a, b, long, least = 0) => { const i = a * 3, j = b * 3, x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6; if (d <= long && d >= least) return; const e = (d - (d > long ? long : least)) / d / (w(a) + w(b)), s = e * w(a), t = e * w(b); P[i] += x * s; P[i + 1] += y * s; P[i + 2] += z * s; P[j] -= x * t; P[j + 1] -= y * t; P[j + 2] -= z * t; };
  const out_ = (j, nx, ny, nz, d) => { P[j] += nx * d; P[j + 1] += ny * d; P[j + 2] += nz * d; const x = P[j] - Q[j], y = P[j + 1] - Q[j + 1], z = P[j + 2] - Q[j + 2], a = x * nx + y * ny + z * nz; Q[j] += (x - a * nx) * rough; Q[j + 1] += (y - a * ny) * rough; Q[j + 2] += (z - a * nz) * rough; };
  const solid = i => { const j = i * 3, r = i < LINKS ? .0095 : i === K ? .012 : .017; let x = P[j], y = P[j + 1], z = P[j + 2]; const g = y < .12 ? heap(x, z + 37, FEET[1]) + r : 0; if (y < g) { const v = Q[j + 1] - y; rough = .05; out_(j, 0, 1, 0, g - y); y = g; if (v > .004) Q[j + 1] = g - v * (i < LINKS ? .12 : .30); } rough = .0040;
    { const dx = x - 1.872, d = Math.sqrt(dx * dx + z * z), R = .0225 + r; if (d < R && d > 1e-6 && y > .12) { out_(j, dx / d, 0, z / d, R - d); x = P[j]; z = P[j + 2]; } }
    { const dx = x - 2.05, ax = Math.abs(dx), az = Math.abs(z), R = .106 + r; if (ax < R && az < R) { if (R - ax < R - az) out_(j, Math.sign(dx), 0, 0, R - ax); else out_(j, 0, 0, Math.sign(z), R - az); x = P[j]; z = P[j + 2]; } }
    if (x < 1.872) for (const b of [.955, .715, .475, .235]) { const dy = y - b, d = Math.sqrt(dy * dy + z * z), R = .0205 + r; if (d < R && d > 1e-6) out_(j, 0, dy / d, z / d, R - d); } };
  const step = (h, drag) => { for (let j = 0; j < n * 3; j++) { const d = P[j] - Q[j]; Q[j] = P[j]; P[j] += d * drag - (j % 3 === 1 ? 9.81 * h * h : 0); }
    for (let k = 0; k < 14; k++) { for (let i = 0; i < LINKS - 1; i++) pull(i, i + 1, PITCH, .021); for (let i = 0; i < LINKS - 2; i++) pull(i, i + 2, 9, .026); pull(LINKS - 1, K, .012); pull(K, F, .092, .092); if (tied) pull(0, K, .012); if (held) near(LINKS - 4, NAIL.x, NAIL.y, NAIL.z, 1); if (grip) { near(K, grip.x, grip.y, grip.z, 1); near(F, grip.x + .1 * lean, grip.y - .092, grip.z + lean, .5); } for (let i = 0; i < n; i++) solid(i); }
    for (let i = 0; i < LINKS - 3; i++) for (let j = i + 3; j < LINKS; j++) { const a = i * 3, b = j * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], q = x * x + y * y + z * z; if (q < .000196) { const e = (.014 - Math.sqrt(q)) * .5, u = y < 0 ? -1 : 1; P[a + 1] -= u * e; P[b + 1] += u * e; } } }; // they lie on each other
  for (let i = 0; i < 700; i++) step(1 / 400, .96); // it settles
  // Then the free end slips round the end of the gate and the rest runs after it round the post. A claw holds the padlock so long, and lets go of it at .5 s
  Q.set(P); tied = false; for (let f = 0; f < FRAMES; f++) { out.set(P, f * n * 3); for (let k = 0; k < 7; k++) { const t = (f + k / 7) / 60, e = soft(t, 0, .16); held = t < .16; if (t < .52) { grip.set(HOOK.x + .01 * e, HOOK.y + .022 * e, HOOK.z + .062 * e); lean = .03 * e; } else if (grip) { grip = null; for (const i of [K, F]) { Q[i * 3 + 2] -= .42 / 420; Q[i * 3] += .10 / 420; } } step(1 / 420, t > 1.1 ? .985 : .9995); if (!grip && P[F * 3 + 1] < .085 && P[K * 3 + 1] - P[F * 3 + 1] > .004) P[K * 3 + 2] -= .00012; /* it goes over on its back */ } }
  return out;
}

const SKIN_V = `attribute vec2 uv1; attribute vec4 color; varying vec2 vT; centroid varying vec2 vC, vWorn; varying vec3 vTint; flat varying float vKind; uniform vec3 uBlow;`;
// vC is where to look in the pictures, never outside the triangle. How fast it changes is asked of vT, which has no jumps at the edges
const SKIN_F = `uniform sampler2D tWood, tWoodN, tIron, tIronR, tWords; uniform float uLang; varying vec2 vT; centroid varying vec2 vC, vWorn; varying vec3 vTint; flat varying float vKind; vec2 gX, gY;
mat3 along(vec3 p, vec3 n, vec2 s, vec2 w) { vec3 a = dFdx(p), b = dFdy(p), q = cross(b, n), r = cross(n, a), x = q * s.x + r * w.x, y = q * s.y + r * w.y; float k = inversesqrt(max(max(dot(x, x), dot(y, y)), 1e-20)); return mat3(x * k, y * k, n); }
vec4 see(sampler2D t, vec2 at) { return textureGrad(t, at, gX, gY); }
float film(float hold, float gone, float w) { return smoothstep(gone - w, gone + w, hold); }`;
// What it is made of, by the number of its kind. Paint: how much of it is gone is a line drawn through the picture of what lasts longest, the softer the more of the picture lies in one pixel
const SKIN = `
gX = dFdx(vT); gY = dFdy(vT); int kind = int(vKind + .5); float ao = vWorn.x, worn = vWorn.y, rgh = .9, met = 0., up = dot(normalize(vNormal), viewMatrix[1].xyz); vec2 slope = vec2(0.); vec3 c;
if (kind < 2 || kind == 6) {
  float px = max(1., 512. * sqrt(max(dot(gX, gX), dot(gY, gY)))); vec2 e = vec2(px / 512., 0.); vec4 d = see(tIronR, vC), dx = see(tIronR, vC + e), dy = see(tIronR, vC + e.yx); vec3 r = see(tIron, vC).rgb;
  if (kind == 0) {
    float gone = mix(-.05, 1.05, worn) + .10 * up, w = .04 + .05 * min(3., log2(px)), p = film(d.r, gone, w), near = smoothstep(gone + .34, gone, d.r); vec3 g = vTint * (.72 + .30 * d.g + .35 * d.r);
    g = mix(g, dot(g, vec3(.3, .6, .1)) * vec3(1.06, 1.05, .90), .25 + .20 * max(0., up)); g = mix(g, r * 1.25, .85 * min(1., .80 * d.b + .55 * near * near)); /* the sun has bleached it, the rust runs over it and creeps under it */
    c = mix(r * (.85 + .4 * d.g), g, p); rgh = mix(.92, .60 + .20 * max(0., up) + .15 * d.b, p); slope = 1.15 / px * (mix(d.g * .8, .95 + d.g * .10, p) - vec2(mix(dx.g * .8, .95 + dx.g * .10, film(dx.r, gone, w)), mix(dy.g * .8, .95 + dy.g * .10, film(dy.r, gone, w))));
  } else { bool used = kind == 6; /* the key: dark, and where hands have rubbed it, it shines */ float bare = worn * smoothstep(.22, .72, d.g + worn * .42 - .10); c = mix(r * vTint * (.75 + .5 * d.b), (used ? vec3(.40, .37, .33) : vec3(.30, .28, .255)) * (.45 + .9 * d.g), bare * .80); met = (used ? .95 : .55) * bare * bare; rgh = mix(.86, used ? .36 : .42, bare); slope = 1.6 / px * (d.g - vec2(dx.g, dy.g)) * (1. - .5 * bare); }
} else if (kind == 3) { float s = vT.x * 2.1 - vT.y, k = abs(fract(s * 3.) * 2. - 1.), hair = fract(sin(dot(floor(vec2(vT.x * 40., vT.y * 9.)), vec2(12.9898, 78.233))) * 43758.5453); k = 1. - k * k; c = vTint * (.34 + .66 * k) * (.80 + .4 * hair); rgh = .95; }
else if (kind == 5) { vec2 q = vT * 2400.; float far_ = clamp(1.4 - 2400. * max(length(gX), length(gY)), 0., 1.), k = .5 + .5 * sin(q.x) * sin(q.y); c = vTint * mix(.8, .55 + .5 * k, far_) * (.75 + .5 * texture2D(tIronR, vT * 1.7).g); rgh = .97; }
else {
  vec4 n = see(tWoodN, vC); c = see(tWood, vC).rgb * vTint; slope = (n.xy * 2. - 1.) * 1.15; rgh = .93 - .10 * n.b;
  if (kind == 4) { vec2 q = vec2(vC.x, vC.y - .5 * uLang), e = vec2(1. / 1024., 0.); float p = see(tWords, q).r; vec2 b = p - vec2(see(tWords, q + e).r, see(tWords, q + e.yx).r); float bled = smoothstep(2.6, 5.5, c.r / max(c.b, .004)); vec3 w = vec3(.30, .28, .23) * (.76 + .40 * n.b); w = mix(w, w * vec3(.72, .44, .27), bled * .75); c = mix(c * .82, w, p * .95); slope = slope * (1. - .5 * p) + b * .9; rgh = mix(rgh, .74, p); }
  else { float p = worn * smoothstep(.62, .50, n.b + .20 * (1. - worn)); c = mix(c, vec3(.68, .65, .57) * (.70 + .55 * n.b), p); rgh = mix(rgh, .74, p); } /* the tag: the same paint, rubbed off where the wood stands up */
}
c *= mix(.36, 1., ao); diffuseColor.rgb = c;`;

export class Gate {
  static needs = { models: ['k-gate', 'w-grass'], tex: ['k-gate', 'k-gate_n', 'k-gate-iron', 'k-gate-iron_r', 'k-gate-words_r', 's-dirt', 's-dirt_n'] };
  swing = 0; chain = 0; lock = 0; turn = 0; push = 0;
  /** How hard the wind blows at the gate, 0..1. Nobody has to set it. */
  wind = 0;
  constructor(assets) {
    const { models, tex } = assets;
    const geo = this.geo = {}; for (const o of models['k-gate'].scene.children) { const e = geo[o.name] = new T.BufferGeometry(); o.updateMatrix(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 2], ['color', 4]]) { const a = o.geometry.attributes[k], f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); e.setAttribute(k, new T.BufferAttribute(f, n)); } e.setIndex(o.geometry.index); e.applyMatrix4(o.matrix); }
    this.u = { tWood: { value: tex['k-gate'] }, tWoodN: { value: tex['k-gate_n'] }, tIron: { value: tex['k-gate-iron'] }, tIronR: { value: tex['k-gate-iron_r'] }, tWords: { value: tex['k-gate-words_r'] }, uLang: { value: 0 }, uPx: { value: .001 }, uBlow: { value: V() } }; this.size = new T.Vector2(); const skin = this.skin(), g = this.g = new T.Group(), group = (to, x = 0, y = 0, z = 0) => { const e = new T.Group(); e.position.set(x, y, z); to.add(e); return e; }, mesh = (n, to) => { const o = new T.Mesh(geo[n], skin); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    mesh('posts', g); const leaf = this.leaf = group(g, HINGE); mesh('leaf', leaf); this.wide = { at: 0, v: 0, a: 0, was: 0, shake: 0, t: 9 };
    this.board = group(leaf, ...BOARD); mesh('board', this.board); this.flap = { at: 0, v: 0 };
    const row = this.row = new T.InstancedMesh(geo.link, skin, LINKS); row.castShadow = row.receiveShadow = true; row.frustumCulled = false; g.add(row); this.way = falls(); this.laid = -1;
    const l = this.padlock = group(g); mesh('lock', l); this.shackle = mesh('shackle', l); this.shackle.position.set(-CROWN, SEAT, 0); this.bow = { at: 0, v: 0 }; this.sway = { at: 0, v: 0 }; this.tilt = { at: 0, v: 0 };
    // the key: it and its little sign hang from the string, and the string from wherever its owner is
    const key = this.key = group(g), s = this.string = group(key); this.taut = mesh('string', s); this.slack = mesh('slack', s); this.metal = mesh('key', key); this.tag = mesh('tag', s); this.dangle = { at: 0, v: 0 }; this.lean = { at: 0, v: 0 }; this.spin = { at: 0, v: 0 }; this.in = false;
    this.p = V(); this.q = new T.Quaternion(); this.m = new T.Matrix4(); this.a = V(); this.b = V(); this.c = V(); this.time = 0; this.names = { lock: [l, V(0, BODY, .0163)], board: [this.board, V(-.006, -.482, .0645)], bar: [leaf, V(1.9, 1.2, 0)] };
    this.fence = this.rail(skin); this.fence.add(...this.feet(this.stands, assets)); this.update(0);
  }
  /** One material for all that is solid. */
  skin() {
    const m = new T.MeshStandardMaterial({ side: T.DoubleSide }); m.customProgramCacheKey = () => 'gate'; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_V).replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = vC = uv * 16.; vWorn = uv1; vTint = color.rgb * color.rgb * 1.6; vKind = floor(color.a * 255. + .5); if (vKind == 5.) { float h = uv1.y * .5, k = 1.2 - 1.2 * exp(-2.5 * uBlow.y) + .6 * uBlow.y * min(1., h * 5.) * sin(uBlow.x * 7.3 - h * 24. + position.x * 14.); transformed += h * vec3(.12 * uBlow.y * sin(uBlow.x * 5.1 + h * 19.), 1. - cos(k), sin(k)); }');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKIN_F).replace('#include <map_fragment>', SKIN).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rgh;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;').replace('#include <normal_fragment_maps>', 'normal = normalize(along(-vViewPosition, normal, gX, gY) * vec3(slope, 1.));')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; { vec3 g = reflectedLight.directDiffuse; reflectedLight.directDiffuse = g / (1. + .6 * max(g.r, max(g.g, g.b))); g = reflectedLight.directSpecular * smoothstep(.05, .6, ao); reflectedLight.directSpecular = g / (1. + .8 * max(g.r, max(g.g, g.b))); } /* two lamps from close by, and nothing burns out */');
    }; return m;
  }
  /** The fence: split poles, three strands with barbs. What is near the gate throws a shadow. At GAP somebody has trodden it down. */
  rail(skin) {
    const f = new T.Group(), roll = dice(9), { geo } = this, stands = this.stands = [...FEET], near = [], far = [[], [], [], []], o = new T.Object3D(), P = [], A = [], S = [], I = [], v = V(), HIGHS = [.42, .78, 1.14];
    const strand = (pts, r = 0) => { let run = 0; pts.forEach((q, i) => { v.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(); if (i) run += q.distanceTo(pts[i - 1]); for (const s of [-1, 1]) { P.push(q.x, q.y, q.z); A.push(v.x, v.y, v.z); S.push(s, r || .0025, r ? -1 : run); } const k = P.length / 3; if (i) I.push(k - 4, k - 3, k - 2, k - 3, k - 1, k - 2); }); };
    const barbs = pts => { let left = .05 + roll() * .08; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = a.distanceTo(b); for (; left < d; left += .115 + roll() * .03) { const c = V().lerpVectors(a, b, left / d), w = V().subVectors(b, a).normalize(), g = roll() * 6, u = V(0, Math.cos(g), Math.sin(g)).cross(w).normalize(), e = V().crossVectors(w, u); strand([c.clone().addScaledVector(w, -.006), c.clone().addScaledVector(w, .006)], .0040); for (const t of [u, e]) strand([c.clone().addScaledVector(t, -.017).addScaledVector(w, -.006), c.clone().addScaledVector(t, .017).addScaledVector(w, .006)], .0014); } left -= d; } };
    /* a pole at x, z: gives back where its three strands are held. to: the side they are nailed to */
    const pole = (x, z, to, turn = [(roll() - .5) * .13, roll() * 6, (roll() - .5) * .13]) => { const k = roll() * 4 | 0; o.position.set(x, -.02 - roll() * .05, z); o.rotation.set(turn[0], 0, turn[2]); o.updateMatrix(); const at = HIGHS.map(y => V(to[0] * .060, y + (roll() - .5) * .05, to[1] * .060).applyMatrix4(o.matrix)); o.rotateY(turn[1]); o.updateMatrix(); if (Math.hypot(x, z - 37) < 11) { near.push(geo[`stake${k}`].clone().applyMatrix4(o.matrix)); stands.push([x, z, .04, .19, .035]); } else far[k].push(o.matrix.clone()); return at; };
    const span = (a, b, close) => a.map((p, i) => { const q = b[i], n = close ? 9 : 4, sag = .02 + roll() * .06 + (roll() < .12 ? .12 : 0), pts = Array.from({ length: n + 1 }, (_, j) => { const t = j / n; return V().lerpVectors(p, q, t).setY(lerp(p.y, q.y, t) - sag * 4 * t * (1 - t)); }); strand(pts); if (close) barbs(pts); return pts; }), row = (from, list, to) => { let was = from, z0 = from[0]; for (const [x, z] of list) { const at = pole(x + (roll() - .5) * .10, z + (roll() - .5) * .10, to); span(was, at, Math.hypot(at[0].x, at[0].z - 37) < 7); was = at; z0 = at; } return z0; }, held = (x, z) => HIGHS.map(y => V(x, y + .02, z)), steps = (a, b, d) => Array.from({ length: Math.floor(Math.abs(b - a) / d) + 1 }, (_, i) => a + Math.sign(b - a) * d * i);
    row(held(2.10, 37.108), steps(5.1, 46, 3).map(x => [x, 37]), [0, 1]); for (const s of [-1, 1]) row(held(s * 2.165, 36.95), steps(33.8, -60, 3).map(z => [s * 2.3, z]), [-s, 0]);
    const a = pole(-3.2, 37, [0, 1], [.05, 1, .20]), b = pole(-5.6, 37, [0, 1], [-.04, 4, -.17]); const r = this.rag = new T.Mesh(geo.rag, skin); r.position.copy(span(held(-2.10, 37.108), a, true)[2][4]); r.castShadow = true; f.add(r); /* it lies over the middle of the top wire, beside the gap */ row(b, steps(-8.6, -48, 3).map(x => [x, 37]), [0, 1]);
    // the gap
    o.position.set(-4.42, 0, 36.98); o.rotation.set(.10, 2, .16); o.updateMatrix(); near.push(geo.stump.clone().applyMatrix4(o.matrix)); o.position.set(-4.36, .004, 36.62); o.rotation.set(0, 2.72, 0); o.updateMatrix(); near.push(geo.fallen.clone().applyMatrix4(o.matrix));
    a.forEach((p, i) => { const q = b[i], z = [36.78, 37.22, 36.98][i], c = new T.CatmullRomCurve3([p, V(-3.40 - .05 * i, p.y * .52, 37.04), V(-3.74 - .06 * i, .055, lerp(37, z, .7)), V(-4.10, .022, z), V(-4.62, .03, z + .10), V(-5.02, .035, z - .04), V(-5.30 + .05 * i, q.y * .42, 37.03), q], false, 'centripetal'), pts = c.getPoints(30); strand(pts); barbs(pts); });
    const one = new T.Mesh(mergeGeometries(near), skin); one.castShadow = one.receiveShadow = true; f.add(one); far.forEach((l, k) => { const e = new T.InstancedMesh(geo[`stake${k}`], skin, l.length); l.forEach((m, i) => e.setMatrixAt(i, m)); e.receiveShadow = true; e.frustumCulled = false; f.add(e); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('way', new T.Float32BufferAttribute(A, 3)); g.setAttribute('side', new T.Float32BufferAttribute(S, 3)); g.setIndex(I); const w = this.wires = new T.Mesh(g, this.wire()); w.frustumCulled = false; w.onBeforeRender = r => { r.getDrawingBufferSize(this.size); this.u.uPx.value = 1 / this.size.y; }; f.add(w); return f;
  }
  /** Earth heaped round the foot of each pole, and the dry grass no scythe gets at. It lies in the same picture as the ground of the field and fades out into it. */
  feet(at, { models, tex }) {
    const P = [], C = [], U = [], I = [], roll = dice(23), tufts = []; for (const at_ of at) { const [x, z, r, R] = at_, o = P.length / 3, big = R > .3, n = big ? 16 : 8, rows = big ? 6 : 3;
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const g = i / n * 2 * PI, t = j / rows, q = lerp(r, R * (1 + .28 * wavy(g, at_)), t), X = x + Math.cos(g) * q, Z = z + Math.sin(g) * q; P.push(X, heap(X, Z, at_) + (i % n ? (roll() - .5) * .005 * (1 - t) : 0), Z); U.push((X + 116) / 2.2, (90 - Z) / 2.2); const k = lerp(.09, .62, soft(t, .04, .85)); C.push(k, k * .92, k * .80, 1 - soft(t, .42, 1)); if (i && j) { const b = o + j * (n + 1) + i; I.push(b - n - 2, b - n - 1, b, b - n - 2, b, b - 1); } }
      if (big) for (let i = 0; i < 8; i++) { const g = (i + roll()) * .79, q = r * 1.42 + roll() ** 2 * .12, X = x + Math.cos(g) * q, Z = z + Math.sin(g) * q; tufts.push([X, heap(X, Z, at_) - .006, Z, roll() * 6, .6 + roll() * .8]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); const e = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex['s-dirt'], normalMap: tex['s-dirt_n'], normalScale: new T.Vector2(1.6, 1.6), vertexColors: true, transparent: true, roughness: 1 })); e.receiveShadow = true;
    const b = baked(models['w-grass'])[0], m = b.material.clone(), w = new T.InstancedMesh(b.geometry, m, tufts.length), o = new T.Object3D(); m.color.multiplyScalar(.62); tufts.forEach(([x, y, z, turn, k], i) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(k); o.updateMatrix(); w.setMatrixAt(i, o.matrix); }); w.receiveShadow = true; w.frustumCulled = false; return [e, w];
  }
  /** Wire: a ribbon that always turns to the eye, never thinner than a pixel, only fainter. From close by it is two wires twisted round each other. */
  wire() {
    const m = new T.MeshStandardMaterial({ color: 0x5d4c42, roughness: .62, metalness: .35, transparent: true, depthWrite: false, side: T.DoubleSide }); m.customProgramCacheKey = () => 'wire'; m.onBeforeCompile = s => { s.uniforms.uPx = this.u.uPx;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 way, side; varying vec3 vOver, vS; uniform float uPx;').replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); { vec3 a = mat3(modelViewMatrix) * way; vOver = normalize(cross(a, mvPosition.xyz)); float w = max(side.y, -mvPosition.z * uPx * 1.25 / projectionMatrix[1][1]); vS = vec3(side.x, side.y / w, side.z); mvPosition.xyz += vOver * side.x * w; } gl_Position = projectionMatrix * mvPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOver, vS;').replace('#include <color_fragment>', `diffuseColor.a *= min(1., vS.y * 1.15); float across = vS.x;\n { float near = step(0., vS.z) * smoothstep(.45, .9, vS.y), x = vS.x / vS.y, g = vS.z * 180., a = x - .5 * cos(g), b = x + .5 * cos(g), p = .25 - a * a, q = .25 - b * b; bool one = p > 0. && (q <= 0. || sqrt(p) + .5 * sin(g) > sqrt(q) - .5 * sin(g)); float e = max(0., one ? p : q); diffuseColor *= mix(vec4(1.), vec4(vec3(.35 + 1.3 * sqrt(e)), smoothstep(0., .09, e)), near); across = mix(across, clamp((one ? a : b) * 2., -1., 1.), near); }`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vOver * across + normalize(vViewPosition) * sqrt(max(0., 1. - across * across))), nonPerturbedNormal = normal; float faceDirection = 1.;'); }; return m;
  }
  /** The key is in the padlock, or wherever the story put it. */
  sits(on) { if (this.in === on) return; this.in = on; if (on) { this.padlock.add(this.key); this.key.position.set(0, BODY + .0012, .081); this.key.rotation.set(0, 0, 0); } }
  speaks(lang) { this.u.uLang.value = lang === 'es' ? 1 : 0; }
  /** Where 'lock', 'board' or 'bar' is in the world. The same Vector3 every time. */
  at(name) { const [o, p] = this.names[name]; o.updateWorldMatrix(true, false); return this.p.copy(p).applyMatrix4(o.matrixWorld); }
  update(dt) {
    dt = Math.min(dt, .1); this.time += dt; this.opens(dt); this.hangs(dt); this.lies();
  }
  /** The leaf on its hinges. Shut it has as much play as the chain leaves it; open it falls against its stop, comes back a little and falls again. */
  opens(dt) {
    const w = this.wide, s = clamp(this.swing, 0, 1), was = w.at, v0 = w.v;
    if (Math.abs(s - w.was) > .2 || !dt) { w.at = OPEN * s * s; w.v = 0; w.t = 9; }
    else if (s >= 1) { for (let t = dt; t > 1e-6; t -= 1 / 240) { const h = Math.min(t, 1 / 240); w.v += .30 * h; w.at += w.v * h; if (w.at > OPEN) { w.at = OPEN; if (w.v > .12) { w.shake = w.v; w.t = 0; } w.v = w.v > .04 ? -.24 * w.v : 0; } } }
    else if (s > 0) { const creak = .0035 * Math.sin(s * 95) * soft(s, 0, .03) * (1 - soft(s, .06, .3)); w.at = OPEN * s * s + creak; w.v = (w.at - was) / dt; }
    else { for (let t = dt; t > 1e-6; t -= 1 / 240) { const h = Math.min(t, 1 / 240); w.v += (this.push * 3.2 - 46 * w.at - 2.4 * w.v) * h; w.at += w.v * h; const slack = this.chain > 0 ? .05 : w.at > 0 ? .0150 : .0060; if (Math.abs(w.at) > slack) { w.at = slack * Math.sign(w.at); w.v *= -.5; } } }
    w.was = s; w.a = dt ? clamp((w.v - v0) / dt, -40, 40) : 0; w.t += dt; this.leaf.rotation.y = w.at; this.leaf.rotation.z = -.0022 * w.shake * Math.exp(-5 * w.t) * Math.sin(w.t * 47);
  }
  hangs(dt) {
    const { wide: w, wind, push, time: t } = this, gust = wind * wind * (.55 + .45 * Math.sin(t * .83) + .35 * Math.sin(t * 2.17 + 1.3) + .25 * Math.sin(t * 5.3 + 4)), side = wind * wind * (Math.sin(t * 1.31 + 2) + .6 * Math.sin(t * 3.7) + .4 * Math.sin(t * 7.9 + 1)); // the wind comes out of the field, towards her
    hang(this.flap, 18.7, .55, dt, w.a * 3 + gust * 2.6 + push * 9, 0, .32); this.board.rotation.x = -this.flap.at;
    const shut = this.chain ? 0 : 1; hang(this.sway, 89, 1.3, dt, shut * (side * 3 + w.a * 1.2)); hang(this.tilt, 89, 1.6, dt, shut * (w.a * 9 + gust * 2.5 + push * 8), 0, .35); hang(this.dangle, 58, .55, dt, side * 6 + push * 9 * shut); hang(this.lean, 58, .55, dt, gust * 5 + push * 7 * shut); hang(this.spin, 14, .7, dt, side * 3 + push * 6);
    this.blown = (this.blown ?? 0) + (Math.max(0, gust) * .30 + push * .5 - (this.blown ?? 0)) * (1 - Math.exp(-5 * dt)); this.u.uBlow.value.set(t, this.blown, 0);
    const b = this.bow, goal = .62 * this.lock; if (dt) for (let k = dt; k > 1e-6; k -= 1 / 240) { const h = Math.min(k, 1 / 240); b.v += ((goal - b.at) * 900 - b.v * 26) * h; b.at += b.v * h; if (b.at < 0) { b.at = 0; b.v *= -.3; } } else { b.at = goal; b.v = 0; } this.shackle.rotation.z = b.at;
  }
  /** Where link i of the chain is by now. After the links come the crown of the padlock and its foot. */
  place(i, o) { const { way } = this, n = LINKS + 2, x = clamp(this.chain, 0, 1) * (FRAMES - 1), f = Math.min(FRAMES - 2, x | 0), k = x - f, j = (f * n + i) * 3, r = j + n * 3; return o.set(lerp(way[j], way[r], k), lerp(way[j + 1], way[r + 1], k), lerp(way[j + 2], way[r + 2], k)); }
  /** The chain, the padlock at one end of it, and the key in that. */
  lies() {
    const { p, q, m, a, b, c, padlock: l, in: sits } = this;
    const tied = 1 - soft(this.chain, 0, .04), play = -3.77 * Math.sin(this.wide.at) * tied * (this.swing ? 0 : 1), drawn = this.chain + play * 9; this.place(LINKS, l.position); this.place(LINKS + 1, a).sub(l.position).normalize(); l.quaternion.setFromUnitVectors(DOWN, a); const flat = soft(Math.hypot(a.x, a.z), .55, .95), fx = a.x * flat * 1.75, fz = a.z * flat * 1.75; if (flat) { b.set(0, 0, 1).applyQuaternion(l.quaternion); c.copy(UP).addScaledVector(a, -a.y).normalize(); const s = c.dot(p.crossVectors(a, b)), k = b.dot(c); l.quaternion.premultiply(q.setFromAxisAngle(a, Math.atan2(s, k) * flat)); } /* on the ground its face looks up */ l.position.z += play; if (tied) { q.setFromAxisAngle(c.set(0, 0, 1), (this.sway.at - .24 * this.bow.at / .62) * tied); l.quaternion.premultiply(q); q.setFromAxisAngle(c.set(1, 0, 0), -this.tilt.at * tied); l.quaternion.premultiply(q); }
    if (drawn !== this.laid) { this.laid = drawn; c.set(0, .7, .7); for (let i = 0; i < LINKS; i++) { this.place(Math.min(i + 1, LINKS - 1), a); this.place(Math.max(i - 1, 0), b); a.sub(b).normalize(); c.addScaledVector(a, -c.dot(a)).normalize(); b.crossVectors(a, c); this.place(i, p); p.z += play * soft(p.x, 1.99, 1.9); if (i % 2) m.makeBasis(a, c, b); else { m.makeBasis(a, b, c.negate()); c.negate(); } this.row.setMatrixAt(i, m.setPosition(p)); } this.row.instanceMatrix.needsUpdate = true; }
    // the key: its bit points down when it goes in, and it turns clockwise. The string always hangs from the lowest place of its ring, and on the ground it lies over the foot of the padlock
    const e = this.metal, s = this.string; this.taut.visible = !sits; this.slack.visible = sits;
    if (sits) { const g = -PI / 2 - this.turn * PI * 1.5, y = Math.sin(g), out = .005 - .02 * flat, r = Math.hypot(y * .0182, out, 1e-9), i = -y * .0182 / r, o = out / r; e.position.set(0, 0, 0); e.quaternion.setFromAxisAngle(c.set(1, 0, 0), PI / 2); q.setFromAxisAngle(UP, g); e.quaternion.multiply(q); s.position.set(Math.cos(g) * .0182 * i, y * .0182 * i + .0015, .0165 * o); l.getWorldQuaternion(q).invert(); s.quaternion.copy(q).multiply(q.setFromUnitVectors(DOWN, b.set(fx, -1, fz).normalize())); q.setFromAxisAngle(c.set(0, 0, 1), this.dangle.at * (1 - flat)); s.quaternion.multiply(q); q.setFromAxisAngle(c.set(1, 0, 0), -this.lean.at * (1 - flat)); s.quaternion.multiply(q); this.tag.position.set(0, -.0865, 0); }
    else { s.position.set(0, 0, 0); s.rotation.set(-this.lean.at, this.spin.at, this.dangle.at); e.position.set(0, -LONG - .0165, 0).applyQuaternion(s.quaternion); e.quaternion.copy(s.quaternion); this.tag.position.set(-.0052, -.014, .0045); }
    this.tag.rotation.set(this.lean.at * .6, this.spin.at * 1.6 + .25, sits ? -this.dangle.at * .7 : -.16 - this.dangle.at * .7);
  }
}
