// What stands and hangs in her flat: a telephone with a wire that leads nowhere, the lamp on her night table, the lamp that sees what moves, a fan, the coats. Measures: src/home-map.js. Shapes and pictures: tools/build-things.sh.
import * as T from 'three';
import { FAN, HOOKS, LAMP, NIGHT, PHONE, RAIL } from './home-map.js';
import { PI, Pile, V, air, clamp, fine, skin } from './kit.js';
import { phone as small } from './load.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), a = V(), b = V(), c = V(), q = new T.Quaternion(), m4 = new T.Matrix4(), SOCKET = V(-.318, .28, -3.45), FELL = V(.05, .0095, -3.15), HOOK = V(1.068, 1.965, -2.36), BED = (x, z) => Math.abs(x) < .55 && z < -5.92 && z > -7.92 ? z > -6.6 ? .62 : .53 + .215 * Math.exp(-((x / .24) ** 4)) : 0; // what lies on the bed lies on her legs under the blanket, measured on bunk.js
const NOISE = 'uniform sampler2D uNoise, uFine; vec4 tri(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }', TILT = '#define DENT(h) { float h_ = h; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float d_ = dot(sx, r1) * faceDirection; vec3 g_ = sign(d_) * (dFdx(h_) * r1 + dFdy(h_) * r2); normal = normalize(abs(d_) * normal - g_); }';
/** Hard things. made: how rough, how much metal, its kind. Close up each has what use leaves on it: grease, dust, hairlines, tarnish, chips. */
const HARD = `vec3 way = pow(abs(vOn), vec3(5.)); way /= way.x + way.y + way.z; int kind = int(vMade.z * 255. + .5); vec3 c = vTint.rgb * vTint.rgb; float ao = vTint.a, rgh = vMade.x, met = vMade.y, high = 0.;
  vec4 big = tri(uNoise, vO * 2.3 + .3, way), mid = tri(uNoise, vO * 11., way), grit = tri(uFine, vO * 7., way); float dust = smoothstep(.55, 1., vOn.y) * smoothstep(.30, .75, mid.g * .6 + big.r * .5), dirt = smoothstep(.95, .35, ao);
  if (kind == 1) { float grease = smoothstep(.42, .75, big.b * .55 + mid.r * .45), pit = smoothstep(.62, .85, grit.r) * smoothstep(.4, .65, mid.a); c *= .75 + .5 * mid.b; c += vec3(.012, .010, .008) * pit + vec3(.026, .023, .018) * dust * (.25 + .75 * grit.r); rgh = clamp(rgh + .15 * grease + .16 * pit + .34 * dust - .04, .1, 1.); high = .00006 * (big.g - .5) - .00002 * pit; } // bakelite, polished by hands and never washed
  else if (kind == 2) { float old = smoothstep(.42, .78, mid.r * .5 + big.g * .4 + dirt * .35); c = mix(c, c * vec3(.34, .28, .20), old * .85); met *= 1. - .35 * old; rgh = clamp(rgh + .32 * old + .16 * (grit.r - .5), .27, 1.); c = mix(c, vec3(.05, .045, .036), dust * .35); high = .00004 * grit.r; }
  else if (kind == 3) { vec4 k = tri(uFine, vO * 13., way); float crease = abs(mid.r - .5) + abs(big.g - .5); c = mix(c, c * 2.1, smoothstep(.12, .02, crease) * .55); c = mix(c, vec3(.085, .066, .046), .55 * smoothstep(.10, .0, vO.y) * smoothstep(.3, .6, big.r)); rgh = clamp(rgh + .25 * (k.r - .5) + .1, .2, 1.); high = .0005 * smoothstep(.10, .0, abs(mid.r - .5)) * -1. + .00012 * k.r; }
  else if (kind == 4) { c *= .65 + .6 * grit.r; c += vec3(.030, .026, .020) * dust * grit.g; rgh = .96; high = .00016 * grit.r + .0006 * big.g; }
  else if (kind == 5) { float g = texture2D(uFine, vec2(vU.y * .9, vU.x * 7.)).g; c *= .55 + .9 * g; rgh = clamp(rgh + .25 * (.5 - g) + .3 * dust, .15, 1.); high = .00005 * g; }
  else if (kind == 6) { c *= .7 + .6 * grit.r; c += vec3(.02, .018, .015) * dust; }
  else if (kind == 7) { // a cord spun over with cotton: two sets of threads, one over the other
    float u = vU.x, v = vU.y; vec2 k = vec2(v * 330. + u * 5., v * 330. - u * 5.), f = fract(k) - .5; float over = mod(floor(k.x) + floor(k.y), 2.), t = over > .5 ? f.x : f.y, e = over > .5 ? f.y : f.x, far = clamp(fwidth(k.x) * 1.1, 0., 1.); float lump = (1. - 4. * t * t) * (1. - 1.6 * e * e), fleck = step(3.5, mod(floor(k.x), 5.)) * over; c = mix(c, vec3(.11, .085, .050), fleck * .8); c *= mix(.35 + .95 * lump, .8, far) * (.7 + .6 * big.r); rgh = .92; high = .00042 * lump * (1. - far); }
  else { float chip = smoothstep(.62, .66, mid.r * .5 + grit.r * .28 + big.g * .30 + .08 * dirt); c *= .86 + .28 * big.r; c = mix(c, vec3(.055, .034, .021), chip * .75); c = mix(c, c * vec3(.5, .42, .32), dirt * .6); c = mix(c, vec3(.10, .088, .070), dust * .30); rgh = clamp(rgh + .30 * chip + .18 * mid.b * dirt + .3 * dust, .1, 1.); high = -.00012 * chip + .00003 * grit.r; }
  c *= mix(.30, 1., ao); diffuseColor.rgb = c;`;
