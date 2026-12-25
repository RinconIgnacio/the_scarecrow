import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';
import { DOOR, DROPS, FLIGHT, Guest, HALL, HE, KNEEL, Match, NEW, OLD, PASS, PORCH, REACH, ROOM, SPOT, START, STOPS, TIRES, Tube, VAN, WARN, WAY_IN, WINDOW, enters, map, rolls, round, sits, slip } from '../src/house-map.js';

const S = 1 / 60, near = ([ax, az], [bx, bz]) => Math.hypot(ax - bx, az - bz);
/** Goes from a to b on her own feet and says where she has been. */
function walks([x, z], [bx, bz], v = 1.1) { const been = [[x, z]]; for (let i = 0; i < 60 * 60 && near([x, z], [bx, bz]) > .12; i++) { const [nx, nz] = map.next(x, z, bx, bz), d = Math.hypot(nx - x, nz - z) || 1, s = Math.min(d, v * S); [x, z] = map.walk(x, z, x + (nx - x) / d * s, z + (nz - z) / d * s); been.push([x, z]); } return been; }

test('every scene starts on free ground', () => { for (const [x, z] of START) { assert.ok(map.free(x, z), `${x} ${z}`); const [a, b] = map.push(x, z, .3); assert.ok(near([a, b], [x, z]) < .01, `${x} ${z} stands in something`); } });
test('the door keeps her out until it opens', () => { map.open.front = false; assert.ok(!map.free(0, -.5) || !map.clear(0, .6, 0, -.6)); const [x, z] = map.walk(0, .5, 0, -.2); assert.ok(z > .3); map.open.front = true; assert.ok(map.clear(0, .9, 0, -1.5, 0, .28)); });
test('from the van to the door, into the room, past him to the socket, and back out again', () => {
  sits(false); map.open.front = true; let w = walks(START[0], [0, .95]); assert.ok(near(w.at(-1), [0, .95]) < .13); w = walks(START[1], START[2]); assert.ok(near(w.at(-1), START[2]) < .13); sits(true); w = walks(START[2], KNEEL); assert.ok(near(w.at(-1), KNEEL) < .13);
  assert.ok(Math.min(...w.map(p => near(p, HE))) > .75, 'she squeezes through him'); for (const [when] of DROPS.slice(0, 2)) assert.ok(w.some(p => when(...p)), 'the picture never dies on her way'); const at = DROPS.slice(0, 2).map(([when]) => w.findIndex(p => when(...p))); const far = (a, b) => w.slice(a, b).reduce((s, p, i) => s + near(p, w[a + i + 1]), 0); assert.ok(far(0, at[0]) > .3 && far(at[0], at[1]) > 1.2, `${at}: she needs a few steps with the picture on before each`);
  sits(false); w = walks(START[4], [VAN[0] - 1.5, 15.9], 2); assert.ok(near(w.at(-1), [VAN[0] - 1.5, 15.9]) < .13);
});
test('where he bends over the chair, the window is behind him as she sees it from the floor', () => { const [x, z] = KNEEL, a = p => Math.atan2(p[0] - x, p[1] - z), him = a([-3.78, -2.36]); assert.ok(him > a([WINDOW.x0, 0]) && him < a([WINDOW.x1, 0])); });
test('the socket and the box are at her hands', () => { assert.ok(near([SPOT.socket[0], SPOT.socket[2]], KNEEL) < .8); assert.ok(near([SPOT.plug[0], SPOT.plug[2]], KNEEL) < 1.15, 'her arms, and the carton is wide'); assert.ok(near([SPOT.socket[0], SPOT.socket[2]], HE) < .95, 'the lead lies beside his knee'); });
test('he comes in round her, wherever she has stopped', () => {
  sits(false); enters(true); for (let x = -3.6; x < -1.5; x += .3) for (let z = -4.3; z < -2.2; z += .3) { if (!map.free(x, z) || near(map.push(x, z, .3), [x, z]) > .01) continue; const w = round(WAY_IN, x, z); assert.ok(Math.min(...w.map(p => near(p, [x, z]))) > .7, `${x} ${z}`); for (let i = 1; i < w.length; i++) assert.ok(near(w[i], w[i - 1]) < .8, `he jumps at ${x} ${z}`); for (const p of w) if (p[1] < -.4) assert.ok(map.free(p[0], p[1], .05), `${x} ${z}: through the wall at ${p}`); assert.ok(near(w.at(-1), HE) < .01); } enters(false);
});
test('the ball: a stroke every second or so, over the net, down, and never still', () => {
  const m = new Match(), hits = [], over = []; let was = m.x; for (let t = 0; t < 12; t += S) { const e = m.step(S); if (e === 'hit') hits.push([t, m.x]); if (Math.sign(was) !== Math.sign(m.x)) over.push(m.y); if (!e) assert.ok(Math.abs(m.x - was) > .001); assert.ok(m.y > -.01 && Math.abs(m.x) < REACH + .02); was = m.x; }
  assert.ok(hits.length > 8); hits.slice(1).forEach(([t, x], i) => { assert.ok(Math.abs(t - hits[i][0] - FLIGHT) < .03); assert.ok(Math.sign(x) !== Math.sign(hits[i][1])); }); assert.ok(Math.min(...over) > .22);
});
test('the old set warns before it goes, and comes back', () => { const t = new Tube(), seen = []; t.dies(3); for (let s = 0; s < 5; s += S) { const e = t.step(S); if (e) seen.push([e, s]); } assert.deepEqual(seen.map(e => e[0]), ['flickers', 'dark', 'light']); assert.ok(Math.abs(seen[1][1] - WARN) < .05 && Math.abs(seen[2][1] - WARN - 3) < .05); });
test('whoever waits for ever gets a dark one all the same', () => { const t = new Tube(); let n = 0; for (let s = 0; s < TIRES * 3 + 9; s += S) if (t.step(S) === 'dark') n++; assert.equal(n, 3); });
test('while the ball flies he sees nobody', () => { const g = new Guest(); for (let i = 0; i < 600; i++) assert.equal(g.step(S, true, { still: false, moves: 2, gasp: false }), null); });
test('when it is gone he stops, looks, and takes whoever moves', () => {
  const run = still => { const g = new Guest(), out = []; for (let s = 0; s < 4; s += S) { const e = g.step(S, false, { still: still(s), moves: still(s) ? 0 : 1, gasp: false }); if (e) out.push([e, s]); if (e === 'catch') break; } return out; };
  assert.deepEqual(run(() => true).map(e => e[0]), ['stops', 'looks']); assert.deepEqual(run(s => s > .5).map(e => e[0]), ['stops', 'looks']); const late = run(() => false); assert.equal(late.at(-1)[0], 'catch'); assert.ok(late.at(-1)[1] > STOPS + slip(0) - .05 && slip(3) > slip(0));
  const g = new Guest(); g.step(S, false, { still: true }); for (let i = 0; i < 60; i++) g.step(S, false, { still: true }); assert.equal(g.step(S, false, { still: false, gasp: true }), 'catch');
});
test('the ring goes round her and lies down at her knee', () => { const p = Array.from({ length: 200 }, (_, i) => rolls(i / 199)); assert.ok(near(p.at(-1), KNEEL) < .45); let turn = 0; for (let i = 1; i < p.length; i++) { const a = q => Math.atan2(q[0] - KNEEL[0], q[1] - KNEEL[1]), d = a(p[i]) - a(p[i - 1]); turn += Math.atan2(Math.sin(d), Math.cos(d)); } assert.ok(Math.abs(turn) > 6); });
test('the numbers fit together', () => { assert.ok(ROOM.x1 === PASS.x0 && HALL.x0 === PASS.x1 && PASS.z0 > HALL.z0 && DOOR.x0 > HALL.x0 && DOOR.x1 < HALL.x1); assert.ok(WINDOW.x0 > ROOM.x0 && WINDOW.x1 < ROOM.x1 && WINDOW.x0 > PORCH.x0); for (const s of [OLD, NEW]) assert.ok(map.roomAt(s.screen[0], s.screen[2]) === 'room'); });

