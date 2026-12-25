import test from 'node:test'; import assert from 'node:assert/strict';
import { GAP, POST, Prowler, SECOND, SPOT, START, Wind, slip, inCorn, map, plants, tall } from '../src/corn-map.js';
const DT = 1 / 60, dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, me = (x, z, o = {}) => ({ x, z, still: true, moves: 0, gasp: false, ...o });
/** seconds, who(t, him) → her, when it is calm */
const run = (p, secs, who, calm = () => true) => { const seen = []; for (let t = 0; t < secs; t += DT) { for (const e of p.step(DT, who(t, p), calm(t))) seen.push([+t.toFixed(2), e]); assert.ok(Number.isFinite(p.x + p.z + p.yaw), 'not a number'); if (p.state === 'catch') break; } return seen; };
const has = (s, k) => s.some(e => e[1] === k), at = (s, k) => s.find(e => e[1] === k)?.[0];

test('the way: from the van through the gap to the key, and back to the lock', () => {
  const [x, z] = START[0], [kx, , kz] = SPOT.key; for (const [a, b, c, d] of [[x, z, kx, kz], [kx, kz, SPOT.lock[0], 38.2]]) { const r = map.route(a, b, c, d); assert.ok(r.length > 1); assert.ok(r.some(p => Math.hypot(p[0] - GAP[0], p[1] - GAP[1]) < 2), 'not through the gap'); }
  for (const [a, b] of START) assert.ok(map.free(a, b), `${a}, ${b}`); assert.ok(!map.free(0, 36), 'over the gate');
});
test('to her chin by the fence, over her head in the middle, and nothing grows where he has trodden', () => {
  assert.ok(tall(-6, 34) * 2.1 < 1.55); assert.ok(tall(-16, 6) * 2.1 > 2.1); assert.ok(!inCorn(POST[0] + 2, POST[1])); assert.ok(!inCorn(...GAP)); assert.ok(!inCorn(0, 10)); assert.ok(inCorn(...SECOND)); assert.ok(tall(...SECOND) * 2.1 < 2, 'the second one has to look over it');
  const p = plants(dice(5)); assert.ok(p.length > 14000 && p.length < 34000, `${p.length}`);
});
test('the calm comes over the field: far up the wind it is there first', () => {
  const w = new Wind(), up = [-10, 0], down = [-10, 30]; w.turns(0, -10, 20); assert.equal(w.at(-10, 20), 1); let a = null, b = null, c = null; for (let t = 0; t < 6; t += DT) { w.step(DT); if (a === null && w.at(...up) < .1) a = t; if (b === null && w.at(-10, 20) < .1) b = t; if (c === null && w.at(...down) < .1) c = t; }
  assert.ok(a < b - .6 && b < c - .3, `${a} ${b} ${c}`); assert.ok(Math.abs(b - 2.2) < .5, `${b}`); w.turns(1, 0, 0); for (let t = 0; t < 5; t += DT) w.step(DT); assert.equal(w.at(0, 0), 1);
});
test('in the wind he hears nobody, whatever she does', () => { const s = run(new Prowler(6, 0), 30, t => me(0, t * .3, { still: false, moves: 2 }), () => false); assert.deepEqual(s, []); });
test('whoever stands still when it stops only hears him go by', () => { for (const pass of [1, 2.4, 4]) { const p = Object.assign(new Prowler(7, 3), { pass }); let near = 99; const s = run(p, 14, (t, p) => { near = Math.min(near, Math.hypot(p.x, p.z)); return me(0, 0); }); assert.ok(has(s, 'walks')); assert.ok(!has(s, 'rush')); assert.ok(near > pass - .5 && near < pass + .5, `${pass}: ${near}`); } });
test('one more step after the wind has gone is forgiven, going on walking is not', () => {
  assert.ok(!has(run(new Prowler(7, 0), 12, t => me(0, 0, t < 1.2 ? { still: false, moves: 1 } : {})), 'rush'));
  const s = run(new Prowler(7, 0), 12, t => me(0, -t, { still: false, moves: 1 })); assert.ok(at(s, 'rush') < 2.2, JSON.stringify(s)); assert.ok(has(s, 'catch'));
});
test('freezing while he comes saves her: he stands up before her, looks and goes', () => {
  const p = new Prowler(8, 0); let when = null; const s = run(p, 20, (t, p) => { if (p.state === 'rush') when ??= t; return me(0, 0, when !== null && t > when + .5 ? {} : { still: false, moves: 1 }); }); assert.ok(has(s, 'rises') && has(s, 'looks') && has(s, 'sinks'), JSON.stringify(s)); assert.ok(!has(s, 'catch'));
});
test('one move under his eyes ends it, and so does running out of breath', () => { for (const wrong of [{ still: false, moves: 1 }, { gasp: true }, { still: false }]) { const p = Object.assign(new Prowler(5, 0), { comes: true }), s = run(p, 20, (t, p) => me(0, 0, p.state === 'looks' && p.t > 1 ? wrong : {})); assert.ok(has(s, 'looks')); assert.ok(has(s, 'catch'), JSON.stringify([wrong, s])); } });
test('he comes to her when the story says so, although she did everything right', () => { const p = Object.assign(new Prowler(6, 4), { comes: true }), s = run(p, 20, () => me(0, 0)); assert.ok(has(s, 'steals') && has(s, 'looks') && !has(s, 'catch')); assert.ok(at(s, 'looks') < 9, JSON.stringify(s)); });
test('standing without holding still is only safe when he is far', () => { assert.ok(!has(run(Object.assign(new Prowler(12, 0), { pass: 7 }), 5, () => me(0, 0, { still: false })), 'rush')); assert.ok(has(run(new Prowler(4, 0), 5, () => me(0, 0, { still: false })), 'rush')); });
test('after four deaths half a second of letting go is forgiven, and a whole one still is not', () => {
  const under = (deaths, long) => has(run(Object.assign(new Prowler(5, 0), { comes: true, slip: slip(deaths) }), 20, (t, p) => me(0, 0, p.state === 'looks' && p.t > 1 && p.t < 1 + long ? { still: false } : {})), 'catch');
  assert.ok(under(0, .5)); assert.ok(!under(0, .2)); assert.ok(!under(4, .5)); assert.ok(under(4, 1)); assert.equal(slip(40), slip(4));
});
