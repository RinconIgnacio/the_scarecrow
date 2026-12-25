import * as T from 'three';
import { D, V, again, ahead, around, away, bed, camera, carried, clamp, cut, ear, ease, eyes, face, fade, from, go, goal, hands, her, him, hint, lerp, mercy, over, player, say, start, stop, travel, use } from './director.js';
import { Shears } from './gear.js';
import { kill } from './kill.js';
import { Seam } from './kin.js';
import { HEAT, PI, SUN, card } from './kit.js';
import { HANG, HOOKS, POSTS, STANDS } from './layout.js';
import { ninth } from './ninth.js';
import { HEARD, Tailor } from './tailor.js';
import { ui } from './ui.js';
import { KILLS, clears } from './work-kills.js';
import { NOTES } from './work-map.js';

// The yard in the first sun. He counts his figures, and one post is empty. Everything she does here is right, and it is what he has been waiting for.
const { atan2, cos, exp, hypot, max, min, sin } = Math, P = POSTS[5], YARD = HOOKS + STANDS.length, BAR = { ...P, n: YARD + 5 };
const VAN = [0, 45.7], ROOF = 2.21, HEAD = 2.16; // where he lands and how high that is, and how high the heads of the others are
const AT = new T.Matrix4().makeRotationY(PI / 2).setPosition(P.x + .02, HANG.eye, P.z), WRIST = [1, -1].map(s => V(P.x - .04, 1.755, P.z + s * .555)), CUFF = V(P.x - .055, 1.775, P.z + .47), LEAN = V(-.19, .03, -.04), NEAR = V(-.13, .16, .17); // her arms on the bar, the stitches in her left sleeve, how far she leans out of the ropes to see them (her eyes hang inside the post), and how far her teeth come
/** must: he sees her. slip: how long she has moved. n: how many he has counted. bite: her teeth are at the thread. bar: her arms are where the bar is, and arm: how far */
const now = {};
let world, crows, tl = null, seam, shears, shade;

