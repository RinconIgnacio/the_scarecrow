import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';
import { BACK, Busy, DANCER, HOOK, IN, LAMPS, LOT, OUT, SOCKET, SPOT, START, SIDE, Sensors, VAN, hisBack, map, track } from '../src/station-map.js';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('station');
const reach = { again: 1.3 }, near = (id, r = reach[id] ?? 1.9) => { const [x, , z] = SPOT[id]; for (let a = 0; a < 6.28; a += .1) for (let d = .3; d < r; d += .1) { const p = [x + Math.sin(a) * d, z + Math.cos(a) * d]; if (map.free(...p, .3) && String(map.push(...p, .3)) === String(p)) return p; } };
test('she can get at everything she is sent to, one after the other', () => {
  let at = START[1]; for (const id of ['help', 'lastbox', 'load', 'dancer', 'nozzle', 'fill', 'hook', 'again', 'door']) { const p = near(id); assert.ok(p, `${id}: nowhere to stand`); let [x, z] = at, n = 0; // walks the way the marker shows
    for (; Math.hypot(x - p[0], z - p[1]) > .25 && n < 4000; n++) { const [a, b] = map.next(x, z, ...p), d = Math.hypot(a - x, b - z) || 1; [x, z] = map.walk(x, z, x + (a - x) / d * .034, z + (b - z) / d * .034); }
    assert.ok(n < 4000, `${id}: stuck at ${x.toFixed(1)}, ${z.toFixed(1)}`); at = p; }
});
test('she starts on free ground, and so does she after he has killed her', () => { for (const [x, z] of [START[1], START[2], START[3], START[4], BACK[2], BACK[3]]) { assert.ok(map.free(x, z, .3)); assert.deepEqual(map.push(x, z, .3), [x, z]); } });
test('a lamp goes on for what moves under it and off three seconds later', () => {
  const s = new Sensors(), l = LAMPS[4], run = (sec, m, x = l.x) => { let out = []; for (let t = 0; t < sec; t += 1 / 60) out.push(...s.step(1 / 60, [[x, l.z, m]]).map(([i, on]) => [i, on, +t.toFixed(1)])); return out; };
  assert.deepEqual(run(1, 0), []); assert.deepEqual(run(.5, 1), [[4, true, 0]]); const [[i, on, t]] = run(4, 0); assert.ok(i === 4 && !on && Math.abs(t - 3) < .1); assert.deepEqual(run(1, 1, l.x + l.r + .5), []); s.told[4] = 1; assert.deepEqual(run(.1, 0), [[4, true, 0]]);
});
test('with her hand on the plug she stands in the light of the pump', () => { const [x, , z] = SOCKET, l = LAMPS[0]; assert.ok(Math.hypot(x - l.x, z - l.z) < l.r); });
test('no two circles of light touch', () => { LAMPS.forEach((a, i) => LAMPS.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r))); });
test('he looks round when a light goes on behind him, forgets her when she holds still, and gets her when she does not', () => {
  const run = (b, sec, o) => { const out = []; for (let t = 0; t < sec; t += 1 / 60) { const e = b.step(1 / 60, { lit: false, moves: 0, still: false, gasp: false, d: 3, ...o }); if (e) out.push(e); } return out; };
  let b = new Busy(); assert.deepEqual(run(b, 5, { moves: 1 }), [], 'walking in the dark is safe'); assert.deepEqual(run(b, 1.8, { lit: true, moves: 1 }), ['turn']); assert.deepEqual(run(b, 3, { lit: true, still: true }), []); assert.deepEqual(run(b, 1.2, { still: true }), ['back']); run(b, 1.8, { lit: true, moves: 1 }); assert.deepEqual(run(b, 8, { lit: true, still: true }), ['back'], 'he does not stare for ever, even if the lamp stays on');
  b = new Busy(); run(b, 1.8, { lit: true, moves: 1 }); assert.ok(run(b, 1.5, { lit: true, moves: 1 }).includes('catch')); b = new Busy(); assert.deepEqual(run(b, .8, { moves: 2 }), ['turn'], 'he hears running'); b = new Busy(); assert.deepEqual(run(b, .8, { lit: true, moves: 1 }), [], 'and walking much later'); b = new Busy(1.2); run(b, 2.3, { lit: true, moves: 1 }); assert.deepEqual(run(b, .8, { lit: true, moves: 1 }), [], 'he is slower when he has killed her before');
});
test('he turns his back or his shoulder to her at the nozzle, wherever she is, and never stands in her', () => { for (let a = 0; a < 6.28; a += .2) for (const r of [1, 1.6, 3, 6]) { const x = HOOK[0] + Math.sin(a) * r, z = HOOK[2] + Math.cos(a) * r; if (!map.free(x, z, .3) || String(map.push(x, z, .3)) !== String([x, z])) continue; const [px, pz, yaw] = hisBack(x, z), to = Math.atan2(x - px, z - pz), off = Math.abs(Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw))); assert.ok(Math.hypot(x - px, z - pz) > .62, `in her at ${x.toFixed(1)}, ${z.toFixed(1)}`); if (x > HOOK[0] + .3) assert.ok(off > 1.1, `he sees her at ${x.toFixed(1)}, ${z.toFixed(1)}: ${off.toFixed(2)}`); } });
test('from the pump to the socket she has to stop at least once', () => { const [x, z] = START[3], l = LAMPS[0], d = Math.hypot(SOCKET[0] - x, SOCKET[2] - z); let lit = 0; for (let k = 0; k < d - reach.again; k += .01) if (Math.hypot(x + (SOCKET[0] - x) * k / d - l.x, z + (SOCKET[2] - z) * k / d - l.z) < l.r) lit += .01; assert.ok(lit / 2.05 > 1.4 && lit / 2.05 < 3, `${(lit / 2.05).toFixed(1)} s in the light`); });
test('the van drives in and out between posts, pump, shop, sign and dancer, also when she steers it wide', () => {
  for (const [name, P, wide] of [['in', IN, 0], ['out', OUT, 0], ['out', OUT, -1], ['out', OUT, 1]]) { const line = track(P); for (let m = 0; m < line.length; m += .1) { let [x, z, yaw] = line.at(m); const s = Math.sin(yaw), c = Math.cos(yaw), k = wide * SIDE(m / line.length); x -= c * k; z += s * k; if (z > LOT.z1) continue; // a box of 2 x 5 metres along the way
    const over = (px, pz, r) => { const dx = px - x, dz = pz - z; return Math.abs(dx * s + dz * c) < 2.5 + r && Math.abs(dx * c - dz * s) < 1.02 + r; }, at = `${name} ${wide} at ${m.toFixed(1)} m, ${x.toFixed(1)}, ${z.toFixed(1)}`;
    for (const p of map.POSTS) assert.ok(!over(p.x, p.z, .06), `${at}: post ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); assert.ok(!over(DANCER[0], DANCER[2], .45), `${at}: dancer`); if (name === 'out') { assert.ok(!over(-.7, -1.7, .25), `${at}: pump`); for (const a of [-1, 1]) for (const b of [-2.5, 2.5]) assert.ok(z + b * c - a * 1.02 * s > -9.2, `${at}: the shop`); } } }
});
test('the line she drives starts and ends where it should, nose to the way it goes', () => { const a = track(IN), b = track(OUT), [x, z, yaw] = a.at(a.length); assert.ok(Math.hypot(x - VAN[0], z - VAN[1]) < .01); assert.ok(Math.abs(Math.abs(yaw) - Math.PI) < .06, `stands ${yaw.toFixed(2)}`); assert.ok(Math.abs(Math.abs(b.at(0)[2]) - Math.PI) < .16); assert.ok(b.length > 45 && b.length < 75, String(b.length)); });

// ---------- the whole game, in plain node ----------
const { D, him, player, sound } = g, { now, sensors } = D.place, away = () => Math.hypot(him.x - player.x, him.z - player.z), play = sound.play; let t = 0, heard = [];
sound.play = function (name, ...a) { heard.push([name.replace(/\d$/, ''), t]); return play.call(this, name, ...a); };
/** A player who knows only what is on the screen, until f says so. first() and then() run around every step. */
const plays = (f, then = () => { }, first = () => { }, bot = {}) => { const tick = g.tick; g.tick = dt => { first(dt); const r = tick(dt); t += dt; then(dt); return r; }; return playthrough({ limit: 200, ...bot, until: f }).finally(() => { g.tick = tick; }); };
const saw = { ring: 0, face: 0, empty: 0, wrong: 0, turned: 0 }, text = id => document.getElementById(id).hidden ? '' : document.getElementById(id).textContent;
before(async () => {
  let gap = 0; g.play(0); saw.log = (await plays(() => D.chapter === 5 && player.cine || D.place.id !== 'station', () => {
    gap = text('goal') || D.cutting || g.eyes.u.black.value > .5 ? 0 : gap + 1 / 60; if (gap > saw.empty) Object.assign(saw, { empty: gap, where: D.chapter }); if (now.holds && saw.looks === undefined) { const a = player.yawTo(him.x, him.z) - player.yaw; saw.looks = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); } if (D.chapter === 3 && him.shine === 1 && !now.grips && ++saw.turned === 72) { player.camera.updateMatrixWorld(); const v = him.where('head'); v.y += .37; saw.hat = v.project(player.camera).y; }
    if (now.held && player.still) { if (/walk/i.test(text('hint'))) saw.wrong++; saw.key ||= /let go/i.test(text('hint')); }
    if (now.pumps) { saw.from ??= t; saw.to = t; } if (saw.from && sensors.lit(5)) saw.far ??= t; if (D.chapter === 1 && saw.from && !now.fan && !player.free && (D.focus !== null || D.goalId)) saw.ring++;
    if (now.grips) { saw.hiss ??= t; const v = him.where('head').clone().project(player.camera); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) saw.face++; if (now.shut === 1 && !saw.shut) Object.assign(saw, { shut: t, far_: away(), back: Math.cos(Math.atan2(him.x - player.x, him.z - player.z) - player.facing), lit: sensors.lit(0) }); } if (saw.shut && !sensors.lit(0)) saw.dark ??= t; if (now.held) saw.free ??= t;
  }, () => him.g.updateMatrixWorld(true) /* or nobody knows where his head is before the first picture */)).log; saw.deaths = D.deaths;
});
test('one errand after the other, and the first one makes sense: help, the box, the dancer, the tank', () => { assert.equal(saw.deaths, 0); assert.deepEqual(saw.log.filter(l => /goal:/.test(l)).map(l => l.replace(/.*goal: /, '')), ['Get help', 'Pick up the last box', 'Load the box', 'Plug in the dancer', 'Fill the tank', 'Hold still', 'Lure him away with the dancer', 'Get in the van', 'Start the van', 'Drive away']); });
test('there is always a word on the plate, from the first second in the van to the last', () => assert.ok(saw.empty < 1, `empty for ${saw.empty.toFixed(1)} s in scene ${saw.where}`));
test('when he goes to the pump her eyes go with him', () => assert.ok(saw.looks < .35, `she looks ${saw.looks?.toFixed(2)} past him`));
test('when he turns round to her his whole hat is under the big sign', () => assert.ok(saw.hat < .35, `it ends at ${saw.hat?.toFixed(2)}`));
test('when he has let go of her hand the sign names the key she needs, and not to walk', () => { assert.ok(saw.key); assert.equal(saw.wrong, 0); });
test('the tank is full after eight seconds, and far out a light goes on when she has hardly begun', () => { assert.ok(saw.to - saw.from < 9, `${(saw.to - saw.from).toFixed(1)} s`); assert.ok(saw.far - saw.from < 2, `${(saw.far - saw.from).toFixed(1)} s`); });
test('while the dancer folds up there is no ring and no cross over him', () => assert.equal(saw.ring, 0));
test('at the plug he comes up behind her and takes her hand, and she never sees his face', () => {
  assert.ok(saw.shut, 'his claw closes'); assert.ok(saw.far_ < .9 && saw.back < -.3, `${saw.far_.toFixed(1)} m away, ${saw.back.toFixed(1)}`); assert.ok(saw.shut - saw.hiss > 3, `${(saw.shut - saw.hiss).toFixed(1)} s after the hiss`); assert.equal(saw.face, 0);
  assert.ok(saw.lit, 'the lamp is on while he holds it'); assert.ok(saw.dark > saw.shut + 1 && saw.dark < saw.free, 'it goes out, and he lets go');
});
/** She does what the screen says up to the plug, and then what first() says. How many seconds after the hiss he kills her, if he does */
const hand = async (first, put) => { g.play(3); const deaths = D.deaths; let hiss = null, dead = null, near = 9, set = !put; heard = []; await plays(() => D.chapter > 3 && now.hugs || dead && t > dead + .3, () => { if (now.grips) hiss ??= t; if (D.cutting) dead ??= t; else if (hiss) near = Math.min(near, away()); }, () => { if (!set && player.free) { set = true; player.put(...put); } first?.(); }); return { deaths: D.deaths - deaths, after: dead && dead - hiss, near, pulled: heard.some(([s]) => s === 'haul') }; };
test('whoever lets go while he has her hand is pulled away by it', async () => { let gone = false; const r = await hand(() => { if (now.shut === 1) gone = true; if (gone) player.hold = false; }); assert.equal(r.deaths, 1); assert.ok(r.pulled); });
test('whoever does not find the key has more than a second after the hiss', async () => { const r = await hand(() => { if (now.grips) player.hold = false; }); assert.equal(r.deaths, 1); assert.ok(r.after > 1.5, `${r.after.toFixed(1)} s`); });
test('when the light is out she may move', async () => { let out = false; const r = await hand(() => { if (now.shut === 1 && !sensors.lit(0)) out = true; if (out && !now.held) player.hold = false; }); assert.ok(out); assert.equal(r.deaths, 0); });
test('from whichever side she takes the plug, he comes up to her and never walks through her', async () => { for (const a of [45, 135, 225, 315].map(d => d * Math.PI / 180)) { const r = await hand(null, [SOCKET[0] + Math.sin(a) * 1.25, SOCKET[2] + Math.cos(a) * 1.25, a, -.35]); assert.equal(r.deaths, 0); assert.ok(r.near > .3 && r.near < 1, `${r.near.toFixed(2)} m`); } });
test('whoever lets go every three seconds under the lamps is not told to hold still when it is time to walk', async () => { g.play(2); let from = null; await plays(() => D.chapter > 3, () => { if (D.chapter === 3) from ??= t; }, undefined, { clumsy: 3 }); assert.ok(from && D.chapter > 3 && t - from < 40, `${(t - from).toFixed(0)} s`); });
