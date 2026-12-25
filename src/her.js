import * as T from 'three';
import { phone } from './load.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, ease = k => k * k * (3 - 2 * k), step = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
const FING = ['thumb', 'index', 'middle', 'ring', 'pinky'];

// A pose of one hand, 17 numbers: where the wrist is from the eyes [out, up, ahead], where the fingers point, where the palm looks, where the elbow goes,
// and how far each finger is closed. Out is away from the middle, so one pose serves both hands.
const P = (at, dir, palm, pole, curl) => [...at, ...dir, ...palm, ...pole, ...curl];
const POSE = {
  rest: P([.205, -.205, .43], [-.40, .14, .90], [-.62, -.77, .05], [.55, -.8, -.2], [.25, .30, .38, .46, .52]),
  torch: P([.180, -.185, .41], [-.42, .28, .86], [-.88, -.18, -.36], [.6, -.8, -.2], [.62, .74, .86, .90, .92]),
  box: P([.185, -.225, .42], [-.22, .06, .97], [-.80, .60, .05], [.8, -.6, -.2], [.30, .22, .24, .28, .32]),
  set: P([.312, -.342, .50], [-.10, .10, .99], [-.985, .10, -.05], [.75, -.65, -.1], [.36, .16, .18, .22, .27]), // a carton as wide as she is: one hand flat on either side
  handle: P([.185, -.190, .40], [-.30, .34, .89], [-.86, -.30, -.30], [.6, -.8, -.2], [.62, .80, .88, .92, .92]),
  low: P([.24, -.42, .22], [-.15, -.35, .92], [-.92, -.25, .1], [.5, -.7, -.5], [.25, .32, .40, .46, .52]),
  back: P([.13, -.16, .20], [-.2, .72, .66], [-.1, -.5, .86], [.6, -.8, -.1], [.2, .25, .3, .34, .38]),
  shove: P([.125, -.115, .44], [-.12, .93, .34], [-.04, -.32, .94], [.75, -.6, 0], [.12, .06, .06, .08, .12]),
  press: P([.10, -.135, .40], [-.22, .22, .95], [-.55, -.83, .1], [.7, -.7, 0], [.75, .04, .82, .92, .95]),
  reach: P([.13, -.14, .42], [-.22, .12, .97], [-.62, -.76, .2], [.7, -.7, 0], [.15, .10, .12, .16, .2]),
  up: P([.15, .13, .24], [-.42, .55, .72], [-.35, -.70, .62], [1, .05, -.25], [.72, .84, .88, .9, .9]),
  pull: P([.17, -.22, .20], [-.36, -.10, .92], [-.35, -.92, .1], [1, -.15, -.2], [.72, .84, .88, .9, .9]),
  clutch: P([.095, -.10, .40], [-.30, .62, .72], [-.93, -.20, .1], [.6, -.78, -.2], [.62, .66, .72, .76, .80]), // both round the arm that is in her
  claws: P([.15, -.165, .50], [-.08, -.10, .99], [0, -1, -.10], [.55, -.35, -.7], [.22, .30, .32, .36, .42]), // flat on the boards, and holding on to them
  limp: P([.105, -.10, .47], [-.16, .62, .77], [-.98, .10, -.12], [.4, -.9, -.2], [.18, .34, .42, .50, .56]), // on her side on the floor: one hand lies before her, on its back
  gone: P([.30, -.55, .10], [-.1, -.6, .8], [-.9, -.2, .1], [.5, -.7, -.5], [.25, .32, .40, .46, .52]),
  wheel: P([.17, -.30, .40], [-.10, .62, .78], [-.80, -.05, .60], [.62, -.78, -.1], [.55, .66, .72, .78, .84]), // round the rim, at ten to two
  bar: P([.55, .04, 0], [.80, -.30, .30], [.05, -.88, -.46], [.10, -.96, -.2], [.10, .10, .18, .26, .36]), // along the crossbar, as it is and not as the picture is wide
  lap: P([.12, -.32, .30], [-.16, -.10, .98], [-.10, -.99, -.08], [.20, -.70, -.68], [.16, .20, .24, .28, .34]), // on her thighs, the elbows hang down
  mouth: P([.115, -.215, .20], [-.62, .74, .26], [-.42, -.10, -.90], [.6, -.8, .1], [.62, .10, .14, .20, .28]),
};
// A rod in the fist: F is where it points, e the side the knuckles are on, both [out, up, ahead]
const LEAN = .6, grip = (at, F, e, pole, curl) => { const f = V(...F).normalize(), g = V(...e); g.addScaledVector(f, -g.dot(f)).normalize(); const dir = f.clone().multiplyScalar(Math.sin(LEAN)).addScaledVector(g, Math.cos(LEAN)), index = f.clone().multiplyScalar(Math.cos(LEAN)).addScaledVector(g, -Math.sin(LEAN)); return P(at, dir.toArray(), V().crossVectors(dir, index).toArray(), pole, curl); };
const FIST = [.72, .84, .90, .94, .96]; POSE.torch = grip([.232, -.282, .395], [-.10, .03, 1], [-.74, .67, 0], [.55, -.82, -.2], FIST); POSE.handle = grip([.215, -.235, .39], [-.25, .25, 1], [.2, 1, 0], [.7, -.75, -.2], FIST);
POSE.box = P([.250, -.216, .37], [-.10, -.13, 1], [-.93, -.36, -.06], [.9, -.45, -.2], [.05, .16, .20, .24, .28]);
POSE.feel = P([.105, -.185, .47], [-.14, .66, .74], [-.10, -.52, .85], [.72, -.68, 0], [.16, .10, .08, .12, .18]); // before her in the dark, to find what is there first
const ACTS = { grab: .8, push: .85, press: .7, cloth: 2.3, gasp: 1.3, clutch: 2.4, claws: 3 };

