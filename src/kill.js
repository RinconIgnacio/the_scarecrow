import * as T from 'three';
import { EYE } from './player.js';
import { ui } from './ui.js';
import { howItEnds } from './watch.js';
import { D, around, away, camera, clamp, cut, ear, ease, eyes, fade, flash, from, hands, her, here, him, hint, kept, lerp, over, play, player, sound, stare, start, turnTo } from './director.js';

// How he kills her. Each way is a generator that goes from the moment he has her to black, and dead() is what comes after all of them.
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), PI = Math.PI, E = new T.Euler(), dq = Q();

/** He has her. way: one of WAYS, or a generator of the place's own. why: the hint she gets for next time. Without one it depends on where he comes from and what she was doing. */
export function kill(way, why) {
  if (D.time - D.heardAt < 1.5) why = 'heard'; why ??= player.air < .3 ? 'air' : !player.still && player.moves < .3 ? 'key' : 'caught'; const to = Math.atan2(him.x - player.x, him.z - player.z);
  way ??= howItEnds({ above: him.flip > .5, behind: Math.abs(around(to - player.facing)) > 1.9, runs: player.moves >= 1, hung: !!player.bar && !player.bar.stand, last: D.last }); D.last = way; D.deaths++; D.tries = D.stuck === here() ? D.tries + 1 : 1; D.stuck = here();
  cut(function* () { if (D.deaths > 1) start(function* () { yield () => eyes.u.gone.value > .1 || eyes.u.gore.value > .1; const p = pressed(); yield () => p() || eyes.u.black.value >= 1; if (p()) cut(dead(why)); }()); her.carry = null; hint(null); ui.dying(); hands(false); player.still = false; player.bar = null; player.yawAt = null; D.fear = 1; player.shake = 1.5; yield* (WAYS[way] ?? way)(); cut(dead(why)); /* and whatever was still moving stops */ yield () => false; }());
}

