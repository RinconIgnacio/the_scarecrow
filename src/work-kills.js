import * as T from 'three';
import { D, V, around, away, camera, clamp, ear, ease, eyes, him, her, lerp, player, sound, start } from './director.js';
import { loose } from './kill.js';
import { air, fine } from './kit.js';
import { Thread, to } from './tailor.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// How he kills her in his workshop. He is never angry: every one of these is a job, and he does it as well as he can. No blood and no wound, the picture jerks away before there is one.
// Each is a generator, from the moment he has her until the picture is black. What comes after it is in kill.js. o: { gear, kin, shop, tailor, sews(on) }. tailor moves his hands (src/tailor.js) and has to be updated by the place; sews starts and stops the needle.
// Times are seconds since he has her. A list of cues says what begins when, and one function says where everything is at second t.
const { PI, sin, cos, atan2, hypot, max, min, exp, abs } = Math, Q = () => new T.Quaternion(), a = V(), b = V(), c = V(), q = Q(), e = new T.Euler(), X = V(1), IN = clamp;
const go = (from, till, t) => ease(IN((t - from) / (till - from), 0, 1)), falls = (from, till, t) => IN((t - from) / (till - from), 0, 1) ** 2;
/** cues: [second, what begins]. each(t, dt): where everything is. */
const plays = (len, cues, each) => { let t = 0, i = 0; return dt => { t += dt; while (i < cues.length && cues[i][0] <= t) cues[i++][1](); each(min(t, len), dt); return t >= len; }; };
/** Another way of standing, and the tailor knows about it. */
const poses = (w, mode, want = {}, rate = 6) => { w.lent = null; him.be(mode, rate).want(want, rate); w.base = { ...him.goal }; w.rate = rate; };
const takes = (w, side, shape, goal, s, arc = .04) => { w[side].shape = shape; w.sends(w[side], goal, s, arc); };
/** The head goes back a little and comes again: every blow is this. */
const jolts = h => { let k = 0, v = 0, at = [0, 0, 0]; return { hit(s, x = 0, y = 0, r = 0) { v += s * 9; at = [x, y, r]; }, step(dt) { v += (-k * 260 - v * 17) * dt; k += v * dt; h.pos.x += at[0] * k; h.pos.y += at[1] * k; h.roll += at[2] * k; } }; };
const begins = (o, fov) => { clears(); const w = o.tailor; w.stop(); w.yields = 0; w.base = { ...him.goal }; w.o = {}; /* his body goes where the picture needs it, not after his hands */ for (const k of [w.right, w.left]) { k.k = 0; k.goal = null; } him.hand = him.face = him.foot = him.target = null; him.flip = 0; her.seat = null; const h = loose(fov); D.world.scene.add(all); all.visible = true; return { w, h, light: D.world.face, sn: -sin(h.yaw), cs: -cos(h.yaw) }; };
const glows = (light, x, y, z, k) => { light.position.set(x, y, z); light.intensity = k; };