// ---- One arm: shoulder, elbow, wrist, fingers ------------------------------------------------------------------------------------------------
// Every bone stands upright at rest (tools/build-her.sh), so a bone's turn is a turn of the body. The model looks at +z with its left hand at +x.
const X = V(), Y = V(), Z = V(), M = new T.Matrix4(), M2 = new T.Matrix4(), a = V(), b = V(), c = V(), d = V(), q = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), v3 = V(), v4 = V(), E3 = new T.Euler(), E4 = new T.Euler(0, 0, 0, 'YXZ'), HALF = new T.Matrix4().makeRotationY(Math.PI), ONE = V(1, 1, 1);
const look = (out, main, side) => { X.copy(main).normalize(); Z.crossVectors(X, side).normalize(); Y.crossVectors(Z, X); return out.makeBasis(X, Y, Z); };
/** The turn that takes one pair of directions to another. */
const turn = (out, m0, s0, m1, s1) => out.setFromRotationMatrix(look(M, m1, s1).multiply(look(M2, m0, s0).transpose()));
/** The same pose for eyes that look elsewhere than her chest does: yaw and pitch, how far they have turned away from it. */
const seen = (x, s, yaw, pitch, out = []) => { const c = Math.cos(yaw), d = Math.sin(yaw), e = Math.cos(pitch), f = Math.sin(pitch); for (let i = 12; i < 17; i++) out[i] = x[i]; for (let i = 0; i < 12; i += 3) { const u = x[i] * s, y = x[i + 1], z = x[i + 2], w = z * c + u * d; out[i] = (u * c - z * d) * s; out[i + 1] = y * e - w * f; out[i + 2] = y * f + w * e; } return out; };
/** And back: what her eyes see of a pose, as her chest has it. */
const felt = (x, s, yaw, pitch, out = []) => { const c = Math.cos(yaw), d = Math.sin(yaw), e = Math.cos(pitch), f = Math.sin(pitch); for (let i = 12; i < 17; i++) out[i] = x[i]; for (let i = 0; i < 12; i += 3) { const u = x[i] * s, y = x[i + 1] * e + x[i + 2] * f, w = x[i + 2] * e - x[i + 1] * f; out[i] = (u * c + w * d) * s; out[i + 1] = y; out[i + 2] = w * c - u * d; } return out; };
class Arm {
  constructor(bones, s, info) {
    const b = this.b = k => bones[`${k}_${s}`], at = k => { let o = b(k), p = V(); while (o && o.isBone) { p.add(o.position); o = o.parent; } return p; }; this.s = s === 'l' ? 1 : -1; this.bones = {}; for (const k of ['upperarm', 'elbow', 'lowerarm', 'twist', 'hand', ...FING.flatMap(f => [1, 2, 3].map(n => `${f}_0${n}`))]) this.bones[k] = b(k);
    this.S = at('upperarm'); const E = at('lowerarm'), W = at('hand'); this.u = E.clone().sub(this.S); this.f = W.clone().sub(E); this.lu = this.u.length(); this.lf = this.f.length(); this.n = V().crossVectors(this.u, this.f);
    const side = v => V(v[0] * this.s, v[1], v[2]); this.dir = side(info.dir); this.palm = side(info.palm); this.hinge = Object.fromEntries(FING.map(f => [f, side(info.hinge[f]).multiply(V(1, 1, 1)).multiplyScalar(this.s)]));
    this.rest = this.bones.upperarm.position.clone(); this.R = { u: new T.Quaternion(), l: new T.Quaternion(), h: new T.Quaternion() }; this.wrist = V(); this.grip = V().copy(this.dir).multiplyScalar(.085).addScaledVector(this.palm, .035);
  }
  /** x: a pose, eye: where the eyes are in the arm's own space, S: the shoulder, spread: fingers apart. base: how the thing the arm hangs from is turned. */
  pose(x, eye, S, base = null, spread = 0) {
    const s = this.s, W = a.set(x[0] * s, x[1], x[2]).add(eye), B = this.bones, R = this.R, D = b.copy(W).sub(S); let l = D.length(); const max = (this.lu + this.lf) * .985, min = Math.abs(this.lu - this.lf) + .07; D.divideScalar(l || 1); l = clamp(l, min, max); W.copy(S).addScaledVector(D, l); this.wrist.copy(W);
    const cos = clamp((this.lu ** 2 + l * l - this.lf ** 2) / (2 * this.lu * l), -1, 1), pole = c.set(x[9] * s, x[10], x[11]); pole.addScaledVector(D, -pole.dot(D)).normalize(); const E = d.copy(S).addScaledVector(D, cos * this.lu).addScaledVector(pole, Math.sqrt(1 - cos * cos) * this.lu);
    const u = E.clone().sub(S), f = W.clone().sub(E), n = V().crossVectors(u, f); if (n.lengthSq() < 1e-7) n.crossVectors(D, pole).negate(); // the elbow never folds the wrong way: the bend is always towards the pole
    turn(R.u, this.u, this.n, u, n); turn(R.l, this.f, this.n, f, n); turn(R.h, this.dir, this.palm, V(x[3] * s, x[4], x[5]), V(x[6] * s, x[7], x[8]));
    const inv = (r, o) => q.copy(r).invert().multiply(o); B.upperarm.quaternion.copy(base ? inv(base, R.u) : R.u); B.lowerarm.quaternion.copy(inv(R.u, R.l)); B.elbow.quaternion.identity().slerp(B.lowerarm.quaternion, .5);
    // The wrist turns in the whole forearm: the part of the hand's turn that runs along it goes into the twist bone
    const h = inv(R.l, R.h), ax = c.copy(this.f).normalize(), t = q2.set(...ax.clone().multiplyScalar(ax.x * h.x + ax.y * h.y + ax.z * h.z).toArray(), h.w); if (t.lengthSq() < 1e-6) t.identity(); t.normalize(); if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w); B.hand.quaternion.copy(h); B.twist.quaternion.identity().slerp(t, .8);
    FING.forEach((k, i) => { const g = x[12 + i], sp = spread * [-.5, .16, .02, -.08, -.18][i]; for (let j = 1; j <= 3; j++) { const w = i ? [1.35, 1.75, 1.05][j - 1] : [.35, .75, 1.1][j - 1]; B[`${k}_0${j}`].quaternion.setFromAxisAngle(this.hinge[k], g * w - (i ? .12 : .05)); if (j === 1 && sp) B[`${k}_01`].quaternion.premultiply(q.setFromAxisAngle(this.palm, sp * s)); } });
  }
}

// ---- Cloth and skin under a torch held an arm's length away ----------------------------------------------------------------------------------
// The torch lights a hall from here, so close up its strength is squeezed. The strip sends light back where it came from, and what the beam hits throws some light back on her.
/* shirt: a uniform, 1 = the jacket is off, and what was its sleeve is that of a grey shirt */
export function lit(m, { near = false, strip = 0, bounce = 0, shirt = null } = {}) {
  m.onBeforeCompile = s => {
    if (shirt) { s.uniforms.uShirt = shirt; s.fragmentShader = 'uniform float uShirt;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n float bare = uShirt * step(vMapUv.x, .5); if (bare > .5) { float l = dot(diffuseColor.rgb, vec3(.4)); diffuseColor.rgb = vec3(.056, .051, .049) * (.72 + .9 * smoothstep(.0, .16, l)); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 1., bare);'); }
    if (near) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = gl_Position.z * .2 - .8 * gl_Position.w;'); // never inside a wall
    const L = T.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'directLight.color /= 1. + dot(directLight.color, vec3(.33)) * .34; back += directLight.color; RE_Direct( directLight,');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', `vec3 back = vec3(0.);\n${L}
      reflectedLight.directSpecular /= 1. + dot(reflectedLight.directSpecular, vec3(.33)) * 2.5; // wet, but nothing on her burns white
      vec3 spill = vec3(0.);
      #if NUM_SPOT_LIGHTS > 0
        for (int i = 0; i < NUM_SPOT_LIGHTS; i++) { vec3 o = spotLights[i].position + vViewPosition; spill += spotLights[i].color / (1. + dot(o, o) * 3.); }
      #endif
      spill /= 1. + dot(spill, vec3(.33)) * .05; irradiance += spill * ${bounce.toFixed(3)} * (.35 + .65 * max(0., dot(geometryNormal, normalize(vec3(.1, .45, -.9)))));`)
      .replace('#include <metalnessmap_fragment>', strip ? `float metalnessFactor = 0.; float shine = texture2D(metalnessMap, vMetalnessMapUv).b${shirt ? ' * (1. - bare)' : ''};` : '#include <metalnessmap_fragment>')
      .replace('#include <opaque_fragment>', `${strip ? `outgoingLight += shine * vec3(.95, .98, 1.) * (back * ${(.08 * strip).toFixed(3)} + spill * ${(.014 * strip).toFixed(4)});` : ''}\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `her${+near}${strip}${bounce}${+!!shirt}`; return m;
}