// ---------- and played: the whole game, in plain node ----------
after(() => setImmediate(() => process.exit()));
let g, D, him, player, house, van, t = 0; const heard = [], $ = id => document.getElementById(id), text = id => $(id).hidden ? '' : $(id).textContent, here = n => D.place === house && D.chapter === n;
/** A player who knows only what is on the screen, until f says so. first() before every step, then() after it. */
const plays = (f, then = () => { }, first = () => { }) => { const tick = g.tick; g.tick = dt => { first(dt); const r = tick(dt); t += dt; then(dt); return r; }; return playthrough({ limit: 260, until: f }).finally(() => { g.tick = tick; }); };
/** What she gets every time the old set goes out. face: she sees his eyes. light: for how long the ball was there before. talk: while somebody was talking. behind: how far round behind her he stops. night: how much her eyes have got used to it. back: how far from his place he is when the picture is back */
const darks = () => { const list = []; let was = true, lit = 0; return { list, step() { if (!here(2) || D.cutting || house.world.fresh.on) return; const { on } = house.world.old; if (!on && was) list.push({ face: false, talk: !!text('say'), light: lit, behind: 0, night: 0, back: null }); const d = list.at(-1); if (!on) { if (him.shine > .5) d.face = true; d.night = house.world.moon; const a = Math.atan2(him.x - player.x, him.z - player.z) - player.facing; d.behind = Math.hypot(him.x - player.x, him.z - player.z) < 1.1 ? Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) : 0; } if (on && !was) d.back = near([him.x, him.z], HE); lit = on ? lit + S : 0; was = on; } }; };

