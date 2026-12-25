import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { boot } from '../dev/headless.mjs';
import { BAR, Blades, GLIM, HIGH, LONG, OVER, POST, Peep, RAILS, RED, TRAIN } from '../src/crossing-map.js';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('crossing');
const dt = 1 / 60, slow = s => { const b = new Blades(s); b.swing = 1; b.rest = .6; return b; };
/** Plays the wipers for some seconds. hand(b) says whether she turns the knob. */
const play = (b, hand, secs = 40) => { for (let t = 0; t < secs; t += dt) { b.run(dt); const e = b.watch(dt, hand(b, t)); if (e === 'off' || e === 'catch') return [e, t]; } return [null, secs]; };

test('whoever turns the knob only while he looks to the far side stops the wipers and is never seen', () => { const b = slow(0), [e, t] = play(b, b => b.away); assert.equal(e, 'off'); assert.equal(b.marks, 0); assert.ok(t < 8, `${t} s`); assert.equal(b.on, false); });
test('one pass of the blades is not enough, two or three are', () => { let runs = 0, was = false; const b = slow(0); play(b, b => { if (b.away && !was) runs++; was = b.away; return b.away; }); assert.ok(runs === 2 || runs === 3, `${runs}`); });
test('whoever holds the knob down all the time is caught', () => { const [e, t] = play(slow(0), () => true, 20); assert.ok(e === 'catch' || e === 'off'); assert.equal(e, 'catch'); assert.ok(t < 14); });
test('someone who reacts a third of a second late still gets there', () => { let late = [], b = slow(0); const [e] = play(b, b => { late.push(b.away); if (late.length > 20) late.shift(); return late[0]; }); assert.equal(e, 'off'); assert.ok(b.marks < 3); });
test('a hand that comes too early costs one star, not her life', () => { const b = slow(0); let seen = 0; for (let t = 0; t < 1.2 && !seen; t += dt) { b.run(dt); if (b.watch(dt, true) === 'mark') seen = 1; } assert.equal(b.marks, 1); assert.ok(b.stares > 1); });
test('the third time he has her, and after some deaths he needs to see it more often', () => { const n = s => { const b = slow(s); let k = 0; for (let t = 0; t < 60; t += dt) { b.gaze = 1; const e = b.watch(dt, true); if (e) k++; if (e === 'catch') return k; } return k; }; assert.equal(n(0), 3); assert.equal(n(4), 5); });
test('the blades go from one side to the other and rest there', () => { const b = new Blades(); let lo = 1, hi = 0, strokes = 0; for (let t = 0; t < 6.4; t += dt) { strokes += b.run(dt); lo = Math.min(lo, b.k); hi = Math.max(hi, b.k); } assert.ok(lo < .001 && hi > .999); assert.ok(strokes >= 9 && strokes <= 10); });

test('behind closed glass she may do what she likes', () => { const p = new Peep(); for (let t = 0; t < 30; t += dt) assert.equal(p.step(dt, { clear: .3, still: false, moves: 2, gasp: true }), null); });
test('through a dry patch he gives her about a second', () => { const p = new Peep(); let t = 0; while (t < 5 && !p.step(dt, { clear: 1, still: false, moves: 0, gasp: false })) t += dt; assert.ok(t > .7 && t < 1.2, `${t}`); });
test('whoever holds still is never his', () => { const p = new Peep(); for (let t = 0; t < 20; t += dt) assert.equal(p.step(dt, { clear: 1, still: true, moves: 0, gasp: false }), null); });
test('a gasp in front of his eye is the end', () => { assert.equal(new Peep(3).step(dt, { clear: .9, still: false, moves: 0, gasp: true }), 'catch'); });

test('things stand where they can be seen from the wheel', () => { assert.ok(-BAR.z > 2 && BAR.z > RAILS[0]); assert.ok(RED.every(([x, y, z]) => Math.atan2(x, -z) < .75 && y > HIGH)); assert.ok(POST[1] > BAR.z); assert.ok(TRAIN.z < RAILS[0] && TRAIN.z > RAILS[1]); assert.ok(OVER < RAILS[1] - 20 && LONG > 150); assert.ok(GLIM[2] < OVER - 50); });
test('the light between two wagons comes less than three times a second', () => { assert.ok(TRAIN.fast / (TRAIN.long + TRAIN.gap) < 3); });