// ---------- cotton, thread and iron: made here, no pictures of their own but the grain every wall has --------------------------------------------------------
const M = new T.Matrix4(), all = new T.Group(); all.visible = false; let made = null;
/** Whatever is left over from a death. The place calls it whenever a scene begins. */
const undo = new Set(); export const shows = on => { if (on) { things(); D.world.scene.add(all); } all.visible = on; for (const o of all.children) o.visible = on; }; /* once, so that no shader is made in the middle of the first death */ // one key skips a death in the middle of it, so whatever has to be put back says so when it begins
export const clears = () => {
  for (const f of undo) f(); undo.clear(); EDGE(0); sound.wool(0, .3);
  all.visible = false; for (const o of all.children) o.visible = false; her.seat = D.showHer = null; her.limp = eyes.u.white.value = eyes.u.blur.value = 0; if (player.cine) player.cine.lamp = null;
  const m = him.mats.find(k => k.name === 'cloth'); if (!m.emissiveMap) { m.emissiveMap = m.map; m.needsUpdate = true; } /* the sun comes through his wings by the picture that is on them. Now, and not in the middle of `wings` */
};
const THROUGH = .22; // how much of the lamp comes through it
/** Cotton: the same lump many times over, each a little bigger and thinner than the one inside it, so that its edge is fibres and not a line. The fibres are the ones every plank here has. */
function cotton() {
  const m = new T.MeshStandardMaterial({ color: 0xb2aea4, roughness: 1, envMapIntensity: .5 }); m.userData.u = { uFine: air.uFine ?? { value: fine() }, uThrough: { value: THROUGH } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest, vOut; varying float vShell;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vShell = float(gl_InstanceID) / 25.; vRest = position; vOut = normal; { vec3 w = sin(position.yzx * 9. + 2.) + .6 * sin(position.zxy * 21.); transformed += (normal + w * .38 * vShell) * vShell * .11; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFine; uniform float uThrough; varying vec3 vRest, vOut; varying float vShell;').replace('#include <map_fragment>', `#include <map_fragment>
      vec3 o = abs(normalize(vOut)); vec2 p = o.x > o.y && o.x > o.z ? vRest.yz : o.y > o.z ? vRest.zx : vRest.xy; p = p * 4.6 + .30 * sin(vRest.yz * 7.) + .12 * sin(vRest.zx * 23.);
      float f1 = texture2D(uFine, p * vec2(.55, .9)).g, f2 = texture2D(uFine, mat2(.5, .87, -.87, .5) * p * vec2(.5, .85) + .3).g, f3 = texture2D(uFine, mat2(-.6, .8, -.8, -.6) * p * .7 + .6).g, wisp = max(f1, max(f2, f3)), clump = texture2D(uFine, p * .11).r;
      if (vShell > .01 && wisp * (.70 + .5 * clump) < .20 + .74 * vShell * vShell) discard; diffuseColor.rgb *= mix(.84, 1., vShell) * (.86 + .18 * wisp);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .86, .66) * uThrough * (.55 + .9 * vShell);');
  }; return m;
}
function things() {
  if (made) return made; const g = new T.SphereGeometry(1, 56, 36), p = g.attributes.position; // a handful of cotton: lumps on lumps
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const f = (s, o) => sin(a.x * s + o) * sin(a.y * s * 1.1 + o * 2.3) * sin(a.z * s * .9 + o * 1.7); a.multiplyScalar(1 + .16 * f(3.1, 1) + .11 * abs(f(6.3, 2)) + .06 * f(13, 4) + .03 * f(27, 3)); p.setXYZ(i, a.x, a.y, a.z); } g.computeVertexNormals();
  const m = cotton(), lumps = Array.from({ length: 26 }, (_, i) => { const n = i < 6 ? 26 : 13, o = new T.InstancedMesh(g, m, n); for (let k = 0; k < n; k++) o.setMatrixAt(k, M.identity()); o.receiveShadow = true; o.frustumCulled = false; o.visible = false; all.add(o); return o; });
  const tuft = new T.IcosahedronGeometry(1, 3), tp = tuft.attributes.position; for (let i = 0; i < tp.count; i++) { a.fromBufferAttribute(tp, i); const f = 1 + .45 * sin(a.x * 4.1 + 1) * sin(a.y * 5.3 + 2) + .25 * sin(a.z * 9 + a.x * 7); tp.setXYZ(i, a.x * f * 1.5, a.y * f * .7, a.z * f); } tuft.computeVertexNormals();
  const grain = fine(256), fluff = new T.MeshStandardMaterial({ color: 0x9a968c, roughness: 1, envMapIntensity: .4, emissive: 0x1c1a16 }), snow = new T.InstancedMesh(tuft, fluff, 90); snow.frustumCulled = false; snow.visible = false; all.add(snow);
  const white = new T.MeshStandardMaterial({ color: 0xb8b2a0, roughness: .9, emissive: 0x2c2a24 }), threads = Array.from({ length: 6 }, () => { const t = new Thread(white, .0006); all.add(t.mesh); return t; });
  const iron = new T.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .62, metalness: .55, bumpMap: grain, bumpScale: 1.2 }), plates = [0, 1].map(() => { const o = new T.Mesh(new T.BoxGeometry(1, 1, 1), iron); o.castShadow = o.receiveShadow = true; o.visible = false; all.add(o); return o; });
  const steel = new T.MeshStandardMaterial({ color: 0xa8acb0, roughness: .28, metalness: .8 }), pins = [0, 1, 2].map(() => { const o = new T.Mesh(new T.CylinderGeometry(.0022, .0004, .17, 8).translate(0, .085, 0), steel); o.castShadow = true; o.visible = false; all.add(o); const knob = new T.Mesh(new T.SphereGeometry(.006, 12, 8), steel); knob.position.y = .17; o.add(knob); return o; });
  return made = { lumps, snow, threads, plates, pins, m };
}
/** Cotton in the air. from: where it is thrown up, way: which way. */
function snows(from, way, n = 60, wide = .5) {
  const { snow } = things(), f = Array.from({ length: n }, (_, i) => { const r = k => abs(sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1; return { p: V(from.x + (r(1) - .5) * wide, from.y + r(2) * .1, from.z + (r(3) - .5) * wide), v: V(way.x + (r(4) - .5) * 2.2, way.y + r(5) * 1.8, way.z + (r(6) - .5) * 2.2), s: .004 + .009 * r(7) ** 2, w: r(8) * 6 }; }); snow.count = n; snow.visible = true; let t = 0;
  return dt => { t += dt; f.forEach((o, i) => { const k = exp(-3.2 * dt); o.v.multiplyScalar(k).y -= .9 * dt; o.p.addScaledVector(o.v, dt); o.p.x += .10 * sin(t * 2 + o.w) * dt; M.compose(o.p, q.setFromEuler(e.set(t + o.w, t * .7 + o.w, 0)), a.set(o.s, o.s * .7, o.s * .9)); snow.setMatrixAt(i, M); }); snow.instanceMatrix.needsUpdate = true; };
}
/** right, up and ahead of her eyes -> the world */
const seen = (h, x, y, z, out = V()) => out.set(x, y, -z).applyQuaternion(h.q).add(h.pos);

// ---------- 1. grace, 5.0 s ------------------------------------------------------------------------------------------------------------------------------------
/** At his table. He puts her hands together, and then her face where it belongs. */
function* grace(o) {
  const { w, h, light, sn, cs } = begins(o, 62), j = jolts(h), fwd = (r, u, f, out = V()) => out.set(h0.x - cs * r + sn * f, h0.y + u, h0.z + sn * r + cs * f), h0 = h.pos.clone(), dims = D.world.dims, side = him.mode === 'sit' && him.z > 0 && hypot(him.x, him.z - 1) < 1.4, near = !side && ((him.x - h0.x) * sn + (him.z - h0.z) * cs < .5), x0 = him.x, z0 = him.z, yaw0 = him.yaw;
  undo.add(() => { D.world.dims = dims; });
  if (side) h0.set(him.x - .50, 1.08, .98); // he sits in her chair: she comes to him
  const wide = .27, hand = [fwd(-wide, -.365, .43), fwd(wide, -.365, .43)], seat = new T.Matrix4(), mine = () => { her.seat = { at: seat.makeRotationY(atan2(-sn, -cs)).setPosition(h0.x, h0.y, h0.z), hands: hand }; }; if (!side) mine(); her.reach(null, 0); her.doing = null;
  const fold = [fwd(-.035, -.215, .36), fwd(.035, -.215, .36)], home = hand.map(p => p.clone()), nape = V(), yawT = atan2(sn, cs); w.o = { yaw: near ? yawT : side ? yaw0 : yawT + PI, one: near || side ? hand[1] : hand[0], two: near || side ? hand[0] : hand[1], nape, wrist: V() }; // his right hand takes the one on that side
  const face = V(), eyes_ = V(), stand = fwd(0, 0, 1.12), up = .78, flies = []; let snow = null; D.world.light = 'table'; o.sews?.(false); D.fear = 1;
  const PALM = s => to(s < 0 ? 'one' : 'two', [-s * -.045, .010, -.075], 'palm', [s * .42, -.10, 1], [s, -.25, .1]), hums = n => () => ear('hishum' + n, { at: him.where('head'), vol: .8, near: 2 });
  const start_ = side ? [[0, () => { h.pos.copy(camera.position); w.o.wrist.copy(camera.position).y -= .5; takes(w, 'left', 'grip', to('wrist', [0, 0, 0]), .16); him.want({ look: 60 }, 9); ear('knuckle', { vol: .9, at: him.where('head') }); }], [.18, () => { ear('coat', { vol: 1 }); ear('haul', { vol: .6 }); j.hit(.5, 0, -.1); }], [.9, () => { w.lets(w.left, .2); mine(); ear('cushion', { vol: .8 }); }]]
    : near ? [[0, () => { ear('knuckle', { at: him.where('head'), vol: 1 }); him.shine = 0; }], [.5, () => { ear('coat', { at: him.where('coat'), vol: 1 }); poses(w, 'lean', { bend: 44, tip: 14, crane: 26, nod: 6 }, 6); }]]
      : [[0, () => { ear('scrape', { at: [0, .1, -3.3], vol: 1, near: 4 }); ear('heavy', { at: [0, .1, -3.0], vol: .8, near: 4 }); }], [.28, () => { him.quick = .6; him.shine = 1; him.want({ look: 152, twist: 30, nod: -4, crane: 20 }, 11); ear('knuckle', { at: him.where('head'), vol: 1.2, near: 5 }); }], [.6, () => { poses(w, 'crawl', { look: 0, twist: 0, four: 0, up: -.30, jaw: .05, snarl: 0 }, 12); ear('coat', { at: him.where('coat'), vol: 1, near: 4 }); ear('claw', { at: [him.x, .1, him.z], vol: 1, near: 4 }); }],
        [1.18, () => { ear('tray', { at: [h0.x, up, h0.z - .8], vol: 1.4, near: 5 }); ear('heavy', { at: [h0.x, up, h0.z - 1], vol: .9, near: 4 }); snow = snows(fwd(0, -.33, 1.2), V(sn * -1.2, 1.2, cs * -1.2)); j.hit(.6, 0, .08, .05); }], [1.2, () => { poses(w, 'squat', { up: -.86, fwd: -.30, tip: 40, bend: 40, crane: 20, nod: -14, watch: 1 }, 11); him.target = h.pos; him.shine = .5; ear('claw', { at: [h0.x, up, h0.z - .9], vol: .8 }); }]];
  yield plays(5, [...start_, 
    [1.52, () => { takes(w, 'right', 'cup', PALM(-1), .24, .05); ear('coat', { vol: .5 }); }], [1.76, () => { w.right.shape = 'grip'; ear('cloth', { vol: .5 }); her.act('gasp'); }], [1.98, () => { takes(w, 'left', 'cup', PALM(1), .24, .05); }], [2.22, () => { w.left.shape = 'grip'; ear('cloth', { vol: .5 }); }], [2.44, () => ear('rustle', { vol: .4 })],
    [2.62, () => { takes(w, 'right', 'flat', to('nape', [0, 0, 0], 'palm', near ? [-.1, .1, 1] : side ? [-.2, -.3, 1] : [.12, -.42, 1], near ? [0, -.45, 1] : [0, -.55, -1]), .34, near ? .06 : .13); him.want({ cock: 10 }, 3); }], [2.72, hums(0)], [2.98, () => { hums(1)(); ear('rustle', { vol: .7 }); j.hit(.25, 0, -.06); }], [3.26, hums(2)], [3.56, () => { w.lets(w.left, .3); him.want({ bend: 46 }, 14); }],
    [3.70, () => { ear('undercloth', { vol: 1.1, over: true }); ear('cushion', { vol: 1, over: true }); sound.wool(1, .08); her.act('clutch'); }], [3.95, () => ear('choke', { vol: .8, over: true })], [4.45, () => ear('choke', { vol: .55, over: true })]], (t, dt) => {
    D.world.dims = lerp(dims, .72, go(0, .16, t)); snow?.(dt); const d = go(2.95, 3.5, t), push = falls(3.58, 3.72, t);
    if (side) { h.pos.lerpVectors(camera.position, h0, t < .18 ? 0 : 1 - exp(-9 * dt)); w.o.wrist.copy(h.pos).add(a.set(.10, -.42, -.12)); if (t > .9) h.pos.lerp(h0, .3); him.yaw = yaw0 + .55 * go(.8, 1.5, t); w.o.yaw = him.yaw; }
    else if (near) { const k = go(.4, 1.3, t), s = 1; him.x = lerp(x0, h0.x - sn * .72, k * s); him.z = lerp(z0, h0.z - cs * .72, k); him.yaw = yaw0 + around(yawT - yaw0) * k; }
    else { // over the heads of the others, and down on the white cloth
      const r = go(.62, .92, t), l = IN((t - .86) / .34, 0, 1), s = go(1.18, 1.46, t), zc = fwd(0, 0, 1.55, a).z, xc = a.x; if (t > .62) { him.yaw = yaw0 + (around(yawT + PI - yaw0) || PI) * r; const zs = lerp(z0, zc, .16); him.x = l ? lerp(lerp(x0, xc, l), stand.x, s) : x0; him.z = l ? lerp(lerp(zs, zc, l), stand.z, s) : lerp(z0, zs, r); him.y = lerp(0, up, l) + 4 * .48 * l * (1 - l); }
    }
    // Her hands: one, and the other, and together before her eyes
    for (const [i, s] of [[near || side ? 1 : 0, 1.80], [near || side ? 0 : 1, 2.24]]) { hand[i].lerpVectors(home[i], fold[i], go(s, s + .30, t)); hand[i].y += .05 * sin(PI * go(s, s + .30, t)); hand[i].lerp(home[i], go(3.56, 3.7, t)); if (t > 2.6) hand[i].y += .002 * sin(t * 33 + i); }
    if (t > 1.2) { him.target = eyes_.copy(h.pos).lerp(hand[t < 1.95 === (near || side) ? 1 : 0], .30 * go(1.5, 1.8, t) * (1 - go(2.3, 2.5, t))); w.yields = .12 * go(2.6, 2.8, t); }
    // Her head: it looks at him, at her hands, and goes down
    const ho = him.where('head'), look = t < 1.55 ? c.copy(ho).lerp(fwd(0, -.03, .6, b), t < 1.2 ? .15 : .1) : c.lerpVectors(ho, fwd(0, -.17, .40, b), go(near ? 1.3 : 1.55, near ? 1.75 : 2.0, t) * (1 - (near ? 0 : .55) * go(2.45, 2.62, t))); if (t < 2.95) h.look(look, t < .3 ? 14 : 8, dt); else { h.pitch = lerp(h.pitch, lerp(-.95, -1.42, push), 1 - exp(-(push ? 30 : 6) * dt)); h.roll *= exp(-5 * dt); }
    if (!side || t > .9) { fwd(0, -.20 * d - .165 * push, .16 * d + .10 * push, a); h.pos.lerp(a, 1 - exp(-(push ? 40 : 14) * dt)); } h.roll += .004 * sin(t * 23) * (1 - push); j.step(dt); h.set(); nape.copy(h.pos).add(a.set(-sn * .10, .085, -cs * .10));
    if (t > 1.15 || near) { him.face = near ? { to: fwd(-.30, .10, .02, face), k: 2 * go(1, 1.6, t) } : null; } glows(light, ...fwd(.10, lerp(.10, -.12, go(2.8, 3.1, t)), .26, a).toArray(), .34 * go(1.1, 1.5, t) * (1 - .8 * go(2.55, 2.7, t) + .5 * go(3.0, 3.25, t)));
    // White, and then it goes grey from the edges, with two breaths against the cloth
    const g = go(3.75, 4.75, t), br = .5 + .5 * sin((t - 3.95) * 4 * PI - PI / 2) * go(3.9, 4, t); eyes.u.white.value = .80 * go(3.62, 3.74, t) * (1 - .55 * g) * (1 - .10 * br * push); eyes.u.blur.value = max(push, .3 * go(1.2, 1.3, t) * (1 - go(1.3, 1.5, t))); eyes.u.gone.value = 0; EDGE(push * (.15 + .85 * g) + .06 * br * push); eyes.u.black.value = go(4.55, 5, t); h.pos.y += .004 * br * push;
  }); eyes.u.black.value = 1; clears();
}
/** Dark from the edges inwards. A frame before her eyes, because the picture itself only knows how to go dark all at once. */
let rim = null;
function EDGE(k) {
  if (!rim) { rim = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv - .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform float k; varying vec2 v; void main() { gl_FragColor = vec4(0., 0., 0., smoothstep(.62 - .62 * k, 1.05 - .75 * k, length(v * vec2(1.25, 1.)) * 1.3) * min(1., k * 3.)); }' })); rim.frustumCulled = false; rim.renderOrder = 999; all.add(rim); }
  rim.visible = k > .001; rim.material.uniforms.k.value = k;
}

// ---------- 4. white, 4.6 s ------------------------------------------------------------------------------------------------------------------------------------
/** Between the bales. He stuffs, that is all. */
function* white(o) {
  const { w, h, light } = begins(o, 62), j = jolts(h), way = atan2(him.x - h.pos.x, him.z - h.pos.z), side = away() > .2 ? way : h.yaw + PI / 2, f = h.yaw + PI, sn = sin(f), cs = cos(f), at = h.pos.clone(), { lumps, m } = things(), G = V(at.x + sin(side + PI) * .5, .36, at.z + cos(side + PI) * .5), P = [], axis = V(), hole = V(), face = V(); let snow = null, sank = 0;
  undo.add(() => { m.userData.u.uThrough.value = THROUGH; });
  w.o = { yaw: f + PI, P: V(), H: V(), bag: V(), knee: V() }; ear('bump', { vol: 1.3, over: true }); ear('coat', { vol: 1 }); D.fear = 1; let i = 0; const roll = around(side - f) > 0 ? 1 : -1;
  // Where the five handfuls end, as she sees it: right, up, and how big. The sixth goes into what is left
  const END = [[-.180, -.01, .150], [.186, .02, .152], [.01, -.168, .142], [-.100, .158, .138], [.108, .160, .136], [.0, .0, .085]], COMES = [.95, 1.40, 1.85, 2.30, 2.76, 3.52], LAND = .24, D0 = .235;
  // The heap: to the left and right of her
  for (let n = 6; n < 26; n++) { const r = k => abs(sin(n * 91.7 + k * 47.1) * 9631.7) % 1, s = n % 2 ? 1 : -1, l = lumps[n]; l.scale.set(.20 + .16 * r(1), .15 + .12 * r(2), .20 + .16 * r(3)); l.rotation.set(r(4) * 6, r(5) * 6, r(6) * 6); a.set(s * (.34 + .34 * r(7)), -.24 + .22 * r(8), -.5 + 1.5 * r(9)); l.position.set(G.x - cs * a.x + sn * a.z, G.y + a.y, G.z + sn * a.x + cs * a.z); }
  const cot = n => () => { i = n; ear('strawfall', { vol: 1, over: true }); };
  yield plays(4.6, [[.05, () => { eyes.u.blur.value = 1; ear('gasp', { vol: 1 }); }], [.24, () => { for (let n = 6; n < 26; n++) lumps[n].visible = true; him.at(G.x + sn * .92, G.z + cs * .92, f + PI, .0); poses(w, 'squat', { up: -.52, tip: 34, bend: 34, crane: 24, nod: -8, watch: 1, twist: 0 }, 16); him.shine = .5; snow = snows(V(G.x, G.y + .1, G.z), V(0, 1.4, 0), 80, 1.1); ear('cushion', { vol: 1.2, over: true }); ear('strawfall', { vol: 1 }); her.limp = 2; }], [.32, () => { him.target = h.pos; }],
    [.52, () => ear('coat', { vol: .9 })], [.70, () => { j.hit(.7, 0, -.10, .02); ear('exhale', { vol: 1 }); ear('creak', { vol: .5 }); sank = 1; }],
    ...COMES.flatMap((s, n) => [[s - .22, () => { const r = n % 2 === 0; w.o.bag.set(G.x + cs * (r ? .62 : -.62) + sn * .35, .32, G.z - sn * (r ? .62 : -.62) + cs * .35); him.want({ twist: r ? -8 : 8 }, 7); }], [s, () => { lumps[n].visible = true; i = n; const side = n % 2 ? 'left' : 'right'; takes(w, side, 'cup', to('P', [0, .10, -.03], 'palm', [0, -.75, .55], [0, -.6, .7]), LAND, .02); }], [s + LAND, () => { ear('strawfall', { vol: 1, over: n > 3 }); ear('cushion', { vol: .35 + .08 * n, over: true }); j.hit(.18, 0, -.05, n % 2 ? .02 : -.02); sound.wool(min(1, .22 * (n + 1)), .2); if (n > 1) ear('choke', { vol: .5 }); }], [s + LAND + .08, () => { const h_ = n % 2 ? w.left : w.right; w.sends(h_, to('bag', [0, .06, 0], 'palm', [0, -.6, .8], [0, -1, 0]), n > 2 ? .15 : .30, n > 2 ? 0 : .08); h_.shape = 'ease'; }]]),
    [3.80, () => { ear('cushion', { vol: .9, over: true }); j.hit(.22, 0, -.05); }], [4.08, () => { ear('cushion', { vol: .8, over: true }); j.hit(.2, 0, -.05); }]].sort((p, q) => p[0] - q[0]), (t, dt) => {
    // Down on her back
    const k = falls(0, .27, t); if (t < .3) { h.pos.lerpVectors(at, G, k); h.pos.y = lerp(at.y, G.y, k); h.yaw = f + PI + roll * .5 * sin(PI * min(1, k)); h.pitch = lerp(0, 1.02, k); h.roll = roll * 1.0 * sin(PI * min(1, k * .9)); } else { h.roll *= exp(-7 * dt); h.pitch += (1.06 - h.pitch) * (1 - exp(-6 * dt)); h.pos.lerp(a.copy(G).setY(G.y - .07 * go(.7, .9, t) - .02 * go(1, 3.4, t)), 1 - exp(-10 * dt)); } eyes.u.blur.value *= exp(-6 * dt); snow?.(dt);
    j.step(dt); if (sank) { h.pos.y += .004 * sin(t * 5.2) * (1 - go(1, 3.4, t)); } h.set(); axis.set(0, 0, -1).applyQuaternion(h.q);
    // His face over her. At last only one eye of it, in the hole
    const one = go(2.95, 3.2, t); him.face = { to: face.copy(h.pos).addScaledVector(axis, lerp(.70, .60, one)).add(a.set(1, 0, 0).applyQuaternion(h.q).multiplyScalar(-.050 * one)).add(a.set(0, 1, 0).applyQuaternion(h.q).multiplyScalar(-.055 * one)), k: 2.4 * go(.35, .7, t) }; player.cine.fov = lerp(62, 36, one); him.shine = lerp(.5, 1, one);
    // Handful after handful, from the edge of the picture inwards
    for (let n = 0; n < 6; n++) { const s = COMES[n], u = go(s, s + LAND, t), [x, y, r] = END[n], out = n === 5 ? 1.5 : 2.6, l = lumps[n]; if (!l.visible) continue; const over_ = n === 5 ? 0 : 1, kk = lerp(out, 1, u) - .05 * sin(PI * IN((t - s - LAND) / .25, 0, 1)); seen(h, n === 5 ? .13 * (1 - u) : x * kk, n === 5 ? .16 * (1 - u) : y * kk, lerp(n === 5 ? .30 : D0 + .10, n === 5 ? .215 : D0, u), l.position); l.quaternion.copy(h.q).multiply(q.setFromEuler(e.set(n * 1.3, n * 2.1 + .4 * (1 - u), n))); l.scale.set(r, r * .92, r * .8 * over_ + (1 - over_) * r * .8); if (n === i) w.o.P.copy(l.position); }
    const shut = go(3.55, 3.76, t), pat = .012 * (sin(PI * IN((t - 3.80) / .12, 0, 1)) + sin(PI * IN((t - 4.08) / .12, 0, 1))); if (t > 3.76) h.pos.y -= pat; m.userData.u.uThrough.value = THROUGH * (1 + .5 * shut) * (1 - go(4.1, 4.6, t)); // the lamp shines through it
    glows(light, ...seen(h, .12, .16, .42, a).toArray(), .5 * go(.3, .6, t) * (1 - .3 * one)); if (t > .24) player.cine.lamp = LAMP(G.x - sn * .5 + cs * .5, 2.6, G.z - cs * .5 - sn * .5, h.pos, .20); eyes.u.gone.value = 0; EDGE(.25 * go(3.0, 3.6, t) + .75 * go(4.1, 4.6, t)); eyes.u.black.value = go(4.25, 4.6, t);
  }); eyes.u.black.value = 1; clears();
}
let lamp_ = null; const LAMP = (x, y, z, to, k, color = 0xffcf94, wide = .7) => { lamp_ ??= { pos: V(), to: V(), near: .2 }; lamp_.pos.set(x, y, z); lamp_.to.copy(to); return Object.assign(lamp_, { k, color, wide }); };

// ---------- 5. under the needle, 3.6 s ---------------------------------------------------------------------------------------------------------------------------
/** His hand comes for the shears and finds hers. He does not look up. */
function* needle(o) {
  const { w, h, light } = begins(o, 60), j = jolts(h), P0 = h.pos.clone(), eye = V(.70, 1.37, -3.86), wrist = V(1.14, .89, -3.84), W0 = wrist.clone(), plate = V(.10, 1.0, -3.96), tip = V(), fingers = V(); w.yields = 1; him.at(0, -3.80, PI).be('sit', 5); him.want({ bend: 32, crane: 34, nod: 8 }, 5); w.base = { ...him.goal }; w.o = { yaw: PI, wrist, fingers, n: V(0, 1.02, -4.02) }; o.sews?.(false); D.world.light = 'needle'; her.seat = null; D.fear = 1; let at = 0; const shoulder = V(); w.right.k = 0;
  const L = to('n', [-.16, -.04, -.06], 'rest', [.35, -.06, 1]), FLAT = (x, z) => to('fingers', [x, .012, z], 'claw', [.30, -.62, .7], [0, -.7, -.7]);
  yield plays(3.6, [[0, () => { takes(w, 'right', 'hook', to('wrist', [-.02, .055, -.02], 'palm', [1, -.30, .25]), .15, .03); takes(w, 'left', 'flat', L, .2, 0); him.want({ twist: 8, tilt: 9, side: -.03 }, 12); her.reach(tip.copy(wrist), 1); }], [.16, () => { w.right.shape = 'grip'; ear('knuckle', { vol: 1, over: true }); ear('cloth', { vol: .6 }); her.act('gasp'); j.hit(.5, -.12, -.05); }],
    [.40, () => { ear('haul', { vol: .5 }); ear('scrape', { at: wrist, vol: .4, near: 2 }); him.want({ twist: 0, tilt: 0, side: 0 }, 5); }], [.92, () => { takes(w, 'left', 'point', FLAT(-.03, .02), .16, .04); }], ...[0, 1, 2, 3].flatMap(n => [[1.0 + n * .11, () => { at = n; takes(w, 'left', 'point', FLAT(-.035 + n * .022, .095), .08, 0); ear('claw', { vol: .22 }); }]]),
    [1.40, () => { ear('lever', { at: [0, 1, -4], vol: .8, near: 3 }); ear('tik', { vol: 1, over: true }); j.hit(.3, 0, -.05); takes(w, 'left', 'flat', L, .2, .03); him.want({ nod: 10 }, 9); }], [1.62, () => { him.want({ cock: 6 }, 6); ear('knuckle', { at: him.where('head'), vol: .5 }); }], [1.68, () => { him.shine = .55; him.want({ nod: -10, bend: 24, crane: 26, look: -78, twist: -14 }, 5); }], [1.98, () => { him.want({ cock: 14 }, 9); }],
    [2.0, () => { o.sews?.(true); ear('sew', { vol: 1, over: true }); }], [2.12, () => { ear('gasp', { vol: 1.2, over: true }); j.hit(1.3, .1, .15, .2); }], [2.4, () => { eyes.u.black.value = 1; w.lets(w.right, .3); }]], (t, dt) => {
    const k = go(.40, 1.36, t); if (t < 2.4) { wrist.lerpVectors(W0, plate, k); wrist.y = W0.y + (plate.y - W0.y) * go(.45, .8, t) + .025 * sin(PI * k); wrist.x += .006 * sin(t * 41) * (1 - go(1.3, 1.4, t)); tip.copy(wrist).add(a.set(-.075, .0, -.055)); fingers.copy(tip).add(a.set(-.02, .0, -.02)); her.reach(tip, 1); } // her hand on the steel, his round her wrist
    h.pos.lerp(a.lerpVectors(P0, eye, go(.18, 1.2, t)), 1 - exp(-12 * dt)); if (t < .3) h.look(a.copy(W0), 9, dt); else if (t < 1.64) h.look(a.copy(wrist).add(b.set(-.05, .04, 0)), 9, dt); else if (t < 2.1) h.look(a.copy(him.where('head')).add(b.set(.06, -.06, 0)), 7, dt); else { const u = go(2.1, 2.22, t); h.pitch += (.62 - h.pitch) * (1 - exp(-26 * dt)); h.yaw += around(atan2(h.pos.x - .30, h.pos.z + 4.15) - h.yaw) * (1 - exp(-26 * dt)); h.roll = .35 * u * sin((t - 2.1) * 26) * exp(-(t - 2.1) * 6); eyes.u.blur.value = u; }
    h.roll += .004 * sin(t * 25); j.step(dt); h.set(); glows(light, .55, 1.42, -3.62, .22 * go(1.5, 1.8, t)); if (t > 2.4) eyes.u.black.value = 1; else if (t > 2.3) eyes.u.black.value = .3 * go(2.3, 2.4, t);
  }); o.sews?.(false); her.reach(null, 0); eyes.u.black.value = 1;
}

// ---------- a pane, a cloth and a sack before her eyes ------------------------------------------------------------------------------------------------------------
/** Dark glass with a night behind it: it gives back what stands before it, and only that. */
let glass = null;
function pane(x, y, z, yaw, w, h, k = .5) {
  if (!glass) { glass = new Reflector(new T.PlaneGeometry(1, 1), { textureWidth: 1024, textureHeight: 640, multisample: 2, clipBias: .003 }); const m = glass.material; m.transparent = true; m.blending = T.AdditiveBlending; m.depthWrite = false; m.uniforms.uK = { value: 1 };
    m.fragmentShader = 'uniform sampler2D tDiffuse; uniform float uK; varying vec4 vUv; void main() { vec2 p = vUv.xy / vUv.w; vec3 c = texture2D(tDiffuse, p).rgb * .62 + texture2D(tDiffuse, p + vec2(.0035, .002)).rgb * .28; gl_FragColor = vec4(c * uK, 1.); }'; all.add(glass); const draws = glass.onBeforeRender; glass.onBeforeRender = (...x) => { glass.before?.(); draws.apply(glass, x); }; }
  glass.before = null;  glass.visible = true; glass.position.set(x, y, z); glass.rotation.set(0, yaw, 0); glass.scale.set(w, h, 1); glass.material.uniforms.uK.value = k; return glass;
}
/** Something woven right before her eyes: his white cloth, or the sack she is going to wear. at(up): 0 is where her eyes are, 1 a face higher. */
const cloths = {};
function cloth(kind) {
  if (cloths[kind]) return cloths[kind]; const sack = kind === 'sack', g = sack ? new T.CylinderGeometry(.155, .150, .52, 48, 24, true, PI * .5, PI) : new T.PlaneGeometry(1.1, .9, 64, 52), p = g.attributes.position;
  if (!sack) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, .022 * sin(x * 9 + y * 5) + .020 * abs(sin(x * 17 - y * 9 + 1)) + .008 * abs(sin(y * 34 + x * 15)) - .22 * x * x); } g.computeVertexNormals();
  const m = sack ? new T.MeshBasicMaterial({ map: her.hoodm.material.map, color: 0x4a3d2c, side: T.DoubleSide }) : new T.MeshStandardMaterial({ color: 0x8d897f, roughness: 1, side: T.DoubleSide, emissive: 0x8d8674, emissiveIntensity: .34, map: her.hoodm.material.roughnessMap ?? null, normalMap: her.hoodm.material.normalMap, normalScale: new T.Vector2(.7, .7) });
  if (sack) m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <map_fragment>', '#include <map_fragment>\n vec2 e = vec2(abs(vRest.x) - .036, vRest.y); e.x += .004 * sin(vRest.y * 190.) ; e.y += .003 * sin(vRest.x * 260.); float d = length(e * vec2(1., 1.25)); if (d < .0185) discard; diffuseColor.rgb *= mix(.25, 1., smoothstep(.0185, .024, d)) * (1. + 1.3 * smoothstep(.034, .020, d)) * smoothstep(.30, .02, abs(vRest.y));'); };
  const o = new T.Mesh(g, m); o.renderOrder = 6; o.frustumCulled = false; o.visible = false; all.add(o); return cloths[kind] = o;
}
const hung = (o, h, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; seen(h, x, y, z, o.position); o.quaternion.copy(h.q).multiply(q.setFromEuler(e.set(rx, ry, rz))); return o; };
const pins_ = (n, x, y, z, way) => { const o = things().pins[n]; o.visible = true; o.position.set(x, y, z); o.quaternion.setFromUnitVectors(b.set(0, 1, 0), way.normalize()); return o; };

