// Somebody plays the story who knows only what is on the screen, in plain node: node dev/story.mjs "part=station&at=1" '{"clumsy":4}'
// Several at once: run it several times. Says what went wrong and how long everything took; ends with 1 if somebody got stuck or anything complained.
import { readFileSync } from 'node:fs';
import { boot, complaints } from './headless.mjs';
const [, , query = '', how = '{}'] = process.argv, { until, quiet, ...bot } = JSON.parse(how), t0 = performance.now(), g = await boot(query); const ready = performance.now() - t0;
(0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.enter(true);
let r; try { r = await playthrough({ limit: 1500, ...bot, until: until && new Function('g', `return ${until}`) }); } catch (e) { r = { end: 'crashed', log: [e.stack] }; }
if (!quiet) console.log(r.log.join('\n')); delete r.log; console.log(JSON.stringify({ query, bot, ...r, place: g.D.place?.id, chapter: g.chapter, load: +(ready / 1000).toFixed(1), took: +((performance.now() - t0) / 1000).toFixed(1) })); const bad = [...new Set(complaints)]; if (bad.length) console.log(`${bad.length} complaints:\n` + bad.slice(0, 12).join('\n')); process.exit(bad.length || !['play', 'end'].includes(r.end) || r.stuck ? 1 : 0);
