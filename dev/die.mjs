// He kills her in every scene of one place, and one key later she has to be at the start of that same scene: node dev/die.mjs station. Says nothing if all is well
import { boot, complaints } from './headless.mjs';
const id = process.argv[2], g = await boot(`part=${id}`), dead = document.getElementById('dead'); await g.enter(true); const run = (s, done) => { for (let t = 0; t < s && !done?.(); t += 1 / 60) g.tick(1 / 60); };
for (let n = 0; n < g.PARTS[id].scenes.length; n++) {
  g.play(n); run(1.5); const at = g.chapter, say = s => { console.log(`${id}, scene ${n}: ${s}`); process.exitCode = 1; }; g.kill(g.D.place.death); /* its own way, if it has only one */ run(30, () => !dead.hidden); if (dead.hidden) { say('the word never comes'); continue; } if (g.chapter !== at) say(`the picture of her death says scene ${g.chapter}`);
  run(1); dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' })); run(1); if (!dead.hidden) say('a key does not go on'); if (g.chapter !== at) say(`she goes on in scene ${g.chapter}`);
}
for (const c of new Set(complaints)) { console.log(c); process.exitCode = 1; } process.exit();