// ---- Her legs ----------------------------------------------------------------------------------------------------------------------------------
// A foot that is down stays where it is, whatever the rest of her does. She lifts it when she has gone far enough, or when standing gets uncomfortable.
const HIP = .87, THIGH = .397, CALF = .405, BALL = .116, around = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Feet {
  f = [1, -1].map(s => ({ s, x: 0, z: 0, yaw: 0, y: 0, tip: 0, q: 1, fx: 0, fz: 0, fy: 0 })); drop = 0; hx = 1e9; hz = 0;
  /** hx, hz: under her hips. face: where her hips point, 0 is south. vx, vz: how fast she goes. bob: steps so far. stride: metres to a step. hung: 1 her feet are off the ground */
  update(dt, hx, hz, face, vx, vz, bob, stride, run, hung, squat = 0) {
    const v = Math.hypot(vx, vz), go = v > .18, sn = Math.sin(face), cs = Math.cos(face), on = go ? (vx * sn + vz * cs) / v : 0, heel = Math.max(0, on), toe = Math.max(0, -on), /* forwards she rolls over her toes, backwards over her heels, sideways not at all */ D = lerp(.58, .29, run) * (go ? .76 + .24 * Math.abs(on) : 1), far = Math.hypot(hx - this.hx, hz - this.hz) > .8; this.hx = hx; this.hz = hz; let low = go ? -.08 * run : 0; /* who runs keeps her knees bent */
    this.f.forEach((f, i) => {
      const ox = f.s * .10, oz = f.s * .035, nx = hx + cs * ox + sn * oz, nz = hz - sn * ox + cs * oz, ny = face + f.s * .17, other = this.f[1 - i]; if (far || hung > .5) { f.x = nx; f.z = nz; f.yaw = ny; f.q = 1; f.y = 0; f.tip = -1.1 * hung; return; }
      if (go) {
        const p = (((bob / 2 + (i ? .5 : 0)) % 1) + 1) % 1; if (p < D) { if (f.q < 1) this.lands(f, nx + vx / v * lerp(.33, .30, run), nz + vz / v * lerp(.33, .30, run), ny); const back = -((f.x - nx) * vx + (f.z - nz) * vz) / v; f.tip = clamp((back - .12) / .36, 0, 1) * (.3 * toe - .9 * heel) + (back < -.18 ? .26 * heel * (1 - clamp(p / .09, 0, 1)) : 0); f.y = 0; }
        else { if (f.q >= 1) this.lifts(f); f.q = Math.max(f.q, Math.min(.999, (p - D) / (1 - D))); const lead = (1 - p) * 2 * stride + lerp(.33, .30, run), k = ease(f.q), was = f.tip; f.x = lerp(f.fx, nx + vx / v * lead, k); f.z = lerp(f.fz, nz + vz / v * lead, k); f.yaw = f.fy + around(ny - f.fy) * k; f.y = Math.sin(Math.PI * f.q) * lerp(.07, .19, run); f.tip = lerp(Math.min(was, lerp(-.9, .26, k)), lerp(-.9, .26, k), .4) * heel; }
      } else {
        if (f.q >= 1 && other.q >= 1 && (Math.hypot(f.x - nx, f.z - nz) > .12 || Math.abs(around(f.yaw - ny)) > .42)) this.lifts(f);
        if (f.q < 1) { f.q = Math.min(1, f.q + dt / .3); const k = ease(f.q); f.x = lerp(f.fx, nx, k); f.z = lerp(f.fz, nz, k); f.yaw = f.fy + around(ny - f.fy) * k; f.y = Math.sin(Math.PI * f.q) * .05; } f.tip *= Math.exp(-12 * dt);
      }
      if (f.q >= 1) { const up = Math.max(0, -Math.sin(f.tip)) * BALL + .074, d2 = (f.x - nx) ** 2 + (f.z - nz) ** 2; low = Math.min(low, up + Math.sqrt(Math.max(.2, (THIGH + CALF) ** 2 * .988 - d2)) - HIP); }
    }); this.drop += (Math.max(-.15, low) * (1 - squat) - .54 * squat - this.drop) * (1 - Math.exp(-14 * dt));
  }
  lifts(f) { f.q = 0; f.fx = f.x; f.fz = f.z; f.fy = f.yaw; } lands(f, x, z, yaw) { f.q = 1; f.x = x; f.z = z; f.yaw = yaw; }
}

