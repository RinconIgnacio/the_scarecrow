import * as T from 'three';
import { BAR, BELL, Blades, GLIM, HIGH, LONG, OVER, POST, Peep, RAILS, RED, TRAIN } from './crossing-map.js';
import { Crossing } from './crossing-world.js';
import { D, V, ahead, around, bed, both, camera, clamp, ear, ease, eyes, fade, flash, fresh, go, goal, hands, her, him, hint, lerp, mercy, over, player, push, renderer, say, sound, start, stop, travel, turnTo, use } from './director.js';
import { windscreen } from './glass.js';
import { kill, loose } from './kill.js';
import { makeMap } from './map.js';
import { corn } from './corn.js';
import { lantern } from './road.js';
import { ui } from './ui.js';
import { van } from './van.js';

// A level crossing at night, in the rain. She never leaves the van. He silences whatever moves out there, the bell first, and then only her wipers are left.
const { abs, atan2, floor, sin, cos, sqrt, PI } = Math, FAST = 14.5, BRAKES = 42, RIGHT = 1.05, LEFT = -3.2; // metres a second, metres to stand still in, and how far she can leave her lane
const KNOB = [.179, HIGH - .419, -.644], KEY = [.12, HIGH - .40, -.60], BLADE = [-.176, .432], TIP = .55, LIES = 101 * PI / 180; // on the dashboard, and where the wipers turn
const map = makeMap({ ROOM: { cab: { x0: -9, x1: 9, z0: -9, z1: 9, h: 2 } } });
/** What goes on here by itself. blink: the two lamps take turns. ring: the bell. cover: his hands over them. broken: the lamps he has crushed. wipes: the blades go by themselves. engine: 0 dead, 1 runs. train: how far it has come, null: none. quiet: 1 while a hand is on the bell. rain: how hard */
const now = {}, blades = new Blades(), glow = [0, 0], tip = V();
let world, glass, outside, lamps, door, speed = 0, off = 0, nose = 0, beat = 0, stroke = 0, bumps = 0, spun = 0;

function stage(n) {
  D.chapter = n; Object.assign(D, { torch: 0, storm: n < 2 ? .3 : 0, stormGoal: n < 2 ? .3 : 0, sacked: false, taught: n === 2 || n === 3, dread: [.2, .25, .6, .7, .5][n], watch: null, glow: 0 }); ui.rule(D.taught); now.signal = now.glim = 0;
  Object.assign(now, { blink: false, ring: false, cover: [0, 0], broken: [n > 1, n > 1], wipes: n < 3, engine: +(n < 2), train: null, quiet: 0, rain: 1, felt: 0, light: n < 2 ? 1 : n < 4 ? .4 : 0, drives: !n, gone: false }); glow.fill(0); beat = stroke = off = nose = spun = 0; speed = n ? 0 : FAST; bumps = 0;
  world.whole(); world.face.distance = 4; world.way = n ? 0 : LONG; world.drive(0, 1, 0); world.bar(n ? 1 : 0); world.train(null); world.glim(0); world.lights(now.light); world.red(0, 0); if (n > 1) { world.crush(0); world.crush(1); world.tear(); world.bell.visible = false; }
  him.show(false); outside.visible = false; Object.assign(blades, new Blades(mercy())); if (n === 3) { blades.k = .8; blades.on = false; } van.sit(world.scene, 0, 0, PI, 1.5); van.eyes(0, 0, PI); van.cab.wipers = blades.k; van.cab.dash = n < 2 ? 1 : .35; van.cab.coats = 1; van.cab.past = 9; world.u.uBolt.value = .5; van.speed = speed; glass.on(true, n === 3 ? .35 : .5); glass.rain = 1;
}

