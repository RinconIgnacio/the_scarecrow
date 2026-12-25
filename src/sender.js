import * as T from 'three';
import { D, V, around, bed, camera, clamp, cut, ear, ease, eyes, face, fade, flash, fresh, from, go, goal, hands, her, him, hint, lerp, mercy, over, player, push, say, sound, start, stop, tells, turnTo, use } from './director.js';
import { Ghost, Motes } from './ghost.js';
import { Gran, Thanks } from './gran.js';
import { mine } from './his.js';
import { clasp, dies, kill, loose } from './kill.js';
import { PI, Pile, air } from './kit.js';
import { dice } from './load.js';
import { HANG } from './map.js';
import { lot, track } from './station-map.js';
import { lamp, station } from './station.js';
import { Teo } from './teo.js';
import { cross } from './kept.js';
import { ui } from './ui.js';
import { van } from './van.js';

// The filling station once more. Nobody has ever come back here. He gets out, and now everybody holds still: the two in the van, and the old woman who has been sending him boxes for thirty years.
const { hypot, sin, cos, atan2 } = Math, EYES = 2.16, SLOW = 1.5, STEP = 2.35; // how high he looks from and how fast he walks, see his.js
/** Where the van stops, where she stands under her lamp, her door, where he stands at the side window and where his face is then, the back of the van. */
const STOP = [1.7, 0], SHE = [1.2, -7.5], DOOR = [3.45, -9.62], SIDE = [.02, -1.3], PANE = V(.60, 1.63, -1.30), REAR = [1.7, 1.2, 2.7], GLARE = [.92, 1.55, -1.15]; // where the light on his face comes from: any lower and the window sill burns
const IN = [[42, 25.4], [28, 25.2], [14, 24.7], [6.4, 21.4], [2.7, 15.6], [1.7, 8.5], STOP], OUT = [STOP, [1.9, -2.6], [3.7, -5.3], [7.2, -5.2], [9.6, -1.6], [9.7, 4.5], [8.8, 11]];
const GRAVES = [[8.3, 21.3, .2], [10.1, 20.9, .1]], MORNING = [8.9, 21.2, .12], LEFT = [3.6, 8.8], GAP = [2.0, 8.8]; // under the sign: x, z, which way they look. LEFT: where he stands behind the last words, GAP: where he stands all at once before
/** near: he would see it if she moved. dark: he walks where no lamp sees him. engine: it runs. gone: he is, and the crickets know it first. rise: how high he is above the ground */
const now = {}, sensors = station.sensors, at = [0, 1.4, 0], P = V(), roll = dice(31);
let world, gran, thanks, teo, prey, motes, stakes, gold;
const also = w => start(function* () { yield w; }()), her_ = () => P.set(player.x, camera.position.y, player.z), eyesTo = (yaw, s, pitch = 0) => over(s, (k, dt) => { player.yaw += around(yaw - player.yaw) * (1 - Math.exp(-3.4 * dt * sin(k * PI))); player.pitch += (pitch - player.pitch) * (1 - Math.exp(-2.4 * dt)); });

function stage(n) {
  sight(false); station.stage(2); D.chapter = n; Object.assign(D, { taught: true, dread: .35 }); Object.assign(now, { near: false, dark: false, engine: 0, hugs: false, gone: false, rise: 0 }); station.woman.g.visible = false; station.picture.visible = true; world.dawn = 0; world.window(n ? .22 : .55); ui.rule(n < 4); thanks.g.visible = stakes.visible = her.body.visible = false; thanks.wind = 0;
  const line = track(IN); van.sit(world.scene, ...(n ? [...STOP, PI] : line.at(0)), 1.4); player.may = n < 2 || n === 3; Object.assign(van.cab, { coats: n > 1 ? 1 : 2, wakes: +(n > 0), eyes: n ? .5 : 0, turns: 0, holds: 0, belt: 0, /* he has opened it on the road */ dash: n ? 0 : 1, leans: 0, bulb: 1 }); van.beside(); Object.assign(teo, { fear: .8, shakes: .3, hand: null, torch: 0, box: false }); teo.look(null); if (n) teo.be('stiff', 9, true);
  him.b.Index3_R.add(gold); gold.visible = n > 1; const [x, z] = n ? SHE : DOOR; gran.g.visible = n < 4; gran.steps(0); gran.runs(0); gran.caught(+(n > 2)); gran.g.position.set(x, world.high(x, z), z); gran.g.rotation.y = n ? 0 : -.18; Object.assign(gran, { wave: +(n === 1), busy: 1, still: false, sink: 0, shakes: 0 }); if (n === 2) { gran.update(.4); gran.update(.4); gran.still = gran.frozen = true; /* as she is, with her hands down */ }
}