// ---------- 6. mouth, 4.2 s --------------------------------------------------------------------------------------------------------------------------------------
/** In the choir. One voice is wrong, and he puts it right. */
function* mouth(o) {
  const { w, h, light, sn, cs } = begins(o, 60), j = jolts(h), P0 = h.pos.clone(), at = (r, f) => [P0.x - cs * r + sn * f, P0.z + sn * r + cs * f], x0 = him.x, z0 = him.z, [x1, z1] = at(.75, 2.5), [x2, z2] = at(0, .74), { threads } = things(), chin = V(), hem = V(), face = V(), lip = V(); w.o = { yaw: atan2(-sn, -cs), chin, hem }; D.fear = 1; let i = 0, breath_ = 1;
  undo.add(() => things().pins[0].scale.setScalar(1));
  const yaw0 = him.yaw, gone = atan2(x1 - x0, z1 - z0), back = atan2(-sn, -cs), hole = n => seen(h, -.052 + n * .026, -.094 + .004 * sin(n * 2.4), .205, V());
  const holes = Array.from({ length: 5 }, (_, n) => n), S = n => 2.42 + n * .29; // when the needle goes through
  yield plays(4.2, [[0, () => { ear('tocklast', { vol: 1, at: [x0, 1.6, z0], near: 4 }); him.be('stalk', 5); him.target = null; w.base = { ...him.goal }; }], [.1, () => ear('coat', { at: [x0, 1.2, z0], vol: .5 })], [1.02, () => { poses(w, 'stand', { bend: 8 }, 6); ear('creak', { at: him.where('head'), vol: .7 }); }], [1.24, () => { him.quick = .5; him.target = h.pos; ear('knuckle', { at: him.where('head'), vol: 1.1, near: 3 }); him.shine = .7; }], [1.42, () => { him.be('stalk', 5); w.base = { ...him.goal }; }],
    [1.78, () => { poses(w, 'lean', { bend: 34, crane: 30, nod: -8, cock: 8 }, 7); takes(w, 'left', 'grip', to('chin', [.10, -.045, -.085], 'palm', [-.55, .45, .9], [-.1, 1, .1]), .26, .03); ear('coat', { vol: .7 }); }], [2.02, () => { ear('knuckle', { vol: .7, over: true }); ear('gasp', { vol: .8 }); j.hit(.35, 0, .06); }], [2.10, () => { takes(w, 'right', 'pinch', to('hem', [.0, .0, -.01], 'pinch', [.5, .15, 1], [.4, -.7, .1]), .26, .05); }],
    ...[0, 1, 2, 3].flatMap(n => [[S(n), () => { i = n + 1; ear('thread', { vol: .9, over: true }); j.hit(.18, .02, -.05, -.02); breath_ = 1 - .25 * (n + 1); ear(n < 3 ? 'inhale' : 'choke', { vol: .8 * (1 - n * .2) }); }]]),
    [3.62, () => { w.lets(w.left, .3); him.want({ cock: 0 }, 5); }], [3.68, () => { takes(w, 'right', 'flat', to('chin', [.0, .30, -.02], 'palm', [0, -.25, 1], [0, -1, .1]), .16, .04); }], [3.86, () => { ear('cushion', { vol: .5, over: true }); j.hit(.18, 0, -.07); }], [3.94, () => { w.right.goal && w.sends(w.right, to('chin', [.0, .38, -.02], 'palm', [0, -.25, 1], [0, -1, .1]), .08, 0); }], [4.02, () => { ear('cushion', { vol: .4, over: true }); j.hit(.12, 0, -.06); }], [4.06, () => ear('hishum3', { at: him.where('head'), vol: .7, near: 2 })]], (t, dt) => {
    // Away, a stop, and back
    const out = go(0, 1.0, t), home = go(1.42, 2.02, t); him.x = lerp(lerp(x0, x1, out), x2, home); him.z = lerp(lerp(z0, z1, out), z2, home); him.yaw = t < 1.2 ? yaw0 + around(gone - yaw0) * go(0, .4, t) : gone + around(back - gone) * go(1.22, 1.6, t); w.o.yaw = him.yaw;
    const up = go(2.0, 2.4, t) * (1 - .5 * go(3.62, 3.9, t)); h.look(c.copy(him.where('head')).lerp(b.set(P0.x + sn, P0.y - .04, P0.z + cs), t < 1.5 ? .35 : t < 1.95 ? .1 : .5), t < 1.5 ? 7 : 12, dt); if (t > 2) h.pitch = max(h.pitch, .30 * up); h.pos.copy(P0); h.pos.x += sn * .05 * up; h.pos.z += cs * .05 * up; h.pos.y += .03 * up + .004 * breath_ * sin(t * 6.5); h.roll += (.12 * up - h.roll) * min(1, 8 * dt); j.step(dt); h.set();
    chin.copy(h.pos).add(a.set(sn * .06, -.115, cs * .06)); if (t > 1.8) { him.target = h.pos; him.face = { to: face.set(P0.x + sn * .46 - cs * .02, P0.y + .07, P0.z + cs * .46 + sn * .02), k: 2 * go(1.8, 2.1, t) }; } glows(light, ...seen(h, .14, .10, .24, a).toArray(), .30 * go(1.8, 2.2, t));
    // The thread: through, out to the right as far as his arm goes, and the next one
    if (t > 2.1) { const n = min(3, max(0, i - 1)), k = i ? IN((t - S(n)) / .29, 0, 1) : 0, pull = sin(PI * min(1, k * 1.05)) ** .8, from = hole(i); lip.copy(i ? hole(n + (k > .85 ? 1 : 0)) : hole(0)); seen(h, lerp(-.052 + (n + (k > .8 ? 1 : 0)) * .026, .19, pull), lerp(-.075, .03, pull), lerp(.215, .30, pull), hem); if (i > 3 && k >= 1) seen(h, .20, .02, .30, hem);
      for (let m = 0; m < 4; m++) { const th = threads[m]; th.mesh.visible = i > m; if (i > m) { th.r = .0012; const p = hole(m), q2 = hole(m + 1); th.set(p.add(a.set(0, -.004, 0)), q2.add(a.set(0, .007, 0)), .0025); } } const run = threads[4]; run.mesh.visible = i > 0 && t < 3.62; if (run.mesh.visible) { run.r = .0010; w.pinch(w.right, c); run.set(hole(n), c, .010 * (1 - pull)); }
      const pin = things().pins[0]; if (t > 2.2 && t < 3.6) { w.pinch(w.right, c); pin.scale.setScalar(.42); pins_(0, c.x, c.y, c.z, b.copy(lip).sub(c).negate().clone()); } else pin.visible = false; }
    EDGE(.34 * (1 - breath_) + .55 * go(3.9, 4.2, t)); if (t > 4.12) eyes.u.black.value = go(4.12, 4.2, t);
  }); eyes.u.black.value = 1; clears();
}

