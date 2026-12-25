import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { test } from 'node:test';
import { Judge, LENS, LOOSE, ORDER, PEOPLE, Prowl, ROUND, SHE, SPOT, START, WIDE, map, stands, stop } from '../src/fair-map.js';

const { PI, cos, hypot, sin } = Math, DT = 1 / 60, at = id => PEOPLE.find(p => p.id === id).frozen;
/** Somebody on her way to the merry-go-round: walks while he does not see her, holds still when he does, and notices both a little late. */
function walks({ late = .22, pace = 1.05, still = true, until = 90 } = {}) {
  stands(3); const j = new Judge(), me = { x: SHE[0], z: SHE[1], still: false, runs: false }, log = []; let path = map.route(me.x, me.z, -.4, 5.6), notes = [];
  for (let t = 0; t < until; t += DT) {
    const e = j.step(DT, me); if (e) log.push([t, e, j.who]); if (e === 'seen' || e === 'done') return { t, me, log, end: e, j }; notes.push(j.sees(me) || j.state === 'cracks'); const knows = notes[Math.max(0, notes.length - 1 - Math.round(late / DT))]; me.still = still && knows;
    if (!me.still && path.length) { const [x, z] = path[0], d = hypot(x - me.x, z - me.z), k = Math.min(d, pace * DT); if (d < .05) path.shift(); else { me.x += (x - me.x) / d * k; me.z += (z - me.z) / d * k; } } if (!path.length) return { t, me, log, end: 'there', j };
  }
  return { t: until, me, log, end: 'late', j };
}

test('fair: everybody stands where there is room, and he finds room before each of them', () => {
  stands(0); for (const { id, frozen } of PEOPLE) if (frozen) assert.ok(map.free(frozen[0], frozen[1], .25), id);
  for (const id of ORDER) { const [x, z] = stop(id); assert.ok(map.free(x, z, .3), 'before ' + id); for (const o of PEOPLE) if (o.frozen) assert.ok(hypot(o.frozen[0] - x, o.frozen[1] - z) > .55, `before ${id} stands ${o.id}`); }
});
test('fair: from the start to the steps, and from the steps under the merry-go-round', () => {
  stands(0); const long = p => p.reduce((s, [x, z], i) => s + (i ? hypot(x - p[i - 1][0], z - p[i - 1][1]) : 0), 0); const a = map.route(START[0][0], START[0][1], SPOT.steps[0], SPOT.steps[2]); assert.ok(a.length > 1 && long(a) < 18, 'to the steps ' + long(a));
  stands(3); map.open.board = true; const b = map.route(SHE[0], SHE[1], LOOSE[0], LOOSE[1] + 1); assert.ok(b.length > 1 && long(b) < 19, 'to the board ' + JSON.stringify(b)); map.open.board = false; stands(0);
});
test('fair: he lifts every mask in turn, and never walks through anybody', () => {
  stands(3); const j = new Judge(), me = { x: SHE[0], z: SHE[1], still: true }, met = [j.who]; let near = 9, who = '';
  for (let t = 0; t < 120 && j.state !== 'done'; t += DT) { if (j.step(DT, me) === 'lifts') met.push(j.who); if (j.state === 'walks') for (const p of PEOPLE) if (p.frozen) { const d = hypot(p.frozen[0] - j.x, p.frozen[1] - j.z); if (d < near) { near = d; who = p.id; } } }
  assert.deepEqual(met, ORDER); assert.equal(j.state, 'done'); assert.ok(near > .4, `${near.toFixed(2)} from ${who}`); stands(0);
});
test('fair: with his face in a mask he sees nobody, when he looks round he sees whoever moves', () => {
  const j = new Judge(), me = { x: 0, z: -4, still: false }; let safe = 0; while (j.state === 'lifts') { assert.equal(j.step(DT, me) === 'seen', false); safe += DT; } assert.ok(safe > 3.3, 'she can walk for ' + safe); while (j.state === 'cracks') j.step(DT, me); let t = 0, e = null; while (e !== 'seen' && t < 2) { e = j.step(DT, me); t += DT; } assert.equal(e, 'seen'); assert.ok(t > .25 && t < .6, 'after ' + t);
});
test('fair: he hears whoever runs', () => { const j = new Judge(), me = { x: -2, z: 1, still: false, runs: true }; let t = 0; while (j.step(DT, me) !== 'crack') t += DT; assert.ok(t < .7, 'after ' + t); });
test('fair: somebody careful gets through, and not at once; somebody who only walks does not', () => {
  const a = walks(); assert.equal(a.end, 'there', JSON.stringify(a.log)); assert.ok(a.t > 18 && a.t < 60, 'in ' + a.t.toFixed(1)); const slow = walks({ late: .3, pace: .95 }); assert.equal(slow.end, 'there', JSON.stringify(slow.log)); const late = walks({ late: .75 }); assert.equal(late.end, 'there', 'three quarters of a second to react: ' + JSON.stringify(late.log)); const b = walks({ still: false }); assert.equal(b.end, 'seen'); assert.ok(b.t < 12, 'after ' + b.t.toFixed(1)); stands(0);
});
test('fair: he goes round by the east, looks in twice and is gone', () => {
  const p = new Prowl(), log = [], looks = []; let north = 0; for (let t = 0; t < 60 && p.state !== 'gone'; t += DT) { const e = p.step(DT, { still: true }); if (e) log.push(e); if (p.state === 'goes') { assert.ok(hypot(p.x - ROUND.x, p.z - ROUND.z) > ROUND.r + .5); assert.ok(p.x > -3.6, 'he went round by the west'); if (p.z < ROUND.z) north++; } if (e === 'looks') looks.push(hypot(p.x - SPOT.far[0], p.z - SPOT.far[2])); }
  assert.deepEqual(log, ['goes', 'bends', 'looks', 'rises', 'goes', 'bends', 'looks', 'rises', 'leaves', 'gone']); assert.ok(north * DT > 4, 'in the light for ' + north * DT); assert.ok(looks[0] > 3 && looks[1] < 2.2, 'he comes nearer: ' + looks);
});
test('fair: an eye at the gap sees whoever moves, his legs do not', () => {
  const p = new Prowl(); let e = null; while (p.state !== 'looks') { e = p.step(DT, { still: false }); assert.notEqual(e, 'seen'); } let t = 0; while (e !== 'seen' && t < 2) { e = p.step(DT, { still: false }); t += DT; } assert.equal(e, 'seen'); assert.ok(t < .6);
});
test('fair: he begins with the man in the light right before her, so she sees what the sign talks about', () => { const [x, z] = stop(ORDER[0]); assert.equal(ORDER[0], 'lantern'); assert.ok(hypot(x - SHE[0], z - SHE[1]) < 7, 'he starts ' + hypot(x - SHE[0], z - SHE[1]).toFixed(1) + ' m away'); });
test('fair: played in one go he comes when she reaches the merry-go-round, and the boy has his pinwheel again when he is held', () => new Promise(done => execFile(process.execPath, [`${import.meta.dirname}/fair-go.mjs`], { timeout: 90000 }, (e, out) => { assert.equal(e, null); const r = JSON.parse(out); assert.deepEqual({ ...r, waits: 0 }, { chapter: 4, deaths: 0, waits: 0, wheel: true }); assert.ok(r.waits < .5, `she waits ${r.waits} s at the loose board`); done(); })));
