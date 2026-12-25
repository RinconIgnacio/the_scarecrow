import * as T from 'three';
import { HEAD, POST, Prowler, RING, SECOND, SPOT, START, VAN, Wind, inCorn, map, slip, tall } from './corn-map.js';
import { Corn, MOON } from './corn-world.js';
import { D, V, ahead, around, bed, both, camera, clamp, ear, ease, eyes, face, fade, fresh, from, go, goal, hands, her, him, hint, lerp, looking, mercy, over, player, push, renderer, say, sound, start, stepTo, stop, tells, travel, turnTo, use } from './director.js';
import { kill, clasp, dies, loose } from './kill.js';
import { mill } from './mill.js';
import { cross } from './kept.js';
import { ui } from './ui.js';
import { windscreen } from './glass.js';
import { van } from './van.js';

// A field of maize at night, on foot. In the wind everything moves, so nobody sees her. When it drops, every leaf stands still, and one line in it goes on.
const { PI, abs, atan2, cos, hypot, sin } = Math, Q = () => new T.Quaternion();
/** Where he puts her when he has killed her here, scene by scene: as high as the one with the key, and always on the way. */
const KEPT = [[[-7, 32.4, -4.4, 38], [-9.4, 27.2, -4.4, 38], [-2.9, 34.4, -.2, 39.7]], [[-14.9, 8, -13.2, 13.4], [-17.8, 3.2, -13.2, 13.4], [-11.3, 9.6, -13.2, 13.4]], [[-17, -7.8, -20.2, -2.4], [-24.8, -4.6, -20.2, -2.4], [-23.4, -10, -20.2, -2.4]], [[-18.9, 2.2, -20.4, -3.2], [-16.2, 7.6, -20.4, -3.2], [-12.6, 14.6, -18, 2]], [[3.3, 34.6, 1.2, 38.3], [-3.2, 33, 0, 38.3], [3.5, 29.5, 0, 38.3]], [[3.4, 27, 0, 44], [-3.4, 19, 0, 44], [3.4, 11, 0, 44]]].map(l => l.map(a => cross(...a, 1.27)));
/** prowl: him under the leaves, see corn-map.js. calm: there is no wind where she stands. engine: the van behind her. has: she has the key */
const now = { prowl: null, calm: false, engine: 1, has: false, wade: 0, drives: false, ties: 0 }, me = { x: 0, z: 0, yaw: 0, still: false, moves: 0, gasp: false }, also = w => start(function* () { yield w; }());
let world, gate, glass, low = false, beat = 0, fin = 0, lift = 0, bump = 9, aside = 0; // aside: how far she steers off the middle of the track

function stage(n) {
  D.chapter = n; Object.assign(D, { torch: 1, storm: 0, stormGoal: 0, sacked: false, taught: true, dread: [.12, .3, .45, .4, .4, .35][n], watch: null, glow: 0 }); ui.rule(true); her.carry = 'torch'; her.sack(0); her.stand(0); her.alive(1); her.sleeve(Math.min(3, D.deaths));
  world.wind = new Wind(); world.stirs.length = 0; world.u.uOpen.value = 0; world.u.uClear.value = .2; Object.assign(world, { moon: .7, lamps: 1, hazard: 1 }); world.face.distance = 4; world.thread(null); world.stake(); world.straw.visible = true; Object.assign(now, { prowl: null, calm: false, engine: n < 5 ? 1 : 0, has: n > 2, wade: 0, drives: false, ties: 0 }); van.out(); glass.on(false); world.vanAt(...VAN);
  const open = n > 4 ? 1 : 0; Object.assign(gate, { swing: open, chain: open, lock: open, turn: open, push: 0 }); gate.sits(n > 4); world.hangs(n < 3); gate.speaks(ui.set.lang); him.show(false); fin = lift = 0; low = false;
}
/** Where he holds his thread: between the points of two claws. */
const TIP = { L: V(.030, -.052, .003), R: V(-.035, -.050, .001) }, ends = { L: V(), R: V() }, tip = S => him.b['Index3_' + S].localToWorld(ends[S].copy(TIP[S]));
const calm = () => now.calm, still = () => player.still, S2 = [['L', -1], ['R', 1]];

// ---------- what goes on by itself -----------------------------------------------------------------------------------------------------------
/** What he does under the leaves, and how that looks and sounds. */
const HE = {
  walks(p) { ear('stalk', { at: [p.x, .5, p.z], vol: .8, near: 3 }); D.fearGoal = .6; }, steals(p) { HE.walks(p); }, listens(p) { ear('knuckle', { at: [p.x, 1.9, p.z], vol: 1.2, near: 6 }); D.fear = Math.max(D.fear, .7); }, near(p) { ear('sniff', { at: [p.x, 1.1, p.z], vol: 1, near: 2 }); D.fear = Math.max(D.fear, .8); },
  rush(p) { ear('growl', { at: [p.x, 1, p.z], vol: 1, near: 4 }); ear('burst', { at: [p.x, 1, p.z], vol: .9, near: 4 }); D.fear = 1; player.jolt = .5; hint('still', 3); },
  rises(p) { rises(p); }, looks() { ear('sniff', { at: him.where('head'), vol: 1, near: 2 }); him.want({ cock: 18 }, 3); start(function* () { yield 1.1; if (now.prowl?.state !== 'looks') return; him.want({ cock: -20, jaw: .2 }, 3); ear('rasp', { at: him.where('head'), vol: .9 }); }()); },
  sinks() { sinks(); }, catch(p) { now.prowl = null; if (!him.g.visible) him.at(p.x, p.z, p.yaw); kill(hauls, player.air < .3 ? 'early' : player.moves < .4 && !player.still ? 'key' : 'stops'); },
};
/** Up out of the leaves, an arm's length away, and two hands part them before his face. */
function rises({ x, z, yaw }) {
  const s = sin(yaw), c = cos(yaw), hand = him.at(x, z, yaw).be('lean', 5, true).hand = {}; him.want({ up: -.78, bend: 44, nod: 16 }, 60); Object.assign(him.now, him.goal); him.show(); him.shine = 0; him.target = camera.position; him.want({ up: -.12, bend: 24, nod: -16 }, 3.2); him.face = { to: V(x + s * .5, 1.66, z + c * .5), k: 0 };
  for (const [S, q] of S2) hand[S] = { k: 0, to: V(), turn: him.palm(Q(), S, V(s * .35, 1, c * .35).normalize(), V(c * q, 0, -s * q)) }; ear('husk', { at: [x, 1.4, z], vol: 1.1, near: 2 }); D.fear = 1; world.face.distance = 1.9; world.face.position.set(x + s * .74, 1.38, z + c * .74); D.glow = .46;
  start(function* () { yield over(1.5, k => { const w = .07 + .30 * ease(clamp(k * 1.7 - .7, 0, 1)), y = .95 + .60 * ease(Math.min(1, k * 1.5)); him.face && (him.face.k = 2.4 * ease(k)); for (const [S, q] of S2) { hand[S].k = ease(Math.min(1, k * 3)); hand[S].to.set(x + s * .52 + c * q * w, y, z + c * .52 - s * q * w); } world.parts(x, z, yaw, 1.15 * ease(clamp(k * 1.7 - .7, 0, 1))); if (k > .55) him.shine = 1; }); }());
}
function sinks() { him.hand = him.face = null; him.target = null; him.shine = 0; D.glow = 0; him.want({ up: -.8, bend: 46, nod: 20, jaw: 0 }, 3.6); ear('husk', { at: him.where('head'), vol: .8, near: 2 }); const p = now.prowl, o = world.u.uOpen, was = o.value; start(function* () { yield over(.6, k => { o.value = was * (1 - ease(k)); }); yield .15; if (now.prowl === p) him.show(false); }()); }

