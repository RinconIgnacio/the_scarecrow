import * as T from 'three';
import { Dancer, Woman } from './folk.js';
import { D, V, again, around, away, bed, both, camera, clamp, ear, ease, eyes, face, fade, from, go, goal, hands, her, him, hint, lerp, mercy, over, player, push, renderer, say, send, sound, stare, start, stepTo, stop, tells, travel, turnTo, use } from './director.js';
import { WAYS, kill, loose } from './kill.js';
import { LINES } from './lines.js';
import { crossing } from './crossing.js';
import { EYE } from './player.js';
import { BACK, Busy, DANCER, FAMILY, FRAMES, HOOK, IN, LAMPS, OUT, SHOP, SIDE, SOCKET, SPOT, START, Sensors, VAN, WOMAN, hisBack, map, track } from './station-map.js';
import { Station } from './station-world.js';
import { cross } from './kept.js';
import { photograph } from './photo.js';
import { ui } from './ui.js';
import { van } from './van.js';

// One more box. A filling station at night: an old woman behind a window, a dancing man of red nylon, and lamps that only see what moves. Everything here moves until he comes.
const { abs, hypot, sin, cos, PI } = Math, FULL = 60, FILLS = 8, HORN = SHOP.speaker, SIDE_ = BACK[2], TOP = V(DANCER[0], 2.4, DANCER[2]); // litres, seconds for them, her loudspeaker, where she stands at the pump, and what he runs to
/** What goes on here by itself. quiet: the whole place holds its breath. fan: the dancer has air. pumps: the drums turn. waves: the old woman lifts her hand. engine: the van runs. holds: he has the nozzle, hugs: he has the dancer. grips: he is after her hand, shut: how far his claw has closed on it, held: he has had it */
const now = {}, sensors = new Sensors(), hand = V(), who = [];
const HANGS = .028; // how crooked the eighth frame hangs
let world, woman, dancer, picture, busy = null, talks = 0;

function stage(n) {
  const night = n > 1, up = n > 3; D.chapter = n; Object.assign(D, { torch: 0, storm: 0, stormGoal: 0, sacked: false, taught: night, dread: night ? .4 : .08, watch: null, glow: 0 }); Object.assign(now, { quiet: +night, fan: +up, pumps: 0, waves: +(n < 2), engine: 0, holds: false, leaps: false, hugs: n > 4, grips: false, shut: 0, held: false }); ui.rule(night); busy = null; talks = 0;
  if (!bare) lays(); van.out(); world.gloom = n > 2 ? 1 : .5; /* from here on she has to find her way without a lamp */ world.window(night ? .55 : 1); world.sign(+!night); world.van(0); world.vanAt(...VAN, PI); world.box(n < 2); world.nozzle('pump'); world.counter(night ? FULL : 0); world.plug(+up); sensors.told.fill(null); sensors.left.fill(0); sensors.was = null; LAMPS.forEach((_, i) => world.lamp(i, 0));
  woman.still = false; woman.wave = now.waves; woman.busy = 1; if (night) { woman.wave = 1; woman.update(.4); } woman.still = night; dancer.air = +up; dancer.hug = n > 4 ? .8 : 0; dancer.lie(); if (up) for (let i = 0; i < 40; i++) dancer.update(.1); /* he is on his feet already, or folded up already */ her.carry = null; her.seat = null; him.show(false); picture.visible = n > 4; picture.rotation.z = HANGS;
}

// ---------- the place itself -------------------------------------------------------------------------------------------------------------
export const lamp = (i, on) => { const l = LAMPS[i]; world.lamp(i, +on); ear(on ? 'relay' : 'relayoff', { at: [l.x, l.y, l.z], vol: 1.1, near: 7 }); };
/** One after the other, nobody talks over anybody. horn: it is the old woman, out of her loudspeaker */
const tell = (id, horn) => { const at = Math.max(D.time, talks); talks = at + LINES[id][2] + .25; start(function* () { yield () => D.time >= at; if (horn) ear('speaker0', { at: HORN, vol: 1, near: 6 }); say(id); }()); };
const reaches = p => { const at = V(...p); return k => her.reach(at, Math.min(1, k * 2.4)); }, lets = () => her.reach(null, 0);
/** She walks there by herself, round whatever is in the way. */
const walks = (x, z, v = 1.7) => { const path = map.route(player.x, player.z, x, z); return dt => { const [a, b] = path[0], d = hypot(a - player.x, b - player.z), k = Math.min(d, v * dt); if (d > 1e-4) { player.x += (a - player.x) / d * k; player.z += (b - player.z) / d * k; } if (d - k < .02) path.shift(); return !path.length; }; };