// ---------- the place itself -------------------------------------------------------------------------------------------------------------
/** What she steers, what blinks and rings, what wipes and what falls. */
function tick(dt) {
  if (now.drives) {
    speed = now.gone ? Math.min(speed + 2.6 * dt, 9) : world.way > BRAKES ? FAST : Math.min(speed, sqrt(Math.max(0, FAST * FAST / BRAKES * world.way))); if (!now.gone && world.way < .02 && speed) { speed = 0; world.way = 0; player.jolt = .35; van.cab.sway = [0, .3]; } world.way -= speed * dt; van.speed = speed;
    const s = van.steer(dt), k = clamp(speed / FAST, 0, 1); nose += (s * .088 + .012 * k - nose) * (1 - Math.exp(-3.2 * dt)); if (!now.gone) nose *= clamp(world.way / 30, 0, 1); off = clamp(off + speed * sin(nose) * dt, LEFT, RIGHT) * (now.gone || world.way > 30 ? 1 : Math.exp(-1.5 * dt)); if (off === RIGHT || off === LEFT) nose *= Math.exp(-9 * dt);
    van.cab.wheel = van.turn * .4; van.cab.sway = [s * .1 * k, !now.gone && world.way < BRAKES ? -.22 * k : 0]; van.eyes(0, 0, PI - nose); world.drive(off, cos(nose), -sin(nose)); if (now.gone && world.way < [-7.4, -9, -10.3, -11.9][bumps]) { bumps++; player.jolt = .7; ear('springs', { vol: .8 }); van.cab.sway = [.3 * (bumps % 2 ? 1 : -1), .2]; }
  } else if (van.seated && !player.cine) { if (player.yawAt === null) { player.yawAt = 0; player.yawRange = 1.5; } van.cab.sway = [van.cab.sway[0] * Math.exp(-4 * dt), van.cab.sway[1] * Math.exp(-4 * dt)]; }
  const far = -Math.max(0, world.way), post = V(BELL[0], BELL[1], BELL[2] + far); // where the bell hangs from here
  if (now.blink) beat += dt / .62; const lit = floor(beat) % 2; for (const i of [0, 1]) { const goal = now.blink && !now.broken[i] && lit === i ? 1 : 0; glow[i] += (goal - glow[i]) * (1 - Math.exp(-15 * dt)); world.cover(i, now.cover[i]); } world.red(...glow);
  if (now.ring && (stroke -= dt) < 0) { stroke = .37; world.strike(); ear('hammer', { at: post, vol: .9, near: 5, vary: .015 }); }
  world.quiet = now.quiet;
  if (now.wipes && blades.run(dt)) ear(blades.swing > .8 ? 'slow' : 'wiper', { at: [.1, HIGH - .2, -.8], vol: .55 * clamp(1.1 - blades.swing * .4, .4, 1) }); van.cab.wipers = blades.k; tip.set(BLADE[0] + .2 + TIP * cos(blades.k * LIES), HIGH - .25 + TIP * sin(blades.k * LIES), -.82);
  world.rain(now.rain); world.lights(now.light); world.signal(now.signal); door.uAt.value.set(GLIM[0] - off, GLIM[1], GLIM[2] - world.way); door.uBig.value = now.glim * 13; door.uNear.value = now.glim * .5; if (now.train !== null) { now.train += TRAIN.fast * dt; world.train(now.train); } glass.update(dt);
}
/** What there is to hear without anybody doing anything. */
function air() {
  bed('rainvan', van.seated && !player.cine ? .5 * now.rain + .1 : 0, { fade: .6 }); bed('rainout', player.cine ? .5 : .12); bed('engine', now.engine * (speed > 1 ? .25 : .5), { fade: .3 }); bed('driving', clamp(speed / FAST, 0, 1) * .8, { fade: .4 }); bed('radio', van.seated && now.engine ? van.cab.radio > .5 ? .1 : .22 : 0, { fade: .6 });
  bed('felt', now.felt, { at: [glass.hat.x, HIGH + .5, -1], near: 1.2, fade: .5 }); const t = now.train, near = t === null ? 0 : clamp(1 - Math.max(0, 40 - t, t - 60 - LENGTH) / 90, 0, 1), rolls = t === null ? 0 : clamp(1 - Math.max(0, 55 - t, t - 62 - LENGTH) / 26, 0, 1);
  bed('keys', near * .5, { at: [.12, HIGH - .45, -.6], near: 1, fade: .3 }); bed('shake', near * .8, { fade: .4 }); bed('wagons', rolls, { at: [clamp(60 - t, -8, 30), 1.5, TRAIN.z], near: 7, fade: .25 }); if (near && !player.cine) player.shake = Math.max(player.shake, .16 * near + .2 * rolls);
}
const LENGTH = TRAIN.count * (TRAIN.long + TRAIN.gap);
/** From her eyes through a point of the glass, k times as far. */
const beyond = (x, y, k) => V(x * k, HIGH + y * k, pane(HIGH + y) * k);

// ---------- rain, and red in it ------------------------------------------------------------------------------------------------------------
function* comes() {
  stage(0); start(function* () { yield fade(0, 2); }()); goal('mill'); yield 1.5; ear('speaker', { vol: .7 }); van.cab.radio = .8; say('order'); yield 4.6; van.cab.radio = .25;
  yield () => world.way < 84; now.ring = now.blink = true; goal('train'); yield () => world.way < 54; ear('bar', { at: [BAR.x0, 1, BAR.z - world.way], vol: 1, near: 9 }); start(function* () { yield over(2.7, k => { world.bar(k * k); }); world.nudge(1); }());
  yield () => speed < .05; yield .3; yield* rings();
}
/** Everybody has waited at one of these at night. Left: black. Right: black. And the bell stops in the middle of a stroke. */
function* rings() {
  D.chapter = 1; now.drives = false; if (fresh(1)) { stage(1); now.ring = now.blink = true; start(function* () { yield fade(0, .8); }()); } goal('train'); hint('sides', 9); let l = 0, r = 0, t = 0;
  yield dt => { t += dt; const a = around(player.yaw); l ||= +(a > .55); r ||= +(a < -.85); return l && r && t > 2.5 || t > 10; }; say('nothing'); hint(null); yield l && r ? .5 : 1;
  now.ring = false; now.quiet = 1; ear('dingoff', { at: BELL, vol: 1.1, near: 5 }); van.cab.radio = 0; D.dread = .5; const dark = Math.max(0, abs(around(player.yaw) + .52) - .5);
  yield .9 + dark * .3; player.free = false; yield turnTo(BELL[0], 2.06, BELL[2], .7 + dark * .5); player.free = true; player.yawAt = player.yaw; player.yawRange = .32; start(push(33, 2.6)); start(function* () { yield over(2.4, k => { k = ease(k); player.x = .29 * k; player.z = -.2 * k; }); }()); yield* silences();
}

