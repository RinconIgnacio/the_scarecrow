import test from 'node:test';
import assert from 'node:assert/strict';
import { CHASE, FREE, GAP, HANG, map, rail } from '../src/layout.js';

const legs = [...CHASE.enter, ...CHASE.flee].map((p, i, all) => [p, all[i + 1]]).filter(l => l[1]);
test('the one who runs never runs through furniture or a wall', () => { for (const [[a, b], [c, d]] of legs) assert.ok(map.clear(a, b, c, d, 0, .28), `${a},${b} to ${c},${d}`); });
test('his start is free, and the runner stops where he can be seen from it', () => { const [x, z] = CHASE.start, [a, b] = CHASE.enter.at(-1); assert.ok(map.free(x, z, .4)); assert.ok(map.clear(x, z, a, b)); const d = Math.hypot(x - a, z - b); assert.ok(d > 7 && d < 11, `${d} m`); });
test('the bar the runner hides on is empty, at floor level, and where he runs to', () => { const p = rail(CHASE.hook * GAP), [x, z] = CHASE.flee.at(-1); assert.ok(FREE.has(CHASE.hook)); assert.ok(p.y < 3.02); assert.ok(Math.hypot(p.x - x, p.z - z) < .6, `${p.x}, ${p.z}`); assert.ok(HANG.lift > 0); });
