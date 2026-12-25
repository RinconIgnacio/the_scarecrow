import * as T from 'three';
import { Cargo } from './cargo.js';
import { D, V, ahead, around, away, bed, before, both, camera, clamp, cut, ear, ease, eyes, face, fade, flash, fresh, from, go, goal, hands, her, him, hint, lerp, mercy, over, player, push, say, send, sound, start, stepTo, stop, tells, travel, turnTo, use } from './director.js';
import { kill } from './kill.js';
import { HEAT, PI, SUN, air, card, soft, spark } from './kit.js';
import { HANG, POSTS, STANDS, HOOKS } from './layout.js';
import { makeMap } from './map.js';
import { mill } from './mill.js';
import { Follower, Sentry } from './pair.js';
import { Teo } from './teo.js';
import { cross } from './kept.js';
import { ui } from './ui.js';
import { van } from './van.js';

// The ninth. She hangs on her post in the yard, the next driver brings the next box, and after a whole night of holding still she has to move.
const { hypot, sin, cos, atan2 } = Math, C = new T.Color(), HER = POSTS[5], YARD = HOOKS + STANDS.length, DIG = [.9, 34.7]; // her post, the first body in the yard, and the hole they dug for the next one
/** Where things are. At the van's front lamp he stands with his back to the yard, behind it the two of them stand and look in. */
const AT = { door: [-2.6, 22.1], teo: [3.16, 30.35], him: [1.9, 29.2], over: [2.62, 29.72], round: [3.3, 29.75], leans: [3.25, 29.95], nears: [3.8, 30.62], lamp: [.22, 43.1], back: [.95, 50.35], mate: [-.95, 50.3], van: [0, 46] };
const DUG = PI / 2 + .5, LAMP = V(.78, 1.12, 43.74), OVER = V(.68, 1.25, 43.625), /* his palm on it */ WHITE = 0xffe2b4, ORANGE = 0xff7a1c, HAND = V(), BOX = V(), M = new T.Matrix4(), Q = new T.Quaternion(), gaze = V();
const LOOKS = atan2(HER.x - AT.teo[0], HER.z - AT.teo[1]), SIDE = PI / 2 - .62; // he looks at her, and she past him at the door of the mill
/** What goes on by itself. hazard: the four orange lamps blink. on: how bright they are just now. hand: his claw lies over one of them. teo: where he is. engine, quiet: what one hears */
const now = {};
let world, crows, cargo, teo, glare, he = null, eyes_ = null;

export const map = makeMap({ ROOM: { yard: { x0: -13, x1: 13, z0: 21.3, z1: 56, h: 99 } }, BOXES: { van: [0, 46, 2.1, 4.9, 2.4] }, POSTS: [...POSTS, { x: DIG[0], z: DIG[1], yaw: PI / 2 + .5 }] });
for (const [k, x, z] of [['post', 3.2, 31.5], ['east', 2.7, 42.5], ['eastS', 2.7, 49.8], ['back', 0, 50.3], ['westS', -2.7, 49.8], ['west', -2.7, 42.5], ['front', 0, 41.6]]) map.node(k, x, z); for (const [a, b] of [['post', 'east'], ['east', 'eastS'], ['eastS', 'back'], ['back', 'westS'], ['westS', 'west'], ['west', 'front'], ['front', 'east'], ['front', 'post']]) map.way(a, b);