// ---------- what they are made of ----------------------------------------------------------------------------------------------------
/** Her head, now that it is no longer hers: a place and three turns for the kill to move. */
export function loose(fov = 60) {
  const h = { pos: camera.position.clone(), yaw: player.yaw, pitch: player.pitch, roll: player.roll, q: camera.quaternion.clone(), jolt: 0 }; player.cine = { pos: h.pos, look: null, quat: h.q, roll: 0, fov };
  h.set = () => { h.q.setFromEuler(E.set(h.pitch, h.yaw, h.roll, 'YXZ')); return true; };
  /** Her eyes go to a point, no faster than rate allows. */
  h.look = (p, rate, dt) => { const k = 1 - Math.exp(-rate * dt), x = p.x - h.pos.x, z = p.z - h.pos.z; h.yaw += around(Math.atan2(-x, -z) - h.yaw) * k; h.pitch += (Math.atan2(p.y - h.pos.y, Math.hypot(x, z)) - h.pitch) * k; return h.set(); };
  /** Turns and height go where you say. bend: how the time runs */
  h.to = (goal, s, bend = ease) => { const was = {}; for (const k in goal) was[k] = k === 'x' || k === 'y' || k === 'z' ? h.pos[k] : h[k]; return over(s, k => { k = bend(k); for (const o in goal) { const v = lerp(was[o], goal[o], k); if (o === 'x' || o === 'y' || o === 'z') h.pos[o] = v; else h[o] = v; } h.set(); }); };
  /** Down like anything that is let go of. */
  h.falls = (y, goal = {}, more = 1) => { const y0 = h.pos.y, s = Math.sqrt(2 * Math.max(.05, y0 - y) / 9.8) * more, turn = h.to(goal, s, k => k * k); return dt => { const done = turn(dt); s1 = Math.min(s, s1 + dt); h.pos.y = lerp(y0, y, (s1 / s) ** 2); return done; }; }; let s1 = 0;
  return h;
}
/** His hands on her head, both or only one of them, and they turn with it. at: how far from the middle of her eyes to the right, up and back. fingers, palm: which way they look, all as she sees it. The hold it gives back takes k, and wide: 1 is where they belong, more is further away. */
export function clasp(h, { only = 'LR', at = [.178, -.085, -.215], fingers = V(0, .3, 1), palm = s => V(-s) } = {}) {
  const q0 = h.q.clone().invert(), turn = {}; him.hand = {}; for (const S of only) { const s = S === 'L' ? -1 : 1; turn[S] = him.palm(Q(), S, fingers.clone().applyQuaternion(h.q).normalize(), palm(s).applyQuaternion(h.q)); him.hand[S] = { to: V(), turn: turn[S].clone(), k: 0 }; }
  return (k, wide = 1) => { dq.copy(h.q).multiply(q0); for (const S of only) { const o = him.hand[S], s = S === 'L' ? -1 : 1; o.k = k; o.to.set(s * at[0] * wide, at[1] + .02 * s, at[2] - .1 * (wide - 1)).applyQuaternion(h.q).add(h.pos); o.turn.copy(dq).multiply(turn[S]); } return true; };
}
/** All at once in front of her, and he takes the sack off her. Gives back her head. */
export function* seized(s = .5) {
  const d = away(), a = d > 1.2 || !player.legs ? Math.atan2(him.x - player.x, him.z - player.z) : player.facing, x = player.x + Math.sin(a) * 1.02, z = player.z + Math.cos(a) * 1.02, face = D.world.face; him.hand = null; him.flip = 0; him.at(x, z, a + PI); him.target = camera.position; him.shine = 1; him.act('take', 18); her.act('push'); him.face = { to: V(lerp(player.x, x, .34), EYE + .06, lerp(player.z, z, .34)) };
  face.position.set(lerp(player.x, x, .3), 1.35, lerp(player.z, z, .3)); face.intensity = 1.1; const sack = eyes.u.sack.value; if (sack > .1) { ear('cloth', { vol: 1 }); start(function* () { yield over(.22, k => { eyes.u.sack.value = sack * (1 - k); }); eyes.u.sack.value = 0; }()); }
  yield turnTo(x, 1.85, z, .14); yield stare(s); const h = loose(); h.a = a; return h;
}
/** The heart runs down, and what she sees goes grey and far away. */
export function* dies(s = 2) {
  ear('last', { vol: .9, over: true }); sound.hush(.22, .6); start(function* () { for (const [w, v] of [[.05, 1], [.5, .8], [.72, .5]]) { yield w; ear('heart', { vol: v, over: true }); } }());
  yield over(s, k => { eyes.u.gone.value = ease(k); eyes.u.black.value = clamp(k * 2.6 - 1.6, 0, 1); });
}
const red = (k, gore = 0) => { eyes.u.red.value = k * ui.set.flashes; eyes.u.gore.value = Math.max(eyes.u.gore.value, gore); };

// ---------- the ways -------------------------------------------------------------------------------------------------------------------
export const WAYS = { neck, gut, drag, up, sky };