/** Near her he goes on all fours, between the stalks. When he stops there are two eyes at the height of her knees. */
function crawls(p, dt) {
  if (!low) { low = true; him.at(p.x, p.z, p.yaw).be('crawl', 5, true).show(); him.shine = 0; him.hand = him.face = null; } him.x = p.x; him.z = p.z; him.yaw = p.yaw;
  const looks = p.rests > .1; if (looks) { p.yaw += clamp(around(atan2(player.x - p.x, player.z - p.z) - p.yaw), -7 * dt, 7 * dt); him.yaw = p.yaw; } const s = sin(p.yaw), c = cos(p.yaw); him.shine += ((looks ? 1 : 0) - him.shine) * (1 - Math.exp(-6 * dt));
  if (looks !== (him.mode === 'squat')) { if (looks) { him.be('squat', 4); him.target = camera.position; him.want({ watch: 1, up: -.42, cock: 16, crane: 34 }, 5); start(function* () { yield .7; if (now.prowl === p && low) { ear('sniff', { at: him.where('head'), vol: 1, near: 2 }); him.want({ cock: -14, jaw: .15 }, 3); } }()); } else { him.be('crawl', 5); him.target = null; world.parts(p.x, p.z, p.yaw, 0); } }
  world.face.distance = looks ? 1.1 : 3; if (looks) { const h = him.where('head'); /* so near that no leaf burns */ world.face.position.set(h.x + s * .36, h.y - .06, h.z + c * .36); } else world.face.position.set(p.x + s * .9, 1.35, p.z + c * .9); D.glow = looks ? .34 : .5; if (looks) world.parts(p.x, p.z, p.yaw, 1.15 * ease(clamp((2.4 - p.rests) / .7)));
}
/** Further away than a few steps the crown of his hat goes along above the leaves like a fin. Near her it goes under. */
function swims(p, dt) {
  if (p.state === 'rises' || p.state === 'looks' || p.state === 'sinks') { fin = 0; low = false; return; } const was = fin, free = p.state === 'walks' || p.state === 'steals', fast = p.pace > 5; fin = clamp(fin + (now.calm && free && from(p.x, p.z) > (fast ? 2.2 : 5.6) ? fast ? 6 : 1.3 : -2.6) * dt, 0, 1); if (!fin) { const d = from(p.x, p.z); if (now.calm && (free || low && p.state === 'waits') && !fast && d < 6.4 && (p.state !== 'steals' || d > 2.4)) crawls(p, dt); else if (was || low) { if (low) D.glow = 0; low = false; him.show(false); } return; } low = false;
  if (!was) { him.be('stalk', 5, true).show(); him.shine = 0; him.hand = him.face = null; } const looks = free && p.rests > .1; lift += ((looks ? .26 : 0) - lift) * (1 - Math.exp(-5 * dt)); him.target = looks ? camera.position : null; if (looks) p.yaw += clamp(around(atan2(player.x - p.x, player.z - p.z) - p.yaw), -6 * dt, 6 * dt); him.shine += ((looks ? 1 : 0) - him.shine) * (1 - Math.exp(-5 * dt));
  const up = tall(p.x, p.z) * HEAD + .34 + lift - 2.24 /* so high is his hat when he goes bent */ - .95 * (1 - ease(fin)); him.at(p.x, p.z, p.yaw, Math.max(0, up)); him.want({ up: clamp(up, -1, 0), bend: 30 }, 9);
}
/** The track is not even, and she does not drive fast. There is a hand's breadth of room on either side, and she steers. */
function rolls(dt) {
  const v = van.speed = clamp(van.speed + clamp((now.drives ? 6.6 : 0) - van.speed, -8 * dt, 2.4 * dt), 0, 9), z = van.z - v * dt, s = van.steer(dt, now.drives) * clamp(v / 6, 0, 1); aside = clamp(aside + s * v * .11 * dt, -.7, .7); const x = .15 * sin(z * .23) + aside, lean = .035 * cos(z * .23) - .07 * s; if (v > 1 && (bump -= v * dt) < 0) { bump = 5 + 6 * abs(sin(z * 7)); player.jolt = Math.max(player.jolt, .22); ear('springs', { vol: .35 }); }
  van.at(x, z, PI + lean); van.cab.wheel = -lean * 3; van.cab.sway = [.10 * sin(z * .9) * clamp(v / 6, 0, 1) + van.cab.sway[0] * Math.exp(-5 * dt), van.cab.sway[1] * Math.exp(-5 * dt)]; world.vanAt(x, z, false);
}
function tick(dt) {
  if (van.seated && !player.cine) rolls(dt); if (glass.flying) glass.flies(dt);
  now.calm = world.wind.at(player.x, player.z) < .1; beat = (beat + dt) % 1.1; const on = beat < .55 ? 1 : 0; if (on !== world.blink) { world.blink = on; if (van.seated) ear('hazard' + on, { vol: .35 }); else if (world.hazard && from(...VAN) < 16) ear('hazard' + on, { at: [0, .8, VAN[1] - 2.6], vol: .5, near: 2 }); }
  const p = now.prowl; if (!p || D.cutting) { now.wade = 0; return; } Object.assign(me, { x: player.x, z: player.z, yaw: player.facing, still: player.still, moves: player.moves, gasp: player.gasp });
  for (const e of [...p.step(dt, me, now.calm)]) { HE[e]?.(p); if (D.cutting) return; } now.wade = now.calm || p.state === 'rush' ? clamp(p.v / 2, 0, 1) : 0; if (p.v > .2) world.stir(p.x, p.z, clamp(p.v / 2.2, .45, 1.25) * (now.calm ? 1 : .3), p.state === 'rush' ? 1.5 : 1.2); swims(p, dt); if (him.g.visible && p.busy && !fin) him.yaw = p.yaw;
}
function air() {
  const g = world.gust ?? 1, corn = inCorn(player.x, player.z) ? 1 : 0, p = now.prowl, at = p ? [p.x, .9, p.z] : [0, 0, 0]; bed('wind', .10 + .42 * g + .2 * D.storm, { fade: .5 }); bed('corn', .95 * g * (.55 + .45 * corn), { fade: .45 }); bed('cornnear', .6 * g * corn, { fade: .35 }); bed('crickets', .22 * (1 - g) ** 2, { fade: 1 });
  const v = [VAN[0], .8, VAN[1] - 1], sits = van.seated; bed('engine', (sits ? .6 : .42) * now.engine, sits ? { fade: .3 } : { at: v, near: 3.5, fade: .4 }); bed('driving', sits ? clamp(van.speed / 12, 0, 1) * .6 : 0, { fade: .3 }); bed('gravel', sits ? clamp(van.speed / 7, 0, 1) * .5 : 0, { fade: .3 }); for (const n of ['wade', 'rush']) { const r = p?.state === 'rush'; bed(n, now.wade * ((n === 'rush') === r ? 1 : 0), { at, near: 3, fade: .12 })?.at(at); }
}

// ---------- the wind drops ---------------------------------------------------------------------------------------------------------------------
/** r metres from her, turned by a from where she looks, and inside the field. */
const beside = (r, a) => [clamp(player.x + sin(player.facing + a) * r, -44, -3.5), clamp(player.z + cos(player.facing + a) * r, -30, 35.5)];
/** It stops, he goes on, it comes back. o: what he is like this time, see Prowler. s: seconds until it is gone where she stands */
function* calms(o, s = 2.4) {
  const w = world.wind, m = mercy(), p = Object.assign(new Prowler(...o.at), o, { grace: 1.1 + m * .35, looks: Math.max(1.8, 2.8 - m * .3), slip: slip(m) }); now.prowl = p; w.turns(0, player.x, player.z, s); ear('windoff', { vol: 1, delay: Math.max(0, s - 1.5) }); yield Math.max(.1, s - .35);
  const sign = tells('still', 1); yield calm; world.moon = .85; D.fearGoal = .5; yield () => p.done && !p.busy; stop(sign); hint(null); yield .8; blows(); yield 1.5; if (now.prowl === p) now.prowl = null;
}
/** And there it is again, from far away. */
const blows = (s = 1.7) => { world.wind.turns(1, player.x, player.z, s); ear('windon', { vol: 1, from: Math.max(0, 2.2 - s) }); /* it is loudest after 2.2 s, and by then the leaves have to move */ world.moon = .7; D.fearGoal = .25; };
/** Until she is there, or has taken her time. */
const until = (f, s) => { let t = 0; return dt => (t += dt) > s || f(); };

