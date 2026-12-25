import * as T from 'three';
import { again, ahead, around, bed, camera, clamp, D, ear, ease, eyes, fade, fresh, from, go, goal, hands, her, him, hint, lerp, mercy, over, player, push, renderer, say, sound, start, stop, travel, use, V } from './director.js';
import { B, BED, BLOWS, EYE, EYES, FAN, FOOT, HE, HOOKS, LAMP, Lamp, NIGHT, PHONE, REACH, ROUND, SPOT, WHEEL, Wheel, hangs, map } from './home-map.js';
import { Home } from './home-world.js';
import { dies, kill, loose } from './kill.js';
import { road } from './road.js';
import { ui } from './ui.js';

// The night after. Her own front door, her own bed, and somebody who has come home with her.
// One law for all of it: while something moves he sees nothing but that, and she may breathe. The lamp in the hall, the tune he hums, the pinwheel, the bell: when it stops, she holds still.
const { PI, abs, floor, max, min, sin } = Math, Q = () => new T.Quaternion(), also = w => start(function* () { yield w; }()), now = {}, lamp = new Lamp(), seen = new Lamp(EYES), wheel = new Wheel(); let world, flat, bunk, things;
const LIES = [0, EYE[2], PI], START = [[.48, -.72, 0], LIES, LIES, LIES, LIES, LIES], DOOR = [.35, -4.35], SITS = [.85, -6.47], PHONES = [0, .745, -7.06];

// ---------- what the scenes are made of ---------------------------------------------------------------------------------------------
function stage(n) {
  D.chapter = n; Object.assign(D, { torch: 0, storm: 0, stormGoal: 0, sacked: false, taught: n > 0 || D.again, dread: n ? .1 : .3, watch: null, glow: 0 }); ui.rule(n > 0 || D.again); her.sack(0); her.stand(0); her.alive(1); her.reach(null, 0); her.carry = null; her.seat = null; her.shirt.value = +(n > 0); him.show(false); him.hand = him.face = him.target = null; him.shine = him.wind = 0; him.calm = 1;
  Object.assign(world, { hall: 0, night: n ? 0 : 1, street: n ? 1 : .3, sun: 0, side: 0 }); Object.assign(flat, { door: n ? 0 : .25, robe: 0, bolt: n ? 1 : 0, wind: .1 }); Object.assign(things, { rings: 0, loose: n ? 1 : 0, turns: n > 4 ? 0 : 1, swing: [0, 0, 0, 0] }); things.last(false); things.lays(null); things.lifts(null); things.jacket(n > 0); things.place(); bunk.reset(); bunk.lies = +(n > 0); him.shade = false; sound.wool?.(0, 0); bunk.foot = n && n < 3 ? 1 : 0; lamp.put(); seen.put(); wheel.put(); world.wheel.visible = n > 4; tips(0); hangs(n < 1);
  Object.assign(now, { jog: 0, dark: 9, must: null, slip: 0, slack: .4, way: shroud, why: 'inbed', fan: 0, wind: false, calm: 0, out: 0, mouth: n > 4, puff: 0, eyes: n > 3, bell: null, quiet: 9, tune: 0, hats: 0, hat: 0, holds: null, ask: 0, lift: 0, loud: 1, line: 0, x: him.x, z: him.z });
}
/** On her back, both fists at the hem of the blanket. Whatever she does with her head, her hands stay there. */
function abed(range = 1.2) { player.tie({ x: EYE[0], z: EYE[2], yaw: 0, eye: EYE[1], n: -1, bed: true }); player.yawRange = range; player.pitch = .2; bunk.lies = 1; her.seat = { at: new T.Matrix4().makeRotationY(PI).setPosition(...EYE), hands: [V(.19, .69, -7.27), V(-.19, .69, -7.27)] }; }
/** On his knees beside her pillow, both hands on the wool, his face as high as hers. */
const KNEEL = [1.02, 0, -6.80, -1.95], KNEELS = { up: -.54, bend: 44, crane: 20 }, rests = (k = 0) => { const h = { L: grips('L', .40, .83, -7.27, [-.92, -.22, -.30], [0, -1, 0]), R: grips('R', .42, .82, -6.70, [-.96, -.22, .12], [0, -1, 0]) }; h.L.k = h.R.k = k; return h; };
/** He is there, and nothing has seen him come. */
const puts = (x, z, yaw, y = 0) => { him.at(x, z, yaw, y).show(); now.x = x; now.z = z; return him; }, poses = (mode, more = {}) => { him.be(mode, 9, true); him.want(more, 60); Object.assign(him.now, him.goal); return him; };
const coat = (x = HE[0], z = HE[1]) => { puts(x, z, -PI / 2); poses('hook', { look: -74, nod: 52 }); him.hand = him.face = him.target = null; him.shine = 0; him.calm = 1; hangs(z === HE[1]); };
const grips = (S, x, y, z, f, p) => ({ to: V(x, y, z), turn: him.palm(Q(), S, V(...f).normalize(), V(...p).normalize()), k: 0 });
/** Her head on the pillow turns there. */
const eyesTo = (p, s) => { const y0 = player.yaw, p0 = player.pitch, d = around(player.yawTo(p[0], p[2]) - y0), q = Math.atan2(p[1] - player.eye, Math.hypot(p[0] - player.x, p[2] - player.z)) - p0; player.free = false; return over(s, k => { if (k === 1) player.free = true; k = ease(k); player.yaw = y0 + d * k; player.pitch = p0 + q * k; }); };
/** Something goes past the lamp in the hall for s seconds. */
function* flicks(s = .1) { now.jog = 1; yield s; now.jog = 0; }
const out = () => !lamp.lit, glide = (s, to) => { const a = [him.x, him.y, him.z, him.yaw], d = around((to[3] ?? a[3]) - a[3]); return over(s, k => { k = ease(k); him.x = now.x = lerp(a[0], to[0], k); him.y = lerp(a[1], to[1], k); him.z = now.z = lerp(a[2], to[2], k); him.yaw = a[3] + d * k; }); };
/** The mattress gives way under him, and the picture leans. */
const weighs = (s, z, k = .12, tilt = .085) => { const a = player.roll, d = bunk.blanket.dents.find(d => d.name === 'he'), k0 = d?.k ?? 0, z0 = d?.z ?? z; return over(s, u => { u = ease(u); bunk.sinks('he', .42, lerp(z0, z, u), max(.0001, lerp(k0, k, u)), .3); if (u === 1 && !k) bunk.sinks('he'); player.roll = lerp(a, k ? tilt : 0, u); player.offset.x = .04 * player.roll / .085; }); };
/** It stands before her lips, or it turns. Whoever blows on it. */
function vanes(dt) {
  now.fan += dt * things.turns; things.looks = sin(now.fan * 2 * PI / ROUND); now.wind = things.turns > .5 && abs(things.looks) < BLOWS; now.calm = now.wind ? 0 : now.calm + dt; now.out = player.still ? 0 : now.out + dt; if (!world.wheel.visible) return;
  now.hers = !now.mouth || player.still ? 0 : max(0, sin(now.out * 2.1 + .4)); const n = wheel.step(dt, max(now.wind ? 1 : 0, now.hers * .55, now.puff)); world.wheel.fan.rotation.z = -wheel.turn * 2 * PI; if (n) ear('tik', { at: WHEEL, vol: .16 + .1 * min(2, wheel.spin), near: .6 });
}
function tick(dt) {
  if (D.state === 'end') return;
  // The lamp in the hall
  const v = him.g.visible && him.z > REACH && him.y > -.5 ? Math.hypot(him.x - now.x, him.z - now.z) / dt : 0; now.x = him.x; now.z = him.z; const click = lamp.step(dt, max(now.jog, v > .15 ? 1 : 0, player.z > REACH && !player.tied && player.speed > .12 ? 1 : 0)); if (click !== null) ear(click ? 'relay' : 'relayoff', { at: LAMP, vol: .8, near: 4 });
  world.hall += ((lamp.lit ? 1 : 0) - world.hall) * (1 - Math.exp(-(lamp.lit ? 45 : 25) * dt)); const was = now.dark; now.dark = lamp.lit ? 0 : now.dark + dt; things.swing.forEach((s, i) => { things.swing[i] = s * Math.exp(-.45 * dt); });
  if (now.hats && was < .4 && now.dark >= .4) { now.hat = min(1, now.hat + .34); him.want({ look: lerp(-74, clamp(around(Math.atan2(player.x - him.x, player.z - him.z) - him.yaw) / PI * 180, -80, 80), now.hat), nod: 52 - 16 * now.hat }, 90); } // his hat turns a little further towards her, always in the dark
  vanes(dt);
  // The bell: two seconds of it, three without
  { const on = now.bell !== null && (now.bell += dt) % 5 < 2, p = things.phone.position; if (!on && things.rings) ear('ringoff', { at: p, vol: 1.6 * now.loud, near: 1.6 }); if (on || things.rings) bed('phonebell', on ? .9 * now.loud : 0, { fade: .03, near: 1.6, at: p })?.at(p); things.rings = on ? now.loud : 0; now.quiet = on ? 0 : now.quiet + dt; }
  // His eyes are lamps too
  if (now.eyes) { seen.step(dt, max(world.wheel.visible && wheel.spin > .12 ? 1 : 0, things.rings, player.moves > .65 ? 1 : 0)); him.shine = seen.lit ? .8 * now.loud : 0; }
  // It is quiet, and she is not
  const must = !!now.must?.() && !D.cutting; now.holds = must; now.slip = clamp(now.slip + (must && !player.still ? dt : -.6 * dt), 0, 9); if (must && !player.still && now.slip > now.slack + .3 * min(4, mercy())) return kill(now.way, now.why);
  // The telephone on her lap: a hold of its own, because she can change her mind
  if (now.ask) { const word = now.ask, ok = player.use && !player.still; now.lift = clamp(now.lift + (ok ? dt / .6 : -2 * dt), 0, 1); D.focus = now.lift; D.doing = word; if (now.lift === 1) { now.ask = 0; now.lift = 0; D.focus = null; now.said = word; } }
  if (bunk.cover) bunk.breath += ((player.still ? 0 : sin(now.out * 2.1 + .4)) - bunk.breath) * (1 - Math.exp(-5 * dt));
  D.lamp = world.lamp();
}
function air() { bed('fan', .5 * things.turns * (.75 - .35 * abs(things.looks)), { at: FAN, near: 1.6, fade: .3 })?.rate(max(.3, things.turns), .3); bed('humming', now.tune, { at: [SITS[0], 1.5, SITS[1]], near: 1.4, fade: now.tune ? .5 : .06 })?.rate(.72); bed('pinwheel', world.wheel.visible ? .5 * clamp(wheel.spin - .5, 0, 1) : 0, { at: WHEEL, near: .6, fade: .15 }); bed('wind', .12); bed('line', now.line, { at: PHONES, near: .5, fade: .1 }); }