// ---------- the place itself -------------------------------------------------------------------------------------------------------------------------
/** She comes in slippers. */
const shuffles = (x, z, v = .62) => { const g = gran.g, x0 = g.position.x, z0 = g.position.z, d = hypot(x - x0, z - z0), yaw = atan2(x - x0, z - z0); let m = 0, beat = 0; return dt => { const off = around(yaw - g.rotation.y); g.rotation.y += clamp(off, -2 * dt, 2 * dt); if (Math.abs(off) > .4) return false; m = Math.min(d, m + v * dt); puts(lerp(x0, x, m / d), lerp(z0, z, m / d)); gran.steps(m); if (m > beat) { beat += .27; ear('step', { at: [g.position.x, .1, g.position.z], vol: .5, rate: .8, near: 4 }); } if (m < d) return false; gran.steps(0); return true; }; };
/** And this is how fast she can run. */
const flees = (x, z, v = 1.75) => { const g = gran.g, x0 = g.position.x, z0 = g.position.z, d = hypot(x - x0, z - z0); let m = 0; gran.runs(0); return dt => { m = Math.min(d, m + v * dt); puts(lerp(x0, x, m / d), lerp(z0, z, m / d)); gran.runs(m); return m >= d; }; };
const puts = (x, z) => gran.g.position.set(x, world.high(x, z), z), who = [];
function tick(dt) {
  const g = gran.g.position, walks = him.g.visible && him.speed > .3; if (him.g.visible && !D.cutting) him.y = world.high(him.x, him.z) + now.rise; if (D.his) player.eye = EYES + world.high(player.x, player.z); if (D.chapter === 1 || D.chapter === 3) player.air = Math.max(player.air, .16); // whoever does what the screen says must not choke on it
  who.length = 0; if (van.seated) who.push([van.x, van.z, +(van.speed > .3)]); if (walks && !now.dark && !D.his) who.push([him.x, him.z, 1]); if (gran.g.visible && !gran.still && D.chapter < 2) who.push([g.x, g.z, 1]); for (const [i, on] of sensors.step(dt, who)) lamp(i, on);
  if (now.hugs && !D.cutting) { const s = sin(him.yaw), c = cos(him.yaw), k = him.hand; k.L.to.set(g.x + c * .21 + s * .16, g.y + .98, g.z - s * .21 + c * .16); k.R.to.set(g.x - c * .21 + s * .16, g.y + .86, g.z + s * .21 + c * .16); }
  if (D.his) for (let n = 34 * dt; n > 0; n--) if (roll() < n) { const a = player.yaw + (roll() - .5) * 2.4, r = 1.2 + 9 * roll(); motes.puff(player.x - sin(a) * r, .04 + 1.5 * roll() ** 3, player.z - cos(a) * r, 1.5, .05, .5, .12, 1, .3); } // the wind over the tar: the only thing out here that never holds still
  gran.update(dt); if (thanks.g.visible) thanks.update(dt); if (teo.g.visible) teo.update(dt);
}
/** What he sees: nothing, until it moves. */
function sight(on) { mine().show(on); prey.show(on); him.b.Neck2.scale.setScalar(on ? .001 : 1); motes.o.visible = on; world.dome.visible = !on; air.uBone.value = +on; D.his = on; eyes.u.his.value = +on; world.gloom = on ? -.5 : .5; world.flame = +!on; }

// ---------- 0. Nobody has ever come back ------------------------------------------------------------------------------------------------------------------
const rides = (line, m) => dt => { const [x, z, yaw] = line.at(m), turn = around(yaw - van.yaw) / Math.max(dt, 1e-3); van.at(x, z, yaw); van.cab.wheel += (clamp(-turn * 1.1, -1, 1) - van.cab.wheel) * (1 - Math.exp(-8 * dt)); van.cab.sway = [-turn * van.speed * .07, van.speed * .006 * sin(D.time * 7)]; };
function* arrives() {
  const line = track(IN); let m = 0; van.speed = 9; now.engine = 1; world.van(1); start(function* () { yield fade(0, 1.2); }()); goal('back'); gran.look(camera.position);
  start(function* () { yield () => line.length - m < 17; gran.wave = 1; yield 1.2; say('sosoon'); }());
  yield dt => { const rest = line.length - m; van.speed = Math.min(9, Math.sqrt(3.8 * Math.max(0, rest)) + .2); m += van.speed * dt; rides(line, m)(dt); world.van(clamp(rest / 17, .15, 1)); /* or they burn the face out of her */ return rest < .04; }; van.speed = 0; player.jolt = .25; yield .9; now.engine = 0; world.van(0); van.cab.dash = 0; ear('relayoff', { vol: .5 }); ear('cooling', { vol: .6 });
  yield .7; also(over(.5, k => { gran.wave = 1 - k; })); yield .4; start(function* () { yield 1.5; ear('knuckle', { at: REAR, vol: .9, near: 3 }); D.fearGoal = .45; yield over(1.6, k => { van.cab.wakes = ease(k); }); yield .5; ear('coat', { at: REAR, vol: .5, near: 3 }); yield over(1.2, k => { van.cab.eyes = .5 * ease(k); }); }()); /* in the mirror somebody lifts his head */ yield shuffles(...SHE); const g = gran.g; yield dt => { g.rotation.y += clamp(around(-g.rotation.y), -1.6 * dt, 1.6 * dt); return Math.abs(around(g.rotation.y)) < .03; }; yield over(.8, k => { gran.wave = ease(k); }); yield .5; yield* stands();
}