// ---------- locked ---------------------------------------------------------------------------------------------------------------------------------
function* stops() {
  stage(0); hands(false); player.yaw = -.66; player.pitch = -.2; start(function* () { yield fade(0, 1.8); }()); yield 1.2; gate.push = 1; yield .12; gate.push = 0; say('locked'); yield 2.3;
  const b = gate.at('board'); yield turnTo(b.x, b.y, b.z, 1.1); yield .5; say('keyon'); goal('key'); yield 1.6; yield turnTo(POST[0], 3.1, POST[1], 1.5); start(push(34, 1.3)); start(rode()); yield 2.2; D.zoom = 0; hands(true); hint('wind', 9);
  yield until(() => player.z < 33.2, 40); yield* calms({ at: [player.x - 15, 21], way: [[player.x - 5.5, 23.5, 2.2], [player.x + 1.5, 20], [player.x + 3, 12]], pace: 3.2 }, 2.8); hint('blows', 4); yield* deep();
}
/** Somebody has ridden along. The van opens behind her, and the chime on his coat goes off into the maize. */
function* rode() { yield 1.3; ear('rear', { at: [.4, 1.1, 47.2], vol: 1, near: 4 }); D.fear = Math.max(D.fear, .5); for (const [w, x, z] of [[1.2, -2.4, 46], [.9, -4.9, 41.5], [1, -5.4, 36], [1.1, -8.5, 31.5], [1.3, -12, 27]]) { yield w; if (now.calm) return; ear('chime', { at: [x, 1.4, z], vol: 1, near: 4 }); } }
/** Higher than she is. She hears him, and that is all. */
function* deep() {
  D.chapter = 1; if (fresh(1)) { stage(1); goal('key'); start(function* () { yield fade(0, .9); }()); hint('wind', 5); } D.dread = .3; const left = () => from(...POST);
  yield until(() => left() < 21, 24); yield* calms({ at: beside(10.5, .3), before: 1.85 }); yield* key(); /* nobody comes that near to her in here before he measures her */
}

// ---------- the key ------------------------------------------------------------------------------------------------------------------------------------
/** She has it, and then she stands in the open. */
function* key() {
  D.chapter = 2; if (fresh(2)) { stage(2); goal('key'); start(function* () { yield fade(0, .9); }()); } D.dread = .4; const at = V(...SPOT.key); yield* use('key', SPOT.key, .9, 2.1, (k, dt) => { her.reach(at, world.steady = Math.min(1, k * 2.2)); const dx = player.x - at.x, dz = player.z - at.z, d = hypot(dx, dz), e = 1 - Math.exp(-6 * dt); if (d > .4) { player.x += dx * (.4 / d - 1) * e; player.z += dz * (.4 / d - 1) * e; } player.offset.y = .11 * ease(k); player.pitch += (.42 - player.pitch) * e * .7; player.yaw += around(player.yawTo(at.x, at.z) - player.yaw) * e * .7; /* up to it, on her toes */ });
  her.reach(null, 0); her.act('grab'); world.hangs(false); now.has = true; ear('rope', { at, vol: .8 }); ear('keys', { vol: .5 }); goal('lock'); const away = V(player.x - POST[0], 0, player.z - POST[1]).setLength(1.1); also(both(stepTo(player.x + away.x, player.z + away.z, 1), over(.6, k => { player.offset.y = .11 * (1 - k); player.pitch *= .93; }))); /* and back from the thing it hung on */ yield* measures();
}
/** The wind is gone at once. He comes out of the corn with the moon at his back, and she is standing next to his scarecrow. */
function* measures() {
  const w = world.wind; w.turns(0, player.x, player.z, 1.1); ear('windoff', { vol: 1 }); yield .8; const sign = tells('still', 1.4); yield calm; world.moon = 1; D.fearGoal = .6; player.extra = 4; const rule = watched(garrotes);
  // Under the moon, but not behind the post
  const px = player.x - POST[0], pz = player.z - POST[1], post = atan2(-px, -pz), off = around(atan2(MOON.x, MOON.z) - post), dir = abs(off) < .42 ? post + (off < 0 ? -.42 : .42) : post + off, ux = sin(dir), uz = cos(dir), h = px * ux + pz * uz, rim = -h + Math.sqrt(Math.max(.1, h * h - px * px - pz * pz + RING * RING)), a = [player.x + ux * (rim + 2.2), player.z + uz * (rim + 2.2)], b = [player.x + ux * Math.max(1.9, rim - .8), player.z + uz * Math.max(1.9, rim - .8)];
  yield .7; ear('stalk', { at: [a[0], .4, a[1]], vol: 1, near: 4 }); if (abs(around(player.yawTo(...b) - player.yaw)) > .3) also(turnTo(b[0], 1.75, b[1], 1.3)); him.at(...a, dir + PI).be('stalk', 5, true).show(); him.shine = 0; const parts = start(function* () { yield () => { world.stir(him.x, him.z, hypot(him.x - POST[0], him.z - POST[1]) > RING - .6 ? .9 : 0, 1.3); return false; }; }());
  bed('wade', .9, { at: [...a, 0], near: 4, fade: .3 })?.at([a[0], 1, a[1]]); yield go(...b, 1.2, .1, true); bed('wade', 0, { fade: .3 }); stop(parts); ear('drop', { vol: .6 }); him.be('stand', 3); him.target = V(POST[0], 3.4, POST[1]); him.want({ cock: 14 }, 3); yield .8; him.target = V(SPOT.key[0], 1.8, SPOT.key[2]); him.want({ cock: -16 }, 6); ear('knuckle', { at: him.where('head'), vol: 1, near: 3 }); yield .5;
  // The empty string swings, and there is no wind. She looks at it for a second too long
  world.nudge = 1; ear('rope', { at: SPOT.key, vol: 1, near: 2 }); yield .35; yield turnTo(SPOT.key[0], SPOT.key[1] + .12, SPOT.key[2], .55); yield .55; { const f = atan2(him.x - player.x, him.z - player.z), r = Math.min(1.45, from(him.x, him.z)); him.at(player.x + sin(f) * r, player.z + cos(f) * r, f + PI).be('stalk', 9, true); } him.target = camera.position; him.shine = 1; him.want({ cock: 6 }, 60); Object.assign(him.now, him.goal); world.face.distance = 2; world.face.position.set(lerp(player.x, him.x, .45), 1.5, lerp(player.z, him.z, .45)); D.glow = .2; yield .15; ear('sting', { vol: .8 }); ear('growl', { at: him.where('head'), vol: 1, near: 2 }); D.fear = 1; player.jolt = .7; also(turnTo(him.x, 1.9, him.z, .28));
  // Then her
  rule.looks = true; stop(sign); yield .75; him.be('stalk', 3); him.target = camera.position; const f = player.facing, s = sin(f), c = cos(f), x = player.x + s * .98, z = player.z + c * .98; yield go(x, z, 1.5, .08, true); yield face(player.x, player.z, 5);
  yield* threads(s, c); also(over(1.2, k => { world.moon = .3 + .7 * k; })); him.hand = him.face = null; D.glow = 0; world.thread(null); him.be('stalk', 3); him.target = camera.position; blows(1.4); start(function* () { yield () => !now.calm; rule.looks = false; stop(rule.task); hint('blows', 3); yield .4; him.shine = 0; }()); /* his eyes stay on her until everything moves again */ start(function* () { yield () => { if (hypot(him.x - POST[0], him.z - POST[1]) > RING - .4) world.stir(him.x, him.z, .9, 1.3); return !him.g.visible; }; }()); /* backwards into the leaves, with his eyes on her */ { const x0 = him.x, z0 = him.z, far = hypot(a[0] - x0, a[1] - z0); yield over(far / 1.6, k => { him.x = lerp(x0, a[0], ease(k)); him.z = lerp(z0, a[1], ease(k)); }); } him.show(false); sound.hush(1, .5); yield* back();
}
/** Whoever moves while he looks. way: how she dies for it. */
function watched(way) {
  const r = { looks: false, late: 0 }, most = slip(mercy()); r.task = start(function* () { yield dt => { if (!r.looks) return false; r.late = still() ? 0 : r.late + dt; if (!player.gasp && r.late < most) return false; stop(r.task); hint(null); kill(way, player.gasp || player.air < .2 ? 'early' : player.moves < .4 ? 'key' : 'stops'); return true; }; }()); return r;
}
/** Two shoulders, one neck, and he hums while he does it. s, c: where she looks */
function* threads(s, c) {
  const e = camera.position.clone(), at = (o, right, up, on) => o.set(e.x - c * right + s * on, e.y + up, e.z + s * right + c * on), grip = (S, q) => him.palm(Q(), S, V(-c * q * .75 - s * .35, .2, s * q * .75 - c * .35).normalize(), V(s * .6, -.7, c * .6).normalize()), P = { L: V(), R: V() }, G = { L: V(), R: V() }; him.be('lean', 4); him.target = camera.position; him.face = { to: at(V(), 0, .07, .58), k: 2 }; also(over(1, k => { world.moon = 1 - .7 * k; })); /* it throws no shadow in here, and would shine through him */
  him.hand = { L: { to: P.L, turn: grip('L', 1), k: 0 }, R: { to: P.R, turn: grip('R', -1), k: 0 } }; now.ties = .012; const moves = (wide, up, on, t) => { G.L.copy(P.L); G.R.copy(P.R); const a = at(V(), -wide, up, on), b = at(V(), wide, up, on); return over(t, k => { k = ease(k); P.L.lerpVectors(G.L, a, k); P.R.lerpVectors(G.R, b, k); }); };
  at(P.L, -.22, -.30, .5); at(P.R, .22, -.30, .5); him.want({ cL: .3, cR: .3, sL: .2, sR: .2 }, 6); world.face.distance = 1.7; at(world.face.position, .05, -.26, .20); D.glow = .24; start(function* () { yield over(.5, k => { him.hand && (him.hand.L.k = him.hand.R.k = ease(k)); }); }()); bed('humming', .5, { at: him.where('head'), near: 1.5, fade: .6 }); yield .35; // his left hand is on her left
  ear('thread', { at: P.L, vol: 1, near: 1.5 }); yield moves(.36, -.06, .42, .8); him.want({ cock: 14 }, 4); yield .5; /* stretched out before her eyes */ yield moves(.40, -.075, .22, .6); ear('thread', { at: P.R, vol: 1, near: 1.5 }); him.want({ cock: -12 }, 4); yield .65; // across her shoulders
  him.face.to = at(V(), 0, .05, .50); yield moves(.44, .13, .34, .5); yield .25; /* up over her eyes */ yield moves(.42, -.02, .24, 1.1); yield moves(.31, -.12, .10, .35); ear('thread', { vol: 1.1 }); /* and down before them */ ear('hisbreath', { vol: 0 }); him.want({ cock: 24, jaw: .16 }, 3); start(function* () { const r = player.roll; yield over(.5, k => { player.roll = r + .06 * ease(k); }); yield .5; yield over(.4, k => { player.roll = r + .06 * (1 - ease(k)); }); }()); yield 1.3; // round her neck, and a little too tight
  yield moves(.31, -.05, .50, .6); him.want({ cock: 0, jaw: 0 }, 4); ear('knuckle', { at: P.R, vol: .8, near: 2 }); yield .55; him.want({ cock: -18 }, 5); yield .5; now.ties = 0; world.thread(null); bed('humming', 0, { fade: .5 }); // that much
}