// ---------- 0: one coat too many ----------------------------------------------------------------------------------------------------
function* comes() {
  D.chapter = 0; if (fresh(0)) stage(0); coat(); now.way = embrace; now.why = 'notyours'; say('nextnight'); ear('keys', { vol: .7 }); yield 1.2; ear('unlock', { vol: .9 }); yield .8; ear('hinge', { vol: .6 }); yield .9; things.swing.fill(.07); lamp.put(lamp.stays); yield fade(0, .12); start(wakes()); yield 2.2;
  goal('bolt'); now.hats = 1; let k0 = 0; start(function* () { yield () => D.focus > 0; yield eyesTo([.80, 1.12, -.12], .45); }()); const key = V(.80, 1.13, -.12); yield* use('bolt', SPOT.bolt, 1.5, 2.1, k => { flat.door = .25 * (1 - min(1, k * 5)); flat.bolt = clamp(k * 1.3 - .3, 0, 1); her.reach(key, min(1, k * 5)); for (const [at, s] of [[.2, 'latch'], [.5, 'unlock'], [.85, 'unlock']]) if (k0 < at && k >= at) ear(s, { at: SPOT.bolt, vol: .8 }); k0 = k; });
  // It goes out, because nobody moves. Then it goes on again
  goal(null); her.reach(null, 0); player.legs = false; let t = 0; yield dt => out() || (t += dt) > 4; yield .9; things.swing[1] = .15; ear('cloth', { at: [1.2, 1.5, HOOKS[1]], vol: .5 }); yield .25; yield* flicks(.1); D.fear = max(D.fear, .4); yield .8; say('onlysees'); player.legs = true; yield 1;
  goal('jacket'); yield* use('jacket', SPOT.jacket, 1.1); goal(null); things.jacket(true); her.shirt.value = 1; things.swing[2] = .14; ear('rustle', { at: SPOT.jacket, vol: .8 }); yield .35; ear('tik', { at: [1.1, 1.3, -2], vol: .7 });
  // Nobody says it. It is there again
  yield .35; ui.rule(true); ear('thread', { vol: .5 }); D.taught = true; yield .8;
  now.bell = 0; yield 1; goal('unplug'); yield* use('unplug', SPOT.unplug, .7); now.bell = null; ear('plug', { at: SPOT.unplug, vol: .8 }); things.loose = 1; also(eyesTo([.05, .02, -3.15], .3)); yield .3; ear('plugdrop', { at: [.05, .02, -3.15], vol: .9, near: 1.5 }); yield .5; say('nomore'); yield .8;
  goal('tobed'); yield* use('tobed', SPOT.tobed, .5, 1.5); yield* down();
  // From the pillow. Somebody moves out there, and nobody does
  yield 2.6; now.hats = 0; him.want({ look: -80, nod: 26 }, 90); yield* flicks(.1); D.fear = max(D.fear, .5); yield out; yield .5; say('bulb'); yield 1; goal('lamp'); yield* use('lamp', SPOT.lamp, .3, 2); ear('button', { at: SPOT.lamp, vol: .5 }); goal(null); yield* sleeps();
}
/** She sits down, swings her legs up, and lies there. */
function* down() {
  hands(false); goal(null); ear('springs', { vol: .7 }); ear('cloth', { vol: .9 }); const a = [player.x, player.z, player.yaw, player.pitch], d = around(PI - a[2]);
  yield over(2.3, k => { const e = ease(k), s = ease(min(1, k * 1.6)); player.x = lerp(a[0], EYE[0], s); player.z = lerp(a[1], EYE[2], e); player.eye = lerp(1.62, EYE[1], ease(min(1, k * 1.2))); player.yaw = a[2] + d * e; player.pitch = lerp(a[3], .2, e) - .25 * sin(PI * k); player.roll = .1 * sin(PI * k); bunk.lies = ease(clamp((k - .3) / .6, 0, 1)); });
  ear('springs', { vol: .4 }); player.free = player.may = true; player.roll = 0; bunk.foot = 1; abed();
}
/** A coat like any other. Unless somebody walks into it, or runs past it. As long as nobody has told her the rule it only cracks its neck. */
function* wakes() { let t = 0; yield dt => { if (D.chapter || player.tied) return true; const d = from(HE[0], HE[1]); t = d < .5 || d < 1.4 && player.running ? t + dt : max(0, t - dt); if (t < .5) return false; hint('still', 2); ear('knuckle', { at: him.where('head'), vol: 1, near: 3 }); return true; }; if (D.chapter || player.tied) return; if (!D.taught) { yield () => from(HE[0], HE[1]) > .9; return yield* wakes(); } now.must = () => true; now.slack = .8; let c = 0; yield dt => (c = player.still ? c + dt : 0) > 1.6; now.must = null; yield* wakes(); }

