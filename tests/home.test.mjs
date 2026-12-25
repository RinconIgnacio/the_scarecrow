// The last chapter: a lamp that only sees what moves, a pinwheel that only stands when nobody breathes, and two ways out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test, { after } from 'node:test';
import { boot } from '../dev/headless.mjs';
import { BLOWS, EYES, HE, Lamp, ROUND, STAYS, Wheel, hangs, map } from '../src/home-map.js';

after(() => setImmediate(() => process.exit()));
const run = (o, s, ...a) => { const out = []; for (let i = 0; i < s * 60; i++) out.push(o.step(1 / 60, ...a)); return out; };

test('the lamp clicks on when something moves, stays on a while, and clicks off once', () => {
  const l = new Lamp(); assert.equal(run(l, 1, 0).filter(c => c !== null).length, 0); assert.deepEqual(run(l, .2, 1).filter(c => c !== null), [true]); assert.ok(l.lit);
  const off = run(l, STAYS + .5, 0), at = off.indexOf(false) / 60; assert.ok(Math.abs(at - STAYS) < .1, `off after ${at} s`); assert.equal(off.filter(c => c !== null).length, 1);
});

test('wind turns the pinwheel, so does a breath, and it stands long before the next wind', () => {
  const w = new Wheel(); run(w, 2, 1); const wind = w.spin; run(w, 1.6, 0); assert.ok(w.spin < .15, `still ${w.spin} after 1.6 s`); run(w, 1, .55); assert.ok(w.spin > .3 && w.spin < wind, 'a breath is weaker than the fan, but he hears it');
  let calm = 0, most = 0, blown = 0; for (let t = 0; t < ROUND; t += 1 / 60) { const on = Math.abs(Math.sin(t * 2 * Math.PI / ROUND)) < BLOWS; calm = on ? 0 : calm + 1 / 60; blown += on ? 1 / 60 : 0; most = Math.max(most, calm); } assert.ok(most > 2.4 && most < 4, `nobody blows for ${most} s`); assert.ok(blown > 4, 'there is time to breathe'); assert.ok(EYES < 1.6);
});

test('the way to her bed leads past him, but never into him', () => {
  hangs(true); let near = 9, [x, z] = [.48, -.6]; for (let i = 0; i < 900 && Math.hypot(x - 1.1, z + 6.9) > .3; i++) { const [tx, tz] = map.next(x, z, 1.1, -6.9), d = Math.hypot(tx - x, tz - z) || 1; [x, z] = map.push(x + (tx - x) / d * .03, z + (tz - z) / d * .03); near = Math.min(near, Math.hypot(x - HE[0], z - HE[1])); }
  hangs(false); assert.ok(z < -6, `stuck at ${x.toFixed(2)}, ${z.toFixed(2)}`); assert.ok(near > .5 && near < 1.4, `${near.toFixed(2)} m from the coat`);
});

const eval_ = eval, big = () => document.getElementById('go').querySelector('b').textContent; let g, plays; const night = async (at, bot) => { if (!g) { g = await boot(''); eval_(fs.readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); plays = window.playthrough; } g.D.state = 'play'; await g.jump('home'); g.play(at); g.tick(1 / 60); const d = g.deaths; const r = await plays({ limit: 200, most: 3, ...bot }); return { ...r, died: g.deaths - d }; };
test('whoever lets the telephone ring sees the coats swing, and whoever answers drives to the mill again', async () => {
  const quiet = await night(5, { mute: true }); assert.equal(quiet.end, 'end'); assert.equal(g.D.place.id, 'home'); assert.equal(big(), 'Answer the phone'); assert.equal(quiet.died, 0); assert.ok(quiet.log.some(l => /swings/.test(l)), quiet.log.join('\n'));
  const says = await night(5, {}); assert.equal(says.end, 'end'); assert.equal(g.D.place.id, 'road', 'behind the wheel again'); assert.equal(big(), 'Don’t answer'); assert.ok(says.log.some(l => /go home, Lucia/.test(l)), says.log.join('\n'));
  // The big button leads to the other end
  document.getElementById('go').dispatchEvent(new Event('click')); for (let i = 0; i < 400 && !(g.D.state === 'play' && g.D.place.id === 'home'); i++) await new Promise(r => setTimeout(r, 25)); assert.equal(g.D.place.id, 'home'); assert.equal(g.chapter, 5);
});

