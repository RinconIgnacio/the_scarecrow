import test from 'node:test';
import assert from 'node:assert/strict';
import { Follower, Sentry } from '../src/pair.js';
const dt = 1 / 60;

test('he goes stiff one second after she does, and never walks into her', () => {
  const he = new Follower(1).put(0, 0, { x: 1, z: 0 }); let x = 1, near = 9, t = 0, stiffAt = 0; for (; t < 6; t += dt) { x += 1.25 * dt; he.step(dt, { x, z: 0, still: false }); near = Math.min(near, x - he.x); } assert.ok(he.v > 1.1 && he.v < 1.45, `keeps up: ${he.v}`); assert.ok(near > .9, `nearest ${near}`);
  for (t = 0; t < 2; t += dt) { he.step(dt, { x, z: 0, still: true }); if (he.moves === 0 && !stiffAt) stiffAt = t; } assert.ok(Math.abs(stiffAt - 1) < .05, `stiff after ${stiffAt}`); const at = he.x; he.step(1, { x, z: 0, still: true }); assert.ok(Math.abs(he.x - at) < .02 && he.v === 0);
  for (t = 0; t < .9; t += dt) he.step(dt, { x, z: 0, still: false }); assert.equal(he.moves, 0, 'and he stays stiff a second too long'); for (t = 0; t < .3; t += dt) he.step(dt, { x, z: 0, still: false }); assert.ok(he.moves > 0);
});
/** She walks the whole way. react: seconds from the crack of his neck until she holds still. */
function walk(react, { stops = true, warn = 1.75 } = {}) {
  let n = 1; const eyes = new Sentry({ warn, roll: () => (n = n * 16807 % 2147483647) / 2147483647 }), he = new Follower().put(0, 0, { x: 1, z: 0 }); let x = 1, t = 0, heard = -9, look = false;
  while (x < 20 && t < 200) { t += dt; const still = stops && (look || heard >= 0 && t - heard > react); if (!still) x += 1.25 * dt; he.step(dt, { x, z: 0, still }); const e = eyes.step(dt, Math.max(still ? 0 : 1, he.moves)); if (e === 'crack') heard = t; if (e === 'look') look = true; if (e === 'back') { look = false; heard = -9; } if (e === 'seen') return { seen: true, t, x }; }
  return { seen: false, t, x, turns: eyes.turns };
}
test('whoever stops when his neck cracks gets the two of them to the van', () => { for (const react of [.15, .3, .6]) { const r = walk(react); assert.equal(r.seen, false, `${react} s`); assert.ok(r.x >= 20 && r.turns >= 2 && r.t < 60, JSON.stringify(r)); } });
test('whoever walks on is seen, and so is whoever stops in time for herself but not for him', () => { assert.ok(walk(0, { stops: false }).seen); assert.ok(walk(1.4).seen, 'she stands, he does not'); });