/** Cloth, one after the other: a waxed raincoat, a rubbered one, her own jacket, the long coat. Folds and seams are in a picture (art/things/bake.py), thread and stitches are drawn here. */
const CLOTH = `vec4 fold = texture2D(tFold, vMapUv), seam = texture2D(tSeam, vMapUv); int kind = int(vTint.a * 255. + .5); bool within = gl_FrontFacing; if (kind > 3 && kind < 8) { kind -= 4; within = !within; } vec2 m = vU * 8. - 4.; float px = fwidth(m.x) + fwidth(m.y), ao = seam.r, rub = seam.b, d = seam.g * .012, rgh, high = 0., met = 0.; vec3 c, thread;
  vec4 big = texture2D(uNoise, m * .9 + float(kind) * .27), mid = texture2D(uNoise, m * 5.), grit = texture2D(uFine, m * 9.), weave = texture2D(tWeave, m * (kind == 3 ? 5. : 8.5)); vec2 bump = weave.xy * 2. - 1.; float near = smoothstep(.0034, .0009, px);
  if (kind == 0) { c = vec3(.066, .068, .036) * (.72 + .5 * big.r); c = mix(c, vec3(.150, .138, .082), rub * .55); rgh = .50 + .22 * big.g - .14 * rub; thread = vec3(.20, .17, .10); bump *= .95; rgh += .30 * (grit.r - .5) * near; }
  else if (kind == 1) { c = vec3(.030, .040, .058) * (.75 + .5 * big.r); c = mix(c, vec3(.072, .084, .100), rub * .5); rgh = .40 + .26 * big.g * mid.r + .1 * rub; thread = vec3(.09, .10, .12); bump *= .55; rgh += .30 * (grit.r - .5) * near; }
  else if (kind == 2) { vec3 brown = vec3(.200, .108, .033), slate = vec3(.036, .046, .060); float band = smoothstep(.72, .80, rub); c = mix(brown, slate, smoothstep(.22, .28, rub)); c *= (.72 + .55 * big.r) * (.85 + .3 * grit.r) * vTint.rgb * vTint.rgb; float dia = max(abs(sin((m.x + m.y) * 1208.)), abs(sin((m.x - m.y) * 1208.))); c = mix(c, vec3(.36, .375, .37) * (.62 + .5 * mid.g) * mix(1., .72 + .4 * dia, near), band); rgh = mix(.62, .34, band); thread = vec3(.19, .15, .09); bump *= .6; }
  else if (kind == 3) { c = vec3(.080, .065, .050) * (.55 + .8 * big.r); c = mix(c, vec3(.200, .170, .130), rub * rub * (.35 + .65 * mid.r)); rgh = .52 + .3 * big.g - .12 * rub; thread = vec3(.13, .105, .07); bump *= 1.1; }
  else { c = vTint.rgb * vTint.rgb; rgh = .28 + .3 * mid.r; thread = c; bump *= 0.; }
  if (kind == 3 && m.y < 3.) { float torn = (big.g - .5) * .07 + (mid.r - .5) * .03; if (abs(m.x + torn) < .012 + .13 * smoothstep(.45, 1.55, m.y) || abs(m.x) < .30 && m.y > .12 && mid.b * .7 + big.a * .4 > .80) discard; } // its back is torn open: the day shows through, and nobody is in it
  float grime = smoothstep(.5, .8, big.b * .6 + mid.g * .4); c = mix(c, c * vec3(.62, .55, .46), grime * .7);
  if (kind < 8 && !within) { float stripe = kind == 2 ? 1. : .8 + .4 * step(.5, fract(m.x * 22.)); c = (kind == 2 ? vec3(.052, .040, .028) : kind == 3 ? vec3(.170, .138, .094) : vec3(.070, .062, .050)) * stripe * (.7 + .5 * big.r); rgh = .8; ao *= .55; bump *= .6; if (kind == 3) { ao = min(1., ao * 1.8); totalEmissiveRadiance += c * .035 * ao; } } // the lining
  else { float dash = smoothstep(-.35, .05, sin((m.x + m.y) * 1650.)), w = max(.00042, px * .5), line = smoothstep(w * 1.7, w * .7, d) * min(1., .00042 / w * 1.2), dent = smoothstep(.0045, .0, d); c *= 1. - .28 * dent; c = mix(c, thread * (.7 + .5 * grit.r), line * mix(.55, dash, near) * .85); high = -.0005 * dent + .0004 * line * dash * near; }
  high += (kind < 2 ? .00022 : .00010) * grit.r * near; c *= .90 + .24 * (weave.z * 2. - 1.) * near; c *= mix(.22, 1., ao); diffuseColor.rgb = c;`;