// ---------- 1. Whoever moves first ----------------------------------------------------------------------------------------------------------------------------
/** While he can see them nothing in the van may move. */
function* watched() { let bad = 0; yield dt => { bad = now.near && (!player.still || player.moves > .65) ? bad + dt : Math.max(0, bad - dt); return bad > .32 + mercy() * .12; }; cut(lost(player.gasp ? 'air' : 'sits')); }
function* stands() {
  D.chapter = 1; const cab = van.cab; if (fresh(1)) { goal('first'); start(function* () { yield fade(0, .7); }()); yield .8; } gran.look(camera.position); world.window(.22); D.fearGoal = .6;
  // Behind them the doors open by themselves, and the van comes up on its springs
  also(eyesTo(-.24, .9, .16)); start(push(24, 1.2)); ear('rear', { at: REAR, vol: 1.1, near: 4 }); player.jolt = .3; teo.be('stiff', 7); teo.shakes = 0; also(over(1, k => { cab.sway = [.30 * sin(k * 9) * k, 0]; })); yield 1.05; ear('springs1', { at: REAR, vol: 1, near: 4 }); player.jolt = .5; also(over(2.4, k => { cab.sway = [.34 * sin(k * 15) * (1 - k), 0]; })); yield .3;
  // The lamp back there goes out for a blink. Then there is one coat
  ear('tik', { at: REAR, vol: 1, near: 4 }); cab.bulb = 0; yield .28; cab.coats = 1; cab.bulb = .5; yield .06; cab.bulb = 0; yield .08; cab.bulb = 1; D.fear = .8; yield 1.25; ear('chime', { at: REAR, vol: 1, near: 5 }); goal('first'); tells('far', .6); also(over(.8, k => { D.zoom = 24 * (1 - ease(k)); })); yield .7; const eye = start(watched());
  // Past the side window. He does not even look in
  him.show().at(SIDE[0] + .02, 3.4, PI).be('stalk', 5, true); him.target = null; him.shine = .7; D.fearGoal = 1; ear('claw', { at: [him.x, .1, him.z], vol: 1, near: 4 }); also(eyesTo(1.3, 2)); start(function* () { yield () => him.z < 1.9; now.near = true; ear('scrape', { at: [.65, 1.2, 0], vol: .8, near: 3 }); }()); yield go(SIDE[0], -1.9, 1.12, .1, true); gran.still = true; ear('chime', { at: [him.x, 1.2, him.z], vol: .9, near: 5 }); gran.look(null);
  also(eyesTo(.12, 2.6)); yield go(.12, -4.6, 1.2, .3, true); now.near = false; sensors.told[0] = 0; /* or it shines on the papers over her head while he bends down to somebody else */ yield go(.30, -7.32, 1.2, .06, true); yield face(...SHE, 4);
  // He knows her. He has never seen her this close
  him.be('lean', 4); him.target = V(SHE[0], 1.45, SHE[1] + .1); him.face = { to: V(SHE[0] - .30, 1.46, SHE[1] + .10), k: 1.4 }; start(push(20, 2)); ear('sniff', { at: [SHE[0], 1.5, SHE[1]], vol: 1, near: 5 }); D.fearGoal = .5; yield 1.5; him.want({ cock: 20 }, 3); ear('sniff', { at: [SHE[0], 1.5, SHE[1]], vol: 1, near: 5 }); yield () => !sensors.lit(1);
  // Dark. A bell, claws on tar, and then her own lamp
  now.dark = true; him.shine = 0; world.window(0); tells('far', .6); D.fearGoal = 1; also(over(1, k => { D.zoom = 20 * (1 - ease(k)); })); also(eyesTo(1.32, 1.8)); yield .5; him.show(false); for (const [k, s] of [[.25, .7], [.5, .6], [.75, .6], [1, .5]]) { const x = lerp(SHE[0], SIDE[0], k), z = lerp(SHE[1], SIDE[1], k); ear('claw', { at: [x, .1, z], vol: .7 + .4 * k, near: 4 }); if (k === .5 || k === 1) ear('chime', { at: [x, 1.2, z], vol: .9, near: 5 }); yield s; }
  him.show().at(...SIDE, PI / 2).be('lean', 9, true); him.y = world.high(...SIDE); him.face = { to: PANE.clone(), k: 3 }; him.target = camera.position; him.shine = 1; him.want({ watch: 1, cock: -14 }, 9); now.near = true; yield .5; sensors.told[0] = 1; D.fear = 1; D.glow = .6; world.face.position.set(...GLARE); ear('hiss', { at: PANE, vol: 1, near: 2 }); yield 1.4; him.want({ cock: 12, jaw: .16 }, 3); ear('sniff', { at: PANE, vol: 1.1, near: 2 }); yield 1.7; ear('rasp', { at: PANE, vol: .8, near: 2 }); yield .6;
  // Gold on glass, the way it used to knock on the arm of a chair
  sensors.told[0] = 0; D.glow = 0; also(eyesTo(1.21, 1, -.06)); start(push(33, 3.4)); yield 1.1; const tap = V(.40, 1.40, -1.63), out = V(.26, 1.44, -1.74); him.hand = { R: { to: tap, turn: him.palm(new T.Quaternion(), 'R', V(.34, .93, 0).normalize(), V(1, -.3, 0).normalize()), k: 1 } }; gold.visible = true; world.face.distance = .6; world.face.position.set(.78, 1.66, -1.58); D.glow = .30;
  for (const s of [.32, .32, .9]) { yield over(.07, k => { tap.x = .40 + .035 * k; }); ear('ringtap', { at: PANE, vol: 1.4, near: 2 }); yield over(s, k => { tap.x = .435 - .035 * Math.min(1, k * 4); }); }
  // He shows it to her. And then one of them cannot hold it any longer. It is not the one in the van
  him.want({ cock: 0, jaw: 0 }, 4); const from_ = tap.clone(); also(over(.9, k => { tap.lerpVectors(from_, out, ease(k)); })); yield .5; also(eyesTo(.06, 1.1, -.01)); yield .5; D.glow = 0; him.target = V(SHE[0], 1.5, SHE[1]); ear('knuckle', { at: PANE, vol: 1.2, near: 3 }); also(over(2, k => { D.zoom = lerp(33, 27, ease(k)); })); yield .6;
  him.face = null; him.at(.32, -2.12, PI / 2); him.y = world.high(him.x, him.z); him.hand.R.turn = him.palm(new T.Quaternion(), 'R', V(.22, .84, -.5).normalize(), V(.7, .1, .7).normalize()); world.face.distance = 1; world.face.position.set(1.16, 1.80, -2.22); D.glow = .70; also(over(.8, k => { tap.set(lerp(.3, .93, ease(k)), lerp(1.25, 1.53, ease(k)), -2.58); })); yield .5;
  say('brothers'); yield 2; ear('cloth', { at: [SHE[0], 1.4, SHE[1]], vol: .9, near: 6 }); gran.still = false; gran.wave = 0; gran.look(tap); gran.shakes = .5; say('younever'); yield .05; sensors.told[1] = 1; /* her own lamp tells on her */ yield .25; him.want({ cock: 26 }, 9); ear('creak', { at: PANE, vol: 1.3, near: 3 }); also(eyesTo(.01, 1.2, -.03)); also(over(1.5, k => { D.zoom = lerp(27, 43, ease(k)); })); yield 1.5; now.near = false; stop(eye); goal(null); hint(null); him.shine = .2; D.fearGoal = .3; yield .3; sensors.told[1] = 0; yield .25; world.face.distance = 4; eyes.u.black.value = 1; yield .5; yield* eats();
}
/** Something in the van moved. The lamp over them has seen it, and so has he. */
function* lost(why) {
  if (now.hugs) { const g = gran.g.position, y = g.y; now.hugs = false; also(over(.25, k => { g.y = lerp(y, world.high(g.x, g.z), k * k); })); } eyes.u.black.value = 0; /* she may have blinked */ sound.hush(1, .05); hint(null); goal(null); hands(false); sensors.told.fill(0); sensors.told[0] = 1; him.hand = him.face = null; now.near = false; now.dark = true; D.zoom = 0; him.target = camera.position; him.shine = 1; if (from(him.x, him.z) > 1.7 || him.x > .5) { him.show().be('crawl', 9); ear('shriek', { at: [him.x, 1.8, him.z], vol: 1.1, near: 6 }); D.fear = 1; also(eyesTo(player.yawTo(him.x, him.z), .5)); yield go(...SIDE, 12, .15, true); } kill(pulls, why); yield () => false;
}

