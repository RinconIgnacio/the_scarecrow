// The photograph, the face of somebody who has been cheated, the twelve seconds in which he keeps his promise, and a telephone. The whole game, in plain node.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../dev/headless.mjs';

after(() => setImmediate(() => process.exit()));
const g = await boot(''); (0, eval)(readFileSync(new URL('../tools/playthrough.js', import.meta.url), 'utf8')); await g.jump('fair');
const { D, him, player, eyes, sound } = g, here = n => D.place.id === 'sender' && D.chapter === n, black = () => eyes.u.black.value, play = sound.play; let t = 0, heard = [];
sound.play = function (name, ...a) { heard.push([name.replace(/\d$/, ''), t, D.place.id + D.chapter]); return play.call(this, name, ...a); };
/** A player who knows only what is on the screen, until f says so. then() after every step. */
const plays = (f, then = () => { }, first = () => { }) => { const tick = g.tick; g.tick = dt => { first(dt); const r = tick(dt); t += dt; then(dt); return r; }; return playthrough({ limit: 200, until: f }).finally(() => { g.tick = tick; }); }, when = (name, at, n = 0) => heard.filter(([s, , p]) => s === name && p === at)[n]?.[1];

const saw = { photo: 0, cries: 0, soft: 9, wide: 9, held: 0, unruly: 0, tap: null, mist: 0, late: null, eyes: null };
before(async () => {
  g.play(4); await plays(() => D.place.id === 'home', dt => {
    const { gran, now, van } = D.place, face = gran?.meshes.skin.morphTargetInfluences;
    if (D.place.id === 'fair' && when('tray', 'fair4') && black() < .5) saw.photo += dt;
    if (here(1) && gran.shakes > .4) { saw.cries += dt; saw.soft = Math.min(saw.soft, face[1]); saw.wide = Math.min(saw.wide, face[0]); }
    if (here(3) && now.near) { saw.held += dt; if (g.goal !== 'stay' || !player.may || document.getElementById('rule').hidden) saw.unruly += dt; }
    if (here(3) && !saw.tap && when('ringtap', 'sender3')) saw.tap = { far: Math.hypot(him.x - player.x, him.z - player.z), there: him.g.visible, lamps: Math.max(...D.place.sensors.told, van.cab.bulb), lit: him.glow.value };
    if (here(4)) { if (him.g.visible) { saw.late ??= t; if (him.shine > .5) saw.eyes ??= t; } else if (black() < .5) saw.mist += dt; }
  });
});

test('nobody dies who does what the screen says, from the photograph to the last picture', () => { assert.equal(D.place.id, 'home'); assert.equal(D.deaths, 0); assert.ok(when('ringoff', 'sender4'), 'it rings in the dark shop'); });
test('the photograph comes in eight seconds', () => assert.ok(saw.photo > 5 && saw.photo < 9, `${saw.photo.toFixed(1)} s`));
test('she does not smile when she cries out', () => { assert.ok(saw.cries > 1); assert.ok(saw.soft > 2.4, `the corners of her mouth: ${saw.soft.toFixed(1)}`); assert.ok(saw.wide < -.2, `her lids: ${saw.wide.toFixed(1)}`); });
test('the rule, the goal and the key stay on as long as he can see her', () => { assert.ok(saw.held > 10, `${saw.held.toFixed(1)} s`); assert.equal(saw.unruly, 0); });
test('he comes to her window in the dark and knocks once, and then there is nothing for two seconds', () => {
  assert.ok(saw.tap, 'he knocks'); assert.ok(saw.tap.there && saw.tap.far < 1.5, `${saw.tap.far.toFixed(1)} m away`); assert.ok(saw.tap.lamps === 0 && saw.tap.lit < .1, 'no lamp, no eyes');
  const at = 'sender3', [out, tap, wings, breath, starts] = ['slipper', 'ringtap', 'wingopen', 'exhale', 'starter'].map(n => when(n, at)); assert.equal(when('ringtap', at, 1), undefined, 'one single time'); assert.ok(out < tap && tap + 2 < wings && wings < breath && breath < starts, `${[out, tap, wings, breath, starts]}`); assert.ok(wings - out > 10 && wings - out < 14, `${(wings - out).toFixed(1)} s`);
  assert.equal(heard.filter(([s, u]) => u > tap && u < wings - .01 && !['claw', 'thunder', 'heart', 'hazard'].includes(s)).length, 0, 'not a sound'); assert.ok(heard.filter(([s, u]) => s === 'claw' && u > out && u < tap).length > 6, 'his steps');
});
test('in the morning he is not there, and then he is', () => { assert.ok(saw.mist > 4, `alone for ${saw.mist.toFixed(1)} s`); assert.ok(Math.abs(saw.late - when('chime', 'sender4', 1)) < .1, 'with the second bell'); assert.ok(saw.eyes - saw.late > 1.5, 'and two seconds later his eyes'); });

for (const [name, moves] of [['while his eyes come nearer', () => him.z > -7], ['while she blinks', () => him.z > -5.55], ['when he stands at the corner of the van', () => him.z > -2.9], ['after the knock', () => when('ringtap', 'sender3') !== undefined]]) test(`whoever moves ${name} is pulled out of the window, and is back in the dark after it`, async () => {
  const dead = document.getElementById('dead'); dead.hidden = true; await g.jump('sender'); heard = []; g.play(3); let seen = 0, hid = 0, gone = false;
  await plays(() => !dead.hidden, dt => { if (D.cutting) { seen += dt; if (seen < 2 && black() > .1) hid += dt; } }, () => { if (here(3) && D.place.now.near && moves()) gone = true; if (gone) player.hold = false; });
  assert.equal(D.deaths, 1); assert.ok(seen > 2, `one sees it for ${seen.toFixed(1)} s`); assert.ok(hid < .05, `the first ${hid.toFixed(1)} s of it are black`); await plays(() => dead.hidden && here(3) && D.place.now.near); assert.equal(D.deaths, 1);
});
test('whoever breathes out when his wings open lives, and only then the van can be started', async () => {
  await g.jump('sender'); heard = []; g.play(3); let early = false; await plays(() => here(4), () => { if (g.goal === 'start' && (him.g.visible || when('exhale', 'sender3') === undefined)) early = true; }, () => { if (here(3) && when('wingopen', 'sender3') !== undefined) player.hold = false; });
  assert.equal(D.deaths, 0); assert.ok(when('exhale', 'sender3') - when('wingopen', 'sender3') < .1); assert.equal(early, false);
});
