import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { Noise } from '../src/hears.js';

/** Runs so many seconds of a sound, db(t), and gives back how long he heard it. */
const runs = (n, s, db) => { let heard = 0; for (let t = 0; t < s; t += 1 / 60) if (n.step(db(t), 1 / 60)) heard += 1 / 60; return heard; };
const room = t => -56 + 2 * Math.sin(t * 37), quiet = () => { const n = new Noise(); runs(n, 5, room); return n; };

test('hears: a room with nobody in it is silent, a loud one after a while too', () => {
  assert.equal(runs(new Noise(), 60, room), 0); const n = quiet(); runs(n, 60, () => -22); /* somebody turned the television on */ assert.equal(runs(n, 30, t => -22 + Math.sin(t * 9)), 0);
});
test('hears: a scream and a spoken word, but no whisper and no key going down', () => {
  assert.ok(runs(quiet(), 1, () => -8) > .8); assert.ok(runs(quiet(), .5, () => -26) > .3); assert.equal(runs(quiet(), 2, () => -43), 0);
  assert.equal(runs(quiet(), 10, t => t % .4 < .02 ? -20 : room(t)), 0);
});
test('hears: it is over soon after she is silent again, and the next scream counts too', () => {
  const n = quiet(); runs(n, 2, () => -10); const after = runs(n, 3, room); assert.ok(after > .2 && after < 1.2, `${after.toFixed(2)} s`); assert.ok(runs(n, .6, () => -14) > .4);
});
test('hears: a dead microphone is no sound at all', () => { const n = new Noise(); assert.equal(runs(n, 5, () => -90), 0); assert.equal(n.level, 0); assert.ok(runs(n, .5, () => -20) > .3); });
/** The whole game in node: she screams at that second of a scene. */
const scream = (query, at, long) => new Promise(done => execFile(process.execPath, [`${import.meta.dirname}/../dev/scream.mjs`, query, at, long], { timeout: 60000 }, (e, out) => done(out.trim().split('\n').pop())));
for (const [query, at] of [['part=mill&at=3', 12], ['part=station&at=2', 22], ['part=crossing&at=2', 9], ['part=house&at=1', 14], ['part=back&at=1', 6]]) test(`hears: ${query}, he is near and she screams`, { concurrency: true }, async () => assert.match(await scream(query, at, .8), /He heard you/));
test('hears: nobody screams, nothing happens', async () => assert.equal(await scream('part=station&at=2', 22, 0), 'nothing'));
