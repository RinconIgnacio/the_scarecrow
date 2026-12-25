import test from 'node:test';
import assert from 'node:assert/strict';
import { ways, BOXES, CHAIRS, DOOR, DOORS, EMPTY, ERRANDS, GAP, HER, HIDES, LOW, map, Needle, NODES, NOTES, PAIRS, PHRASE, ROOM, ROPE, SEATS, SINGERS, SPOT, STANDS, STARTS, counts, glow } from '../src/work-map.js';

const { abs, hypot } = Math, far = (a, b) => hypot(a[0] - b[0], a[1] - b[1]), length = r => { let s = 0; for (let i = 1; i < r.length; i++) s += far(r[i - 1], r[i]); return s; }, way = (a, b) => length([a, ...map.route(...a, ...b)]);

test('everything stands in its room and nothing stands in something else', () => {
  const list = Object.entries(BOXES); for (const [k, [x, z, w, d]] of list) assert.ok(Object.values(ROOM).some(r => x - w / 2 >= r.x0 && x + w / 2 <= r.x1 && z - d / 2 >= r.z0 && z + d / 2 <= r.z1), `${k} sticks out of its room`);
  for (const [i, [a, p]] of list.entries()) for (const [b, q] of list.slice(i + 1)) assert.ok(abs(p[0] - q[0]) >= (p[2] + q[2]) / 2 - 1e-6 || abs(p[1] - q[1]) >= (p[3] + q[3]) / 2 - 1e-6, `${a} stands in ${b}`);
});
test('every corner is free and every way between two of them can be walked', () => {
  map.open.tp = true; for (const [k, p] of Object.entries(NODES)) { const [a, b] = map.push(...p, .28); assert.ok(map.free(...p, .28) && far([a, b], p) < 1e-6, `${k} is not free`); }
  for (const [a, b] of PAIRS) assert.ok(map.clear(...NODES[a], ...NODES[b], 0, .28), `no way from ${a} to ${b}`); map.open.tp = false;
});
test('what he gets up for leads him from corner to corner, and never into the sewn door', () => {
  for (const [k, list] of Object.entries(ERRANDS)) { const p = list.map(e => Array.isArray(e) ? e[0] : e); assert.equal(p[0], 'Tn'); assert.equal(p.at(-1), 'Tn'); for (const q of p) assert.ok(NODES[q], `${k}: ${q} is no corner`); for (let i = 1; i < p.length; i++) { const r = [NODES[p[i - 1]], ...map.route(...NODES[p[i - 1]], ...NODES[p[i]])]; for (let j = 1; j < r.length; j++) assert.ok(map.clear(...r[j - 1], ...r[j], 0, .27), `${k}: from ${p[i - 1]} to ${p[i]}`); assert.ok(length(r) < 14, `${k}: ${length(r).toFixed(1)} m from ${p[i - 1]} to ${p[i]}`); } }
});
test('she can start, hide and work where the story says', () => {
  for (const [i, [x, z]] of STARTS.entries()) if (![0, 1, 6].includes(i)) assert.ok(map.free(x, z, .28) && far(map.push(x, z, .28), [x, z]) < 1e-6, `start ${i}`);
  for (const [k, x, z] of HIDES) assert.ok(map.free(x, z, .28) && far(map.push(x, z, .28), [x, z]) < 1e-6, `hide ${k}`);
  for (const [k, p] of Object.entries(STANDS)) if (k !== 'mychair') assert.ok(map.free(...p, .28) && far(map.push(...p, .28), p) < 1e-6, `stand ${k}`);
  for (const k in STANDS) if (SPOT[k]) assert.ok(far(STANDS[k], [SPOT[k][0], SPOT[k][2]]) < 1.5, `${k} is out of reach`);
});
test('every goal can be reached with the sewn door shut and any other door shut as well', () => {
  const goals = [STANDS.shears, STANDS.hoist, STANDS.rope, STANDS.seat, [-5.9, -11], [-10.6, 5.5]]; for (const shut of DOORS.filter(k => k !== 'tp')) { map.open[shut] = ways.open[shut] = false; for (const a of goals) for (const b of goals) if (a !== b) { const r = [a, ...map.route(...a, ...b)]; for (let i = 1; i < r.length; i++) assert.ok(map.clear(...r[i - 1], ...r[i], 0, .27), `${shut} shut: from ${a} to ${b}`); } map.open[shut] = ways.open[shut] = true; }
});
test('she gets under the table on her haunches and only then', () => {
  assert.deepEqual(LOW.filter(k => !BOXES[k]), []); let [x, z] = [3.1, 0]; for (let i = 0; i < 60; i++) [x, z] = map.walk(x, z, x - .05, z, .3); assert.ok(x > 2.9, 'she walks through the table'); for (let i = 0; i < 60; i++) [x, z] = map.walk(x, z, x - .05, z, .3, true); assert.ok(x < .5, 'she cannot crawl under it'); assert.equal(map.under(x, z), 'table'); assert.equal(map.under(...NODES.Ts), null);
});
test('two places near the rope hide her from the door, from the rope and from the platform', () => {
  const eyes = [NODES.np_p, [ROPE[0], ROPE[2]], STANDS.hoist], near = HIDES.filter(([, x, z]) => far([x, z], STANDS.rope) < 6.2 && way(STANDS.rope, [x, z]) / 2.05 < 3); const good = near.filter(([, x, z]) => eyes.every(e => !map.clear(...e, x, z, .95))); assert.ok(good.length >= 2, `only ${good.map(g => g[0])}`);
});
test('eleven at the table, and she is the one who is counted ninth', () => {
  assert.equal(Object.keys(SEATS).length, 11); assert.deepEqual([...counts.table].sort(), Object.keys(SEATS).sort()); assert.equal(counts.table.indexOf('old'), 7); assert.equal(counts.table.indexOf('her'), 8); assert.deepEqual(SEATS.her.slice(0, 2), [HER.x, HER.z]);
  for (const [k, s] of Object.entries(SEATS)) for (const [j, t] of Object.entries(SEATS)) if (k < j) assert.ok(far(s, t) > .7, `${k} sits on ${j}`);
  assert.equal(SINGERS.front.length + SINGERS.back.length, 9); assert.ok(SINGERS.front.every(x => abs(x - GAP[0]) >= .79)); assert.equal(CHAIRS.length, 3); for (const e of Object.values(EMPTY)) assert.ok(e.seat || e.stand);
});
test('the needle: a movement counts only after the shaft has run out and she has had time to notice', () => {
  const n = new Needle().goes([[PHRASE * 2, 2.4]]); let t = 0, stop = null, go = null, counted = 0; for (; t < 9; t += 1 / 60) { const e = n.step(1 / 60); if (e === 'stop') stop = t; if (e === 'go') go = t; if (n.listens && !counted) counted = t; }
  assert.ok(abs(stop - 6.4) < .05 && abs(go - 8.8) < .05, `${stop} ${go}`); assert.ok(counted - stop > .8, `she has ${counted - stop} s`); assert.equal(glow(1), 1); assert.equal(glow(0), .35); assert.ok(abs(glow(0, 1) - .7) < .01);
  assert.ok(NOTES.every((v, i) => !i || v > NOTES[i - 1]));
});
