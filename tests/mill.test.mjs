// The mill: what is on the glass, the belt that carries her to him, the iron that screams, and the end in the yard. The whole game, in plain node.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';
import { POSTS, SPOT } from '../src/layout.js';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('mill');
const { D, eyes, him, player, ui } = g, { kept } = await import('../src/director.js'), mill = D.place, { crows } = mill, dt = 1 / 60, X = -.6, shown = id => !document.getElementById(id).hidden, card = () => document.getElementById('dead').querySelector('p').textContent;
/** A player who knows only what is on the screen, until f says so. before() and then() run around every step. */
const plays = (f, { before = () => { }, then = () => { } } = {}) => { const tick = g.tick; g.tick = dt => { before(); const r = tick(dt); then(); return r; }; return playthrough({ limit: 150, until: f }).finally(() => { g.tick = tick; }); };
const fresh = n => { D.deaths = D.tries = 0; ui.dead(null); g.play(n); g.tick(dt); };
/** She hangs on the belt, as after a death on it. hold(u, t): does she hold the key, u metres before him (minus) or past him. Gives back when he has killed her, or null. */
const belt = (hold, { s = 14, tries = 0 } = {}) => {
  fresh(4); g.play(4, true); g.tick(dt); D.tries = tries; D.stuck = 'mill4'; const { n } = player.bar; for (let t = 0; t < s; t += dt) { if (D.deaths) return t; player.keys.clear(); player.hold = !!hold(crows.list[n].x - X, t, n); g.tick(dt); } return null;
}, told = u => u > -2.2 && u < 1.45;

test('the rule is on the glass from her first step in the yard', () => { fresh(0); assert.ok(shown('rule')); assert.ok(D.taught); });
test('at the window: three flashes, and the goal stays on the glass until he stands there', async () => {
  fresh(1); let stands = 0, blank = 0; await plays(() => D.goalId === 'stay' || stands > 30, { then() { if (player.legs === false) { stands += dt; if (him.z < 15 && !shown('goal')) blank += dt; } } });
  assert.ok(stands > 3 && stands < 9, `${stands.toFixed(1)} s from her last step to the glass until he is there`); assert.ok(blank < .1, `${blank.toFixed(1)} s without a goal`);
});
test('in the hall an empty bar is spoken of when he is to be seen, and pushing not at all', async () => {
  fresh(3); const signs = new Set(); let blind = 0; await plays(() => D.chapter === 4, { then() { if (ui.sign) signs.add(ui.sign); if (ui.sign === 'hang' && !him.g.visible) blind += dt; } });
  assert.ok(signs.has('hang')); assert.ok(!signs.has('push')); assert.equal(blind, 0); assert.equal(D.deaths, 0);
});
test('from the window to the loading door the glass is never without a goal for long', async () => {
  fresh(1); let bare = 0, most = 0, when = ''; await plays(() => D.chapter > 7 || D.deaths, { then() { bare = shown('goal') ? 0 : bare + dt; if (bare > most) { most = bare; when = `scene ${D.chapter}`; } } }); assert.equal(D.deaths, 0); assert.ok(most < 2.6, `${most.toFixed(1)} s in ${when}`);
});
test('with the light comes the next goal, and he stands in the door it points to. He does not come for who walks there, and nobody runs through him', async () => {
  for (const runs of [false, true]) { fresh(4); let blank = 0, off = 0, near = 9; await plays(() => D.goalId === 'stay' || D.deaths, { before() { if (player.legs && (runs || D.goalId)) { player.yaw = player.yawTo(-11.6, -1.5); player.keys.add('KeyW'); if (runs) player.keys.add('ShiftLeft'); } }, then() { if (!shown('goal')) blank += dt; if (him.g.visible && him.mode === 'stand') { off = Math.max(off, Math.hypot(him.x + 11.6, him.z + 1.5)); near = Math.min(near, him.x - player.x); } } });
    assert.equal(D.deaths, 0); assert.ok(blank < 2.7, `${blank.toFixed(1)} s without a goal`); assert.ok(runs || off < .1, `he is ${off.toFixed(1)} m from the door`); assert.ok(near > 1, `she gets ${near.toFixed(1)} m near`); }
});
test('whom he has killed on the way here hangs here, three at most, and he can kill her here as well', async () => {
  for (const [deaths, hang] of [[0, 0], [2, 2], [7, 3]]) { D.deaths = deaths; D.tries = 0; g.play(3); g.tick(dt); assert.equal(kept.list.length, hang, `${deaths} deaths`); assert.equal(kept.told, false); assert.equal(new Set(kept.list.map(l => l.spot.n)).size, hang, 'each on a hook of her own'); }
  g.kill('neck'); await plays(() => D.deaths === 8 && D.state === 'play' && !D.cutting && D.again); assert.equal(kept.list.length, 3); assert.equal(D.chapter, 3);
});
test('in the hall: whoever has died of his long look gets a short one the next time', async () => { fresh(3); await playthrough({ limit: 200, clumsy: 8, until: () => D.chapter === 4 }); assert.equal(D.deaths, 1); });
test('the old man from the station hangs on the beam of the sleeper', () => { const { bundle } = mill.tele.sets; assert.ok(bundle.visible); mill.tele.sets.bundle.updateWorldMatrix(true, false); const [x, y, z] = bundle.matrixWorld.elements.slice(12); assert.ok(y > 2.5 && Math.abs(x - SPOT.roost[0]) < .5 && Math.abs(z - SPOT.roost[2]) < 1.5, `${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`); });