/** Both hands at her head. He looks at her a little too long. */
function* neck() {
  const h = yield* seized(.42), hold = clasp(h), sn = Math.sin(h.a), cs = Math.cos(h.a); him.want({ jaw: .12, snarl: .2, tongue: 0 }, 7); ear('hiss', { at: him.where('head'), vol: .8 }); her.act('gasp');
  yield over(.3, k => { hold(ease(k), lerp(2.4, 1, ease(k))); }); ear('rustle', { vol: .9 }); sound.hush(.3, .25); him.want({ cock: 24 }, 5); ear('knuckle', { vol: 1, over: true });
  yield over(.85, k => { h.roll = -.06 * ease(k) + Math.sin(D.time * 31) * .004; h.pos.y = h.pos.y + Math.sin(D.time * 27) * .0006; h.set(); hold(1); });
  // And round it goes
  ear('snap', { vol: 1.2, over: true }); red(.55); eyes.u.blur.value = 1; him.want({ cock: -10 }, 30); const turn = h.to({ roll: -1.72, yaw: h.yaw - .62, pitch: -.12 }, .1, k => k); yield dt => { const done = turn(dt); hold(1); return done; }; sound.hush(1, .1); eyes.u.gone.value = .35; her.limp = 1; her.doing = null; yield .22;
  him.hand = null; him.face = null; D.world.face.intensity = .25; start(function* () { yield over(.6, k => { eyes.u.blur.value = 1 - k * .7; }); }()); him.be('stand', 4); const bx = him.x + sn * .5, bz = him.z + cs * .5; start(function* () { const ax = him.x, az = him.z; yield over(.7, k => { him.x = lerp(ax, bx, k); him.z = lerp(az, bz, k); }); }());
  player.cine.lamp = { pos: V(h.pos.x + cs * 1.2 - sn * .3, .34, h.pos.z - sn * 1.2 - cs * .3), to: V(him.x + sn * .3, .7, him.z + cs * .3), k: .10 }; yield h.falls(.13, { x: h.pos.x - cs * .3, z: h.pos.z + sn * .3, roll: -1.46, pitch: .16, yaw: Math.atan2(-(bx - h.pos.x), -(bz - h.pos.z)) }); ear('thud', { vol: 1 }); yield h.to({ y: .165, roll: -1.4 }, .09); yield h.to({ y: .13, roll: -1.5 }, .11);
  // He comes down to see if anything is left in there
  yield .25; him.be('crawl', 4).want({ up: -.52, tip: 70, bend: 20, crane: 6, jaw: .15, snarl: .3, four: 0 }, 4); him.target = h.pos; him.face = { to: V(h.pos.x + sn * .56 + cs * .02, .36, h.pos.z + cs * .56 - sn * .02), k: 1.6 }; ear('creak', { vol: .7 });
  const down = (S, s) => ({ to: V(h.pos.x + sn * .80 + cs * .40 * s, .09, h.pos.z + cs * .80 - sn * .40 * s), turn: him.palm(new T.Quaternion(), S, V(-sn - cs * .25 * s, -.12, -cs + sn * .25 * s).normalize(), V(0, -1, 0)), k: 0 }), claws = him.hand = { L: down('L', 1), R: down('R', -1) }; start(function* () { yield over(.4, k => { claws.L.k = claws.R.k = ease(k); }); }()); /* one claw on each side of her head */
  D.world.face.position.set(h.pos.x + sn * .08 + cs * .26, .36, h.pos.z + cs * .08 - sn * .26); start(function* () { yield over(.6, k => { D.world.face.intensity = lerp(.12, 1.15, k); }); him.want({ cock: 38 }, 3.4); ear('sniff', { at: [him.x, .5, him.z], vol: 1 }); }()); yield .75; yield* dies(1.8);
}

/** One hand on her head. The other one takes its time. */
function* gut() {
  const h = yield* seized(.4), hold = clasp(h, { only: 'L' }), sn = Math.sin(h.a), cs = Math.cos(h.a), y0 = h.pos.y, arm = V(), at = (o, right, ahead, up) => o.set(h.pos.x - cs * right + sn * ahead, h.pos.y + up, h.pos.z + sn * right + cs * ahead);
  him.want({ jaw: .15, snarl: .3, tongue: 0, fR: 20, oR: 40, eR: 95 }, 8); ear('rustle', { vol: .9 }); yield over(.26, k => { hold(ease(k), lerp(2.4, 1, ease(k))); }); ear('sniff', { at: him.where('head'), vol: 1 }); sound.hush(.35, .3); yield over(.4, k => { h.roll = .13 * ease(k); h.set(); hold(1); });
  // She can see it coming
  const rise = him.palm(Q(), 'R', V(-sn * .35, 1, -cs * .35).normalize(), V(-sn, 0, -cs)), stab = him.palm(Q(), 'R', V(-sn, .3, -cs).normalize(), V(0, 1, 0)), from_ = him.where('tap'), high = V(), low = V(); him.hand.R = { to: arm.copy(from_), turn: rise.clone(), k: 0 }; him.want({ cR: -.4, sR: 1, cock: 14 }, 8); ear('knuckle', { vol: 1.1, over: true });
  yield over(.5, k => { him.hand.R.k = ease(k); arm.lerpVectors(from_, at(high, .36, .60, .02), ease(k)); h.set(); hold(1); }); yield over(.3, () => { him.hand.R.to.y += Math.sin(D.time * 40) * .001; return hold(1); });
  const hx = him.x, hz = him.z, face = D.world.face; start(function* () { const f0 = face.position.clone(), f1 = V(h.pos.x - sn * .1 + cs * .22, h.pos.y + .08, h.pos.z - cs * .1 - sn * .22); yield over(.12, k => { face.position.lerpVectors(f0, f1, k); face.intensity = lerp(1.1, 1.5, k); }); }()); /* his sleeve would burn white in it */ yield over(.075, k => { him.x = hx - sn * .17 * k; him.z = hz - cs * .17 * k; arm.lerpVectors(high, at(low, .03, .24, -.47), k * k); him.hand.R.turn.slerpQuaternions(rise, stab, k); hold(1); }); ear('stab', { vol: 1.3, over: true }); red(.5, .7); ear('gasp', { vol: 1 }); her.act('clutch'); him.want({ jaw: 1, snarl: 1, cock: 0 }, 22); sound.hush(1, .1);
  let kick = 1; start(function* () { yield dt => { kick *= Math.exp(-7 * dt); h.pos.y = y0 + .07 * kick * Math.cos(kick * 5); at(arm, .03, .24, -.47 + .05 * kick); hold(1); return false; }; }()); yield h.to({ pitch: -.66, roll: .04 }, .1); yield .5;
  ear('stab', { vol: .7, rate: .75 }); red(.3, .85); kick = 1.2; him.want({ jaw: .2, snarl: .2, cock: 24 }, 4); him.target = h.pos; yield h.to({ pitch: .06, roll: .1 }, .4); ear('choke', { vol: .9 }); yield .45; her.limp = 2; her.doing = null; start(function* () { yield h.to({ pitch: -.5, roll: .42 }, 1.7); }()); yield* dies(2);
}