// ---------- 1: the lamp in the hall -------------------------------------------------------------------------------------------------
function* sleeps() {
  D.chapter = 1; if (fresh(1)) { stage(1); abed(); coat(); also(fade(0, .9)); } D.taught = true; player.extra = 8; now.hats = 0; now.way = shroud; now.why = 'inbed'; now.slack = 1.2; goal('sleep'); { const n0 = world.night; also(over(.15, k => { world.night = n0 * (1 - k); })); } also(eyesTo([.35, 1.35, -4.2], 1.1)); also(over(3, k => { world.street = lerp(.15, 1, k); })); yield 1.4; ui.rule(true); yield 1.8;
  // His hook is empty
  coat(1.1, -3.5); hangs(false); things.swing.fill(.16, 0, 3); hint('lying', 99); yield* flicks(.5); yield out; now.must = () => now.dark > .5; yield 1.5; ear('creak', { at: [.4, .1, -4.2], vol: .6, near: 2 }); yield 1.9;
  // He fills the doorway
  puts(.42, -3.75, PI); poses('lean', { up: -.24 }); him.calm = .5; yield go(...DOOR, .8, .05, true); now.slack = .5; now.eyes = true; yield out; yield 4.2;
  // The doorway is empty
  now.eyes = false; him.shine = 0; hump(); ear('creak', { at: [.3, .1, -4.9], vol: .5, near: 2 }); yield* flicks(.1); yield out; yield 3; yield* foots();
}
/** Behind the board at her feet: no more to be seen of him than the crown of a hat. */
const hump = () => { puts(.3, -4.97, PI); poses('squat', { up: -.92, bend: 58, crane: 40, tip: 20 }); him.target = null; };

// ---------- 2: nothing may stick out ------------------------------------------------------------------------------------------------
function* foots() {
  D.chapter = 2; if (fresh(2)) { stage(2); abed(); hump(); goal('sleep'); yield fade(0, .8); yield .8; } now.must = null; now.eyes = false; him.shine = 0; hint(null); now.way = under; now.why = 'sticksout'; player.extra = 8;
  // The wardrobe opens. While she looks there, something lies down beside her foot
  ear('hinge', { at: [1.3, 1.1, -4.75], vol: .6, rate: .6, near: 2 }); also(eyesTo([1.0, 1.2, -4.7], .9)); yield over(2.7, k => { flat.robe = .42 * ease(k); }); puts(1.05, -6.0, -2.4, -.5); poses('squat', { up: -.9, bend: 58, crane: 40, tip: 20 }); him.target = null; const [fx, fy, fz] = FOOT, claw = him.hand = { L: grips('L', fx + .17, fy + .03, fz - .56, [-.42, -.05, .9], [-.2, -.95, .1]) }; lights(.95, 1.05, -6.85, .3); claw.L.k = 1; yield 2.4;
  goal('foot'); also(eyesTo([.72, .60, -6.12], .6)); start(push(24, .8)); also(over(.6, k => { player.offset.y = .13 * ease(k); })); let got = false; const pulls = start(function* () { yield* use('foot', FOOT, .35, 3, k => { bunk.foot = 1 - k; }); got = true; }()), creeps = (d, s) => { const z = claw.L.to.z; return over(s, k => { claw.L.to.z = lerp(z, fz - .22 - d, ease(k)); claw.L.to.y = fy + .03 + .05 * sin(PI * k); }); };
  for (const d of [.2, .09, 0]) { let t = 0; yield dt => got || (t += dt) > 1.25; if (got) break; ear('feels', { at: claw.L.to, vol: .6, near: 1 }); yield creeps(d, .5); }
  let t = 0; yield dt => got || (t += dt) > .6 + .3 * mercy(); stop(pulls); D.focus = null; goal(null);
  if (!got && !player.still) { kill(under, 'sticksout'); yield () => false; }
  if (!got) { ear('claw', { at: FOOT, vol: .35, near: .8 }); also(over(.5, k => { bunk.curl = k; })); yield creeps(-.12, 1.1); yield 1; bunk.curl = 0; ear('cloth', { at: FOOT, vol: .8 }); yield over(.8, k => { bunk.foot = 1 - k; }); } else { ear('cloth', { vol: 1 }); D.fear = max(D.fear, .7); yield creeps(-.02, .5); yield .35; const p = claw.L.to; for (const [x, z] of [[.02, -.02], [-.14, .04], [-.05, -.12]]) { const a = p.clone(); yield over(.26, k => { p.set(lerp(a.x, fx + .1 + x, ease(k)), fy + .03 + .07 * sin(PI * k), lerp(a.z, fz - .16 + z, ease(k))); }); ear('feels', { at: p, vol: .5, near: 1 }); yield .22; } yield .5; ear('sniff', { at: [.3, .2, -6], vol: .7, near: 1 }); const q0 = claw.L.turn.clone(), q1 = him.palm(Q(), 'L', V(-.70, .12, .62).normalize(), V(-.1, .95, .2).normalize()); him.want({ cL: .1, sL: .7 }, 3); yield over(.8, k => { claw.L.turn.slerpQuaternions(q0, q1, ease(k)); }); yield 1.4; him.want({ cL: .9, sL: 0 }, 2.4); yield .6; }
  yield over(.9, k => { claw.L.to.y = lerp(fy + .03, .1, ease(k)); }); for (const s of [.16, .16, .16, .7]) { ear('tik', { at: [.6, .3, -6.2], vol: .6, near: 1 }); yield s; } also(over(.8, k => { player.offset.y = .13 * (1 - ease(k)); D.zoom = 24 * (1 - ease(k)); })); him.show(false); him.hand = null; D.glow = 0; flat.robe = .42; yield* tucks();
}

