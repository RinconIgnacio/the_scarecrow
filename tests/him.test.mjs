// How he moves: head first and feet last, his claws along the wall, and his weight in every step
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
let g; const start = async () => { if (!g) { g = await boot('part=mill&at=3'); await g.enter(true); g.cut(function* () { yield () => false; }()); } const h = g.him; h.hand = h.face = h.target = null; h.shine = 0; h.calm = 0; h.y = 0; return h.at(0, 0, 0).be('stalk', 5, true).show(); };
const DT = 1 / 60, run = (h, s, f) => { for (let t = 0; t < s; t += DT) { f?.(t); h.update(DT); h.g.updateWorldMatrix(true, true); } };
const faces = b => { const v = new T.Vector3(); b.getWorldDirection(v); return Math.atan2(v.x, v.z); }, at = b => new T.Vector3().setFromMatrixPosition(b.matrixWorld);

test('a turn goes through him from the top: head, then chest, then hips', async () => {
  const h = await start(); run(h, .5); const half = {}; run(h, 1.2, t => { h.yaw = Math.min(Math.PI / 2, 2.5 * t); for (const k of ['Head', 'Chest', 'Hips']) if (half[k] === undefined && faces(h.b[k]) > Math.PI / 4) half[k] = t; });
  assert.ok(half.Head < half.Chest - .03 && half.Chest < half.Hips - .03, JSON.stringify(half));
});
test('when something moves his face is on it before his shoulders have begun to turn', async () => {
  const h = await start(); run(h, .5); h.target = new T.Vector3(6, 1.6, 0); h.act('notice', 9); h.quick = .6; run(h, .22);
  assert.ok(faces(h.b.Head) > .9, `head ${faces(h.b.Head).toFixed(2)}`); assert.ok(Math.abs(faces(h.b.Chest)) < .25, `chest ${faces(h.b.Chest).toFixed(2)}`);
});
test('on his rounds his claws trail along the wall beside him, and she hears it', async () => {
  const h = await start(), said = [], was = [h.on, h.solid]; h.on = n => said.push(n); h.solid = (x, z, y, far) => !far && x < -.82; run(h, 3, () => { h.z += .95 * DT; }); const tip = at(h.b.Middle3_R ?? h.b.Middle3_L), hand = ['L', 'R'].map(S => at(h.b['Hand_' + S])).sort((a, b) => a.x - b.x)[0]; [h.on, h.solid] = was;
  assert.ok(hand.x < -.5 && hand.x > -.8 && hand.y > .9, `the hand is at ${hand.x.toFixed(2)}, ${hand.y.toFixed(2)}`); assert.ok(said.includes('drags')); assert.ok(Math.min(...['L', 'R'].map(S => at(h.b['Middle3_' + S]).x)) > -.93, `the claw goes ${tip.x.toFixed(2)} into the wall`);
});
// [how he goes, m/s, his chest up and down in cm, steps a second, both feet in the air]
for (const [mode, v, up, pace, flies] of [['stalk', .95, [3.5, 9], [.9, 1.5], false], ['stalk', 1.5, [3.5, 10], [1.4, 2.2], false], ['hunt', 3.3, [4, 12], [2, 3.1], true], ['hunt', 4.7, [5, 14], [2, 3], true]])
  test(`${v} metres a second: his weight goes through every step, and a foot that is down stays there`, async () => {
    const h = await start(); h.be(mode, 5, true); let low = 9, high = -9, steps = 0, air = 0, slide = 0; const was = [1, 1], from = [null, null]; run(h, 1.5, () => { h.z += v * DT; });
    run(h, 4, () => { const y = h.b.Chest.matrixWorld.elements[13]; low = Math.min(low, y); high = Math.max(high, y); if (h.feet.every(f => f.t < 1)) air++;
      h.feet.forEach((f, i) => { if (f.t < 1 && was[i] >= 1) steps++; was[i] = f.t; if (f.t < 1) { from[i] = null; return; } const p = at(h.b['Toe2_' + f.S]); from[i] ??= p; slide = Math.max(slide, Math.hypot(p.x - from[i].x, p.z - from[i].z)); }); h.z += v * DT; });
    const cm = (high - low) * 100, a = steps / 4; assert.ok(cm > up[0] && cm < up[1], `up and down ${cm.toFixed(1)} cm`); assert.ok(a >= pace[0] && a <= pace[1], `${a} steps a second`); assert.equal(air > 10, flies, `${air} pictures in the air`); assert.ok(slide < .045, `a claw slides ${(slide * 100).toFixed(1)} cm`);
  });