test('the belt: she can count the heads before hers, holds on from the sign to his last look, and is through', () => {
  let bent = 0, left = 9, sign = null, claws = 0; const dead = belt((u, t, n) => { const heads = [1, 2, 3, 4, 5].filter(j => crows.list[n + j].x < X && crows.nod[crows.list[n + j].i] > .3).length; if (t < .1) bent = heads; if (u < -.62) left = heads; if (ui.sign === 'next') sign ??= u; if (him.hand?.L?.k === 1 && him.hand.R.k === 1 && u > -.6 && u < 1.4) claws += dt; return told(u); }, { s: 16 });
  assert.equal(dead, null); assert.ok(bent > 2, `${bent} heads hang before hers`); assert.equal(left, 0); assert.ok(sign < -1.6, 'the sign comes more than a second before his claws'); assert.ok(claws > 1.5, `${claws.toFixed(1)} s in his hands`); assert.equal(D.goalId, 'button');
  assert.ok(!D.lamp && D.zoom < .5 && Math.abs(player.offset.z) < .05 && Math.abs(player.roll) < .01, 'and nothing of it stays'); assert.ok(player.air > .4, `${player.air.toFixed(2)} breath left`);
});
test('the belt: whoever does not hold on when it is her turn is dead, and is told why', async () => { assert.ok(belt(() => false) > 7); await plays(() => shown('dead')); assert.match(card(), /You are next/); });
test('the belt: letting go under his hands, or beside him while they are empty, is the end. A blink is not, and a tap does not count as holding on yet', () => {
  assert.ok(belt(u => u > -2.2 && u < .1)); assert.ok(belt(u => u > -2.2 && u < -1.2)); assert.equal(belt(u => told(u) && !(u > -.1 && u < .02)), null); let t = 0; assert.equal(belt(u => (t += ui.sign === 'next' ? dt : 0) && t < .12 || u > -1.2 && u < 1.45), null);
});
test('the belt: what kills her the first time is forgiven after a death', () => { const gap = u => told(u) && !(u > -.2 && u < .02); assert.ok(belt(gap)); assert.equal(belt(gap, { tries: 2 }), null); });
test('the belt: it costs breath, bar or not', async () => { assert.ok(belt((u, t) => { if (t < .05) player.air = .1; if (ui.sign === 'next' && player.air > .3) player.air = .1; return u > -2.2; })); await plays(() => shown('dead')); assert.doesNotMatch(card(), /You are next/); });
test('the belt: whoever screams there is heard, bar or not', async () => { const { hears } = await import('../src/hears.js'); assert.ok(belt((u, t) => { hears.loud = t > 1; return told(u); }) < 3); hears.loud = false; await plays(() => shown('dead')); assert.match(card(), /He heard you/); });
test('the belt: whoever drops while he has another head in his hands can creep away, and he looks for her', () => {
  let off = false, busy = false, seeks = false; const dead = belt((u, t, n) => { const full = (him.hand?.R?.k ?? 0) > .9; if (!off && u < -2.5 && full) off = true; if (!off) return false; busy ||= ui.sign === 'busy'; seeks ||= !!D.watch; if (D.watch || !full) return true; player.yaw = 0; player.keys.add('KeyW'); return false; });
  assert.ok(off); assert.equal(dead, null); assert.equal(player.bar, null); assert.ok(busy, 'the sign says how'); assert.ok(seeks, 'her empty bar tells him'); assert.equal(D.goalId, 'button');
});
test('the belt: he hangs her up on it, a death on it begins on it, one after it does not', async () => {
  fresh(4); let ride = 0; await plays(() => D.deaths > 0, { before() { if (D.goalId === 'stay' && player.bar) { ride += dt; player.hold = false; } } }); assert.ok(ride > 7, `she has ${ride.toFixed(1)} s before it is her turn`);
  await plays(() => D.state === 'play' && !D.cutting && D.again && D.goalId === 'stay'); assert.ok(player.bar); await plays(() => D.watch); assert.equal(D.deaths, 1, 'the second time she holds on'); assert.equal(D.goalId, 'button');
  g.kill('neck'); await plays(() => D.deaths === 2 && D.state === 'play' && !D.cutting && D.again); g.tick(dt); assert.equal(player.bar, null); assert.ok(D.watch); assert.ok(crows.nod.every(v => !v) && crows.tilt.every(v => !v), 'every head is straight again');
});

