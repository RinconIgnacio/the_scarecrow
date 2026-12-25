// His jobs are data: their lengths, their cues, and that nothing starts without a sign. And every death ends when it is over, with a black picture and everything put away.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from '../dev/headless.mjs';

const game = globalThis.game = await boot('part=work&at=0'); await game.enter(true);
const { JOBS, ROUND, Tailor } = await import('../src/tailor.js'), { KILLS, clears } = await import('../src/work-kills.js'), { ENDS } = await import('../dev/tailor-set.js'), DT = 1 / 60;
after(() => setImmediate(() => process.exit()));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a}, not ${b}`);

test('the lengths are those of the order, and the round of his work is 14.9 seconds', () => {
  for (const [name, len] of Object.entries({ stops: .9, snips: 1.4, lays: .5, lifts: 2.4, gropes: 7.9, feels: 2, peeks: 2.6, strokes: 1.2, lowers: 1.6, chin: 1.2, over: 2.5, leaves: 2.9, asks: .8, bites: 1.6, polishes: 4, looks: 3, sacks: 2, last: 2.4, trims: .7, admires: 3.3 })) near(JOBS[name].len, len, name);
  near(ROUND.reduce((sum, [, len]) => sum + len, 0), 14.9, 'the round'); for (const [name] of ROUND) assert.ok(JOBS[name], `no job ${name}`);
});
test('cues, body, eyes, hands and grips come in turn and before the job is over', () => {
  for (const [name, j] of Object.entries(JOBS)) for (const k of ['cues', 'body', 'eyes', 'hands', 'grips']) { let last = 0; for (const [t] of j[k] ?? []) { if (k !== 'hands') assert.ok(t >= last, `${name}: ${k} at ${t} comes after ${last}`); assert.ok(t <= j.len, `${name}: ${k} at ${t} is later than its end`); last = t; } }
});
test('nothing starts without a sign: his head, his eyes or a sound come .2 s before a hand', () => {
  for (const [name, j] of Object.entries(JOBS)) { if (!j.hands.length || name === 'counts') continue; /* there the claw hangs over the head before it comes down, one every .62 s */ const hand = Math.min(...j.hands.map(h => h[0])), sign = Math.min(...[...j.cues, ...j.body, ...j.eyes].map(s => s[0])); assert.ok(hand - sign >= .2 - 1e-6, `${name}: a hand at ${hand}, the first sign at ${sign}`); }
});
test('a job says its cues in turn, gives back its length and is over then', () => {
  const { him, D } = game, tl = new Tailor({ him, gear: D.world.gear, kin: D.world.kin }), log = []; him.show(); tl.on = cue => log.push(cue); him.at(0, -3.8, Math.PI).be('sit', 9, true);
  near(tl.do('gropes'), 7.9, 'gropes'); for (let t = 0; t < 7.8; t += DT) { assert.ok(tl.busy, `over at ${t}`); tl.update(DT); him.update(DT); } for (let t = 0; t < .2; t += DT) { tl.update(DT); him.update(DT); }
  assert.ok(!tl.busy); assert.deepEqual(log, JOBS.gropes.cues.map(c => c[1])); tl.stop();
});
const CASES = [...Object.keys(KILLS).map(k => [k]), ['grace', 'he stands behind her', { at: [.74, 1.9, Math.PI], pose: 'stand' }], ['grace', 'he sits in her chair', { at: [0, .62, Math.PI], pose: 'sit', her: [-1.5, 2.3, -.6] }], ['wings', 'on the post', { ...ENDS.post }]];
for (const [name, how = '', more = {}] of CASES) test(`${name} ${how} ends black after ${ENDS[name].len} s, and nothing of it is left`, () => {
  const { D, him, player, eyes, her, camera } = game, S = { ...ENDS[name], ...more }, [x, z, yaw] = S.her, w = D.world; him.show(); him.hand = him.face = him.foot = him.target = null; him.at(...S.at).be(S.pose, 9, true); player.put(x, z, yaw); const tl = new Tailor({ him, gear: w.gear, kin: w.kin }); eyes.u.black.value = 0;
  const go = KILLS[name]({ gear: w.gear, kin: w.kin, shop: w.shop, tailor: tl, ...S.o?.() }), step = go.next().value; let t = 0, over = false; for (; t < S.len + 1 && !over; t += DT) { over = step(DT); tl.update(DT); him.update(DT); player.frame(t); assert.ok(Number.isFinite(him.where('head').x + him.b.Hand_L.matrixWorld.elements[12] + camera.position.x), `no number at ${t.toFixed(2)}`); }
  assert.ok(Math.abs(t - S.len) < .1, `${t.toFixed(2)} s`); while (!go.next().done) { } assert.equal(eyes.u.black.value, 1); assert.ok(!her.seat && !D.showHer && !her.limp && !player.cine?.lamp, 'something is left');
  clears(); player.cine = null;
});
test('one key in the middle of a death, and the next scene knows nothing of it', () => {
  const { D, him, player, her } = game, S = ENDS.wings, skin = him.mats.find(m => m.name === 'cloth'); player.put(...S.her); him.at(...S.at).be(S.pose, 9, true).show(); const tl = new Tailor({ him, gear: D.world.gear, kin: D.world.kin }), step = KILLS.wings({ tailor: tl, ...S.o?.() }).next().value;
  for (let t = 0; t < 1.2; t += DT) { step(DT); tl.update(DT); him.update(DT); } assert.ok(skin.emissive.r > 1, 'the sun never came through'); clears(); assert.equal(skin.emissive.r, 0); assert.ok(!her.seat && !D.showHer); player.cine = null;
});
