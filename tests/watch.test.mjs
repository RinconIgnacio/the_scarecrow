import test from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../src/layout.js'; import { Watch, ROUTES, howItEnds } from '../src/watch.js';
for (const k in L.open) L.open[k] = true;
const DT = 1 / 60, me = (x, z, o = {}) => ({ x, z, yaw: 0, moves: 0, gasp: false, hung: true, still: true, ...o });
const run = (w, secs, who, bodies, o) => { const seen = []; for (let t = 0; t < secs; t += DT) { const p = typeof who === 'function' ? who(t, w) : who, e = w.step(DT, p, bodies, typeof o === 'function' ? o(t) : o); for (const k of e) seen.push([+t.toFixed(1), k]); assert.ok(Number.isFinite(w.x + w.z + w.yaw), 'not a number'); assert.ok(L.free(w.x, w.z, .28), `in a wall at ${w.x}, ${w.z}`); if (e.includes('catch')) break; } return seen; };
const has = (seen, k) => seen.some(e => e[1] === k);

test('whoever holds still is never caught, not even in the middle of his way', () => { for (const [x, z] of [[-10.6, 6], [0, 3.5], [10.5, 6], [-8.6, 1], [-2.1, 11]]) assert.ok(!has(run(new Watch('cross'), 120, me(x, z)), 'catch'), `${x},${z}`); });
test('walking in front of him is seen, and freezing in time saves you', () => {
  let froze = false; const w = new Watch('cross').put(0, 3.5, Math.PI / 2), s = run(w, 40, (t, w) => (froze ||= w.state === 'hunt') ? me(7, 3.5) : me(7, 3.5 + Math.sin(t) * .3, { moves: 1 }));
  assert.ok(has(s, 'notice')); assert.ok(has(s, 'inspect'), JSON.stringify(s)); assert.ok(has(s, 'pass')); assert.ok(!has(s, 'catch'));
});
test('a row of bodies between them does not save her, and two ways of the same length do not hold him', () => {
  for (const [a, b, x, z] of [[0, 3.42, -2.9, -1.2], [0, 3.5, -2.9, -1.2], [.9, 3.5, .9, 7.8], [0, -11.5, 4.7, -8.4], [-1.44, -6.3, -1.4, 5.9]]) for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
    const w = new Watch('cross').put(a, b); w.mark = { x, z }; w.events = []; w.be('hunt'); let t = 0; for (; t < 15 && Math.hypot(w.x - x, w.z - z) > 2.4; t += dt) w.step(dt, me(x, z), []); assert.ok(t < 14, `from ${a}, ${b} he never gets to ${x}, ${z} at ${Math.round(1 / dt)} pictures a second: ${w.x.toFixed(2)}, ${w.z.toFixed(2)}`);
  }
});
test('going on walking gets you caught', () => { const w = new Watch('cross').put(0, 3.5, Math.PI / 2); let x = 6; const s = run(w, 30, () => me(x = Math.min(10.5, x + 2 * DT), 3.5, { moves: 1 })); assert.ok(has(s, 'catch')); });
test('he sees nothing through a wall or behind his back', () => { assert.equal(new Watch().put(-10.6, 5).sees(me(-14, 5)), 0); assert.equal(new Watch().put(0, 3.5, 0).sees(me(0, -2)), 0); assert.ok(new Watch().put(0, 3.5, Math.PI).sees(me(0, 0)) > 0); });
test('a breath or a step while he looks you in the face ends it', () => {
  for (const wrong of [{ moves: 1 }, { gasp: true }]) { const w = new Watch('cross').put(0, 3.5, Math.PI / 2); w.mark = { x: 3, z: 3.5 }; w.be = w.be; w.events = []; w.be('search'); let at = null; const s = run(w, 30, t => { if (w.close && at === null) at = t; return me(3, 3.5, at !== null && t > at + 2 ? wrong : {}); }); assert.ok(has(s, 'lean')); assert.ok(has(s, 'catch'), JSON.stringify(s)); }
});
test('off a crossbar he carries you to one instead of leaving', () => { const w = new Watch('cross').put(0, 3.5, Math.PI / 2); w.events = []; w.mark = { x: 3, z: 3.5 }; w.be('search'); const s = run(w, 20, me(3, 3.5, { hung: false })); assert.ok(has(s, 'carry')); assert.ok(!has(s, 'pass')); });
test('a body somebody pushed draws him, and one he brushed himself does not', () => {
  const b = { x: 7, z: 6, swing: .3, kind: 'body', floor: true }, w = new Watch('cross').put(-3, 3.5, Math.PI / 2), s = run(w, 12, me(-10, -11), [b]); assert.ok(has(s, 'calm') && has(s, 'hand'), JSON.stringify(s));
  const c = { x: 0, z: 4.6, swing: 0, kind: 'body', floor: true }, v = new Watch('cross').put(0, 3.5, Math.PI / 2); run(v, .2, me(-10, -11), [c]); c.swing = .3; assert.ok(!has(run(v, 4, me(-10, -11), [c]), 'calm'));
});
test('the crank brings him across the hall in time to matter, but not too soon to hide', () => { const w = new Watch('crank'); let when = null; run(w, 30, (t) => { if (when === null && w.far({ x: 5.35, z: 14.9 }) < 3) when = t; return me(5.35, 14.9); }, [], t => ({ loud: t < 3 ? { x: 6.45, z: 15.3 } : null })); assert.ok(when > 6 && when < 22, `${when}`); });
test('up close he sees her breathe, further away he does not', () => { const near = run(new Watch('cross').put(3, 3.5, Math.PI / 2), 12, me(6.4, 3.5, { still: false }), [], { busy: true }); assert.ok(has(near, 'catch') || has(near, 'notice'), JSON.stringify(near)); const w = new Watch('cross').put(-9, 3.5, Math.PI / 2); w.rest = 99; assert.ok(!has(run(w, 12, me(2, 3.5, { still: false })), 'notice')); });
test('he walks every round without getting stuck', () => { for (const r in ROUTES) { const w = new Watch(r), seen = new Set(); run(w, 150, () => { seen.add(w.at); return me(-20, -1.5); }); assert.equal(seen.size, ROUTES[r].length, r); } });
test('he walks round her to see her face, and round her again when he leaves', () => {
  for (const [x, z] of [[0, 3.5], [-10.6, 2], [-19, -1.5]]) for (const from of [0, 1.4, 3.1, 4.6]) { const a = 1.571 + from, w = new Watch('cross').put(x + Math.sin(a) * 2.1, z + Math.cos(a) * 2.1, a + Math.PI); if (!L.free(w.x, w.z, .3)) continue; w.events = []; w.be('search'); w.mark = { x, z };
    let near = 9; const s = run(w, 26, (t, w) => { near = Math.min(near, w.far({ x, z })); return me(x, z, { yaw: 1.571 }); }); assert.ok(has(s, 'lean') && has(s, 'pass'), JSON.stringify(s)); assert.ok(near > .7, `through her at ${x}, ${z} from ${from}: ${near.toFixed(2)}`); }
});
test('somebody he has only just let go has him before her face once more, also when he comes running', () => {
  const w = new Watch('cross').put(-1, 3.5, Math.PI / 2), p = me(3, 3.5, { yaw: Math.PI / 2 }); Object.assign(w, { events: [], spare: 9, mark: { x: 3, z: 3.5 } }); w.be('hunt'); let off = 9; // she looks east, he comes from the west
  const s = run(w, 7, (t, w) => { if (w.rest > 0) off = Math.min(off, Math.abs(Math.atan2(w.z - p.z, w.x - p.x))); return p; }); assert.ok(off < .6, `${off.toFixed(2)} beside her face`); assert.ok(has(s, 'stands')); assert.ok(!has(s, 'catch'));
});
test('when the rail has carried her off while he looked, he has to come and get her', () => {
  const w = new Watch('lit').put(0, 3.5, Math.PI / 2); w.events = []; w.mark = { x: 3, z: 3.5 }; w.be('search'); let off = 0, down = null, froze = null; const s = run(w, 40, t => { if (w.close) off = Math.min(6, off + .7 * DT); if (off > 4 && down === null) down = t; const x = 3 + off, moves = down !== null && t < down + .5 ? 1 : 0; if (down !== null && !moves) froze ??= t; return me(x, 3.5, { yaw: -1.571, moves, still: !moves }); });
  assert.ok(down !== null && !has(s, 'catch'), JSON.stringify(s)); assert.ok(has(s, 'notice'), JSON.stringify(s));
});
test('how he kills her: from above, from behind, on a bar, face to face, and never twice the same way if he can help it', () => {
  assert.equal(howItEnds({ above: true, behind: true, runs: true }), 'up'); assert.equal(howItEnds({ behind: true, runs: true }), 'drag'); assert.equal(howItEnds({ hung: true }), 'gut'); assert.equal(howItEnds({}), 'neck');
  assert.equal(howItEnds({ behind: true, runs: false }), 'neck', 'nobody who stands still is pulled off her feet'); for (const from of [{ behind: true, runs: true }, { hung: true }, {}]) { const a = howItEnds(from), b = howItEnds({ ...from, last: a }), c = howItEnds({ ...from, last: b }); assert.notEqual(a, b); assert.notEqual(b, c); }
});
test('whoever keeps dying in one place gets a growl for a slip before he takes her, and only for one', () => {
  const slips = n => (t, w) => { const at = w.state === 'inspect' && w.close ? w.t : 9; return me(3, 3.5, { still: !(at > 1 && at < 1.05 || n > 1 && at > 2.4 && at < 2.45) }); }, fresh = mild => { const w = new Watch('cross').put(0, 3.5, Math.PI / 2); w.events = []; w.mark = { x: 3, z: 3.5 }; w.be('search'); w.mild = mild; return w; };
  assert.ok(has(run(fresh(0), 40, slips(1)), 'catch')); const once = run(fresh(1), 40, slips(1)); assert.ok(has(once, 'doubt')); assert.ok(!has(once, 'catch')); assert.ok(has(run(fresh(1), 40, slips(2)), 'catch'));
});
test('he walks off, and from the second time on he looks back once: first only to frighten her, after that whoever moves has been seen', () => {
  const off = (back, moves) => { const w = new Watch('cross').put(1.9, 3.5, Math.PI / 2), seen = []; Object.assign(w, { back, events: [] }); w.be('leave'); w.x = 1.2; let at = null; for (let t = 0; t < 7; t += DT) { const on = at !== null && t > at + moves[0] && t < at + moves[1]; const e = w.step(DT, me(3, 3.5, { yaw: -Math.PI / 2, moves: on ? 1 : 0, still: !on }), []); if (e.includes('glance')) at ??= t; seen.push(...e.map(k => [t, k])); } return { seen, w }; }, no = [9, 9];
  assert.ok(!has(off(0, no).seen, 'glance'), 'the first time he only goes');
  const first = off(1, [1.2, 2]); assert.ok(has(first.seen, 'glance') && has(first.seen, 'on')); assert.ok(!has(first.seen, 'notice'), 'the first look back does her no harm');
  assert.ok(has(off(2, [1.2, 2]).seen, 'notice'), 'then he sees who moves'); assert.ok(!has(off(2, no).seen, 'notice'), 'and not who holds still'); assert.ok(!has(off(2, [0, .6]).seen, 'notice'), 'the crack comes before the look');
  assert.equal(off(2, no).seen.filter(e => e[1] === 'glance').length, 1, 'once');
});
test('he never stands in front of somebody who holds still in his way until the breath is gone', () => {
  const { map } = L, bad = []; let n = 0;
  for (const [name, r] of Object.entries(ROUTES)) for (let i = 0; i < r.length; i++) {
    const to = (i + 1) % r.length, [ax, az] = map.NODE[r[i]], [bx, bz] = map.NODE[r[to]], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; if (l < 4) continue;
    for (const f of [.4, .7]) for (const off of [-.5, 0, .5]) {
      const x = ax + ux * l * f + uz * off, z = az + uz * l * f - ux * off; if (!map.free(x, z, .3)) continue; const w = new Watch(name, i); w.at = to; w.yaw = Math.atan2(ux, uz); let near = 0, most = 0; n++;
      for (let t = 0; t < 45; t += DT) { w.step(DT, me(x, z, { hung: false }), []); near = Math.hypot(w.x - x, w.z - z) < 1.6 && w.rest <= 0 && w.state === 'patrol' ? near + DT : 0; most = Math.max(most, near); } if (most > 6) bad.push(`${name} ${r[i]}>${r[to]} she stands at ${x.toFixed(1)}, ${z.toFixed(1)}: ${most.toFixed(0)} s`);
    }
  }
  assert.ok(n > 100, `only ${n} places`); assert.deepEqual(bad, []);
});
test('once he has given up on a way he walks on, and does not stand there for a minute', () => {
  const stands = []; for (let i = 0; i < 40; i++) { // she stands in his way for twenty seconds, then nobody is there and nothing moves
    const w = new Watch(['cross', 'lit', 'crank'][i % 3], i % 6), gone = me(99, 99, { still: false }); w.seed = 1 + i * 7919; for (let t = 0; t < 4 + i % 5; t += DT) w.step(DT, gone, []);
    const x = w.x + Math.sin(w.yaw) * 1.5, z = w.z + Math.cos(w.yaw) * 1.5; w.spare = 25; for (let t = 0; t < 20; t += DT) w.step(DT, me(x, z), []);
    let still = 0, most = 0; for (let t = 0; t < 60; t += DT) { const [a, b] = [w.x, w.z]; w.step(DT, gone, []); still = Math.hypot(w.x - a, w.z - b) < 1e-3 ? still + DT : 0; most = Math.max(most, still); } stands.push(Math.round(most)); }
  assert.ok(Math.max(...stands) < 6, `seconds he stood: ${stands}`); // longer than he ever stops to look at one of his own
});