/** The shadow of something with wings, long as shadows are when the sun has just come up: the way it flies is the long side. */
function shadow() {
  const o = new T.Mesh(card(1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uBeat: { value: 0 } }, vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uBeat; varying vec2 v; void main() {
      float s = abs(v.y), body = 1. - smoothstep(.5, 1., length(vec2((v.x + .06) / .86, v.y / .13))), hat = 1. - smoothstep(.6, 1., length(vec2((v.x - .74) / .10, v.y / .22)));
      float lead = .42 + .16 * sin(s * 3.4) - .34 * s * s, trail = -.20 + .30 * s * s + .13 * abs(sin(s * 11.)) * s - .12 * uBeat * s, wing = smoothstep(trail - .10, trail + .10, v.x) * (1. - smoothstep(lead - .09, lead + .09, v.x)) * (1. - smoothstep(.86, 1., s));
      gl_FragColor = vec4(0., 0., 0., .82 * clamp(max(max(body, hat), wing), 0., 1.)); }` }));
  o.scale.set(22, 5, 1); o.rotation.set(-PI / 2, 0, atan2(-.29, -.96)); o.visible = false; o.renderOrder = 1; o.frustumCulled = false; return o;
}

const hears = (cue, at) => { if (cue === 'tock') { if (now.hush) return; const n = now.n++; ear(n > 6 ? 'tocklast' : 'tock', { at, rate: n > 6 ? 1 : NOTES[n], near: n > 6 ? 3 : 5, vol: 1.2, vary: 0 }); if (n > 6) now.over = true; return; } const h = HEARD[cue]; if (h) ear(h[0], { vol: h[1], near: h[2], at }); };
const aims = (p, rate, dt) => { const c = camera.position, k = 1 - exp(-rate * dt); player.yaw += around(atan2(c.x - p.x, c.z - p.z) - player.yaw) * k; player.pitch += (atan2(p.y - c.y, hypot(p.x - c.x, p.z - c.z)) - player.pitch) * k; };
const hung = () => player.bar?.n === BAR.n && player.still;

// ---------- how he gets her here -----------------------------------------------------------------------------------------------------------------
/** Over her and down behind her, and the wings shut. */
function ends() {
  const on = from(P.x, P.z) < 1.2, o = { tailor: tl, post: on }; if (!on && from(1.72, 45) < .9) Object.assign(o, { handle: V(1.12, 1.31, 45.17), window: [1.075, 1.665, 44.985, PI / 2, .37, .32, 1] }); now.must = false; tl.stop(); player.tied = null;
  kill(function* () {
    const x0 = him.x, z0 = him.z, y0 = him.y, a = player.facing, x1 = player.x - sin(a) * .5, z1 = player.z - cos(a) * .5; him.hand = him.face = null; him.target = camera.position; him.be('wide', 9).want({ tip: 30 }, 9); ear('wingopen', { at: [x0, 2, z0], vol: 1.2, near: 7 }); ear('gasp', { vol: 1 });
    if (hypot(x1 - x0, z1 - z0) > 1.4) yield over(.46, k => { him.x = lerp(x0, x1, k); him.z = lerp(z0, z1, k); him.y = lerp(y0, 0, k) + 3.4 * sin(PI * k); him.yaw = atan2(x1 - x0, z1 - z0); }); him.y = 0; yield* KILLS.wings(o);
  }, on ? 'still' : 'post');
}

// ---------- what goes on, once a frame -----------------------------------------------------------------------------------------------------------
function tick(dt) {
  if (!tl) return; tl.update(dt); shears.update(); seam.update();
  if (now.must && !D.cutting && D.state === 'play') { now.slip = player.still ? max(0, now.slip - 2 * dt) : now.slip + dt; if (now.slip > .5 + .3 * min(4, mercy())) return ends(); }
  // Her arms: at the edge of the picture, or where the bar is, wherever she looks
  now.arm = D.cutting ? 0 : clamp(now.arm + (now.bar ? dt : -dt) / .45, 0, 1); if (now.arm) { const k = ease(now.arm), s = her.seat ??= { at: new T.Matrix4(), hands: WRIST, pose: 'bar' }; s.k = k; s.at.elements.forEach((_, i, a) => a[i] = lerp(camera.matrixWorld.elements[i], AT.elements[i], k)); } else her.seat = null;
  if (player.bar && player.from.k < 1) player.pitch *= exp(-9 * dt); // she looks straight ahead like the others
  // Her head goes to the thread as far as the bar lets it
  const on = now.teeth && D.doing === 'sleeves' && D.focus !== null && player.use; now.bite = clamp(now.bite + (on ? dt / .4 : -dt / .3), 0, 1); if (now.lean) { now.lean = min(1, now.lean + dt / .7); player.offset.copy(LEAN).multiplyScalar(ease(now.lean)).lerp(NEAR, ease(now.bite)); D.zoom = 14 * ease(now.lean); if (on || now.bite > .3) aims(CUFF, 9, dt); }
}
const air = () => { bed('birds', now.birds, { random: false, fade: now.birds ? .4 : .2 }); };

// ---------- what he does -------------------------------------------------------------------------------------------------------------------------
/** One of them: he stands before it, and a claw comes down on its head. It nods. */
function* counts(n, v = 2.9) {
  const p = POSTS[n], s = p.x < 0 ? 1 : -1, i = YARD + n; yield go(p.x + s * .84, p.z - .12, v, .12, true); start(function* () { yield face(p.x, p.z, 9); }()); tl.do('counts', { at: V(p.x + s * .04, HEAD, p.z) }); yield .62; start(function* () { yield over(.5, k => crows.crook(i, .20 * sin(PI * k) * (1 - k), 0)); }()); yield .06;
}
/** From one row to the other with one beat of his wings. */
function* over_(x, z, s, high) { const x0 = him.x, z0 = him.z, y0 = him.y; tl.stop(); him.be('wide', 8).want({ tip: 30, fold: 0 }, 7); ear('wing', { at: [x0, 2, z0], vol: 1, near: 6 }); yield over(s, k => { him.x = lerp(x0, x, k); him.z = lerp(z0, z, k); him.y = lerp(y0, 0, k) + high * sin(PI * k); him.yaw += around(atan2(x - x0, z - z0) - him.yaw) * .2; }); him.y = 0; him.be('stalk', 6); ear('step', { at: [x, 0, z], vol: 1, near: 5 }); }
/** She thinks he smells at her. Three small tugs at her left sleeve, and his wing is before it. */
function* sews() {
  const x0 = him.x, z0 = him.z, y0 = him.yaw; him.face = null; him.target = CUFF; him.be('lean', 4); him.want({ wrap: .62, wide: .35, fold: 0 }, 4); now.bar = true; D.fear = 1; ear('coat', { at: [x0, 1.6, z0], vol: 1 }); ear('hisbreath', { at: him.where('head'), vol: .8 });
  yield over(.6, k => { him.x = lerp(x0, P.x - .76, k * k); him.z = lerp(z0, P.z + .74, ease(k)); him.yaw = y0 + around(PI / 2 + .3 - y0) * ease(k); }); tl.do('sews on', { cuff: CUFF.clone().add(V(-.03, .02, .02)), n: 3, s: .8 }); him.want({ wrap: .62, wide: .35, fold: 0 }, 4); yield .5;
  for (let i = 0; i < 3; i++) { ear('thread', { at: CUFF, vol: .8, near: 2 }); ear('creak', { at: [P.x, 1, P.z], vol: .5, near: 3 }); player.jolt = .35; start(function* () { yield over(.4, k => { player.roll = -.03 * sin(PI * k); player.offset.z = .035 * sin(PI * k); }); }()); if (i === 1) ear('sniff', { at: him.where('head'), vol: .7 }); yield .8; }
  if (player.bar) player.tied = player.bar; now.sewn = true; tl.stop(); now.bar = false; him.want({ wrap: 0, wide: 0, fold: .8 }, 5); her.body.visible = true; her.stand(1); her.shades = true; her.body.position.set(P.x, HANG.lift, P.z); her.body.rotation.y = P.yaw;
}
/** Before the empty one. If she is on it, no claw comes down. If not, he knows where to look. */
function* eighth() {
  yield go(P.x - .92, P.z + .02, 2.9, .1, true); start(function* () { yield face(P.x, P.z, 9); }()); him.target = V(P.x, 1.7, P.z); now.hush = true;
  if (!hung()) {
    tl.do('counts', { at: V(P.x, HANG.bar + .1, P.z) }); yield 1; ear('claw', { at: [P.x, 1.8, P.z], vol: 1, near: 4 }); yield .5; tl.stop(); him.target = camera.position; ear('knuckle', { at: him.where('head'), vol: 1.2, near: 5 }); yield .7; now.must = null; hint(null);
    const a = atan2(him.x - player.x, him.z - player.z); if (away() > 1.4) yield* over_(player.x + sin(a), player.z + cos(a), clamp(away() / 14, .4, 1.2), 2.2); start(function* () { yield face(player.x, player.z, 9); }()); cut(carried({ ...BAR })); yield () => !D.cutting; him.at(P.x - .92, P.z, PI / 2).be('lean', 4); player.may = false; hint(null);
  } else {
    let held = true; tl.do('counts', { at: V(P.x + .06, camera.position.y + .34, P.z), wait: () => held }); yield 1; held = false; yield .14; tl.stop(); yield .25;
  }
  now.hush = false; yield* sews();
}
/** From the roof of the van, down one row, over the yard, up the other one. */
function* rounds() {
  him.be('stalk', 5); him.target = null; ear('springs', { at: [0, 1.2, 45], vol: .9, near: 6 }); const x0 = him.x, z0 = him.z; yield over(.5, k => { him.x = lerp(x0, -2.1, k); him.z = lerp(z0, 43.4, k); him.y = lerp(ROOF, 0, k * k) + .5 * sin(PI * k); }); him.y = 0; ear('heavy', { at: [him.x, .1, him.z], vol: 1, near: 6 });
  for (const n of [3, 2, 1, 0]) yield* counts(n); yield* over_(3.3, 26.4, .95, 2.4); yield* counts(4); yield* eighth(); him.be('stalk', 5); him.target = null; for (const n of [6, 7]) yield* counts(n); tl.stop();
}
/** Up and over her, and away behind the mill. */
function* leaves() {
  him.be('stand', 3); him.target = null; yield face(P.x + 9, P.z - 3, 2.4); ear('knuckle', { at: him.where('head'), vol: 1.2, near: 6 }); him.want({ cock: 16, crane: 10 }, 3); yield 1.1; him.be('wide', 6); ear('wingopen', { at: [him.x, 2, him.z], vol: 1.1, near: 7 }); crows.gust(.8); yield .5; const x0 = him.x, z0 = him.z; ear('wing', { at: [x0, 4, z0], vol: 1, near: 8 });
  start(function* () { yield .7; ear('wing', { at: [P.x, 7, P.z], vol: 1, near: 8 }); ear('rustle', { vol: .8 }); player.jolt = .2; }()); yield over(1.6, k => { him.x = lerp(x0, 7.5, k * k); him.z = lerp(z0, 17, k * k); him.y = 13 * k * (1.4 - .4 * k); him.yaw += around(PI - him.yaw) * .06; him.want({ tip: 40 * k }, 6); }); him.show(false); him.y = 0; crows.gust(.1); now.must = null;
}

// ---------- the scene ----------------------------------------------------------------------------------------------------------------------------
function* scene() {
  const late = again(9) && mercy() > 1; ahead(ninth); D.fearGoal = .2; now.birds = 1; player.extra += 5; /* he takes his time */
  if (late) { player.hang({ ...BAR }); lands(true); goal('among'); yield fade(0, .7); hint('still', 5); now.must = true; yield 1.4; }
  else {
    hands(false); player.offset.y = -1.25; ear('plank', { vol: .8 }); start(function* () { yield fade(0, .9); }()); yield .3; her.act('push'); yield over(1.5, k => { player.offset.y = -1.25 * (1 - ease(k)); }); player.offset.y = 0; say('morning'); goal('van'); hands(true); let t = 0; yield dt => (t += dt) > 15 || player.z > 24.5;
    // First his shadow, then he
    now.birds = 0; const a = V(30, .05, 24), b = V(-20, .05, 39); shade.visible = true; ear('wing', { at: [player.x + 3, 6, player.z], vol: 1.2, near: 6 }); start(function* () { yield over(1.1, k => { shade.position.lerpVectors(a, b, k); shade.material.uniforms.uBeat.value = sin(k * 9); }); shade.visible = false; }()); yield .75; lands(); goal('among'); yield 1.2; hint(player.bar ? null : 'hang', 3); let w = 0;
    yield dt => { w += dt; if (from(1.72, 45) < .9 || from(...VAN) < 2.4) { ends(); return false; } return hung() && w > .8 || w > 2.4 + .8 * min(3, mercy()) && !(from(...VAN) < 12 && player.speed > 1 && w < 8); }; /* whoever runs to the van gets as far as the door */ now.must = true; if (!player.still) hint('still', 4); yield .7;
  }
  yield* rounds(); yield* leaves();
  // Silence, one bird, and then all of them. He is gone, and that is true
  yield 1.5; ear('dawnbird', { at: [-5, 5, 22], vol: 1.2, near: 9 }); yield .5; now.birds = 1; D.fearGoal = 0; ui.rule(false); D.taught = false; goal('van'); hint('release', 99); player.may = true; let t = 0; yield dt => !player.still || (t += dt) > 10; hint(null);
  if (!player.still) { t = 0; yield dt => player.rock > .3 || (t += dt) > 1.2; hands(false); player.rock = 1; player.jolt = .7; ear('post', { at: [P.x, 1, P.z], vol: 1 }); ear('rope', { vol: 1 }); ear('thread', { at: CUFF, vol: 1 }); yield .35; goal(null); now.lean = .01; player.yawRange = 1.7; now.bar = seam.g.visible = true; yield dt => { aims(CUFF, 5, dt); return (t += dt) > 2.4; }; yield 1; goal('sleeves'); player.free = player.may = true; now.teeth = true; yield* threads(); }
  yield* finished();
}
/** He comes down on the van. at_once: he has sat there for a while. */
function lands(at_once) {
  him.at(at_once ? VAN[0] : 11, at_once ? VAN[1] : 33, atan2(P.x - VAN[0], P.z - VAN[1]), at_once ? ROOF : 9).be(at_once ? 'squat' : 'wide', 9, true).show(); him.shine = .6; him.target = V(-6, 1.7, 33); D.fear = 1; D.fearGoal = .7;
  start(function* () {
    if (!at_once) { yield over(.42, k => { him.x = lerp(11, VAN[0], k); him.z = lerp(33, VAN[1], k); him.y = lerp(9, ROOF, k * k); him.yaw = atan2(P.x - VAN[0], P.z - VAN[1]); }); him.be('squat', 9); ear('springs', { at: [0, 1.4, 45], vol: 1.3, near: 9 }); ear('sag', { at: [0, 1.4, 45], vol: 1.2, near: 9 }); ear('heavy', { at: [0, 2, 45], vol: 1.4, near: 9 }); player.jolt = .5; player.shake = .4; let v = -1.5, y = 0, t = 0; start(function* () { yield dt => { v += (-y * 110 - v * 6) * dt; y += v * dt; world.vanBody.position.y = y; if (him.y > 1) him.y = ROOF + y; return (t += dt) > 1.6; }; world.vanBody.position.y = 0; }()); yield .9; }
    him.be('stand', 3).want({ fold: .4, wide: .5 }, 3); yield .9; him.target = V(4.4, 1.7, 36); him.want({ fold: .9, wide: 0 }, 3);
  }());
}
/** Two of the three come out. While he hums he does not look up, and that is what the night has taught her. */
function* threads() {
  let n = 0, t = 0; const work = start(function* () { yield* use('sleeves', CUFF.toArray(), 1, 2.1, k => { seam.out = k / 3; }); n = 1; ear('thread', { at: CUFF, vol: 1 }); ear('exhale', { vol: .5 }); yield* use('sleeves', CUFF.toArray(), 1.1, 2.1, k => { seam.out = (1 + k) / 3; }); n = 2; ear('thread', { at: CUFF, vol: 1 }); yield* use('sleeves', CUFF.toArray(), 9, 2.1, k => { seam.out = 2 / 3 + k; }); /* the third one holds */ }()); yield dt => n > 0 || (t += dt) > 9; now.birds = 0; yield .3;
  // His shadow goes over her arm, he comes round the end of the bar, and then he looks at the cuff with her
  ear('hishum1', { at: [P.x + 1, 1.8, P.z + .2], vol: 1.2, near: 3, vary: 0 }); him.at(P.x + 1.5, P.z - .7, 0).be('stalk', 9, true).show(); him.shine = 0; him.calm = 1; him.target = CUFF; let u = 0; yield go(P.x + 1.05, P.z + 1.5, 1.7, .15, true); start(function* () { yield face(P.x, P.z, 4); }()); yield go(P.x + .06, P.z + 1.62, 1.5, .08, true);
  him.be('lean', 2.2).want({ bend: 46, tip: 8, crane: 24, nod: 10, cock: 8 }, 2.2); him.hand = { L: { to: V(P.x + .02, 1.875, P.z + .76), turn: him.palm(new T.Quaternion(), 'L', V(-.15, -.35, -1).normalize(), V(0, -1, .3).normalize()), k: 0 } }; const { L } = him.hand; yield over(.7, k => { L.k = ease(k); }); ear('claw', { at: CUFF, vol: 1.1 }); ear('gasp', { vol: .8 }); player.jolt = .5; D.fear = 1; stop(work); D.focus = D.doing = null; now.teeth = false; goal(null); yield .35;
  him.target = camera.position; him.want({ bend: 20, tip: 4, crane: 44, nod: -26, cock: -8, tilt: 0 }, 5); u = 0; yield dt => { aims(him.b.Head.getWorldPosition(V()), 6, dt); return (u += dt) > .9; };
}
/** The sack, the other sleeve, and the eighth stitch. */
function* finished() {
  hint(null); goal(null); hands(false); D.sacked = true; now.lean = D.zoom = 0; const { slip, sack, white, black } = eyes.u; if (!him.g.visible) { now.birds = 0; ear('hishum1', { at: [P.x + 1, 1.8, P.z], vol: 1.2, near: 3, vary: 0 }); yield 1.6; }
  const y0 = player.yaw, p0 = player.pitch, d = around(PI / 2 - y0), o = player.offset.clone(); D.fear = 1; ear('undercloth', { vol: 1.2 }); ear('gasp', { vol: .8 }); ear('cloth', { vol: 1.2 }); yield over(.16, k => { white.value = .95 * k; });
  him.hand = him.face = null; him.at(P.x + .84, P.z, -PI / 2).be('lean', 9, true).show(); tl.do('sacks', { eye: V(P.x + .1, HANG.eye, P.z) }); her.sack(1); slip.value.set(-.62, .5); sack.value = 1; now.bar = false; now.arm = 0; player.yawRange = .87;
  yield over(.55, k => { white.value = .95 * (1 - ease(k)); k = ease(min(1, k * 1.5)); player.yaw = y0 + d * k; player.pitch = p0 * (1 - k); player.offset.copy(o).multiplyScalar(1 - k); }); white.value = 0;
  const drift = (x, y, s) => { const a = slip.value.clone(); return over(s, k => { slip.value.set(lerp(a.x, x, ease(k)), lerp(a.y, y, ease(k))); }); };
  yield drift(-.30, .34, .4); ear('cloth', { vol: .8 }); player.jolt = .3; yield drift(.34, -.16, .45); ear('cloth', { vol: .8 }); player.jolt = .3; yield drift(0, 0, .5); tl.stop(); yield .5;
  // The right sleeve. She sees nothing of it but the yard
  him.at(P.x + .7, P.z - .8, -PI / 2 - .4).be('lean', 5, true); for (let i = 0; i < 3; i++) { hears('needle', [P.x, 1.7, P.z - .55]); ear('thread', { at: [P.x, 1.7, P.z - .55], vol: 1, near: 2 }); player.jolt = .4; start(function* () { yield over(.45, k => { player.roll = .035 * sin(PI * k); player.offset.z = -.035 * sin(PI * k); }); }()); yield .7; }
  // And the mouth. He stands beside her, only his arm is before her
  him.at(P.x - .34, P.z + 1.0, PI * .80).be('lean', 9, true); tl.do('last', { eye: V(P.x + .1, HANG.eye, P.z), yaw: PI / 2 }); start(function* () { yield .7; eyes.u.breath.value = 1; ear('undercloth', { vol: .8 }); }()); yield 2.4; tl.do('trims', { eye: V(P.x + .1, HANG.eye, P.z), yaw: PI / 2 }); yield .75; tl.stop();
  // For the first time he stands in the sun
  const x0 = him.x, z0 = him.z; him.be('stalk', 4); yield over(.9, k => { him.x = lerp(x0, P.x - .95, ease(k)); him.z = lerp(z0, P.z, k); }); him.target = camera.position; him.at(him.x, P.z, PI / 2); tl.do('admires', { eye: V(P.x + .1, HANG.eye, P.z) }); yield 3.3; tl.stop(); him.be('stalk', 4); him.target = camera.position; yield go(P.x - .92, P.z, 2, .06, true); now.n = 7; now.hush = false; tl.do('counts', { at: V(P.x + .05, HANG.eye + .24, P.z) }); let t = 0; yield dt => now.over || (t += dt) > 1.2;
  black.value = 1; him.show(false); D.fear = 0; yield .9; ninth.titled = true; yield* travel(ninth, 0);
}

export const eight = {
  needs: Shears.needs, scene, tick, air, now,
  build(w, c, assets) { world = w; crows = c; shade = shadow(); shears = new Shears(assets); seam = new Seam(true); seam.g.position.copy(CUFF); seam.g.rotation.set(0, PI, 0); seam.g.scale.setScalar(1.5); w.scene.add(shade, shears.g, seam.g); },
  /** Where he and his things are when it begins. */
  stage() {
    tl ??= new Tailor({ him, gear: { shears }, scene: world.scene }); tl.stop(); tl.on = hears; clears(); Object.assign(now, { must: null, slip: 0, n: 0, birds: 0, bite: 0, lean: 0, teeth: false, bar: false, arm: 0, hush: false, sewn: false, over: false }); seam.out = 0; seam.g.visible = shears.g.visible = shade.visible = false; her.shades = false;
    world.van(0); world.night = 0; world.dawn = 1; world.sun.copy(SUN); world.heat = HEAT; world.gloom = .42; world.parked = true; world.vanAt(0, 46); world.vanBody.position.y = 0; crows.gust(.1); crows.body(YARD + 5, false); her.carry = null; D.torch = D.dread = D.storm = D.stormGoal = 0; D.sacked = false;
  },
  /** All eight of them against the sun, and his claw is on the last one. */
  grave() {
    eight.stage(); player.tied = player.bar = null; player.rest = false; her.alive(0); her.stand(1); her.sack(1); her.shades = true; her.body.visible = true; her.body.position.set(P.x, HANG.lift, P.z); D.showHer = { x: P.x, z: P.z, yaw: P.yaw }; eyes.u.sack.value = 0;
    him.at(P.x + .06, P.z + .86, -PI / 2).be('stand', 5, true).show(); him.shine = .3; him.calm = 1; him.target = V(P.x, 1.9, P.z); him.hand = { L: { to: V(P.x - .04, 2.13, P.z + .24), turn: him.palm(new T.Quaternion(), 'L', V(-.1, -.25, -1).normalize(), V(0, -1, .2).normalize()), k: 1 } }; world.heat = 5; const a = V(-1.5, 1.05, 32.75), b = V(-.7, 1.2, 32.6), at = V(4.5, 2.05, 33.75); player.x = 1; player.z = 32; player.cine = { pos: a.clone(), look: at, fov: 42 };
    start(function* () { yield over(14, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }()); start(function* () { yield 1.6; him.target = camera.position; him.shine = 1; him.want({ cock: 14 }, 3); ear('rasp', { at: [him.x, 2, him.z], vol: .8 }); }());
  },
  leave() { if (!tl) return; tl.stop(); clears(); seam.g.visible = shears.g.visible = shade.visible = false; her.shades = false; player.tied = null; world.vanBody.position.y = 0; bed('birds', 0); },
  find: (x, z, r) => hypot(P.x - x, P.z - z) <= r ? { ...BAR, d: 0 } : null,
};