/** The hem of the wool goes over her face, or off it, and her fists go with it. */
const wool = (to, s) => { const a = bunk.cover, hands = her.seat.hands, down = [V(.19, .69, -7.27), V(-.19, .69, -7.27)], up = [V(.25, .95, -7.66), V(-.25, .95, -7.66)]; return over(s, k => { k = ease(k); const c = bunk.cover = lerp(a, to, k); hands.forEach((p, i) => { p.lerpVectors(down[i], up[i], c); p.y += .14 * sin(PI * c); }); }); };
// ---------- 3: somebody sits down ---------------------------------------------------------------------------------------------------
function* tucks() {
  D.chapter = 3; if (fresh(3)) { stage(3); abed(); flat.robe = .42; yield fade(0, .8); } now.way = shroud; now.why = 'inbed'; now.slack = .8; player.extra = 8; yield 1;
  // What everybody does at six years old. After a while her hands do it by themselves
  goal('cover'); now.said = null; now.ask = 'cover'; { let t = 0; yield dt => now.said || (t += dt) > 6; } now.ask = now.lift = 0; D.focus = null; goal(null); ear('cloth', { vol: 1 }); him.show(false); yield wool(1, .7); ear('undercloth', { vol: .8 }); sound.wool?.(1, .3); goal('sleep'); yield .8;
  // He goes along under her, from her feet to her head
  for (const [z, up, s] of [[1.5, .03, 1.2], [.95, .05, 1.1], [.5, .06, 1.2]]) { ear('springs', { at: [0, .4, B(z)], vol: .45, near: 1 }); ear('creak', { at: [0, .2, B(z)], vol: .5, near: 1 }); const y = player.offset.y; also(over(.6, k => { bunk.sinks('back', 0, z, -.05 * sin(PI * min(1, k * .75)), .3); player.offset.y = lerp(y, up, ease(k)); player.roll = .035 * sin(PI * k) * (z > 1 ? 1 : -1); })); player.jolt = .12; yield s; }
  ear('rasp', { at: [0, .25, -7.6], vol: .6, muffle: 600, near: .7 }); yield 1.6; also(over(.4, k => { player.offset.y = .06 * (1 - k); })); bunk.sinks('back'); ear('springs', { vol: .4 }); for (let i = 0; i < 3; i++) { ear('tik', { at: [-.75, .05, -6.9], vol: .7, near: 1 }); yield .35; }
  // A hand between the street lamp and the wool. Then all of him
  him.shade = true; puts(-.95, -6.78, 2.79); poses('lean', { up: -.2, cL: .15, sL: .66 }); him.target = null; him.calm = .5; him.shine = 0; const claw = him.hand = { L: grips('L', -.70, .92, -6.95, [.21, -.91, -.34], [1, .55, -.31]) }, l = claw.L.to; claw.L.k = 1; hint('lying', 99); D.fearGoal = .6; also(eyesTo([-.5, 1, -7.14], 1.1)); yield .3; ear('feels', { at: [-.6, .9, -7.3], vol: .5, near: .8 }); yield over(1.7, k => { k = ease(k); l.set(lerp(-.70, -.5, k), lerp(.92, 1.02, k), lerp(-6.95, -7.37, k)); }); him.want({ cL: .42 }, 3.4); yield .5; him.want({ cL: -.08 }, 3.4); yield .6;
  also(glide(.9, [-1.36, 0, -6.99, 2.29])); yield .6; now.must = () => true; yield .7; ear('sniff', { at: [-.25, .95, -7.5], vol: .8, near: .8 }); yield .8;
  // One claw feels who is under it
  { const p = V(-.22, .91, -7.52), a = l.clone(); him.want({ cL: .3 }, 3); yield over(.35, k => { k = ease(k); l.lerpVectors(a, V(-.52, 1.06, -7.40), k); bunk.press(p, k); }); ear('undercloth', { at: p, vol: .6, near: .6 }); yield over(1.4, k => { p.y = .91 - .12 * k; l.y = 1.06 - .11 * k; bunk.press(p, 1); }); yield over(.3, k => { bunk.press(p, 1 - k); }); }
  now.must = null; hint(null); him.hand = null; yield glide(1, [-1.2, -1.1, -6.0]); him.show(false); D.fearGoal = .4; yield .7;
  // Four steps round the bed. Then nothing
  for (const p of [[-1, .1, -5.6], [0, .1, -5.25], [.9, .1, -5.7], [.95, .1, -6.3]]) { ear('heavy', { at: p, vol: 1, near: 1.6 }); player.jolt = .12; yield .9; } yield .5;
  // The weight. It drags the wool off her face, and he has his back to her
  him.shade = false; puts(SITS[0], SITS[1], PI / 2); poses('sit'); him.target = null; him.calm = .5; him.shine = 0; ear('cushion', { vol: 1 }); ear('springs', { vol: .9 }); D.fearGoal = .8; also(weighs(.45, 1.45)); yield .25; ear('cloth', { vol: 1 }); sound.wool?.(0, .2); also(eyesTo([SITS[0], 1.3, SITS[1]], .9)); yield wool(0, .5); yield .2; now.slack = .5; now.must = () => true; hint('still', 99); yield 5.4;
  // He hums. It is the tune from the filling station
  now.must = null; hint('hums', 3.4); now.tune = .5; { let t = 0; yield dt => { t += dt; him.want({ lean: 3 * sin(t * 1.9), cock: 5 * sin(t * 1.9 + .6) }, 6); return t > 3.9; }; } now.tune = 0; him.want({ lean: 0, cock: 0 }, 4); yield .35; hint('tucked', 99); yield .45; now.must = () => true;
  // Then he turns round and does what one does with somebody who will not sleep
  ear('knuckle', { at: him.where('head'), vol: .8, near: 1.4 }); him.want({ twist: 34, turn: 14 }, 1.6); him.target = camera.position; yield 1.5; ear('springs', { vol: .7 }); ear('coat', { at: him.where('coat'), vol: .8 }); also(weighs(.7, 1.45, 0)); him.be('stand', 3.4); him.want({ twist: 0, turn: 0 }, 3); also(eyesTo([.80, 1.46, -7.02], 1.5)); yield glide(1.5, [1.04, 0, -7.16, -PI / 2]); yield .45;
  him.target = V(.05, .7, -7.2); him.want({ up: -.34, bend: 52 }, 2.2); also(glide(.9, [.76, 0, -7.18, -PI / 2])); also(eyesTo([.14, .66, -6.9], 1)); yield .5; const hem = [V(.3, .66, -7.46), V(-.3, .66, -7.46)], { L, R } = him.hand = { L: grips('L', .36, 1.06, -7.24, [-.55, -.80, -.22], [-.2, -.2, -.95]), R: grips('R', .12, 1.08, -7.18, [-.52, -.72, -.46], [0, -.4, -.9]) }; yield over(.8, k => { k = ease(k); L.k = R.k = k; L.to.y = lerp(1.06, .92, k); R.to.y = lerp(1.08, .92, k); }); yield .25; ear('cloth', { vol: .8 });
  bunk.grip('l', .68, 0, hem[0]); bunk.grip('r', .32, 0, hem[1]); yield over(1.7, k => { k = ease(k); hem.forEach((p, i) => { p.y = lerp(.66, .775, k); p.z = lerp(-7.46, -7.575, k); }); L.to.set(lerp(.36, .33, k), lerp(.92, .90, k), lerp(-7.24, -7.42, k)); R.to.set(lerp(.12, .06, k), lerp(.92, .895, k), lerp(-7.18, -7.36, k)); her.seat.hands.forEach(p => { p.y = lerp(.69, .62, k); }); }); yield .5;
  // One hand stays at her collar. The other one makes it smooth, and goes round her: three times on this side, then over her, and three times on that one
  const turns = (f, p, s) => { const q0 = R.turn.clone(), q1 = him.palm(Q(), 'R', V(...f).normalize(), V(...p).normalize()); return over(s, k => { R.turn.slerpQuaternions(q0, q1, ease(k)); }); }; ear('undercloth', { vol: .5 }); also(turns([-.8, -.35, -.2], [0, -1, 0], .4)); yield over(1.2, k => { bunk.sinks('knees', 0, 1.1, .07 * ease(k), .3); R.to.set(lerp(.06, .16, k), lerp(.895, .92, k) + .03 * sin(PI * min(1, k * 2)), lerp(-7.36, -6.72, ease(k))); });
  for (const [i, x] of [.62, .62, .62, -.60, -.60, -.60].entries()) { const z = -7.2 + (i % 3) * .34, range = [1, .8, .6, .5, .42, .35][i], r0 = player.yawRange; if (i === 0) also(turns([-.22, -.97, 0], [-1, 0, 0], .35)); if (i === 3) { ear('coat', { vol: 1 }); ear('springs', { vol: .6 }); him.want({ bend: 64 }, 4); also(weighs(.7, 1.0)); also(glide(.7, [.50, 0, -7.10, -PI / 2])); also(turns([.22, -.97, 0], [1, 0, 0], .6)); also(eyesTo([-.12, .66, -6.9], .7)); also(over(.35, k => { eyes.u.black.value = .8 * ease(k); })); yield .4; also(over(.5, k => { eyes.u.black.value = .8 * (1 - ease(k)); })); } const a = R.to.clone(); yield over(.34, k => { R.to.lerpVectors(a, V(x, .92, z), ease(k)); }); ear('rustle', { at: [x, .5, z], vol: .9, near: 1 }); player.jolt = .1; yield over(.2, k => { R.to.y = lerp(.92, .77, k); player.yawRange = lerp(r0, range, k); }); yield .06; }
  // The seam of his coat goes over her face. Then nobody is there
  now.must = null; hint(null); him.hand = null; ear('springs', { vol: .8 }); ear('coat', { vol: 1 }); him.want({ up: 0, bend: 0 }, 5); also(weighs(.6, 1.05, 0)); yield over(.3, k => { eyes.u.black.value = .97 * ease(k); }); ear('cloth', { vol: 1 }); yield .4; him.show(false); D.fearGoal = .4; yield over(.4, k => { eyes.u.black.value = .97 * (1 - ease(k)); }); yield 2.4; yield* spins();
}