// ---------- 8. wings, 2.0 s --------------------------------------------------------------------------------------------------------------------------------------
/** In the yard. o.post: she hangs on it, and one wing is over her already. Else her hand is on the handle of the van. */
function* wings(o) {
  const { w, h, light, sn, cs } = begins(o, 60), j = jolts(h), f = h.yaw + PI, P0 = h.pos.clone(), lean = o.post ? .42 : 0, handle = o.handle ?? null, red = { v: 0 }, skin = him.mats.find(m => m.name === 'cloth'); D.fear = 1; let one = o.post ? 1 : 0;
  undo.add(() => skin.emissive.setRGB(0, 0, 0));
  him.at(P0.x - sn * .46 + cs * .30 * lean, P0.z - cs * .46 - sn * .30 * lean, f - lean).be('wide', 9, true).show(); him.want({ wrap: one ? .62 : .42, wide: 1, fold: 0, f: 8, o: 30, e: 20, bend: 12, crane: 26, nod: -14, cock: 6, jaw: 0, snarl: 0, up: P0.y > 1.8 ? 0 : -.08 }, 60); him.target = null; w.base = { ...him.goal }; him.shine = .8; if (handle) { her.reach(handle, 1); her.rk = 1; } if (o.window) pane(...o.window);
  yield plays(2.0, [[.06, () => { ear('hisbreath', { at: him.where('head'), vol: .9 }); if (o.window) h.act = 1; }], [.38, () => { ear('wingopen', { vol: 1.1, over: true }); ear('coat', { vol: 1 }); him.want({ wrap: .86 }, 4.6); her.act('gasp'); }], [.8, () => ear('wing', { vol: 1, over: true })], [1.15, () => { ear('cushion', { vol: 1, over: true }); sound.wool(.7, .3); her.reach(null, 0); }], [1.3, () => ear('hisbreath', { vol: 1.2, over: true })], [1.8, () => { ear('snap', { vol: 1.2, over: true }); j.hit(.8, .1, 0, .5); }]], (t, dt) => {
    const shut = go(.4, 1.15, t), dark = go(1.2, 1.72, t); h.pos.lerp(a.copy(P0).add(b.set(-sn * .05, 0, -cs * .05)), 1 - exp(-6 * dt)); if (t < .4 && o.window) h.look(o.see ?? c.set(o.window[0], o.window[1], o.window[2]), 9, dt); else { h.pitch *= exp(-5 * dt); h.yaw += around(f - PI - h.yaw) * (1 - exp(-6 * dt)); } h.roll += .003 * sin(t * 31); j.step(dt); h.set();
    red.v = shut * (1 - dark); glows(light, P0.x + sn * .16, P0.y + .02, P0.z + cs * .16, 0); player.cine.lamp = null; skin.emissive.setRGB(7, .8, .12).multiplyScalar(red.v); if (o.window) glass.material.uniforms.uK.value = o.window[6] * (1 - go(.5, .85, t)); EDGE(.25 * shut + .75 * dark); eyes.u.black.value = t > 1.84 ? 1 : .55 * dark;
  }); eyes.u.black.value = 1; clears();
}