// ---------- and back ---------------------------------------------------------------------------------------------------------------------------------------
/** The wind blows on, so she may walk. But where her way goes a scarecrow stands that was not there before, and it goes under his arm. */
function* back() {
  D.chapter = 3; if (fresh(3)) { stage(3); start(function* () { yield fade(0, .9); }()); } player.extra = Math.min(3, D.deaths) * 2; D.dread = .4; D.stormGoal = .35; goal('lock'); ahead(mill); yield 1.2; say('measured');
  const u = V(), o = { x: 0, z: 0 }, along = () => (player.x - o.x) * u.x + (player.z - o.z) * u.z, off = () => (player.x - o.x) * -u.z + (player.z - o.z) * u.x; him.be('crow', 5, true).hand = him.face = null; him.calm = 1; him.shine = 0; him.target = null; him.show();
  // As long as he is far he keeps beside her way, whichever way she goes
  yield () => { const [gx, gz] = map.next(player.x, player.z, 1.4, 38.3); u.set(gx - player.x, 0, gz - player.z); const far = Math.max(0, (SECOND[1] - player.z) / Math.max(1, u.z)); o.x = player.x + u.x * far; o.z = player.z + u.z * far; u.setLength(1); o.x += u.z * .5; o.z -= u.x * .5; const yaw = atan2(-u.x, -u.z); him.at(o.x, o.z, yaw, .10); world.stake(o.x, o.z, yaw); return along() > -8.6; };
  start(function* () { for (const [k, t] of [[.5, .10], [.95, .17], [.6, .12], [1, .2], [.7, 0]]) { world.flash(k * ui.set.flashes); yield t; } }()); ear('thunder', { delay: 2.4, vol: .6 }); D.flashNext = 20; D.fearGoal = .4; let waits = 0; yield dt => { waits = player.moves ? 0 : waits + dt; if (waits > 3) { waits = -9; hint('blows', 4); } return along() > -1.25; }; const near = abs(off()) < 1.5, w = world.wind; player.most = .9; w.turns(0, player.x, player.z, .35); ear('windoff', { vol: 1, rate: 1.4 }); const sign = tells('still', 1.4), rule = watched(hauls); yield calm; world.moon = .95; D.fearGoal = .8;
  { let t = 0; yield dt => (t += dt) > 1.3 || still(); } const head = him.where('head'), k0 = along(); if (near && still()) also(stepTo(player.x + u.x * clamp(-.36 - k0, -.05, .7), player.z + u.z * clamp(-.36 - k0, -.05, .7), .5)); /* the last step she had begun */ say('before'); yield 1.6;
  // Only his head
  player.most = 9; him.calm = 0; ear('knuckle', { at: him.where('head'), vol: 1.3, near: 4 }); him.target = camera.position; him.want({ nod: -4, watch: 1, crane: 30, cock: -22 }, 9); D.fear = 1; if (!looking(head, .9)) also(turnTo(head.x, head.y - .1, head.z, .8)); yield .7; him.shine = near ? .05 : 1; rule.looks = true; stop(sign); yield .7;
  if (near) { yield* reaches(u); } else yield 1.4;
  him.shine = 0; him.target = null; him.hand = him.face = null; D.glow = 0; him.be('crow', 2); ear('coat', { at: him.where('head'), vol: .7, near: 2 }); yield 1.1; him.calm = 1; rule.looks = false; stop(rule.task); blows(1.2); yield () => !now.calm; hint('blows', 3); D.stormGoal = .6; D.fearGoal = .3;
  // She has to turn her back on him. Whoever looks round finds a post
  start(function* () { yield () => from(o.x, o.z) > 3.6 && (player.x - o.x) * sin(player.facing) + (player.z - o.z) * cos(player.facing) > 1; him.show(false); him.calm = 0; ear('lift', { at: [o.x, 2.4, o.z], vol: 1, near: 3 }); }()); yield () => along() > 3; yield* opens();
}
/** His face comes down to hers, and the hand over her head comes down before her eyes. u: where her way goes */
function* reaches(u) {
  const e = camera.position.clone(), a = atan2(him.x - e.x, him.z - e.z), s = sin(a), c = cos(a), S = (e.x - him.x) * cos(him.yaw) - (e.z - him.z) * sin(him.yaw) > 0 ? 'R' : 'L', to = V(), hand = {}; world.face.distance = 1.5; world.face.position.set(e.x + s * .16 - c * .12, e.y - .16, e.z + c * .16 + s * .12); D.glow = .26; him.face = { to: V(e.x + s * .44, e.y + .10, e.z + c * .44), k: 0 }; him.want({ bend: 16, crane: 20, cock: 14, jaw: .1 }, 3); start(function* () { yield over(1.1, k => { him.face && (him.face.k = 2.2 * ease(k)); }); }()); ear('coat', { at: him.where('head'), vol: .9, near: 2 }); yield .9; ear('sniff', { at: him.where('head'), vol: 1.1, near: 1.5 }); yield .6;
  to.set(e.x + s * .30, e.y + .46, e.z + c * .30); hand[S] = { to, k: 0, turn: him.palm(Q(), S, V(-s * .15, -1, -c * .15).normalize(), V(-s, 0, -c)) }; him.hand = hand; him.want({ ['c' + S]: .12, ['s' + S]: .8 }, 6); ear('claw', { at: to, vol: .7, near: 1.5 }); yield over(1.1, k => { k = ease(k); hand[S].k = k; to.y = e.y + lerp(.46, .27, k); }); him.want({ cock: -16, ['c' + S]: .3 }, 3); ear('knuckle', { at: to, vol: .7, near: 1.5 }); yield 1.5; ear('hisbreath', { vol: 0 }); yield over(.9, k => { k = ease(k); hand[S].k = 1 - k; to.y = e.y + lerp(.27, .50, k); him.face.k = 2.2 * (1 - k); });
}