test('nobody lives who breathes in the dark', async () => {
  await g.jump('home'); g.D.state = 'play'; g.play(1); let t = 0; const d = g.deaths; while (g.deaths === d && t < 25) { g.player.hold = false; g.tick(1 / 60); t += 1 / 60; } assert.ok(g.deaths > d && t > 5, `after ${t.toFixed(1)} s`);
});

/** One scene of home, step by step: what she does is up to act(g, seconds, place). Gives what it saw. */
const lies = async (at, secs, act, again = false) => { await g.jump('home'); g.D.state = 'play'; g.play(at, again); const d = g.deaths, w = { t: 0, wool: null, lap: null, rang: null, must: 0, longest: 0, chapter: at }; for (; w.t < secs && g.deaths === d && g.chapter === at; w.t += 1 / 60) { const n = g.D.place.now; g.player.hold = false; g.player.use = false; act?.(g, w.t, n); g.tick(1 / 60); const b = g.D.world.bunk; if (b.cover === 1) w.wool ??= w.t; if (n.ask === 'phone') w.lap ??= w.t; if (g.D.world.things.rings) w.rang ??= w.t; w.must = n.holds ? w.must + 1 / 60 : 0; w.longest = Math.max(w.longest, w.must); } return { ...w, died: g.deaths - d, next: g.chapter }; };
const still = (g, t, n) => { g.player.hold = !!n.holds || n.dark > .3 && g.chapter === 1; };
test('before the rule stands on the glass nobody dies of a coat', async () => {
  await g.jump('home'); g.D.state = 'play'; g.play(0); const d = g.deaths; let heard = false; for (let t = 0; t < 14; t += 1 / 60) { if (t > 5) { g.player.x = HE[0] - .47; g.player.z = HE[1]; } g.player.hold = false; g.tick(1 / 60); heard ||= g.ui.sign === 'still'; } assert.equal(g.deaths, d); assert.ok(heard, 'he cracked his neck, and a sign came');
  g.D.taught = true; g.player.x = 0; g.tick(1 / 60); for (let t = 0; t < 8 && g.deaths === d; t += 1 / 60) { g.player.x = HE[0] - .47; g.player.z = HE[1]; g.player.hold = false; g.tick(1 / 60); } assert.equal(g.deaths, d + 1, 'with the rule it is another matter');
});
test('whoever does nothing but hold still gets through the first night scene, and so does whoever breathes in the light', async () => {
  for (const act of [g => { g.player.hold = true; }, still]) { const w = await lies(1, 40, act); assert.equal(w.died, 0); assert.equal(w.next, 2, `after ${w.t.toFixed(0)} s`); }
});
test('the wool comes over her head by itself, and no dark is longer than her breath', async () => {
  const w = await lies(3, 90, still); assert.ok(w.wool > 5 && w.wool < 10, `after ${w.wool} s`); assert.equal(w.died, 0); assert.equal(w.next, 4); assert.ok(w.longest < 13, `${w.longest.toFixed(1)} s`);
  const x = await lies(3, 40, null); assert.equal(x.died, 1); assert.ok(x.t > x.wool + 6, 'and under it she may breathe as long as there is light');
});
test('after a death at the telephone it stands in her lap already', async () => { const w = await lies(5, 6, still, true); assert.ok(w.lap < 1.2, `${w.lap}`); assert.ok(w.rang < 2.6, `${w.rang}`); });
