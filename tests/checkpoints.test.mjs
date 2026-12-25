import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';

for (const id of ['house', 'road', 'station', 'crossing', 'corn', 'mill', 'ninth', 'back', 'fair', 'sender', 'home']) test(`${id}: killed in any scene, she goes on where she was`, { concurrency: true }, () => new Promise(done => execFile(process.execPath, [`${import.meta.dirname}/../dev/die.mjs`, id], { timeout: 60000 }, (e, out) => { assert.equal(out, ''); assert.equal(e, null); done(); })));

test('a scene she reaches by playing on begins like the same scene after a death', () => new Promise(done => execFile(process.execPath, [`${import.meta.dirname}/../dev/flow.mjs`], { timeout: 120000 }, (e, out) => { assert.match(out, /^\d+ scenes reached, nothing left over\n$/); assert.equal(e, null); done(); })));
