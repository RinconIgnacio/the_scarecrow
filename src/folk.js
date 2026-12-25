// The two who are at the filling station before him: the old woman behind her window, and the dancing man.
import * as T from 'three';
import { PI, Pile, V, clamp, lerp, soft, spark } from './kit.js';
import { dice } from './load.js';

const Q = () => new T.Quaternion(), one = Q(), qa = Q(), qb = Q(), a = V(), b = V(), E = new T.Euler();
const bend = (o, x, y, z) => o.quaternion.setFromEuler(E.set(x, y, z));
const dress = (m, key, f) => { m.onBeforeCompile = f; m.customProgramCacheKey = () => 'folk ' + key; return m; };

// What a light does to a surface, with something more for skin, wool, hair and nylon. round_: how far the surface looks towards the light
const DIRECT = T.ShaderChunk.lights_physical_pars_fragment, FALLS = 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', FROM = 'vec3 irradiance = dotNL * directLight.color;', SHINES = 'vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );';
const also = (more, before = '') => DIRECT.replace(FALLS, `${FALLS}\n { float round_ = dot( geometryNormal, directLight.direction ); reflectedLight.directDiffuse += directLight.color * ( ${more} ); }`).replace('void RE_Direct_Physical(', before + '\nvoid RE_Direct_Physical(');
const relit = (s, pars) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', pars); };
const ROOM = 'vec3( .10, .085, .07 )'; // a bulb in a small room comes back from every wall
// What the ground throws back would light her throat right through her chest, so skin takes little from below
const FLESH = also(`diffuseBRDF * ( 1.8 * ${ROOM} + vec3( .13, .055, .035 ) * smoothstep( -.5, .1, round_ ) * smoothstep( .7, 0., round_ ) )`).replace(FROM, FROM.replace(';', ' * smoothstep( -.75, .1, dot( directLight.direction, viewMatrix[ 1 ].xyz ) );')), WOOL = also(`diffuseBRDF * ( ${ROOM} + .16 * pow( 1. - abs( dot( geometryNormal, geometryViewDir ) ), 2.5 ) * smoothstep( -.6, .6, round_ ) )`);
const BALL = DIRECT.replace(FROM, 'vec3 irradiance = .42 * smoothstep( -1.3, 1., dot( geometryNormal, directLight.direction ) ) * directLight.color;'); // an eye lies in its hole and gets its light from all around
const STRANDS = also(`diffuseBRDF * ( 1.6 * ${ROOM} + .10 * smoothstep( -.6, .2, round_ ) * smoothstep( .8, .1, round_ ) )`, 'vec3 strand = vec3( 0., 1., 0. );').replace(SHINES, 'float along = dot( strand, normalize( directLight.direction + geometryViewDir ) ), across = sqrt( max( 0., 1. - along * along ) ); vec3 specularBRDF = vec3( .05 * pow( across, 70. ) + .05 * pow( across, 12. ) );'); // hair shines across the strands, and they run up its picture

// ---- The old woman ---------------------------------------------------------------------------------------------------------------------------
// She is built in the frozen moment (art/folk/woman.py): right hand up, smiling. No bone turned means exactly that, everything else is a way there.
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'].map(f => [f + 1, f + 2]), EYES = V(0, 1.3835, .265), GAZE = .206, HELD = .6; // how far up her eyes look when nothing is turned; how far her arm sinks

