// The two wires of the telephone: they stay whole, lie on what is under them, and their ends are where they belong.
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import * as T from 'three';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
test('the wire is pulled, falls, is carried to her bed and held to her ear, and never tears or sinks', async () => {
  const g = await boot(''); g.D.state = 'play'; await g.jump('home'); g.play(0); g.tick(1 / 60);
  const t = g.D.place.world.things, V = (x, y, z) => new T.Vector3(x, y, z), run = s => { for (let i = 0; i < s * 60; i++) t.update(1 / 60); };
  const whole = (why, gives = 1.04) => { for (const l of [t.line, t.short]) { let long = 0; for (let i = 0; i <= l.n; i++) { const [x, y, z] = l.p.slice(i * 3, i * 3 + 3); assert.ok([x, y, z].every(Number.isFinite), why); assert.ok(y > -.001, `${why}: ${y} m under the floor`); if (i) long += Math.hypot(x - l.p[i * 3 - 3], y - l.p[i * 3 - 2], z - l.p[i * 3 - 1]); } assert.ok(long < l.n * l.seg * gives, `${why}: ${long} m long`); } };
  t.place(); t.loose = 0; run(2); whole('in the wall'); assert.ok(t.plug.position.distanceTo(V(-.318, .28, -3.45)) < .001);
  t.loose = 1; run(2); whole('pulled'); assert.ok(t.plug.position.distanceTo(V(.05, .01, -3.15)) < .01, 'it lies on the boards');
  for (let i = 0; i <= 120; i++) { const k = i / 120; t.place(V(-.17 + .17 * k, .78 + .3 * Math.sin(k * Math.PI), -3.45 - 3.61 * k), Math.PI / 2 * (1 + k)); t.update(1 / 60); } whole('carried', 1.12); run(2); whole('on her lap');
  t.lays(V(.17, .66, -7.12)); run(2); assert.ok(t.plug.position.y > .69 && Math.abs(t.plug.position.x - .17) < .01, 'on the blanket, not under it');
  const ear = V(.2, .84, -7.42); t.lifts(ear, new T.Quaternion()); run(1); whole('at her ear'); assert.ok(t.receiver.getWorldPosition(V()).distanceTo(ear) < .001); t.lifts(null); assert.ok(t.receiver.position.y < .12); t.last(true); assert.ok(t.coats[3].visible);
});