// ---------- he silences it -------------------------------------------------------------------------------------------------------------------
/** From outside, a hand flat on what is north of it. */
const COVERS = S => him.palm(new T.Quaternion(), S, V(S === 'R' ? -.35 : .35, .92, -.1).normalize(), V(0, -.1, -1).normalize()), CLASPS = () => him.palm(new T.Quaternion(), 'L', V(-.15, .8, -.55).normalize(), V(-.1, -.55, -.83).normalize());
/** One of his hands goes somewhere, in s seconds, and stays there. */
const moves = (S, p, turn, s) => { const o = him.hand[S], a = o.to.clone(), q = o.turn.clone(), b = p.clone(); return over(s, k => { k = ease(k); o.to.lerpVectors(a, b, k); o.turn.slerpQuaternions(q, turn, k); }); };
/** Her head turns there: yaw, pitch, seconds. */
function* turns_(yaw, pitch, s) { const a = player.yaw, p = player.pitch, d = around(yaw - a); yield over(s, k => { k = ease(k); player.yaw = a + d * k; player.pitch = lerp(p, pitch, k); }); }
/** The next time a blade has just cleaned the glass in front of the post. */
const wiped = () => { let was = blades.k; return () => { const k = blades.k, hit = was < .93 && k >= .93; was = k; return hit; }; };
/** He stands with his back to her, a lamp on each side of his hat. Two hands for three things. */
function* silences() {
  const [px, pz] = POST, x = px - .17, z = pz + .36, bell = V(BELL[0] + .03, BELL[1] - .06, BELL[2] + .12), lamp = RED.map(([x, y, z], i) => V(x + (i ? .02 : -.02), y - .06, z + .13)), tick = () => { const n = floor(beat); return () => floor(beat) > n; };
  him.at(x, z, PI).be('stand', 5, true); him.show(false); him.shine = 0; him.calm = .7; him.face = null; him.hand = { L: { to: bell.clone(), turn: CLASPS(), k: 1 }, R: { to: V(x - .45, 1.2, z - .2), turn: COVERS('R'), k: 0 } }; him.want({ up: -.17, bend: 14 }, 30); /* low enough for the post to show between his hat and the bell */
  yield 1.1; yield wiped(); him.show(); ear('drop', { vol: .7 }); D.fear = .8; D.fearGoal = .5; let follows = true;
  // Whichever lamp is on, that is where he looks
  const turns = start(function* () { let was = -1; yield () => { const i = floor(beat) % 2; if (follows && i !== was && !now.cover[i] && !now.broken[i]) { was = i; him.target = V(RED[i][0] + (i ? .5 : -.5), 1.98, RED[i][2] + .12); him.want({ cock: i ? 12 : -12, watch: 1 }, 18); ear('creak', { at: him.where('head'), vol: .8, near: 3 }); } return false; }; }());
  const lays = function* (i, S, s) { ear('rustle', { at: him.where('tap'), vol: .8, near: 3 }); start(function* () { yield over(s, k => { now.cover[i] = ease(clamp(k * 1.6 - .6, 0, 1)); }); }()); if (!him.hand[S].k) start(function* () { yield over(s, k => { him.hand[S].k = ease(k); }); }()); yield moves(S, lamp[i], COVERS(S), s); ear('bump', { at: lamp[i], vol: .7, near: 3 }); };
  const holds = function* (s) { start(function* () { yield over(s, k => { now.cover[1] = Math.min(now.cover[1], 1 - k); }); }()); yield moves('L', bell, CLASPS(), s); now.ring = false; now.quiet = 1; ear('dingoff', { at: BELL, vol: 1, near: 5 }); }, lets = () => { now.quiet = 0; now.ring = true; stroke = 0; };
  for (let i = 0; i < 4; i++) yield tick(); yield* lays(0, 'R', .5); for (let i = 0; i < 3; i++) yield tick();
  for (const [covers, waits, back, then] of [[.4, .85, .24, 2], [.24, .4, .16, 1]]) { lets(); yield* lays(1, 'L', covers); follows = false; him.target = V(...BELL); him.want({ cock: 0, nod: -14 }, 20); ear('creak', { at: him.where('head'), vol: 1, near: 3 }); yield waits; yield* holds(back); follows = true; for (let i = 0; i < then; i++) yield tick(); }
  // He has had enough
  stop(turns); ear('hiss', { at: him.where('head'), vol: 1, near: 3 }); him.target = V(...RED[0]); him.want({ snarl: 1, jaw: .3, cock: -14 }, 14); yield .45; him.want({ cR: .9 }, 26); now.broken[0] = true; world.crush(0); ear('crush', { at: RED[0], vol: 1.1, near: 5 }); player.jolt = .5; yield .6;
  him.target = V(...RED[1]); him.want({ cock: 14, cR: .1 }, 16); start(function* () { yield over(.5, k => { him.hand.R.k = 1 - k; }); }()); lets(); yield* lays(1, 'L', .26); him.want({ cL: .9 }, 26); now.broken[1] = true; now.blink = false; world.crush(1); ear('crush', { at: RED[1], vol: 1.2, near: 5 }); player.jolt = .7; now.cover = [0, 0]; world.face.distance = 2.6; world.face.position.set(x - .75, 1.6, z + .95); D.glow = 1.7; /* both lamps are gone, and he must not go with them: a little of what her own lamps throw at the rain */ yield 1.05;
  // The rest is only to be heard: it comes off, and he holds it against himself until it is quiet
  him.target = V(...BELL); him.want({ cock: 0, jaw: 0, snarl: 0, cL: .1 }, 6); yield moves('L', bell, CLASPS(), .22); now.ring = false; now.quiet = 1; ear('dingoff', { at: BELL, vol: 1, near: 5 }); yield .3; ear('pull', { at: BELL, vol: 1, near: 5 }); yield .75; flash(.7, .5); world.tear(); world.bell.visible = false; him.hand = null; ear('chime', { at: BELL, vol: .8, near: 4 }); yield .9; ear('coat', { at: him.where('head'), vol: .8, near: 3 }); him.show(false); D.glow = 0;
  // One thing in the whole world still moves
  yield 1.2; yield wiped(); him.show().at(x - .05, z + .1, atan2(-x, -z)).be('stand', 5, true); him.target = tip; him.shine = 1; him.want({ watch: 1, cock: 8 }, 3); ear('knuckle', { at: him.where('head'), vol: 1, near: 3 }); D.fear = .8; world.face.distance = .8; world.face.position.set(x - .26, 1.9, z + .5); yield .5; D.glow = .46; yield 1.6; yield wiped(); him.show(false); D.glow = 0; yield .5; world.face.distance = 4; yield* nears();
}