// ---------- 2. Out of his eyes ------------------------------------------------------------------------------------------------------------------------------------
function* eats() {
  D.chapter = 2; stage(2); hint(null); van.out(); world.window(0); sensors.told.fill(0); gran.shakes = 1; player.put(...SIDE, atan2(SIDE[0] - SHE[0], SIDE[1] - SHE[1])); player.map = map; Object.assign(player, { eye: EYES, pace: SLOW, may: false, pitch: -.12, air: 1 }); sight(true); prey.fresh = true; D.zoom = -7; D.fear = D.fearGoal = 0; D.dread = .1; him.show().at(player.x, player.z, player.facing).be('seek', 5, true); him.target = null;
  const g = gran.g.position, keeps = start(function* () { yield () => { const s = sin(player.facing), c = cos(player.facing); him.x = player.x - s * .2; him.z = player.z - c * .2; him.yaw = player.facing; at[0] = g.x; at[2] = g.z; return false; }; }());
  goal('catch'); start(function* () { yield fade(0, 1.4); }()); start(function* () { yield over(2, k => { player.pace = lerp(SLOW, STEP, k); }); }()); yield .8; hint('walk', 4); ear('chime', { vol: .8 });
  // Five sparks, and her breath. Nobody holds still for ever
  let puff = .6, idle = 0, done = false, runs = null, flight = null, late = 0; const breath = dt => { if ((puff -= dt) > 0) return; puff = runs ? .5 : 1.5; const f = gran.face ?? 0; ear('gasp', { at: [g.x, 1.4, g.z], vol: .5, rate: 1.15, near: 5 }); motes.puff(g.x + sin(f) * .18, 1.42, g.z + cos(f) * .18, sin(f) * .5, .1, cos(f) * .5, .03, 14, .16); };
  const grabs = start(function* () { yield* use('her', at, .3, 1.95); done = true; }()); start(function* () { yield dt => { breath(dt); return done; }; }());
  yield dt => {
    const d = from(g.x, g.z), away = !player.keys.size && !player.stick.x && !player.stick.y && !player.use; idle = away ? idle + dt : 0; if (idle > 5 && d > 1.1) { const a = atan2(g.x - player.x, g.z - player.z); player.x += sin(a) * 1.9 * dt; player.z += cos(a) * 1.9 * dt; player.yaw += around(a + PI - player.yaw) * (1 - Math.exp(-3 * dt)); } late = d < 1.5 && idle > 5 ? late + dt : 0; // whoever has let go of the keys is carried by his own feet
    if (!runs && d < 3.4) { gran.shakes = 0; gran.still = false; gran.wave = 0; runs = flees(...DOOR); ear('gasp', { at: [g.x, 1.4, g.z], vol: 1.2, rate: 1.1, near: 6 }); ear('runs', { at: [g.x, .1, g.z], vol: 1.3, near: 5 }); hint(null); flight = start(function* () { yield dt => { if (Math.random() < 50 * dt) motes.puff(g.x, .1, g.z, 0, .2, 0, .15, 3, .6); return runs(dt); }; gran.runs(0); gran.shakes = 1; ear('knob', { at: [DOOR[0], 1, DOOR[1]], vol: 1.2, near: 4 }); ear('doorjam', { at: [DOOR[0], 1, DOOR[1]], vol: 1, near: 4 }); }()); }
    return done || late > 1.2; };
  done = true; stop(grabs); stop(keeps); if (flight) stop(flight); /* he may have her before she is at the door */ D.focus = null; yield* takes();
}
/** Two hands, and it is bright. */
function* takes() {
  const g = gran.g.position, x = g.x, z = g.z, a = atan2(player.x - x, player.z - z), px = x + sin(a) * .92, pz = z + cos(a) * .92, s = sin(a), c = cos(a), x0 = player.x, z0 = player.z, L = V(), R = V(), hold = k => { L.set(x + c * .17 * k, g.y + 1.18, z - s * .17 * k); R.set(x - c * .17 * k, g.y + 1.18, z + s * .17 * k); }; goal(null); hint(null); hands(false); hold(1.7); ear('coat', { vol: 1 }); ear('gasp', { at: [x, 1.4, z], vol: 1.4, rate: 1.1 });
  him.act('take', 14); him.hand = { L: { k: 0, to: L, turn: him.palm(new T.Quaternion(), 'L', V(-s, .3, -c).normalize(), V(-c, 0, s)) }, R: { k: 0, to: R, turn: him.palm(new T.Quaternion(), 'R', V(-s, .3, -c).normalize(), V(c, 0, -s)) } }; also(over(.3, k => { gran.caught(ease(k)); })); const y0 = player.yaw, turn = around(a - y0); yield over(.28, k => { k = ease(k); player.x = lerp(x0, px, k); player.z = lerp(z0, pz, k); player.yaw = y0 + turn * k; player.pitch = lerp(player.pitch, -.62, k); him.x = player.x + s * .2; him.z = player.z + c * .2; him.yaw = a + PI; him.hand.L.k = him.hand.R.k = k; hold(1.7 - .7 * k); }); player.shake = 1.3; ear('rustle', { at: [x, 1.3, z], vol: 1.2 });
  yield over(.6, (k, dt) => { prey.wild.value = k * k * 2.4; hold(1 - .15 * k); motes.puff(x, 1.2, z, 0, .3, 0, .3, 60 * dt, 1.2); }); ear('drop', { vol: 1, over: true }); yield over(.26, k => { eyes.u.white.value = k * k * ui.set.flashes; prey.wild.value = 3 + 5 * k; }); yield .1; eyes.u.black.value = 1; eyes.u.white.value = 0; prey.wild.value = 0; sound.hush(.05, .06); yield .8; sound.hush(1, .5); yield* holds();
}