describe('played', () => {
const saw = { darks: darks(), empty: 0, longest: 0, held: 0, crossed: 0, high: 0, slipper: false, rule: 0, both: 0, walk: 0 };
before(async () => {
  g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); ({ D, him, player } = g); ({ house } = await import('../src/house.js')); ({ van } = await import('../src/van.js')); await g.jump('house'); const { sound } = g, { play } = sound; sound.play = function (name, ...a) { heard.push([name, t, D.place.id + D.chapter]); return play.call(this, name, ...a); };
  let gap = 0; g.play(0); await plays(() => D.place.id === 'road', dt => {
    saw.darks.step(); if (D.place !== house || g.state !== 'play') return; if (here(2) && house.world.old.mess > .5 && /walk/i.test(text('hint'))) saw.walk += dt; if (here(0) && him.g.visible && him.y > -1.12) saw.hat ??= t; const goal = text('goal'); gap = goal ? 0 : gap + dt; saw.longest = Math.max(saw.longest, gap); if (!goal) saw.empty += dt;
    if (here(3) && D.dread === .5) { if (/hold still/i.test(goal)) saw.held += dt; if (!$('mark').hidden) saw.crossed += dt; } if (here(2) && !saw.darks.list.length && /ball/.test(text('hint'))) { saw.rule += dt; if (text('say')) saw.both += dt; } if (here(4)) { if (him.g.visible) saw.high = Math.max(saw.high, him.y); saw.slipper ||= van.seated && house.world.sets.slipper.visible; }
  });
});
test('nobody dies who does what the screen says, from the van to the road', () => { assert.equal(D.place.id, 'road'); assert.equal(D.deaths, 0); });
test('the corner says what to do nearly all the time, and in the dark that is to hold still, without a cross', () => { assert.ok(saw.longest < 2, `empty for ${saw.longest.toFixed(1)} s`); assert.ok(saw.empty < 5, `empty for ${saw.empty.toFixed(1)} s in all`); assert.ok(saw.held > 40, `hold still for ${saw.held.toFixed(0)} s`); assert.ok(saw.crossed < .1); });
test('the rule of the ball is alone on the screen for two seconds before the picture goes for the first time', () => { assert.ok(saw.rule > 2, `${saw.rule.toFixed(1)} s`); assert.ok(saw.both < .8, `${saw.both.toFixed(1)} s of it while he talks`); });
test('no sign tells her to walk when the picture begins to flicker', () => assert.ok(saw.walk < .05, `${saw.walk.toFixed(1)} s`));
test('after the first dark one the ball is there long enough for a few steps', () => assert.ok(saw.darks.list[1].light > 2.2, `${saw.darks.list[1].light.toFixed(1)} s`));
test('his hat grows out of her shadow less than three seconds after the last knock', () => { const s = saw.hat - heard.find(([n]) => n === 'cartonknock')[1] - 1.35; assert.ok(s > 1 && s < 3, `${s.toFixed(1)} s`); });
test('the picture never goes while somebody is talking', () => { assert.ok(saw.darks.list.length > 2); assert.ok(saw.darks.list.every(d => !d.talk), JSON.stringify(saw.darks.list)); });
test('he comes to look at her once. After that she only hears him, until he looks at her over the old man', () => {
  const l = saw.darks.list, middle = l.slice(1, -1); assert.ok(l[0].face && l.at(-1).face, JSON.stringify(l)); assert.ok(middle.length && middle.every(d => !d.face), JSON.stringify(l)); assert.ok(middle.every(d => d.behind > 2.2 && d.night > 6 && d.back < .05) && l.at(-1).night === 1, `behind her, and then back before the set: ${JSON.stringify(l)}`);
});
test('whoever has died there does not get his face a second time', async () => {
  await g.jump('house'); g.play(2); let lost = false; await plays(() => D.deaths > 0, () => { }, () => { if (here(2) && !house.world.old.on) lost = true; if (lost) { player.hold = false; player.keys.add('KeyA'); } }); assert.equal(D.deaths, 1); const d = darks(); await plays(() => here(3) && !D.cutting, () => { if (!D.cutting && $('dead').hidden) d.step(); });
  assert.equal(D.deaths, 1); assert.ok(d.list.length > 1); assert.ok(d.list.slice(0, -1).every(o => !o.face), JSON.stringify(d.list));
});
test('whoever has the plug in while he goes round her finds him before the set again, and the room as dark as it was', async () => {
  await g.jump('house'); g.play(2); let on = 0, ring = false, lit = false, round = false; const at = TIRES + WARN + STOPS + slip(0) / 2 - 2.7; // so late she takes it that the last bit falls into the dark
  await plays(() => D.deaths > 0 || lit, () => { round ||= ring && !!house.now.round; lit = house.world.fresh.on; }, dt => { ring = here(2) && g.goal === 'plug' && house.now.down && !house.now.bends && !D.cutting; if (house.world.old.on) on += dt; else if (!ring) on = 0; if (ring) { player.use = on > at; player.hold = !player.use && on < at - .5; } });
  assert.equal(D.deaths, 0); assert.ok(round, 'he was on his way round her'); assert.equal(house.now.round, null); assert.equal(house.world.moon, 1); assert.ok(near([him.x, him.z], HE) < .05, `he is ${near([him.x, him.z], HE).toFixed(2)} m from his place`);
});
test('he walks out of the yard with him, on his feet, and the slipper stays', () => { assert.ok(saw.high < .1, `he is ${saw.high.toFixed(1)} m high`); assert.ok(saw.slipper); assert.equal(heard.filter(([s, , p]) => /^wing/.test(s) && p === 'house4').length, 0); });
for (const [name, moves] of [['while he looks at her', () => him.shine > .5], ['when he has just gone out of the light', () => house.world.sets.slipper.position.z > 5 && !him.g.visible]]) test(`whoever moves in the van ${name} is taken out of her window, and sits in the van again`, async () => {
  await g.jump('house'); g.play(4); let gone = false, moved = 0, signed = 0; await plays(() => D.deaths > 0, dt => { if (gone && !D.cutting) { moved += dt; if (/hold/i.test(text('hint'))) signed += dt; } }, () => { if (here(4) && van.seated && player.may && moves()) gone = true; if (gone && !D.cutting) player.hold = false; });
  assert.equal(D.deaths, 1); assert.ok(moved > 1 && moved < 5, `${moved.toFixed(1)} s after she let go`); assert.ok(signed > .9, `the key was there for ${signed.toFixed(1)} s`); let beside = 9; await plays(() => !$('dead').hidden, () => { if (him.g.visible) beside = Math.min(beside, him.x - VAN[0]); }); assert.ok(beside < -1, 'he is at her side of the van');
  let feet = 0; await plays(() => D.place.id === 'road', dt => { if (here(4) && $('dead').hidden && !van.seated) feet += dt; }); assert.ok(feet < .1, `on her feet for ${feet.toFixed(1)} s`); assert.equal(D.deaths, 1);
});
for (const n of [3, 4]) test(`whoever holds still as long as the plate says so, and breathes when a sign says so, has the breath for it: ${n === 3 ? 'in the dark' : 'in the van'}`, async () => {
  await g.jump('house'); g.play(n); const deaths = D.deaths; let least = 1; await plays(() => !here(n) || D.deaths > deaths, () => { if (here(n)) least = Math.min(least, player.air); }, () => { if (here(n) && (n === 3 || van.seated)) player.hold = /hold still/i.test(text('goal')) && !/let go/i.test(text('hint')); });
  assert.equal(D.deaths, deaths); assert.ok(least > .05, `${least.toFixed(2)} left`);
});
});
