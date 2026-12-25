// Crouching: what it hides, what it costs, and that it ends by itself where a scene needs her on her feet
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { Watch } from '../src/watch.js';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
const at = (o = {}) => ({ x: -5, z: -7.6, yaw: 0, moves: 1, still: false, gasp: false, hung: false, low: false, ...o });
test('behind the bales he sees her head when she stands and nothing when she crouches, until he is near enough to look over them', () => {
  const w = new Watch('lit', 1).put(-5, -1, Math.PI); assert.equal(w.open(at()), true); assert.equal(w.open(at({ low: true })), false);
  w.put(-5, -6.0, Math.PI); assert.equal(w.open(at({ low: true })), true);
});
test('he goes past and never notices her there, but whoever stands is found', () => {
  const pass = low => { const w = new Watch('lit', 1).put(-6.6, -1.5, Math.PI); w.state = 'look'; w.mark = { x: -5, z: -7.6 }; w.t = 0; let seen = 0; for (let t = 0; t < 1.2; t += 1 / 60) { w.x = -6.6 + t * 1.4; w.z = -1.5; w.yaw = Math.PI; seen = Math.max(seen, w.sees(at({ low }))); } return seen; };
  assert.equal(pass(true), 0); assert.ok(pass(false) > 0);
});
let g; const plays = async () => { if (!g) { g = await boot('part=mill&at=3'); await g.enter(true); } return g; }, run = (s, f) => { for (let t = 0; t < s; t += 1 / 60) { f?.(); g.tick(1 / 60); } };
test('she goes down, walks at half the pace, and counts half as much as somebody who walks upright', async () => {
  await plays(); g.cut(function* () { yield () => false; }()); const p = g.player; const walks = () => { p.put(-6, 14, 0, 0); run(.2); p.keys.add('KeyW'); run(1.2); const o = { v: p.speed, moves: p.moves, y: g.camera.position.y }; p.keys.clear(); return o; };
  Object.assign(p, { legs: true, may: true, free: true, cine: null }); const up = walks(); p.put(-6, 14, 0, 0); run(.2); p.stoop(); p.keys.add('KeyW'); run(1.2); const low = { v: p.speed, moves: p.moves, y: g.camera.position.y }; p.keys.clear();
  assert.ok(low.v < up.v * .62, `${low.v} against ${up.v}`); assert.equal(up.moves, 1); assert.equal(low.moves, .5); assert.ok(up.y - low.y > .45, `${up.y} and ${low.y}`);
});
test('she gets up by herself when she runs, when a scene takes her legs, and when a scene begins again', async () => {
  await plays(); const p = g.player, down = () => { p.put(-6, 14, 0, 0); Object.assign(p, { legs: true, free: true }); run(.1); p.stoop(); run(.5); assert.ok(p.low > .8, 'she did not go down'); };
  down(); p.keys.add('KeyW'); p.keys.add('ShiftLeft'); run(1); p.keys.clear(); assert.ok(p.low < .1, 'running'); down(); p.legs = false; run(1); assert.ok(p.low < .1, 'no legs'); p.legs = true; down(); g.play(3, true); assert.equal(p.low, 0); assert.equal(p.crouch, false);
});