/** What her nails leave in the boards. In the place from the start, so its shader is there when it is needed. */
export const scratch = (() => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 64; c.height = 256; let r = 7; const n = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) { let u = 10 + i * 14; for (let v = 0; v < 256; v++) { u += (n() - .5) * .5; if (n() > .07) { x.fillStyle = `rgba(236,214,172,${.45 + n() * .55})`; x.fillRect(u, v, 2 + n() * 2.4, 1.5); } } }
  const g = new T.Group(), map = new T.CanvasTexture(c), m = new T.MeshStandardMaterial({ map, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); map.colorSpace = T.SRGBColorSpace; for (const s of [-1, 1]) { const o = new T.Mesh(new T.PlaneGeometry(.075, 1).rotateX(-PI / 2).translate(0, 0, .5), m); o.position.x = s * .15; o.receiveShadow = true; g.add(o); } g.visible = false; return g;
})();
/** From behind. The legs go first. */
function* drag() {
  const f = player.facing, sn = Math.sin(f), cs = Math.cos(f), sack = eyes.u.sack.value, h = loose(66); eyes.u.sack.value = 0; if (sack > .1) ear('cloth', { vol: 1 }); him.hand = him.face = null; him.at(player.x - sn * 1.75, player.z - cs * 1.75, f).be('crawl', 5, true); him.target = null; him.shine = 1; D.world.face.intensity = 0; ear('claw', { at: [him.x, .1, him.z], vol: 1 }); ear('gasp', { vol: 1 });
  her.act('claws'); h.pitch *= .4; const x0 = h.pos.x + sn * .5, z0 = h.pos.z + cs * .5; player.cine.lamp = { pos: V(x0 + sn * 2.3 - cs * .9, .5, z0 + cs * 2.3 + sn * .9), to: V(x0 + sn * .5, 0, z0 + cs * .5), k: 0 }; start(function* () { yield over(.4, k => { player.cine.lamp.k = .32 * k; }); }()); /* her torch lies there and shines back at her */
  yield h.falls(.24, { x: x0, z: z0, pitch: -.5, roll: .1 }, .8); ear('thud', { vol: 1.1 }); red(.25); yield h.to({ pitch: -.08, y: .28, roll: -.05 }, .12); ear('growl', { at: [him.x, .4, him.z], vol: 1, near: 3 }); yield h.to({ pitch: -.13, y: .25 }, .45);
  // Backwards, away from the light
  let far = 1; while (far < 4.4 && D.place.map.clear(x0, z0, x0 - sn * (far + 1), z0 - cs * (far + 1), 0, .2)) far += .2; ear('nails', { vol: 1 }); ear('haul', { vol: 1 }); ear('shriek', { at: [him.x, .6, him.z], vol: .6 }); D.world.scene.add(scratch); scratch.visible = true; scratch.position.set(x0 + sn * .62, .006, z0 + cs * .62); scratch.rotation.y = f + PI;
  yield over(.55 + far * .26, k => { const e = k * k * (1.6 - .6 * k), j = Math.abs(Math.sin(k * 13)); h.pos.set(x0 - sn * far * e + cs * .03 * Math.sin(k * 17), .25 + .02 * j, z0 - cs * far * e - sn * .03 * Math.sin(k * 17)); h.roll = .07 * Math.sin(k * 11); h.pitch = -.13 - .05 * j; h.set(); him.x = h.pos.x - sn * 1.75; him.z = h.pos.z - cs * 1.75; scratch.scale.z = Math.max(.01, far * e); });
  yield* struck(h, f + PI);
}
/** On her back, and he is over her. a: which way he is from her. */
export function* struck(h, a) {
  const sn = Math.sin(a), cs = Math.cos(a), x = h.pos.x, z = h.pos.z, claw = V(), high = V(x + sn * .6 - cs * .42, 1.12, z + cs * .6 + sn * .42), down = V(x + sn * .15, .22, z + cs * .15); him.at(x + sn * 1.2, z + cs * 1.2, a + PI).be('crawl', 9, true); him.target = h.pos; him.shine = 1; him.want({ bend: 26, up: -.3, tip: 40, jaw: .2 }, 12); him.face = { to: V(x + sn * .52, .98, z + cs * .52), k: 3 };
  ear('rustle', { vol: 1 }); D.world.face.position.set(x + sn * .1 - cs * .08, .42, z + cs * .1 + sn * .08); D.world.face.intensity = .8; /* not beside his left claw, it burns white there */ her.act('gasp'); const y0 = h.yaw, p0 = h.pitch, r0 = h.roll, turn = around(Math.atan2(-sn, -cs) - y0); yield over(.3, k => { k = ease(k); h.yaw = y0 + turn * k; h.pitch = lerp(p0, .8, k); h.roll = r0 * (1 - k) - Math.sin(k * PI) * 1.1; h.pos.y = lerp(h.pos.y, .2, k); h.set(); }); flash(1, .1); if (player.cine.lamp) player.cine.lamp.k = 0;
  him.hand = { R: { to: claw.copy(him.where('tap')), k: 0, turn: him.palm(Q(), 'R', V(-sn * .5, .85, -cs * .5).normalize(), V(-sn, -.4, -cs).normalize()) } }; const from_ = claw.clone(); him.want({ jaw: 1, snarl: 1, tongue: .5, cR: -.4, sR: 1 }, 16); ear('shriek', { at: him.where('head'), vol: 1 }); yield over(.45, k => { him.hand.R.k = ease(k); claw.lerpVectors(from_, high, ease(k)); h.roll = Math.sin(D.time * 29) * .012; h.set(); }); yield .22;
  yield over(.085, k => { claw.lerpVectors(high, down, k * k); }); ear('stab', { vol: 1.3, over: true }); red(.75, 1); yield .06; eyes.u.black.value = 1; sound.hush(.05, .04); yield .3;
}

