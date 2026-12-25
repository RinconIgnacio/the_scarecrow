import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { BOXES, NODE, START, indoors, map } from '../src/layout.js';

const LIES = ['E1', 'M3', 'M1', 'W2', 'M4', 'handle', 'M5', 'lever', 'W5'];
test('night shift: every box lies where she can walk to and pick it up', () => { for (const k of LIES) { const [x, z] = NODE[k]; assert.ok(map.free(x, z, .3), `${k} is inside something`); assert.ok(map.route(9, 18.6, x, z).length, `no way to ${k}`); } });
test('night shift: for him the loading door is shut, for her it stands open', () => { map.open.dock = true; assert.ok(map.clear(9, 15, 9, 18.6, 0, .28)); assert.ok(!indoors.clear(9, 15, 9, 18.6, 0, .28)); map.open.dock = false; });
test('night shift: two nights in one go', () => new Promise(done => execFile(process.execPath, [`${import.meta.dirname}/shift-go.mjs`], { timeout: 120000 }, (e, out) => {
  assert.equal(e, null); const r = JSON.parse(out); assert.deepEqual([r.bad, r.outside, r.complaints], [[], [], []]); assert.equal(r.nights.length, 2); assert.ok(r.beside, 'he never hung himself up beside her');
  assert.ok(r.nights.every(n => n.out > 0), `boxes: ${r.nights.map(n => n.out)}`); assert.equal(r.best, Math.max(...r.nights.map(n => n.out))); assert.deepEqual([r.played, r.at, r.bodies], [2, 2, 2]); assert.equal(r.story, false, 'the story goes on where it was'); done();
})));