function tick(dt) {
  if (!woman.still) woman.wave += (now.waves - woman.wave) * (1 - Math.exp(-3.5 * dt)); woman.look(camera.position); dancer.air += clamp(now.fan - dancer.air, -dt / 2.6, dt / .9); if (!van.seated) player.eye = EYE + world.high(player.x, player.z); if (him.g.visible && !D.cutting && !now.leaps) him.y = world.high(him.x, him.z);
  if (now.grips) claw(); else if (!D.cutting) { const near = him.g.visible && away() < 4.5; D.glow = near ? now.leaps ? 1.4 : sensors.lit(0) && sensors.under(him.x, him.z) === 0 || sensors.lit(0) && away() < 2 ? .9 : D.chapter === 2 && him.shine > .8 ? .85 : .3 : 0; /* when he looks at her under no lamp at all, there have to be more than two eyes */ if (near && !now.leaps) { const h = him.where('head'); world.face.position.set(lerp(h.x, player.x, .55), h.y - .35, lerp(h.z, player.z, .55)); } }
  // Whoever does what the screen says and holds still from the first lamp to the last must not choke on it. She shakes, she does not gasp
  if (D.chapter === 2) player.air = Math.max(player.air, .2);
  // The lamps only see what moves
  who.length = 0; who.push(van.seated ? [van.x, van.z, +(van.speed > .3)] : [player.x, player.z, player.cine ? 0 : player.moves]); if (him.g.visible && him.speed > .3 && D.chapter !== 3) who.push([him.x, him.z, 1]); /* while she creeps past him the light is hers alone */ if (!woman.still && woman.wave > .25) who.push([WOMAN[0], WOMAN[2] + 1.6, 1]); for (const [i, on] of sensors.step(dt, who)) lamp(i, on);
  if (now.holds) { hand.setFromMatrixPosition(world.hold.matrixWorld); world.settle(dt * .9); } if (now.hugs) dancer.side = Math.atan2(him.x - DANCER[0], him.z - DANCER[2]); /* the nylon falls over his shoulder, wherever he stands */ if (now.hugs && him.hand?.L && him.hand.R) { const c = dancer.chest, s = sin(him.yaw), k = cos(him.yaw); him.hand.L.to.set(c.x + k * .26 + s * .1, c.y + .12, c.z - s * .26 + k * .1); him.hand.R.to.set(c.x - k * .26 + s * .1, c.y - .1, c.z + s * .26 + k * .1); }
}
function air() {
  const loud = 1 - now.quiet, quick = now.quiet ? .06 : 1.5; bed('crickets', loud * .5, { fade: quick }); bed('humming', loud * (D.chapter === 1 ? .34 : 0), { at: HORN, near: 4, fade: quick }); bed('wind', .06 + .07 * now.quiet); bed('lamps', loud * .10, { fade: quick }); bed('blower', dancer.air * .8, { at: [DANCER[0], 1, DANCER[2]], near: 6, fade: .2 });
  bed('drums', now.pumps * .6, { at: HOOK, near: 2.5, fade: .12 }); bed('engine', now.engine * .7, { fade: .25 }); bed('driving', van.seated ? clamp(van.speed / 12, 0, 1) * .6 : 0, { fade: .3 }); bed('gravel', van.seated && van.speed > 1 && player.z > 6.2 ? .5 : 0, { fade: .3 });
}

// ---------- the van rolls in -------------------------------------------------------------------------------------------------------------------
/** Along a line of points. side: metres she steers off it, to the right. */
const rolls = (line, m, side = 0) => dt => { const [x, z, yaw] = line.at(m), turn = around(yaw - van.yaw) / Math.max(dt, 1e-3); van.at(x - cos(yaw) * side, z + sin(yaw) * side, yaw); van.cab.wheel += (clamp(-turn * 1.1 + van.turn * .2, -1, 1) - van.cab.wheel) * (1 - Math.exp(-8 * dt)); van.cab.sway = [-turn * van.speed * .07, van.speed * .006 * sin(D.time * 7)]; };
function* arrive() {
  const line = track(IN); let m = 0; van.sit(world.scene, ...line.at(0), 1.1); van.speed = 9; now.engine = 1; world.van(1); start(function* () { yield fade(0, 1.3); }()); goal('help');
  yield dt => { const rest = line.length - m; van.speed = Math.min(9, Math.sqrt(3.8 * Math.max(0, rest)) + .2); m += van.speed * dt; rolls(line, m)(dt); return rest < .04; }; van.speed = 0; player.jolt = .25; yield .7;
  now.engine = 0; world.van(0); ear('relayoff', { vol: .5 }); yield 1.2; yield fade(1, .4); ear('vandoor0', { vol: .8 }); van.out(); world.vanAt(...VAN, PI); player.put(...START[1]); yield .5; ear('vandoor1', { vol: .8 }); yield* errands();
}

// ---------- everybody is so kind here -------------------------------------------------------------------------------------------------------------
function* errands() {
  D.chapter = 1; start(function* () { yield fade(0, .8); }()); goal('help'); yield () => from(HORN[0], HORN[2]) < 6.2; tell('lamps', true); start(function* () { yield 2; now.waves = 0; }()); yield () => D.time > talks - .4; goal('lastbox');
  yield* use('lastbox', SPOT.lastbox, .35, 1.9, reaches(SPOT.lastbox)); lets(); world.box(false); her.carry = 'box'; ear('rustle', { vol: .5 }); ear('strawfall', { at: SPOT.lastbox, vol: 1, near: 3 }); tell('light'); goal('load');
  yield* use('load', SPOT.load, .4, 1.9); her.carry = null; ear('vandoor0', { at: SPOT.load, vol: .9, near: 4 }); start(function* () { yield .8; ear('vandoor1', { at: SPOT.load, vol: .9, near: 4 }); }()); now.waves = 1; tell('plugin', true); goal('dancer');
  start(function* () { yield 3; now.waves = 0; yield 2.5; sensors.told[5] = 1; yield 2.4; sensors.told[5] = null; }()); // far out a light goes on, and nobody is under it
  yield* use('dancer', SPOT.dancer, .5, 1.35, reaches(SOCKET)); lets(); D.goalId = null; yield* plugs(); yield* rises(); tell('tank', true); goal('fill'); D.goalId = 'nozzle'; /* one goal from here on, only the cross moves */
  yield* use('nozzle', SPOT.nozzle, .35, 2, reaches(HOOK)); lets(); world.nozzle('hand'); her.carry = 'nozzle'; ear('hose', { at: HOOK, vol: .7, near: 3 }); D.goalId = 'fill'; yield* fills();
  D.goalId = 'hook'; now.waves = 1; yield* use('hook', SPOT.hook, .35, 2, reaches(HOOK)); lets(); her.carry = null; world.nozzle('pump'); ear('hose', { at: HOOK, vol: 1.2, near: 3 }); yield* lamps();
}
function* plugs() { ear('plug0', { at: SOCKET, vol: 1, near: 3 }); yield over(.16, k => world.plug(k)); player.jolt = .3; now.fan = 1; }
/** He stands up, six metres of him. */
function* rises() { hands(false); ear('flap', { at: [DANCER[0], 2, DANCER[2]], vol: 1, near: 6 }); yield turnTo(DANCER[0], 3.1, DANCER[2], .8); ear('flap', { at: [DANCER[0], 4, DANCER[2]], vol: 1, near: 6 }); yield 1.7; hands(true); }
/** Eight seconds at the tank with nothing to do but look round. Somebody uses them. */
function* fills() {
  yield* use('fill', SPOT.fill, .3, 1.9, reaches(SPOT.fill)); lets(); her.carry = null; world.nozzle('van'); ear('metal', { at: SPOT.fill, vol: .4, near: 3 }); let t = 0, step = 0; const at = [[1.2, () => { sensors.told[5] = 1; }], [3.4, () => { sensors.told[5] = null; }], [4.5, () => start(function* () { D.goalId = null; yield* sinks(); D.goalId = 'fill'; }())], [7.2, () => { now.waves = 1; }]]; /* while he folds up there is nothing on the glass */
  start(function* () { hands(false); yield turnTo(1.6, 1.75, -9, 1.3); hands(true); }());
  yield dt => { const [x, , z] = SPOT.fill, near = from(x, z) < 2.4 && !player.still; D.doing = 'fill'; D.focus = near && D.goalId ? t / FILLS : null; now.pumps = +(near && (player.use || !D.goalId)); if (now.pumps) t += dt; world.counter(Math.min(1, t / FILLS) * FULL); while (at[step] && t > at[step][0]) at[step++][1](); return t >= FILLS; };
  now.pumps = 0; D.focus = null; player.use = false; ear('nozzleoff', { at: SPOT.fill, vol: 1, near: 3 }); world.nozzle('hand'); her.carry = 'nozzle';
}
/** The plug is out, and nobody stands there. */
function* sinks() { ear('plug1', { at: SOCKET, vol: 1.1, near: 4 }); start(function* () { yield over(.2, k => world.plug(1 - k)); }()); now.fan = 0; yield .4; ear('sag', { at: [DANCER[0], 2, DANCER[2]], vol: 1.1, near: 6 }); hands(false); yield turnTo(DANCER[0], 2.7, DANCER[2], .8); yield .7; tell('unplug'); yield 1.1; hands(true); }

