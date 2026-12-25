// The fair from the photograph to the bargain in one go, with the test player: what only shows when nobody starts a scene by itself. For fair.test.mjs
import { readFileSync } from 'node:fs';
const root = process.argv[2] ?? `${import.meta.dirname}/..`, { boot } = await import(`${root}/dev/headless.mjs`), { SPOT } = await import(`${root}/src/fair-map.js`), g = await boot('part=fair&at=1');
(0, eval)(readFileSync(`${root}/tools/playthrough.js`, 'utf8')); await g.enter(true); const { D, player } = g, boy = D.place.world.boy, tick = g.tick; let waits = 0;
g.tick = dt => { const r = tick(dt), j = D.place.now.judge; if (g.chapter === 2 && j && j.state !== 'cracks' && Math.hypot(player.x - SPOT.board[0], player.z - SPOT.board[2]) < 1.3) waits += dt; return r; };
await playthrough({ limit: 260, until: () => g.chapter > 3 || D.place.id !== 'fair' }); console.log(JSON.stringify({ chapter: g.chapter, deaths: g.deaths, waits: +waits.toFixed(1), wheel: boy.wheel.parent === boy.body })); process.exit();