function stage(n) {
  D.chapter = n; const day = n < 1, up = n < 2; Object.assign(D, { torch: 0, storm: 0, stormGoal: 0, sacked: false, taught: true, dread: day ? 0 : .3, watch: null, glow: 0, lamp: null }); ui.rule(n > 0); van.out(); scene(teo.g); scene(cargo.g); crows.gust(0); crows.him(false); crows.body(YARD + 5, false); crows.body(YARD + 7, true);
  world.power(0); world.office(0); world.van(0); world.level.torch = 0; world.gloom = .42; world.dawn = +day; world.night = +!day; world.sun.copy(SUN); world.heat = HEAT; world.parked = day; world.vanAt(...AT.van); mill.door('front', n > 0 ? 1 : 0); mill.props.box('counter'); /* where she put it down */
  Object.assign(now, { hazard: !day, clock: 0, on: 0, lit: false, hand: 0, hands: 0, engine: 0, quiet: +!day, swing: [0, 0], turn: [0, 0], sits: false, teo: { x: AT.teo[0], z: AT.teo[1], yaw: LOOKS }, tug: 0, shade: 0 }); he = eyes_ = null; dig(n > 0);
  cargo.g.position.set(AT.van[0], 0, AT.van[1]); cargo.g.rotation.y = PI; cargo.g.visible = !day; for (const i of [0, 1]) cargo.rear(i, n > 0 && n < 4 ? 1 : 0); cargo.door(0); cargo.bulb(n > 0 ? .7 : 0); cargo.sink(0); cargo.heads(0); cargo.held = 0; cargo.swing[0] = cargo.swing[1] = 0; if (van.cab) Object.assign(van.cab, { coats: n > 3 ? 2 : 1, wakes: 0, eyes: 0, turns: 0, holds: 0, leans: 0, belt: 0 });
  teo.g.visible = !day; teo.sleeve.visible = false; teo.hand = null; teo.look(null); teo.torch = 0; teo.fear = n > 1 ? .8 : 0; teo.shakes = n > 1 ? .5 : 0; teo.be(n < 2 ? 'carry' : n < 3 ? 'stand' : 'stiff', 5, true); teo.box = n === 1; glare.uBig.value = 0; her.sack(up ? 1 : 0); her.alive(1); her.shades = true; her.body.visible = true; her.carry = null; her.seat = null;
  if (up) { player.tie({ ...HER, n: -1 }); player.may = false; if (n) player.yaw = SIDE; her.stand(1); her.body.position.set(HER.x, HANG.lift, HER.z); her.body.rotation.y = HER.yaw; } else her.stand(0); eyes.u.sack.value = up ? .95 : 0;
  if (n === 1) him.at(...AT.door, .62).be('stand', 5, true).show(); if (n === 2) lamps(true); if (n === 3) lamps(true);
}
/** A torch that shines in her eyes. */
function dazzle(to) {
  const o = new T.Mesh(card(1), spark('uniform vec3 uAt; uniform float uBig; varying vec2 v; void main() { v = uv * 2. - 1.; vec4 p = viewMatrix * vec4(uAt, 1.); p.xy += v * uBig; p.z += .1; gl_Position = projectionMatrix * p; }',
    `uniform float uNear; varying vec2 v; void main() { float r = length(v), a = atan(v.y, v.x), rays = .75 + .25 * sin(a * 9. + 1.) * sin(a * 14.); gl_FragColor = vec4(vec3(1., .90, .70) * uNear * smoothstep(1., .3, r) * (5. * exp(-r * r * 420.) + .75 * exp(-r * 9.) * rays + .10 * exp(-r * 2.6)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, { uAt: { value: V() }, uBig: { value: 0 }, uNear: { value: 0 } }));
  o.frustumCulled = false; o.renderOrder = 1; to.add(o); return o.material.uniforms;
}
/** Out of the van and into the yard again, or the other way round. */
const scene = o => { if (o.parent !== world.scene) { world.scene.add(o); o.position.y = 0; o.rotation.set(0, 0, 0); } };
/** He stands at the van's lamp as if he had never been anywhere else. */
const BENT = { bend: 30, crane: 26, nod: 4, cock: 12, look: 18, cR: .32, sR: .75 }, toLamp = rate => face(LAMP.x + .4, LAMP.z + 5.3, rate);
function lamps(at_once) { him.at(at_once ? AT.lamp[0] : him.x, at_once ? AT.lamp[1] : him.z, at_once ? .16 : him.yaw).be('lean', at_once ? 9 : 4, at_once).show(); him.want(BENT, 4); him.target = null; him.shine = .5; him.hand = { R: { to: HAND.copy(OVER), k: at_once ? 1 : 0, turn: him.palm(new T.Quaternion(), 'R', V(.55, -.7, .4).normalize(), V(.1, -.15, 1).normalize()) } }; now.hands = 1; }

// ---------- what goes on, once a frame -----------------------------------------------------------------------------------------------------
function tick(dt) {
  if (D.chapter === 4) player.pitch = Math.max(player.pitch, -.5); /* any lower and she sees where her own sleeve ends */ now.clock += dt; const on = now.hazard && now.clock % 1.1 < .55; if (on !== now.lit) { now.lit = on; if (now.hazard) ear(on ? 'hazard0' : 'hazard1', { at: [0, 1.1, 44.4], vol: van.seated ? .8 : .7, near: 5 }); } now.on += (+on - now.on) * (1 - Math.exp(-(on ? 26 : 15) * dt)); cargo.hazard(now.on); cargo.lamps.forEach((p, i) => world.blinks[i].copy(p));
  // His claw over the lamp: over it, away, over it. It is the one thing out here that moves for him
  if (him.hand?.R && now.hands) { const w = clamp(.5 + .75 * sin(now.clock * 1.9), 0, 1), k = him.hand.R; k.k += ((now.hands > .5 ? 1 : 0) - k.k) * (1 - Math.exp(-3 * dt)); HAND.copy(OVER).add(gaze.set(-.16 * w, .06 * w, -.1 * w)); now.hand = k.k * (1 - w); } else now.hand *= Math.exp(-6 * dt);
  world.blink = now.on * (1 - .45 * now.hand); if (now.shade) D.lamp = Object.assign(now.beam ??= { pos: V(), to: V() }, { color: ORANGE, wide: 1.12, k: now.on * .62 * now.shade }); if (now.shade) { now.beam.pos.copy(LAMP).add(gaze.set(0, 0, .16)); /* a little way in, so that his fingers throw a shadow */ now.beam.to.set(LAMP.x + 1.6, 1.4, LAMP.z - 14); }
  // Behind the van the bulb inside throws everybody's shadow at her
  if (D.chapter === 3) { const l = now.room ??= { pos: V(), to: V(0, .3, 54), color: 0xffa04a, wide: 1.15, k: 0 }; l.pos.copy(cargo.light); l.k = .34 * cargo.u.uGlow.value; D.lamp = l; }
  // Whatever hangs in the van swings, and stops when somebody holds it
  const [a, b] = now.swing, w = now.turn; w[0] += (-a * 9.5 - w[0] * .22) * dt; w[1] += (-b * 9.5 - w[1] * .3) * dt; now.swing[0] += w[0] * dt; now.swing[1] += w[1] * dt; cargo.swing[0] = now.swing[0]; cargo.swing[1] = now.swing[1]; if (Math.sign(a) !== Math.sign(now.swing[0]) && Math.abs(w[0]) > .5 && cargo.held < .5) ear('rope', { at: [.4, 1.9, 46.7], vol: clamp(Math.abs(w[0]) * .3, 0, .8), near: 3 });
  if (he) { he.step(dt, player); Object.assign(now.teo, { x: he.x, z: he.z, yaw: he.yaw }); const m = he.stiff ? 'stiff' : 'led'; if (teo.mode !== m) teo.be(m, he.stiff ? 11 : 5); if (!he.stiff) { const s = sin(player.facing), c = cos(player.facing); (teo.hand ??= { R: { to: BOX, k: 0 } }).R.k = clamp((teo.hand.R.k ?? 0) + dt * 3, 0, 1); BOX.set(player.x + c * .22 - s * .16, .98, player.z - s * .22 - c * .16); } else if (teo.hand) teo.hand.R.k = Math.max(0, teo.hand.R.k - dt * 5); if (he.moves > .3 && (now.tug += dt * 2.2) > 1) { now.tug = 0; const { vel } = her.hands[0], k = (.8 + .3 * sin(now.clock * 4)) * (1 + 2.6 * her.h); vel.x += .3 * k; vel.y -= .6 * k; vel.z -= .9 * k; } /* every step he takes she feels in her own hand, the last ones when she stands already. Then he is straw */ }
  if (teo.g.visible && !now.sits) teo.at(now.teo.x, now.teo.z, now.teo.yaw); teo.update(dt); cargo.update(dt); if (now.torch) { teo.lens.updateWorldMatrix(true, false); const l = now.light ??= { pos: V(), to: V(), color: WHITE, wide: .6, k: 0 }; l.pos.setFromMatrixPosition(teo.lens.matrixWorld); l.to.copy(gaze.set(0, 0, -6).applyMatrix4(teo.lens.matrixWorld)); l.k = now.torch * .55; D.lamp = l; glare.uAt.value.copy(l.pos); gaze.sub(l.pos).normalize(); const f = clamp((gaze.dot(BOX.copy(camera.position).sub(l.pos).normalize()) - .8) * 5, 0, 1); glare.uBig.value = 1.1 * f * now.torch; glare.uNear.value = f; } else glare.uBig.value = 0;
  if (D.chapter === 1 || D.chapter === 3) player.air = Math.max(player.air, .16); // whoever does what the screen says must not choke on it
  if (D.chapter < 2 && player.tied) { eyes.u.sack.value += ((player.still ? .96 : .88) - eyes.u.sack.value) * (1 - Math.exp(-5 * dt)); if (player.rock > .5 && D.time > (now.creak ?? 0)) { now.creak = D.time + .34; ear('rope', { vol: .9 }); ear('creak', { vol: .5, rate: .8 }); } }
}

// ---------- Teo -----------------------------------------------------------------------------------------------------------------------------
/** He walks from point to point. */
const strolls = (pts, v = 1.2) => { let i = 0; return dt => { const o = now.teo, [x, z] = pts[i], dx = x - o.x, dz = z - o.z, d = hypot(dx, dz), off = around(atan2(dx, dz) - o.yaw), k = Math.min(d, v * dt * clamp(1.3 - Math.abs(off), 0, 1) * (i === pts.length - 1 ? clamp(d * 2.5, .3, 1) : 1)); o.yaw += clamp(off, -4 * dt, 4 * dt); if (d > 1e-4) { o.x += dx / d * k; o.z += dz / d * k; } if (d - k < .05) i++; return i >= pts.length; }; };
const turns = (yaw, rate = 3) => dt => { const off = around(yaw - now.teo.yaw); now.teo.yaw += clamp(off, -rate * dt, rate * dt); return Math.abs(off) < .05; };
/** Her head turns there by itself, but she can still look elsewhere. */
const eyesTo = (yaw, s, pull = 2.6) => over(s, (k, dt) => { player.yaw += around((yaw.call ? yaw() : yaw) - player.yaw) * (1 - Math.exp(-pull * dt * sin(k * PI))); player.pitch *= Math.exp(-1.5 * dt); });
/** Goes on beside the story. */
const also = w => start(function* () { yield w; }());
const her_ = () => gaze.set(player.x, camera.position.y, player.z);

// ---------- 0. One more day -------------------------------------------------------------------------------------------------------------------
function* wakes() {
  hands(false); player.free = true; yield .9; ear('exhale', { vol: .7 }); yield fade(0, 1.6); if (place.titled) { place.titled = false; ui.card(true); yield 3.6; ui.card(false); yield .6; } /* as if that was all */
  // It goes by in eight seconds. Every time she opens her eyes the place beside her has come one step further
  start(function* () { yield 4.2; ear('speaker', { vol: .7 }); yield .35; say('teo'); }()); /* the radio on the next driver's belt, while it gets dark */ const blinks = [.30, .56, .8], away_ = atan2(DIG[0] - HER.x, DIG[1] - HER.z), beside = r => [DIG[0] - sin(away_) * r, DIG[1] - cos(away_) * r]; let step = 0; also(eyesTo(PI / 2 + .42, 3.4)); yield over(7.5, (k, dt) => {
    if (k >= blinks[step] && ++step) { D.fearGoal = [0, .35, .6, .2][step]; if (step === 1) start(digs(...beside(.95), away_)); if (step === 2) { dig(true); him.at(...beside(.24), away_ + PI).be('crow', 9, true); him.hand = null; him.target = camera.position; him.shine = 0; him.want({ watch: 1, nod: -4, cock: 13 }, 1.4); ear('post', { at: [DIG[0], .6, DIG[1]], vol: 1.1, near: 5 }); } if (step === 3) { him.show(false); ear('rope', { at: [DIG[0], 2, DIG[1]], vol: .8, near: 4 }); } }
    air.uTime.value += dt * 30; const a = k * PI, h = sin(a); world.sun.set(cos(a) * .95, .085 + .82 * h, -.285 + .55 * h).normalize(); world.heat = lerp(HEAT, 7.5, h); if (world.night < .5) world.boltLight.color.set(0xffa45c).lerp(C.set(0xfff2dc), h); world.dawn = 1 - soft(k, .82, .97); world.night = soft(k, .88, 1); if (world.sunny) world.strike(false);
    const near = Math.min(...blinks.map(b => Math.abs(k - b))); eyes.u.black.value = clamp(1.25 - near * 60, 0, 1); if (k > .3) world.parked = false; });
  world.dawn = 0; world.night = 1; eyes.u.black.value = 0; world.strike(false); ui.rule(true); yield .6; yield* drives(); yield* brings(); yield* rocks();
}
/** By daylight, with his back to her: a hole for the next one. */
function* digs(x, z, yaw) {
  him.at(x, z, yaw).be('crawl', 9, true).show(); him.shine = 0; him.target = V(DIG[0], .1, DIG[1]); const h = him.hand = { L: { to: V(), k: 1 }, R: { to: V(), k: 1 } }, s = sin(yaw), c = cos(yaw); let t = 0, was = 0; const mine = h; yield dt => { t += dt; for (const [S, o] of [['L', 0], ['R', PI]]) { const a = sin(t * 7.5 + o), side = S === 'L' ? .17 : -.17; h[S].to.set(DIG[0] - s * (.12 + .16 * a) + c * side, .12 + .13 * Math.max(0, -a), DIG[1] - c * (.12 + .16 * a) - s * side); } const n = Math.floor(t * 7.5 / PI); if (n > was) { was = n; ear('grit', { at: [DIG[0], .1, DIG[1]], vol: .9, near: 5 }); } return him.hand !== mine; };
}
/** Her own van, and somebody else in it. */
function* drives() {
  cargo.g.visible = true; cargo.heads(1); world.van(1); now.engine = 1; also(eyesTo(PI / 2 + .85, 3)); yield over(4, k => { const z = 46 + 36 * (1 - k) ** 2; cargo.g.position.z = z; world.vanAt(0, z); cargo.wheels(96 - z); now.at = z; }); ear('sag', { at: [0, .5, 46], vol: .8, near: 4 }); yield .7; now.engine = 0; ear('cooling', { at: [0, 1, 44], vol: .7, near: 4 }); world.van(0); cargo.heads(0); now.hazard = true; now.clock = 0; say('myvan'); yield 1.4;
}
function* brings() {
  // Somebody gets out. She blinks, and he is on his way to her with the box
  const o = now.teo; Object.assign(o, { x: -1.75, z: 44.6, yaw: -PI / 2 }); teo.be('stand', 5, true); teo.box = false; ear('vandoor0', { at: [-1.1, 1.2, 44.7], vol: 1, near: 4 }); yield over(.5, k => cargo.door(k)); teo.g.visible = true; yield .9;
  yield over(.14, k => { eyes.u.black.value = k; }); ear('vandoor1', { at: [-1.1, 1.2, 44.7], vol: 1, near: 4 }); cargo.door(0); Object.assign(o, { x: 2.7, z: 36.6, yaw: PI }); teo.be('carry', 5, true); teo.box = true; cargo.rear(0, 1); cargo.rear(1, 1); cargo.bulb(.7); yield .5; yield over(.2, k => { eyes.u.black.value = 1 - k; });
  start(function* () { yield .3; say('dresses'); for (const [i, s] of [[6, 1.3], [1, 1.2]]) { const p = POSTS[i]; teo.look(gaze.set(p.x, 1.7, p.z)); yield s; } teo.look(null); }()); start(function* () { yield eyesTo(() => player.yawTo(now.teo.x, now.teo.z), 3, 2.4); yield eyesTo(SIDE, 2.2, 3); }());
  // He stops before the one that wears his jacket. Behind his back, one orange after the other: shut, open, and somebody stands in it
  start(function* () { yield strolls([[3, 31.4], AT.teo], 1.5); yield turns(LOOKS, 4); teo.look(her_()); }()); yield 3.2; const dark = () => !now.lit && now.on < .08, light = () => now.lit; yield light; yield dark; now.quiet = 1; mill.door('front', 1); ear('hinge', { at: [-2.6, 1.2, 21.2], vol: .9, near: 6 }); yield light; yield dark; him.at(...AT.door, .62).be('stand', 5, true).show(); him.shine = 1; him.target = teo.where('chest').clone(); ear('chime', { at: [him.x, 1.4, him.z], vol: 1, near: 7 }); D.fear = .8; yield light; yield .3;
}

// ---------- 1. Now move ---------------------------------------------------------------------------------------------------------------------
/** What he thinks it is when the post creaks: nothing but the wind. The third time he looks. */
const WIND = [() => { teo.look(her_()); say('jacket'); }, () => { teo.look(gaze.set(DIG[0], 1.8, DIG[1])); say('hole'); }, () => { start(comes()); }];
function* rocks() {
  D.chapter = 1; ui.rule(true); if (fresh(1)) { him.shine = 1; yield fade(0, .9); } player.may = true; player.rest = true; teo.look(her_()); also(eyesTo(SIDE, 2)); goal('rock'); hint('rock', 7); D.fearGoal = .7;
  // Every time she rocks the post Teo has an answer. And somebody behind his back has seen it: he walks in the dark, and in the orange light he stands there, nearer
  let n = 0, idle = 0, was = player.knocks, told = was, rest = 0, near = 0; const late = 8 + mercy(); him.be('stalk', 3);
  const creeps = start(function* () { yield dt => { const x = lerp(AT.door[0], AT.him[0], near), z = lerp(AT.door[1], AT.him[1], near), d = hypot(x - him.x, z - him.z); him.target = teo.where('head'); if (d > .05 && now.on < .25) { const v = Math.min(d, 5.4 * dt), a = atan2(x - him.x, z - him.z); him.x += sin(a) * v; him.z += cos(a) * v; him.yaw += around(a - him.yaw) * (1 - Math.exp(-9 * dt)); } return false; }; }());
  yield dt => {
    player.spent = true; /* any key: the one for holding still too */ idle += dt; rest -= dt; if (player.knocks > was) { was = player.knocks; idle = 0; hint(null); player.jolt = Math.max(player.jolt, .3); } if (was > told && rest < 0) { told = was; rest = 2.1; start(function* (f) { yield .3; f(); }(WIND[n++])); }
    if (idle > 2.6 && ui.sign !== 'rock') hint('rock', 7); near = Math.max(near, n / 3, .9 * idle / late); /* and if nobody warns Teo he comes for him all the same */ D.fearGoal = .6 + .4 * near; return n === WIND.length || idle > late; };
  hint(null); if (n < WIND.length) { goal(null); stop(creeps); return yield* takes(); }
  yield () => now.here; stop(creeps); yield* sees();
}
/** He puts the box down, takes his torch and comes back to look. */
function* comes() { yield .5; teo.box = false; ear('box', { at: [now.teo.x, .3, now.teo.z], vol: .8, near: 4 }); teo.be('light', 5); teo.torch = 1; now.torch = 1; ear('latch', { at: [now.teo.x, 1, now.teo.z], vol: .7, rate: 1.4, near: 3 }); teo.look(her_()); say('hello'); yield strolls([[3.22, 30.6]], 1.25); yield turns(atan2(HER.x - now.teo.x, HER.z - now.teo.z), 4); now.here = true; }
/** Nobody warned him. */
function* takes() {
  hands(false); player.free = true; him.be('hunt', 6); ear('growl', { at: [him.x, 1.9, him.z], vol: 1, near: 6 }); const o = now.teo; yield both(go(o.x, o.z, 6.5, .9, true), turns(atan2(him.x - o.x, him.z - o.z), 6)); ear('shriek', { at: [him.x, 1.9, him.z], vol: 1, near: 5 }); now.hazard = false; yield () => now.on < .05; teo.g.visible = false; teo.torch = now.torch = 0; ear('stab', { at: [o.x, 1, o.z], vol: 1.2, near: 5 }); yield 1.5; now.hazard = true; now.clock = 0; him.at(o.x, o.z, atan2(HER.x - o.x, HER.z - o.z)).be('stand', 4, true); him.target = camera.position; him.shine = 1; yield .9; him.be('hunt', 6); yield go(HER.x - 1.1, HER.z, 7, .1, true); her.body.visible = false; player.tied = null; kill(undefined, 'mute'); yield () => false;
}
/** The light in her eyes. She blinks, and he sees it. */
function* sees() {
  teo.look(camera.position); also(eyesTo(SIDE, 2.4)); yield .8; yield over(.09, k => { eyes.u.black.value = k; }); him.at(...AT.over, atan2(now.teo.x - AT.over[0], now.teo.z - AT.over[1])).be('stand', 5, true).show(); him.target = teo.where('head'); him.shine = 0; yield over(.1, k => { eyes.u.black.value = 1 - k; }); yield .4; teo.blink(); say('alive'); yield 1.5;
  // A hat behind his shoulder
  D.fear = D.fearGoal = 1; him.shine = 1; ear('knuckle', { at: him.where('head'), vol: 1.3, near: 5 }); ear('hiss', { at: him.where('head'), vol: .8, near: 4 }); teo.fear = 1; teo.look(null); goal('stay'); tells('still', .4, 3); player.rest = false; let t = 0; yield dt => (t += dt) > 2.3 + mercy() * .3 || player.still && player.hold;
  if (!player.still) return yield* caught('key'); teo.be('stiff', 9); start(function* () { yield over(.5, k => { now.torch = 1 - .6 * k; }); }()); yield* smells();
}
/** Whoever moves before his face now is the next one. Behind his back she may breathe. */
function* watched(slip = .2) { let bad = 0; yield dt => { const faces = away() < 1.3 || Math.abs(around(atan2(player.x - him.x, player.z - him.z) - him.yaw)) < 1.75; bad = faces && (!player.still || player.moves > .65) ? bad + dt : Math.max(0, bad - dt); return bad > slip + Math.min(.36, mercy() * .12); }; cut(caught(player.gasp || player.air < .2 ? 'air' : 'key')); }
function* caught(why) { her.body.visible = false; if (player.tied) player.x = player.bar.x -= .5; /* he tears her off the post: from there her own crossbar would lie across his face */ player.tied = null; teo.torch = now.torch = 0; now.shade = 0; D.lamp = null; teo.sleeve.visible = false; he = null; kill(undefined, why); start(function* () { yield .14; teo.g.visible = false; }()); yield () => false; }
/** Over the driver's shoulder his face comes down beside the driver's face, where she sees the two of them. Then he comes round and smells her. */
function* smells() {
  const eye = start(watched()), h = teo.where('head').clone(), nose = V(h.x + .07, h.y + .04, h.z - .20); also(eyesTo(SIDE - .1, 2)); also(face(h.x, h.z, 4)); him.be('lean', 4); him.target = h; him.face = { to: nose, k: 0 }; ear('creak', { at: him.where('head'), vol: .8 }); D.glow = 1.2; const light = world.face.position.set(h.x + .45, 1.35, h.z + .15);
  yield over(1, k => { him.face.k = ease(k); }); ear('sniff', { at: nose, vol: 1.1 }); him.want({ cock: 20 }, 4); yield 1.3; ear('rasp', { at: nose, vol: .7 }); yield .4;
  him.target = camera.position; ear('creak', { at: him.where('head'), vol: .7 }); yield .6; also(face(player.x, player.z, 2)); him.face.k = 1.6; D.glow = .7; const a = nose.clone(), [x, z] = AT.leans, l = light.clone(), near = V(lerp(h.x, player.x, .5) + .1, 1.35, lerp(h.z, player.z, .5) + .1); yield over(1.8, k => { const e = ease(k), u = 1 - e; nose.lerpVectors(a, before(.36), ease(clamp(k * 1.12 - .12, 0, 1))); light.lerpVectors(l, near, e); him.x = u * u * AT.over[0] + 2 * u * e * AT.round[0] + e * e * AT.nears[0]; him.z = u * u * AT.over[1] + 2 * u * e * AT.round[1] + e * e * AT.nears[1]; }); him.want({ cock: -16, jaw: .15 }, 4); ear('sniff', { at: nose, vol: 1.2 }); yield 1.7; ear('hiss', { at: nose, vol: .7 }); yield .7;
  // One thing in this yard never holds still
  yield () => now.lit; ear('brim', { at: nose, vol: 1 }); him.want({ cock: 0, jaw: 0 }, 7); D.glow = 0; a.copy(nose); yield over(.55, k => { nose.lerpVectors(a, before(.85), ease(k)); him.x = lerp(AT.nears[0], x, ease(k)); him.z = lerp(AT.nears[1], z, ease(k)); }); /* first out of her face and only then round: otherwise the brim goes through her eyes */ him.target = LAMP.clone(); yield .5; him.face = null; him.be('stalk', 4); send(plays()); also(eyesTo(PI / 2 + .87, 2.5)); yield () => away() > 4; stop(eye); goal('free'); if (player.hold) hint('breathe', 3); D.fearGoal = .5; yield () => away() > 7; yield* frees();
}
/** He goes to the van's lamp and lays his hand over it. */
function* plays() { yield go(2.5, 38, 1.9, .3, true); yield go(...AT.lamp, 1.9, .06, true); yield toLamp(4); lamps(false); }
/** Teo cuts her down. */
function* frees() {
  hands(false); player.free = true; teo.fear = .8; teo.shakes = .6; teo.be('stand', 5); teo.look(her_()); yield .9; also(eyesTo(SIDE - .1, 1.5)); say('quiet'); yield both(strolls([[3.62, 31.2]], .8)); yield turns(PI / 2, 4); teo.torch = now.torch = 0; teo.be('cut', 6); for (const s of [0, 1]) { ear('cut', { vol: .9 }); yield 1.35; ear('ropefall', { vol: .9 }); player.jolt = .7; if (!s) yield .3; }
  // Her knees do not hold
  player.tied = player.bar = null; player.still = player.rest = false; player.yawAt = null; player.yawRange = PI; her.stand(0); her.sack(0); her.act('cloth'); ear('cloth', { vol: 1 }); const x = HER.x - .72, z = HER.z + .1, x0 = player.x, z0 = player.z; start(function* () { yield 1.15; yield over(.35, k => { eyes.u.sack.value = .9 * (1 - k); }); }()); yield over(.55, k => { const e = k * k; player.x = lerp(x0, x, e); player.z = lerp(z0, z, e); player.eye = lerp(1.62, .82, e); player.pitch = lerp(player.pitch, -.5, e); }); ear('thud', { vol: .5 }); player.jolt = 1; teo.be('stand', 5); also(strolls([[3.05, 30.7]], 1)); yield 1.1; yield over(1.1, k => { player.eye = lerp(.82, 1.62, ease(k)); player.pitch = lerp(-.5, 0, ease(k)); }); yield* leads();
}

// ---------- 2. Hand in hand past him ----------------------------------------------------------------------------------------------------------
function* leads() {
  D.chapter = 2; if (fresh(2)) yield fade(0, .9); hands(true); her.stand(0); eyes.u.sack.value = 0; teo.look(her_()); also(turns(atan2(player.x - now.teo.x, player.z - now.teo.z), 4)); goal('hand'); say('letgo'); const h = teo.where('handR'); place.spot.hand = [h.x, h.y, h.z]; yield* use('hand', place.spot.hand, .25, 2.2, k => her.reach(teo.where('handR'), Math.min(1, k * 2.4))); her.reach(null, 0); ear('cloth', { vol: .5 });
  goal('lead'); hint('neck', 6); player.most = 1.32; he = new Follower(1).put(now.teo.x, now.teo.z, player); teo.sleeve.visible = true; if (!him.g.visible || hypot(him.x - AT.lamp[0], him.z - AT.lamp[1]) > .6) { send(null); lamps(true); } now.shade = 1; D.fearGoal = .6;
  eyes_ = new Sentry({ first: 3.4, warn: 1.8 + Math.min(.6, mercy() * .15), slip: .22 + Math.min(.36, mercy() * .12), looks: 2.1 - Math.min(.9, mercy() * .15) }); const watch = start(function* () { for (; ;) yield* turnsRound(); }()); yield () => from(...AT.back) < 1.5 && player.z > 48.9; stop(watch); player.most = 9; yield* shoves();
}
/** At the lamp she passes him at arm's length, and he stands beside the picture. As soon as she holds still her eyes go to him, and afterwards back to where she was going. */
function* glance() {
  yield () => player.still || eyes_.state !== 'warn'; const to = () => player.yawTo(him.x, him.z), was = player.yaw; if (!player.still || away() > 6 || !place.map.clear(him.x, him.z, player.x, player.z) || Math.abs(around(to() - was)) < .5) return; yield eyesTo(to, 1.1, 6); yield () => eyes_.state === 'busy'; yield eyesTo(was, .8, 7);
}
/** Busy, a crack of his neck, and then he looks round. */
function* turnsRound() {
  let e = null; yield dt => { const sees = o => place.map.clear(him.x, him.z, o.x, o.z), a = sees(player), b = he && sees(he); /* not through the van, and behind it nobody has to hold still for nothing */ if (a || b || eyes_.state !== 'busy') e = eyes_.step(dt, Math.max(a ? player.moves : 0, b ? he.moves : 0)); D.fearGoal = clamp(1.1 - away() / 16, .4, 1); if (eyes_.state === 'look') him.target = gaze.copy(camera.position).setY(camera.position.y); return !!e; };
  if (e === 'crack') { ear('knuckle', { at: him.where('head'), vol: 1.5, near: 9 }); him.want({ cock: 32 }, 18); now.hands = .3; if (eyes_.turns < 2) hint('far', 3); start(glance()); }
  if (e === 'look') { him.want({ cock: -8, bend: 12, crane: 22, nod: -8 }, 9); him.shine = 1; ear('creak', { at: him.where('head'), vol: .9, near: 6 }); start(function* () { yield face(player.x, player.z, 6); }()); D.fear = 1; }
  if (e === 'back') { if (eyes_.turns === 1) hint('mate', 5); him.target = null; him.shine = .5; start(function* () { yield toLamp(3); if (eyes_.state === 'busy') { him.want(BENT, 4); now.hands = 1; } }()); }
  if (e === 'seen') { const why = player.moves > .3 ? 'key' : 'mate'; cut(function* () { player.legs = false; now.hands = 0; him.hand = null; him.be('notice', 9); ear('shriek', { at: him.where('head'), vol: 1, near: 6 }); him.target = camera.position; yield .45; him.be('hunt', 8); yield go(player.x, player.z, 9, 1.1); yield* caught(why); }()); }
}

// ---------- 3. The coat in the back --------------------------------------------------------------------------------------------------------------
function* shoves() {
  D.chapter = 3; if (fresh(3)) yield fade(0, .9); hands(true); now.shade = 0; D.lamp = null; teo.sleeve.visible = false; he = null; if (teo.mode !== 'stiff') teo.be('stand'); teo.hand = null; also(strolls([AT.mate], 1.1)); hint(null); eyes_ = null; send(null); if (hypot(him.x - AT.lamp[0], him.z - AT.lamp[1]) > .5) lamps(true); him.target = null;
  also(eyesTo(.12, 1.3)); goal('shake'); const nudge = start(function* () { let t = 0; yield dt => (t += player.still ? dt * 2 : dt) > 7; hint('lure', 7); }()); /* why anybody would do that */ yield* use('shake', place.spot.shake, .3, 1.75, k => her.reach(V(player.x, 1.02, 48.5), Math.min(1, k * 2.4))); stop(nudge); her.reach(null, 0); her.act('push'); ear('bump', { at: [0, .8, 48.4], vol: 1.2 }); ear('springs', { at: [0, .5, 47], vol: 1, near: 4 }); also(over(1.6, k => cargo.sink(.6 * Math.exp(-3 * k) * sin(k * 22)))); now.turn[0] = 2.6; now.turn[1] = 1.1; yield .7; player.legs = false; yield stepTo(...AT.back, .9);
  // Something moves in there, and that is all he wants to know
  ear('growl', { at: [him.x, 1.9, him.z], vol: 1, near: 6 }); D.fear = 1; goal('stay'); tells('far', .4, 3); also(eyesTo(-.42, 2)); also(turns(PI, 5)); him.hand = null; now.hands = 0; him.be('stalk', 5); player.may = true; const eye = start(function* () { yield () => away() < 3.2; yield* watched(); }()); start(function* () { yield () => player.still; yield .7; teo.be('stiff', 9); }());
  yield go(2.1, 43.4, 2.4, .3, true); yield go(2.3, 48.7, 2.4, .3, true); yield go(1.35, 49.6, 1.8, .2, true); him.target = cargo.coat.getWorldPosition(V()); also(eyesTo(.1, 2.4)); yield go(.02, 49.5, 1.4, .08, true); yield face(0, 40, 4); yield* climbs(eye); yield* shuts();
}
/** In he goes, low, and hangs himself up beside the coat. */
function* climbs(eye) {
  const x0 = him.x, z0 = him.z, k0 = cargo.hook; him.be('crawl', 5); ear('claw', { at: [0, .6, 48.3], vol: 1 }); ear('springs', { at: [0, .5, 47], vol: 1, near: 4 }); yield over(1.7, k => { k = ease(k); him.x = lerp(x0, k0.x - .1, k); him.z = lerp(z0, k0.z + .2, k); him.y = .56 * soft(k, .1, .6); cargo.sink(soft(k, .15, .6)); }); stop(eye); /* his back is all there is of him now */ ear('rope', { at: [.4, 1.9, 46.7], vol: .8 });
  // He takes hold of it until it is quiet
  also(over(.5, k => { cargo.held = k; })); ear('coat', { at: [.4, 1.5, 46.7], vol: .9 }); him.want({ cock: 18 }, 3); yield 1.5; ear('sniff', { at: [him.x, 1.6, him.z], vol: .8 }); yield .8; now.swing = [0, 0]; now.turn = [0, 0]; also(over(1, k => { him.x = lerp(k0.x - .1, k0.x, k); him.z = lerp(k0.z + .2, k0.z, k); him.y = lerp(.56, k0.y, k); }));
  him.be('sleep', 2.2).want({ up: -.86, bend: 30, wrap: 1, fold: 1, nod: 40 }, 2.4); him.target = null; ear('wing', { at: [him.x, 1.5, him.z], vol: .8 }); start(function* () { yield face(him.x + 5, him.z, 3); yield face(him.x, him.z + 5, 3); }()); /* the long way round, past the coat: the other way his hat goes through the side of the van */ also(over(1.4, k => { him.shine = 1 - k; })); yield 1.9; cargo.held = 0; D.fearGoal = .5;
}
/** Two doors. The second one sticks. */
function* shuts() {
  player.legs = true; goal('shut'); teo.be('stand'); teo.look(gaze.set(0, 1.2, 46.8)); const leaf = i => { const p = cargo.edges[i]; place.spot.shut = [clamp(p.x, -1.3, 1.3), 1.15, Math.min(p.z, 48.9)]; return place.spot.shut; };
  for (const i of [1, 0]) {
    yield* use('shut', leaf(i), .35, 2.3, k => her.reach(V(...place.spot.shut), Math.min(1, k * 2.4))); her.reach(null, 0); if (i) { ear('rearshut', { at: [.5, 1.2, 48.4], vol: .6 }); yield over(1, k => cargo.rear(1, 1 - ease(k))); yield .3; continue; }
    yield over(.7, k => cargo.rear(0, lerp(1, .27, ease(k)))); ear('rearstick', { at: [-.5, 1.2, 48.4], vol: 1.1 }); player.jolt = .6; goal('stay'); player.free = player.legs = false; start(function* () { yield .5; for (const b of [.15, .6, .05, .3, 0]) { cargo.bulb(b); yield .07; } ear('relayoff', { at: [0, 1.9, 47], vol: .8, near: 3 }); }()); yield both(stepTo(.35, 49.5, .8), turnTo(-.4, 1.72, 47.2, .8, .35, 49.5)); /* only from here one looks past the leaf and into his face */ start(push(33, 2.4)); player.free = player.legs = true; him.shine = .9; him.target = camera.position; him.want({ nod: -22, crane: 6, bend: 18, cock: -12, watch: 1, eL: 80, eR: 80 }, 3.2); ear('knuckle', { at: him.where('head'), vol: 1.2 }); D.fear = 1; tells('still', .4, 3); let t = 0; const eye = start(function* () { yield dt => (t += dt) > 1.1 + mercy() * .2; yield* watched(.12); }()); start(function* () { yield .8; teo.be('stiff', 9); }()); yield 3.6; stop(eye); D.zoom = 0; cargo.bulb(.7); him.shine = 0; him.want({ nod: 40, crane: 26, bend: 30, cock: 0, watch: 0 }, 2); him.target = null; yield .6; teo.be('stand');
    goal('shut'); yield* use('shut', leaf(0), .5, 2.3, k => her.reach(V(...place.spot.shut), Math.min(1, k * 2.4))); her.reach(null, 0); ear('rearshut', { at: [0, 1.2, 48.4], vol: .8 }); yield over(.5, k => cargo.rear(0, .27 * (1 - ease(k))));
  }
  goal(null); hands(false); yield .9; yield fade(1, .9); him.show(false); ear('vandoor0', { vol: .8 }); yield .5; ear('vandoor1', { vol: .8 }); yield .5; yield* buckles();
}

// ---------- 4. Two coats ----------------------------------------------------------------------------------------------------------------------------
/** The belt lamp. As long as nobody is buckled in it dings once a second, and every time the hat in the mirror comes up a step. up: how far it is by the nth ding, 0 is nothing but the sound. At 1 he is awake. */
export function* dings(up, vol = .5) { const { cab } = van; for (let n = 1, b = 0; b < 1; n++) { const a = cab.wakes; b = Math.min(1, up(n)); sound.play('bing', { vol, vary: 0, from: .1 })?.stop(sound.ctx.currentTime + .95); yield over(.3, k => { if (b) cab.wakes = lerp(a, b, ease(k)) + .1 * sin(k * PI); }); yield .7; } }
function* buckles() {
  D.chapter = 4; stage(4); eyes.u.black.value = 1; const cab = van.cab; van.sit(world.scene, ...AT.van, PI, 1.5); her.body.visible = false; cargo.g.visible = false; cab.coats = 2; cab.belt = .5; cab.dash = .8; now.sits = true; van.beside(); teo.fear = 1; teo.shakes = 1; ui.rule(true); player.legs = false; player.free = true; player.may = false; ahead(place.then);
  const at = cab.buckle.getWorldPosition(V()), most = 14 + mercy() * 3, sees = (x, y, z, s) => { const p = cab.g.localToWorld(gaze.set(x, y, z)); return turnTo(p.x, p.y - (camera.position.y - 1.62), p.z, s); }, MIRROR = [.235, .19, -.5], LAP = [.93, -.46, -.36], SLIPS = [-.13, .23, -.5];
  // Every ding goes through the wall behind them. Her eyes stay on the mirror until she has understood that
  let out = false; const hand = teo.hand = { L: { to: V(), k: .8 } }, shaky = start(function* () { yield () => { const t = D.time; if (!out) cab.belt = .55 + .05 * sin(t * 13) * sin(t * 4.1); hand.L.to.set(at.x + .04 * sin(t * 11), at.y + .05, at.z + .03 * sin(t * 9)); }; }()); teo.look(at);
  player.free = false; player.yawRange = 1.3; D.zoom = 34; place.spot.belt = null; /* the mark only comes when she looks down */ goal('belt'); yield sees(...MIRROR, .01); yield .3; yield fade(0, .9); const bell = start(function* () { yield* dings(n => 1 - (1 - n / most) ** 1.6); goal(null); player.free = false; D.zoom = 34; also(sees(...MIRROR, .3)); yield .3; cab.eyes = 1; ear('hiss', { vol: 1 }); yield .8; kill(place.then.grabs, 'bing'); /* the same way as on the road */ yield () => false; }()); yield 2.3;
  // It will not go in. The first time it springs out again, and he has heard one more
  const tries = k => her.reach(at, Math.min(1, k * 2.4)), down = s => { D.zoom = 0; return sees(...LAP, s); }; yield down(.8); player.free = true; place.spot.belt = [at.x, at.y, at.z]; yield* use('belt', place.spot.belt, .8, 9, tries); out = true; yield over(.14, k => { cab.belt = lerp(.55, .9, k); }); ear('springs', { vol: 1 }); player.jolt = .6; yield over(.16, k => { cab.belt = lerp(.9, .5, ease(k)); }); out = false; her.reach(null, 0);
  player.free = false; D.zoom = 34; yield sees(...MIRROR, .4); { const was = cab.wakes; yield () => cab.wakes > was + .04; } yield .4; yield down(.4); player.free = true; yield* use('belt', place.spot.belt, 1, 9, tries); stop(bell); stop(shaky); yield over(.2, k => { cab.belt = lerp(.6, 1, k); }); ear('buckle', { vol: 1 }); her.reach(null, 0); goal(null); teo.hand = null; teo.look(null); { const w = cab.wakes; also(over(5, k => { cab.wakes = w * (1 - ease(k)); })); }
  yield .5; { const f = teo.where('head'); also(turnTo(f.x, f.y - .05, f.z, 1.3)); } yield 1.1; ear('speaker', { vol: .8 }); yield .3; say('done'); teo.look(her_()); yield 3;
  // What is stamped on every slip up there
  yield sees(...SLIPS, 1); start(push(40, 1.2)); say('label'); yield 3; D.zoom = 0; teo.look(null); also(sees(-.15, -.40, -.75, .9));
  goal('start'); place.spot.start = [player.x - .15, 1.25, player.z - .75]; yield* use('start', place.spot.start, .3, 9, k => her.reach(V(...place.spot.start), Math.min(1, k * 2.4))); her.reach(null, 0); goal(null); ear('starter', { vol: 1 }); yield 1.1; now.engine = 1; world.van(1); now.hazard = false; player.jolt = .3; yield 1.4;
  // One of them sways. A crack, and nobody gets to see what comes after it
  start(push(30, 3)); hands(false); yield sees(...MIRROR, 1.6); cab.wakes = 0; say('two'); yield over(3.4, k => { cab.sway[0] = .5 * sin(k * 9); }); ear('knuckle', { vol: 1.3 }); D.fear = 1; yield over(.16, k => { cab.wakes = .4 * k; }); eyes.u.black.value = 1; now.engine = 0; sound.hush(.05, .05); yield 1.5; yield* travel(place.then, 0);
}

export const place = {
  id: 'ninth', needs: [Teo.needs, Cargo.needs, van.needs], map, scenes: [wakes, rocks, leads, shoves, buckles], stage, tick, bodies: [],
  spot: { hand: [3, 1, 30.7], lead: [.9, 1.1, 50.2], shake: [.2, 1.1, 48.5], shut: [.8, 1.15, 48.7], belt: [0, 1, 46], start: [0, 1, 46], rock: null },
  get van() { return van; }, get sentry() { return eyes_; },
  starts: [[HER.x, HER.z, PI / 2], [HER.x, HER.z, PI / 2], [HER.x - .72, HER.z + .1, PI * .75], [...AT.back, 0], [0, 46, 0]],
  build(assets) { ({ world, crows } = mill); this.world = world; this.crows = crows; this.props = mill.props; van.build(assets); cargo = new Cargo(assets); teo = van.mate(assets); world.scene.add(cargo.g, teo.g); camera.add(teo.sleeve); glare = dazzle(world.scene); cargo.g.visible = teo.g.visible = teo.sleeve.visible = false; M.compose(V(DIG[0], 0, DIG[1]), Q.setFromAxisAngle(V(0, 1, 0), DUG), V(1, 1, 1)); },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { dig(true); van.cab.mirror(on); van.cab.g.visible = on; if (on) { world.scene.add(van.cab.g); cargo.g.visible = teo.g.visible = teo.sleeve.visible = true; } },
  leave() { dig(false); van.out(); if (van.cab) Object.assign(van.cab, { coats: 1, wakes: 0, eyes: 0, belt: 0 }); cargo.g.visible = teo.g.visible = teo.sleeve.visible = false; world.night = 0; world.parked = true; world.blink = 0; world.vanAt(...AT.van); her.shades = false; D.lamp = null; player.tied = null; crows.body(YARD + 7, true); crows.body(YARD + 5, false); },
  reset() { crows.gust(0); for (const l of crows.list) { crows.settle(l.i, 0); crows.turn(l.i, null); } },
  /** Two of them now. */
  grave() {
    stage(1); send(null); now.torch = 0; player.tied = null; player.bar = null; player.rest = false; her.alive(0); her.stand(1); her.sack(1); her.body.position.set(HER.x, HANG.lift, HER.z); D.showHer = { x: HER.x, z: HER.z, yaw: HER.yaw }; eyes.u.sack.value = 0; teo.be('stiff', 5, true); teo.box = false; Object.assign(now.teo, { x: DIG[0] + sin(DUG) * .14, z: DIG[1] + cos(DUG) * .14, yaw: DUG }); him.at(3.4, 33.5, 2.75).be('stand', 5, true).show(); him.shine = .4; him.target = V(HER.x, 1.9, HER.z); him.want({ cock: 22 }, 3);
    player.x = 4.6; player.z = 29; const a = V(5.15, 1.25, 27.9), b = V(4.9, 1.4, 28.6), at = V(2, 1.7, 33.55); /* DEAD hangs on the right third, so everybody is left of it */ player.cine = { pos: a.clone(), look: at, fov: 50, lamp: { pos: V(3.3, .3, 30.2), to: V(4.4, 1.8, 32.6), k: .12 } }; start(function* () { yield over(14, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }()); start(function* () { yield 1.4; him.target = camera.position; him.shine = 1; him.want({ cock: -14 }, 4); ear('rasp', { at: [him.x, 2, him.z], vol: .8 }); }());
  },
  air() { bed('crickets', now.quiet || van.seated ? 0 : .34 * world.night, { fade: 1.2 }); bed('wind', .10 + .25 * world.dawn); bed('engine', now.engine * (van.seated ? .7 : .9), { at: van.seated ? undefined : [0, 1, now.at ?? 46], near: 7, fade: .4 }); },
  on: (name, p) => mill.on(name, p), hears: () => true, kept: () => mill.kept(9), ground: () => 'grit', way: (id, end) => id === 'lead' || id === 'shake' || id === 'shut' ? [clamp(end[0], -1.6, 1.6), id === 'lead' ? 50.2 : 49.6] : [end[0], end[2]],
  draw(dt) { if (world.night > .5 && (him.g.visible || teo.g.visible || cargo.g.visible)) world.boltLight.shadow.needsUpdate = true; crows.update(dt, camera); mill.props.update(dt, camera); van.draw(dt); world.update(dt, camera); },
};
/** The ninth hole. It was not there last night. */
function dig(on) { const p = crows.post; p.setMatrixAt(POSTS.length, on ? M : new T.Matrix4().makeScale(0, 0, 0)); p.instanceMatrix.needsUpdate = true; }
export { place as ninth };