// ---------- 3. It is quiet --------------------------------------------------------------------------------------------------------------------------------------------
function* holds() {
  D.chapter = 3; stage(3); eyes.u.black.value = 1; world.window(0); goal('stay'); const eye = start(watched()), [x, z] = SHE, a = .12; /* under her own lamp, and he stands behind her */ him.show().at(x - sin(a) * .40, z - cos(a) * .40, a).be('hug', 9, true); him.target = null; him.shine = 0; him.hand = { L: { to: V(), k: 1 }, R: { to: V(), k: 1 } }; now.hugs = true; him.want({ wrap: 1, fold: 0 }, 2); player.yaw = -.18; player.yawRange = 1.2;
  // He holds her until nothing on her moves any more. That is all he ever wanted from anybody
  yield .4; sensors.told[1] = 1; const low = gran.g.position.y; also(over(4, k => { gran.shakes = .8 * (1 - k); gran.g.position.y = low + .34 * ease(Math.min(1, k * 1.5)); })); /* and her slippers leave the ground */ start(push(38, 3.5)); also(eyesTo(.016, 4)); yield fade(0, .12); ear('wing', { at: [x, 1.5, z], vol: .9, near: 6 }); yield 2.2; ear('rustle', { at: [x, 1.3, z], vol: .8, near: 6 }); yield 1.2; him.target = camera.position; him.want({ watch: 1, nod: 0, cock: 14 }, 5); him.shine = 1; ear('knuckle', { at: [x, 1.9, z], vol: 1, near: 6 }); D.fear = .8; hint('still', 99); tells('still', 1); /* over her head he looks at the two in the van, and until now nothing was written across them */ yield 1.5 + .3 * mercy(); now.near = true; yield .4; yield* dark();
  // Two people breathe out
  stop(eye); goal(null); hint(null); ui.rule(false); D.taught = player.may = false; now.gone = true; teo.be('sit', 3); teo.fear = .4; also(eyesTo(-.15, 1.6)); yield .7; ear('manbreath', { vol: .8 }); teo.look(her_()); yield 1.2; goal('start'); yield* use('start', place.spot.start, .3, 9, k => her.reach(V(...place.spot.start), Math.min(1, k * 2.4))); her.reach(null, 0); goal(null); ear('starter', { vol: 1 }); yield 1.15; now.engine = 1; van.cab.dash = 1; world.van(1); player.jolt = .3; yield .3; teo.look(her_()); also(eyesTo(-1.0, 1.1, -.02)); yield 1.7;
  // One coat
  const line = track(OUT); let m = 0; also(eyesTo(-.24, 1.6, .16)); start(push(26, 2.4)); start(function* () { yield 1.7; say('home'); }()); yield dt => { van.speed = Math.min(van.speed + 2.2 * dt, 5.5); m += van.speed * dt; rides(line, m)(dt); return m > line.length - 13; }; yield fade(1, 1); yield* morning();
}