// ---------- the last sound was the nozzle -----------------------------------------------------------------------------------------------------
/** What he sees of her. near: he is so close that standing still is not enough, she has to be a scarecrow. True when it was too much. */
const watched = grace => { let off = 0; return (dt, near) => { if (player.moves > .1 || player.gasp || near && !player.still) off += dt * (player.moves > .5 ? 2.2 : 1); else off = Math.max(0, off - dt); return off > grace + Math.min(1.2, mercy() * .4); }; };
/** Lamp i, and there he stands. He only ever moves in the dark. */
function* stands(i, s, looks) { const l = LAMPS[i]; him.show().at(l.x, l.z, Math.atan2(player.x - l.x, player.z - l.z)); looks(); sensors.told[i] = 1; yield s; sensors.told[i] = 0; him.show(false); }
/** Claws on tar, from one lamp to the next. */
function* comes(a, b, s) { const p = LAMPS[a], q = LAMPS[b]; ear('wing', { at: [p.x, 2, p.z], vol: .6, near: 6 }); for (let i = 1; i < 5; i++) { yield s / 5; ear('claw', { at: [lerp(p.x, q.x, i / 5), 0, lerp(p.z, q.z, i / 5)], vol: .5 + i * .06, near: 7 }); } yield s / 5; }
function* lamps() {
  const back = again(2); D.chapter = 2; goal('stay'); hint(null); woman.still = true; Object.assign(now, { quiet: 1, fan: 0, pumps: 0 }); D.dread = .4; world.sign(0); world.window(.55); player.legs = false; sound.hush(1, .1); sensors.told.fill(0); sensors.told[1] = null; if (eyes.u.black.value > .5) start(function* () { yield fade(0, .6); }());
  const see = watched(.9), [px, pz] = SIDE_, out = (i, y, s) => turnTo(LAMPS[i].x, y, LAMPS[i].z, s, px, pz); let sign = null; const signs = (id, s) => { stop(sign); sign = tells(id, s); }; // one at a time, and none is left when she may walk
  if (!back) {
    yield both(walks(px, pz, 1.2), dt => { D.fear = Math.max(D.fear, .3); return true; }); yield .5; /* she has gone stiff with her hand in the air, and she goes on smiling. She knows him */ hands(false); yield turnTo(WOMAN[0], 1.44, WOMAN[2], .8); yield* push(53, .6); yield 1.8; start(push(0, .5)); hands(true); yield .4; const [, , , , , far] = LAMPS; ear('claw', { at: [far.x, 0, far.z], vol: .5, near: 8 }); yield .35; start(stands(5, 3.2, () => { him.be('crow', 5, true); him.shine = 0; him.target = null; })); yield .15; yield out(5, 1.7, .9); yield* push(16, 1.2); yield 1; D.taught = true; ui.rule(true); player.yawAt = player.yaw; player.yawRange = 1; yield* comes(5, 4, 1.25);
    signs('far', 4); yield* stands(4, 2.9, () => { him.be('crow', 5, true).want({ nod: 2, crane: 12, cock: 20 }, 5); him.now.nod = 2; him.now.crane = 12; }); yield* comes(4, 3, 1.15); D.fear = .6;
    yield* stands(3, 2.7, () => { him.be('stand', 5, true); him.target = camera.position; him.shine = .35; }); D.zoom = 6; yield* comes(3, 2, 1.05); signs('far', 1.5);
  } else { D.taught = true; signs('far', 2); player.yawAt = player.yaw; player.yawRange = 1; }
  // Now he can see her
  D.fear = .85; let got = false, t = 0; start(stands(2, 3, () => { him.be('wide', 5, true); him.target = camera.position; him.shine = 1; })); yield dt => (got = see(dt, false)) || (t += dt) > 3.05; if (got) { yield* rushes(LAMPS[2]); return; }
  D.zoom = 0; signs('still', 4); const f = player.facing, ax = player.x + sin(f) * 1.02 - cos(f) * .52, az = player.z + cos(f) * 1.02 + sin(f) * .52; him.show().at(player.x + sin(f) * 5.6 - cos(f) * 1.6, player.z + cos(f) * 5.6 + sin(f) * 1.6, f + PI).be('stalk', 5, true); him.target = camera.position; him.shine = 1; const step = go(ax, az, 2.5, .1, true); yield dt => (got = see(dt, true)) || step(dt); if (got) return yield* kills();
  him.target = null; him.want({ look: 0 }, 4); const turn = dt => { him.yaw += clamp(around(f - him.yaw), -7 * dt, 7 * dt); return Math.abs(around(f - him.yaw)) < .05; }; him.be('stand', 5); yield dt => (got = see(dt, true)) || turn(dt); if (got) return yield* kills(); him.shine = .2;
  // He looks where she looks
  yield .25; sensors.told[0] = 1; t = 0; yield dt => { if (t < 1.4 && t + dt >= 1.4) { him.want({ cock: 16 }, 3); ear('creak', { at: [him.x, 1.9, him.z], vol: .6 }); } return (got = see(dt, true)) || (t += dt) > 3; }; if (got) return yield* kills(); sensors.told[0] = 0; yield .5;
  // His back stays where it is. His head comes round to her, bone by bone
  him.shine = 1; start(function* () { const h = him.where('head'); yield turnTo(h.x, h.y - .06, h.z, 1.5); }()); for (const [look, twist] of [[52, 8], [94, 16], [134, 25]]) { him.want({ watch: 0, look, twist, bend: -8, crane: 20, nod: 9, cock: 0, fold: 1 }, 18); ear('knuckle', { at: [him.x, 1.9, him.z], vol: 1 }); t = 0; yield dt => (got = see(dt, true)) || (t += dt) > .45; if (got) return yield* kills(); }
  him.want({ cock: -20, jaw: .14 }, 3); ear('sniff', { at: [him.x, 2, him.z], vol: 1 }); t = 0; yield dt => (got = see(dt, true)) || (t += dt) > 1.7; if (got) return yield* kills();
  world.push(.55, .3); ear('hose', { at: HOOK, vol: 1, near: 3 }); him.target = V(...HOOK); him.want({ cock: 0, look: 0, twist: 0, jaw: 0, watch: 1 }, 20); ear('creak', { at: [him.x, 1.9, him.z], vol: .9 }); t = 0; yield dt => (got = see(dt, true)) || (t += dt) > .55; if (got) return yield* kills();
  const [bx, bz] = hisBack(player.x, player.z); him.be('stalk', 4); him.target = V(...HOOK); him.shine = .5; const w = go(bx, bz, 1.5, .08); start(function* () { yield () => w(1 / 60) || player.cine || D.cutting; if (!D.cutting) takes(); }()); player.yawAt = null; start(function* () { yield turnTo(bx, 1.5, bz, 1.3); }()); /* her eyes go with him, or she looks at an empty field */ t = 0; yield dt => (got = see(dt, true)) || (t += dt) > 1.6 || now.holds; if (got) return yield* kills(); stop(sign); yield* sneak();
}
/** She moved while he stood under a lamp. It takes him one breath. */
function* rushes(l) { him.show().at(l.x, l.z, Math.atan2(player.x - l.x, player.z - l.z)).be('crawl', 9); him.target = camera.position; him.shine = 1; sensors.told.fill(null); ear('shriek', { at: [l.x, 1.8, l.z], vol: 1.1, near: 6 }); D.fear = 1; const w = go(player.x, player.z, 12, 1.5, true); him.yaw = Math.atan2(player.x - l.x, player.z - l.z); yield w; yield* kills(); }
function* kills() { const way = !now.grips ? undefined : now.shut > 0 ? yanks : 'drag'; sensors.told.fill(null); now.holds = now.hugs = false; now.grips = way === yanks; busy = null; hint(null); kill(way); yield () => false; }
/** He takes the nozzle and holds it until it hangs still. */
function takes() { him.yaw = hisBack(player.x, player.z)[2]; him.be('lean', 5); him.want({ bend: 26, crane: 20 }, 4); him.target = hand; him.shine = .15; hand.setFromMatrixPosition(world.hold.matrixWorld); him.hand = { R: { to: hand, k: 1 } }; now.holds = true; ear('bump', { at: HOOK, vol: .5 }); }