/** He hangs over her, takes her by the head and has a look at her up there. */
function* up() {
  const a = Math.atan2(him.x - player.x, him.z - player.z), sn = Math.sin(a), cs = Math.cos(a), x0 = him.x, z0 = him.z, r = Math.min(1, .5 / Math.max(away(), .5)), x = lerp(player.x, x0, r), z = lerp(player.z, z0, r), sack = eyes.u.sack.value, light = D.world.face; eyes.u.sack.value = 0; if (sack > .1) ear('cloth', { vol: 1 });
  him.hand = him.face = null; him.target = camera.position; him.shine = 1; him.act('drop', 18); light.position.set(player.x + sn * .06, 1.36, player.z + cs * .06); light.intensity = 1.25; start(function* () { yield over(.15, k => { him.x = lerp(x0, x, k); him.z = lerp(z0, z, k); }); }()); yield turnTo(x, 1.8, z, .14); yield stare(.55);
  const h = loose(), hold = clasp(h, { at: [.115, .172, -.14], fingers: V(0, -1, -.05), palm: () => V(0, 0, 1) }), off = h.pos.clone().sub(him.where('head')), hy = him.y, look = { pitch: h.pitch }; ear('choke', { vol: 1 }); her.act('gasp'); yield over(.24, k => { hold(ease(k), lerp(1.8, 1, k)); }); ear('wingopen', { vol: .8 }); ear('rustle', { vol: 1 });
  const hangs = k => { h.pos.copy(him.where('head')).add(off); h.pos.y += .012 * Math.sin(D.time * 15) * k; h.roll = .05 * Math.sin(D.time * 8) * k; h.pitch = look.pitch; h.set(); light.position.set(h.pos.x + sn * .06, h.pos.y - .28, h.pos.z + cs * .06); return hold(1); }; yield over(.95, k => { him.y = hy + .95 * ease(k); hangs(k); }); him.want({ cock: 26 }, 4); ear('sniff', { at: him.where('head'), vol: 1 }); sound.hush(.35, .3); yield over(.7, () => hangs(1));
  // Once round
  ear('snap', { vol: 1.2, over: true }); red(.55); eyes.u.blur.value = 1; her.limp = 2; her.doing = null; const turn = h.to({ yaw: h.yaw + 2.3, roll: .7, pitch: -.25 }, .11, k => k); yield dt => { const done = turn(dt); hold(1); return done; }; sound.hush(1, .1); eyes.u.gone.value = .3; yield .25; him.hand = null; him.want({ jaw: .1, snarl: 0, cock: 0 }, 6); start(function* () { const y = him.y; yield over(.5, k => { him.y = lerp(y, hy, k); }); }()); start(function* () { yield over(.7, k => { eyes.u.blur.value = 1 - .8 * k; }); }());
  light.intensity = 0; const bx = h.pos.x - sn * .42, bz = h.pos.z - cs * .42; player.cine.lamp = { pos: V(bx - cs * .7, .12, bz + sn * .7), to: V(x, 2.4, z), k: .75 * (D.place.pale ?? 1) }; player.cine.fov = 50; yield h.falls(.16, { x: bx, z: bz, yaw: Math.atan2(-sn, -cs), pitch: 1.02, roll: -.5 }); ear('thud', { vol: 1.2 }); yield h.to({ y: .2 }, .08); yield h.to({ y: .15, roll: -.4 }, .12); him.target = h.pos; him.want({ cock: 30 }, 3); yield .9;
  // He has seen enough. The eyes go out
  him.want({ cock: 0 }, 4); him.target = null; him.act('curl'); ear('wing', { at: [him.x, 2.6, him.z], vol: .9 }); start(function* () { yield over(.9, k => { him.shine = 1 - k; }); }()); yield* dies(2.1);
}

