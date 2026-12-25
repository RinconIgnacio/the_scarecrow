// Does a scene that she reaches by playing on begin like the same scene after a death? What the one before it left behind (a zoom, a lamp, a hand on a rail) shows here: node dev/flow.mjs [part]
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { boot, complaints } from './headless.mjs';
import { UI } from '../src/lines.js';
const [, , part] = process.argv;
if (!part) {
  const jobs = Object.keys(UI.parts); let bad = 0, n = 0;
  await Promise.all(Array.from({ length: 5 }, async () => { for (let p; p = jobs.shift();) await new Promise(r => execFile(process.execPath, [import.meta.filename, p], { maxBuffer: 1e8 }, (e, out, err) => { const lines = out.trim().split('\n'); n += +lines.pop() || 0; if (e) { bad++; console.log([...lines, err.slice(-600)].filter(Boolean).join('\n')); } r(); })); }));
  console.log(n, 'scenes reached,', bad ? `${bad} parts with something left over` : 'nothing left over'); process.exit(bad ? 1 : 0);
}
let seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const g = await boot(`part=${part}`); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.enter(true);
const { D, player, him, eyes } = g, free = () => player.legs && !player.cine;
/** What no scene may take over from the one before: her eyes, her legs, her place, and his hand on something that is long gone. Everything else may simply go on */
const is = () => ({ zoom: player.cine ? 0 : D.zoom, slow: free() ? Math.max(0, 2 - player.most) : 0, dragged: free() ? player.pace : 0, low: Math.abs(player.offset.y), aside: Math.hypot(player.offset.x, player.offset.z), dark: 1 - D.dim, elsewhere: D.showHer ? 1 : 0, flipped: him.g.visible ? him.flip : 0, hand: him.g.visible && him.hand ? 1 : 0, ...Object.fromEntries(['his', 'mask', 'sack', 'red', 'white', 'gone', 'gore', 'blur'].map(k => ['eyes ' + k, eyes.u[k]?.value ?? 0])) });
const ENOUGH = { zoom: 12, hand: 9 }; // a scene may begin with a look at something, and with his hand where it was a moment ago
const settles = () => { player.let(); for (let i = 0; i < 150; i++) g.tick(1 / 60); g.draw(1 / 60); return is(); };
let bad = 0, n = 0; const scenes = part === 'mill' ? 9 : g.PARTS[part].last ?? g.PARTS[part].scenes.length; // a last scene is reached out of another place, and the morning in the yard of the mill out of the workshop
for (let c = 1; c < scenes; c++) {
  g.play(c - 1); const deaths = g.deaths, r = await playthrough({ limit: 400, until: () => g.D.place.id !== part || g.chapter >= c }); if (g.D.place.id !== part || g.chapter !== c) { console.log(`${part} ${c}: not reached (${r.end}, ${g.D.place.id} ${g.chapter})`); bad++; continue; }
  const on = settles(); g.play(c); const again = settles(), odd = Object.keys(on).filter(k => on[k] - again[k] > (ENOUGH[k] ?? .15)); n++; if (odd.length) { bad++; console.log(`${part} ${c - 1} -> ${c}${g.deaths > deaths ? ` (${g.deaths - deaths} deaths)` : ''}: ` + odd.map(k => `${k} ${on[k].toFixed(2)}, not ${again[k].toFixed(2)}`).join(' · ')); }
}
if (complaints.length) { bad++; console.log([...new Set(complaints)].slice(0, 5).join('\n')); } console.log(n); process.exit(bad ? 1 : 0);