/** He goes there, and never through her: if she stands in his way he walks round her. */
function* round(x, z, v, stop, through) {
  for (let i = 0; i < 2; i++) { const dx = x - him.x, dz = z - him.z, l = hypot(dx, dz) || 1, a = player.x - him.x, b = player.z - him.z, on = (a * dx + b * dz) / l, off = (a * dz - b * dx) / l, k = (off > 0 ? -.9 : .9) / l; if (on > 0 && on < l && abs(off) < .8) yield go(player.x + dz * k, player.z - dx * k, v, .3, through); }
  yield go(x, z, v, stop, through);
}

// ---------- past him -------------------------------------------------------------------------------------------------------------------------------
const HEARS = {
  /** The first time he only looks round. She has to see it once: the lamp, him, and what to do. */
  turn() {
    now.holds = false; him.hand = null; him.be('notice', 7); him.target = camera.position; him.shine = 1; ear('hiss', { at: [him.x, 1.9, him.z], vol: .7 }); D.fear = 1; tells('out', .8); busy.off = -.6; start(function* () { hands(false); const h = him.where('head'); yield turnTo(h.x, h.y + .1, h.z, .5); /* he draws himself up, and his hat must not end behind the sign */ yield .3; hands(true); }());
    send(function* () { yield dt => { him.yaw += clamp(around(Math.atan2(player.x - him.x, player.z - him.z) - him.yaw), -5 * dt, 5 * dt); return false; }; }());
  },
  back() { busy.ears = 5; /* he gets used to her light: time enough for the way to the plug */ send(function* () { him.target = V(...HOOK); him.be('stalk', 4); him.shine = .3; world.push(.3, .2); ear('hose', { at: HOOK, vol: .7, near: 3 }); const [x, z] = hisBack(player.x, player.z); yield* round(x, z, 1.1, .06); takes(); }()); D.fear = .6; hint('busy', 4); },
};
function* sneak() {
  D.chapter = 3; D.taught = true; if (eyes.u.black.value > .5) { const [x, z] = hisBack(player.x, player.z); him.show().at(x, z, 0); takes(); world.push(.5, .3); start(function* () { yield fade(0, .6); }()); D.fear = .6; } player.legs = player.may = true; player.yawAt = null; player.yawRange = PI; sensors.told.fill(null); goal('again'); player.air = Math.max(player.air, .75); hint('busy', 7); busy = new Busy(Math.min(1.6, mercy() * .4));
  let due = false; const ears = start(function* () { yield dt => { if (!player.free || now.grips) return false; const i = sensors.under(player.x, player.z), e = busy.step(dt, { lit: i >= 0 && sensors.lit(i), moves: player.moves, still: player.still, gasp: player.gasp, d: away() }); if (e === 'turn' && !now.held && from(SOCKET[0], SOCKET[2]) < 1.4) due = true; else if (e && e !== 'catch') HEARS[e](); return e === 'catch'; }; send(null); yield* kills(); }());
  // On the way there he only looks round. When her hand is on the plug he comes to see for himself
  const plug = start(function* () { yield* use('again', SPOT.again, .3, 1.35, reaches(SOCKET)); due = true; }()); yield () => due; stop(plug); yield* grips(); yield* use('again', SPOT.again, .5, 1.35, reaches(SOCKET)); stop(ears); lets(); yield* runs();
}

