// The yard in the first light: she takes the eighth place herself. Whatever a player does there, nobody is stuck and nobody waits long. The whole game, in plain node.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, complaints } from '../dev/headless.mjs';
import { POSTS } from '../src/layout.js';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); await g.jump('mill'); const { eight } = await import('../src/eight.js'), { D, him, player } = g, { x: X, z: Z } = POSTS[5], dt = 1 / 60;
/** One player who does what kind says, until she sits in the next chapter. */
async function morning(kind) {
  D.deaths = D.tries = 0; D.stuck = null; D.state = 'play'; await g.jump('mill'); g.play(9); let t = 0, flew = false; const to = (x, z) => { player.yaw = Math.atan2(player.x - x, player.z - z); player.keys.add('KeyW'); }, seen = new Set();
  for (; t < 100 && D.place.id === 'mill' && !D.deaths; t += dt) {
    player.keys.clear(); player.use = player.hold = false; if (him.g.visible && him.y > 1.5) flew = true; if (D.goalId) seen.add(D.goalId);
    if (!D.cutting && !player.cine) {
      if (kind === 'hides') { if (player.z < 27) to(4.5, 28); else player.hold = true; }
      else if (D.goalId === 'van' && !player.tied) { to(0, 46); player.keys.add('ShiftLeft'); }
      else if (D.goalId === 'among') { if (kind !== 'open' && !player.bar && Math.hypot(X - player.x, Z - player.z) > .8) to(X, Z); else player.hold = true; }
      else if (D.goalId === 'van') { if (kind === 'never') player.hold = true; else to(0, 46); }
      else if (D.goalId === 'sleeves' && kind !== 'lazy') player.use = true;
    }
    g.tick(dt); if (Math.round(t * 60) % 20 === 0) await new Promise(setImmediate);
  } return { t, flew, seen, deaths: D.deaths, place: D.place.id, sewn: eight.now.sewn };
}
for (const [kind, says] of Object.entries({ post: 'whoever hangs on the empty post and waits', open: 'whoever holds still in the open', hides: 'whoever stops before he comes', never: 'whoever never lets go again', lazy: 'whoever does not touch the seam' })) test(`${says} comes to the end of it alive, in less than a minute and a half`, async () => {
  const r = await morning(kind); assert.equal(r.deaths, 0); assert.equal(r.place, 'ninth', `still in the yard after ${r.t.toFixed(0)} s`); assert.ok(r.t < 90, `${r.t.toFixed(0)} s`); assert.ok(r.flew, 'he never came'); assert.ok(r.seen.has('among'));
});
test('nothing is missing up there', () => { assert.deepEqual([...new Set(complaints)], []); });