// ---------- the wipers --------------------------------------------------------------------------------------------------------------------------
const STEPS = [[.95, -5.6, -.15, 'stand'], [.75, -3.7, -.2, 'stalk'], [.36, -2.6, -.12, 'hunt']];
/** The rain closes the glass, a blade opens it, and every time he is nearer. */
function* nears() {
  D.chapter = 2; const late = fresh(2); if (late) { stage(2); now.engine = 1; now.light = 1; van.cab.dash = 1; start(function* () { yield fade(0, .7); }()); } D.taught = true; ui.rule(true); goal('train'); now.broken = [true, true]; player.yawAt = 0; player.yawRange = .9; start(function* () { yield turnTo(.4, HIGH + .1, -5, 1); }()); start(function* () { const z = D.zoom, a = player.z, b = player.x; yield over(.8, k => { k = 1 - ease(k); D.zoom = z * k; player.z = a * k; player.x = b * k; }); }()); him.hand = him.face = null; D.fearGoal = .7;
  glass.rain = 1.5; now.rain = 1.6; Object.assign(blades, { swing: .55, rest: .34 }); const next = () => { const n = floor(blades.t); return () => floor(blades.t) > n; };
  if (!late) yield next(); for (const [x, z, a, pose] of STEPS) { yield next(); him.show().at(x, z, a).be(pose, 5, true); him.target = tip; him.shine = 1; ear('drop', { vol: .4 }); D.fear = Math.min(1, D.fear + .12); }
  yield next(); him.at(...LEANS).be('lean', 5, true); leans(1); const looks = start(function* () { yield dt => { follow(dt); return false; }; }()); ear('bonnet', { at: [.1, 1.2, -1.3], vol: 1.2 }); player.jolt = .9; van.cab.sway = [0, .5]; ear('springs', { vol: .7 }); yield .5;
  // The old engine has had enough as well
  ear('cough', { vol: 1 }); player.shake = .5; yield .8; now.engine = 0; ear('dead', { vol: .7 }); van.cab.radio = 0; start(function* () { yield over(1.4, k => { now.light = 1 - .6 * k; van.cab.dash = 1 - .65 * k; blades.swing = lerp(.55, 1, k); blades.rest = lerp(.34, .6, k); }); }()); glass.rain = .8; now.rain = 1; yield 1.2; say('wipers'); yield 1; stop(looks); yield* stops();
}
/** He hangs over the glass and his head goes where the blades go. */
const LEANS = [.08, -1.62, 0], gazed = V(), pane = y => -.86 + .42 * (y - 1.4); // his feet, and where the glass is at that height
function leans(k = 1) {
  him.hand = { L: { to: V(-.30, 1.80, pane(1.80) - .03), turn: him.palm(new T.Quaternion(), 'L', V(.12, .95, .25).normalize(), V(0, .1, 1).normalize()), k }, R: { to: V(.66, 1.80, pane(1.80) - .05), turn: him.palm(new T.Quaternion(), 'R', V(-.12, .95, .25).normalize(), V(0, .1, 1).normalize()), k } }; him.face = { to: V(.06, 1.61, pane(1.61) - .08), k: 3 }; him.want({ bend: 34, up: -.29, nod: -70, sL: 1, sR: 1, cL: -.1, cR: -.1, watch: 1 }, 8); D.glow = .3; follow(0);
}
const follow = dt => { const g = blades.gaze; him.face.to.x += (.06 + g * .2 - him.face.to.x) * (1 - Math.exp(-9 * dt)); him.target = gazed.set(.06 + g * .5, 1.62, -.36); under(him.face.to); him.want({ cock: -44 * g }, 9); /* his back is bent, so this is what keeps the hat level */ };
/** What lights his face: a hand below it, right behind the glass, and so short that her dashboard stays dark. */
const under = p => { world.face.distance = .42; world.face.position.set(p.x + .06, p.y - .04, p.z + .17); };
/** She turns the knob while he looks the other way. */
function* stops() {
  goal('wipers'); hint('wipe', 12); ui.rule(true); D.taught = false; let end = null, held = false; const p = V(...KNOB); start(turns_(.08, -.23, .9)); /* knob, hand and face in one picture */
  yield dt => {
    const hand = player.use, was = blades.gaze; if (hand !== held) { held = hand; if (hand) { ear('knob', { at: KNOB, vol: .6 }); hint(null); } } her.reach(p, spun = clamp(spun + (hand ? dt * 5 : -dt * 4), 0, 1)); D.focus = blades.done || hand ? blades.done : null; D.doing = 'wipers'; const e = player.heard ? 'catch' : blades.watch(dt, hand && spun > .6); follow(dt); blades.swing = 1 + .5 * blades.done;
    if (was * blades.gaze < 0) ear('creak', { at: him.where('head'), vol: .35 }); if (e === 'mark') seen(blades.marks); if (e === 'off' || e === 'catch') end = e; return !!end; };
  D.focus = null; if (end === 'catch') { her.reach(null, 0); hint(null); kill(rails, 'hand'); yield () => false; } hint(null); goal(null); ear('dead', { vol: .4 }); start(function* () { yield over(.35, k => { her.reach(p, 1 - k); }); her.reach(null, 0); }()); yield* blind();
}
/** One claw on the glass, right over her hand. */
function seen(n) {
  const x = n === 1 ? .30 : .06, y = n === 1 ? -.06 : .05; glass.star(n - 1, x, y); ear('tik', { at: [x, HIGH + y, -.8], vol: 1.2 }); ear('star', { at: [x, HIGH + y, -.8], vol: .9 }); player.jolt = .8; D.fear = 1; hint('hand', 5); him.want({ jaw: .5, snarl: 1 }, 16); const R = him.hand.R, a = R.to.clone(), b = beyond(x, y, 1.08);
  start(function* () { yield over(.09, k => { R.to.lerpVectors(a, b, k); }); yield .8; him.want({ jaw: .08, snarl: .1 }, 4); yield over(.5, k => { R.to.lerpVectors(b, a, ease(k)); }); }());
}