// ---------- her hand -----------------------------------------------------------------------------------------------------------------------------------
const CLAW = ['Index', 'Middle', 'Ring', 'Pinky'].flatMap((F, i) => [52, 66, 40].map((a, j) => [`${F}${j + 1}_L`, i, a * PI / 180])), wrist = V(), along = V(), flat = V(), palm = V();
let deep = 0, bare = null;
/** Her arms are drawn over everything there is. While he has her by the wrist they lie as deep in the room as her hand does, or his claws would all be behind it. */
const lays = () => { const m = her.mesh; bare = m.onBeforeRender; m.onBeforeRender = (r, ...o) => { bare(r, ...o); if (now.grips) r.getContext().depthRange(deep, 1); }; m.onAfterRender = r => { if (now.grips) r.getContext().depthRange(0, 1); }; };
/** His claw goes where her wrist is, and closes one finger after the other, the little one first. */
function claw() {
  const { hand, lowerarm } = her.Rr.bones; hand.getWorldPosition(wrist).lerp(lowerarm.getWorldPosition(palm), .3); const d = palm.copy(wrist).project(camera).z * .5 + .5; deep = .8 * d / (1 - .2 * d); /* near: true in her.js squeezes them to a fifth */ if (!him.hand) return;
  const { to, far } = him.hand.L; to.copy(wrist).addScaledVector(along, -.13 - far).addScaledVector(flat, -.09); world.face.position.copy(wrist).lerp(camera.position, .3); world.face.position.y += .2;
  for (const [k, i, a] of CLAW) him.b[k].rotation.z = a * lerp(-.2, .95, clamp(now.shut * 4 - 3 + i, 0, 1));
}
/** He does with her hand what he has just done with the nozzle: he holds it until it hangs still. He stands behind her, and she never sees more of him than that. */
function* grips() {
  const at = Math.max(0, sensors.under(player.x, player.z)), f = Math.atan2(SOCKET[0] - player.x, SOCKET[2] - player.z), s = sin(f), c = cos(f), d = Math.max(1.1, from(SOCKET[0], SOCKET[2])), x = SOCKET[0] - s * d, z = SOCKET[2] - c * d, by = (right, y, ahead) => V(x - c * right + s * ahead, y, z + s * right + c * ahead), far = by(.35, 0, -1.2), back = by(.35, 0, -.35), side = by(.36, EYE - .05, .25);
  const see = watched(.9), bears = function* (w) { let got = false; yield dt => (got = see(dt, true)) || w(dt); if (got) yield* kills(); }, /* and that never comes back */ tiks = function* () { for (let i = 0; i < 4; i++) { ear('tik', { at: wrist, vol: .35, near: 2 }); yield .15; } };
  D.focus = D.goalId = null; D.glow = 0; Object.assign(now, { holds: false, grips: true, shut: 0 }); sensors.told[at] = 1; him.hand = null; him.be('notice', 7); him.target = camera.position; him.shine = 1; world.push(.5, .4); ear('hiss', { at: [him.x, 1.9, him.z], vol: .8 }); ear('hose', { at: HOOK, vol: .8, near: 3 }); D.fear = D.fearGoal = 1; player.air = Math.max(player.air, .85); her.reach(V(...SOCKET), 1);
  // She cannot turn round, for turning is moving
  player.legs = false; player.yawAt = null; player.yawRange = .2; const sign = tells('out', 9); start(function* () { yield both(stepTo(x, z, .6), turnTo(SOCKET[0], 1.12, SOCKET[2], .7, x, z)); player.yawAt = player.yaw; }());
  // Up to her back. The first second is for finding the key
  let there = false; send(function* () { yield .5; him.be('stalk', 5).want({ fR: -45, eR: 10 }, 5); /* the other hand stays behind her */ him.shine = .12; yield* round(far.x, far.z, 3, .4); yield go(back.x, back.z, 3, .05); him.target = wrist; him.want({ up: -.3, cock: -10 }, 4); him.face = { to: side, k: 2 }; ear('brim', { at: side, vol: 1, near: 2 }); yield dt => { const a = around(f - him.yaw); him.yaw += clamp(a, -5 * dt, 5 * dt); return abs(a) < .04; }; there = true; }()); yield 1; yield* bears(() => there);
  along.set(c * .7 + s * .5, -.35, c * .5 - s * .7).normalize(); flat.set(c * .35, -.9, -s * .35).normalize(); him.hand = { L: { to: V(), turn: him.palm(new T.Quaternion(), 'L', along, flat), k: 0, far: .6 } }; yield* bears(over(1, k => { him.hand.L.k = k; }));
  // Out of the dark beside her
  if (player.still) hint(null); D.glow = .1; ear('cloth', { at: side, vol: .6, near: 2 }); yield* bears(over(.7, k => { him.hand.L.far = .6 * (1 - ease(k)); }));
  start(tiks()); yield* bears(over(.6, k => { now.shut = k; her.to.y = SOCKET[1] - .05 * k; })); ear('bump', { at: wrist, vol: .4, near: 2 }); ear('sniff', { at: side, vol: 1, near: 2 }); him.want({ cock: 16 }, 3); yield* bears(over(Math.max(.9, 2 - mercy() * .4), () => { }));
  // The light goes, and he goes with it
  sensors.told[at] = 0; D.glow = .05; yield .4; start(tiks()); yield over(.6, k => { now.shut = 1 - k; }); ear('coat', { at: side, vol: .8, near: 2 }); D.glow = 0; yield over(.5, k => { him.hand.L.far = .6 * ease(k); });
  him.face = him.hand = null; stop(sign); D.goalId = 'again'; player.yawAt = null; player.yawRange = PI; lets(); D.fearGoal = 0; HEARS.back(); hint(player.still ? 'letgo' : null, 9); start(function* () { yield () => !player.still; if (ui.sign === 'letgo') hint(null); }()); yield () => away() > 1; Object.assign(now, { grips: false, held: true }); Object.assign(busy, { looks: false, heard: 0 }); sensors.told[at] = null; sensors.left[at] = 0; player.legs = true;
}
/** Her hand goes first, and all of her goes after it. */
function* yanks() {
  const h = loose(60), f = player.facing, s = sin(f), c = cos(f), a = her.Rr.bones.hand.getWorldPosition(V()), to = V(), { x, z } = him; D.world.face.intensity = .1; now.shut = 1; him.face = null; ear('cloth', { vol: 1 }); ear('haul', { vol: 1 }); ear('gasp', { vol: 1 });
  yield over(.34, k => { const e = k * k; him.x = lerp(x, player.x - s * 1.75, k); him.z = lerp(z, player.z - c * 1.75, k); /* he goes first, and she never sees who it was */ her.reach(to.set(a.x - s * .7 * e - c * .3 * e, a.y - .3 * e, a.z - c * .7 * e + s * .3 * e), 1); h.roll = -.4 * e; h.yaw = player.yaw - .5 * e; h.pitch = lerp(player.pitch, .1, e); h.set(); });
  Object.assign(player, { yaw: h.yaw, pitch: h.pitch, roll: h.roll }); now.grips = false; him.hand = null; lets(); yield* WAYS.drag();
}

