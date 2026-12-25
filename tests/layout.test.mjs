import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import * as L from '../src/layout.js';
const at = (k) => { const [x, , z] = L.SPOT[k]; return [x, z]; }, all = on => { for (const k in L.open) L.open[k] = on; };
const go = (from, to) => { let [x, z] = from, n = 0; while (Math.hypot(x - to[0], z - to[1]) > 1 && n++ < 4000) { const [a, b] = L.next(x, z, ...to), d = Math.hypot(a - x, b - z) || 1; [x, z] = L.walk(x, z, x + (a - x) / d * .035, z + (b - z) / d * .035); } return { x, z, n }; };
test('every goal can be walked to from the one before it', () => {
  all(true); const legs = [['start', 'counter'], ['counter', 'glass'], ['glass', 'coat'], ['coat', 'lever'], ['lever', 'button'], ['button', 'handle'], ['handle', 'socket'], ['socket', 'start']];
  for (const [a, b] of legs) { const near = { counter: [-2.6, 19.1], glass: [1.4, 17], coat: [3.05, 20.2], lever: [-20, -1.5], button: [6.45, 15.3], handle: [20.1, -6.5], socket: [6.45, 15.3], start: [2.4, 42] }, r = go(near[a] ?? at(a), near[b]); assert.ok(r.n < 4000, `${a} to ${b} stuck at ${r.x.toFixed(1)}, ${r.z.toFixed(1)}`); }
});
test('shut doors are walls', () => { all(false); assert.equal(L.walk(4.3, 16.7, 4.3, 16.4)[1], 16.7); assert.equal(L.clear(4.3, 17, 4.3, 14), false); L.open.hall = true; assert.ok(L.clear(4.3, 17, 4.3, 14)); });
test('nobody leaves the map', () => { all(true); let x = 0, z = 14, r = 1; for (let i = 0; i < 60000; i++) { r = r * 16807 % 2147483647; const a = r / 2147483647 * 6.283; [x, z] = L.walk(x, z, x + Math.cos(a) * .3, z + Math.sin(a) * .3); assert.ok(L.free(x, z, .29), `${x},${z}`); } });
test('the rail is one closed loop with him, the swinger and free hooks where the story needs them', () => {
  assert.ok(L.RAIL > 155 && L.RAIL < 170); assert.ok(L.GAP > 1.75 && L.GAP < 1.95); const h = L.rail(L.HIM * L.GAP), w = L.rail(L.SWINGER * L.GAP);
  assert.ok(Math.abs(h.z - 11) < .05 && h.x > L.GLASS.x0 - .5 && h.x < L.GLASS.x1); assert.ok(Math.abs(w.z - 11) < .05 && Math.abs(h.yaw) < .01, 'he faces the glass'); assert.ok(!L.FREE.has(L.HIM) && !L.FREE.has(L.SWINGER));
  const onFloor = [...L.FREE].map(i => L.rail(i * L.GAP)).filter(p => p.y < 3); assert.ok(onFloor.length >= 14, `${onFloor.length} free hooks`); for (const z of L.ROWS) assert.ok(onFloor.some(p => Math.abs(p.z - z) < .1), `row ${z} has a free hook`);
});
test('the mirror shows the glass behind you', () => { const eye = [1.45, 19.6], back = [1.45, 2 * L.MIRROR.z - 15.5]; const t = (L.MIRROR.z - eye[1]) / (back[1] - eye[1]), x = eye[0] + (back[0] - eye[0]) * t; assert.ok(x > L.MIRROR.x0 && x < L.MIRROR.x1); });
test('every way between two points on the map is really open', () => { all(true); for (const a in L.WAYS) for (const b in L.WAYS[a]) assert.ok(L.clear(...L.NODE[a], ...L.NODE[b], 0, .28), `${a} to ${b}`); });
test('the red cross is on the thing she can see, and never on a corner she stands on', () => {
  for (const [x, z] of [[-2.7, 20.4], [-2.4, 20.1], [-2.6, 19.7], [0, 19.5]]) assert.equal(L.guide(x, z, L.SPOT.glass, 1.4, 16.7), null, `${x}, ${z}`);
  L.open.hall = L.open.plant = true; let n = 0;
  for (let x = -11.5; x < 12; x += .7) for (let z = -13; z < 15.5; z += .7) { if (!L.free(x, z, .28)) continue; const w = L.guide(x, z, L.SPOT.lever, -20, -1.5); n++; if (w) assert.ok(Math.hypot(w[0] - x, w[1] - z) > .6, `${x.toFixed(1)}, ${z.toFixed(1)} -> ${w}`); }
  assert.ok(n > 700); L.open.hall = L.open.plant = false;
});
test('she wakes up on open floor, in every scene, the first time and after he killed her', () => {
  all(true); assert.equal(L.START.length, /const NIGHT = \[([^\]]+)\]/.exec(readFileSync(new URL('../src/mill.js', import.meta.url), 'utf8'))[1].split(',').length, 'one start for every scene');
  for (const [n, [x, z]] of [...L.START.entries(), ...Object.entries(L.BACK)]) assert.ok(L.free(x, z, .28), `scene ${n} at ${x}, ${z}`); all(false);
});