// ---------- he cannot see her, and she cannot see him ----------------------------------------------------------------------------------------------
/** The rain shuts the glass. Then it stops in one round place, as wide as a hat. */
function* blind() {
  D.chapter = 3; now.wipes = false; blades.on = false; if (fresh(3)) { stage(3); him.show().at(...LEANS).be('lean', 5, true); leans(); start(function* () { yield fade(0, .7); }()); } goal('looks'); D.taught = true; player.may = true; player.extra = 3; player.legs = false; player.yawAt = 0; player.yawRange = 1.1; glass.rain = .55; now.rain = 1.2; D.fearGoal = .55;
  D.glow = .14; { const f = him.face.to, z = f.z; start(function* () { yield over(.6, k => { f.z = z - .15 * ease(k); }); }()); } /* the brim of his hat must stay outside */ him.want({ cock: 24, jaw: .06, snarl: 0 }, 2); yield .4; hint('looks', 4); yield .8; him.want({ cock: -20 }, 2); yield 1.1; D.glow = 0; say('blind');
  // He looks for another way in: past her two lamps, round the van, and what light there is goes with him
  him.hand = him.face = him.target = null; him.shine = 0; him.be('stalk', 4); ear('claw', { at: [.6, 1, -1.8], vol: .8 }); now.light = .75; yield go(2.5, -1.7, 1.75, .1, true); him.show(false); start(function* () { yield over(.6, k => { now.light = lerp(.75, .28, k); }); }()); ear('chime', { at: [1.8, 1.5, -.6], vol: .7 }); yield .6; ear('springs', { vol: .8 }); van.cab.sway = [.35, 0]; player.jolt = .3; yield .5;
  start(turns_(-.44, .36, .7)); start(push(33, .9)); yield .6; ear('chime', { at: [.4, 1.4, 2.4], vol: .6 }); yield over(1.9, k => { van.cab.past = lerp(1.45, -.65, k); }); van.cab.past = 9; /* two windows in the mirror, and one after the other goes dark */
  // Along the van, past her own window
  ear('scrape', { at: [-.9, 1.5, 1.2], vol: .8 }); start(turns_(1.12, .02, .8)); start(push(0, .5)); him.show().at(-1.36, 1.5, PI).be('stalk', 5, true); him.shine = 0; const walks = z => dt => { him.z -= 1.2 * dt; him.x = -1.36 + .05 * sin(him.z * 6); return him.z < z; }; world.u.uBolt.value = -1.5; start(function* () { yield 1.05; flash(.9, 1.4); world.flash(1.7 * ui.set.flashes); yield .16; world.flash(1.4 * ui.set.flashes); }()); /* the one second in which she sees all of him, and he does not see her */ yield walks(-.2); yield* bends(); start(turns_(.1, 0, 1.3)); yield walks(-1.9); him.show(false); world.u.uBolt.value = .5; hint('breathe', 3); ear('chime', { at: [-.6, 1.4, -1.8], vol: .5 }); yield .7; ear('springs', { vol: 1 }); van.cab.sway = [-.2, .3]; player.jolt = .4; yield 1.4;
  yield* peeps(.02, .02, 8.6, .16); yield* rolls();
}
const OUT = 1.3; // his face is that many times as far away as the glass: nearer, and the brim comes through
/** He bends down to the window beside her, wipes it with his palm and looks in: the first time, so she may need a moment to find the key. Whoever moves now sees him go. And then he comes through the front. */
function* bends() {
  const near = { to: V(-.88, HIGH + .07, -.31), k: 0 }, flat = him.palm(new T.Quaternion(), 'L', V(.1, .95, -.25).normalize(), V(1, .1, 0).normalize()), palm = { to: V(-.47, HIGH + .05, -.22), turn: flat, k: 0 }, { stroke, wide } = glass, side = PI / 2;
  him.face = near; him.be('lean', 4); him.target = camera.position; him.hand = { L: palm }; ear('creak', { at: him.where('head'), vol: .8 }); yield over(.75, k => { near.k = 3 * ease(k); palm.k = ease(clamp(k * 1.5 - .5, 0, 1)); him.yaw = lerp(PI, side, ease(k)); him.z = lerp(-.2, near.to.z, k); }); ear('bump', { at: palm.to, vol: .9, near: 2 }); player.jolt = .3; hint('still', 6); world.face.distance = .42; world.face.position.set(-.30, palm.to.y - .03, palm.to.z + .07); D.glow = world.face.intensity = .13; /* first only the hand */ yield .5;
  ear('wiper', { at: palm.to, vol: .9, rate: .7, near: 2 }); stroke.value.set(-.22, .05, -.22, .05); D.glow = .5; yield over(.6, k => { k = ease(k); wide.value = .10 * Math.min(1, k * 4); palm.to.z = lerp(-.22, .02, k); palm.to.y = HIGH + .05 - .07 * k; world.face.position.z = palm.to.z + .07; stroke.value.z = palm.to.z; stroke.value.w = palm.to.y - HIGH; });
  world.face.distance = .55; world.face.position.set(near.to.x + .13, near.to.y - .15, near.to.z); D.glow = .34; him.shine = 1; him.want({ watch: 1, cock: 16, jaw: .12 }, 6); flash(.8, .8); D.fear = 1; ear('sniff', { at: near.to, vol: 1 }); start(function* () { yield over(.6, k => { palm.k = 1 - ease(k); }); }());
  const rule = new Peep(mercy() + 2); let t = 0, got = null; now.near = true; yield dt => { t += dt; him.want({ cock: 16 * sin(1.2 + t * 1.6) }, 3); got = rule.step(dt, { clear: 1, still: player.still, moves: player.moves, gasp: player.gasp }); return got || t > 2.6; }; now.near = false;
  if (got) { const why = player.air < .3 ? 'air' : player.moves < .4 && !player.still ? 'sits' : 'caught'; hint(null); ear('hiss', { at: near.to, vol: 1 }); him.want({ jaw: .5, snarl: 1 }, 30); him.hand = null; yield over(.28, k => { him.z = near.to.z = lerp(-.31, -2.1, k * k); }); /* so she sees which way he went */ him.show(false); D.glow = 0; ear('chime', { at: [-.6, 1.4, -1.6], vol: .5 }); sound.hush(.2, .1); yield .4; sound.hush(1, .1); kill(rails, why); yield () => false; }
  him.shine = 0; D.glow = 0; him.hand = him.face = null;
  him.target = null; him.be('stalk', 4); start(function* () { yield .8; yield over(3, k => { wide.value = .10 * (1 - k); }); }()); yield over(.5, k => { him.yaw = lerp(side, PI, ease(k)); });
}
/** The rain stops in one place, s seconds long: chin, teeth, one white eye. She must be a coat on a seat until it rains there again. stands: where his feet are */
function* peeps(x, y, s, stands) {
  const hat = glass.hat, rule = new Peep(mercy()), face = beyond(x, y + .13, OUT); Object.assign(hat, { x, y, k: 1, r: .19 }); start(function* () { yield over(1.2, k => { now.felt = .9 * k; }); }()); him.show().at(stands, -1.66, 0).be('lean', 5, true); him.shine = 0; him.target = gazed.set(x, HIGH, -.1); him.face = { to: face, k: 3 }; him.want({ bend: 34, up: -.29, nod: -70, jaw: .1, cock: 0, watch: 1 }, 5); Object.assign(him.now, him.goal); D.fearGoal = 1;
  under(face); let t = 0, clear = 0, sees = 0, got = null, stares = false; const e = mercy() ? .6 : 1;
  yield dt => {
    clear = clamp(1.25 - glass.water(x, y) * 1.6, 0, 1); D.glow = .34 * clear; if (!stares) gazed.set(x + .34 * sin(t * .75), HIGH - .05, -.1); if (clear > .5) { if (!t) { ear('drop', { vol: .7 }); ear('hisbreath', { vol: 0 }); } t += dt; }
    if (t > .6 && !sees) { sees = 1; ear('sniff', { at: him.where('head'), vol: 1 }); him.shine = 1; } /* chin first, then the eye comes down into the hole */ face.y = HIGH + (y + lerp(.13, .0, ease(clamp((t - .4) / 1.1, 0, 1)))) * OUT + .01 * sin(t * 2.1); face.x = (x + .05 * sin(t * .9)) * OUT; under(face); him.want({ cock: 15 * sin(t * .8) }, 2.5);
    if (t > 3.4 && sees < 2) { sees = 2; him.want({ jaw: .5, tongue: 1 }, 3); ear('rasp', { at: him.where('head'), vol: 1 }); stares = true; him.target = camera.position; } if (t > 5.6 && sees < 3) { sees = 3; him.want({ jaw: .08, tongue: 0 }, 4); ear('tik', { at: [x, HIGH, -.8], vol: .5 }); stares = false; him.target = gazed; }
    got = rule.step(dt, { clear: clear * e, still: player.still, moves: player.moves, gasp: player.gasp }); return got || t > s; };
  if (got) { hint(null); kill(rails, player.air < .3 ? 'air' : player.moves < .4 && !player.still ? 'sits' : 'caught'); yield () => false; }
}