// ---------- 2. ankle, 2.8 s --------------------------------------------------------------------------------------------------------------------------------------
/** Under his table, backwards, from one end to the other. */
function* ankle(o) {
  const { w, h, light } = begins(o, 66), j = jolts(h), P0 = h.pos.clone(), yaw0 = h.yaw, X0 = -1.7, X1 = 3.05, west = PI / 2, sheet = cloth('cloth'), end = V(X1, .22, 0), nape = V(), low = V(); let snow = null, i = 0; w.o = { yaw: -PI / 2, l: V(), r: V() }; D.fear = 1; him.show(false);
  yield plays(2.8, [[0, () => { ear('caught', { vol: 1.1, over: true }); ear('claw', { at: [P0.x, .1, P0.z], vol: 1 }); ear('gasp', { vol: 1 }); her.act('claws'); }], [.13, () => { ear('thud', { vol: 1, over: true }); }], [.2, () => { eyes.u.blur.value = 1; ear('nails', { vol: 1.1 }); ear('haul', { vol: 1.1 }); her.act('claws'); }], [.42, () => { ear('tray', { at: [0, .8, .3], vol: 1.3, near: 4 }); snow = snows(V(-.5, .72, 0), V(1.4, .2, 0), 80, 2.2); }], [.62, () => { ear('bump', { vol: .8 }); j.hit(.4, 0, -.06, .2); her.act('claws'); }], [.9, () => { ear('tray', { at: [1.6, .8, -.3], vol: 1, near: 4 }); ear('bump', { vol: .7 }); j.hit(.35, 0, .05, -.2); }], [1.1, () => her.act('claws')],
    [1.36, () => { ear('undercloth', { vol: 1, over: true }); her.limp = 2; her.doing = null; }], [1.5, () => { ear('rustle', { vol: 1 }); him.at(X1 + .82, 0, -PI / 2).be('squat', 9, true).show(); poses(w, 'squat', { up: -.60, fwd: -.15, tip: 45, bend: 40, crane: 0, nod: -14, watch: 1, look: 0, cock: 0 }, 30); him.target = h.pos; him.shine = .7; ear('coat', { vol: .8 }); }],
    [1.72, () => { takes(w, 'right', 'pinch', to('r', [0, .02, 0], 'palm', [0, -.8, .5], [0, -.5, .8]), .2, .02); takes(w, 'left', 'pinch', to('l', [0, .02, 0], 'palm', [0, -.8, .5], [0, -.5, .8]), .2, .02); }], [2.0, () => { ear('cloth', { vol: 1, over: true }); }], [2.12, () => ear('hisbreath', { at: him.where('head'), vol: 1 })], [2.3, () => { w.lets(w.left, .2); w.right.shape = 'hook'; w.sends(w.right, to('r', [-.12, .62, -.10], 'palm', [0, .5, .9], [0, -.3, 1]), .26, 0); him.want({ jaw: .9, snarl: 1, cock: 16 }, 14); ear('shriek', { at: him.where('head'), vol: .9 }); }], [2.62, () => { w.sends(w.right, to('nape', [0, .05, 0], 'palm', [0, -.9, .4], [0, -.4, .9]), .09, 0); }], [2.70, () => { ear('stab', { vol: 1.2, over: true }); eyes.u.black.value = 1; }]], (t, dt) => {
    if (t < .2) { const k = falls(0, .17, t); h.pos.set(P0.x, lerp(P0.y, .26, k), P0.z); h.pitch = lerp(h.pitch, -.35, k); h.roll = .3 * sin(PI * k); } else if (t < 1.42) { // backwards: what is ahead of her runs away from her
      const k = IN((t - .2) / 1.2, 0, 1), s = k * k * (1.5 - .5 * k); a.set(lerp(X0, X1, s), .25 + .02 * abs(sin(k * 21)), .10 * sin(k * 5)); h.pos.lerp(a, t < .34 ? IN((t - .2) / .14, 0, 1) : 1); h.yaw += around(west + .10 * sin(k * 9) - h.yaw) * (1 - exp(-14 * dt)); h.pitch = lerp(h.pitch, -.02 - .06 * abs(sin(k * 17)), 1 - exp(-12 * dt)); h.roll = .09 * sin(k * 15); eyes.u.blur.value = max(.0, 1 - (t - .2) / .3); }
    else { const k = go(1.42, 1.9, t); h.pos.lerp(end, 1 - exp(-14 * dt)); h.yaw += around(west - h.yaw) * (1 - exp(-10 * dt)); h.pitch = lerp(-.05, 1.50, k); h.roll = -1.3 * sin(PI * k); eyes.u.blur.value *= exp(-9 * dt); }
    snow?.(dt); j.step(dt); h.set(); nape.copy(h.pos);
    // The cloth: over her face with the last pull, and off it with two claws
    if (t > 1.3) { const on = go(1.3, 1.5, t), off = go(2.0, 2.28, t); if (off < 1) { hung(sheet, h, 0, lerp(.85, .02, on) + .80 * off, .19 - .02 * sin(t * 9) * on + .16 * off, -.25 * off + .5 * (1 - on), 0, .06 * sin(t * 6)); seen(h, -.20, lerp(.30, .16, on) + .62 * off, .34 + .1 * off, w.o.r); seen(h, .20, lerp(.30, .16, on) + .62 * off, .34 + .1 * off, w.o.l); w.o.l.x = min(w.o.l.x, X1 + .6); } else sheet.visible = false; } if (t > 2.28) w.o.r.set(X1 + .22, .22, .2);
    if (t < 1.4) player.cine.lamp = LAMP(h.pos.x + .5, .55, .25, a.set(h.pos.x - 1.6, .1, 0), .16 * go(.2, .4, t), 0xffc890, 1.0); else player.cine.lamp = LAMP(X1 - 1.4, 2.3, .9, h.pos, .22 * go(1.4, 1.6, t)); glows(light, X1 - .05 + .15 * go(1.95, 2.15, t), .42, lerp(-.30, .16, go(1.95, 2.15, t)), .16 * go(1.4, 1.6, t) + .26 * go(1.95, 2.2, t)); if (t > 2.70) eyes.u.black.value = 1;
  }); eyes.u.black.value = 1; clears();
}