export class Woman {
  static needs = { models: ['f-woman'], tex: [] };
  constructor({ models }) {
    this.g = new T.Group(); this.body = models['f-woman'].scene; this.g.add(this.body); this.B = {}; this.meshes = {}; this.wave = this.sink = 0; this.busy = 1; this.still = false;
    this.body.traverse(o => { if (o.isBone) this.B[o.name] = o; if (o.isMesh) { this.meshes[o.name] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); // packed: only the bones know how big she is
    const m = Object.fromEntries(Object.entries(this.meshes).map(([k, o]) => [k, o.material])), { hang, mid, hinge } = this.B.hips.userData;
    dress(m.skin, 'skin', s => relit(s, FLESH)); m.skin.color.setRGB(.95, 1.28, 1.60); m.eyes.roughness = .11; this.meshes.eyes.castShadow = false; dress(m.eyes, 'eyes', s => relit(s, BALL)); for (const k of ['dress', 'cardigan']) { m[k].roughness = .93; dress(m[k], 'wool', s => { relit(s, WOOL); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif ( ! gl_FrontFacing ) diffuseColor.rgb *= .2; /* no lamp gets inside her clothes */'); }); } m.cardigan.color.setRGB(.105, .118, .092); m.cardigan.normalScale.setScalar(.55); m.dress.color.setRGB(.74, .70, .63);
    Object.assign(m.hair, { roughness: .5, side: T.DoubleSide, transparent: false, depthWrite: true, alphaToCoverage: true, alphaTest: .04, bumpMap: m.hair.map, bumpScale: .4 }); m.hair.color.setScalar(.80);
    dress(m.hair, 'hair', s => { relit(s, STRANDS); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'if ( diffuseColor.a < .04 ) discard; /* as thin as it is painted: the samples of a pixel do the rest */').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{ vec3 p = dFdx( -vViewPosition ), q = dFdy( -vViewPosition ); vec2 s = dFdx( vMapUv ), t = dFdy( vMapUv ); strand = normalize( ( q * s.x - p * t.x ) * sign( s.x * t.y - t.x * s.y ) + vec3( 0., 1e-9, 0. ) ); }'); });
    const load = l => Object.fromEntries(Object.entries(l).map(([n, q]) => [n, Q().fromArray(q)])); this.hang = load(hang); this.mid = load(mid); this.hinge = V(...hinge); this.arm = Object.keys(hang); this.turn = Object.fromEntries(this.arm.map(k => [k, Q()]));
    this.at = null; this.time = this.beat = this.yaw = this.pitch = this.sunk = 0; this.blink = 2; this.frozen = false; this.update(0);
  }
  /** point: a Vector3 in the world, or null: straight out of the window. */
  look(point) { this.at = point; }
  update(dt) {
    if (this.still && this.frozen) { this.drop(); return; }
    const { B, turn, hinge, still } = this, t = this.time += dt, k = this.busy, w = still ? 1 : clamp(this.wave, 0, 1), face = this.meshes.skin.morphTargetInfluences;
    // Alive: she stands on old feet, breathes, and shuts her eyes now and then
    const lung = Math.sin(t * 1.45) * k, sway = Math.sin(t * .61) * k; bend(this.body, .005 * Math.sin(t * .43) * k, 0, .009 * sway); bend(B.spine, .006 * lung + .006 * Math.sin(t * .37) * k, .012 * Math.sin(t * .29) * k, -.006 * sway); bend(B.chest, -.010 * lung, 0, 0); bend(B.neck, .006 * lung, 0, 0);
    if (k > 0 && (this.blink -= dt) < -.17) this.blink = 1.6 + 2.6 * Math.abs(Math.sin(t * 7.3)); face[0] = still || this.blink > 0 ? 0 : Math.min(1, 1.25 * Math.sin(-this.blink / .17 * PI)); face[1] = still ? 0 : (.16 + .16 * Math.sin(t * .8) * Math.sin(t * .31)) * k;
    // The arm: hanging, then by way of in front of her, then up. Four fingers fold and open, one after the other
    this.beat += dt * (6.4 + 1.3 * Math.sin(t * .73)) * k; const go = k * soft(w, .55, 1); for (const n of this.arm) turn[n].copy(this.hang[n]).slerp(this.mid[n], w).slerp(qb.copy(this.mid[n]).slerp(one, w), w);
    turn.fore.premultiply(qa.setFromAxisAngle(a.set(0, 0, 1), .19 * Math.sin(this.beat * .5) * go)); turn.hand.premultiply(qa);
    B.collar.quaternion.copy(turn.collar).premultiply(qa.setFromAxisAngle(a, -.012 * lung)); this.under('arm', 'collar'); this.under('fore', 'arm'); this.under('hand', 'fore');
    for (let i = 0; i < 5; i++) { const [f, g] = FINGERS[i], c = i ? (.5 - .5 * Math.cos(this.beat - i * .55)) * go : .06 * go * (1 + Math.sin(this.beat * .5)); this.under(f, 'hand').premultiply(qa.setFromAxisAngle(hinge, c * .55)); this.under(g, f).premultiply(qa.setFromAxisAngle(hinge, c * .65)); } // never a fist: wherever she stops it is still a hand that waves
    // Head and eyes. The eyes are there first, and they do the looking down
    if (this.at) { this.g.updateWorldMatrix(true, false); this.g.worldToLocal(b.copy(this.at)); } else b.set(0, 1.5, 4); b.sub(EYES); const yaw = clamp(Math.atan2(b.x, Math.max(.01, b.z)), -1.1, 1.1), pitch = clamp(Math.atan2(b.y, Math.hypot(b.x, b.z)) - GAZE, -.5, .5), on = 1 - Math.exp(-dt * 5); this.yaw += (yaw * .72 - this.yaw) * on; this.pitch += (pitch * (pitch < 0 ? .25 : .6) - this.pitch) * on;
    bend(B.head, -this.pitch + .010 * Math.sin(t * .9) * k, this.yaw + .014 * Math.sin(t * .53) * k, .035 * Math.sin(t * .47) * k + this.yaw * .12); bend(B.eyeL, this.pitch - pitch, clamp(yaw - this.yaw, -.6, .6), 0); B.eyeR.quaternion.copy(B.eyeL.quaternion);
    this.frozen = still; this.sunk = 0; this.drop();
  }
  under(n, up) { return this.B[n].quaternion.copy(this.turn[up]).invert().multiply(this.turn[n]); }
  /** Two centimetres: the arm gives way at the shoulder, the rest of it stays upright. */
  drop() { const s = clamp(this.sink, 0, 1) - this.sunk; if (!s) return; this.B.arm.quaternion.premultiply(qa.setFromAxisAngle(a.set(0, 0, 1), HELD * s)); this.B.fore.quaternion.premultiply(qa.invert()); this.sunk += s; }
}

// ---- The dancing man -------------------------------------------------------------------------------------------------------------------------
// Six metres of red nylon on a fan. The air climbs from knot to knot and does not get past a fold: it piles up below, throws the fold open, and he whips upright. That is the whole dance.
const KNOTS = 28, GAP = .195, WIDE = .275, FOOT = .62, SHOULDER = 18, ARM = 9, REACH = .18, THIN = .112, HOLD = 1.5, FACE = 4.2, TICK = 1 / 120; // HOLD is above the ground, FACE up the cloth
const LINES = [{ at: 0, n: KNOTS, gap: GAP }, { at: KNOTS, n: ARM, gap: REACH }, { at: KNOTS + ARM, n: ARM, gap: REACH }]; // he, his arm at -x, his arm at +x, and the rags: five for each hand, seven where hair would be
for (const [up, n, gap] of [[1, 5, .115], [2, 5, .115], [0, 7, .15]]) for (let i = 0; i < n; i++) { const l = LINES.at(-1); LINES.push({ at: l.at + l.n, n: 4, gap: gap * (.8 + .5 * (i * .618 % 1)), up, turn: (i + .5) / n * 2 * PI }); }
const CORE = KNOTS + 2 * ARM, POINTS = LINES.at(-1).at + 4, GRAB = (HOLD - FOOT) / GAP, [, ARML, ARMR] = LINES, RAGS = LINES.slice(3);
// Light goes through him: what falls on his back comes out of his front, red. lets: the colour that gets through
const THROUGH = also('RECIPROCAL_PI * lets * ( .05 + .26 * max( 0., - round_ ) )', 'vec3 lets = vec3( 0. );');
const NYLON = `float limp = 1. - vCloth.z, held = uHug * exp( - pow( ( vCloth.y - ${(HOLD - FOOT).toFixed(2)} ) / .38, 2. ) ); vec3 crease = mix( texture2D( normalMap, vNormalMapUv * vec2( 1., .17 ) ).xyz, texture2D( normalMap, vNormalMapUv ).xyz, clamp( limp * 1.5, 0., 1. ) ), ink = vec3( 0. ); /* drawn tight it has long lines, loose it is crumpled */
float tuck = sin( vCloth.x * 169.65 + 2. * sin( vCloth.x * 31.4 ) ) * ( smoothstep( .60, .02, vCloth.y ) + held ) * step( vCloth.w, .5 ), worn = texture2D( normalMap, vNormalMapUv * vec2( .31, .19 ) + .4 ).z, dirt = smoothstep( .40, .85, texture2D( normalMap, vNormalMapUv * vec2( .67, .29 ) ).z ) * .5 + .5 * smoothstep( 1.1, 0., vCloth.y ) * step( vCloth.w, .5 ), sewn = 0.;
if ( vCloth.w < .5 ) { vec2 q = vec2( ( fract( vCloth.x * 2. + .5 ) - .5 ) * ${(PI * WIDE).toFixed(4)}, vCloth.y - ${FACE} ), s = vec2( abs( fract( vCloth.x * 2. ) - .5 ) * ${(PI * WIDE).toFixed(4)}, abs( fract( vCloth.y / 1.48 ) - .5 ) * 1.48 ); sewn = max( smoothstep( .013, .009, s.x ), smoothstep( .012, .008, s.y ) ); if ( abs( q.x ) < .40 && abs( q.y ) < .60 ) ink = texture2D( uFace, q / vec2( .80, 1.20 ) + .5 ).rgb; } /* one face for either side of the road */
else if ( vCloth.w < 1.5 ) sewn = smoothstep( .012, .009, abs( vCloth.x - .5 ) * ${(2 * PI * THIN).toFixed(4)} );
diffuseColor.rgb = mix( mix( vec3( .27, .010, .009 ), vec3( .36, .060, .045 ), worn ), vec3( .10, .060, .040 ), dirt * .55 ) * ( 1. - .2 * sewn ); lets = vec3( .56, .040, .018 ) * ( 1. - .5 * dirt ) * ( .8 + .35 * worn ) * ( 1. - .4 * sewn );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .50, .44, .36 ) * ( 1. - .4 * dirt ), ink.g ) * ( .8 + .4 * crease.z ); lets = mix( lets, vec3( .50, .30, .15 ), ink.g ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .012 ), ink.r ); lets *= ( 1. - .93 * ink.r ) * ( 1. - .55 * limp );`; // loose cloth lies in more than one layer
const never = (t, k, o = 0) => Math.sin(t * k + o) * Math.sin(t * k * .618 + o * 2.3); // does not repeat
const RINGS = [{ line: LINES[0], per: 3, sides: 32, r: WIDE }, { line: ARML, per: 3, sides: 12, r: THIN }, { line: ARMR, per: 3, sides: 12, r: THIN }];

const STREAM = 80, KICK = 48, STIFF = .22, STIFF3 = .10, SHOVE = 28, ARMS = [ARML, ARMR], TUBES = [LINES[0], ARML, ARMR]; // how the air pushes a bend out, kicks at the open end, stiffens him over one knot and over three; and what throws a fold open
const C = new Float32Array(3), D = new Float32Array(3), G = new Float32Array(3), H = new Float32Array(3), Z = new Float32Array(12); // where the tube's middle is, along it, its front, its side, and turns of the creases
// What a step works on. One dancer at a time, and nothing new is made while he dances
let X, O, P, thick, pinch, stir, fx, fy, fz;
const move = (i, ax, ay, az, drag) => { const j = i * 3, d = Math.exp(-TICK * drag), low = X[j + 1] < (i < CORE ? thick[i] : .01) + .03 ? .9 : 1; let vx = (X[j] - O[j]) * d * low + ax * TICK * TICK, vy = (X[j + 1] - O[j + 1]) * d + ay * TICK * TICK, vz = (X[j + 2] - O[j + 2]) * d * low + az * TICK * TICK; const v = Math.hypot(vx, vy, vz) / (13 * TICK); if (v > 1) { vx /= v; vy /= v; vz /= v; } O[j] = X[j]; O[j + 1] = X[j + 1]; O[j + 2] = X[j + 2]; X[j] += vx; X[j + 1] += vy; X[j + 2] += vz; };
const flow = (l, i, last, u, jet) => { // the stream pushes every bend outwards and kicks back where it leaves: a hose nobody holds
      const j = (l.at + i) * 3, p = P[l.at + i] * stir; if (i < last) { const k = -u * p / (l.gap * l.gap); fx = (X[j - 3] - 2 * X[j] + X[j + 3]) * k; fy = (X[j - 2] - 2 * X[j + 1] + X[j + 4]) * k; fz = (X[j - 1] - 2 * X[j + 2] + X[j + 5]) * k; } else fx = fy = fz = 0;
      if (i > last - 2) { const dx = X[j] - X[j - 3], dy = X[j + 1] - X[j - 2], dz = X[j + 2] - X[j - 1], k = -jet * p / (Math.hypot(dx, dy, dz) + 1e-6); fx += dx * k; fy += dy * k; fz += dz * k; } };
const lean = (i, x, y, z, k) => { const j = i * 3; X[j] += (x - X[j]) * k; X[j + 1] += (y - X[j + 1]) * k; X[j + 2] += (z - X[j + 2]) * k; };
const chain = (l, soft_, root) => { for (let i = 1; i < l.n; i++) { const j = (l.at + i) * 3, dx = X[j] - X[j - 3], dy = X[j + 1] - X[j - 2], dz = X[j + 2] - X[j - 1], d = Math.hypot(dx, dy, dz) + 1e-9, least = l.gap * (soft_ ? .5 + .5 * P[l.at + i] : .6), want = d > l.gap ? l.gap : d < least ? least : d, k = (want - d) / d * (i === 1 && root ? 1 : .5); X[j] += dx * k; X[j + 1] += dy * k; X[j + 2] += dz * k; if (i > 1 || !root) { X[j - 3] -= dx * k; X[j - 2] -= dy * k; X[j - 1] -= dz * k; } } };
const straight = (l, w, much) => { for (let i = w; i < l.n - w; i++) { const n = l.at + i, k = much * Math.max(0, P[n - w]) ** 1.3 * (1 - (w > 1 ? Math.max(pinch[n - 2], pinch[n - 1], pinch[n], pinch[n + 1], pinch[n + 2]) : pinch[n])); if (k < .002) continue; const j = n * 3, u = j - w * 3, v = j + w * 3, mx = ((X[u] + X[v]) / 2 - X[j]) * k, my = ((X[u + 1] + X[v + 1]) / 2 - X[j + 1]) * k, mz = ((X[u + 2] + X[v + 2]) / 2 - X[j + 2]) * k; X[j] += mx; X[j + 1] += my; X[j + 2] += mz; if (i > w) { X[u] -= mx / 2; X[u + 1] -= my / 2; X[u + 2] -= mz / 2; } X[v] -= mx / 2; X[v + 1] -= my / 2; X[v + 2] -= mz / 2; } };
const apart = (i, k, d) => { const u = i * 3, v = k * 3, dx = X[v] - X[u], dy = X[v + 1] - X[u + 1], dz = X[v + 2] - X[u + 2], q = dx * dx + dy * dy + dz * dz; if (q > d * d || q < 1e-9) return; const l = Math.sqrt(q), s = (d - l) / l * .3; X[v] += dx * s; X[v + 1] += dy * s; X[v + 2] += dz * s; if (i > 2) { X[u] -= dx * s; X[u + 1] -= dy * s; X[u + 2] -= dz * s; } };
const tilt = (r, twist, i) => r ? 0 : twist * (i / (KNOTS - 1)) ** 1.3, mid = (f, n, i, last) => (f[i ? n - 1 : n] + 2 * f[n] + f[i < last ? n + 1 : n]) / 4, swing = (h, x) => { Z[h] = Math.cos(x); Z[h + 1] = Math.sin(x); };

export class Dancer {
  static needs = { models: [], tex: ['f-dancer_r', 'f-nylon_n', 'w-rust', 'w-rust_n', 'w-rust_r'] };
  constructor({ tex }) {
    this.g = new T.Group(); this.air = this.hug = 0; this.side = PI; this.chest = V(0, HOLD, 0); // side: which way round him the one who holds him stands, 0 is +z
    this.X = new Float32Array(POINTS * 3); this.O = new Float32Array(POINTS * 3); for (const k of ['P', 'fold', 'pinch', 'thick', 'lamp', 'ec', 'es', 'kf', 'ks']) this[k] = new Float32Array(CORE); this.front = new Float32Array(CORE * 3); this.rim = new Float32Array(9 * 3); this.S = new Float32Array(6);
    this.roll = dice(41); this.down = 1; this.time = this.left = this.calm = this.danced = this.fling = this.twist = this.spin = this.want = 0; this.act = { kind: 'rest', t: 0, len: .4, knot: 12, x: 1, z: 0 }; this.was = [0, 0];
    this.lie(); this.sew(tex); this.fan(tex); this.update(TICK);
  }
  /** Folded up beside his fan, as somebody left him. */
  lie() {
    const { X, O } = this, put = (i, x, y, z) => { X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; }; [[0, .62, 0], [-.17, .70, .02], [-.36, .67, .05], [-.48, .50, .08], [-.55, .31, .12], [-.62, .13, .15]].forEach((p, i) => put(i, ...p));
    for (let i = 6; i < KNOTS; i++) { const j = i - 6, row = j >> 2, k = j % 4; put(i, -.72 - (row % 2 ? 3 - k : k) * .185 - .05 * Math.sin(row * 2.1), .05 + row * .05, .10 + row * .15 + k * .03); }
    for (const [l, dx, dz] of [[ARML, -.7, -.7], [ARMR, .35, .94]]) for (let j = 0; j < ARM; j++) put(l.at + j, X[SHOULDER * 3] + dx * REACH * j, .16 - .012 * j, X[SHOULDER * 3 + 2] + dz * REACH * j + .05 * Math.sin(j * 2));
    for (const l of RAGS) { const e = (LINES[l.up].at + LINES[l.up].n - 1) * 3; for (let j = 0; j < 4; j++) put(l.at + j, X[e] + Math.sin(l.turn) * l.gap * j, .03, X[e + 2] + Math.cos(l.turn) * l.gap * j); }
    O.set(X); for (const k of ['P', 'thick', 'fold']) this[k].fill(0); this.calm = 0; for (let i = 0; i < 160; i++) this.tick(); // no air left in him, or the folds throw each other about
  }
  /** What comes over him next. */
  next(alive) {
    const { act, roll } = this, a = roll() * 2 * PI, was = act.kind, r = roll(), s = roll(); act.t = 0; act.x = Math.sin(a); act.z = Math.cos(a); act.knot = 8 + 11 * roll() | 0; if (was === 'fold') this.fling = 1; // up go the arms
    if (was !== 'rest') { act.kind = 'rest'; act.len = .04 + .45 * s * s; } else if (alive < .5) act.len = .3; // after ten seconds it happens that he stands quite still and looks
    else if (this.danced > 10 && r > .84) { act.kind = 'stare'; act.len = 1.2 + 1.3 * s; this.danced = 0; } else if (r > .66) { act.kind = 'slap'; act.len = .5 + .3 * s; } else if (r > .54) { act.kind = 'bow'; act.len = .9 + .8 * s; } else { act.kind = 'fold'; act.len = .45 + .75 * s; }
  }
  tick() {
    ({ X, O, P, thick, pinch } = this); const { fold, act } = this, h = TICK, t = this.time += h, air = clamp(this.air, 0, 1), hug = clamp(this.hug, 0, 1), grip = soft(hug, 0, .06), hx = Math.sin(this.side), hz = Math.cos(this.side); let alive = air * (1 - hug) ** 1.5, push = 0, slap = 0;
    act.t += h; if (act.t > act.len) this.next(alive); const bell = Math.sin(PI * Math.min(1, act.t / act.len)); pinch.fill(0); this.danced = air > .6 ? this.danced + h : 0; this.fling *= Math.exp(-h * 5);
    if (act.kind === 'fold') { const k = Math.min(1, bell * 1.7) * alive; pinch[act.knot] = k; pinch[act.knot - 1] = pinch[act.knot + 1] = k * .6; push = act.t < act.len * .4 ? SHOVE * alive : 0; } else if (act.kind === 'bow') push = 10 * alive * Math.sin(2 * PI * act.t / act.len); else if (act.kind === 'slap') slap = 60 * bell * alive; else if (act.kind === 'stare') alive *= .1;
    // The air: quickly up, slowly out again. A weak fan fills only the lower end
    if (air < .3) this.down = 1; else if (P[KNOTS - 1] > .8) this.down *= Math.exp(-h * 4); const rise = this.down * soft(air, .1, .4) * (1 - grip); // he has to get up first: the air finds its way through the heap, and what is full stands like a post and takes the rest up with it
    P[0] += (air - P[0]) * (1 - Math.exp(-h * (5 + 7 * rise))); let open = 1; for (let i = 1; i < KNOTS; i++) {
      const up = i / KNOTS; open *= 1 - Math.max(fold[i] * (1 - .8 * rise), pinch[i] * .9, i === 5 ? hug * .985 : 0); const gets = Math.min(air * open, clamp(air * 1.3 - (1 - air) * 1.15 * up, 0, 1)), now = P[i];
      P[i] = gets < now ? now + (gets - now) * (1 - Math.exp(-h * (3.6 - 2.6 * hug))) : Math.max(now, now + (Math.min(gets, P[i - 1]) - now) * (1 - Math.exp(-h * 26))); P[i] *= Math.exp(-h * (1 - air) * (.2 + up)); }
    for (const l of ARMS) for (let j = 0; j < ARM; j++) P[l.at + j] += (P[SHOULDER] * .96 - P[l.at + j]) * (1 - Math.exp(-h * 14));
    this.twist += ((act.kind === 'stare' ? 0 : alive * (1.0 * never(t, .83) + .6 * never(t, 1.9, 2))) - this.twist) * (1 - Math.exp(-h * 3.5));
    // What pulls and pushes
    stir = .12 + .88 * alive;
    for (let i = 1; i < KNOTS; i++) { const p = P[i], up = i / KNOTS, w = alive * up, over = i > GRAB + 1.5 ? hug * (1.2 - p) * 8 : 0, k = i > act.knot ? push : 0, limp = air < .3 ? 1.4 * (1 - p) : 0; flow(LINES[0], i, KNOTS - 1, STREAM, KICK); move(i, fx + 7 * w * never(t, 2.3, i * .13) + act.x * k + hx * over - limp, fy - 7.5 * (1 - .93 * p), fz + 6 * w * never(t, 1.9, 4 + i * .11) + act.z * k + hz * over + limp * .5, p > .5 ? 1.2 : 2.6); }
    const head = (SHOULDER + 4) * 3; for (const l of ARMS) for (let j = 1, o = l === ARML ? 0 : 7; j < ARM; j++) { const i = l.at + j, q = i * 3, p = P[i], g = 22 * alive * p, k = j > 3 ? slap / (1 + Math.hypot(X[head] - X[q], X[head + 1] - X[q + 1], X[head + 2] - X[q + 2])) : 0; flow(l, j, ARM - 1, 15, 24); move(i, fx + g * never(t, 5.3, o + j * .35) + (X[head] - X[q]) * k, fy + g * .7 * never(t, 4.7, o + 2 + j * .35) - 7.5 * (1 - .95 * p) + 34 * this.fling * p + (X[head + 1] - X[q + 1]) * k, fz + g * never(t, 5.9, o + 4 + j * .35) + (X[head + 2] - X[q + 2]) * k, 2); }
    for (const l of RAGS) { const e = (LINES[l.up].at + LINES[l.up].n - 1) * 3, p = P[e / 3] * (.25 + .75 * alive), dx = X[e] - X[e - 3], dy = X[e + 1] - X[e - 2], dz = X[e + 2] - X[e - 1], k = 9 * p / (Math.hypot(dx, dy, dz) + 1e-6); for (let j = 1; j < 4; j++) { const i = l.at + j, q = i * 3, f = 60 * p; move(i, (dx * k - (X[q] - O[q]) / h) * 5 + f * never(t, 19, l.at + j * 1.3), (dy * k - (X[q + 1] - O[q + 1]) / h) * 5 - 7.5 + f * .6 * never(t, 23, l.at + j * 1.7), (dz * k - (X[q + 2] - O[q + 2]) / h) * 5 + f * never(t, 21, l.at + 3 + j * 1.5), 1); } }
    // What holds him together
    this.frames();
    for (let n = 0; n < 5; n++) {
      X[0] = X[2] = 0; X[1] = FOOT; lean(1, 0, FOOT + GAP, 0, .7 * P[0]); lean(2, 0, FOOT + 2 * GAP, 0, .25 * P[0]); if (hug) for (let i = 1; i < 6; i++) lean(i, 0, FOOT + i * GAP, 0, grip * (i > 3 ? .8 : .4));
      chain(LINES[0], true, true); if (rise > .01) for (let i = 2, j = 6; i < KNOTS; i++, j += 3) lean(i, 2 * X[j - 3] - X[j - 6], 2 * X[j - 2] - X[j - 5], 2 * X[j - 1] - X[j - 4], .10 * rise * P[i - 1] ** 2); straight(LINES[0], 1, STIFF); straight(LINES[0], 3, STIFF3); this.shoulders(); chain(ARML, true, true); chain(ARMR, true, true); straight(ARML, 1, .16); straight(ARMR, 1, .16); for (const l of RAGS) { this.root(l); chain(l, false, true); }
      if (n % 2) { // not into himself, his box, the ground or the one who holds him
        for (let i = 1; i < KNOTS; i++) for (let k = i + 4; k < KNOTS; k++) apart(i, k, (thick[i] + thick[k]) * .8); for (const l of ARMS) for (let j = 4; j < ARM; j++) for (let i = 2; i < KNOTS; i++) apart(i, l.at + j, .06 + thick[i] * .85);
        for (let i = 1; i < POINTS; i++) { const j = i * 3, r = i < CORE ? thick[i] : .012; if (X[j + 1] < r) X[j + 1] = r; const ax = .36 + r * .6 - Math.abs(X[j]), az = .36 + r * .6 - Math.abs(X[j + 2]), ay = .60 + r - X[j + 1]; if (i > 1 && ax > 0 && az > 0 && ay > 0) { if (ay < ax && ay < az) X[j + 1] += ay; else if (ax < az) X[j] += ax * Math.sign(X[j] || 1); else X[j + 2] += az * Math.sign(X[j + 2] || 1); } }
        if (hug > .02) for (let i = 7; i < POINTS; i++) { const j = i * 3, r = (i < CORE ? thick[i] : .01) + .19 * Math.min(1, hug * 3), out = X[j] * hx + X[j + 2] * hz, wide = Math.abs(X[j] * hz - X[j + 2] * hx), high = X[j + 1] - 1.84; if (wide > .5) continue; let dx = out - .36, dy = Math.max(0, high); if (high < 0) { if (out > .02 && out < .52 + r) { X[j] += (.52 + r - out) * hx; X[j + 2] += (.52 + r - out) * hz; } continue; } const d = Math.hypot(dx, dy) + 1e-6; if (d < r) { const k = (r - d) / d; dx *= k; X[j] += dx * hx; X[j + 2] += dx * hz; X[j + 1] += dy * k; } }
      }
    }
    // Where he is bent too far for the air
    for (let i = 2; i < KNOTS - 2; i++) { const j = i * 3; let dot = 0, p = 0, q = 0; for (let k = 0; k < 3; k++) { const u = X[j + k] - X[j + k - 6], v = X[j + k + 6] - X[j + k]; dot += u * v; p += u * u; q += v * v; } fold[i] = .97 * soft(-dot / Math.sqrt(p * q + 1e-12), -.5, .55); }
    for (let i = 0; i < CORE; i++) { const r = i < KNOTS ? WIDE : THIN; thick[i] = r * (.11 + .89 * soft(P[i], 0, .72)); }
  }
  /** Which way his front looks at every knot, carried up from the fan without turning. */
  frames() {
    const { front, twist, S } = this; let x = 0, y = 0, z = 1;
    for (const l of TUBES) for (let i = 0; i < l.n; i++) {
      if (l !== LINES[0] && !i) { const k = SHOULDER * 3; x = front[k]; y = front[k + 1]; z = front[k + 2]; }
      const j = (l.at + i) * 3, a = i ? j - 3 : j, b = i < l.n - 1 ? j + 3 : j; let tx = X[b] - X[a], ty = X[b + 1] - X[a + 1], tz = X[b + 2] - X[a + 2]; const d = Math.hypot(tx, ty, tz) + 1e-9; tx /= d; ty /= d; tz /= d; const s = x * tx + y * ty + z * tz, u = x - s * tx, v = y - s * ty, w = z - s * tz, e = Math.hypot(u, v, w); if (e > .05) { x = u / e; y = v / e; z = w / e; } front[j] = x; front[j + 1] = y; front[j + 2] = z;
    }
    // the shoulder: where his sides look, and up
    const j = SHOULDER * 3, tw = twist * (SHOULDER / KNOTS) ** 1.3; let tx = X[j + 3] - X[j - 3], ty = X[j + 4] - X[j - 2], tz = X[j + 5] - X[j - 1]; const d = Math.hypot(tx, ty, tz) + 1e-9; tx /= d; ty /= d; tz /= d; const fx = front[j], fy = front[j + 1], fz = front[j + 2], sx = ty * fz - tz * fy, sy = tz * fx - tx * fz, sz = tx * fy - ty * fx, c = Math.cos(tw), s = Math.sin(tw); S[0] = sx * c - fx * s; S[1] = sy * c - fy * s; S[2] = sz * c - fz * s; S[3] = tx; S[4] = ty; S[5] = tz;
  }
  shoulders() { const { S } = this, j = SHOULDER * 3, p = P[SHOULDER]; for (let s = -1; s < 2; s += 2) { const l = s < 0 ? ARML : ARMR, r = thick[SHOULDER] * .9 * s, x = X[j] + S[0] * r, y = X[j + 1] + S[1] * r, z = X[j + 2] + S[2] * r; lean(l.at, x, y, z, 1); for (let i = 1; i < 3; i++) { const k = REACH * i; lean(l.at + i, x + (S[0] * s * .82 + S[3] * .57) * k, y + (S[1] * s * .82 + S[4] * .57) * k, z + (S[2] * s * .82 + S[5] * .57) * k, (i > 1 ? .12 : .4) * p); } } }
  /** A rag hangs on the rim of what it was cut from. */
  root(l) { const { rim } = this, e = (LINES[l.up].at + LINES[l.up].n - 1) * 3, o = l.up * 9, r = l.at * 3, c = Math.cos(l.turn), s = Math.sin(l.turn); for (let k = 0; k < 3; k++) X[r + k] = X[e + k] + rim[o + k] * c + rim[o + 3 + k] * s; }
  // ---- The cloth ----
  sew(tex) {
    let n = 0; const uv = [], kind = [], index = []; for (const o of RINGS) { o.from = n; o.rings = (o.line.n - 1) * o.per + 1; const w = o.sides + 1; for (let j = 0; j < o.rings; j++) for (let k = 0; k <= o.sides; k++) { uv.push(k / o.sides, j / o.per * o.line.gap); kind.push(o.r === WIDE ? 0 : 1); if (j && k) { const v = n + j * w + k; index.push(v, v - 1, v - w, v - 1, v - 1 - w, v - w); } } n += o.rings * w; }
    for (const l of RAGS) { l.from = n; for (let j = 0; j < 8; j++) for (const s of [0, 1]) { uv.push(.04 * s + l.turn, j / 7 * l.gap * 3); kind.push(2); if (j) index.push(...(s ? [n + j * 2 + 1, n + j * 2, n + j * 2 - 1] : [n + j * 2, n + j * 2 - 2, n + j * 2 - 1])); } n += 16; }
    const g = this.geo = new T.BufferGeometry(), set = (k, a, w) => g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), w)); set('position', n * 3, 3); set('normal', n * 3, 3); set('state', n * 2, 2); set('uv', uv, 2); set('kind', kind, 1); g.setIndex(index); for (const k of ['position', 'normal', 'state']) g.attributes[k].setUsage(T.DynamicDrawUsage);
    this.wheel = RINGS.slice(0, 2).map(o => [1, 2, 3, 5, 6, 9, 11].map(m => Array.from({ length: o.sides + 1 }, (_, k) => [Math.cos(m * 2 * PI * k / o.sides), Math.sin(m * 2 * PI * k / o.sides)]).flat()).map(a => new Float32Array(a)));
    const bumps = tex['f-nylon_n'], m = this.nylon = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .47, side: T.DoubleSide, normalMap: bumps }); bumps.repeat.set(3, 1.72); this.held = { value: 0 };
    dress(m, 'nylon', s => { s.uniforms.uFace = { value: tex['f-dancer_r'] }; s.uniforms.uHug = this.held; s.vertexShader = 'attribute vec2 state; attribute float kind; varying vec4 vCloth; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = vec4( uv, state.x, kind ); vGlow = state.y;'); relit(s, THROUGH); s.fragmentShader = 'uniform sampler2D uFace; uniform float uHug; varying vec4 vCloth; varying float vGlow;\n' + s.fragmentShader.replace('#include <map_fragment>', NYLON).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor += .12 * limp;').replace('#include <normal_fragment_maps>', 'normal = normalize( tbn * vec3( ( crease.xy * 2. - 1. ) * ( .46 + .22 * limp + .5 * held ) + vec2( .50 * tuck, 0. ), 1. ) );').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vGlow * lets * ( .20 + .80 * abs( normal.z ) ) * mix( 1., .35 + 1.1 * crease.z, .6 + .4 * limp ) * clamp( 1. + 2.2 * dot( normal - nonPerturbedNormal, viewMatrix[ 1 ].xyz + viewMatrix[ 0 ].xyz ), .15, 2.2 ); /* the light in him comes from below: a crease has a bright and a dark side */'); });
    const e = this.skin = new T.Mesh(g, m); e.frustumCulled = false; e.castShadow = true; this.g.add(e); // he takes no shadows: light goes right through him, his own back would put his front in the dark
  }
  /** Lays the cloth round the knots: round where there is air, flat where there is none, pinched in a fold, creased where it is loose. */
  cloth() {
    ({ X, P, thick } = this); const { front, lamp, ec, es, kf, ks, fold, rim, twist, time: t } = this, { position, normal, state } = this.geo.attributes, A = position.array, N = normal.array, U = state.array, hug = clamp(this.hug, 0, 1);
    this.held.value = soft(hug, 0, .06); lamp[0] = this.want * (.28 - .10 * hug); for (let i = 1; i < KNOTS; i++) lamp[i] = lamp[i - 1] * (1 - .72 * fold[i]) * (i < 12 ? .87 : .96); for (const l of ARMS) for (let j = 0; j < ARM; j++) lamp[l.at + j] = lamp[SHOULDER] * .72 * .93 ** j;
    for (let r = 0; r < 3; r++) {
      const { line: l, per, sides, from, rings, r: R } = RINGS[r], w = sides + 1, wheel = this.wheel[r ? 1 : 0], big = r ? .5 : 1, last = l.n - 1, w1 = wheel[0], w2 = wheel[1], w3 = wheel[2], w5 = wheel[3], w6 = wheel[4], w9 = wheel[5], w11 = wheel[6];
      for (let i = 0; i < l.n; i++) { // how it lies at every knot
        const n = l.at + i, j = n * 3, u = i ? j - 3 : j, v = i < l.n - 1 ? j + 3 : j; let tx = X[v] - X[u], ty = X[v + 1] - X[u + 1], tz = X[v + 2] - X[u + 2]; const d = Math.hypot(tx, ty, tz) + 1e-9; tx /= d; ty /= d; tz /= d; const fx = front[j], fy = front[j + 1], fz = front[j + 2], sx = ty * fz - tz * fy, sy = tz * fx - tx * fz, sz = tx * fy - ty * fx, q = 1 / (l.gap * l.gap), kx = (X[u] - 2 * X[j] + X[v]) * q, ky = (X[u + 1] - 2 * X[j + 1] + X[v + 1]) * q, kz = (X[u + 2] - 2 * X[j + 2] + X[v + 2]) * q, inner = i && i < l.n - 1 ? 1 : 0;
        const a = (kx * fx + ky * fy + kz * fz) * inner, b = (kx * sx + ky * sy + kz * sz) * inner, k = Math.hypot(a, b), limp = 1 - P[n], g = limp * 1.6 * soft(-X[j + 1], -.7, -.1), h = Math.min(k * .5, 2.5) / (k * k + 1e-6), tw = tilt(r, twist, i); kf[n] = a; ks[n] = b; // flat across the bend, flat on the ground, or else front to back
        ec[n] = (a * a - b * b) * h + (fy * fy - sy * sy) * g + .35 * Math.cos(2 * tw); es[n] = 2 * a * b * h + 2 * fy * sy * g + .35 * Math.sin(2 * tw); thick[n] = Math.min(R * (.11 + .89 * soft(P[n], 0, .72)), Math.max(R * .13, .6 * big / Math.max(k, .01)));
      }
      for (let j = 0; j < rings; j++) {
        const i = Math.min(l.n - 2, j / per | 0), f = j / per - i, n = l.at + i, q = n * 3, m = lerp(mid(thick, n, i, last), mid(thick, n + 1, i + 1, last), f), c2 = lerp(mid(ec, n, i, last), mid(ec, n + 1, i + 1, last), f), s2 = lerp(mid(es, n, i, last), mid(es, n + 1, i + 1, last), f), p = lerp(P[n], P[n + 1], f), limp = 1 - p, s = (i + f) * l.gap, glow = lerp(lamp[n], lamp[n + 1], f), k1 = lerp(kf[n], kf[n + 1], f), k2 = lerp(ks[n], ks[n + 1], f), k = Math.hypot(k1, k2) + 1e-6;
        // the middle, on a smooth line through the knots
        const u0 = i ? q - 3 : q, u3 = i < l.n - 2 ? q + 6 : q + 3; for (let c = 0; c < 3; c++) { const p0 = X[u0 + c], p1 = X[q + c], p2 = X[q + 3 + c], p3 = X[u3 + c]; C[c] = p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); D[c] = p2 - p0 + 2 * f * (2 * p0 - 5 * p1 + 4 * p2 - p3) + 3 * f * f * (3 * (p1 - p2) + p3 - p0); G[c] = lerp(front[q + c], front[q + 3 + c], f); }
        let d = Math.hypot(D[0], D[1], D[2]) + 1e-9; const tied = r ? 0 : 1 - soft(s, .03, .22); D[0] *= (1 - tied) / d; D[1] = D[1] * (1 - tied) / d + tied; D[2] *= (1 - tied) / d; d = Math.hypot(D[0], D[1], D[2]) + 1e-9; D[0] /= d; D[1] /= d; D[2] /= d; d = G[0] * D[0] + G[1] * D[1] + G[2] * D[2]; for (let c = 0; c < 3; c++) G[c] -= D[c] * d; d = Math.hypot(G[0], G[1], G[2]) + 1e-9; for (let c = 0; c < 3; c++) G[c] /= d; H[0] = D[1] * G[2] - D[2] * G[1]; H[1] = D[2] * G[0] - D[0] * G[2]; H[2] = D[0] * G[1] - D[1] * G[0];
        const al = .5 * Math.atan2(s2, c2), ca = Math.cos(al), sa = Math.sin(al), turn = tilt(r, twist, i + f) - al, ct = Math.cos(turn), st = Math.sin(turn), held = r ? 1 : (1 - (.22 * soft(hug, 0, .06) + .36 * hug) * Math.exp(-(((s - HOLD + FOOT) / .2) ** 2))) * (1 + (s < HOLD - FOOT - .1 ? .05 : 0) * hug) * (.93 + .07 * soft(s, 0, .25)) * (1 - .08 * soft(s, 5, 5.27)), Rr = (r ? R * (1 - .26 * j / rings) : R) * held, b = Math.max(Math.min(m, Rr), Rr * tied), a = (PI * Rr + (2 - PI) * b) / 2 * (1 - .36 * limp);
        // creases: long loose ones, short ones inside a bend, and the shiver of the air
        const bent = Math.min(1, k * .30), bc = k1 / k, bs = k2 / k, z1 = big * limp * .040, z2 = big * limp * .030, z3 = big * limp * .014, y1 = p * big * .0080, y2 = p * big * .0045, y3 = r ? 0 : .024 * soft(hug, 0, .06) * Math.exp(-(((s - HOLD + FOOT) / .34) ** 2)), o = r * 9; swing(0, 3.1 * s + o); swing(2, -7.3 * s + 2 * Math.sin(s * 2.3) + o); swing(4, 17 * s + o); swing(6, 11 * s - 46 * t + o); swing(8, -17 * s - 63 * t + o); swing(10, 34 * s + o);
        for (let v = 0; v <= sides; v++) {
          const y = v * 2, c1 = w1[y], s1 = w1[y + 1], cp = c1 * ct - s1 * st, sp = s1 * ct + c1 * st, lx = b * cp, ly = a * sp, nl = 1 / Math.hypot(a * cp, b * sp), nx = a * cp * nl, ny = b * sp * nl; // along the thin way, along the wide way
          const px = lx * ca - ly * sa, py = lx * sa + ly * ca, facing = (px * bc + py * bs) / (Math.hypot(px, py) + 1e-6), out = z1 * (w2[y + 1] * Z[0] + w2[y] * Z[1]) + z2 * (w5[y + 1] * Z[2] + w5[y] * Z[3]) + z3 * (w9[y + 1] * Z[4] + w9[y] * Z[5]) + y1 * (w6[y + 1] * Z[6] + w6[y] * Z[7]) + y2 * (w11[y + 1] * Z[8] + w11[y] * Z[9]) + y3 * (w9[y] + .6 * w5[y + 1]) + (facing > 0 ? facing * bent * .034 * big * (w3[y + 1] * Z[10] + w3[y] * Z[11]) : 0);
          const qx = px + (nx * ca - ny * sa) * out, qy = py + (nx * sa + ny * ca) * out, e = (from + j * w + v) * 3; A[e] = C[0] + G[0] * qx + H[0] * qy; const up = C[1] + G[1] * qx + H[1] * qy; A[e + 1] = up < .012 ? .012 : up; A[e + 2] = C[2] + G[2] * qx + H[2] * qy; const g = e / 3 * 2; U[g] = p; U[g + 1] = glow;
        }
        if (j === rings - 1) for (let c = 0; c < 3; c++) { rim[r * 9 + c] = (G[c] * ca + H[c] * sa) * b; rim[r * 9 + 3 + c] = (H[c] * ca - G[c] * sa) * a; rim[r * 9 + 6 + c] = D[c]; }
      }
      for (let j = 0; j < rings; j++) for (let v = 0; v <= sides; v++) { // and which way it looks now
        const e = (from + j * w + v) * 3, x = (from + j * w + (v ? v - 1 : sides - 1)) * 3, y = (from + j * w + (v < sides ? v + 1 : 1)) * 3, z = (from + (j ? j - 1 : j) * w + v) * 3, q = (from + (j < rings - 1 ? j + 1 : j) * w + v) * 3, ax = A[y] - A[x], ay = A[y + 1] - A[x + 1], az = A[y + 2] - A[x + 2], bx = A[q] - A[z], by = A[q + 1] - A[z + 1], bz = A[q + 2] - A[z + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, d = 1 / (Math.hypot(nx, ny, nz) + 1e-12); N[e] = nx * d; N[e + 1] = ny * d; N[e + 2] = nz * d;
      }
    }
    for (const l of RAGS) { // strips four fingers wide, cut with scissors
      const o = l.up * 9, c = Math.cos(l.turn), s = Math.sin(l.turn), e0 = LINES[l.up].at + LINES[l.up].n - 1; let wx = rim[o + 3] * c - rim[o] * s, wy = rim[o + 4] * c - rim[o + 1] * s, wz = rim[o + 5] * c - rim[o + 2] * s; for (let j = 0; j < 8; j++) {
        const u = j / 7 * 3, i = Math.min(2, u | 0), f = u - i, q = (l.at + i) * 3, u0 = i ? q - 3 : q, u3 = i < 2 ? q + 6 : q + 3; for (let c = 0; c < 3; c++) { const p0 = X[u0 + c], p1 = X[q + c], p2 = X[q + 3 + c], p3 = X[u3 + c]; C[c] = p1 + .5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); D[c] = p2 - p0 + 2 * f * (2 * p0 - 5 * p1 + 4 * p2 - p3) + 3 * f * f * (3 * (p1 - p2) + p3 - p0); }
        let d = Math.hypot(D[0], D[1], D[2]) + 1e-9; const tx = D[0] / d, ty = D[1] / d, tz = D[2] / d; d = wx * tx + wy * ty + wz * tz; wx -= tx * d; wy -= ty * d; wz -= tz * d; d = Math.hypot(wx, wy, wz) + 1e-9; wx /= d; wy /= d; wz /= d; const nx = wy * tz - wz * ty, ny = wz * tx - wx * tz, nz = wx * ty - wy * tx, h = (l.up ? .026 : .042) * (j > 5 ? 1 - .3 * (j - 5) : 1);
        for (let k = 0; k < 2; k++) { const e = (l.from + j * 2 + k) * 3, z = k ? h : -h; A[e] = C[0] + wx * z; A[e + 1] = Math.max(.012, C[1] + wy * z); A[e + 2] = C[2] + wz * z; N[e] = nx; N[e + 1] = ny; N[e + 2] = nz; U[e / 3 * 2] = P[e0]; U[e / 3 * 2 + 1] = lamp[e0] * (1 - j * .1); }
      }
    }
    position.needsUpdate = normal.needsUpdate = state.needsUpdate = true;
  }
  // ---- The fan he stands on: a box of sheet iron with a wheel in it ----
  fan({ 'w-rust': map, 'w-rust_n': normalMap, 'w-rust_r': orm }) {
    const P = new Pile(), W = new Pile(), tint = [], hues = [], h = .33, top = .56, done = (r, g, b, p = P, l = tint) => { while (l.length < p.p.length) l.push(r, g, b); }, at = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), Q().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1));
    for (const s of [-1, 1]) { P.sheet('x', s * (h - .008), s, -h, h, .05, top); P.sheet('x', s * (h - .012), -s, -h, h, .05, top); } P.sheet('z', h - .008, 1, -h, h, .05, top); P.sheet('z', .06, -1, -h, h, .05, top); P.sheet('z', .008 - h, -1, -h, h, .05, top, [[-.232, .232, .075, .54]]); P.add(new T.RingGeometry(.236, .336, 40), at(0, .3075, .004 - h, 0, PI)); P.sheet('y', top - .006, 1, -h, h, -h, h, [[-.17, .17, -.17, .17]]); P.add(new T.RingGeometry(.236, .336, 40), at(0, top - .003, 0, -PI / 2)); done(.62, .60, .50);
    for (const x of [-h, h]) for (const z of [-h, h]) { P.box(x, (top + .04) / 2, z, .042, top - .04, .042); for (const y of [.06, top - .015]) if (x < 0) P.bar([x, y, z], [-x, y, z], .040, .034); } for (const x of [-h, h]) for (const y of [.06, top - .015]) P.bar([x, y, -h], [x, y, h], .040, .034); done(.44, .42, .36); // angle iron
    P.add(new T.CylinderGeometry(.247, .247, .13, 40, 1, true), at(0, .61, 0)); for (const s of [-1, 1]) P.pipe([[s * h, .40, -.12], [s * (h + .055), .40, -.12], [s * (h + .055), .40, .12], [s * h, .40, .12]], .009, false, .025, 8); for (let r = .035; r < .25; r += .030) P.add(new T.TorusGeometry(r, .0026, 5, 40), at(0, .3075, -h - .012)); P.add(new T.TorusGeometry(.249, .008, 8, 40), at(0, .3075, -h - .006)); for (let i = 0; i < 4; i++) P.add(new T.CylinderGeometry(.0034, .0034, .50, 6), at(0, .3075, -h - .008, 0, 0, i * PI / 4 + .2)); done(.80, .80, .78); // bare steel
    for (const x of [-1, 1]) for (const z of [-1, 1]) P.add(new T.CylinderGeometry(.038, .046, .11, 12), at(x * (h - .03), .005, z * (h - .03))); P.box(.215, .16, -h - .030, .12, .15, .05); P.pipe([[.215, .09, -h - .03], [.205, .03, -h - .05], [.10, .012, -h - .12], [0, .010, -.55]], .0085, false, .03, 8); P.add(new T.CylinderGeometry(.262, .262, .034, 40, 1, true), at(0, .655, 0)); P.box(.262, .655, .06, .022, .044, .06); P.add(new T.CylinderGeometry(.243, .243, .30, 32, 1, true), at(0, .3075, -.15, PI / 2)); done(.10, .095, .09); // rubber, cable, the strap round his foot, the hole
    W.add(new T.CylinderGeometry(.045, .05, .09, 16), at(0, 0, 0, PI / 2)); for (let i = 0; i < 5; i++) { const g = new T.PlaneGeometry(.185, .15, 5, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = p.getX(k) + .135, v = p.getY(k) * (.7 + u * 1.6), a = .95 - u * 2.2; p.setXYZ(k, u, v * Math.cos(a), v * Math.sin(a) + v * v * .8); } g.computeVertexNormals(); W.add(g, at(0, 0, 0, 0, 0, i * PI * .4)); } done(.52, .52, .50, W, hues);
    const m = new T.MeshStandardMaterial({ map, normalMap, roughnessMap: orm, metalnessMap: orm, metalness: .55, vertexColors: true, side: T.DoubleSide }), make = (p, c) => { const g = p.geometry(), e = new T.Mesh(g.setAttribute('color', new T.Float32BufferAttribute(c, 3)), m); e.castShadow = e.receiveShadow = true; this.g.add(e); return e; };
    make(P, tint); this.blades = make(W, hues); this.blades.position.set(0, .3075, -.22);
    // What he throws on the ground around him. Its depth is taken a little nearer, or the dirt would show through
    this.pool = { uGlow: { value: 0 }, uAt: { value: new T.Vector2() } }; const e = new T.Mesh(new T.PlaneGeometry(6.4, 6.4).rotateX(-PI / 2), spark('uniform vec2 uAt; varying vec2 vAt; void main() { vec3 p = position + vec3( uAt.x, 0., uAt.y ); vAt = p.xz; vec4 v = modelViewMatrix * vec4( p, 1. ), s = projectionMatrix * v; v.xyz *= 1. - .10 / length( v.xyz ); vec4 n = projectionMatrix * v; gl_Position = vec4( s.xy, n.z / n.w * s.w, s.w ); }', 'uniform float uGlow; uniform vec2 uAt; varying vec2 vAt; void main() { float d = length( vAt - uAt * .5 ), r = length( vAt - uAt ); gl_FragColor = vec4( vec3( .115, .0085, .0035 ) * uGlow * smoothstep( 3.1, .4, r ) * smoothstep( .30, .75, length( vAt ) ) / ( 1. + d * d * 1.3 ), 1. ); }', this.pool)); e.position.y = .02; e.frustumCulled = false; this.g.add(e);
  }
  update(dt) {
    const air = clamp(this.air, 0, 1), hug = clamp(this.hug, 0, 1), { was, X, O } = this; if (was[0] !== air || was[1] !== hug || air > 0) this.calm = 0; was[0] = air; was[1] = hug;
    this.want += (air - this.want) * (1 - Math.exp(-dt * 14)); this.spin += dt * 34 * this.P[0]; this.blades.rotation.z = this.spin;
    if (this.calm < 1.5) { // when he lies still nothing is worked out
      this.left = Math.min(this.left + dt, .1); while (this.left >= TICK) { this.tick(); this.left -= TICK; } this.cloth(); let most = 0; for (let i = 0; i < CORE * 3; i++) most = Math.max(most, Math.abs(X[i] - O[i])); this.calm = most < .0006 && air === 0 ? this.calm + dt : 0; let x = 0, z = 0, l = 0; for (let i = 0; i < KNOTS; i++) { x += X[i * 3] / KNOTS; z += X[i * 3 + 2] / KNOTS; l += this.lamp[i] / KNOTS; } this.pool.uAt.value.set(x, z); this.pool.uGlow.value = l * 1.6; }
    const j = Math.round(GRAB) * 3, k = 1 - hug; this.chest.set(X[j] * k, HOLD, X[j + 2] * k); this.g.updateWorldMatrix(true, false); this.g.localToWorld(this.chest);
  }
}