/** The promise is kept: what does not move is not there. He comes all the same, round to her own window, and most of it is only sound. */
function* dark() {
  const cab = van.cab, side = V(.70, 1.62, -1.20) /* a hand's breadth from her ear */, bell = start(function* () { for (; ;) { yield 1.7; ear('chime', { at: [him.x, 1.2, him.z], vol: .9, near: 5 }); } }()), breath = (v, rate) => ear('manbreath', { at: [2.1, 1.5, -1.1], vol: v, rate, near: 1 });
  // Every lamp goes out but two, and those two come nearer. She blinks, and they are gone
  sensors.told[1] = cab.bulb = 0; now.dark = true; D.fearGoal = .55; yield .35; now.hugs = gran.g.visible = false; ear('slipper', { at: [SHE[0], .1, SHE[1]], vol: 1.3, near: 5 }); /* that is the last one hears of her */ him.hand = null; him.be('stalk', 4); him.want({ watch: 1 }, 5); also(eyesTo(.07, 2.6)); breath(.5, 1.25); yield go(.95, -5.4, 1, .1, true);
  yield fade(1, .07); him.shine = him.glow.value = 0; him.target = null; D.zoom = 0; yield .16; also(fade(0, .16)); start(function* () { yield .5; breath(.45, 1.3); yield 1.7; ear('mangasp', { at: [2.1, 1.5, -1.1], vol: .3, near: 1 }); /* and from here on he holds it as well */ }()); yield go(.2, -2.7, .95, .1, true); yield .6;
  // Past the corner of the van, along her door
  yield go(...SIDE, .9, .06, true); stop(bell); sound.hush(.03, .5); him.be('lean', 2); also(face(player.x, player.z, 2.5)); const R = him.hand = { R: { to: V(.435, 1.40, -1.63), turn: him.palm(new T.Quaternion(), 'R', V(.34, .93, 0).normalize(), V(1, -.3, 0).normalize()), k: 0 } }; also(over(.9, k => { R.R.k = ease(k); })); yield 1.1; ear('ringtap', { at: side, vol: 1.6, near: 1.4, over: true }); yield .4; also(eyesTo(1.0, 1.4)); /* and then he lays the whole hand on the glass */ him.want({ cR: -.05, sR: .9 }, 5); { const { to, turn } = R.R, a = to.clone(), b = V(.54, 1.42, -1.74), q = turn.clone(), flat = him.palm(new T.Quaternion(), 'R', V(.10, .97, .16).normalize(), V(1, -.1, 0).normalize()); also(over(.7, k => { to.lerpVectors(a, b, ease(k)); turn.slerpQuaternions(q, flat, ease(k)); })); } yield 1; flash(.3, 5); yield 1.1;
  // Nothing in there has moved
  sound.hush(1, .05); also(over(.16, k => { R.R.k = 1 - k; })); him.want({ wide: 1, fold: 0 }, 9); ear('wingopen', { at: side, vol: 1.1, near: 2 }); yield .3; now.near = false; player.jolt = .5; ear('springs1', { at: REAR, vol: 1, near: 4 }); also(over(2.4, k => { cab.sway = [.34 * sin(k * 15) * (1 - k), 0]; player.roll = .035 * sin(k * 15) * (1 - k); })); yield over(.2, k => { now.rise = 2.8 * k * k; }); him.show(false); him.hand = null; now.rise = 0; D.fear = D.fearGoal = 0; for (const p of [[1.2, 3, -.6], [2.6, 4.2, 1.5], [6, 7, 6]]) { ear('wing', { at: p, vol: 1, near: 3 }); yield .42; } ear('tik', { at: REAR, vol: .7, near: 4 }); cab.bulb = 1;
}

// ---------- 4. Good morning -------------------------------------------------------------------------------------------------------------------------------------------------
function* morning() {
  D.chapter = 4; stage(4); van.out(); teo.g.visible = false; now.engine = 0; world.van(0); world.vanAt(90, 26, PI / 2); eyes.u.black.value = 1; sensors.told.fill(0); world.window(0); world.dawn = 1; D.showHer = { x: 0, z: 0, yaw: 0 }; /* nobody's arms in this picture */ D.dread = 0; D.fear = D.fearGoal = 0; D.taught = false; hands(false); const [x, z, yaw] = MORNING; thanks.g.visible = true; thanks.g.position.set(x, world.high(x, z), z); thanks.g.rotation.y = yaw;
  const p = V(x + 1.5, 1.35, z + 4.6), q = V(x + .5, 1.42, z + 2.5); player.x = p.x; player.z = p.z; player.cine = { pos: p.clone(), look: V(x + .28, 1.3, z), fov: 40 }; also(over(12, k => { player.cine.pos.lerpVectors(p, q, ease(k)); })); him.show(false); him.shine = 0; yield 1; yield fade(0, 2.4); yield 1.8;
  // The wind gets up, and she waves
  now.wind = 1; ear('gale', { vol: .5 }); also(over(1.8, k => { thanks.wind = ease(k); })); yield 1.1; ear('chime', { at: [x, 1.6, z], vol: 1, near: 5 }); yield 1.5; ear('chime', { at: [x, 1.6, z], vol: .8, near: 5 }); /* and whoever looks away from her hand now is not alone with her */ him.show().at(...GAP, atan2(q.x - GAP[0], q.z - GAP[1])).be('stand', 5, true); him.target = q; yield 1.9; him.shine = 1; ear('knuckle', { vol: .8 }); yield .55; ear('drop', { vol: .9 }); yield fade(1, .12); now.wind = 0; yield 1.2;
  ui.card(true); yield 3.6; ui.card(false); D.state = 'end'; ui.menu('end', { seconds: D.played, deaths: D.deaths }); document.exitPointerLock?.();
  // She goes on waving beside the last words, and in the mist behind her stands who put her there
  player.cine = { pos: q, look: V(x - .8, 1.3, z), fov: 40 }; now.wind = .4; thanks.wind = .7; him.show().at(...LEFT, atan2(q.x - LEFT[0], q.z - LEFT[1])).be('stand', 5, true); him.target = q; him.shine = 1; yield fade(0, 3); yield () => false;
}

