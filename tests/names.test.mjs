import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process';
test('every name a file uses is its own, imported or the browser\'s, and every import is really there', () => {
  const r = spawnSync(process.execPath, ['--expose-internals', new URL('../tools/names.cjs', import.meta.url).pathname], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr);
});
