// The second look at the last third: what was empty, hidden or unfair between her post in the yard and the shop of the old woman, and may not come back. The whole game, in plain node.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
const g = await boot(''), { D, player, him, her } = g; (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('ninth');
const T = await import('three'), { sound, camera } = await import('../src/director.js'), { van } = await import('../src/van.js'), { HANG } = await import('../src/map.js'), { cab } = van, teo = van.mate(), dt = 1 / 60, P = new T.Vector3(), H = new T.Vector3(), Q = new T.Quaternion(), head = () => him.b.Head.getWorldPosition(H) /* where() only knows the last picture, and nothing is drawn here */, $ = id => document.getElementById(id), black = () => g.eyes.u.black.value, on = (id, n) => D.place.id === id && D.chapter === n;
let t = 0, heard = []; { const play = sound.play; sound.play = function (n, ...a) { heard.push([n.replace(/\d$/, ''), t, D.place.id + D.chapter]); return play.call(this, n, ...a); }; }
const last = n => heard.findLast(h => h[0] === n)?.[1] ?? -99, count = (n, at) => heard.filter(h => h[0] === n && h[2] === at).length, off = p => { P.copy(p).project(camera); return P.z < 1 ? Math.max(Math.abs(P.x), Math.abs(P.y)) : 9; }; // off: under 1 it is in the picture
/** A player who knows only what is on the screen, until f says so. before() and then() run around every step. */
const plays = async (place, n, f, { before = () => { }, then = () => { }, ...o } = {}) => { if (D.place.id !== place) await g.jump(place); t = 0; heard = []; D.stuck = null; $('dead').hidden = true; g.play(n); g.tick(dt); const tick = g.tick; g.tick = s => { t += s; before(); const r = tick(s); then(); return r; }; return playthrough({ limit: 700, until: f, ...o }).finally(() => { g.tick = tick; }); };

// ---- The whole last third, once and in one go
const bare = {}, look = { roll: [9, -9], lean: [9, -9] }, hug = { sign: 0, crack: null, danger: null }, nose = { crown: -9, far: 0 }, deal = { s: 0, at: null }; let belt = 0;
const run = await plays('ninth', 0, () => D.state === 'end', { then() {
  const here = D.place.id + D.chapter, { now } = D.place; if (!D.goalId && black() < .85 && !player.cine && D.state === 'play') bare[here] = (bare[here] ?? 0) + dt; if (D.place.id === 'back' && now.looks && D.goalId !== 'stay') bare.road = (bare.road ?? 0) + dt; if (D.place.id === 'sender') belt = Math.max(belt, cab.belt);
  if (on('ninth', 1) && count('sniff', here) === 1 && last('creak') < last('sniff')) { nose.crown = Math.max(nose.crown, new T.Vector3(0, 1, 0).applyQuaternion(him.b.Head.getWorldQuaternion(Q)).dot(P.subVectors(camera.position, head()).normalize())); teo.g.updateMatrixWorld(); nose.far = Math.max(nose.far, H.distanceTo(teo.where('head'))); }
  if (on('back', 1) && now.looks) for (const [k, v] of [['roll', cab.head.rotation.z], ['lean', cab.leans]]) look[k] = [Math.min(look[k][0], v), Math.max(look[k][1], v)];
  if (on('fair', 4) && black() < .85) { deal.s += dt; if (D.goalId === 'deal') deal.at ??= deal.s; }
  if (on('sender', 3)) { if (hug.crack === null) { if (!$('hint').hidden && black() < .5) hug.sign += dt; if (count('knuckle', here)) hug.crack = t; } else if (now.near) hug.danger ??= t; }
} });

test('nobody dies who does what the screen says', () => assert.equal(run.deaths, 0, run.log.join('\n')));
test('as long as he can get her in the yard, the screen says what to do', () => { for (const n of [1, 3]) assert.ok((bare['ninth' + n] ?? 0) < 3, `ninth ${n}: ${bare['ninth' + n]?.toFixed(1)} s without a goal`); });
test('on the road the goal is to hold still for as long as he looks at her', () => { assert.ok(look.lean[1] > .9, 'he looks'); assert.ok(!bare.road, `${bare.road?.toFixed(1)} s of something else`); });
test('when he smells at Teo one sees his face and not his hat', () => { assert.ok(nose.crown > -9); assert.ok(nose.crown < .75, `the crown points at her: ${nose.crown.toFixed(2)}`); assert.ok(nose.far < .5, `${nose.far.toFixed(2)} m from Teo's face`); });
test('the second look is no still picture: he comes nearer and lays his head on one side', () => { const [roll, lean] = [look.roll, look.lean].map(([a, b]) => b - a); assert.ok(roll > .3, `head ${roll.toFixed(2)}`); assert.ok(lean > .15, `nearer ${lean.toFixed(2)}`); });
test('nothing is written across him while he holds the old woman, and then there is time to read it', () => { assert.ok(hug.sign < .1, `${hug.sign.toFixed(1)} s`); assert.ok(hug.danger - hug.crack > 1.45, `${(hug.danger - hug.crack).toFixed(2)} s`); });
test('he blows twice, and while the boy still laughs she may say something', () => assert.ok(deal.at < 6, `${deal.at?.toFixed(1)} s with nothing to do`));
test('the belt that he has opened on the road is open at the shop', () => assert.equal(belt, 0));

// ---- Hand in hand past him: she waits beside the lamp until he has looked at her, and then behind the van
test('hand in hand: when he looks at her from two steps away he is in the picture, and while the van hides the two of them his neck does not crack', async () => {
  let looked = 0, beside = 0, turned = null, hid = 0, cracks = 0; const d = D.deaths; await plays('ninth', 2, () => hid > 9 || D.deaths > d, { limit: 90, before() { if (looked < 1 && player.z > 42.5 || turned !== null && player.z > 47.6) player.keys.clear(); }, then() {
    const near = player.z > 42.5 && player.z < 44; if (near && him.shine === 1 && player.still) { looked += dt; if (looked > .5 && off(head()) > .8) beside += dt; } if (looked >= 1) turned ??= t;
    if (player.z > 47.6) { hid += dt; if (last('knuckle') === t) cracks++; } } });
  assert.equal(D.deaths, d); assert.ok(looked >= 1, `he looks for ${looked.toFixed(1)} s`); assert.equal(beside, 0, `${beside.toFixed(1)} of ${looked.toFixed(1)} s beside it`); assert.equal(cracks, 0);
});

// ---- And whoever does it wrong
const held = { s: 0, rays: 0, hits: 0, back: [] }, ray = new T.Raycaster(), at = new T.Vector2();
const post = await plays('ninth', 1, () => on('ninth', 2) || D.deaths > 6, { limit: 260, before() { const u = t - last('sniff'); if (on('ninth', 1) && !D.cutting && last('sniff') > last('rasp') && u < .5) player.hold = false; }, then() {
  if (on('ninth', 1) && !D.cutting && player.tied && black() < .5 && D.deaths > held.back.length) held.back.push(player.x);
  if (D.cutting && last('sniff') > last('rasp') && black() < .3 && $('dead').hidden && head().distanceTo(camera.position) < .6 && off(H) < .5) { held.s += dt; const list = [], S = D.place.world.scene; S.updateMatrixWorld(); S.traverse(o => { let v = o.isMesh && !o.isSkinnedMesh; for (let p = o; v && p; p = p.parent) v = p.visible && p !== him.g && p !== her.body; if (v) list.push(o); }); ray.near = .02; ray.far = .5; for (const x of [-.3, -.1, .1, .3]) for (const y of [0, .3, .6]) { ray.setFromCamera(at.set(x, y), camera); held.rays++; held.hits += +!!ray.intersectObjects(list, false).length; } }
} });
test('torn from the post: nothing lies between her and his face', () => { assert.ok(held.s > .3, `one sees him for ${held.s.toFixed(1)} s`); assert.ok(held.hits < held.rays * .02, `${Math.round(100 * held.hits / held.rays)} % of the middle of the picture`); });
test('after it she hangs where she hung before', () => assert.ok(held.back.length && held.back.every(x => Math.abs(x - 4.5) < .01), `${held.back}`));
test('whoever lets go for half a second every time gets through the fourth time', () => assert.equal(post.deaths, 3));
test('pulled out of the window she looks into his face to the end, and in the picture after it Teo hangs beside her', async () => {
  let face = null; await plays('sender', 3, () => !$('dead').hidden, { limit: 90, before() { if (D.place.now.near) player.hold = false; }, then() { if (D.cutting && black() < .3 && $('dead').hidden) face = [head().distanceTo(camera.position), off(H)]; } });
  assert.ok(face[0] < 1.1 && face[1] < .6, `at the end he is ${face[0].toFixed(1)} m away, ${face[1].toFixed(1)} from the middle`); for (let i = 0; i < 180; i++) g.tick(dt); assert.ok(teo.g.visible && teo.g.position.y > HANG.lift - .1, `his feet: ${teo.g.position.y.toFixed(2)}`);
});
test('after a death at the shop the goal is there with the first picture', async () => {
  let seen = 0, first = null; const d = D.deaths; await plays('sender', 1, () => D.deaths > d && first !== null, { limit: 90, before() { if (D.deaths === d && D.place.now.near !== false && D.goalId === 'first') player.hold = false; }, then() { if (D.deaths > d && !D.cutting && $('dead').hidden && on('sender', 1) && black() < .5) { seen += dt; if (D.goalId) first ??= seen; } } }); assert.ok(first < .5, `after ${first?.toFixed(1)} s`);
});
test('the picture beside the road: he stands near enough to be seen, by night', async () => {
  await plays('back', 0, () => !$('dead').hidden, { limit: 90, before() { player.keys.clear(); player.keys.add('KeyD'); } }); for (let i = 0; i < 180; i++) g.tick(dt); const h = head(), far = h.distanceTo(camera.position); assert.ok(far < 5 && off(h) < .8, `${far.toFixed(1)} m away, ${off(h).toFixed(1)} from the middle`); assert.ok(D.place.road.world.head.intensity < 40, `headlights ${D.place.road.world.head.intensity}`);
});
