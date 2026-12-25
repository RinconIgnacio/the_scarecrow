// Two nights of the night shift in one go, with the test player: how the rounds go, what he keeps of her, what the browser remembers. For shift.test.mjs
import { readFileSync } from 'node:fs';
const root = process.argv[2] ?? `${import.meta.dirname}/..`, { boot, complaints } = await import(`${root}/dev/headless.mjs`), { DOOR } = await import(`${root}/src/layout.js`), g = await boot('');
(0, eval)(readFileSync(`${root}/tools/playthrough.js`, 'utf8')); await g.jump('shift'); const { D, him, player } = g, tick = g.tick, bad = new Set(), nights = [], fresh = () => ({ out: 0, bars: 0, walks: 0 }), saved = () => JSON.parse(localStorage.millMore ?? '{}'); let was = 0, night = fresh(), dead = 0, over = false, dark = false, beside = false;
g.tick = dt => {
  const r = tick(dt), { place } = D, { crows, world } = place, out = place.out, hangs = him.mode === 'crow' || him.mode === 'hang'; if (g.deaths > dead) { dead = g.deaths; night.out = was; nights.push(night); night = fresh(); was = 0; over = true; } if (over) { over = out > 0 || D.cutting; dark = false; return r; }
  if (out > was) { was = out; dark = true; } if (!dark || D.dim < 1 || world.level.mill < 1 || !place.spot.lastbox || g.goal !== 'lastbox') return r; dark = false; // the light is back and the next box lies there
  const [x, , z] = place.spot.lastbox, far = Math.hypot(him.x - x, him.z - z), door = him.z > 14, swings = crows.list.filter(l => l.kind === 'body' && Math.abs(crows.swing?.(l.i) ?? 1) > .02).length;
  if (world.bulbs.filter(b => b.on === 'out').length !== Math.min(9, out)) bad.add(`${out} boxes, but ${world.bulbs.filter(b => b.on === 'out').length} lamps are out`); if (!swings) bad.add('nothing swings');
  if (out % 2) { night.walks++; if (!g.watch) bad.add(`box ${out + 1}: nobody walks`); } else { night.bars++; if (g.watch || !hangs) bad.add(`box ${out + 1}: he does not hang`); if (!door && (far < 2.9 || far > 7.1)) bad.add(`box ${out + 1}: he hangs ${far.toFixed(1)} m from it`); }
  return r;
};
const outside = [], t1 = g.tick; g.tick = dt => { const r = t1(dt); if (him.mode === 'crow' && !D.cutting) { const l = D.place.crows.list.find(l => Math.hypot(l.x - him.x, l.z - him.z) < .3); if (l && D.place.crows.full[l.i]) bad.add(`he hangs on hook ${l.i}, and so does somebody else`); if (player.bar && D.hung % 3 === 0) beside = true; } if (g.watch && !D.cutting && him.z > 17.4 && outside.length < 3) outside.push([+him.x.toFixed(1), +him.z.toFixed(1), g.watch.state]); return r; };
await playthrough({ limit: 2400, brave: 1.5, clumsy: 6, most: 9, until: () => saved().nights > 1 }); const more = saved();
console.log(JSON.stringify({ nights, beside, bad: [...bad], outside, best: more.best, played: more.nights, at: more.at?.length, bodies: D.place.kept().length, story: 'millAt' in localStorage, complaints: [...new Set(complaints)] })); process.exit();