// ---------- he has something better ------------------------------------------------------------------------------------------------------------------
function* runs() {
  D.chapter = 4; busy = null; D.taught = true; const cold = eyes.u.black.value > .5, [dx, , dz] = DANCER; now.holds = false; hint(null); D.goalId = null; send(null); him.hand = null; sensors.told.fill(null);
  world.sign(1); /* the only light behind them */ if (!cold) { yield* plugs(); him.target = TOP; him.shine = 1; him.be('crawl', 10); ear('shriek', { at: [him.x, 1.8, him.z], vol: 1.2, near: 4 }); D.fear = 1; player.jolt = .8; hands(false); send(function* () { yield face(dx, dz, 15); const a = Math.atan2(dx - him.x, dz - him.z); yield* round(dx - sin(a) * .72, dz - cos(a) * .72, 8, .12, true); yield* hugs(); }()); yield turnTo(dx, 2.2, dz, .75); goal('door'); yield 2; hands(true); }
  else { him.show().at(dx - .2, dz - .7, .3); send(hugs()); start(function* () { yield fade(0, .6); }()); } D.fear = .7; goal('door');
  yield* use('door', SPOT.door, .35, 1.8, reaches(SPOT.door)); lets(); ear('vandoor0', { at: SPOT.door, vol: 1, near: 3 }); goal(null); hands(false); yield fade(1, .3); send(null); world.sign(0); ear('vandoor1', { vol: .9 }); yield .35; yield* leaves();
}
/** He holds the dancer until there is no more air in him. Then he remembers her. */
function* hugs() {
  him.be('hug', 8); him.hand = { L: { to: V(), k: 1 }, R: { to: V(), k: 1 } }; him.target = null; now.hugs = true; D.fearGoal = .3; ear('rustle', { at: [DANCER[0], 1.5, DANCER[2]], vol: 1, near: 6 }); yield over(24 + mercy() * 6, k => { dancer.hug = k; }); now.fan = 0; ear('sag', { at: [DANCER[0], 2, DANCER[2]], vol: 1, near: 7 }); yield 1.2;
  now.hugs = false; him.hand = null; him.act('notice', 9); him.target = camera.position; him.shine = 1; D.fear = 1; hint('still', 4); yield 1.2; him.be('hunt', 6); let mark = [player.x, player.z], got = false, t = 0;
  yield dt => { const loud = player.moves > .1 || player.gasp; t += dt; if (loud) mark = [player.x, player.z]; const [a, b] = map.next(him.x, him.z, ...mark), d = hypot(mark[0] - him.x, mark[1] - him.z), way = Math.atan2(a - him.x, b - him.z), v = (loud ? 4.4 : 1.5) * clamp(d / .8, 0, 1); him.yaw += clamp(around((d > 1 ? way : Math.atan2(player.x - him.x, player.z - him.z)) - him.yaw), -5 * dt, 5 * dt); if (d > .9) { him.x += sin(way) * v * dt; him.z += cos(way) * v * dt; } return got = loud && away() < 1.15 && t > .5; }; if (got) yield* kills();
}

