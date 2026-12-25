// Her own body, the way she sees it: feet that stay where they stand, arms that hang while she walks, a hand that finds the wall
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
let g; const start = async () => { if (!g) { g = await boot('part=mill&at=3'); await g.enter(true); g.cut(function* () { yield () => false; }()); } const p = g.player; p.put(-6, 8, .4, 0); Object.assign(p, { legs: true, may: true, free: true, cine: null }); g.her.carry = 'torch'; g.D.torch = g.D.dim = 1; g.D.fear = g.D.fearGoal = 0; g.him.show(false); return p; };
const run = (s, f) => { for (let t = 0; t < s; t += 1 / 60) { g.tick(1 / 60); f?.(t); } }, at = o => { o.updateWorldMatrix(true, false); return new T.Vector3().setFromMatrixPosition(o.matrixWorld); }, seen = o => { const v = at(o), w = v.clone().applyMatrix4(g.camera.matrixWorldInverse); return w.z > -.05 ? { y: -9 } : v.project(g.camera); }; // behind her eyes is not in the picture
const bone = (root, name) => { let b; root.traverse(o => { if (o.isBone && o.name === name) b = o; }); assert.ok(b, `no bone ${name}`); return b; };

test('a foot that is down stays there, walking and running', async () => {
  for (const [keys, most, z] of [[['KeyW'], .02, 14], [['KeyW', 'ShiftLeft'], .02, 14], [['KeyD'], .025, 10.6], [['KeyS'], .02, 5]]) {
    const p = await start(), { feet, whole } = g.her, balls = ['ball_l', 'ball_r'].map(n => bone(whole.g, n)), from = [null, null]; let worst = 0, steps = 0; p.put(-6.4, z, .12, 0); /* along the aisle: nothing in her way */ run(.3); for (const k of keys) p.keys.add(k);
    run(2.2, t => { if (t < .8) return; whole.g.updateWorldMatrix(true, true); feet.f.forEach((f, i) => { if (f.q < 1) { if (from[i]) steps++; from[i] = null; return; } const b = at(balls[i]); from[i] ??= b; worst = Math.max(worst, Math.hypot(b.x - from[i].x, b.z - from[i].z)); }); }); p.keys.clear();
    assert.ok(steps >= 2, `${keys}: only ${steps} steps`); assert.ok(worst < most, `${keys}: a foot slides ${(worst * 100).toFixed(1)} cm`);
  }
});
test('while she walks her free hand hangs out of the picture, and the torch stays in it', async () => {
  const p = await start(), l = bone(g.her.arms, 'hand_l'), r = bone(g.her.arms, 'middle_01_r'); p.keys.add('KeyW'); let high = -9, low = 9; run(3, t => { if (t < 1) return; g.camera.updateMatrixWorld(); high = Math.max(high, seen(l).y); low = Math.min(low, seen(r).y); }); p.keys.clear();
  assert.ok(high < -1, `the left hand comes up to ${high.toFixed(2)}`); assert.ok(low > -1.1, `the torch hand sinks to ${low.toFixed(2)}`);
});
test('beside a wall her hand lies on it, and it comes back when the wall ends', async () => {
  const p = await start(), l = bone(g.her.arms, 'hand_l'), was = g.her.solid; p.put(-6, 8, 0, 0); g.her.solid = x => x < -6.5; run(1.2); const on = at(l); g.her.solid = () => false; run(1.2); const off = at(l); g.her.solid = was;
  assert.ok(Math.abs(on.x + 6.5) < .14 && on.y > 1, `the hand is ${(on.x + 6.5).toFixed(2)} m from the wall, ${on.y.toFixed(2)} m up`); assert.ok(off.y < 1, `it stays up at ${off.y.toFixed(2)}`);
});
