// The game knows which room she stands in: the echo, the rain on the roof and her torch go by it. In the mill doors and rooms share their names, and for ten versions its hall sounded like the little office.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { boot } from '../dev/headless.mjs';
after(() => setImmediate(() => process.exit()));

test('in every place, every room is noticed', async () => {
  const g = await boot(''), wrong = [];
  for (const [name, place] of Object.entries(g.PARTS)) {
    if (!place.map || name === 'his') continue; // there she is not herself
    await g.jump(name); g.cut(function* () { yield () => false; }()); g.player.cine = null;
    for (const [room, r] of Object.entries(place.map.ROOM)) { g.player.put((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, 0); for (let i = 0; i < 3; i++) g.tick(1 / 60); if (g.D.room !== room) wrong.push(`${name}: in ${room} she is in ${g.D.room}`); }
  }
  assert.deepEqual(wrong, []);
});