// ---------- somebody opens ---------------------------------------------------------------------------------------------------------------------------------------
function* opens() {
  D.chapter = 4; if (fresh(4)) { stage(4); start(function* () { yield fade(0, .9); }()); } D.dread = .4; goal('lock'); const w = world.wind, at = V(...SPOT.lock); let went = false, late = 0, done = false;
  let bow = 0; const bows = k => { bow = k; D.zoom = 12 * k; player.offset.set(.05 * k, -.15 * k, -.13 * k); return false; }, bends = start(function* () { yield dt => bows(bow + ((D.focus > .02 ? 1 : 0) - bow) * (1 - Math.exp(-5 * dt))); }()); // she bends down to it, or her arm is too short
  const turned = start(function* () { yield* use('lock', SPOT.lock, 3, 1.7, (k, dt) => { if (!went) { went = true; gate.sits(true); ear('padlock', { at, vol: 1, near: 2 }); } her.reach(at, Math.min(1, k * 6)); gate.turn = Math.min(.5, k * .9); const e = 1 - Math.exp(-6 * dt); player.x += (1.66 - player.x) * e; player.z += (37.51 - player.z) * e; /* her feet bring her up to it */ player.yaw += around(player.yawTo(at.x, at.z) - player.yaw) * e * .7; player.pitch += (-.7 - player.pitch) * e * .7; }); }());
  yield () => gate.turn > .3; w.turns(0, player.x, player.z, .25); ear('windoff', { vol: 1, rate: 1.4 }); D.fearGoal = .8; yield .5; const sign = tells('let', 1.2), rule = watched(barred); him.at(at.x - .34, 36.05, 0).be('lean', 5, true); him.want({ up: -.74, bend: 40, nod: 16 }, 60); Object.assign(him.now, him.goal); him.show(); him.target = camera.position; him.shine = 0;
  yield dt => { late += player.use || !still() ? dt : 0; return still() || late > 1.5 + mercy() * .3; }; stop(turned); stop(bends); const b0 = bow; also(over(1, k => { bows(b0 * (1 - ease(k))); })); D.focus = null; her.reach(null, 0); rule.looks = true; goal(null);
  // On the other side of the bars. Two lamps shine right into his face
  him.want({ up: -.08, bend: 26, nod: -14 }, 2.2); also(turnTo(at.x - .30, 1.92, 36.1, 1.5)); /* her eyes go up with him, they were on the lock */ ear('coat', { at: [at.x, 1, 36], vol: .9, near: 2 }); D.fear = 1; ear('drop', { vol: .7 }); yield .9; him.shine = 1; stop(sign); ear('hisbreath', { at: him.where('head'), vol: 1 }); him.want({ cock: 18 }, 3); yield 1.3; him.target = at; him.want({ cock: -12, up: -.30, bend: 36 }, 3.4); also(turnTo(at.x - .08, at.y + .10, at.z, 1)); world.face.distance = 1.1; world.face.position.set(at.x - .16, at.y + .22, at.z + .20); D.glow = .5; const hand = him.hand = { R: { k: 0, to: V(at.x - .01, at.y + .05, at.z - .05), turn: him.palm(Q(), 'R', V(.05, -.3, 1).normalize(), V(-.25, -.95, 0).normalize()) } }; ear('claw', { at, vol: .7, near: 2 }); yield over(.8, k => { hand.R.k = ease(k); }); yield .35;
  ear('unlock', { at, vol: 1.1, near: 3 }); yield over(.14, k => { gate.turn = .5 + .5 * k; }); gate.lock = 1; yield .5; him.target = camera.position; him.want({ cock: 14, up: -.08, bend: 26 }, 3); yield .3; ear('chainfall', { at, vol: 1, near: 3 }); yield both(over(1.6, k => { gate.chain = k; }), over(.9, k => { hand.R.k = 1 - ease(clamp((k - .55) / .45, 0, 1)); })); /* he holds the lock until the chain is round the post */ him.hand = null; D.glow = 0; blows(1); also(turnTo(at.x - .30, 1.95, 36.2, .8)); yield () => !now.calm; world.face.distance = 4; rule.looks = false; stop(rule.task); hint('blows', 3);
  // He wants her to come
  him.be('stalk', 3); him.target = camera.position; const x0 = him.x, z0 = him.z; ear('gateopen', { at: [0, 1, 36], vol: 1, near: 5 }); start(function* () { yield over(3.6, k => { gate.swing = k; }); }()); also(turnTo(0, 1.8, 33, 1.6)); yield over(2.6, k => { him.x = lerp(x0, .4, ease(k)); him.z = lerp(z0, 33.2, ease(k)); }); yield face(player.x, player.z, 3); him.be('wide', 2); him.target = camera.position; ear('wingopen', { at: him.where('head'), vol: .9, near: 4 }); yield 1.6; him.be('stand', 3); yield .5; him.shine = 0; say('opened'); done = true;
  start(function* () { him.be('stalk', 3); him.target = null; yield go(-.6, 27, 1.8, .3, true); yield go(-4.4, 24, 2, .3, true); him.show(false); }()); goal('door'); yield* use('door', SPOT.door, .5); goal(null); hint(null); ear('vandoor0', { vol: 1 }); yield fade(1, .7); yield* drive();
}