// ---------- the train he silenced the bell for ------------------------------------------------------------------------------------------------------------
/** What the light between two wagons shows: where he is, how he stands, and what his arms do. null: nobody. */
const SEEN = [[.3, -2.3, PI, 'stand'], [.5, -3.3, PI + .25, 'stand'], [.6, -5.7, PI, 'stalk'], [.7, -7.3, PI, 'stand'], [.7, -7.5, PI, 'stand', { f: 86, o: 8, e: 6, s: 1, c: -.3 }], [.6, -7.35, PI + .1, 'stand', { f: 92, o: 26, e: 2, s: 1, c: -.3, bend: -12, cock: 20 }], [.5, -7.1, PI, 'rage'], [.4, -6.9, PI - .2, 'wide'], null, null, null, [.08, -1.66, 0, 'notice'], null];
function* rolls() {
  D.chapter = 4; const cold = fresh(4); if (cold) { stage(4); glass.on(true, .7); start(function* () { yield fade(0, .8); }()); } D.taught = false; ui.rule(false); goal('train'); hint(null); now.light = 0; glass.rain = .4; now.train = -78; start(function* () { yield over(2, k => { now.signal = k; }); }());
  // Light from the right, and he lifts his head out of the hole
  yield () => now.train > -52; ear('horn', { at: [40, 3, TRAIN.z], vol: 1.1, near: 16 }); yield () => now.train > -34; if (!cold) { ear('creak', { at: him.where('head'), vol: 1 }); him.target = V(30, 2.2, TRAIN.z); him.want({ cock: 0, jaw: 0, watch: 1 }, 14); yield .7; him.shine = 0; him.face = null; him.be('stand', 5); D.glow = 0; now.felt = 0; }
  player.may = false; D.fearGoal = .3; yield () => now.train > 4; him.show(false); glass.hat.k = 0; start(function* () { yield over(2.6, k => { glass.shed = 1.7 * k; }); }()); start(function* () { yield turnTo(.6, HIGH - .1, -7, 1.6); }()); yield () => now.train > 30; ear('horn', { at: [22, 3, TRAIN.z], vol: 1.2, near: 14 });
  // Between two wagons there is a strip of light, and he is only there while it lasts
  const pitch = TRAIN.long + TRAIN.gap, front = 60 + TRAIN.long; for (let i = 0; i < SEEN.length; i++) { yield () => now.train > front + i * pitch - 5; const o = SEEN[i]; if (!o) { him.show(false); continue; } him.show().at(o[0], o[1], o[2]).be(o[3], 5, true); if (o[4]) { him.want(Object.fromEntries(Object.entries(o[4]).flatMap(([k, v]) => 'foces'.includes(k) ? [[k + 'L', v], [k + 'R', v]] : [[k, v]])), 40); Object.assign(him.now, him.goal); } him.shine = 0; him.target = o[1] > -2 ? camera.position : null; if (o[1] > -2) { him.shine = 1; start(function* () { yield () => now.train > front + i * pitch - 1; ear('sting', { vol: .9 }); flash(1, .1); D.fear = 1; }()); } }
  yield () => now.train > 62 + LENGTH; him.show(false); start(function* () { yield over(3, k => { glass.shed = 1.7 * (1 - k); }); }()); glass.rain = .12; now.rain = .5; yield 1; ear('cooling', { vol: .6 }); start(function* () { yield .8; say('empty'); yield .6; ear('barup', { at: [BAR.x0, 1, BAR.z], vol: 1, near: 5 }); yield over(2.4, k => { world.bar(1 - ease(k)); }); }()); yield* leaves();
}
/** Click. Click. */
function* leaves() {
  now.train = null; world.train(null); goal('start'); const key = V(...KEY), turns = k => { her.reach(key, Math.min(1, k * 2.4)); };
  for (const i of [0, 1, 2]) { yield* use('start', KEY, .3, 9, turns); ear(i < 2 ? 'dead' : 'starter', { vol: 1 }); start(function* () { yield over(.7, k => { now.light = (i < 2 ? .5 : .8) * sin(k * PI) * (.6 + .4 * sin(k * 60)); van.cab.dash = .35 + .3 * sin(k * PI); }); }()); if (i < 2) { yield .9; her.reach(null, 0); D.fear = Math.max(D.fear, .4 + i * .25); yield .4; } }
  D.goalId = null; yield 1.05; her.reach(null, 0); now.engine = 1; van.cab.dash = 1; van.cab.radio = .3; player.jolt = .35; start(function* () { yield over(.5, k => { now.light = k; }); }()); start(function* () { yield over(2.2, k => { now.signal = 1 - k; now.glim = k; }); }()); blades.on = now.wipes = true; blades.swing = .6; blades.rest = 1.2; yield .8; goal('mill'); say('there'); now.drives = now.gone = true; speed = .4;
  // Somebody rides along. The mirror knows it first
  yield () => world.way < -9; van.cab.coats = 2; goal(null); ear('chime', { at: [.2, 1.3, 2.2], vol: .9 }); start(turns_(-.44, .36, .8)); start(push(26, 1.6)); D.dread = .5; D.fear = .6; ahead(corn); yield () => world.way < OVER + 4; start(function* () { yield .6; ear('chime', { at: [.2, 1.3, 2], vol: .7 }); }()); yield fade(1, 1.5); van.out(); yield* travel(corn, 0);
}

