// The morning after on her post, Teo, the belt, and the drive back with him behind the little window. The whole game, in plain node.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
const g = await boot(''), { D, player, him, her } = g; (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('ninth');
const { sound, camera } = await import('../src/director.js'), { van } = await import('../src/van.js'), { HANG } = await import('../src/layout.js'), { cab } = van, teo = van.mate(), dt = 1 / 60, V = camera.position.constructor, Q = camera.quaternion.constructor, black = () => g.eyes.u.black.value, $ = id => document.getElementById(id), on = (id, n) => D.place.id === id && D.chapter === n;
let t = 0, heard = []; { const play = sound.play; sound.play = function (n, ...a) { heard.push([n.replace(/\d$/, ''), t]); return play.call(this, n, ...a); }; } const last = n => heard.findLast(h => h[0] === n)?.[1] ?? -99, rings = () => heard.filter(h => h[0] === 'bing').length;
/** A player who knows only what is on the screen, until f says so. before() and then() run around every step. */
const plays = async (place, n, f, { before = () => { }, then = () => { }, ...o } = {}) => { if (D.place.id !== place) await g.jump(place); t = 0; heard = []; D.stuck = null; $('dead').hidden = true; g.play(n); g.tick(dt); const tick = g.tick; g.tick = s => { t += s; before(); const r = tick(s); then(); return r; }; return playthrough({ limit: 200, until: f, ...o }).finally(() => { g.tick = tick; }); };
const line = (r, s) => r.log.findIndex(l => l.includes(s)), sec = (r, s) => parseInt(r.log[line(r, s)]);

// ---- From the post to the van, once and in one go
let walked = 0, turned = 9, tugs = 0, stiff = 0, since = 0; { let x = 0, z = 0, yaw = null, still = 0;
  var night = await plays('ninth', 0, () => on('ninth', 3), { then() {
    const d = Math.hypot(him.x - x, him.z - z); x = him.x; z = him.z; since = D.place.world.blink > .5 ? since + dt : 0; if (g.goal === 'rock' && since > .05) walked = Math.max(walked, d);
    if (last('hiss') > last('sniff') && last('sniff') > 0 && on('ninth', 1)) { const f = new V(0, 0, 1).applyQuaternion(him.b.Head.getWorldQuaternion(new Q())), a = Math.atan2(f.x, f.z); yaw ??= a; if (Math.abs(a - yaw) > .4) turned = Math.min(turned, him.where('head').distanceTo(camera.position)); }
    const v = her.hands[0].vel.length(); if (teo.sleeve.visible && player.still) { if (teo.mode === 'led') { tugs = Math.max(tugs, v); still = 0; } else if ((still += dt) > .7) stiff = Math.max(stiff, v); } } }); }
// ---- The belt in the yard and the whole road, in one go
const hat = [], looks = [{ s: 0 }, { s: 0 }, { s: 0 }], end = {}; let creeps = 0, sprang = 0, early = 0, card = false; { let w = 0, b = 0, first = false;
  var road = await plays('ninth', 4, () => D.place.id === 'fair', { then() {
    const { wakes, belt, eyes } = cab, { now, road } = D.place, o = looks[D.chapter]; if (D.place.id === 'back' && now.looks) { first = true; o.s += dt; o.from ??= [belt, rings()]; o.to = [belt, rings()]; if (o.s > .8) { o.light = Math.max(o.light ?? 0, road.world.head.intensity); o.pitch = Math.max(o.pitch ?? -9, player.pitch); o.low = Math.min(o.low ?? 9, player.pitch); } }
    if (on('ninth', 4) && belt < 1) { if (wakes > w + .002 && t - last('bing') > .4) creeps++; if (last('bing') === t) hat.push(w); } if (on('ninth', 4) && b >= .75 && belt < .75) sprang++; if (!first) { early = Math.max(early, eyes); card ||= !$('card').hidden; } if (D.place.id === 'back') Object.assign(end, { belt, wakes }); w = wakes; b = belt; } }); }

test('she may move before half a minute is over, and what Teo says are his answers to it', () => {
  assert.equal(night.deaths, 0); assert.ok(sec(night, 'Now move') < 30, night.log[line(night, 'Now move')]); assert.ok(line(night, 'Nice jacket') > line(night, 'Now move') && line(night, 'still free') > line(night, 'Nice jacket'), night.log.join('\n'));
});
test('behind Teo somebody comes nearer in the dark, and never while the orange lamps are lit', () => assert.ok(walked < .002, `${walked} m in one picture`));
test('he takes his face out of hers before he turns round', () => assert.ok(turned > .8 && turned < 9, `his head is ${turned.toFixed(2)} m from her eyes when it turns`));
test('she feels Teo go on after she has stopped, and then his hand is dead still', () => { assert.ok(tugs > .5, `tugs ${tugs}`); assert.ok(stiff < .1, `still ${stiff}`); });
test('every ding lifts the hat in the mirror one step, and nothing else does', () => { assert.equal(creeps, 0); assert.ok(hat.length > 4, `${hat.length} dings`); hat.forEach((h, i) => i && assert.ok(h - hat[i - 1] > .03, `step ${i}: ${hat[i - 1]} ${h}`)); });
test('the belt springs out once before it holds', () => assert.equal(sprang, 1));
test('the old woman sent every box: she says so before she starts the van', () => assert.ok(line(road, 'All done, dear') < line(road, 'sent every box') && line(road, 'sent every box') < line(road, 'Start the van') && line(road, 'All done, dear') > 0, road.log.join('\n')));
test('his eyes open on the road and not before, and nothing is written in between', () => { assert.equal(early, 0); assert.equal(card, false); });
test('three looks, three pictures, and each one lasts longer', () => {
  assert.equal(road.deaths, 0, road.log.join('\n')); assert.ok(looks[1].s > looks[0].s + 1 && looks[2].s > looks[1].s + 1, looks.map(o => o.s.toFixed(1)).join()); assert.ok(looks[0].light > 40 && looks[2].light > 40, 'the road is lit'); assert.ok(looks[1].light < 1, 'and once it is not'); assert.ok(looks[1].pitch > .1, 'she sees nothing but the mirror'); assert.ok(looks[2].low < -.5, 'and the third time what his hand does');
});
test('the third time his hand opens the belt that she has closed, the lamp dings again, and it stays like that', () => { assert.equal(looks[2].from[0], 1); assert.equal(looks[2].to[0], 0); assert.ok(looks[2].to[1] - looks[2].from[1] >= 2, 'dings'); assert.equal(end.belt, 0); assert.ok(end.wakes > .3, `hat ${end.wakes}`); });

// ---- And whoever does it wrong
const dies = async (place, n, o = {}) => { const d = D.deaths, r = await plays(place, n, () => D.deaths > d && !$('dead').hidden, o); assert.equal(D.deaths, d + 1, r.log.join('\n')); return r; }, reach = new V();
test('whoever never buckles him in is taken through the little window', async () => { await dies('ninth', 4, { before() { player.use = false; } }); assert.ok(last('smash') > 10, `at ${last('smash')} s`); });
test('one move while his hand is at the belt, and it is round her head at once. After that nothing dings', async () => {
  let s = 0, off = 9; await dies('back', 2, { before() { if (D.place.now.looks && (s += dt) > 3.6) player.hold = false; }, then() { if (Math.abs(t - last('smash') - .35) < dt) off = reach.copy(him.hand.R.to).distanceTo(him.b.Hand_R.getWorldPosition(new V())); } }); assert.ok(off < .12, `after a third of a second his hand is ${off.toFixed(2)} m away`); assert.ok(last('bing') < last('smash'), 'silence');
  const bars = []; D.place.world.scene.traverseVisible(o => { if (!o.isMesh || o.parent?.children.length !== 1 || o.parent.parent !== D.place.world.scene) return; const p = o.geometry.attributes.position, xs = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - HANG.bar) < .06) xs.push(p.getX(i)); if (xs.length) bars.push(Math.max(...xs) - Math.min(...xs)); }); assert.ok(bars.some(b => b > 3), `two crossbars at the height of her arms: ${bars}`);
});
test('whoever keeps still never leaves the road, has more than a second to steer afterwards, and sees who sits behind them if she does not', async () => {
  const places = new Set(); for (const n of [0, 1, 2]) { let over = null, gone = null, seen = false, was = false; await dies('back', n, { before() { const { looks } = D.place.now; if (was && !looks) over ??= t; was = looks; if (over !== null) player.keys.clear(); }, then() { if (D.cutting && over !== null) { gone ??= t; if (last('smash') > 0 && black() < .2 && cab.eyes === 1 && t - last('smash') < 2.8) seen = true; } } }); assert.ok(gone - over > 1.4, `look ${n}: ${(gone - over).toFixed(2)} s`); assert.ok(seen, 'the mirror'); places.add(D.place.road.tar.s); } assert.equal(places.size, 1, 'she hangs at the same good place each time, with no kerb post before her legs');
});
test('nobody can leave the road before she sees it', async () => { let light = null; await dies('back', 0, { before() { player.keys.clear(); player.keys.add('KeyD'); if (black() < .5) light ??= t; }, then() { if (D.cutting) light = light < 0 ? light : light - t; } }); assert.ok(light < -.7, `${light} s`); });