/** His coat stays on his back. Left to itself it falls over his head when he bends that low, and over her eyes with it. */
const lies = () => { const m = him.b.Hips.matrixWorld, h0 = him.place.Hips; for (const c of him.coat) for (const p of c) { p.p.copy(p.r).sub(h0).applyMatrix4(m); p.o.copy(p.p); } };
// ---------- 3. pins, 3.4 s ---------------------------------------------------------------------------------------------------------------------------------------
/** On the third chair. He fits her, and she has to look at the glass while he does. o.glass: x of the window she looks at. */
function* pins(o) {
  const { w, h, light } = begins(o, 58), j = jolts(h), P0 = h.pos.clone(), f = o.face ?? h.yaw + PI /* the way the chair looks, wherever she was looking */, sn = sin(f), cs = cos(f), fwd = (r, u, k, out = V()) => out.set(P0.x - cs * r + sn * k, P0.y + u, P0.z + sn * r + cs * k), hands_ = [fwd(-.27, -.40, .36), fwd(.27, -.40, .36)], sack = cloth('sack'), X_ = o.glass ?? 14.47, face = V(), look = V(); her.seat = { at: new T.Matrix4().makeRotationY(atan2(-sn, -cs)).setPosition(P0), hands: hands_ }; D.fear = 1; let fixed = 0;
  undo.add(() => { her.body.visible = false; });
  w.o = { yaw: f, l: fwd(-.20, -.21, -.02), r: fwd(.20, -.21, -.02), sl: fwd(-.274, -.435, .22), sr: fwd(.274, -.435, .22), neck: fwd(.07, -.16, .06) };
  him.at(P0.x - sn * .40, P0.z - cs * .40, f); poses(w, 'lean', { bend: 24, tip: 8, crane: 26, nod: 4 }, 8); him.target = null; him.shine = .5; pane(X_, 2, P0.z, -PI / 2, 3.2, 2.2, .85); her.body.visible = true; const shows = { x: P0.x - sn * .1, z: P0.z - cs * .1, yaw: f, y: -.42, bob: 0 }; D.showHer = null; glass.before = () => { her.body.position.set(shows.x, shows.y, shows.z); her.body.rotation.y = f; }; /* the pane sees her sitting, while her arms are hers */
  const DOWN = (k, r, u) => to(k, [r, u, -.06], 'pinch', [0, -.45, 1], [0, -1, -.2]), pinned = (n, p) => () => { pins_(n, p.x, p.y - .02, p.z, V(.12 * (n - .5), 1, 0)); ear('stab', { vol: .75, over: true }); ear('thread', { vol: .6, over: true }); };
  yield plays(3.4, [[0, () => { takes(w, 'left', 'grip', to('l', [0, .04, -.03], 'palm', [.2, -.35, 1], [.1, -1, 0]), .12, .02); takes(w, 'right', 'grip', to('r', [0, .04, -.03], 'palm', [-.2, -.35, 1], [-.1, -1, 0]), .12, .02); }], [.12, () => { ear('palmseat', { vol: 1, over: true }); ear('knuckle', { vol: .9, over: true }); her.act('gasp'); j.hit(.5, 0, -.06); w.yields = .8; }], [.20, () => { takes(w, 'left', 'pinch', DOWN('sl', 0, .20), .14, .04); }], [.35, () => { w.sends(w.left, DOWN('sl', 0, .15), .05, 0); }], [.40, () => { pinned(0, w.o.sl)(); j.hit(1.0, -.10, -.05, .12); her.act('gasp'); }],
    [.52, () => { takes(w, 'left', 'grip', to('l', [0, .04, -.03], 'palm', [.2, -.35, 1], [.1, -1, 0]), .2, .04); }], [.68, () => { takes(w, 'right', 'pinch', DOWN('sr', 0, .20), .16, .04); }], [.85, () => { w.sends(w.right, DOWN('sr', 0, .15), .05, 0); }], [.90, () => { pinned(1, w.o.sr)(); j.hit(1.0, .10, -.05, -.12); ear('choke', { vol: .7 }); }], [1.12, () => { takes(w, 'right', 'pinch', to('neck', [.02, .05, -.06], 'pinch', [-.2, -.3, 1], [-.4, -1, 0]), .22, .03); }], [1.40, () => { ear('stab', { vol: .8, over: true }); ear('cloth', { vol: .5, over: true }); j.hit(.6, 0, -.08); fixed = 1; }],
    [1.44, () => { D.showHer = shows; /* from here on she only looks at the glass, and nobody's arms are in the picture */ w.yields = 0; w.lets(w.left, .35); w.lets(w.right, .35); poses(w, 'lean', { up: 0, tip: 45, bend: 26, crane: 48, nod: 20, watch: 0, look: 0, cock: 0 }, 4.2); him.target = null; ear('creak', { at: him.where('head'), vol: 1 }); ear('coat', { vol: .7 }); }], [1.9, () => ear('knuckle', { at: him.where('head'), vol: 1 })], [2.12, () => { ear('hisbreath', { at: him.where('head'), vol: 1.1 }); him.want({ cock: 14 }, 4); }], [2.42, () => { ear('rustle', { vol: 1, over: true }); ear('cloth', { vol: 1, over: true }); }], [3.0, () => { sound.wool(.6, .2); ear('choke', { vol: .7, over: true }); }], [3.2, () => { ear('thread', { vol: 1, over: true }); ear('sew', { vol: .8, over: true }); }]], (t, dt) => {
    const up = go(1.44, 2.2, t), L = t < .12 ? fwd(0, -.02, 1, look) : t < .52 ? look.copy(w.o.sl).lerp(fwd(0, 0, 1, b), .14) : t < 1.1 ? look.copy(w.o.sr).lerp(fwd(0, 0, 1, b), .14) : t < 1.4 ? fwd(.05, -.12, 1, look) : fwd(0, .09 * (1 - up), 1.6, look).lerp(him.where('head').add(a.set(-sn * .10, -.02, -cs * .10)), .9 * go(1.95, 2.25, t)); h.pos.copy(P0); h.look(L, fixed ? 16 : 12, dt); h.roll *= exp(-10 * dt); h.pos.y += .003 * sin(t * 9); player.cine.fov = 58 - 20 * go(1.4, 1.8, t) + 24 * go(1.95, 2.35, t); j.step(dt); h.set();
    if (t > 1.4) lies(); him.x = P0.x - sn * lerp(.40, .30, up); him.z = P0.z - cs * lerp(.40, .30, up); him.y = .09 * up; if (up) h.pos.add(a.set(sn * .09 * up, -.05 * up, cs * .09 * up)), h.set(); glows(light, ...fwd(.16, -.12, .14, a).toArray(), .30 * go(1.7, 2.2, t) + .16 * (1 - go(1.4, 1.6, t))); glass.material.uniforms.uK.value = lerp(.7, 1.5, go(1.4, 1.7, t)) * (1 - go(2.0, 2.3, t) * .5);
    // The sack comes down. Two holes go past, and they do not stop
    if (t > 2.4) { const k = go(2.4, 3.0, t); hung(sack, h, 0, lerp(.42, -.14, k), .0, 0, 0, .05 * sin(t * 7)); } EDGE(.5 * go(2.5, 3.1, t)); if (t > 3.0) { const th = things().threads[0]; th.r = .0016; th.mesh.visible = t > 3.12; const k = go(3.12, 3.3, t); th.set(seen(h, -.055, .010, .135, V()), seen(h, lerp(-.055, .05, k), .010 + .012 * k, .135, V()), .004); } eyes.u.black.value = go(3.22, 3.4, t);
  }); eyes.u.black.value = 1; clears();
}