// ---------- what he does to her here --------------------------------------------------------------------------------------------------------------------------
/** Through the glass, over the wet tar, and her head on the rail. He has silenced the bell for this train. */
function* rails() {
  world.face.distance = 4; const h = loose(68), to = V(.1, HIGH + .06, -1.2), side = s => V(h.pos.x + s * .15, h.pos.y - .06, h.pos.z - .16); now.wipes = false; now.felt = 0; glass.hat.k = 0; now.train = null; him.show(); if (him.z > -1.5 || him.z < -1.8 || abs(him.x) > .4) him.at(...LEANS); him.hand = null; him.target = camera.position; him.shine = 1; him.face = { to, k: 5 }; him.act('smash', 14); world.face.position.set(.15, 1.3, -1.1); world.face.intensity = .9;
  ear('hiss', { at: him.where('head'), vol: 1 }); yield over(.43, (_, dt) => h.look(him.where('head'), 11, dt));
  glass.smash(); ear('smash', { at: [0, HIGH, -.8], vol: 1.2, near: 3, over: true }); ear('shriek', { at: him.where('head'), vol: 1 }); eyes.u.red.value = .45 * ui.set.flashes; eyes.u.gone.value = .12; flash(1, .3); her.seat = null; her.act('push'); to.set(.06, HIGH - .02, -.74); him.face.k = 9;
  him.hand = { L: { k: 0, to: side(-1), turn: him.palm(new T.Quaternion(), 'L', V(.1, .25, 1).normalize(), V(1, 0, 0)) }, R: { k: 0, to: side(1), turn: him.palm(new T.Quaternion(), 'R', V(-.1, .25, 1).normalize(), V(-1, 0, 0)) } }; world.face.distance = 1.2; world.face.intensity = .5; const z0 = him.z, hold = () => { him.hand.L.to.copy(side(-1)); him.hand.R.to.copy(side(1)); world.face.position.set(to.x - .01, to.y - .17, to.z + .17); /* between the two of them, or he is only two eyes */ };
  yield over(.17, (k, dt) => { him.z = lerp(z0, -1.55, k); him.hand.L.k = him.hand.R.k = ease(k); h.roll = .05 * sin(k * 40); h.look(him.where('head'), 20, dt); hold(); }); ear('gasp', { vol: 1 }); yield over(.34, (_, dt) => { h.roll = .03 * sin(D.time * 50); return h.look(him.where('head'), 20, dt); });
  // Out she goes, and down
  const a = h.pos.clone(), b = V(.05, 1.5, -2.15); ear('cloth', { vol: 1 }); ear('drop', { vol: .8 }); player.jolt = 0; yield over(.42, (k, dt) => { const e = k * k; h.pos.lerpVectors(a, b, e); h.pos.y += sin(k * 9) * .02; h.roll = -.3 * e; him.z = lerp(-1.55, -3.0, e); to.set(.03, lerp(HIGH, 1.62, e), h.pos.z - .42); hold(); h.look(him.where('head'), 16, dt); });
  outside.visible = true; now.light = 1; van.cab.g.visible = false; glass.bits.visible = false; world.face.intensity = 0; him.hand = him.face = null; him.show(false); ear('thud', { vol: 1.2, over: true }); yield h.falls(.26, { x: .1, z: -2.9, yaw: h.yaw + PI, pitch: .16, roll: .16 }, .8); player.cine.fov = 72; eyes.u.gore.value = Math.max(eyes.u.gore.value, .3);
  // By the hood, backwards, away from her own two lights
  ear('haul', { vol: 1 }); ear('nails', { vol: .8 }); her.act('claws'); now.train = -4; ear('horn', { at: [40, 2.5, TRAIN.z], vol: 1, near: 16, over: true }); yield over(1.25, k => { const e = k * (1.5 - .5 * k), j = abs(sin(k * 12)); h.pos.set(.1 - .5 * e + .03 * sin(k * 17), .26 + .03 * j, lerp(-2.9, -9.2, e)); h.roll = .16 + .06 * sin(k * 11); h.pitch = .14 - .04 * j; h.set(); });
  // The rail is cold. He stands beside it as straight as a post
  ear('bump', { vol: 1.2, over: true }); him.show().at(3.4, -7.75, PI * 1.25).be('stand', 5, true); him.shine = .5; him.target = h.pos; him.calm = 1; now.train = 14; yield h.to({ x: -.45, y: .30, z: -9.42, yaw: h.yaw + PI / 2 + around(PI - h.yaw), pitch: .05, roll: .34 }, .32); player.cine.fov = 60; ear('horn', { at: [30, 2.5, TRAIN.z], vol: 1.3, near: 16, over: true }); start(function* () { yield .5; him.want({ cock: 26 }, 3); him.want({ fR: 60, oR: -6, eR: 96, wR: -10, cR: .5, sR: 0 }, 4); }());
  yield dt => { now.train += 12 * dt; h.roll = .34 + .02 * sin(D.time * 60); h.set(); eyes.u.white.value = clamp((now.train - 46) / 12, 0, 1) ** 2 * ui.set.flashes; return now.train > 59; };
  eyes.u.white.value = 0; eyes.u.black.value = 1; ear('crunch', { vol: 1.2, over: true }); ear('stab', { vol: 1.2, over: true }); sound.hush(.12, .05); yield 1.1; now.train = null; world.train(null); outside.visible = false; van.cab.g.visible = true;
}