/** How much of the small light falls on his face. */
const lit = () => { him.g.updateMatrixWorld(true); return D.world.face.intensity / Math.max(.02, D.world.face.position.distanceTo(him.where('head').set(0, .02, .15).applyMatrix4(him.b.Head.matrixWorld))) ** 1.8; };
test('the belt: from his face on the goal is to hold still, he is at work before her eyes soon after, and his face is in the light', async () => {
  fresh(4); let hung = 0, seen = null, ride = 0, other = 0, work = [], her_ = [], on = false; await plays(() => D.deaths || on && D.goalId === 'button', { then() {
    if (D.goalId === 'stay') on = true; if (player.bar && !D.cutting) hung += dt; if (ui.sign === 'ride') ride += dt; if (on && D.goalId !== 'stay' && !D.watch) other += dt; if (!player.bar || D.goalId !== 'stay') return;
    const u = player.x - X, busy = him.hand?.R?.k > .95, a = Math.atan2(him.x - player.x, him.z - player.z) - player.facing; if (u < -2 && Math.abs(him.x - X) < .8 && Math.cos(a) > .55) { seen ??= hung; if (u < -3) work.push(lit()); } if (him.hand?.L?.k === 1 && busy && u > -.6) her_.push(lit());
  } });
  assert.equal(D.deaths, 0); assert.ok(other < .05, `${other.toFixed(1)} s with another goal`); assert.ok(seen < 4.2, `she sees him after ${seen?.toFixed(1)} s`); assert.ok(ride > 2 && ride < 3.2, `${ride.toFixed(1)} s of words over it`);
  assert.ok(work.length > 60 && Math.min(...work.slice(60)) > 1.5, `${Math.min(...work.slice(60)).toFixed(2)} on his face at work`); assert.ok(Math.min(...her_) > 8 && Math.max(...her_) < 18, `${Math.min(...her_).toFixed(1)} to ${Math.max(...her_).toFixed(1)} on his face before her: neither dark nor white`); assert.equal(D.glow, 0, 'and it goes with him');
});
test('to breathe is only told to who still holds her breath, and only until she lets go', () => {
  const signs = hold => { let late = 0, s = 0; const dead = belt(u => { if (ui.sign === 'breathe') { s += dt; if (!player.hold) late += dt; } return hold(u, s); }, { s: 16 }); assert.equal(dead, null); return [s, late]; };
  assert.equal(signs(told)[0], 0, 'she has let go by herself'); const [s, late] = signs((u, s) => u > -2.2 && s < .8); assert.ok(s > .7 && s < 1 && late < .1, `${s.toFixed(1)} s, ${late.toFixed(1)} s too long`);
});
test('in his room: while he looks at her the goal is to hold still, the sign says how, and then it is the crank again at once', async () => {
  fresh(5); let looks = 0, words = 0, back = null, end = 0; await plays(() => D.deaths || D.chapter === 6, { then() { if (him.flip > .5 && him.shine === 1) { looks += dt; if (D.goalId === 'stay' && shown('goal')) words += dt; } else if (looks > 2) { end += dt; if (D.goalId === 'socket') back ??= end; } } });
  assert.equal(D.deaths, 0); assert.ok(looks > 5 && words > looks - .1, `${words.toFixed(1)} of ${looks.toFixed(1)} s`); assert.ok(back < .1, `the crank again after ${back} s`);
  fresh(5); let sign = 0; await plays(() => D.deaths || D.chapter === 6, { before() { if (him.shine === 1) player.hold = false; }, then() { if (ui.sign === 'still') sign += dt; } }); assert.equal(D.deaths, 1); assert.ok(sign > 1.5, `the sign is there ${sign.toFixed(1)} s before he has her`);
});
test('the crank: he hangs beside her way, comes for the iron and not for her, and goes. The last turns take five seconds', async () => {
  fresh(6); const { hung } = D; let hangs = null, down = null, iron = 0, last = 0, under = false; const [sx, sy] = SPOT.socket;
  await plays(() => D.chapter === 7 || D.deaths, { then() { if (him.mode === 'crow' && !mill.busy()) hangs = [him.x, him.z]; if (hangs && !down && him.mode === 'stalk') down = [him.x, him.z]; const { R } = him.hand ?? {}; if (!player.cine && R?.k === 1 && Math.hypot(R.to.x - sx, R.to.y - sy) < .4) iron += dt; if (player.cine) under = true; else if (under && D.grinding > 0) last += dt; } });
  assert.equal(D.deaths, 0); assert.ok(hangs && Math.abs(hangs[0] - 6.58) < .3 && Math.abs(hangs[1] - 11) < .3, `he hangs at ${hangs}`); assert.ok(down && Math.hypot(down[0] - hangs[0], down[1] - hangs[1]) < .8, 'and comes from there'); assert.ok(iron > 2, `${iron.toFixed(1)} s with his claw on the crank`); assert.equal(D.hung, hung, 'he does not carry her off'); assert.ok(last > 4 && last < 6.5, `${last.toFixed(1)} s`);
});
test('the crank: goal and sign say the same. He comes, he looks under the door: hold still. He is gone: the crank', async () => {
  fresh(6); let bare = 0, wrong = 0, near = 0, under = 0; await plays(() => D.chapter === 7 || D.deaths, { then() { if (D.chapter !== 6 || !D.goalId && !shown('goal') && !near) return; const said = document.getElementById('goal').textContent; if (!shown('goal')) bare += dt; if (ui.sign === 'quiet' || him.hand?.R?.k === 1 && !player.cine) { near += dt; if (!/Hold still/.test(said)) wrong += dt; } if (player.cine && him.shine === 1) { under += dt; if (!/Hold still/.test(said)) wrong += dt; } } });
  assert.equal(D.deaths, 0); assert.ok(near > 1 && under > 3, `${near.toFixed(1)} and ${under.toFixed(1)} s`); assert.ok(bare < .05, `${bare.toFixed(1)} s without a goal`); assert.ok(wrong < .1, `${wrong.toFixed(1)} s with the wrong one`);
});
test('the crank: whoever turns on while he listens is dead, and no ring has told her to', async () => { fresh(6); let ring = 0; await plays(() => D.chapter === 7 || D.deaths, { before() { if (D.chapter === 6 && !player.cine && D.goalId === 'stay') { player.hold = false; player.use = true; } }, then() { if (D.goalId === 'stay' && shown('ring')) ring += dt; } }); assert.equal(D.deaths, 1); assert.equal(D.chapter, 6); assert.ok(ring < .05, `${ring.toFixed(1)} s`); });
test('the crank: whoever moves while he has it is dead', async () => { fresh(6); await plays(() => D.chapter === 7 || D.deaths, { before() { if (D.chapter === 6 && !player.cine && him.hand?.R?.k === 1) { player.hold = false; player.keys.add('KeyW'); } } }); assert.equal(D.deaths, 1); assert.equal(D.chapter, 6); });