// ---------- 4: the pinwheel ---------------------------------------------------------------------------------------------------------
/** He sits on her shins, and her breath is between them. */
const duel = () => { puts(0, -6.30, PI, .48); poses('squat', { up: -.76, tip: 44, bend: 40, crane: 18 }); him.want({ jaw: 0, snarl: 0 }, 60); him.target = camera.position; him.hand = null; bunk.sinks('he', 0, 1.62, .1, .3); };
function* spins() {
  D.chapter = 4; if (fresh(4)) { stage(4); abed(.35); flat.robe = .42; yield fade(0, .8); } player.yawRange = min(player.yawRange, .35); goal('sleep'); now.eyes = true; now.way = lastbreath; now.why = 'yourbreath'; now.slack = 1; player.extra = 2 * min(3, D.deaths);
  // From the left, where she cannot look
  puts(1.02, -7.62, -PI / 2); poses('lean', { up: -.3 }); him.target = V(0, .8, -7.4); const w = world.wheel; for (let i = 0; i < 3; i++) { ear('tik', { at: [.35, .95, -7.7], vol: .6, near: .5 }); yield .8; }
  const h = him.hand = { L: grips('L', .8, 1.0, -7.45, [-.95, -.2, .1], [0, -.3, -1]) }; h.L.k = 1; w.visible = true; w.position.set(.62, 1.02, -7.4); const p0 = w.position.clone(), p1 = V(...WHEEL); world.side = 0; also(over(1.6, k => { world.side = .5 * k; })); yield over(1.9, k => { k = ease(k); w.position.lerpVectors(p0, p1, k); w.position.y += .05 * sin(PI * k); h.L.to.set(w.position.x + .20, w.position.y - .10, w.position.z + .01); }); ear('thread', { at: WHEEL, vol: .9, near: .8 }); yield .5; const a = h.L.to.clone(); yield over(.4, k => { h.L.to.y = a.y + .1 * k; }); ear('tik', { at: WHEEL, vol: .5, near: .6 }); now.puff = .25; yield .2; now.puff = 0; yield over(.9, k => { h.L.to.set(lerp(a.x, .95, ease(k)), a.y + .1, a.z); }); him.hand = null; him.show(false);
  // Alone with it. The fan turns it, and so does she
  now.fan = ROUND / 2 - 1.19 - 2; now.mouth = true; goal('spin'); hint('spins', 9); const wind = () => now.wind, calm = () => !now.wind; yield wind; yield .3; start(function* () { yield eyesTo(FAN, .5); player.free = false; yield .9; yield eyesTo([0, .9, -7], .5); }()); yield .3; puts(1.7, -5.2, -PI / 2).be('stalk', 5, true); him.target = null; also(go(0, -5.3, 1.05, .06, true)); yield calm;
  // It stands, and he stands behind it
  yield () => wheel.spin < .15; him.be('stand', 4); him.yaw = PI; him.target = w.position; now.must = () => now.calm > 1.8; now.slack = 1.5; yield wind; now.slack = 1; yield .5; him.be('lean', 3); yield calm; yield wind;
  // He looks from the wheel to the fan. He has understood
  yield .7; ear('knuckle', { at: him.where('head'), vol: .9, near: 3 }); him.target = V(...FAN); yield calm; now.must = null; him.be('stalk', 4); yield go(-1.02, -5.4, 1, .06, true); him.be('lean', 4); yield wind; yield .7; { const f = him.hand = { R: grips('R', FAN[0] + .2, FAN[1] + .06, FAN[2] - .28, [-.5, -.2, .8], [0, 0, 1]) }; yield over(.4, k => { f.R.k = ease(k); }); } ear('fanjam', { at: FAN, vol: 1, near: 2 }); for (const [k, s] of [[.7, .1], [.5, .12], [.34, .17], [.2, .25], [.08, .4], [0, .2]]) { things.turns = k; yield s; } ear('knuckle', { at: FAN, vol: .8, near: 2 });
  // From now on only one thing in this room can turn it
  him.hand = null; hint('alone', 99); yield () => wheel.spin < .3; now.calm = 0; now.must = () => now.calm > 1.2; him.be('stalk', 3); him.target = null; yield go(-.95, -5.75, 1, .1, true); yield go(-.95, -6.4, .9, .1, true); ear('heavy', { vol: .7 }); yield fade(.96, .3); ear('springs', { vol: 1 }); duel(); player.pitch = max(player.pitch, .2); player.offset.y = .012; yield .55; yield fade(0, .35);
  D.fearGoal = 1; him.face = { to: V(0, .98, -7.02), k: .4 }; let t = 0; yield dt => { t += dt; him.face.to.z = -7.02 - .02 * t; return t > 4.5 && player.air < .17 || t > 9; }; yield* calls();
}