const bend = 'normal = normalize(tbn * vec3((fold.x * 2. - 1.) * 1.15 + bump.x * near, -(fold.y * 2. - 1.) * 1.15 + bump.y * near, max(.12, fold.z * 2. - 1.))); DENT(high)';

/** A wire of n + 1 points and so long, hanging between two ends. It has weight, lies on what is under it and does not like sharp bends. */
class Cord {
  constructor(n, long, r, sides, cuts) { const k = (n + 1) * 3; Object.assign(this, { n, seg: long / n, r, sides, cuts, p: new Float64Array(k), o: new Float64Array(k), left: 0, calm: 0 }); }
  /** From one end over some points to the other, as long as it is */
  lay(...w) { const { n, p, o } = this; let l = 0; const d = w.map((v, i) => i ? l += v.distanceTo(w[i - 1]) : 0); for (let i = 0; i <= n; i++) { const t = i / n * l; let k = 1; while (k < w.length - 1 && d[k] < t) k++; a.lerpVectors(w[k - 1], w[k], (t - d[k - 1]) / (d[k] - d[k - 1] || 1)); a.toArray(p, i * 3); a.toArray(o, i * 3); } this.calm = 0; }
  end(i, v) { const { p } = this; i *= 3; if (Math.abs(p[i] - v.x) + Math.abs(p[i + 1] - v.y) + Math.abs(p[i + 2] - v.z) > 2e-5) this.calm = 0; p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z; }
  /** One step of a ninetieth of a second. rests(p, i) pushes the point at p[i] out of what is solid and says whether it touches */
  step(h, free, rests) {
    if (this.calm > 60) return; const { n, p, o, seg } = this, last = free ? n : n - 1; let far = 0;
    for (let i = 1; i <= last; i++) { const k = i * 3; for (let j = 0; j < 3; j++) { const v = (p[k + j] - o[k + j]) * .985; o[k + j] = p[k + j]; p[k + j] += v - (j === 1 ? 9.81 * h * h : 0); far = Math.max(far, Math.abs(v)); } }
    for (let t = 0; t < 14; t++) {
      for (let g = 1; g < 4; g++) for (let i = 0; i + g <= n; i++) { const k = i * 3, l = k + g * 3, x = p[l] - p[k], y = p[l + 1] - p[k + 1], z = p[l + 2] - p[k + 2], d = Math.hypot(x, y, z) || 1e-6, want = seg * g, k_ = g === 1 ? 1 : .95 - (g - 2) * .10; if (g > 1 && d > want * k_) continue; const f = (d - want * k_) / d * (g > 1 ? .3 : 1), A = i ? 1 : 0, B = i + g <= last ? 1 : 0, s = A + B; if (!s) continue; p[k] += x * f * A / s; p[k + 1] += y * f * A / s; p[k + 2] += z * f * A / s; p[l] -= x * f * B / s; p[l + 1] -= y * f * B / s; p[l + 2] -= z * f * B / s; }
      for (let i = 1; i <= last; i++) if (rests(p, i * 3)) { const k = i * 3; if (!t) for (let j = 0; j < 3; j += 2) o[k + j] += (p[k + j] - o[k + j]) * .45; if (p[k + 1] > o[k + 1]) o[k + 1] = p[k + 1]; }
    }
    this.calm = far < 1.6e-4 ? this.calm + 1 : 0; this.moved = true;
  }
  /** Its skin: a smooth curve through the points, from corner number v on */
  skin(pos, nor, v) {
    const { n, p, r, sides, cuts } = this, m = n * cuts, at = (i, j) => p[clamp(i, 0, n) * 3 + j]; let ux = 0, uy = 0, uz = 0;
    for (let i = 0; i <= m; i++) {
      const k = Math.min(i / cuts | 0, n - 1), t = i / cuts - k, t2 = t * t, t3 = t2 * t, w0 = (-t3 + 2 * t2 - t) / 2, w1 = (3 * t3 - 5 * t2 + 2) / 2, w2 = (-3 * t3 + 4 * t2 + t) / 2, w3 = (t3 - t2) / 2, e0 = (-3 * t2 + 4 * t - 1) / 2, e1 = (9 * t2 - 10 * t) / 2, e2 = (-9 * t2 + 8 * t + 1) / 2, e3 = (3 * t2 - 2 * t) / 2;
      const x = at(k - 1, 0) * w0 + at(k, 0) * w1 + at(k + 1, 0) * w2 + at(k + 2, 0) * w3, y = at(k - 1, 1) * w0 + at(k, 1) * w1 + at(k + 1, 1) * w2 + at(k + 2, 1) * w3, z = at(k - 1, 2) * w0 + at(k, 2) * w1 + at(k + 1, 2) * w2 + at(k + 2, 2) * w3; let dx = at(k - 1, 0) * e0 + at(k, 0) * e1 + at(k + 1, 0) * e2 + at(k + 2, 0) * e3, dy = at(k - 1, 1) * e0 + at(k, 1) * e1 + at(k + 1, 1) * e2 + at(k + 2, 1) * e3, dz = at(k - 1, 2) * e0 + at(k, 2) * e1 + at(k + 1, 2) * e2 + at(k + 2, 2) * e3, l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      if (!i) { ux = Math.abs(dy) < .9 ? 0 : 1; uy = 1 - ux; uz = 0; } l = ux * dx + uy * dy + uz * dz; ux -= l * dx; uy -= l * dy; uz -= l * dz; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const bx = dy * uz - dz * uy, by = dz * ux - dx * uz, bz = dx * uy - dy * ux;
      for (let s = 0; s <= sides; s++) { const w = s / sides * 2 * PI, C = Math.cos(w), S = Math.sin(w), nx = ux * C + bx * S, ny = uy * C + by * S, nz = uz * C + bz * S, o = v++ * 3; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; pos[o] = x + nx * r; pos[o + 1] = y + ny * r; pos[o + 2] = z + nz * r; }
    }
    return v;
  }
}