// ---------- the last stretch --------------------------------------------------------------------------------------------------------------------------------------
/** Between the rows, up to the mill. The field is empty, and then somebody lands on her roof. */
function* drive() {
  stage(5); D.torch = 0; van.sit(world.scene, ...VAN, PI, 1.25); player.may = true; Object.assign(van.cab, { coats: 1, belt: 1, dash: 1, radio: .25 }); const w = world.wind, cab = van.cab, high = 3.66, roof = (k, z) => V(player.x, 2.2, player.z + z);
  yield .3; ear('vandoor1', { vol: 1 }); yield .7; ear('starter', { vol: 1 }); yield .9; now.engine = 1; now.drives = true; aside = 0; goal('mill'); say('rain'); /* why she does not turn round now */ start(function* () { yield fade(0, 1.1); }());
  yield () => van.z < -1; yield 1.5; ear('wing', { at: [1, 3, player.z + 6], vol: 1, near: 5 }); yield .75;
  // On the roof
  ear('thud', { at: roof(0, .4), vol: 1.4, near: 3 }); ear('metal', { at: roof(0, .4), vol: 1, near: 3 }); ear('springs', { vol: 1 }); player.jolt = 1.2; cab.sway = [.35, .3]; D.fear = 1; now.drives = false; goal(null); ear('gasp', { vol: .9 }); start(function* () { for (const [k, t] of [[.25, .07], [1, .1], [.1, .12], [.7, .08], [.35, .3], [.8, .1], [.55, .1]]) { world.lamps = k; cab.dash = k; yield t; } now.engine = 0; }()); w.turns(0, player.x, player.z, 1); ear('windoff', { vol: 1, rate: 1.3 }); yield () => van.speed < .1; if (abs(around(player.yaw)) > .45) also(turnTo(player.x, 1.7, player.z - 4, .8));
  yield .5; const sign = tells('still', 1.2), rule = watched(plucks), claws = [1.1, .55, .05, -.4]; for (const z of claws) { ear('claw', { at: roof(0, z), vol: 1.1, near: 2 }); yield .42; } ear('scrape', { at: roof(0, -.5), vol: .9, near: 2 }); yield .35;
  const x = player.x + .10, z0 = player.z, hz = z0 - 1.43, down = y => him.at(x, hz, 0, y); down(high + .95).be('sleep', 60, true); him.flip = 1; him.want({ drop: 1, bend: 30, watch: 1, wrap: .1, fold: .8, cock: 8, nod: -72 /* chin first, or the brim hides his eyes */ }, 60); Object.assign(him.now, him.goal); him.show(); him.shine = 0; him.target = camera.position; him.hand = null; world.face.distance = 1.7; world.face.position.set(x + .14, 1.74, z0 - .84); ear('coat', { at: roof(0, -1), vol: 1, near: 2 });
  start(function* () { yield over(1.7, k => { down(high + .95 * (1 - ease(k))); }); }()); yield 1.0; if (abs(around(player.yaw)) > .4) also(turnTo(x, 1.62, hz, .7)); /* nobody misses this by looking out of the side */ rule.looks = true; D.glow = .34; D.fear = 1; yield .55; him.shine = 1; stop(sign); ear('hisbreath', { vol: 0 }); ear('sniff', { at: him.where('head'), vol: 1, near: 2 }); yield 1.2; him.want({ cock: -16 }, 4); yield .6;
  // He knocks
  const tap = V(x + .30, 1.60, z0 - 1.02), hand = him.hand = { L: { k: 0, to: tap, turn: him.palm(Q(), 'L', V(-.2, .1, 1).normalize(), V(-1, 0, 0)) } }; yield over(.55, k => { hand.L.k = ease(k); }); for (const t of [.34, .34, .8]) { yield over(.09, k => { tap.z = z0 - 1.02 + .13 * k; }); ear('tap', { at: [tap.x, tap.y, z0 - .8], vol: 1.2, near: 1.5 }); yield over(.12, k => { tap.z = z0 - .89 - .13 * k; }); yield t; }
  him.want({ cock: 10, jaw: .25 }, 4); ear('rasp', { at: him.where('head'), vol: .8, near: 2 }); yield .9; rule.looks = false; stop(rule.task);
  // And up and away
  him.shine = 0; D.glow = 0; start(function* () { yield over(.35, k => { hand.L.k = 1 - k; }); him.hand = null; }()); ear('coat', { at: roof(0, -1), vol: 1, near: 2 }); yield over(.5, k => { down(high + 1.3 * k * k); }); him.show(false); him.flip = 0; ear('wingopen', { at: roof(0, 0), vol: 1.1, near: 3 }); yield .35; ear('thud', { at: roof(0, 0), vol: 1, near: 3 }); player.jolt = .8; cab.sway = [-.25, .3]; ear('wing', { at: [player.x, 4, player.z - 4], vol: 1.2, near: 5 }); him.at(player.x - 1.4, player.z - 4.6, PI, 1.1).be('wide', 5, true).show(); /* under the mirror */ him.target = null; him.want({ tip: 34, wide: 1, fold: 0 }, 7); start(function* () { for (let i = 0; him.g.visible; i++) { him.want({ beat: i % 2 ? 46 : -34 }, 13); if (i % 3 === 0) ear('lift', { at: [him.x, him.y + 1, him.z], vol: .8, near: 6 }); yield .3; } }()); start(function* () { const fx = him.x, fz = him.z; yield over(3, k => { him.at(fx + 9 * k * k, fz - 10 * k - 42 * k * k, PI - .2 * k, 1.1 + 1.2 * k + 6.7 * k * k); }); him.show(false); }()); yield .8; ear('wing', { at: [player.x + 2, 6, player.z - 14], vol: 1, near: 6 }); say('knocked'); yield 1.2;
  blows(1.4); yield .8; ear('starter', { vol: 1 }); yield .8; now.engine = 1; world.lamps = cab.dash = 1; now.drives = true; goal('mill'); yield 2.6; yield fade(1, 1.4); van.out(); yield* travel(mill, 0);
}