// ---------- 5: the telephone --------------------------------------------------------------------------------------------------------
/** The pinwheel leans over in the wool, and she sees past it. */
const tips = k => { world.wheel.position.set(WHEEL[0] - .15 * k, WHEEL[1] - .05 * k, WHEEL[2] + .06 * k); world.wheel.rotation.z = -.62 * k; };
function* calls() {
  D.chapter = 5; const back = again(5); if (fresh(5)) { stage(5); abed(.35); flat.robe = .42; world.side = .5; if (back) { puts(KNEEL[0], KNEEL[2], KNEEL[3]); poses('squat', KNEELS); him.target = things.phone.position; him.hand = rests(1); things.place(V(...PHONES), PI); bunk.sinks('phone', 0, .86, .04, .16); lays(); tips(1); } else duel(); yield fade(0, .8); if (!back) yield 1.2; } now.way = lastbreath; now.why = mercy() ? 'either' : 'rings'; now.slack = 1; now.must = null; now.eyes = true; hint(null); player.yawRange = .5; player.extra = 2 * min(3, D.deaths);
  if (back) { goal('phone'); return yield* lap(); }
  ahead(road); // It rings. The plug lies on the floor
  now.bell = 0; ear('gasp', { vol: .8 }); player.air = max(player.air, .3); him.face = null; him.target = V(.35, 1.2, -4); ear('knuckle', { at: him.where('head'), vol: 1, near: 2 }); yield .7; goal('phone'); yield .9;
  bunk.sinks('he'); ear('springs', { vol: .7 }); also(over(.5, k => tips(ease(k)))); him.be('stalk', 5); him.target = null; yield glide(.8, [.95, 0, -6.1, 0]); yield go(.95, -5.3, 1.6, .1, true); yield go(.35, -4.5, 1.6, .1, true); him.want({ up: -.24 }, 6); yield go(.35, -3.3, 1.5, .08, true); yield glide(.4, [.35, 0, -3.3, -PI / 2]); him.be('stand', 4); him.target = things.phone.position; him.want({ cock: 16 }, 3); yield 1.6;
  // He does not lift the receiver. He takes all of it
  him.be('lean', 4); const at = V(), f = him.hand = { L: grips('L', PHONE.at[0] + .16, PHONE.h + .1, PHONE.at[1] - .1, [-.8, -.5, .1], [0, -.4, 1]), R: grips('R', PHONE.at[0] + .16, PHONE.h + .1, PHONE.at[1] + .1, [-.8, -.5, -.1], [0, -.4, -1]) }; yield over(.5, k => { f.R.k = f.L.k = ease(k); }); let holds = true, high = 1.08; const carries = start(function* () { yield () => { if (!holds) return true; const s = sin(him.yaw), c = Math.cos(him.yaw); at.set(him.x + s * .48, high, him.z + c * .48); f.L.to.set(at.x - c * .16 - s * .12, at.y + .02, at.z + s * .16 - c * .12); f.R.to.set(at.x + c * .16 - s * .12, at.y + .02, at.z - s * .16 - c * .12); f.L.turn.copy(him.palm(Q(), 'L', V(s, -.2, c).normalize(), V(c, 0, -s))); f.R.turn.copy(him.palm(Q(), 'R', V(s, -.2, c).normalize(), V(-c, 0, s))); things.place(at, him.yaw); return false; }; }());
  him.be('stalk', 4); him.target = null; lamp.left = lamp.stays; also(over(.8, k => { high = lerp(1.08, 1.5, ease(k)); })); yield glide(.7, [.66, 0, -3.36, -PI / 2]); him.want({ cock: 24, nod: -8 }, 3); yield 1.2; also(over(.7, k => { high = lerp(1.5, 1.08, ease(k)); })); him.want({ cock: 0, nod: 0 }, 3); yield glide(.6, [.45, 0, -3.4, PI]); him.want({ up: -.24 }, 6); yield go(...DOOR, 1.1, .05, true); him.target = camera.position; yield () => now.bell % 5 < 1.6; yield 1.3; him.be('stalk', 4); yield go(.98, -5.4, 1.4, .1, true); yield go(.98, -6.5, 1.3, .1, true);
  // On her lap. It weighs something
  him.be('squat', 4.5); him.want(KNEELS, 3.2); him.target = things.phone.position; ear('bump', { at: him.where('claw'), vol: .8, near: 2 }); ear('coat', { at: him.where('coat'), vol: .8 }); holds = false; stop(carries); also(glide(.7, KNEEL)); { const a = things.phone.position.clone(), b = V(...PHONES), y = things.phone.rotation.y; yield over(1, k => { k = ease(k); at.lerpVectors(a, b, k); at.y += .12 * sin(PI * k); things.place(at, y + around(PI - y) * k); f.L.to.set(at.x + .16, at.y + .10, at.z - .12); f.R.to.set(at.x + .18, at.y + .10, at.z + .12); }); } ear('cartondown', { at: PHONES, vol: .4, near: 1 }); bunk.sinks('phone', 0, .86, .04, .16); { const a = f.L.to.clone(), b = f.R.to.clone(), q = [f.L.turn.clone(), f.R.turn.clone()], r = rests(); lays(); yield over(.6, k => { k = ease(k); f.L.to.lerpVectors(a, r.L.to, k); f.R.to.lerpVectors(b, r.R.to, k); f.L.to.y += .07 * sin(PI * k); f.R.to.y += .07 * sin(PI * k); f.L.turn.slerpQuaternions(q[0], r.L.turn, k); f.R.turn.slerpQuaternions(q[1], r.R.turn, k); }); } yield* lap();
}
/** The plug lies beside the wheel, where the light is: it rings, and it is connected to nothing. */
const lays = () => { const p = V(.15, .775, -7.14); things.lays(p); ear('plugdrop', { at: p, vol: .5, near: .8 }); };
/** Both keys of the game. The goal says one thing, the whole night has said the other. Each ring is weaker, and so are his eyes: to hold still wears both of them out. */
function* lap() {
  now.said = null; now.ask = 'phone'; now.loud = 1; now.bell = 4.4; now.must = () => now.quiet > 1.6; let n = 0; const ends = start(function* () { yield () => now.said === 'phone'; stop(rest); yield* says(); }()); let rest = start(function* () { for (; n < 3; n++) { yield () => now.bell % 5 < .1; him.target = things.phone.position; him.want({ cock: 0 }, 9); if (!n) { yield .3; hint('rings', 6); } if (n === 1) { him.want({ bend: 54, jaw: .35 }, 3); ear('rasp', { at: him.where('head'), vol: .7, near: 1 }); } if (n === 2) { yield .7; break; } yield () => now.quiet > .1; now.loud = [.7, .45][n]; him.want({ bend: 44, jaw: 0 }, 2); yield .3; ear('knuckle', { at: him.where('head'), vol: .6, near: 1 }); him.target = camera.position; him.want({ cock: n ? -16 : 14 }, 5); yield 2.3; } now.bell = null; now.ask = 0; D.focus = null; stop(ends); yield* silent(); }()); yield () => false;
}