// ---------- out of here ------------------------------------------------------------------------------------------------------------------------------------
function* leaves() {
  D.chapter = 5; D.taught = false; ui.rule(false); hint(null); const [dx, , dz] = DANCER; now.fan = 1; now.hugs = true; dancer.hug = Math.max(dancer.hug, .7); him.show().at(dx - .2, dz - .7, .3).be('hug', 5, true); him.hand = { L: { to: V(), k: 1 }, R: { to: V(), k: 1 } }; him.target = null; van.sit(world.scene, ...VAN, PI, 1.35); van.cab.dash = 0; now.engine = 0; world.van(0); player.pitch = -.12; hands(true); player.legs = player.may = false; start(function* () { yield fade(0, .5); }());
  goal('start'); yield* use('start', place.spot.start, .3, 9, reaches(place.spot.start)); lets(); goal('leave'); ear('starter', { vol: 1 }); yield 1.15; now.engine = 1; van.cab.dash = 1; picture.visible = true; world.van(.05); player.jolt = .3; yield .5;
  // Old lamps take a while to get bright. They are on the wall, and nothing is empty there any more
  const [px, py, pz] = FRAMES[7]; D.zoom = 51; ear('heart', { vol: 1 }); yield turnTo(px - .1, py - .02, pz, .8); say('mine'); yield 2; D.zoom = 60.5; yield turnTo(FAMILY[0], FAMILY[1] - .03, FAMILY[2], .7); yield .3; world.van(.3); say('thatphoto'); yield 2.3; D.zoom = 0; world.van(1); yield turnTo(player.x, EYE - .2, player.z - 9, .5);
  hint('steer', 5);
  const line = track(OUT); let m = 0, side = 0, sees = false; yield dt => {
    van.speed = Math.min(van.speed + 2.7 * dt, m < 15 ? 4.7 : 8.4); m += van.speed * dt; now.side = side = SIDE(m / line.length) ? clamp(side + (van.steer(dt) * 1.9 + .5) * dt, -1, 1) : side * Math.exp(-3 * dt); rolls(line, m, side * SIDE(m / line.length))(dt); // it pulls towards him
    if (!sees && away() < 7.5) { sees = true; start(leaps()); } return m > line.length - 16; };
  goal(null); yield fade(1, .7); van.out(); van.speed = 0; now.engine = 0; world.van(0); world.vanAt(90, 26, PI / 2); yield* after(); yield* travel(crossing, 0);
}
/** He wants to come along. Whoever steers away from him gets only the claws in the tin. */
function* leaps() {
  const beside = (out, ahead = 1.2) => { const s = sin(van.yaw), c = cos(van.yaw); return [van.x + s * ahead - c * out, van.z + c * ahead + s * out, Math.atan2(c, -s)]; }, { x, z, yaw } = him, put = (a, b, w, k = 1) => Object.assign(him, { x: lerp(x, a, k), z: lerp(z, b, k), yaw: yaw + around(w - yaw) * k });
  now.hugs = false; now.leaps = true; him.hand = null; him.target = camera.position; him.shine = 1; him.be('wide', 12); ear('shriek', { at: [x, 1.9, z], vol: 1.3 }); ear('wingopen', { at: [x, 2, z], vol: 1 }); D.fear = 1; start(function* () { yield .25; yield stare(1.55, 14); }()); yield over(.5, k => { put(...beside(1.7), k); him.y = .6 * sin(k * PI); const [lx, lz] = beside(.95, 1.5); world.face.position.set(lx, 1.2, lz); /* inside the door: it lights him and not the van */ });
  const holds = now.side > -.35; ear('claw', { vol: 1.2 }); ear('doorjam', { vol: holds ? 1.1 : .7 }); ear('scrape', { vol: 1 }); player.jolt = holds ? 1.6 : .8; player.shake = holds ? 1.6 : .7;
  if (holds) { D.zoom = 15; eyes.u.red.value = .35 * ui.set.flashes; him.be('lean', 16); him.want({ bend: 20, crane: 26, jaw: 1, snarl: 1 }, 16); him.hand = { L: { to: V(), k: 1 }, R: { to: V(), k: 1 } }; him.face = { to: V(), k: 1 }; const on = (p, out, ahead, y) => { const [a, b] = beside(out, ahead); p.set(a, y, b); };
    yield over(1.4, k => { const lost = .55 * k ** 4; put(...beside(1.66 + lost * .5, 1.28 - lost)); him.y = 0; on(world.face.position, .95, 1.5 - lost, 1.2); on(him.hand.L.to, 1.06, 1.68 - lost, 1.36); on(him.hand.R.to, 1.06, .82 - lost, 1.37); on(him.face.to, 1.14 + .05 * sin(k * 40) + lost * .4, 1.24 - lost, 1.6); }); him.face = null; ear('shriek', { at: [him.x, 1.9, him.z], vol: 1.2 }); }
  him.hand = null; D.zoom = 0; him.be('rage', 9); let v = van.speed * .7; const s = sin(van.yaw), c = cos(van.yaw); yield dt => { v *= Math.exp(-3 * dt); him.x += s * v * dt; him.z += c * v * dt; him.y = 0; return v < .2; };
}
/** And when she is gone everybody can move again. */
function* after() {
  hands(false); const [dx, , dz] = DANCER; now.fan = 0; now.hugs = true; now.leaps = false; now.quiet = 0; dancer.air = 0; dancer.hug = 1; him.at(dx - .5, dz + .5, 2.2).be('hug', 5, true); him.hand = { L: { to: V(), k: 1 }, R: { to: V(), k: 1 } }; him.target = null; him.shine = .3; D.fear = D.fearGoal = 0; D.dread = .3; world.sign(1); sensors.told.fill(null); woman.still = true; her.limp = 2; player.cine = { pos: V(-4, 1.5, 27), look: V(5.6, 2.6, 11), fov: 40 };
  yield fade(0, .9); yield 1; woman.still = false; now.waves = 1; yield .9; tell('careful', true); { const c = player.cine, l = c.look.clone(), h = him.where('head').clone(); start(function* () { yield over(4.4, k => { k = ease(k); c.fov = lerp(40, 9, k); c.look.lerpVectors(l, h, Math.min(1, k * 1.25)); }); }()); } yield 1.9; him.want({ watch: 0, look: -134, twist: -25, cock: 18, nod: 4 }, 3); him.shine = 1; ear('knuckle', { at: [him.x, 1.9, him.z], vol: 1.2, near: 5 }); yield 2.3; ear('rasp', { at: [him.x, 1.9, him.z], vol: .8, near: 9 }); yield fade(1, .9); player.cine = null; her.limp = 0;
}