// ---------- 7. bale, 4.4 s ---------------------------------------------------------------------------------------------------------------------------------------
/** In his press. She lies on the cotton, and it is to be a good square bale. The box: src/work-map.js, BOXES.press; the measures inside it are those of art/gear. */
function* bale(o) {
  const { w, h, light } = begins(o, 64), j = jolts(h), P0 = h.pos.clone(), [bx, bz] = o.press ?? [-10.2, -4.6], front = bz + .92, eye = V(bx - .10, .80, bz + .30), { lumps, plates, threads } = things(), real = !!o.gear?.ram, arm = V(bx - .34, .70, front + .02), wrist = arm.clone(), face = V(), yaw0 = h.yaw, a0 = atan2(him.x - P0.x, him.z - P0.z); w.o = { yaw: PI, wrist }; D.fear = 1; let i = 0;
  undo.add(() => { if (o.gear) o.gear.plate = 0; });
  if (!real) { // shortcut: a rim and a plate of my own until the real press stands there
    plates[1].scale.set(2.2, .32, .05); plates[1].position.set(bx, .46, front); plates[0].scale.set(2.1, .12, 1.8); }
  for (let n = 6; n < 20; n++) { const r = k => abs(sin(n * 71.3 + k * 39.7) * 7919.3) % 1, l = lumps[n]; l.scale.set(.16 + .1 * r(1), .09 + .05 * r(2), .16 + .1 * r(3)); l.rotation.set(0, r(4) * 6, 0); l.position.set(bx - .9 + 1.8 * r(5), .53 + .03 * r(6), bz - .2 + 1.02 * r(7)); if (abs(l.position.x - eye.x) < .3 && l.position.z > bz) l.position.y -= .07; }
  const REACH = to('wrist', [.03, .05, -.10], 'palm', [-.2, -.25, 1]);
  yield plays(4.4, [[0, () => { ear('caught', { vol: 1, over: true }); ear('haul', { vol: 1 }); ear('gasp', { vol: 1 }); eyes.u.blur.value = 1; him.at(P0.x - .4 * sin(yaw0 + PI), P0.z - .4 * cos(yaw0 + PI), yaw0 + PI); }], [.16, () => ear('coat', { vol: 1, over: true })], [.40, () => { him.at(bx + .05, front + 1.10, PI).be('squat', 9, true).show(); poses(w, 'squat', { up: -.46, tip: 24, bend: 38, crane: 26, nod: -10, watch: 1, look: 0 }, 20); him.target = h.pos; him.shine = .7; for (let n = 6; n < 20; n++) lumps[n].visible = true; plates[1].visible = plates[0].visible = !real; }],
    [.46, () => { ear('metal', { vol: 1.2, over: true }); ear('cushion', { vol: 1, over: true }); j.hit(.8, 0, -.12, .15); her.act('clutch'); }], [.56, () => { takes(w, 'left', 'hook', REACH, .16, .04); }], [.74, () => { w.left.shape = 'grip'; ear('cloth', { vol: .7 }); }], [1.0, () => { ear('lever', { at: [bx, 1.6, bz], vol: 1, near: 3 }); ear('creak', { vol: .7 }); }], [1.12, () => { w.lets(w.left, .3); him.want({ cock: 14 }, 3); }], [1.45, () => { ear('creak', { at: [bx, 1.4, bz], vol: 1 }); poses(w, 'squat', { up: -.86, fwd: -.15, tip: 40, bend: 38, crane: 18, nod: -14, watch: 1, look: 0, cock: 12 }, 3); }], [2.1, () => { ear('creak', { at: [bx, 1.2, bz], vol: 1.2 }); ear('choke', { vol: .6 }); her.reach(null, 0); her.limp = 2; }], [2.66, () => { ear('heavy', { vol: 1, over: true }); sound.wool(.8, .2); }],
    ...[3.0, 3.2, 3.4, 3.6].map((s, n) => [s, () => { ear('rope', { vol: .8, over: true }); ear(n % 2 ? 'exhale' : 'choke', { vol: .9 - n * .16, over: true }); j.hit(.6, 0, -.10, n % 2 ? .1 : -.1); i = n + 1; }]), [3.9, () => { ear('tik', { vol: 1, over: true }); ear('knuckle', { vol: .5, over: true }); }]], (t, dt) => {
    const p = t < 1 ? 0 : 1.28 * (.5 * IN((t - 1) / 1.8, 0, 1) + .5 * go(1.0, 2.75, t)), plate = lerp(1.92, .93, p); if (o.gear) o.gear.plate = p; plates[0].position.set(bx, plate + .06, bz); const press = min(eye.y, plate - .10);
    if (t < .44) { const k = go(0, .44, t); h.pos.lerpVectors(P0, a.set(eye.x, eye.y, eye.z), k); h.pos.y += 1.0 * sin(PI * k); h.yaw = yaw0 + (around(PI - yaw0) || PI) * k; h.pitch = .9 * sin(PI * k); h.roll = 1.6 * sin(PI * k); eyes.u.blur.value = 1; } else { h.pos.lerp(a.set(eye.x, press, eye.z), 1 - exp(-12 * dt)); h.yaw += around(PI - h.yaw) * (1 - exp(-12 * dt)); h.pitch += (.10 * (1 - go(1.2, 2.4, t)) - h.pitch) * (1 - exp(-8 * dt)); h.roll += (.16 - h.roll) * (1 - exp(-6 * dt)); eyes.u.blur.value *= exp(-7 * dt); }
    j.step(dt); h.set(); // her arm hangs out. He lays it in
    if (t > .44 && t < 2.1) { wrist.copy(arm); wrist.lerp(a.set(bx - .26, .66, front - .34), go(.78, 1.08, t)); wrist.y += .06 * sin(PI * go(.78, 1.08, t)); her.reach(wrist, 1); }
    him.face = t > .44 && t < 1.45 ? { to: face.set(bx - .06, lerp(.98, .74, go(1.0, 2.5, t)), front + lerp(.50, .34, go(1, 2.4, t))), k: 2.4 } : null; him.shine = lerp(.7, 1, go(1.6, 2.5, t)); glows(light, bx + .12, lerp(1.05, .76, go(1, 2.5, t)), front + .16, .30 * go(.5, .7, t)); player.cine.lamp = LAMP(bx + 1.3, 2.4, front + 1.0, a.set(bx, .6, bz + .3), .15 * go(.4, .6, t) * (1 - go(2.6, 2.8, t)));
    EDGE(.22 * go(1.6, 2.6, t) + .3 * go(2.7, 2.85, t)); eyes.u.black.value = lerp(.96 * go(2.66, 2.84, t), 1, go(3.9, 4.4, t));
  }); eyes.u.black.value = 1; clears();
}

export const KILLS = { grace, ankle, pins, white, needle, mouth, bale, wings };