/** The yard, from the door to the next place, which is his workshop. moves(): when she does not hold still */
const yard = async moves => { if (D.place !== mill) await g.jump('mill'); fresh(7); let bar = 0, her_ = 0, black = 0, mute = 0, lands = false; const post = POSTS[5], [L, R] = ['L', 'R'].map(S => () => him.hand?.[S]); await plays(() => D.place !== mill || D.deaths, { before() { if (D.chapter === 8 && moves()) { player.hold = false; player.keys.add('KeyW'); } }, then() { if (D.chapter === 8 && [L, R].every(h => h()?.k === 1 && Math.abs(h().to.x - post.x) < .1)) bar += dt; else if (D.chapter === 8 && [L, R].every(h => h()?.to.distanceTo(player.camera.position) < .55)) her_ += dt; if (D.chapter === 8 && lands && eyes.u.black.value > .95) black += dt; lands ||= D.chapter === 8 && him.g.visible && !him.y; if (lands && D.chapter === 8 && player.may && !(shown('rule') && shown('goal'))) mute += dt; } }); return { bar, her_, black, mute, lands }; };
test('the yard: his claws on the empty bar, then on her. When the wings close goal and rule go, and moving no longer counts', async () => {
  let ruled = 0, free = 0; const r = await yard(() => { if (him.mode !== 'hug') return false; if (shown('rule') || shown('goal')) ruled += dt; else free += dt; return true; });
  assert.equal(D.deaths, 0); assert.ok(r.lands && r.mute < .1, `${r.mute.toFixed(1)} s without a goal or without the rule while it counts`); assert.ok(r.bar > 1.5, `${r.bar.toFixed(1)} s on the bar`); assert.ok(r.her_ > .7, `${r.her_.toFixed(1)} s on her shoulders`); assert.ok(free > 1.5 && ruled < .05, `the rule ${ruled.toFixed(2)} s too long`); assert.equal(D.place.id, 'work', 'and she wakes up at his table'); assert.ok(r.black > .4 && r.black < 2.6, `${r.black.toFixed(1)} s of black on the way there`);
});
test('the yard: before that it does count', async () => { let t = 0; await yard(() => him.hand && him.mode !== 'hug' && shown('rule') && (t += dt) > .5); assert.equal(D.deaths, 1); });