// ---------- how it ends -------------------------------------------------------------------------------------------------------------
/** She says it. He has no voice of his own, and somebody has to. */
function* says() {
  now.bell = null; now.must = null; goal(null); hint(null); ear('pickup', { at: PHONES, vol: .9, near: .8 }); him.target = camera.position; him.want({ bend: 40, cock: 12 }, 2); him.shine = 0; now.eyes = false;
  // He holds it to her ear himself, the way one holds a cup for somebody who is ill
  { const a = V(PHONES[0], PHONES[1] + .13, PHONES[2]), b = V(.20, .84, -7.42), p = a.clone(), q0 = Q().setFromEuler(new T.Euler(0, PI, 0)), q1 = Q().setFromEuler(new T.Euler(.5, -PI / 2 + .35, .25)), q = q0.clone(), f = him.hand = { L: grips('L', .3, .98, -7.0, [-.95, -.25, -.2], [0, -.5, -1]), R: rests(1).R }; things.lifts(p, q); also(over(.8, k => { f.L.k = min(1, k * 3); k = ease(k); p.lerpVectors(a, b, k); p.y += .06 * sin(PI * k); q.slerpQuaternions(q0, q1, k); f.L.to.set(p.x + .21, p.y + .07, p.z + .07); })); }
  yield .8; now.line = .8; yield .4; say('firstnight'); yield 4.6; goal('tell'); now.said = null; now.ask = 'tell'; let quiet = 0; yield dt => { quiet = player.still ? quiet + dt : 0; return now.said || quiet > 5; };
  now.ask = 0; D.focus = null; goal(null); if (!now.said) { say('anyone'); yield 2.8; now.line = 0; ear('hangup', { at: things.receiver.getWorldPosition(V()), vol: .9, near: .8 }); him.hand = null; things.lifts(null); return yield* silent(); }
  say('onemore'); yield 1; now.line = 0; eyes.u.black.value = 1; sound.hush(.4, .1); ui.say(null); ui.rule(false); hands(false); D.taught = false; him.show(false); yield 1.4; sound.hush(1, .3); D.dread = 0; yield* travel(road, 2);
}
/** She lets it ring. Then nothing moves in this room any more, and he goes out like a lamp. */
function* silent() {
  goal(null); hint(null); now.must = () => true; now.slack = .8; now.eyes = false; him.shine = .8; him.target = camera.position; him.face = null; player.air = max(player.air, .25); const keeps = start(function* () { yield () => { player.air = max(player.air, .2); return false; }; }()); yield 1.4; him.target = things.phone.position; yield .7; him.target = world.wheel.position; yield .7; him.target = camera.position; yield .8; now.must = null; him.shine = 0; ear('relayoff', { at: him.where('head'), vol: .25, near: 1 }); him.calm = 1; yield 2.4;
  him.be('stand', 3); him.hand = null; ear('coat', { at: him.where('coat'), vol: .8 }); yield fade(1, .5); him.show(false); things.last(true); things.lays(null); things.place(); bunk.sinks('phone'); lamp.put(); yield 1.4; also(eyesTo([.35, 1.35, -4.2], .1)); yield fade(0, .4); yield 1; yield* flicks(.2); yield out; yield 1.4;
  // It gets light
  also(over(5, k => { world.street = 1 - k; world.sun = ease(k); flat.wind = .1 + .5 * k; })); yield 2.5; ear('dawnbird', { at: [-6, 2.5, -6], vol: .8, near: 6 }); yield 2.5; goal('free'); yield () => !player.still; goal(null); stop(keeps); ear('exhale', { vol: 1 }); ui.rule(false); D.taught = false; D.fearGoal = 0; now.puff = .8; yield 1.6; now.puff = 0; now.fan = 0; things.swing.fill(.12); yield 1.2; now.puff = .6; say('swingsnow'); yield 3.4; { const t0 = eyes.u.white.value; yield over(1.4, k => { eyes.u.white.value = lerp(t0, 1, ease(k)); }); } eyes.u.black.value = 1; eyes.u.white.value = 0; yield* closes();
}
function* closes() { goal(null); ui.say(null); ui.rule(false); eyes.u.black.value = 1; him.show(false); ui.card(true); yield 3.6; ui.card(false); D.state = 'end'; ui.menu('end', { seconds: D.played, deaths: D.deaths, said: false }); document.exitPointerLock?.(); things.swing.fill(.08); hands(false); yield fade(0, 3); yield () => false; }

