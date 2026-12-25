// Half a minute behind the wheel: he goes past the moon with the old man in his arms, then he stands at the roadside, and then the same one stands in her lane. The whole game, in plain node.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit())); // the game never ends by itself
let g, D, him, player, road, WAITS, MOON, light; const $ = id => document.getElementById(id), text = id => $(id).hidden ? '' : $(id).textContent, S = 1 / 60;
before(async () => { g = await boot('part=road&at=0'); ({ D, him, player } = g); ({ road, WAITS, MOON, light } = await import('../src/road.js')); await g.enter(true); });
/** Drives until f says so, and does what the sign says: way() 1 left, -1 right, 0 not at all. each() after every step. */
async function drives(f, way, each = () => { }) { let told = false; for (let t = 0; t < 70 && !f(); t += S) { if (/round him/i.test(text('hint'))) told = true; player.keys.clear(); const to = way.call ? way() : way; if (told && to && road.now.lane - road.far.off < 1.9 && road.now.lane - road.far.off > -1.9) player.keys.add(to > 0 ? 'KeyA' : 'KeyD'); if (!$('dead').hidden && Math.floor(t * 2) % 2) dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' })); g.tick(S); each(t); await (t > 26 ? new Promise(setImmediate) : null); /* the next place loads */ } }
const there = () => D.place === road, arrived = () => !there() && g.state === 'play', post = () => road.far.way - him.z; // how far down the road he stands

test('he flies past the moon while she calls for help, and is gone before he stands at the roadside', async () => {
  let time = 0, near = 9, carried = 0, down = 9, last = 999, falls = 0; const posts = WAITS.map(() => 99), said = new Set();
  await drives(arrived, 1, t => {
    if (!there()) return; time = t; said.add(text('say')); const { way } = road.far; if (!him.g.visible) return;
    if (road.load.visible) { const a = Math.atan2(him.x, -him.z) + road.tar.yaw, high = Math.atan2(him.y + 1.2 - 1.68, Math.hypot(him.x, him.z)); near = Math.min(near, Math.hypot(a - MOON[0], high - MOON[1])); carried += S; if (road.load.position.y < him.y + .6 || road.load.position.distanceTo(him.where('head')) > 1.6) falls += S; if (t > 9) { const [r, f] = light(way); down = Math.atan2(him.x, -him.z) - Math.atan2(r - road.far.off, f); } last = way; }
    else WAITS.forEach((w, i) => { if (Math.abs(way - w.at) < 3) posts[i] = Math.min(posts[i], Math.hypot(him.x, him.z)); });
  });
  assert.ok(near < .02, `he passes the moon by ${near}`); assert.ok(carried > 5, `seen with the old man for ${carried} s`); assert.ok(falls < .1, `for ${falls.toFixed(1)} s he does not have him in his arms`); assert.ok(Math.abs(down) < .06, `he comes down ${down} beside the light`); assert.ok(last < WAITS[0].at - 60, `in the air until ${last}`);
  assert.ok(posts.every(d => d < 6), `and at the road ${posts}`); assert.equal(D.place.id, 'station'); assert.equal(D.deaths, 0); assert.ok(time < 34, `${time} s behind the wheel`); assert.ok([...said].some(s => /can’t hear you/.test(s)), `nobody hears her: ${[...said]}`);
});
test('whoever does not steer round him has been told in time, and he does not move one foot', async () => {
  await g.jump('road'); g.play(0); let sign = null, crack = null, dies = null, where = null, now = 0; const stood = [];
  await drives(() => D.deaths > 0, 0, t => { now = t; if (/round him/i.test(text('hint'))) sign ??= t; if (D.chapter === 1 && him.g.visible) { stood.push(post()); if (him.shine > .5) crack ??= t; } }); dies = now; where = road.far.way;
  assert.equal(D.deaths, 1); assert.ok(dies - sign > 3, `the sign ${(dies - sign).toFixed(1)} s before`); assert.ok(dies - crack >= 1, `his neck ${(dies - crack).toFixed(1)} s before`); assert.ok(Math.max(...stood) - Math.min(...stood) < .2, 'he stands where he stood'); assert.ok(Math.abs(where - WAITS[1].at) < 2);
  // One second in which nothing moves, then his arms
  let still = 0, moved = 0, arms = false, at; await drives(() => !$('dead').hidden, 0, () => { if (!road.now.off) return; arms ||= him.mode === 'hug'; at ??= [him.x, him.z]; if (!arms) { still += S; moved = Math.max(moved, Math.hypot(him.x - at[0], him.z - at[1])); } });
  assert.ok(arms && still > 1, `${still.toFixed(1)} s of nothing`); assert.ok(moved < .01);
});
test('and the next one sees her at the roadside, a hundred metres before him, and is told sooner', async () => {
  await drives(() => there() && $('dead').hidden && !D.cutting, 0); const from = WAITS[1].at - road.far.way; assert.ok(from > 100 && from < 120, `${from.toFixed(0)} m before him`); assert.equal(D.chapter, 1);
  const said = new Set(); let sign = null; await drives(() => arrived() || D.deaths > 1, 1, () => { if (!there()) return; said.add(text('say')); if (/round him/i.test(text('hint'))) sign ??= WAITS[1].at - road.far.way; });
  assert.ok([...said].some(s => /wearing my jacket/.test(s)), `${[...said]}`); assert.ok(sign > 70, `told ${sign?.toFixed(0)} m before him`); assert.equal(D.deaths, 1); assert.equal(D.place.id, 'station');
});
for (const [name, way] of [['left', 1], ['right', -1]]) test(`whoever steers ${name} has him at that window for a moment, and drives on`, async () => {
  await g.jump('road'); g.play(1); let near = 9, seen = 0; await drives(arrived, way, () => { if (there() && him.g.visible && road.now.side) { assert.equal(road.now.side, way); const h = him.where('head'); near = Math.min(near, h.distanceTo(g.camera.position)); seen += S; } });
  assert.equal(D.deaths, 0); assert.equal(D.place.id, 'station'); assert.ok(near < (way > 0 ? 1.9 : 1.2), `his face is ${near.toFixed(2)} m from hers`); assert.ok(seen > .6 && seen < 1.6, `for ${seen.toFixed(1)} s`);
});
test('whoever is round him and comes back into his lane is told once more', async () => {
  await g.jump('road'); g.play(1); let signs = 0, was = false; await drives(() => arrived() || D.deaths > 0, () => road.far.way < 370 ? 1 : -1, () => { const is = there() && /round him/i.test(text('hint')); if (is && !was) signs++; was = is; }); assert.equal(signs, 2);
});