/** Up over the yard, round and round. She sees how high it is, and then he opens his hands. */
function* sky() {
  const h = yield* seized(.36), light = D.world.face, x = h.pos.x, z = h.pos.z, a0 = h.a, top = 15, van = D.place.spot.van, yard = V(van[0], .5, van[2]); let a = a0, sn, cs, down = false, right = 1; him.hand = {}; for (const S of ['L', 'R']) him.hand[S] = { to: V(), turn: Q(), k: 0 };
  const held = k => { // by the ribs, at arm's length, and soon with one hand
    sn = Math.sin(a); cs = Math.cos(a); him.x = x + sn * 1.02; him.z = z + cs * 1.02; him.yaw = a + PI; him.face.to.set(x + sn * .42, h.pos.y + .04, z + cs * .42); light.position.set(x + sn * .3, h.pos.y - .35, z + cs * .3);
    for (const [S, s] of [['L', -1], ['R', 1]]) { const o = him.hand[S]; o.to.set(x + sn * .06 - cs * .23 * s, h.pos.y - .33, z + cs * .06 + sn * .23 * s); him.palm(o.turn, S, V(-sn, .15, -cs).normalize(), V(cs * s, 0, -sn * s)); o.k = k * (s > 0 ? right : 1); } return true; };
  him.want({ bend: 6, crane: 20, wide: 1, fold: 0, jaw: .6, snarl: 1 }, 9); ear('wingopen', { vol: 1 }); her.act('push'); yield over(.24, k => { held(ease(k)); });
  start(function* () { for (let i = 0; i < 12; i++) { him.want({ beat: i % 2 ? 46 : -34 }, 13); if (i % 3 === 0) ear('lift', { vol: 1.1 - i * .05 }); yield .3; } him.want({ beat: 0 }, 5); }());
  yield over(2.8, (k, dt) => { h.pos.y = EYE + top * k * k * (3 - 2 * k) + .05 * Math.sin(k * 26); him.y = h.pos.y - EYE; a = a0 + 1.3 * ease(k); right = 1 - ease(clamp((k - .06) / .16, 0, 1)); if (right < .9) him.want({ fR: -14, oR: 84, eR: 14 }, 6); held(1); const low = k > .27 && k < .78; if (low && k > .44 && !down) { down = true; flash(1, .5); ear('gasp', { vol: 1 }); } player.cine.fov = low ? 70 : 56; h.roll = (low ? .12 : .03) * Math.sin(k * 17); h.look(low ? yard : him.where('head'), low ? 6 : 9, dt); });
  him.want({ jaw: .08, snarl: .1, cock: 24 }, 5); sound.hush(.3, .3); yield over(.95, (_, dt) => { h.roll = .03 * Math.sin(D.time * 7); held(1); h.look(him.where('head'), 9, dt); });
  // He lets go
  ear('knuckle', { vol: .9, over: true }); him.want({ cL: -.4, cR: -.4, sL: 1, sR: 1, wide: 1 }, 14); him.target = h.pos; start(function* () { yield over(.2, k => { for (const S of ['L', 'R']) him.hand[S].k = 1 - k; }); him.hand = him.face = null; yield .15; flash(1, .3); }()); light.intensity = 0; ear('fallair', { vol: 1.1, over: true }); ear('gasp', { vol: 1, over: true }); let t = 0; const y = h.pos.y;
  yield dt => { t += dt; h.pos.set(x - sn * .5 * t, y - 4.9 * t * t, z - cs * .5 * t); h.pitch = lerp(h.pitch, 1.12, 1 - Math.exp(-3.4 * dt)); h.roll += .34 * dt; h.set(); player.cine.fov = 60 + 14 * t; return h.pos.y < .4; };
  ear('thud', { vol: 1.3, over: true }); ear('snap', { vol: .9, over: true }); red(.8, 1); yield .05; eyes.u.black.value = 1; sound.hush(.05, .03); yield .35;
}

