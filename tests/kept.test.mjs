// Whom he has killed he keeps: she hangs along her own next try. In a process of its own, because the game never ends by itself
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';

if (process.argv[2]) {
  const { boot, complaints } = await import('../dev/headless.mjs'), id = process.argv[2], g = await boot(`part=${id}`), P = g.PARTS[id], bad = []; await g.enter(true);
  const { kept } = await import('../src/director.js'), run = s => { for (let t = 0; t < s; t += 1 / 60) g.tick(1 / 60); }, boxes = () => Object.keys(P.map.BOXES).filter(k => k.startsWith('kept')).length, say = s => bad.push(`${id}: ${s}`);
  for (let n = 0; n < P.scenes.length; n++) {
    g.play(n); run(.3); if (kept.list.length || boxes()) say(`scene ${n}: somebody hangs there though nobody has died`);
    const spots = P.kept?.(n) ?? [], [sx, sz] = P.starts[n];
    for (let k = 1; k <= 4; k++) {
      g.play(n, true); run(.1); if (kept.list.length !== Math.min(k, 3, spots.length)) say(`scene ${n}: ${kept.list.length} of her after ${k} deaths`);
      if (boxes() !== kept.list.filter(l => Array.isArray(l.spot)).length) say(`scene ${n}: ${boxes()} boxes for ${kept.list.length} of her`);
    }
    for (const s of spots) if (Array.isArray(s)) {
      const [x, z, yaw] = s, start = P.back?.[n] ?? P.starts[n]; if (![x, z, yaw].every(Number.isFinite)) say(`scene ${n}: no number in ${s}`); if (P.van?.seated) continue;
      if (Math.hypot(x - start[0], z - start[1]) < 1) say(`scene ${n}: she starts inside her own body at ${x}, ${z}`);
      for (const [goal, p] of Object.entries(P.spot)) if (p && Math.hypot(x - p[0], z - p[2]) < .5) say(`scene ${n}: her body stands on ${goal}`);
    }
    g.play(n); if (kept.list.length || boxes()) say(`scene ${n}: a new start does not take her down`);
  }
  for (const s of [...new Set(bad), ...new Set(complaints)]) console.log(s); process.exit(bad.length || complaints.length ? 1 : 0);
}
const PARTS = [...readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/PARTS = \{([^}]*)\}/)[1].matchAll(/\w+/g)].map(m => m[0]);
for (const id of PARTS) test(`${id}: nobody hangs there before he has killed her, and never more than three of her after`, { concurrency: true }, () => new Promise(done => execFile(process.execPath, [import.meta.filename, id], { timeout: 60000 }, (e, out) => { assert.equal(out, ''); assert.equal(e, null); done(); })));