// ---------- the whole game, in plain node ----------
const { D, him, player, sound } = g, { now, van } = D.place, here = n => D.place.id === 'crossing' && D.chapter === n, play_ = sound.play; let t = 0, chimes = [];
sound.play = function (name, ...a) { if (/^chime/.test(name)) chimes.push(t); return play_.call(this, name, ...a); };
/** A player who knows only what is on the screen, until f says so. first() and then() run around every step. */
const plays = (f, then = () => { }, first = () => { }) => { const tick = g.tick; g.tick = dt => { first(dt); const r = tick(dt); t += dt; then(dt); return r; }; return playthrough({ limit: 200, until: f }).finally(() => { g.tick = tick; }); };
const saw = { faces: [], sign: null, empty: 0, past: [], side: [], light: 9 };
before(async () => {
  g.play(0); let eyes = false, gap = 0; await plays(() => D.place.id !== 'crossing', () => {
    gap = !document.getElementById('goal').hidden || now.gone || g.eyes.u.black.value > .5 ? 0 : gap + dt; if (gap > saw.empty) Object.assign(saw, { empty: gap, where: D.chapter }); if (here(3)) { if (van.cab.past < 9 && !saw.side.length) saw.past.push(van.cab.past); if (him.g.visible && him.x < -1) saw.side.push(him.z); }
    if (here(3) && saw.past.length) { const on = him.g.visible && him.shine > .5; if (on && !eyes) saw.faces.push(him.x); eyes = on; if (g.ui.sign === 'still' && !saw.faces.length) saw.sign ??= t; if (on) saw.first ??= t; }
    if (here(2) && him.face && D.glow) saw.light = Math.min(saw.light, D.place.world.face.position.z - him.face.to.z);
    if (here(4) && now.gone) { if (van.cab.coats === 2) saw.coat ??= t; if (saw.coat && !D.goalId) saw.free ??= t; if (g.eyes.u.black.value > .02) saw.dark ??= t; }
  }); saw.deaths = D.deaths;
});
test('he looks in twice while the rain hides her: first through her own window, and then through the front', () => { assert.equal(saw.deaths, 0); assert.equal(saw.faces.length, 2, String(saw.faces)); assert.ok(saw.faces[0] < -.5, `${saw.faces[0]}`); assert.ok(Math.abs(saw.faces[1]) < .4, `${saw.faces[1]}`); });
test('over the wipers his face is lit from her side, and the sign lies on his chest and not on his hat', () => { assert.ok(saw.light > .15 && saw.light < 1, `${saw.light.toFixed(2)} m before his face`); assert.match(readFileSync(new URL('../style.css', import.meta.url), 'utf8'), /^#hint:is\([^{]*=wipe\][^{]*\{ top: 56%/m); });
test('there is always a word on the plate, until the van is over the line', () => assert.ok(saw.empty < 1, `empty for ${saw.empty.toFixed(1)} s in scene ${saw.where}`));
test('he goes round the van: past both back windows in the mirror, then along her own side from behind, and on to the front', () => { assert.ok(saw.past[0] > 1.3 && saw.past.at(-1) < -.5 && saw.past.length > 60, `${saw.past.length} pictures in the mirror`); assert.ok(saw.side[0] > 1 && saw.side.at(-1) < -1.5, `${saw.side[0]} to ${saw.side.at(-1)}`); assert.ok(saw.side.every((z, i) => !i || z <= saw.side[i - 1] + .001)); });
test('through wet glass nobody says whose jacket hangs out there', async () => { const o = () => ({ position: {}, rotation: {} }), all = () => D.place.kept(3).map(k => k.at(o())); await g.jump('crossing'); g.play(3); assert.ok(all().every(v => v === false)); g.play(0); assert.ok(all().every(v => v !== false)); });
test('the key is on the screen before his first face is', () => { assert.ok(saw.sign && saw.first - saw.sign > .8, `${saw.first - saw.sign} s`); });
test('his coat in the mirror, the first bell, and nothing on the glass any more, all at once, and four seconds to see it', () => { assert.ok(Math.abs(saw.free - saw.coat) < .1, 'the goal goes'); assert.ok(chimes.some(c => Math.abs(c - saw.coat) < .1), 'the bell'); assert.ok(saw.dark - saw.coat > 3.5, `${saw.dark - saw.coat} s`); });
test('whoever needs a second and a half to find the key lives through the first face', async () => { await g.jump('crossing'); const deaths = D.deaths; g.play(3); let open = 0; await plays(() => here(3) && now.near === false && open > 2 || D.deaths > deaths, () => { }, dt => { if (now.near && (open += dt) < 1.4) player.hold = false; }); assert.ok(open > 2); assert.equal(D.deaths, deaths); });
test('whoever moves in front of him sees which way he goes, and then his face by the light of a lamp in front of it', async () => {
  await g.jump('crossing'); g.play(3); const deaths = D.deaths, path = [], { face } = D.place.world; let front = 0, back = 0;
  await plays(() => D.deaths > deaths && (front || back) && !him.hand, () => { if (here(3) && him.g.visible && him.x < -1 && him.shine > .5 && !player.cine) path.push(him.z); const { L } = him.hand ?? {}; if (player.cine && him.face && L?.k > .9) face.position.z > him.face.to.z + .05 ? front++ : back++; }, () => { if (now.near) player.hold = false; });
  assert.ok(path.at(-1) < -1.5, `last seen at ${path.at(-1)}`); assert.ok(front > 30 && !back, `${front} pictures from the front, ${back} from behind`);
});