// ---------- what he does to her here ----------------------------------------------------------------------------------------------------------------------------------------------
/** And Teo on the post beside hers, his arms along the bar and his chin on his chest. */
function hangs(x, z, yaw) { const y = world.high(x, z), s = sin(yaw), c = cos(yaw), bows = { nod: 34, crane: 20, cock: 13 }; teo.at(x, z, yaw, y + HANG.lift); Object.assign(teo.goal, bows); Object.assign(teo.now, bows); teo.hand = { L: { to: V(x + c * .72, y + HANG.bar - .05, z - s * .72), k: 1 }, R: { to: V(x - c * .72, y + HANG.bar - .05, z + s * .72), k: 1 } }; }
/** In through the side window, and out again with her head in his hands. */
function* pulls() {
  const h = loose(64), to = PANE.clone(), y = world.high(...SIDE); him.show().at(...SIDE, PI / 2); him.y = y; him.hand = null; him.target = camera.position; him.shine = 1; him.face = { to, k: 5 }; him.act('smash', 14); world.face.position.set(1.0, 1.60, -1.12); world.face.intensity = .7; sensors.told[0] = 1; ear('hiss', { at: him.where('head'), vol: 1 }); yield over(.43, (_, dt) => h.look(him.where('head'), 11, dt));
  ear('smash', { at: PANE, vol: 1.2, near: 3, over: true }); ear('shriek', { at: him.where('head'), vol: 1 }); eyes.u.red.value = .45 * ui.set.flashes; flash(1, .3); her.seat = null; her.act('push'); to.x = .84; him.face.k = 9; const x0 = him.x, hold = clasp(h, { at: [.178, -.085, -.185] }); yield over(.17, (k, dt) => { him.x = lerp(x0, .16, k); h.roll = .05 * sin(k * 40); h.look(him.where('head'), 20, dt); return hold(ease(k), lerp(1.8, 1, ease(k))); }); ear('gasp', { vol: 1 }); yield over(.42, (_, dt) => { h.roll = .03 * sin(D.time * 50); h.look(him.where('head'), 20, dt); return hold(1); });
  // Out she goes
  const a = h.pos.clone(), b = V(.34, 1.60, -1.62); ear('cloth', { vol: 1 }); ear('drop', { vol: .8 }); yield over(.4, (k, dt) => { const e = k * k; h.pos.lerpVectors(a, b, e); h.pos.y += sin(k * 9) * .02; h.roll = -.24 * e; him.x = lerp(.16, -.26, e); him.z = lerp(SIDE[1], -2.16, e); to.set(h.pos.x - .40, 1.66, h.pos.z - .30); h.look(him.where('head'), 16, dt); return hold(1); }); him.want({ jaw: .1, snarl: .15, cock: 22 }, 6); sound.hush(.3, .25); yield over(.6, (_, dt) => { h.look(him.where('head'), 14, dt); return hold(1); });
  ear('snap', { vol: 1.2, over: true }); eyes.u.red.value = .55 * ui.set.flashes; eyes.u.blur.value = 1; const turn = h.to({ roll: -1.7, yaw: h.yaw - .6, pitch: -.1 }, .1, k => k); yield dt => { const done = turn(dt); hold(1); return done; }; sound.hush(1, .1); her.limp = 1; her.doing = null; him.hand = him.face = null; world.face.intensity = .2; also(over(.6, k => { eyes.u.blur.value = 1 - k * .7; }));
  // She lies there and looks back at him, and he comes down to see if anything is left in there
  const [x, z, sn, cs] = [.3, -3.1, -.46, .888], x1 = him.x, z1 = him.z; him.be('stand', 5); also(face(x, z, 8)); also(over(.5, k => { him.x = lerp(x1, x + sn * 1.42, k); him.z = lerp(z1, z + cs * 1.42, k); })); yield h.falls(.16, { x, z, roll: -1.46, pitch: .16, yaw: atan2(-sn, -cs) }); ear('thud', { vol: 1.1 });
  him.be('crawl', 5).want({ up: -.52, tip: 70, bend: 20, crane: 6, jaw: .15, snarl: .3 }, 5); him.target = h.pos; him.face = { to: V(x + sn * .56, .36, z + cs * .56), k: 1.6 }; ear('creak', { vol: .7 }); world.face.position.set(x + sn * .35, .3, z + cs * .35); also(over(.6, k => { world.face.intensity = lerp(.2, .55, k); })); yield .7; him.want({ cock: 38 }, 3.4); ear('sniff', { at: [him.x, .5, him.z], vol: 1 }); yield .3; yield* dies(1.7);
}