// ---------- how he kills her here ---------------------------------------------------------------------------------------------------
/** From inside the coat: her own hall, her own locked door, and the light goes out because nothing moves. */
function* embrace() {
  const h = loose(64), d = Math.hypot(him.x - h.pos.x, him.z - h.pos.z), a = Math.atan2(him.x - h.pos.x, him.z - h.pos.z), x = max(-.1, h.pos.x), z = h.pos.z; lamp.put(9, true); him.target = h.pos; him.shine = 1; him.be('lean', 14); him.want({ jaw: .5, snarl: .6 }, 16); him.yaw = a + PI; lights((x + him.x) / 2, 1.5, (z + him.z) / 2, .5); ear('knuckle', { at: him.where('head'), vol: 1.2, over: true }); yield h.to({ yaw: h.yaw + around(Math.atan2(h.pos.x - him.x, h.pos.z - him.z) - h.yaw), pitch: .12 }, .16);
  const f = him.hand = { L: grips('L', x, 1.42, z, [Math.sin(a + PI), .1, Math.cos(a + PI)], [0, -1, 0]) }; f.L.to.set(lerp(him.x, x, .62), 1.44, lerp(him.z, z, .62)); yield over(.16, k => { f.L.k = ease(k); }); ear('caught', { vol: .8 }); ear('gasp', { vol: 1 }); her.act('push'); yield .2; him.be('hug', 9); him.want({ wrap: 0, fold: .5 }, 12); him.hand = null; ear('rustle', { vol: 1 }); ear('coat', { vol: 1 }); him.yaw = -PI / 2; yield h.to({ x: HE[0] - .16, z: HE[1] + .02, y: 1.5, yaw: PI / 2 + .35, pitch: -.05, roll: .06 }, .24 + .06 * d); him.want({ wrap: 1, fold: 0 }, 5); him.shine = 0; D.glow = 0; ear('undercloth', { vol: .9 });
  yield over(.7, k => { eyes.u.black.value = .93 * ease(min(1, k * 1.6)); h.yaw = PI / 2 + .35 - .2 * k; h.set(); }); yield .7; lamp.put(); eyes.u.black.value = 1; yield .5; ear('snap', { vol: .9, over: true, muffle: 900 }); yield .5; ear('last', { vol: .9, over: true }); yield 1.1; him.show(false);
}
/** Under her own bed. */
function* under() {
  const h = loose(64), x = h.pos.x, z = h.pos.z; ear('caught', { vol: .8 }); her.act('claws'); yield .4; ear('wrapped', { vol: 1 }); yield h.to({ z: z + .45, y: .74, pitch: .7 }, .22, k => k * k); yield .2; ear('nails', { vol: 1 }); ear('haul', { vol: 1 }); yield h.to({ z: z + 1.1, x: x + .3, pitch: 1.0, roll: .3 }, .35); yield h.to({ x: .84, y: .16, z: z + 1.3, pitch: .1, roll: .5, yaw: PI / 2 + .5 }, .3, k => k * k); ear('thud', { vol: 1.1 }); her.seat = null; yield .25;
  puts(-.62, z + 1.32, PI / 2, -1.0); poses('crawl', { jaw: .1 }); him.target = V(3, .16, z + 1.3); him.shine = 1; lights(.52, .22, z + 1.16, .4); yield h.to({ yaw: PI / 2, pitch: 0, roll: .22 }, .5); yield .35; ear('haul', { vol: .8 }); ear('nails', { vol: .9 }); yield h.to({ x: .63, roll: .1 }, .5, k => k * k); him.want({ jaw: .9, snarl: 1, cock: 24 }, 5); ear('rasp', { at: him.where('head'), vol: 1, near: 1 }); yield .55; ear('stab', { vol: 1.1, over: true }); eyes.u.gore.value = .6; yield* dies(1.4);
}
/** The blanket goes up over her eyes, and he sews it shut. No blow at all. */
function* shroud() {
  const h = loose(62), dark = bunk.cover > .5, kneel = () => { puts(-.62, -6.95, 1.6); poses('squat', { up: -.30, bend: 20 }); }; ear('coat', { at: V(lerp(him.x, -.5, .6), 1, lerp(him.z, -7.2, .6)), vol: 1.1, near: 2 }); yield .35; kneel(); him.target = h.pos; her.act('gasp');
  if (!dark) { him.shine = .8; lights(-.30, 1.16, -7.25, .45); ear('knuckle', { at: him.where('head'), vol: 1.1, over: true }); yield h.to({ pitch: .32, yaw: h.yaw + around(player.yawTo(-.5, -6.95) - h.yaw), roll: -.05 }, .2); yield .4; } him.shade = true; bunk.press(null);
  him.shine = 0; D.glow = world.face.intensity = 0; bunk.grip('l', .68, 0, V(.24, .78, -7.6)); bunk.grip('r', .32, 0, V(-.24, .78, -7.6)); her.seat = null; ear('undercloth', { vol: 1 }); bunk.dome.visible = true; world.street = .55; h.pitch = .28; h.yaw = PI - .32; h.set(); him.target = V(0, .8, -7.64); const l = (him.hand = { L: grips('L', -.74, 1.22, -7.34, [.9, -.2, 0], [0, -1, 0]) }).L.to; him.hand.L.k = 1; her.act('push');
  yield over(1.3, k => { h.roll = .025 * sin(k * 20); h.set(); k = ease(k); l.set(lerp(-.74, -.64, k), lerp(1.22, 1.13, k), lerp(-7.34, -7.40, k)); }); for (let i = 0; i < 3; i++) { ear('sew', { vol: 1 }); yield over(.62, k => { const d = sin(PI * k); l.set(-.64 + .07 * d, 1.13 - .05 * d, -7.40 - .02 * d); h.roll = .02 * sin(k * 9 + i); h.set(); }); yield .1; eyes.u.gone.value = i * .25; }
  // The last one comes all the way through
  ear('stab', { vol: .9, over: true }); him.shade = false; her.act('claws'); yield over(.22, k => { k = ease(k); l.set(lerp(-.64, -.48, k), lerp(1.13, 1.03, k), lerp(-7.40, -7.48, k)); }); yield .3; eyes.u.black.value = 1; yield* dies(1);
}
/** His hand on her chest, and all the breath she has goes out through the pinwheel. */
function* lastbreath() {
  const h = loose(62); him.shine = 1; him.target = h.pos; ear('knuckle', { vol: 1 }); if (away_() > 1.4 || abs(him.x) > .5) { yield fade(1, .12); duel(); him.target = h.pos; yield .15; yield fade(0, .12); } const f = him.hand = { R: grips('R', .12, .92, -7.0, [-.1, -.5, -.9], [0, -1, 0]) }; yield over(.5, k => { f.R.k = ease(k); }); ear('springs', { vol: 1 }); him.want({ jaw: .25, snarl: .3 }, 3); now.puff = 1.6; ear('exhale', { vol: 1.2 }); yield h.to({ y: h.pos.y - .03, pitch: h.pitch + .10 }, .5); yield .9;
  // Now it stands still
  f.L = grips('L', -.62, 1.06, -7.12, [.75, -.30, -.60], [.2, -.7, -.7]); yield over(.35, k => { f.L.k = ease(k); }); yield over(.45, k => { k = ease(k); f.L.to.set(lerp(-.62, -.20, k), lerp(1.06, .80, k), lerp(-7.12, -7.46, k)); f.L.turn.slerp(him.palm(Q(), 'L', V(.93, .10, -.36).normalize(), V(-.1, -.35, -.93).normalize()), k); }); now.puff = 0; ear('undercloth', { vol: 1.1, over: true }); sound.hush(.25, .15); her.seat = null; her.act('claws'); him.want({ jaw: 0, snarl: 0, cock: 14 }, 2); start(function* () { yield over(2.6, k => { eyes.u.gone.value = k; }); }()); yield over(2.3, k => { h.roll = .05 * sin(k * 26) * (1 - k); h.pitch += .0009; h.set(); }); yield* dies(1.4);
}
/** Something shines on him just there: at once, not in a while. */
const lights = (x, y, z, k) => { world.face.position.set(x, y, z); D.glow = world.face.intensity = k; };
const away_ = () => Math.hypot(him.x - EYE[0], him.z - EYE[2]);

/** What becomes of her: one coat too many, with boots under it. Or somebody who sleeps with the blanket over her face, and a pinwheel that only the fan turns now. */
function grave() {
  const hung = now.way === embrace, part = D.chapter; home.reset(); if (hung) { stage(0); hangs(false); him.show(false); things.jacket(false); flat.door = 0; flat.bolt = 1; lamp.put(9, true); things.swing.fill(.05); her.body.visible = true; her.sack(1); her.stand(0); her.alive(0); D.showHer = { x: 1.1, z: HOOKS[2], yaw: -PI / 2, y: .17, bob: 0 }; }
  else { stage(5); bunk.lies = 1; him.show(false); world.wheel.visible = part > 3; things.turns = 1; now.eyes = now.mouth = false; bunk.shroud(true); D.showHer = { x: 0, z: -7, yaw: 0, y: -4, bob: 0 }; }
  const [a, b, l] = hung ? [V(-.46, 1.45, -.42), V(-.36, 1.42, -.55), V(1.07, 1.22, -1.12)] : [V(-1.45, 1.4, -5.75), V(-1.35, 1.34, -5.9), V(1.0, .66, -7.7)]; player.x = a.x; player.z = a.z; player.cine = { pos: a.clone(), look: l, fov: hung ? 60 : 52 }; start(function* () { yield over(16, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }());
}

export const home = {
  id: 'home', needs: [...Home.needs], map, starts: START, scenes: [comes, sleeps, foots, tucks, spins, calls], stage, tick, air, bodies: [], now, lamp, wheel, echo: { step: 'yard', hall: 'office', bedroom: 'office' }, spot: { ...SPOT, phone: PHONES },
  build(assets) { world = this.world = new Home(renderer, assets); ({ flat, bunk, things } = world); },
  show(on) { world.wheel.visible = on; if (on) puts(0, -5.4, 0); }, reset() { her.reach(null, 0); player.offset.set(0, 0, 0); player.roll = 0; now.must = now.bell = null; now.ask = now.line = 0; bunk.cover = 0; bunk.dome.visible = false; bunk.press(null); him.shade = false; sound.wool?.(0, 0); her.body.visible = false; things.lifts(null); }, leave() { her.shirt.value = 0; him.shade = false; him.show(false); sound.wool?.(0, 0); D.lamp = null; }, grave, kept: () => [], ground: () => 'step', find: () => null, draw(dt) { world.update(dt, camera); },
};
