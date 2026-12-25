// The way back through the maize: her way goes under the arm of a scarecrow that was not there before. The whole game, in plain node.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('corn');
/** A player who knows only what is on the screen, until f says so. before() and then() run around every step. */
const plays = (f, { before = () => { }, then = () => { } }) => { const tick = g.tick; g.tick = dt => { before(); const r = tick(dt); then(); return r; }; return playthrough({ limit: 120, until: f }).finally(() => { g.tick = tick; }); };
const here = () => g.D.place.id === 'corn' && g.D.chapter === 3, calm = () => here() && g.D.place.now.calm, near = () => Math.hypot(g.player.x - g.him.x, g.player.z - g.him.z);

test('she walks up to him while it blows, and it drops when she is under his arm', async () => {
  g.play(3); g.tick(1 / 60); let first = null, was = null, steps = 0;
  await plays(() => g.D.chapter === 4, { then() { if (calm() && first === null) first = near(); if (first !== null && here() && g.him.g.visible) { if (was && Math.hypot(was[0] - g.him.x, was[1] - g.him.z) > .02) steps++; was = [g.him.x, g.him.z]; } } });
  assert.equal(g.D.deaths, 0); assert.ok(first !== null, 'the wind drops'); assert.ok(first < 1.4, `he stands ${first.toFixed(1)} m away when the wind drops`); assert.equal(steps, 0, 'he does not take one step');
});
test('whoever goes a long way round him is looked at as well, and gets on', async () => {
  g.play(3); g.tick(1 / 60); const deaths = g.D.deaths; let moved = false, looked = false;
  await plays(() => g.D.chapter === 4, { then() { if (!moved && here() && g.player.z > 18) { moved = true; g.player.x -= 5; } if (calm() && g.him.shine > .5) looked = true; } });
  assert.ok(moved, 'she went round'); assert.ok(looked, 'he looked'); assert.equal(g.D.deaths, deaths); assert.equal(g.D.chapter, 4);
});
test('one move under his eyes, and he has her', async () => {
  g.play(3); g.tick(1 / 60); const deaths = g.D.deaths; let looks = 0;
  await plays(() => g.D.deaths > deaths, { before() { if (calm() && g.him.shine > .03 && (looks += 1 / 60) > .4) g.player.hold = false; } });
  assert.equal(g.D.deaths, deaths + 1);
});