// ---------- what he does to her here ----------------------------------------------------------------------------------------------------------------------------------
/** Backwards through the maize, along a row, and the leaves close before her own lamp. */
function* hauls() {
  const f = player.facing, h = loose(70), n = cos(player.yaw) >= 0 ? 1 : -1, row = -74 + .82 * (Math.round((player.x + 74) / .82 - .5) + .5), yaw = h.yaw + around((n > 0 ? 0 : PI) - h.yaw), light = V(player.x, .12, player.z - n * .9); /* she looks along the row, he takes her the other way */ him.hand = null; D.glow = world.face.intensity = 0; now.prowl = null; world.u.uOpen.value = 0; world.stake();
  ear('burst', { vol: 1.1, over: true }); ear('gasp', { vol: 1 }); her.act('claws'); const lamp = () => { player.cine.lamp = { pos: light, to: V(row, .5, player.z + n * 6), k: 0, wide: .75 }; start(function* () { yield over(.35, k => { player.cine.lamp.k = .7 * k; }); }()); };
  if (him.g.visible && from(him.x, him.z) < 2.8) { // out of the leaves and at her
    const x = him.x, z = him.z, a = atan2(player.x - x, player.z - z); ear('shriek', { at: him.where('head'), vol: 1 }); him.shine = 1; him.act('take', 22); him.want({ jaw: 1, snarl: 1 }, 26); him.target = h.pos; him.face = { to: V(h.pos.x - sin(a) * .36, h.pos.y + .02, h.pos.z - cos(a) * .36), k: 16 }; world.face.distance = 1.8; world.face.position.set(h.pos.x - sin(a) * .1, h.pos.y - .2, h.pos.z - cos(a) * .1); world.face.intensity = .5;
    yield over(.24, (k, dt) => { him.at(lerp(x, h.pos.x - sin(a) * .72, k * k), lerp(z, h.pos.z - cos(a) * .72, k * k), a); h.pos.y -= .3 * dt; h.look(him.where('head'), 20, dt); }); eyes.u.black.value = 1; ear('thud', { vol: 1.2 }); world.face.intensity = 0; him.face = null; him.show(false); lamp(); Object.assign(h.pos, { x: row, y: .24, z: player.z + n * .5 }); Object.assign(h, { yaw, pitch: -.03, roll: -.06 }); h.set(); world.u.uClear.value = .8; yield .28; eyes.u.black.value = 0; player.shake = 1;
  } else { him.face = null; him.show(false); lamp(); yield h.falls(.22, { x: row, z: player.z + n * .5, yaw, pitch: -.42, roll: .14 }, .85); ear('thud', { vol: 1.1 }); player.shake = 1; world.u.uClear.value = .8; yield h.to({ pitch: .02, y: .26, roll: -.06 }, .14); yield h.to({ y: .23, pitch: -.03 }, .4); }
  ear('growl', { at: [row, .5, h.pos.z + n * 1.6], vol: 1, near: 3 }); yield .25;
  const z0 = h.pos.z, x0 = h.pos.x; ear('dragged', { vol: 1.2, over: true }); ear('haul', { vol: .9 }); ear('nails', { vol: .6 }); yield over(2.1, k => { const e = k * k * (1.7 - .7 * k), j = abs(sin(k * 19)); h.pos.set(x0 + .05 * sin(k * 23), .22 + .035 * j, z0 + n * 9.5 * e); h.roll = .09 * sin(k * 15); h.pitch = -.02 - .05 * j; h.set(); world.stir(h.pos.x, h.pos.z + n * 1.4, 1.2, 1.3); eyes.u.gone.value = .25 * k; });
  // It gets quiet. Far away a lamp lies on the ground, and somebody steps over her
  ear('stalk', { vol: 1, over: true }); sound.hush(.4, .3); yield .5; const x = h.pos.x, z = h.pos.z; him.at(x, z - n * 1.45, n > 0 ? 0 : PI).be('crawl', 5, true).show(); him.want({ up: -.38, tip: 62, bend: 8, crane: 4, jaw: .1 }, 60); Object.assign(him.now, him.goal); him.want({ up: -.8, tip: 70 }, 6); him.target = V(x, .30, z + n * 1.6); him.shine = 0; ear('husk', { vol: 1, over: true }); yield over(.6, k => { h.pitch = lerp(-.05, .38, ease(k)); h.set(); }); him.shine = 1; world.face.distance = 1.6; world.face.position.set(x + .1, .16, z - n * .3); start(function* () { yield over(.4, k => { world.face.intensity = .4 * k; }); }()); yield .55; him.want({ jaw: 1, snarl: 1, tongue: .4, cock: 24 }, 14); ear('shriek', { at: him.where('head'), vol: .9 }); yield .3; ear('stab', { vol: 1.3, over: true }); eyes.u.red.value = .7 * ui.set.flashes; eyes.u.gore.value = 1; yield .07; eyes.u.black.value = 1; sound.hush(.05, .04); yield .35;
}
/** The thread is round her neck already. */
function* garrotes() {
  const h = loose(66), f = player.facing, s = sin(f), c = cos(f), y0 = h.pos.y; him.hand = him.face = null; him.show(false); D.glow = world.face.intensity = 0; const a = V(), b = V(), at = (o, right, up, on) => o.set(h.pos.x - c * right + s * on, h.pos.y + up, h.pos.z + s * right + c * on); ear('coat', { vol: 1 }); ear('rustle', { vol: 1 }); yield .22; let t = 0, up = 0;
  // Over her head and down before her eyes. Later both ends go up to his fists
  start(function* () { yield dt => { t += dt; const k = ease(clamp(t / .2, 0, 1)); world.thread(at(a, -.32 + .10 * up, lerp(.22, -.13, k) + .40 * up, lerp(.34, .13, k) - .10 * up), at(b, .32 - .10 * up, lerp(.22, -.13, k) + .40 * up, lerp(.34, .13, k) - .10 * up), -.05 + .52 * up); return false; }; }()); yield .18; ear('garrote', { vol: 1.3, over: true }); ear('choke', { vol: 1.1 }); her.act('claws'); player.shake = 1.4; eyes.u.red.value = .4 * ui.set.flashes; sound.hush(.5, .3);
  // Her head goes back, and there he is, the wrong way up
  him.at(player.x - s * .57, player.z - c * .57, f).be('take', 9, true).show(); him.want({ jaw: .1, snarl: .4, bend: 40, tongue: 0 }, 60); Object.assign(him.now, him.goal); him.target = h.pos; him.shine = 0; him.face = { to: V(), k: 16 }; const L = V(), R = V(), grip = (S, q) => him.palm(Q(), S, V(c * q * -.3, 1, s * q * .3).normalize(), V(-s, 0, -c)); him.hand = { L: { to: L, turn: grip('L', 1), k: 1 }, R: { to: R, turn: grip('R', -1), k: 1 } };
  start(function* () { yield () => { at(him.face.to, 0, .48 - .06 * up, .03); R.copy(a); L.copy(b); /* both look the same way: his right hand is on her left */ R.y -= .03; L.y -= .03; return false; }; }()); world.face.distance = 1.5; start(function* () { yield () => { at(world.face.position, .16, .16, .16); return false; }; }());
  yield h.to({ pitch: 1.44, roll: -.10, y: y0 - .24, x: h.pos.x - s * .16, z: h.pos.z - c * .16 }, .26); him.shine = 1; start(function* () { yield over(.3, k => { world.face.intensity = .34 * k; }); }()); him.want({ jaw: .5, snarl: 1 }, 3); const p0 = h.pos.clone(); let q = 0;
  // Up, until her feet leave the ground and he can look at her closely
  yield over(2.5, (k, dt) => { q += dt; up = ease(clamp(k * 1.5, 0, 1)); h.pos.set(p0.x + .014 * sin(q * 31), p0.y + .13 * up + .010 * sin(q * 23), p0.z); h.pitch = 1.44 + .06 * k; h.roll = -.10 + .10 * sin(q * 9) * (1 - k); h.set(); eyes.u.gone.value = .7 * k * k; eyes.u.red.value = Math.max(eyes.u.red.value, .26 * k * ui.set.flashes); }); ear('snap', { vol: 1.1, over: true }); her.limp = 2; world.thread(null); him.want({ cock: 26, jaw: 0 }, 5); start(h2()); yield* dies(1.5);
  function* h2() { yield h.to({ roll: .36, pitch: 1.30, y: h.pos.y - .08 }, .5); }
}
/** Out through her own windscreen and up over the field. Down there her van goes on blinking. */
function* plucks() {
  const h = loose(66), x = him.x, z0 = him.z, y0 = him.y, side = { L: 1, R: -1 }; /* head down his left hand is on her right */ him.shine = 1; him.hand = him.face = null; him.want({ jaw: 1, snarl: 1, cock: 0 }, 20); him.target = h.pos; D.glow = 0; world.face.distance = 1.7; ear('shriek', { at: him.where('head'), vol: 1 });
  him.hand = {}; for (const S of 'LR') him.hand[S] = { to: V(), k: 0, turn: him.palm(Q(), S, V(0, -.3, 1).normalize(), V(-side[S], 0, 0)) }; const hold = (k, wide = 1) => { for (const S of 'LR') { him.hand[S].k = k; him.hand[S].to.set(h.pos.x + side[S] * .15 * wide, h.pos.y - .02, h.pos.z - .20); } world.face.position.set(h.pos.x + .12, h.pos.y - .22, h.pos.z - .24); };
  world.face.intensity = .5; yield over(.17, (k, dt) => { him.at(x, z0 + .30 * k * k, 0, y0); hold(ease(k), lerp(2.6, 1, k)); return h.look(him.where('head'), 20, dt); }); glass.smash(); ear('smash', { vol: 1.3, over: true }); ear('gasp', { vol: 1 }); eyes.u.red.value = .5 * ui.set.flashes; eyes.u.gore.value = .3; player.shake = 1.5; her.seat = null; her.act('claws'); yield over(.42, (k, dt) => { h.roll = .05 * sin(k * 40); hold(1); return h.look(him.where('head'), 20, dt); });
  // Over the hood
  const p0 = h.pos.clone(), z1 = him.z; ear('cloth', { vol: 1 }); ear('crunch', { vol: .6 }); yield over(.3, (k, dt) => { const e = k * k; h.pos.set(p0.x, p0.y + .10 * sin(k * PI), p0.z - 1.5 * e); him.at(x, z1 - 1.5 * e, 0, y0 + .15 * e); hold(1); h.roll = -.25 * e; return h.look(him.where('head'), 20, dt); }); eyes.u.black.value = 1; van.cab.g.visible = false; van.cab.mirror(false); world.vanAt(van.x, van.z, true); ear('wingopen', { vol: 1.1 }); yield .16; eyes.u.black.value = 0;
  // And up. He holds her by the head, and under her feet it gets small
  him.flip = 0; h.pos.set(p0.x, 2.6, p0.z - 1.9); const c = h.pos.clone(), a = V(); let t = 0; him.at(c.x, c.z - .95, 0, 1.0).be('wide', 9, true); him.want({ bend: 8, crane: 16, wide: 1, fold: 0, jaw: .3, snarl: 1 }, 60); Object.assign(him.now, him.goal); him.face = { to: V(), k: 9 }; for (const S of 'LR') him.hand[S].turn = him.palm(Q(), S, V(0, .2, 1).normalize(), V(S === 'L' ? 1 : -1, 0, 0)); side.L = -1; side.R = 1;
  start(function* () { for (let i = 0; i < 9; i++) { him.want({ beat: i % 2 ? 46 : -34 }, 13); if (i % 3 === 0) ear('lift', { vol: 1.1 }); yield .3; } }()); ear('fallair', { vol: .6 }); const drop = V(van.x, .6, van.z - .6);
  yield over(2.3, (k, dt) => { t += dt; h.pos.y = c.y + 12.5 * k * k * (3 - 2 * k) + .06 * sin(t * 22); him.at(c.x, c.z - .95, 0, h.pos.y - 1.60); him.face.to.set(h.pos.x, h.pos.y + .04, h.pos.z - .46); hold(1); h.roll = .10 * sin(t * 9); a.copy(him.where('head')); world.face.intensity = k > .72 ? .45 : .1; return h.look(k < .72 ? drop : a, k < .72 ? 9 : 13, dt); });
  him.want({ cock: 26, jaw: .05, snarl: .1 }, 6); sound.hush(.3, .3); yield over(.65, (_, dt) => { hold(1); return h.look(him.where('head'), 12, dt); }); ear('snap', { vol: 1.3, over: true }); yield h.to({ roll: 1.1, yaw: h.yaw + .9 }, .07); eyes.u.black.value = 1; him.hand = him.face = null; him.show(false); world.face.intensity = 0; sound.hush(.05, .05); yield .9; ear('thud', { vol: 1.3, over: true }); yield .5;
}
/** Through the bars, and her forehead on the iron. */
function* barred() {
  const h = loose(60), at = V(clamp(h.pos.x, -1.5, 1.5), 1.22, 37.28), x0 = him.x; him.show(); him.shine = 1; him.act('take', 18); him.target = camera.position; him.want({ bend: 26, up: -.34, nod: -56, jaw: 1, snarl: 1 }, 18); him.face = { to: V(at.x, 1.46, 36.66), k: 6 }; ear('shriek', { at: him.where('head'), vol: 1 }); const hold = clasp(h, { at: [.17, -.04, -.12] }); D.glow = 0; world.face.intensity = 0; her.act('push'); yield over(.2, (k, dt) => { him.x = lerp(x0, at.x, k); him.z = lerp(him.z, 36.12, k); hold(ease(k), lerp(2.2, 1, k)); h.look(him.where('head'), 18, dt); }); yield .18;
  for (const [i, s] of [.13, .12, .1].entries()) { yield h.to({ x: at.x, y: at.y + .05 * i, z: 37.22, pitch: -.1, roll: i % 2 ? -.2 : .16 }, s, k => k * k); hold(1); ear('metal', { vol: 1.2, over: true }); ear('crunch', { vol: .5 + .35 * i, over: true }); gate.push = 1; player.shake = 1.4; eyes.u.red.value = (.4 + .2 * i) * ui.set.flashes; eyes.u.gore.value = .3 + .3 * i; yield .08; gate.push = 0; if (i < 2) { yield h.to({ z: 37.62, y: at.y + .22, roll: 0, pitch: 0 }, .26); hold(1); yield .08; } }
  her.limp = 1; him.hand = him.face = null; eyes.u.gone.value = .35; yield h.falls(.16, { x: at.x + .3, z: 37.7, roll: -1.3, pitch: .1, yaw: h.yaw - .3 }); ear('thud', { vol: 1.1 }); him.be('lean', 3); him.want({ bend: 44, up: -.4 }, 3); him.target = h.pos; yield .6; yield* dies(1.6);
}