// ---- The whole of her: in the mirror, and on the eighth post ----------------------------------------------------------------------------------
// At ease her arms do what the arms before her own eyes do, so the mirror never lies. On the bar they hang from it.
const EASE = P([.30, -.74, .07], [-.05, -.98, .18], [-.92, .02, -.2], [.35, -.1, -.9], [.18, .30, .38, .45, .5]), RUN = P([.25, -.40, .19], [-.15, .40, .90], [-.95, .05, -.1], [.45, -.35, -.85], [.62, .78, .84, .88, .9]), BAR = P([.575, -.125, -.02], [.55, -.80, .22], [-.70, -.60, -.38], [.2, -.7, -.7], [.12, .22, .32, .40, .48]);
const PUMP = [0, .13, .30, 0, .35, 0, ...Array(11).fill(0)]; // what a running arm does with each step
export class Body {
  constructor(group, assets, arms, camera, held) {
    const g = this.g = assets.models['h-body'].scene, B = this.B = {}; group.add(g); this.group = group; this.k = 0; this.breathing = 1; this.shiver = this.time = this.rush = this.nod = this.turn = 0; /* turn: her head, by somebody else's hands */ this.meshes = [];
    g.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isMesh) { this.meshes.push(o); o.frustumCulled = false; o.receiveShadow = true; const n = o.geometry.index.count; o.onBeforeRender = (r, s, cam) => o.geometry.setDrawRange(0, cam === camera && this.inside ? 0 : n); o.onBeforeShadow = () => o.geometry.setDrawRange(0, n); } });
    // The packed file keeps a mesh in a box from -1 to 1: the root bone knows how big it really is
    const get = n => g.getObjectByName(n), inv = n => get(n).skeleton.boneInverses[0].elements, metres = n => { const e = inv(n); return `position * ${e[0].toFixed(5)} + vec3(${[12, 13, 14].map(i => e[i].toFixed(5))})`; }, sack = this.cloth = get('sack'), info = B.root.userData; this.hair = get('hair'); this.rest = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, b.position.clone()]));
    get('limbs').material = lit(Object.assign(arms.clone(), { side: T.FrontSide }), { strip: 1, bounce: .02 }); const m = get('whole').material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8; lit(m, { strip: 1, bounce: .02 }); this.hair.material = m;
    // Under the sack her face is in the dark: only the eyes catch the light
    const face = m.onBeforeCompile; this.dim = { value: 0 }; m.onBeforeCompile = s => { face(s); s.uniforms.dim = this.dim; s.vertexShader = 'varying float up;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 m = ${metres('whole')}; up = step(1.49, m.y); }`); s.fragmentShader = 'uniform float dim; varying float up;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1. - .72 * dim * up;'); }; m.customProgramCacheKey = () => 'herwhole';
    // The sack goes in at her mouth when she breathes in
    const c = sack.material = lit(m.clone(), { strip: 0, bounce: .02 }), old = c.onBeforeCompile; this.suck = { value: 0 }; c.onBeforeCompile = s => { old(s); s.uniforms.suck = this.suck; s.vertexShader = 'uniform float suck;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec3 m = ${metres('sack')}, o = (m - vec3(0., 1.535, .10)) / vec3(.045, .038, .06); transformed.z -= suck * exp(-dot(o, o)) * ${(1 / inv('sack')[0]).toFixed(4)}; }`); }; c.customProgramCacheKey = () => 'hersack'; sack.visible = false;
    this.L = new Arm(B, 'l', info); this.R = new Arm(B, 'r', info); this.x = [[...EASE], [...EASE]]; this.idle = [1, 1];
    const self = this.self = new T.SkinnedMesh(get('whole').geometry, this.mine(m, metres('whole'))); self.bind(get('whole').skeleton, get('whole').bindMatrix); self.frustumCulled = false; self.receiveShadow = true; self.visible = false; { const n = self.geometry.index.count; self.onBeforeRender = (r, s, cam) => self.geometry.setDrawRange(0, cam === camera ? n : 0); }
    this.leg = ['l', 'r'].map(s => { const t = this.rest['calf_' + s], c = this.rest['foot_' + s]; return { t: B['thigh_' + s], c: B['calf_' + s], f: B['foot_' + s], o: this.rest['thigh_' + s], u: t, l: c, n: V().crossVectors(t, c), a: t.length(), b: c.length() }; });
    this.torch = held.clone(true); this.torch.traverse(o => { if (!o.isMesh) return; o.geometry = o.geometry.clone(); o.material = o.material.isMeshBasicMaterial ? new T.MeshBasicMaterial({ color: 0xfff0d0 }) : lit(o.material.clone(), { bounce: .02 }); o.onBeforeRender = (r, s, cam) => o.geometry.setDrawRange(0, cam === camera && this.inside ? 0 : Infinity); }); this.R.bones.hand.add(this.torch);
  }
  /** What she sees of herself when she looks down: everything below her collar. The wool inside it is dark. */
  mine(m, metres) { const c = m.clone(), old = m.onBeforeCompile; c.side = T.DoubleSide; c.onBeforeCompile = s => { old(s); s.vertexShader = 'varying float high;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n high = (${metres}).y;`); s.fragmentShader = 'varying float high;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (high > 1.452) discard;').replace('#include <opaque_fragment>', 'if (!gl_FrontFacing) outgoingLight *= .06;\n#include <opaque_fragment>'); }; c.customProgramCacheKey = () => 'hermine'; return c; }
  /** Feet to where they are. In the space of the body: x0, z0 where it stands, face where it looks. */
  steps(feet, x0, z0, y0, face) {
    const sn = Math.sin(face), cs = Math.cos(face), P = this.B.pelvis, level = P.quaternion.clone().invert(); P.position.y += feet.drop; // her hips turn and bob: the feet know nothing of it
    feet.f.forEach((f, i) => {
      const L = this.leg[i], t = f.tip, yw = around(f.yaw - face), dx = f.x - x0, dz = f.z - z0, back = t < 0 ? BALL - (BALL * Math.cos(t) - .062 * -Math.sin(t)) : 0, up = t < 0 ? .012 + .062 * Math.cos(t) + BALL * -Math.sin(t) : .074 + .05 * Math.sin(t);
      const H = a.copy(L.o).applyQuaternion(P.quaternion).add(P.position), A = b.set(dx * cs - dz * sn + Math.sin(yw) * back, f.y + up - y0, dx * sn + dz * cs + Math.cos(yw) * back), D = c.copy(A).sub(H); let l = D.length(); D.divideScalar(l || 1); l = clamp(l, .42, (L.a + L.b) * .995);
      const cos = clamp((L.a ** 2 + l * l - L.b ** 2) / (2 * L.a * l), -1, 1), pole = d.set(Math.sin(yw) * .8, .15, Math.cos(yw)); pole.addScaledVector(D, -pole.dot(D)).normalize(); const u = V().copy(D).multiplyScalar(cos * L.a).addScaledVector(pole, Math.sqrt(1 - cos * cos) * L.a), w = V().copy(D).multiplyScalar(l).sub(u), n = V().crossVectors(u, w); if (n.lengthSq() < 1e-7) n.crossVectors(D, pole).negate();
      turn(q, L.u, L.n, u, n); L.t.quaternion.copy(level).multiply(q); turn(q2, L.l, L.n, w, n); L.c.quaternion.copy(q.invert().multiply(q2)); L.f.quaternion.copy(q2.invert()).multiply(q3.setFromEuler(E4.set(-t, yw, 0)));
    });
  }
  /** Another torch like hers, for whoever loses one. */
  spare(look) { const g = new T.Group(); this.torch.traverse(o => { if (!o.isMesh) return; const m = o.clone(false); m.geometry = o.geometry.clone(); m.geometry.setDrawRange(0, Infinity); if (look) m.material = look; g.add(m); }); return g; }
  /** run: 0 walks, 1 runs for his life. */
  update(hands, busy, lung, walk, st, run = 0, feet = null, at = null) {
    const { B, rest: r } = this, k = ease(this.k), on = this.breathing, l = lung * on, turnTo = (n, x, y = 0, z = 0) => B[n].quaternion.setFromEuler(E3.set(x, y, z)), s = Math.sin(st) * walk * (1 - k);
    B.pelvis.position.copy(r.pelvis); B.pelvis.position.y -= .012 * walk * Math.abs(Math.sin(st)) * (1 - k); if (run) { B.pelvis.position.y += run * (.05 * Math.abs(Math.cos(st)) - .05); turnTo('pelvis', .12 * run, -.16 * run * Math.sin(st)); } else turnTo('pelvis', 0); turnTo('spine_01', .02 - k * .02 + .06 * run, .14 * run * Math.sin(st)); turnTo('spine_02', .03 + k * .02 - l * .012 + .06 * run, .12 * run * Math.sin(st)); turnTo('spine_03', .04 + k * .05 - l * .035); turnTo('neck_01', .05 + k * .22 + l * .012 + this.nod * .4, 0, k * .05); turnTo('head', -.10 + k * .30 + l * .018 + this.nod * .6, k * .10 + this.turn, k * .09); this.suck.value = (l * .026 - .006) * on;
    for (const [n, a] of [['l', 1], ['r', -1]]) { const f = s * a; const go = Math.max(0, Math.cos(st) * a) * walk * (1 - k); turnTo('thigh_' + n, -f * lerp(.30, .82, run) - .22 * run + k * .04, 0, -a * (.055 + k * .05)); turnTo('calf_' + n, lerp(Math.max(0, f) * .4, .28 + 1.35 * go, run) + k * .10, 0, a * k * .02); turnTo('foot_' + n, k * .42, 0, a * .03); const c = B['clavicle_' + n]; c.position.copy(r['clavicle_' + n]); c.position.y += l * .010 + k * .008; turnTo('clavicle_' + n, 0, 0, a * (k * .30 + l * .03)); }
    if (feet) this.steps(feet, ...at);
    [this.L, this.R].forEach((arm, i) => {
      const X0 = this.x[i], from = hands[i].last, pump = (i ? 1 : -1) * Math.sin(st) * walk; if (feet) this.idle[i] = 0;
      const idle = this.idle[i] += ((busy[i] ? 0 : 1) - this.idle[i]) * .08; for (let n = 0; n < 17; n++) X0[n] = lerp(lerp(lerp(from?.[n] ?? EASE[n], EASE[n], idle), RUN[n] + pump * PUMP[n], feet ? 0 : run), BAR[n], k) + (n > 11 || n === 4 ? this.shiver * .17 * Math.sin(this.time * (37 + n % 4) + n * 2.1 + i * 3) : 0); let o = arm.bones.upperarm.parent; const base = q3.identity(), S = v3.copy(arm.rest); for (; o.isBone; o = o.parent) { S.applyQuaternion(o.quaternion).add(o.position); base.premultiply(o.quaternion); }
      const up = v4.set(0, arm.S.y + .235, arm.S.z - .10); arm.pose(X0, up, S, base, .3);
    });
  }
}

const SHRUG = V(.09, .175, -.09); // hung over a bar, the shoulders come up to the ears
export class Her {
  static needs = { models: ['h-arms', 'h-body'], tex: ['h-burlap', 'h-burlap_n'] };
  /* seat: { at: Matrix4 of her eyes in a van, looking along -z, hands: [left, right] on its wheel, pose: how they lie, 'wheel' if nothing is said } or null */ seat = null; far = .5; hold = 0; carry = null; fear = 0; breath = 0; /* guard: her free hand comes up before her. dark: it feels its way. solid: what a hand can lie on, solid(x, z, y) */ guard = 0; dark = 0; solid = null; lean = -1; feet = new Feet(); shirt = { value: 0 }; limp = 0; // 1: she is dead, on her side, one hand before her. 2: dead, and both hands gone
  constructor(camera, scene, assets) {
    this.camera = camera; const g = assets.models['h-arms'].scene, mesh = g.getObjectByName('arms'), bones = {}; g.traverse(o => { if (o.isBone) bones[o.name] = o; });
    this.arms = new T.Group(); this.arms.rotation.y = Math.PI; camera.add(this.arms); this.arms.add(g); this.mesh = mesh; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.material = lit(mesh.material, { near: true, strip: 1, bounce: .11, shirt: this.shirt }); for (const k of ['map', 'normalMap', 'roughnessMap']) if (mesh.material[k]) mesh.material[k].anisotropy = 8;
    const info = bones.chest.userData; this.L = new Arm(bones, 'l', info); this.Rr = new Arm(bones, 'r', info); this.chest = bones.chest; this.chest0 = bones.chest.position.clone();
    { // where her sleeves begin they are open, and she can look down into them: they close there like a shoulder
      const { position: P0, normal: N0 } = mesh.geometry.attributes, e = mesh.skeleton.boneInverses[0].elements, y0 = 1.345 - bones.chest.position.y, z0 = .018; for (let i = 0; i < P0.count; i++) { const x = P0.getX(i) * e[0] + e[12], k = Math.sqrt(Math.max(0, 1 - clamp((.168 - Math.abs(x)) / .05, 0, 1) ** 2)); if (k < 1) { P0.setY(i, (y0 + (P0.getY(i) * e[5] + e[13] - y0) * k - e[13]) / e[5]); P0.setZ(i, (z0 + (P0.getZ(i) * e[10] + e[14] - z0) * k - e[14]) / e[10]); v3.fromBufferAttribute(N0, i).multiplyScalar(k); v3.x -= Math.sign(x) * (1 - k); v3.normalize(); N0.setXYZ(i, v3.x, v3.y, v3.z); } } P0.needsUpdate = N0.needsUpdate = true;
    }
    this.eye = V(0, this.L.S.y + .235, this.L.S.z - .10); g.position.copy(this.eye).negate(); // the eyes are a little above the shoulders, and she leans into it
    this.hands = [this.L, this.Rr].map(() => ({ x: [...POSE.rest], off: V(), vel: V(), own: 1, on: 0, spot: V(), side: V(), ago: 9 })); this.time = 0; this.h = 0; this.doing = null; this.at = 0; this.to = V(); this.rk = 0; this.yaw = null; this.sway = 0; this.was = 0;
    this.body = new T.Group(); this.body.visible = false; scene.add(this.body); this.busy = [false, false]; this.lung = 0; this.hood = 0; this.phase = 0;
    const only = o => { const n = o.geometry.index.count; o.onBeforeRender = (r, s, cam) => o.geometry.setDrawRange(0, cam === camera ? n : 0); }; only(mesh); this.tools(g, only); this.whole = new Body(this.body, assets, mesh.material, camera, this.held.torch); this.hoodie(assets, only); // her own eyes only, never the mirror
  }
  tools(g, only) {
    const get = n => g.getObjectByName(n), fist = this.fist = [this.L, this.Rr].map(A => { const i = V().crossVectors(A.dir, A.palm).multiplyScalar(-A.s), z = i.clone().multiplyScalar(Math.cos(LEAN)).addScaledVector(A.dir, Math.sin(LEAN)), y = A.dir.clone().multiplyScalar(Math.cos(LEAN)).addScaledVector(i, -Math.sin(LEAN)); return { hand: A.bones.hand, q: new T.Quaternion().setFromRotationMatrix(M.makeBasis(V().crossVectors(y, z), y, z)), p: V().copy(A.dir).multiplyScalar(.080).addScaledVector(A.palm, .027) }; }); const mat = lit(get('torch').material.clone(), { near: true, bounce: .11 });
    this.held = {}; for (const n of ['torch', 'handle', 'box']) { const o = get(n), h = this.held[n] = new T.Group(); o.material = mat; o.frustumCulled = false; o.renderOrder = 5; only(o); h.add(o); h.visible = false; if (n === 'box') this.arms.add(h); else { fist[1].hand.add(h); h.quaternion.copy(fist[1].q); h.position.copy(fist[1].p); } }
    const lens = this.lens = new T.Mesh(new T.CircleGeometry(.0205, 20), new T.MeshBasicMaterial({ color: 0xfff0d0 })); lit(lens.material, { near: true }); lens.position.z = .087; lens.renderOrder = 5; this.held.torch.add(lens); only(lens); // where the light comes from: its world matrix, looking along +z
    this.thread = [0, 1, 2].map(n => { const o = get('stitch' + n); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; lit(o.material, { near: true, bounce: .1 }); only(o); return o; });
  }
  // The sack on its way down: a tube of burlap around her head whose hem is in her hands
  hoodie(assets, only) {
    const nu = 56, nv = 22, g = new T.CylinderGeometry(1, 1, 1, nu, nv, true), P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), z = P0.getZ(i), v = .5 + P0.getY(i), an = Math.atan2(x, z), hem = Math.exp(-v * 9), f = Math.sin(an * 11 + v * 3) * .5 + Math.sin(an * 7 - v * 5 + 1) * .5, r = 1 + f * (.045 + .06 * hem) - v * v * .25; P0.setXYZ(i, x * r * .185, v * .52 + hem * .016 * Math.sin(an * 5 + 2), z * r * .175); } g.computeVertexNormals();
    const [map, normalMap] = ['h-burlap', 'h-burlap_n'].map(n => { const t = assets.tex[n].clone(); t.repeat.set(4, 1.8); t.needsUpdate = true; return t; }), m = new T.MeshStandardMaterial({ map, normalMap, roughness: .95, side: T.DoubleSide, color: 0xb09a7c }); this.hoodm = new T.Mesh(g, lit(m, { near: true, bounce: .16 })); this.hoodm.frustumCulled = false; this.hoodm.renderOrder = 5; this.hoodm.visible = false; only(this.hoodm); this.arms.add(this.hoodm);
  }
  act(name) { this.doing = name; this.at = 0; return ACTS[name] ?? 0; }
  reach(point, k) { if (point) this.to.copy(point); this.rk = point ? k : 0; }
  /** Where a thing in her right fist is, z along it to the front. */
  fistAt(m) { const f = this.fist[1]; f.hand.updateWorldMatrix(true, false); return m.compose(f.p, f.q, ONE).premultiply(f.hand.matrixWorld); }
  sleeve(n) { this.thread.forEach((o, i) => o.visible = i < n); } stand(k) { this.whole.k = k; } alive(k) { this.whole.breathing = k; }
  sack(k) { const w = this.whole; w.cloth.visible = k > .5; w.dim.value = +(k > .5); w.hair.visible = k <= .5; }

  /** Arms along a bar: as far out as the picture is wide, whatever screen this is. */
  spread(out) {
    const tan = Math.tan(this.camera.fov * Math.PI / 360), w = clamp(tan * this.camera.aspect * .64, .30, 1.0), y = .02, sx = this.L.S.x + SHRUG.x, r = .455, dy = this.eye.y + y - this.L.S.y - SHRUG.y, sz = this.L.S.z + SHRUG.z - this.eye.z;
    // The wrist is on the line x = w z, r metres from the shoulder
    const A = 1 + w * w, Bq = -2 * (w * sx + sz), C = sx * sx + sz * sz + dy * dy - r * r, z = (-Bq + Math.sqrt(Math.max(0, Bq * Bq - 4 * A * C))) / (2 * A); return P([w * z, y, z], [.42, -.42, .80], [.05, -.88, -.46], [.35, -.9, -.2], [.10, .10, .18, .26, .36]);
  }
  update(dt, p = {}) {
    dt = this.dt = Math.min(dt, .05); const t = this.time += dt, tired = this.breath, fear = this.fear; this.h = clamp(this.h + clamp(this.hold - this.h, -dt * 2.2, dt * 2.2), 0, 1); const h = this.carry === 'box' || this.carry === 'set' ? 0 : ease(this.h), /* with something in her arms they stay where they are */ walk = this.sway += (Math.min(1, (p.speed ?? 0) / 2) - this.sway) * (1 - Math.exp(-7 * dt)), run = p.running ? 1 : 0, st = (p.bob ?? 0) * Math.PI;
    this.phase += dt * lerp(1.5, 3.4, tired) * (1 - h * .25); this.lung = .5 + .5 * Math.sin(this.phase + .5 * Math.sin(this.phase));
    if (this.yaw === null) { this.yaw = p.yaw ?? 0; this.pitch = p.pitch ?? 0; } const dy = clamp(((p.yaw ?? 0) - this.yaw + Math.PI * 3) % (Math.PI * 2) - Math.PI, -.4, .4) / Math.max(dt, .004), dp = ((p.pitch ?? 0) - this.pitch) / Math.max(dt, .004); this.yaw = p.yaw ?? 0; this.pitch = p.pitch ?? 0;
    // Her chest comes after her eyes: at once when she walks or has something in her hands, else only when her neck has had enough
    const me = !!p.map && !this.seat && !this.limp, yaw = p.yaw ?? 0, go = (p.speed ?? 0) > .18; this.trunk ??= yaw; let off = around(this.trunk - yaw); if (go || Math.abs(off) > .8 || this.carry === 'box' || this.carry === 'set' || this.doing || this.hold > .02) this.turns = true; if (this.turns) { off *= Math.exp(-(go ? 9 : 5.5) * dt); if (Math.abs(off) < .05 && !go) this.turns = false; } off = me ? clamp(off, -1, 1) : 0; this.trunk = yaw + off; const away = -off, tip = me ? p.pitch ?? 0 : 0, down = step(.2, .95, -tip), beat = Math.cos(st) * walk; this.rush = lerp(this.rush ?? 0, run, 1 - Math.exp(-6 * dt));
    const T0 = this.doing && this.at / ACTS[this.doing]; if (this.doing) { this.at += dt; if (this.at >= ACTS[this.doing]) this.doing = null; }
    const narrow = clamp(this.camera.aspect * .5 + .42, .62, 1), wide = this.spread(), camW = this.camera.matrixWorld, seat = this.seat; if (seat || this.sat) { this.sat = !!seat; if (seat) M.copy(camW).invert().multiply(seat.at).multiply(HALF).decompose(this.arms.position, this.arms.quaternion, d); else { this.arms.position.set(0, 0, 0); this.arms.rotation.set(0, Math.PI, 0); } }
    // Behind the wheel her arms stay where the van is. Whoever looks far to the side would see where the sleeves end, so the shoulders sink out of the picture
    const back = +(seat?.pose === 'lap'); let aside = 0; if (seat) { const c = camW.elements, o = seat.at.elements; aside = step(.12, .42, 1 - c[8] * o[8] - c[9] * o[9] - c[10] * o[10]); }
    // The torch goes over to the other hand while this one has work to do
    const lamp = this.carry === 'torch' || this.carry === 'handle', side = this.carry === 'handle' || this.carry === 'torch' && this.rk > .02 ? 0 : 1, holds = i => lamp && i === side ? 'torch' : i === 1 && (this.carry === 'handle' || this.carry === 'nozzle') ? 'handle' : null, fist = this.fist[side], light = this.held.torch; if (light.parent !== fist.hand) { light.parent.updateWorldMatrix(true, false); fist.hand.updateWorldMatrix(true, false); fist.hand.attach(light); } const near = 1 - Math.exp(-40 * dt); light.position.lerp(fist.p, near); light.quaternion.slerp(fist.q, near);
    [this.L, this.Rr].forEach((arm, i) => {
      const H = this.hands[i], right = i === 1, s = arm.s; let goal = POSE.rest, rate = 7;
      if (this.limp) goal = right && this.limp < 2 ? POSE.limp : POSE.gone; else if (this.carry === 'box' || this.carry === 'set') goal = POSE[this.carry]; else if (holds(i)) goal = POSE[holds(i)];
      const works = this.doing && (right || this.doing !== 'press' && this.doing !== 'grab') || right && this.rk > 0 || h > .02 || !!seat, idle = me && goal === POSE.rest && !works; if (idle && this.dark > .5) goal = POSE.feel; const leans = idle && !this.dark && !run && this.lean !== 1 - i && this.wall(p, i, H, dt); if (leans) this.lean = i; else if (this.lean === i) this.lean = -1; /* one hand on a wall, never both: in a narrow hall she is no climber */ H.on = clamp(H.on + (leans ? 3.4 : -4.5) * dt, 0, 1); H.own += ((idle && !leans ? 1 - Math.max(this.guard, this.dark) : 0) - H.own) * (1 - Math.exp(-(idle && !leans ? 4.5 : 11) * dt));
      const G = [...goal]; const to = (P, k) => { for (let n = 0; n < 17; n++) G[n] = lerp(G[n], P[n], k); };
      if (T0 !== null && this.doing) {
        rate = 18; const w = (a, b, c, d) => step(a, b, T0) * (1 - step(c, d, T0));
        if (this.doing === 'push') { to(POSE.back, w(0, .16, .22, .36)); to(POSE.shove, w(.2, .36, .52, .9)); } else if (this.doing === 'clutch') { to(POSE.clutch, w(0, .05, .55, .9)); if (right) { G[1] += .035; G[2] += .085; } } else if (this.doing === 'claws') { to(POSE.claws, w(0, .06, .88, 1)); G[2] += .16 * (T0 * 4 % 1) * step(.25, .4, T0); } else if (this.doing === 'gasp') to(POSE.mouth, w(0, .2, .6, 1) * (right ? 1 : .55)); else if (right && this.doing === 'press') to(POSE.press, w(0, .4, .6, 1));
        else if (right && this.doing === 'grab') { to(POSE.reach, w(0, .42, .55, .95)); const c = step(.38, .52, T0) * (1 - step(.75, 1, T0)); for (let n = 12; n < 17; n++) G[n] = lerp(G[n], .85, c); }
        else if (this.doing === 'cloth') { to(POSE.up, w(.02, .26, .82, 1)); to(POSE.pull, step(.34, .72, T0) * (1 - step(.84, 1, T0))); }
      }
      const e = 1 - Math.exp(-rate * dt); for (let n = 0; n < 17; n++) H.x[n] += (G[n] - H.x[n]) * e;
      // Weight: the hands lag behind a turn, swing with the step and settle after it
      const swing = Math.sin(st) * walk, dip = Math.abs(Math.sin(st)) * walk, big = 1 + run * 1.3, box = this.carry === 'box' ? .45 : this.carry === 'set' ? 0 : 1; a.set(clamp(dy * .012, -.05, .05) * 1, clamp(-dp * .010, -.04, .04), 0); a.x += -swing * .010 * big; a.y += -dip * .012 * big - .006 * walk; a.z += (right ? -1 : 1) * swing * .030 * big * box;
      H.vel.addScaledVector(b.copy(a).sub(H.off), 130 * dt).multiplyScalar(Math.exp(-13 * dt)); H.off.addScaledVector(H.vel, dt);
      const x = [...H.x]; if (this.doing === 'cloth') x[0] *= Math.max(narrow, .9); else if (this.carry === 'set') x[2] += this.far - .5; else if (this.carry !== 'box') x[0] *= narrow; else x[0] = .026 + (x[0] - .026) * lerp(narrow, 1, .25); const held = holds(i) ? 12 : 17; for (let n = 0; n < held; n++) x[n] = lerp(x[n], wide[n], h); if (h) x[1] += Math.sin(h * Math.PI) * -.05;
      const br = this.limp ? 0 : (this.lung * 2 - 1) * lerp(.0022, .007, tired); x[0] += H.off.x * s * (1 - h); x[1] += H.off.y * (1 - h) + br; x[2] += H.off.z * (1 - h);
      // Fear: a fine tremble always, and in the arms when they have been up too long
      const am = this.limp ? 0 : (fear * .0011 + h * (.0006 + fear * .0016 + tired * tired * .0062)) * (this.carry && !h ? .7 : 1), n1 = Math.sin(t * 61 + i * 2) + Math.sin(t * 47.3 + i), n2 = Math.sin(t * 53 + i * 5) + Math.sin(t * 71.7); x[0] += n1 * am * .5; x[1] += n2 * am + h * tired * (-.018 + .010 * Math.sin(t * 2.3 + i)); for (let n = 12; n < 17; n++) x[n] += (Math.sin(t * 43 + n * 2) * am * 5 + .02 * Math.sin(t * .9 + n)) * 1; x[4] += n2 * am * 6;
      if (seat) { const k = right ? ease(clamp(this.rk, 0, 1)) : 0; this.goTo(x, arm, seat.k ?? 1, M.copy(seat.at).invert(), k ? d.lerpVectors(seat.hands[i], this.to, k) : seat.hands[i], k > .5 ? POSE.reach : POSE[seat.pose ?? 'wheel']); } else if (right && this.rk > 0) this.goTo(x, arm, ease(clamp(this.rk, 0, 1)), M.copy(camW).invert(), this.to, POSE.reach);
      if (H.on > 0) this.lies(x, arm, ease(H.on), H, M.copy(camW).invert());
      // What has nothing to do hangs from her shoulder and swings against her legs. When she runs both of them pump, and the light goes with them
      const sw = (right ? 1 : -1) * beat, idles = H.idle ??= []; for (let n = 0; n < 17; n++) idles[n] = lerp(EASE[n], RUN[n] + PUMP[n] * sw, this.rush) + (n > 11 ? .02 * Math.sin(t * .9 + n) : 0); const calm = 1 - this.rush; idles[2] += .17 * sw * calm; idles[1] += (.05 * Math.max(0, sw) + .012 * br) * calm; idles[5] += .4 * sw * calm; if (holds(i) === 'torch') { x[1] += .035 * sw * this.rush; x[2] += .07 * sw * this.rush; x[4] += .12 * sw * this.rush; }
      const hangs = seen(idles, s, away, tip); for (let n = 0; n < 17; n++) x[n] = lerp(x[n], hangs[n], H.own);
      const up = b.copy(SHRUG).multiplyScalar(h).multiply(d.set(s, 1, 1)); up.y += br * .6 - aside * .17 - back * .05; up.z -= aside * .07 + back * .17; const S = up.add(arm.S), real = Math.max(H.own, down) * (1 - h); if (real > .001 && me) { const r = seen([.165, -.255, -.075, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], s, away, tip); S.lerp(a.set(r[0] * s, r[1], r[2]).add(this.eye), real); }
      arm.bones.upperarm.position.copy(arm.rest).add(S).sub(arm.S); arm.pose(x, this.eye, S.clone(), null, .25 + .5 * h); H.last = me ? felt(x, s, away, tip) : x;
    });
    for (const n in this.held) this.held[n].visible = this.carry === n || n === 'torch' && lamp; const B = this.held.box; if (B.visible) { const [l, r] = this.hands; B.position.set(0, -.262 + (l.off.y + r.off.y) / 2, .485); B.position.x += (l.off.x + r.off.x) / 2; B.rotation.set(.10 + (l.off.z + r.off.z), (l.off.z - r.off.z) * 2, (l.off.y - r.off.y) * 2); B.scale.x = lerp(narrow, 1, .25); }
    const C = this.held.set; if (C?.visible) { const [l, r] = this.hands; C.position.set((l.off.x + r.off.x) / 2, -.57 + (l.off.y + r.off.y) / 2, this.far); C.rotation.set(.06 + l.off.z + r.off.z, (l.off.z - r.off.z) * 2, (l.off.y - r.off.y) * 2); }
    const cloth = this.doing === 'cloth', S1 = this.hoodm; this.hood = cloth ? step(.50, .64, T0) : 0; S1.visible = cloth && T0 > .06 && T0 < .66; if (S1.visible) { const y = lerp(.62, 0, step(.04, .26, T0)) + (this.hands[0].x[1] + this.hands[1].x[1]) / 2; S1.position.set(0, y - .035, lerp(.10, .035, step(.3, .5, T0))); S1.rotation.x = lerp(-.35, 0, step(.1, .45, T0)); }
    this.show(p, walk, st);
  }
  /** Something as wide as she is in both arms, or null: it hangs in the air where she let go of it, and the story takes it from there. far: how far before her its middle is. */
  bears(o, scene) { const was = this.held.set; if (was && scene) scene.attach(was); delete this.held.set; if (o) { this.held.set = o; this.arms.add(o); } this.carry = o ? 'set' : null; this.far = .5; }
  // The body stands where she does, unless the story puts it somewhere after this
  show(p, walk, st) {
    const g = this.body, w = this.whole, me = !!p.map && this.arms.visible && !this.seat && !this.limp && w.k < .5, mine = me && !p.cine && !p.tied && !p.bar?.rests && !(p.flat > .2) && Math.abs(p.eye + p.offset.y - 1.62) < .2; w.self.visible = mine; if (!g.visible && !mine) return;
    if (me) { const f = this.trunk + Math.PI; g.position.set(p.x + p.offset.x - Math.sin(f) * .13, 0, p.z + p.offset.z - Math.cos(f) * .13); g.rotation.y = f; this.feet.update(this.dt, g.position.x, g.position.z, f, p.vx, p.vz, p.bob, p.pace ? .98 : p.speed > 3 ? 1.18 : .74, this.rush, p.up, p.low); } else if (w.k < .5) { g.position.set(p.x ?? 0, 0, p.z ?? 0); g.rotation.y = (p.yaw ?? 0) + Math.PI; } const e = this.camera.matrixWorld.elements; w.inside = Math.hypot(e[12] - g.position.x, e[14] - g.position.z) < .6; for (const m of w.meshes) m.castShadow = !w.inside || !!this.shades; /* up on her post she throws the shadow of a cross */ const b = this.h > .02 || !!this.doing || this.carry === 'box' || this.carry === 'set'; this.busy[0] = b; this.busy[1] = b || !!this.carry || this.rk > 0; w.torch.visible = this.carry === 'torch' && w.k < .5; w.time = this.time; w.rush += ((p.running && w.k < .5 ? 1 : 0) - w.rush) * .16; w.update(this.hands, this.busy, this.lung, walk, st, w.rush, me ? this.feet : null, me ? [g.position.x, g.position.z, 0, g.rotation.y] : null);
  }
  /** Is there something beside her a hand can lie on? Then H knows where, and which way it faces. The furthest ahead she can reach. */
  wall(p, i, H, dt) {
    if (!this.solid) return false; const s = i ? -1 : 1, f = p.yaw + Math.PI, y = p.eye - .6 * p.low + p.offset.y - .25, most = H.on ? .82 : .70, at = (a, r) => this.solid(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r, y);
    for (let u = .38; u < 1.4; u += .12) {
      const a = f + s * u; let r = .2; if (at(a, r)) return false; while (r < most && !at(a, r)) r += .06; if (r >= most) continue; let lo = r - .06, hi = r; for (let n = 0; n < 5; n++) { const m = (lo + hi) / 2; at(a, m) ? hi = m : lo = m; } if (lo < .3) return false;
      const x = p.x + Math.sin(a) * lo, z = p.z + Math.cos(a) * lo, N = c.set(0, 0, 0); for (let n = 0; n < 12; n++) { const w = n / 12 * Math.PI * 2, dx = Math.sin(w), dz = Math.cos(w); if (!this.solid(x + dx * .06, z + dz * .06, y)) { N.x += dx; N.z += dz; } } if (N.lengthSq() < .5) return false; N.normalize();
      const k = H.on ? 1 - Math.exp(-9 * dt) : 1; H.side.lerp(N, H.on ? 1 - Math.exp(-14 * dt) : 1).normalize(); H.spot.lerp(d.set(x, y, z), k); const off = d.sub(H.spot).dot(N); H.spot.addScaledVector(N, off); return true;
    } return false;
  }
  /** That hand lies there: fingers up and on ahead, palm to the wall. */
  lies(x, arm, k, H, inv) {
    const s = arm.s, N = H.side, w = v3.set(Math.sin(this.trunk + Math.PI), 0, Math.cos(this.trunk + Math.PI)), along = w.addScaledVector(N, -w.dot(N)); const D = v4.copy(along).multiplyScalar(.62); D.y = .82; D.normalize(); const at = c.copy(H.spot).addScaledVector(D, -.105).addScaledVector(N, .030).applyMatrix4(inv), P = d.copy(N).negate().transformDirection(inv); D.transformDirection(inv);
    const to = [-at.x * s, at.y, -at.z, -D.x * s, D.y, -D.z, -P.x * s, P.y, -P.z, .8, -.6, -.1, .12, .05, .06, .09, .13]; const lift = Math.sin(Math.PI * k) * .05; for (let n = 0; n < 17; n++) x[n] = lerp(x[n], to[n], k); x[1] += lift;
  }
  // A hand closes on a thing in the world
  goTo(x, arm, k, inv, to, P2) {
    const p = a.copy(to).applyMatrix4(inv), s = arm.s; p.set(-p.x * s, p.y, -p.z); /* out, up, ahead */ if (P2 === POSE.bar) { for (let n = 0; n < 17; n++) x[n] = lerp(x[n], n < 3 ? p.getComponent(n) : P2[n], k); return; }
    const D = b.set(p.x * .35 - .12, p.y * .4 + .05, 1).normalize(); for (let n = 3; n < 12; n++) x[n] = lerp(x[n], n < 6 ? D.getComponent(n - 3) : P2[n], k); x[0] = lerp(x[0], p.x - D.x * .085 + .01, k); x[1] = lerp(x[1], p.y - D.y * .085 + .028, k); x[2] = lerp(x[2], p.z - D.z * .085, k); const g = step(.7, 1, k); for (let n = 12; n < 17; n++) x[n] = lerp(lerp(x[n], .12, k), n === 12 ? .7 : .82, g);
  }
}