/** Any key and any finger that comes down from now on. */
let downs = 0; for (const t of ['keydown', 'pointerdown']) addEventListener(t, e => { if (!e.repeat && !e.metaKey && e.key !== 'Escape') downs++; });
const pressed = () => { const n = downs; return () => downs > n; };
// ---------- and then --------------------------------------------------------------------------------------------------------------------
/** She is one of his now. One key, and she wakes up where the scene began. */
function* dead(why) {
  eyes.u.black.value = 1; him.hand = him.face = null; D.world.face.intensity = 0; sound.hush(.04, .1); yield .3; for (const v of [1, .85, .95]) { ear('sew', { vol: v, over: true }); yield .27; }
  scratch.visible = false; for (const k of ['blood', 'blur', 'red', 'gore', 'gone', 'thread', 'sack']) eyes.u[k].value = 0; D.fear = D.fearGoal = 0; player.cine = null; const part = D.chapter; kept.hidden = true; const tally = D.place.grave(); D.chapter = part; /* the picture may borrow another scene's light */ ui.dead(why, tally); sound.hush(1, .8); ear('rope', { vol: .8 }); start(function* () { yield fade(0, .6); }()); yield .9; /* whoever was hammering on the keys gets to read it */ yield pressed(); ui.dead(null); play(D.chapter, true); yield () => false;
}
