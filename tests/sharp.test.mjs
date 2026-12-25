// Where he hunts for long he is sharper: he sees where his head is turned, hears steps but nobody on her haunches, remembers where she stood, and lets her breathe
import test from 'node:test';
import assert from 'node:assert/strict';
import { Watch } from '../src/watch.js';

const map = { NODE: { a: [0, 0], b: [0, 60] }, clear: () => true, walk: (x, z, a, b) => [a, b], next: (x, z, a, b) => [a, b], crosses: () => 0, free: () => true }, DT = 1 / 60;
const him = (sharp = true) => Object.assign(new Watch(['a', 'b'], 0, map), { sharp, at: 1 }), her = o => ({ x: 0, z: 40, yaw: 0, moves: 0, still: true, gasp: false, hung: false, ...o });
const at = (w, d, a) => ({ x: w.x + Math.sin(w.yaw + a) * d, z: w.z + Math.cos(w.yaw + a) * d });

test('he sees where his hat points, not where his feet point', () => {
  const w = him(), left = her({ ...at(w, 6, .95), moves: 1 }), right = her({ ...at(w, 6, -.95), moves: 1 });
  w.gaze = .9; assert.ok(w.sees(left) > .4); assert.equal(w.sees(right), 0); w.gaze = -.9; assert.equal(w.sees(left), 0); assert.ok(w.sees(right) > .4);
});
test('on his round his head goes from side to side, and it is slow enough to be read', () => {
  const w = him(); let lo = 0, hi = 0, fast = 0, was = 0; for (let t = 0; t < 40; t += DT) { w.step(DT, her()); lo = Math.min(lo, w.gaze); hi = Math.max(hi, w.gaze); fast = Math.max(fast, Math.abs(w.gaze - was) / DT); was = w.gaze; } assert.ok(lo < -.5 && hi > .5, `${lo.toFixed(2)} to ${hi.toFixed(2)}`); assert.ok(fast < 2, `${fast} rad/s`);
});
for (const [name, moves, hears] of [['steps close behind him make him turn', 1, true], ['on her haunches she can walk behind him', .5, false]]) test(name, () => {
  const w = him(); let turned = false; for (let t = 0; t < 14 && !turned; t += DT) { const p = at(w, 2.5, Math.PI); w.step(DT, her({ ...p, moves, still: false, low: moves < 1 })); turned = w.state === 'look'; } assert.equal(turned, hears, w.state);
});
test('running is heard from the other end of the hall', () => { const w = him(), p = at(w, 11.5, Math.PI); let t = 0; for (; t < 6 && w.state === 'patrol'; t += DT) w.step(DT, her({ ...p, moves: 2, still: false })); assert.equal(w.state, 'look'); assert.ok(w.mark); });
test('he looks where she stood the last time', () => {
  const w = him(), old = { x: 6, z: 4 }; w.knows = [old]; w.mark = { x: 0, z: 5 }; w.events = []; w.be('search'); let near = 99; for (let t = 0; t < 20; t += DT) { w.step(DT, her({ x: 0, z: 50 })); near = Math.min(near, w.far(old)); } assert.ok(near < 1.1, `${near.toFixed(1)} m from it`);
});
test('the same place twice: he looks at her for longer', () => {
  const times = []; for (const knows of [[], [{ x: 0, z: 2 }], [{ x: 0, z: 2 }, { x: 0, z: 2 }]]) { const w = him(); w.knows = knows; w.stand = { x: 0, z: 1 }; w.events = []; w.be('inspect'); w.looks = 5; let t = 0; for (; t < 20 && w.state === 'inspect'; t += DT) w.step(DT, her({ x: 0, z: 2, yaw: Math.PI, hung: true })); times.push(t); } assert.ok(times[1] > times[0] + 1 && times[2] > times[1] + 1, times.map(t => t.toFixed(1)).join(' '));
});
test('after a while near her he goes away, and when she has been alone for long he comes back', () => {
  const w = him(); let left = 0; for (let t = 0; t < 60 && !left; t += DT) { w.spare = 5; w.step(DT, her({ ...at(w, 5, Math.PI) })); if (w.state === 'leave') left = t; } assert.ok(left > 12 && left < 30, `after ${left.toFixed(0)} s`);
});
test('in the scenes of the story he is as he was', () => { const w = him(false); for (let t = 0; t < 30; t += DT) w.step(DT, her({ ...at(w, 5, Math.PI), moves: 1, still: false })); assert.equal(w.gaze, 0); assert.equal(w.state, 'patrol'); });