export const crossing = {
  id: 'crossing', needs: [Crossing.needs, van.needs, { models: ['w-van'] }], map, starts: Array.from({ length: 5 }, () => [0, 0, 0]), scenes: [comes, rings, nears, blind, rolls], stage, tick, air, bodies: [], echo: { cab: 'office' }, now, blades,
  spot: { get mill() { const z = GLIM[2] - world.way; return [GLIM[0] - off, GLIM[1] - z * .1, z]; }, wipers: KNOB, start: KEY }, get glass() { return glass; }, get van() { return van; },
  build(assets) {
    world = this.world = new Crossing(renderer, assets); van.build(assets); glass = windscreen(renderer, van.cab, camera);
    door = lantern(world.scene); // the lamp above the door of the mill
    // Her van from outside, for the one time she sees it that way: a dark box behind two lights
    outside = new T.Group(); const body = assets.models['w-van'].scene.clone(); body.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.setRGB(.42, .4, .38); o.material.roughness = .5; } }); outside.add(body); outside.position.set(.4, 0, 1.25); outside.rotation.y = PI; lamps = [-.32, 1.12].map(x => { const o = new T.Mesh(new T.CircleGeometry(.11, 20), new T.MeshBasicMaterial({ color: new T.Color(26, 21, 14), fog: false })); o.position.set(x, .93, -1.05); o.rotation.y = PI; world.scene.add(o); return o; }); outside.visible = false; world.scene.add(outside);
  },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { if (on) { van.sit(world.scene, 0, 0, PI); glass.on(true, .5); glass.bits.visible = outside.visible = true; world.train(40); world.signal(1); him.at(.6, -6, 0); } else { van.out(); glass.on(false); glass.bits.visible = outside.visible = false; world.train(null); world.signal(0); } },
  reset() { spun = 0; her.reach(null, 0); outside.visible = false; }, leave() { glass.on(false); van.out(); him.show(false); outside.visible = false; world.lights(0); world.red(0, 0); world.head.intensity = 0; },
  /** What becomes of her: the signal. He turns her head for her, left, right, left, right. */
  grave() {
    this.reset(); stage(2); van.out(); glass.on(false); now.wipes = false; now.light = .8; now.rain = 1; const [px, pz] = POST; her.body.visible = true; her.stand(1); her.sack(1); her.alive(0); D.showHer = { x: px, z: pz + .24, yaw: 0, y: .24 }; const head = V(px, 1.84, pz + .30), hold = (S, s) => ({ to: V(px + s * .13, 1.82, pz + .27), k: 1, turn: him.palm(new T.Quaternion(), S, V(-s * .1, .3, 1).normalize(), V(-s, -.1, .1).normalize()) }); him.show().at(px - .55, pz - .1, .6).be('lean', 5, true); him.want({ bend: 20, nod: -30, up: -.02, watch: 1 }, 60); Object.assign(him, { flip: 0, shine: .3, calm: 0, target: head, hand: { L: hold('L', -1), R: hold('R', 1) }, face: { to: V(px - .28, 2.14, pz + .3), k: 3 } });
    player.x = px - 1; player.z = pz + 2.4; const a = V(px - 1.05, 1.6, pz + 2.35), b = V(px - .85, 1.7, pz + 1.75); player.cine = { pos: a.clone(), look: V(px + .5, 1.98, pz), fov: 46, lamp: { pos: V(px - 1.6, .6, pz + 2.6), to: V(px - .2, 1.8, pz), k: .16 } }; world.face.position.set(px - .1, 1.55, pz + .75); world.face.intensity = .3; let turn = 0;
    start(function* () { yield over(16, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }()); start(function* () { for (let i = 0; ; i++) { const s = i % 2 ? -1 : 1, was = turn; ear(i ? 'chime' : 'rope', { at: head, vol: .8, near: 4 }); yield over(.42, k => { turn = lerp(was, s * .62, ease(k)); her.whole.turn = turn; for (const [S, x] of [['L', -1], ['R', 1]]) him.hand[S].to.set(px + x * .13 * cos(turn) + .03 * sin(turn), 1.82, pz + .27 - x * .13 * sin(turn)); }); yield i === 5 ? 1.8 : .75; if (i === 6) { him.target = camera.position; him.shine = 1; } } }());
  },
  kept: () => [[-1.7, -6.7], [-3.4, -12.6], [3, -13]].map(([x, z]) => ({ at(o) { o.position.x = x - off; o.position.z = z - world.way; o.rotation.y = Math.atan2(-x, -z); return D.chapter < 3 || now.gone; } })), /* the road moves, not she. And through wet glass nobody sees whose jacket that is */ ground: () => 'step', find: () => null, menu: null,
  draw(dt) { for (const l of lamps) l.visible = outside.visible; world.update(dt, camera); van.draw(dt); glass.draw(); },
};
