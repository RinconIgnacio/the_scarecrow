// The workshop: his count, his search, the rope, and the way through it all. The whole game, in plain node. The yard above it: eight.test.mjs. What he hears and sees: keeper.test.mjs.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, complaints } from '../dev/headless.mjs';
import { ROPE } from '../src/work-map.js';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('work');
const { D, him, player } = g, work = D.place, { keeper, map } = work, dt = 1 / 60, shown = id => !document.getElementById(id).hidden;
/** A player who knows only what is on the screen, until f says so. before() and then() run around every step. */
const plays = (f, { before = () => { }, then = () => { }, ...bot } = {}) => { const tick = g.tick; g.tick = dt => { before(); const r = tick(dt); then(); return r; }; return playthrough({ limit: 200, until: f, ...bot }).finally(() => { g.tick = tick; }); };
const fresh = n => { D.deaths = D.tries = 0; D.stuck = null; g.play(n); g.tick(dt); };
/** Holds still in an empty place from the moment he comes near until he has gone, and never lets go. */
const holds = () => { if (D.place === work && !D.cutting && player.may && him.g.visible && player.bar?.rests && Math.hypot(player.x - him.x, player.z - him.z) < 9 && !['sews', 'gone'].includes(keeper.state)) { player.hold = true; player.keys.clear(); } };

test('whoever sits still from the moment he comes in gets to the end of his count of the chairs, with little breath left', async () => {
  fresh(2); let least = 1, near = 9; await plays(() => D.deaths || keeper.state === 'home' && D.time > 20, { before: holds, then() { if (player.still) least = Math.min(least, player.air); if (player.bar) near = Math.min(near, Math.hypot(player.x - him.x, player.z - him.z)); } });
  assert.equal(D.deaths, 0); assert.ok(near < 1.1, `he came as near as ${near.toFixed(1)} m`); assert.ok(least > .08 && least < .6, `${least.toFixed(2)} of her breath left`);
});
test('and the same in the gap of the choir', async () => {
  fresh(4); let least = 1, near = 9; const gap = () => { if (D.cutting || player.bar || keeper.state === 'home') return; const d = Math.hypot(player.x + 1.2, player.z - 8.75), [x, z] = d < 1.5 ? [-1.2, 8.75] : map.route(player.x, player.z, -1.2, 7.9)[0]; player.keys.clear(); player.crouch = false; player.yaw = Math.atan2(player.x - x, player.z - z); player.hold = d < .6; if (!player.hold) player.keys.add('KeyW'); };
  await plays(() => D.deaths || keeper.state === 'home', { before() { gap(); holds(); }, then() { if (player.still) least = Math.min(least, player.air); if (player.bar) near = Math.min(near, Math.hypot(player.x - him.x, player.z - him.z)); } });
  assert.equal(D.deaths, 0); assert.ok(near < 1.1, `he came as near as ${near.toFixed(1)} m`); assert.ok(least > .08 && least < .6, `${least.toFixed(2)} of her breath left`);
});
test('while he looks for her his head goes from side to side, and the light in his claw goes with it', async () => {
  fresh(6); let low = 0, high = 0, a = 0, b = 0, t = 0; await plays(() => t > 8 || D.deaths, { then() { if (keeper.state !== 'search' || !(keeper.stay > 0)) return; t += dt; low = Math.min(low, him.scan); high = Math.max(high, him.scan); a = Math.min(a, work.now.sweep); b = Math.max(b, work.now.sweep); } });
  assert.ok(high - low > 60, `his head ${(high - low).toFixed(0)} degrees`); assert.ok(b - a > .6, `his light ${(b - a).toFixed(1)}`);
});
test('at the rope he hangs from the girder by his feet, and a death there begins again in the press hall', async () => {
  fresh(6); let up = 9, hung = 0; await plays(() => hung > 1 || D.deaths > 3, { then() { if (him.flip > .5 && him.g.visible) { hung += dt; up = Math.min(up, him.b.Head.matrixWorld.elements[13]); } } });
  assert.ok(hung > 1, 'he never came'); assert.ok(up > 1, `his head at ${up.toFixed(2)} m`); assert.ok(Math.hypot(him.x - ROPE[0], him.z - ROPE[2]) < 1, 'he hangs somewhere else'); g.kill(work.now.way, work.now.why); await plays(() => D.state === 'play' && !D.cutting && D.again && D.goalId); assert.equal(D.chapter, 6); assert.equal(map.roomAt(player.x, player.z), 'press'); assert.equal(D.goalId, 'rope');
});
test('a spool within reach says so for three seconds, the ring goes when she looks away, and one key takes and throws it', () => {
  fresh(3); for (let i = 0; i < 60; i++) g.tick(1 / 60); const p = work.gear.bobbins[4].position, at = () => { player.hold = false; player.x = p.x + .9; player.z = p.z; player.yaw = player.yawTo(p.x, p.z); player.pitch = Math.atan2(p.y - 1.62, .9); }, ring = () => D.focus !== null && D.doing === 'bobbin', look = away => { for (let i = 0; i < 4; i++) { at(); if (away) player.yaw += 2; g.tick(1 / 60); } }; let on = 0;
  for (let i = 0; i < 360; i++) { at(); g.tick(1 / 60); if (ring()) on += 1 / 60; } assert.ok(on > 2.5 && on < 3.3, `the ring stood for ${on.toFixed(1)} s`); look(true); assert.ok(!ring(), 'it stays when she looks away'); look(); assert.ok(ring(), 'looked at again'); look(true); assert.ok(!ring(), 'it stays when she looks away again');
  look(); player.use = true; g.tick(1 / 60); player.use = false; g.tick(1 / 60); assert.equal(work.now.hold, 4); player.use = true; g.tick(1 / 60); player.use = false; assert.equal(work.now.hold, null); assert.ok(work.now.roll, 'it did not fly');
});
test('from her chair to the yard: the glass is never without a goal for long, and nobody dies often', async () => {
  fresh(0); let bare = 0, most = 0, when = ''; await plays(() => D.place !== work || D.deaths > 4, { limit: 700, then() { bare = shown('goal') || D.cutting || D.state !== 'play' ? 0 : bare + dt; if (bare > most) { most = bare; when = `scene ${D.chapter} at ${D.time.toFixed(0)} s`; } } });
  assert.notEqual(D.place, work, `still in scene ${D.chapter}`); assert.ok(D.deaths < 3, `${D.deaths} deaths`); assert.ok(most < 12.5 /* the hoist carries her up, and she only looks */, `${most.toFixed(1)} s without a goal in ${when}`); assert.deepEqual([...new Set(complaints)], []);
});