export const map = lot(STOP);
export const place = {
  id: 'sender', needs: [Gran.needs, Thanks.needs, Teo.needs, van.needs, { tex: ['c-wood', 'c-wood_n'] }], uses: [station], map, scenes: [arrives, stands, eats, holds, morning], stage, tick, bodies: [], echo: { lot: 'yard' }, now, sensors, get van() { return van; }, get teo() { return teo; }, get gran() { return gran; }, get thanks() { return thanks; },
  kept: () => [cross(2.9, -7.9, 1.7, 0), cross(-.7, -8.1, 1.7, 0), cross(5.7, -4.2, 1.7, 0)], spot: { catch: at, get start() { return station.spot.start; } }, starts: [0, 1, 2, 3, 4].map(() => [STOP[0] - .4, STOP[1] - 1.25, 0]),
  build(assets) {
    world = this.world = station.world; van.build(assets); teo = van.mate(assets); gran = new Gran(assets); thanks = new Thanks(assets); prey = new Ghost(gran.g, 1.15); motes = new Motes(world.scene); gold = new T.Mesh(new T.TorusGeometry(.0092, .0017, 8, 28), new T.MeshStandardMaterial({ color: 0xd9a84e, metalness: .55, roughness: .28, emissive: 0x2a1b06 })); gold.position.set(-.0173, -.0463, .0045); gold.quaternion.setFromUnitVectors(V(0, 0, 1), V(-.75, -.66, .05).normalize()); gold.scale.z = 1.7; /* the old man's ring, half way down a claw */ stakes = new T.Group(); const wood = new Pile(); for (const [x, z, yaw] of GRAVES) { const s = sin(yaw), c = cos(yaw), X = x - s * .16, Z = z - c * .16; wood.box(X, 1.1, Z, .1, 2.2, .1); wood.bar([X - c * .8, HANG.bar, Z + s * .8], [X + c * .8, HANG.bar, Z - s * .8], .05); }
    const m = new T.Mesh(wood.geometry(), world.lit(new T.MeshStandardMaterial({ map: assets.tex['c-wood'], normalMap: assets.tex['c-wood_n'], color: 0x8d877c, roughness: .95 }))); m.castShadow = m.receiveShadow = true; stakes.add(m); for (const g of [gran.g, thanks.g, stakes]) { g.visible = false; world.scene.add(g); world.own.add(g); }
  },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { gold.visible = gran.g.visible = thanks.g.visible = stakes.visible = on; if (on) him.at(.1, -2, 0); else van.out(); },
  reset() { sight(false); gold.visible = false; prey.wild.value = 0; now.hugs = false; now.wind = 0; him.hand = him.face = null; her.reach(null, 0); van.out(); },
  leave() { this.reset(); him.show(false); gran.g.visible = thanks.g.visible = stakes.visible = teo.g.visible = her.body.visible = false; station.woman.g.visible = true; world.dawn = 0; world.van(0); },
  /** Two more under her sign. She waves at whoever comes next. */
  grave() {
    this.reset(); stage(1); van.out(); world.vanAt(90, 26, PI / 2); world.window(.55); world.sign(1); sensors.told.fill(0); sensors.told[1] = 1; world.lamp(1, 1); stakes.visible = true; gran.wave = 1; gran.still = false; gran.look(null); const [[x, z, yaw], [tx, tz, tyaw]] = GRAVES; world.scene.add(teo.g); teo.g.visible = true; teo.be('stiff', 5, true); teo.shakes = 0; hangs(tx, tz, tyaw); her.body.visible = true; her.stand(1); her.sack(1); her.alive(0); her.body.position.set(x, HANG.lift, z); D.showHer = { x, z, yaw }; eyes.u.sack.value = 0; him.show(false);
    const a = V(10.4, 1.32, 26.3), b = V(10.4, 1.38, 25.3); /* the old woman stands between the two of them, far away */ player.x = a.x; player.z = a.z; player.cine = { pos: a.clone(), look: V(11.25, 1.62, 20), fov: 48, lamp: { pos: V(6.4, .5, 25), to: V(9.2, 1.4, 21), k: .10 } }; also(over(14, k => { player.cine.pos.lerpVectors(a, b, ease(k)); })); start(function* () { yield 2.2; him.show().at(11.25, 19.3, -.05).be('stand', 5, true); him.shine = 0; him.target = camera.position; yield .5; ear('knuckle', { at: him.where('head'), vol: 1 }); him.shine = 1; him.want({ cock: 18 }, 4); ear('rasp', { at: him.where('head'), vol: .8 }); }());
  },
  air() { const quiet = D.chapter > 0 && D.chapter < 4 && !now.gone; bed('crickets', quiet || D.his ? 0 : .4, { fade: quiet ? .06 : 1.5 }); bed('wind', D.his ? .3 : .08 + .5 * (now.wind ?? 0)); bed('engine', now.engine * .7, { fade: .25 }); bed('driving', van.seated ? clamp(van.speed / 12, 0, 1) * .6 : 0, { fade: .3 }); bed('hisbreath', D.his ? .3 : 0, { fade: .8 }); },
  ground: station.ground, find: () => null, draw(dt) { station.draw(dt); if (D.his) { mine().update(dt, player.vx * .72, player.vz * .72); prey.update(dt); } },
};
export { place as sender };