export const corn = {
  id: 'corn', needs: [Corn.needs, van.needs], map, starts: START, scenes: [stops, deep, key, back, opens, drive], stage, tick, air, bodies: [], now, spot: SPOT, echo: { lane: 'yard', field: 'yard' },
  build(assets) { van.build(assets); glass = windscreen(renderer, van.cab, camera); world = this.world = new Corn(renderer, assets); gate = world.gate; },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { world.thread(on ? V(0, 1, 30) : null, V(1, 1, 30)); glass.bits.visible = on; if (!on) van.out(); else { van.sit(world.scene, ...VAN, PI); him.at(-4, 33, 0); world.stir(-4, 30, 1); } },
  reset() { her.reach(null, 0); world.thread(null); }, leave() { van.out(); glass.on(false); him.show(false); him.calm = 0; world.thread(null); },
  /** What becomes of her: the one on the tall post. */
  grave() {
    this.reset(); stage(2); world.hangs(false); world.straw.visible = false; world.moon = 1; const [px, pz] = POST, y = 1.42; her.body.visible = true; her.stand(1); her.sack(1); her.alive(0); D.showHer = { x: px, z: pz + .06, yaw: .36, y }; const s = sin(.36), c = cos(.36); him.show(false);
    player.x = px + 2; player.z = pz + 4; const a = V(px + s * 3 + c * .9, 1.15, pz + c * 3 - s * .9), b = V(px + s * 2.3 + c * .6, 1.35, pz + c * 2.3 - s * .6); player.cine = { pos: a.clone(), look: V(px, y + 1.42, pz), fov: 52, lamp: { pos: V(px + s * 3 - c * 1.6, .5, pz + c * 3 + s * 1.6), to: V(px, y + 1.4, pz), k: .3 } }; start(function* () { yield over(16, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }());
  },
  kept: n => KEPT[n], way: (id, end) => id === 'lock' ? [1.4, 38.3] : id === 'door' ? [-1.9, 42.6] : [end[0] + .3, end[2] + 1],
  ground: (x, z) => inCorn(x, z) ? 'leaf' : 'grit', find: () => null, menu: null,
  draw(dt) { if (now.ties) world.thread(tip('L'), tip('R'), now.ties); world.update(dt, camera); van.draw(dt); },
};