const STAND = { help: [.5, -8.9], lastbox: [-.52, -9.15], load: [-1.52, -1.2], dancer: [2.5, 3.75], again: [2.5, 3.75], nozzle: [.3, -1.05], hook: [.3, -1.05], fill: [-1.45, 1.15], door: [-4.5, -1.2] };
export const place = {
  id: 'station', lamps: LAMPS, needs: [Station.needs, Woman.needs, Dancer.needs, van.needs, { tex: ['f-ines', 'j-photo'] }], map, starts: START, back: BACK, scenes: [arrive, errands, lamps, sneak, runs, leaves], stage, tick, air, echo: { lot: 'yard' }, bodies: [], now, sensors, get woman() { return woman; }, get dancer() { return dancer; }, get van() { return van; }, get picture() { return picture; },
  spot: { ...SPOT, get start() { const s = sin(van.yaw), c = cos(van.yaw); return [player.x + s * .6 - c * .16, 1.27, player.z + c * .6 + s * .16]; } },
  build(assets) {
    world = this.world = new Station(renderer, assets); van.build(assets); woman = new Woman(assets); dancer = new Dancer(assets); woman.g.position.set(...WOMAN); dancer.g.position.set(DANCER[0], world.high(DANCER[0], DANCER[2]), DANCER[2]); world.scene.add(woman.g, dancer.g); dancer.g.traverse(o => { if (o.material?.isMeshStandardMaterial) world.lit(o.material); });
    // Her own picture, over the empty card in the eighth frame. It hangs there from the moment she runs
    const [fx, fy, fz] = FRAMES[7]; picture = new T.Mesh(new T.PlaneGeometry(.30, .385), world.lit(new T.MeshStandardMaterial({ map: assets.tex['f-ines'], color: 0x928e87, roughness: .35 }))); picture.position.set(fx, fy, fz + .0302); picture.rotation.set(.035, 0, HANGS); picture.receiveShadow = true; world.scene.add(picture); world.own.add(picture);
    // Bigger than the eight, and without a ribbon: the family
    const kin = photograph(assets.tex['j-photo'], 1.9, m => world.lit(m)); kin.position.set(...FAMILY); kin.rotation.set(.03, 0, -.018); world.scene.add(kin); world.own.add(kin);
    world.vanBody.traverse(o => o.material?.normalScale?.set(.18, .18)); /* its bump picture is made for the far end of a yard, from here it ripples */ for (const o of [woman.g, dancer.g, van.cab.g]) world.own.add(o); // the lamps look for one guest only: him
  },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { if (on) { van.sit(world.scene, ...VAN, PI); her.carry = 'nozzle'; dancer.air = 1; dancer.update(.1); him.at(1, -2, 0); picture.visible = true; } else { van.out(); her.carry = null; picture.visible = false; } },
  reset() { busy = null; now.holds = now.hugs = false; van.out(); }, leave() { now.grips = false; van.out(); him.show(false); world.van(0); her.carry = null; },
  /** What becomes of her: the eighth picture on the wall. */
  grave() {
    this.reset(); send(null); stage(2); const [x, y, z] = FRAMES[7], corner = V(x - .16, y - .19, z + .06), a = V(x - .42, y + .1, z + 1.25), b = V(x - .3, y + .04, z + .98), nose = V(x - .5, y + .2, z + .5); picture.visible = true; picture.rotation.z = -.05; her.limp = 2; him.at(x - .82, z + .66, PI - .6).be('lean', 5, true).show(); Object.assign(him, { flip: 0, shine: 0, calm: 0, target: V(x, y, z), hand: { R: { to: corner, k: 1 } }, face: { to: nose, k: 1 } }); sensors.told[1] = 1;
    player.x = x; player.z = z + 1.6; player.cine = { pos: a.clone(), look: V(x + .1, y + .02, z), fov: 44, lamp: { pos: V(x + 1.2, 2.9, z + 2.3), to: V(x, y - .1, z), k: .3 } }; start(function* () { yield over(9, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }());
    start(function* () { yield .9; ear('creak', { at: corner, vol: .5 }); yield over(.8, k => { picture.rotation.z = -.05 + (.05 + HANGS) * ease(k); corner.y = y - .19 - .02 * ease(k); }); yield 1.5; him.hand = null; yield .8; sensors.told[1] = 0; player.cine.lamp.k = 0; him.show(false); yield 1; /* and in the dark he stands beside her picture */ him.show().at(x - .46, z - .20, .16).be('lean', 5, true); him.y = -.24; him.face = { to: V(x - .37, y - .05, z + .24), k: 1 }; him.target = camera.position; him.shine = 1; him.want({ watch: 1, cock: 12 }, 4); ear('rasp', { at: [him.x, 2, him.z], vol: .8 }); }());
  },
  kept: n => KEPT[n > 4 ? 2 : n > 3 ? 1 : 0], ground: (x, z) => x > -8.4 && x < 8.6 && z > -10 && z < 6.1 ? 'step' : 'grit', way: (id, end) => STAND[id] ?? [end[0], end[2]], find: () => null,
  draw(dt) { if (her.carry === 'nozzle') { her.fistAt(world.grip).multiply(HALF); } woman.update(dt); dancer.update(dt); if (van.seated) world.vanAt(van.x, van.z, van.yaw, false); world.update(dt, camera); van.draw(dt); },
};
const HALF = new T.Matrix4().makeRotationY(PI);
/** Where he puts her when he has killed her here: under the lamps he comes along, so that they show her too. Then beside the dancer, then beside the shop. */
const KEPT = [[[10.7, -9.3], [16.5, -17.9], [22.4, -24.8]].map(p => cross(...p, .35, -.95)), [[8.6, 10.4], [1.2, 11.5], [10.6, 5]].map(p => cross(...p, 2.8, 2.6)), [[-6.7, -7], [-8.8, -4.4], [-8.8, 1.2]].map(p => cross(...p, -3.4, -1.3))];
export { place as station };
