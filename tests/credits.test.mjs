import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const A = new URL('../assets/', import.meta.url), said = readdirSync(A).filter(f => f.endsWith('.txt')).map(f => readFileSync(new URL(f, A), 'utf8')).join('\n');
test('every picture and every model says somewhere where it comes from', () => {
  const missing = ['models', 'tex'].flatMap(d => readdirSync(new URL(d + '/', A)).filter(f => /\.(glb|webp|jpg|png)$/.test(f)).filter(f => !said.includes(f.replace(/(_[nr])?\.\w+$/, ''))).map(f => d + '/' + f)); assert.deepEqual(missing, []);
});