export class Things {
  static needs = { models: ['b-things'], tex: ['b-things_n', 'b-things_r', 'v-cloth_n', 'w-boards', 'w-boards_n', 'w-boards_r'] };
  /** rings: how hard the bell shakes it, 0..1. hall, night: how bright the two lamps glow. swing: how the coats swing, one number each, the fourth is the one nobody is in. turns: how fast the fan runs, looks: where its head points, -1..1, 0 is her bed. loose: 1 the plug lies on the floor */
  constructor({ models, tex }) {
    const g = this.g = new T.Group(); Object.assign(this, { rings: 0, hall: 0, night: 1, turns: 1, looks: 0, swing: [0, 0, 0, 0], loose: 0, time: 0, left: 0, held: null, lifted: null }); const mesh = (geo, m, to = g, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); to.add(o); return o; };
    const geo = {}; for (const o of models['b-things'].scene.children) { const e = geo[o.name] = o.geometry.clone(); o.updateMatrix(); for (const n of ['position', 'normal']) { const s = e.attributes[n], f = new Float32Array(s.count * 3); for (let i = 0; i < s.count; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = s.getComponent(i, k); e.setAttribute(n, new T.BufferAttribute(f, 3)); } e.applyMatrix4(o.matrix); }
    air.uFine ??= { value: small ? air.uNoise.value : fine() }; const hard = this.stuff(false), cloth = this.stuff(true, { tFold: { value: tex['b-things_n'] }, tSeam: { value: tex['b-things_r'] }, tWeave: { value: tex['v-cloth_n'] } }, tex['b-things_n']);
    // Wood: two tables, the board with the hooks, a chair for the fan. The little table stands off the wall by the width of a wire
    const wood = new Pile(), table = (x, z, w, d, h) => { wood.box(x, h - .011, z, w, .022, d); for (const s of [-1, 1]) { wood.box(x, h - .062, z + s * (d / 2 - .032), w - .075, .080, .016); wood.box(x + s * (w / 2 - .030), h - .062, z, .016, .080, d - .085); for (const j of [-1, 1]) wood.bar([x + s * (w / 2 - .030), h - .022, z + j * (d / 2 - .032)], [x + s * (w / 2 - .024), 0, z + j * (d / 2 - .026)], .032); } };
    table(PHONE.at[0] + .014, PHONE.at[1], PHONE.w - .028, PHONE.d, PHONE.h); table(...NIGHT.at, NIGHT.w, NIGHT.d, NIGHT.h); wood.box(NIGHT.at[0], NIGHT.h - .064, NIGHT.at[1] + NIGHT.d / 2 - .020, NIGHT.w - .10, .066, .014); wood.box(RAIL.x + .0265, RAIL.y + .012, -1.29, .020, .098, 1.06); wood.box(RAIL.x + .0195, RAIL.y + .012, -1.29, .008, .078, 1.03);
    { const [x, , z] = FAN; wood.box(x, .441, z, .40, .026, .39); for (const s of [-1, 1]) { for (const j of [-1, 1]) wood.bar([x + s * .165, .43, z + j * .16], [x + s * .185, 0, z + j * .18], .032); wood.bar([x - .175, .44, z + s * .165], [x - .225, .93, z + s * .160], .030); wood.bar([x + s * .172, .20, z - .165], [x + s * .172, .20, z + .165], .018); } for (const y of [.62, .75, .88]) wood.box(x - .182 - (y - .44) * .102, y, z, .014, .055, .31); }
    mesh(wood.geometry(), skin(tex, { tex: 'boards', size: 1.5, tint: [.36, .35, .34], sat: .62, rough: .95, shift: [1, 0], fine: .4, bump: .22 })); mesh(geo.still, hard);
    // The telephone: what stands, what is lifted, and the two wires
    const p = this.phone = new T.Group(); mesh(geo.body, hard, p); const r = this.receiver = new T.Group(); mesh(geo.receiver, hard, r); p.add(r); this.plug = mesh(geo.plug, hard); g.add(p); this.line = new Cord(18, 1.5, .0025, 6, 4); this.short = new Cord(16, .95, .0022, 6, 4);
    { let n = 0, f = []; const l = [this.line, this.short], u = []; for (const { n: k, cuts, sides, seg, r } of l) { const m = k * cuts; for (let i = 0; i <= m; i++) for (let s = 0; s <= sides; s++) u.push(s / sides, i * seg / cuts); for (let i = 0; i < m; i++) for (let s = 0; s < sides; s++) { const o = n + i * (sides + 1) + s; f.push(o, o + sides + 1, o + 1, o + 1, o + sides + 1, o + sides + 2); } n += (m + 1) * (sides + 1); } const e = this.wire = new T.BufferGeometry(), fill = (k, ...v) => { const o = new Float32Array(n * k); for (let i = 0; i < o.length; i++) o[i] = v[i % k]; return new T.BufferAttribute(o, k); }; e.setAttribute('position', fill(3, 0, 0, 0)); e.setAttribute('normal', fill(3, 0, 1, 0)); e.setAttribute('uv1', new T.Float32BufferAttribute(u.map((v, i) => i & 1 ? v / 8 : v / 8), 2)); e.setAttribute('color', fill(4, .23, .21, .19, 1)); e.setAttribute('_made', fill(4, .9, 0, 7 / 255, 0)); e.setIndex(f); mesh(e, hard).frustumCulled = false; }
    // The lamp that sees what moves, and the one beside her bed: its light comes through the cloth, most of it where the bulb is
    this.bulb = new T.MeshStandardMaterial({ color: 0xcfc8b8, roughness: .25, emissive: 0xffdca8, emissiveIntensity: 0 }); this.glow = new T.MeshStandardMaterial({ color: 0xcfc8b8, roughness: .3, emissive: 0xffc07a, emissiveIntensity: 0 }); for (const [n, m] of [['bulb', this.bulb], ['glow', this.glow]]) { geo[n].deleteAttribute('color'); mesh(geo[n], m).castShadow = false; }
    { const w = 128, h = 64, px = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / (h - 1), rim = Math.min(v, 1 - v) < .05 ? .45 : 1, seam = Math.abs(x - 40) < 1.2 ? .6 : 1, t = (.90 + .10 * Math.sin(x * 2.4 + y * .1)) * (.93 + .07 * Math.sin(y * 2.2)), k = (.20 + .80 * Math.exp(-(((v - .46) / .30) ** 2))) * rim * seam * t; px.set([255 * k, 255 * k * (.80 + .20 * k), 255 * k * (.62 + .30 * k), 255], (y * w + x) * 4); } const glows = new T.DataTexture(px, w, h); glows.colorSpace = T.SRGBColorSpace; glows.magFilter = T.LinearFilter; glows.wrapS = T.RepeatWrapping; glows.needsUpdate = true;
      const threads = tex['v-cloth_n'].clone(); threads.wrapS = threads.wrapT = T.RepeatWrapping; threads.repeat.set(9, 2.6); threads.needsUpdate = true; this.shade = new T.MeshStandardMaterial({ color: 0xa8926a, roughness: .95, normalMap: threads, normalScale: new T.Vector2(.22, .22), emissive: 0xffb064, emissiveMap: glows, emissiveIntensity: 0, side: T.DoubleSide }); const at = [NIGHT.at[0] - .06, NIGHT.h + .30, NIGHT.at[1] - .04], hem = new Pile(); hem.add(new T.CylinderGeometry(.058, .112, .15, 48, 1, true)); for (const [r, y] of [[.0582, .0745], [.1125, -.0745]]) hem.add(new T.TorusGeometry(r, .0022, 4, 30).rotateX(PI / 2).translate(0, y, 0), null, 0, 0); mesh(hem.geometry(), this.shade, g, ...at).castShadow = false; }
    // The fan
    const f = this.fan = new T.Group(); f.position.set(...FAN); mesh(geo.cage, hard, f); this.blades = mesh(geo.blades, hard, f, 0, 0, -.002); g.add(f);
    // The coats, each round its own hook. The third is hers, the fourth hangs where he hung
    this.coats = [...HOOKS, null].map((z, i) => { const o = new T.Group(); if (i < 3) o.position.set(RAIL.x - .025, RAIL.y + [.052, .040, .046][i], z); else o.position.copy(HOOK); const m = mesh(geo[['rain', 'dark', 'jacket', 'long'][i]], cloth, o); m.rotation.y = [-PI / 2 + .05, -PI / 2 - .10, -PI / 2 - .04, -PI * .86][i]; if (i === 3) { const h = mesh(geo.hat, hard, o); h.rotation.y = m.rotation.y; } g.add(o); return o; }); this.last(false); this.place(); this.rests = this.rests.bind(this);
  }
  stuff(soft, own = {}, normalMap = null) {
    const m = new T.MeshStandardMaterial({ side: soft ? T.DoubleSide : T.FrontSide, normalMap }); m.customProgramCacheKey = () => `things ${soft}`; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, own, { uNoise: air.uNoise, uFine: air.uFine }); const vary = 'varying vec4 vTint; varying vec2 vU; varying vec3 vO, vOn; varying vec4 vMade;';
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 color; attribute vec2 uv1; ${soft ? '' : 'attribute vec4 _made;'} ${vary}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvTint = color; vU = ${soft ? 'uv1' : 'uv1 * 8.'}; vO = position; vOn = normal; vMade = ${soft ? 'vec4(0.)' : '_made'};`);
      if (soft) s.vertexShader = s.vertexShader.replaceAll('varying vec4 vTint', 'flat varying vec4 vTint'); const V_ = soft ? vary.replace('varying vec4 vTint', 'flat varying vec4 vTint') : vary;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${V_} ${NOISE} ${soft ? 'uniform sampler2D tFold, tSeam, tWeave;' : ''}\n${TILT}`).replace('#include <map_fragment>', soft ? CLOTH.replaceAll('vMapUv', 'vNormalMapUv') : HARD).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, .08, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
        .replace('#include <normal_fragment_maps>', soft ? bend : 'DENT(high)').replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directSpecular *= mix(.4, 1., ao)${soft ? '' : ' * (kind == 7 ? .2 : 1.)'}; reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.75));`);
    }; return m;
  }
  /** A coat hangs where he hung, and nobody is in it. */
  last(on) { this.empty = this.coats[3].visible = on; }
  /** The plug lies there. null lets go of it. */
  lays(p) { this.held = p && V(p.x, Math.max(p.y, BED(p.x, p.z) + .010), p.z); }
  /** The receiver is somewhere else: a point in the world and how it is turned. null: on its cradle. */
  lifts(p, turn) { this.lifted = p && { p, turn }; if (!p) { this.receiver.position.set(0, .115, -.015); this.receiver.rotation.set(0, 0, 0); } }
  /** Her own jacket hangs on the third hook. */
  jacket(on) { this.coats[2].visible = on; }
  /** The telephone stands here: a point in the world and which way its dial looks. Without: on its table in the hall. */
  place(at, yaw = PI / 2) { const p = this.phone; this.home = !at; at ??= a.set(PHONE.at[0], PHONE.h, PHONE.at[1]); if (this.home || p.position.distanceToSquared(at) > .25) this.fresh = true; p.position.copy(at); p.rotation.set(0, yaw, 0); }
  /** Pushes a point of a wire out of the floor, the bed, the little table and the telephone. */
  rests(p, i) {
    let x = p[i], y = p[i + 1], z = p[i + 2], on = false; const r = .003, f = this.phone.position, s = Math.sin(this.phone.rotation.y), k = Math.cos(this.phone.rotation.y), lx = (x - f.x) * k - (z - f.z) * s, lz = (x - f.x) * s + (z - f.z) * k, ly = y - f.y;
    if (ly > -.02 && ly < .10 && Math.abs(lx) < .108 - ly * .4 && Math.abs(lz) < .098 - ly * .4) { const dx = .108 - ly * .4 - Math.abs(lx), dz = .098 - ly * .4 - Math.abs(lz), ex = dx < dz ? Math.sign(lx) * dx : 0, ez = dx < dz ? 0 : Math.sign(lz) * dz; x += ex * k + ez * s; z += -ex * s + ez * k; on = true; }
    
    if (x > -.319 && x < .002 && Math.abs(z - PHONE.at[1]) < PHONE.d / 2 + .002 && y < PHONE.h + r && y > PHONE.h - .11) { if (y > PHONE.h - .03) y = PHONE.h + r; else x = Math.min(x, -.319); on = true; } x = z > -4 ? Math.max(x, -.345) : x;
    if (Math.abs(x) < .555 && z < -5.92 && z > -7.92 && y < BED(clamp(x, -.549, .549), z) + r) { if (y > .36) y = BED(clamp(x, -.549, .549), z) + r; else x = Math.sign(x || 1) * .555; on = true; } if (y < r) { y = r; on = true; } p[i] = x; p[i + 1] = y; p[i + 2] = z; return on;
  }
  /** The two wires: their ends go where the telephone goes, the rest follows. */
  wires(dt) {
    const { phone, receiver, line, short, plug } = this, out = this.o1 ??= V(), into = this.o2 ??= V(), ear = this.o3 ??= V(), tail = this.o4 ??= V(), n = line.n; phone.updateMatrixWorld(true); out.set(0, .0125, -.112).applyMatrix4(phone.matrixWorld); into.set(-.072, .0125, -.103).applyMatrix4(phone.matrixWorld); ear.set(.134, .003, 0).applyMatrix4(receiver.matrixWorld);
    let steps = 0; if (this.fresh) { this.fresh = false; this.fall = 1; steps = 150; if (this.home) { plug.position.copy(this.loose ? FELL : SOCKET); plug.quaternion.identity(); if (this.loose) plug.rotateY(PI * .78); tail.set(.031, 0, 0).applyQuaternion(plug.quaternion).add(plug.position); this.loose ? line.lay(out, a.set(-.334, .75, -3.45).clone(), V(-.33, .02, -3.42), V(-.25, .004, -3.62), V(-.05, .004, -3.52), tail) : line.lay(out, a.set(-.334, .75, -3.45).clone(), V(-.33, .16, -3.35), V(-.28, .004, -3.30), V(-.12, .004, -3.44), V(-.25, .10, -3.46), tail); }
      else { const y = Math.max(.012, this.held?.y ?? out.y - .1); this.held ? plug.position.copy(this.held) : plug.position.set(out.x + .1, .012, out.z + .6); b.copy(out).sub(phone.position).setY(0).normalize(); line.lay(out, out.clone().addScaledVector(b, .28).setY(y).add(V(-.10, 0, 0)), out.clone().addScaledVector(b, .34).setY(y).add(V(.18, 0, 0)), out.clone().addScaledVector(b, .10).setY(y).add(V(.24, 0, 0)), plug.position); }
      b.copy(into).sub(phone.position).setY(0).normalize(); short.lay(ear, ear.clone().addScaledVector(b, .05).setY(into.y + .02), into.clone().lerp(ear, .5).addScaledVector(b, .13).setY(into.y - .008), into.clone().addScaledVector(b, .07), into); this.was = this.loose; }
    if (this.loose && !this.was) this.fall = 0; if (!this.loose && this.was) this.fresh = true; this.was = this.loose; this.left = Math.min(this.left + dt, .1); steps += this.left * 90 | 0; this.left %= 1 / 90;
    const at = plug.position, fell = this.home && this.loose, set = !this.loose || fell || this.held; // who holds the plug: the socket, the way it falls, he, or nobody
    for (let s = 0; s < steps; s++) {
      line.end(0, out); short.end(0, ear); short.end(short.n, into);
      if (!this.loose) at.copy(SOCKET), plug.quaternion.identity(); else if (fell) { if (this.fall < 1) { this.fall = Math.min(1, this.fall + 1 / 90 / .46); const t = this.fall, w = t < .62 ? t / .62 : 1 + (t - .62) / .38, h = w <= 1 ? SOCKET.y + (FELL.y - SOCKET.y) * w * w + .10 * w * (1 - w) * 2 : FELL.y + .034 * (w - 1) * (2 - w) * 4, k = w <= 1 ? .82 * w : .82 + .18 * (w - 1); at.lerpVectors(SOCKET, FELL, k).setY(h); plug.rotation.set(w <= 1 ? 3.6 * w : 3.6 + (2 * PI - 3.6) * (w - 1), PI * .78 * Math.min(1, w * .6 + .4 * Math.max(0, w - 1)), 0); } }
      else if (this.held) { at.lerp(this.held, s > steps - 9 || steps > 100 ? 1 - .9 : 1 - Math.exp(-14 / 90)); if (steps > 100) at.copy(this.held); }
      if (set) { if (this.held && !fell) this.turned(1); line.end(n, tail.set(.031, 0, 0).applyQuaternion(plug.quaternion).add(at)); line.step(1 / 90, false, this.rests); }
      else { line.step(1 / 90, true, this.rests); this.turned(.3); tail.set(.031, 0, 0).applyQuaternion(plug.quaternion); at.fromArray(line.p, n * 3).sub(tail); }
      short.step(1 / 90, false, this.rests);
    }
    if (line.moved || short.moved) { line.moved = short.moved = false; const { position: P, normal: N } = this.wire.attributes; short.skin(P.array, N.array, line.skin(P.array, N.array, 0)); P.needsUpdate = N.needsUpdate = true; }
  }
  /** The plug follows its wire: the pins look away from it, flat on whatever it lies on. */
  turned(k) { const { p, n } = this.line, i = (n - 1) * 3, j = n * 3; b.set(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]); if (this.held) b.y *= .2; if (b.lengthSq() < 1e-8) return; b.normalize(); c.crossVectors(b, Y); if (c.lengthSq() < 1e-4) c.copy(Z); c.normalize(); a.crossVectors(c, b); m4.makeBasis(b, a, c); q.setFromRotationMatrix(m4); this.plug.quaternion.slerp(q, k); }
  update(dt) {
    this.time += dt; const t = this.time; this.bulb.emissiveIntensity = this.hall * 14; this.glow.emissiveIntensity = this.night * 3.2; this.shade.emissiveIntensity = this.night * 1.15;
    if (this.lifted) { const { p, turn } = this.lifted, r = this.receiver; this.phone.updateWorldMatrix(true, false); this.phone.worldToLocal(r.position.copy(p)); if (turn) r.quaternion.copy(this.phone.getWorldQuaternion(q).invert()).multiply(turn); } else { this.receiver.position.y = .115 + this.rings * .0015 * (1 + Math.sin(t * 138)); this.receiver.rotation.z = this.rings * .035 * Math.sin(t * 138 + .8); }
    this.wires(dt); this.blades.rotation.z -= this.turns * 34 * dt; this.fan.rotation.y = 2.55 + this.looks * .62; this.coats.forEach((o, i) => { o.rotation.x = (this.swing[i] ?? 0) * Math.sin(t * 3.1 + i); });
  }
}
