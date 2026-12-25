import * as T from 'three';
import { D, V, again, around, bed, both, camera, clamp, ear, ease, eyes, face, fade, fresh, from, go, goal, hands, her, him, hint, lerp, mercy, over, player, renderer, say, start, stepTo, stop, tells, travel, turnTo, use, wall } from './director.js';
import { BEHIND, CHAIR, CHIME, CROWN, DROPS, Guest, HANGS, HE, KNEEL, LEAVES, Match, NEW, OLD, RINGED, SPOT, START, STOPS, SWING, Tube, VAN, WAY_IN, WINDOW, enters, map, rolls, round, sits, slip } from './house-map.js';
import { House, LAMPS } from './house-world.js';
import { clasp, dies, kill, loose, seized } from './kill.js';
import { road } from './road.js';
import { cross } from './kept.js';
import { ui } from './ui.js';
import { van } from './van.js';

// An old man, his television, and somebody who has been watching it through the window for nights. He looks at whatever moves the most. While the ball flies, that is the ball.
const { PI, abs, atan2, cos, hypot, sin } = Math, Q = () => new T.Quaternion(), also = w => start(function* () { yield w; }()), S2 = [['L', -1], ['R', 1]], LOW = -.74; // LOW: how far her eyes go down when she kneels
const match = new Match(), set = new Tube(), guest = new Guest(), aim = V(), PIC = { old: V(...OLD.screen), fresh: V(...NEW.screen) };
/** auto: the lamp goes from her headlights to the picture as she goes in. watches: his head goes with the ball. down: the box stands on the floor. next: which of DROPS comes next. fast: how fast they play. bends: he is busy with the old man. seen: she has had his face before her once. roams: out to her or home to the set. round: he goes round her in the dark. laid: he has put the old man down */
const now = { auto: false, watches: false, down: false, next: 9, fast: 1, engine: 1, holds: false, bends: false, quiet: false, seen: false, roams: null, round: null, laid: false, foot: 0, taps: 0 };
let world, farm, sets, don, plate, lay = []; // lay: how high the floor is along the way the ring rolls: boards, carpet, cardboard
const lies = k => { const x = k * 40, i = Math.floor(x), a = lay[i] ?? 0; return a + ((lay[i + 1] ?? a) - a) * (x - i); };
/** The top of his grey hair, wherever fear has put his head. */
const skull = () => { const h = don.where('head'); return V(h.x, h.y + CROWN[1] - 1.048, h.z); };

function stage(n) {
  D.chapter = n; Object.assign(D, { torch: 0, storm: 0, stormGoal: 0, sacked: false, taught: n > 1, dread: [.08, .22, .32, .5, .3][n], watch: null, glow: 0 }); ui.rule(n > 1); her.sack(0); her.stand(0); her.alive(1); her.sleeve(Math.min(3, D.deaths)); her.reach(null, 0); van.out(); world.vanAt();
  Object.assign(now, { auto: n < 2, watches: n === 2, down: n > 2, next: n === 2 ? 0 : 9, fast: 1, engine: 1, holds: false, bends: false, quiet: false, seen: false, roams: null, round: null, laid: false, taps: don.taps }); set.put(); guest.put(mercy()); Object.assign(match, new Match());
  Object.assign(world, { job: n < 1 ? 'van' : n < 3 ? 'old' : null, level: 1, lamps: 1, dark: n > 2 ? 1 : 0, wind: n > 3 ? .8 : .4, fill: n > 3 ? 11 : 5, strokes: [] }); world.old.put(n < 3); world.fresh.put(false); world.fresh.dot = n > 2 && n < 4; if (world.fresh.dot) world.fresh.fold = 1; world.fresh.gain = 1; world.moon = n === 3 ? NIGHT : 1; world.face.distance = 4;
  Object.assign(sets, { tears: n > 2 ? 1 : 0, plug: n > 2 ? 1 : 0, sunk: 1 }); sets.fresh.visible = n > 2; sets.old.visible = true; sets.bundle.visible = false; sets.bundle.rotation.set(0, 0, 0); sets.slipper.visible = n > 3; sets.ring.visible = false; gleams(0); sets.smoke(0); world.toy.visible = n > 3; if (n > 3) sets.slipper.position.set(-2.6, 0, -1.5);
  Object.assign(farm, { door: n ? .92 : 0, chime: n ? 0 : 1, crushed: n > 0, swing: n ? 0 : 1, breath: n ? 0 : 1, gust: n > 3 ? .8 : 0 }); farm.broken = n > 3; don.g.visible = n < 4; Object.assign(don, { says: 0, shakes: .75, fear: n > 1 ? .35 : 0 }); don.look(null);
  her.bears(n < 3 ? sets.box : null); sets.box.visible = n < 3; if (n > 3) her.carry = 'torch'; her.body.visible = her.shades = plate.visible = n < 3; map.open.front = n > 0; sits(n === 2); enters(false); him.show(false); him.hand = him.face = him.target = null; if (n === 2) him.at(...HE, PI).be('squat', 5, true).show(); if (n > 2) player.offset.y = LOW;
}
/** Gold has nothing to mirror in a dark room, so it gets a little light of its own while she looks at it. */
const gleams = k => sets.ring.traverse(o => o.material?.emissive.setRGB(.55, .34, .09).multiplyScalar(k));
/** What there is to watch just now. */
const shows = () => sets.fresh.visible && world.fresh.on ? 'fresh' : world.old.on ? 'old' : null;
/** The words stand, and no cross leads anywhere: there is nothing to walk to. */
const words = id => { goal(id); D.goalId = null; };
/** A shoulder, a coat, the light: he is that near. */
const boards = (x, z, vol = 1) => ear('heavy', { at: [x, .1, z], vol, near: 2.4 });

// ---------- what goes on by itself -----------------------------------------------------------------------------------------------------------
function tick(dt) {
  const on = shows(), hit = match.step(dt * now.fast); if (hit && on) ear(hit === 'hit' ? 'racket' : 'bounce', { at: PIC[on], vol: hit === 'hit' ? .85 : .52, near: 1.5, muffle: wall(PIC[on]) });
  if (don.g.visible && don.taps !== now.taps) { now.taps = don.taps; const p = don.where('handL'); ear('ringtap', { at: p, vol: .85, near: .9, muffle: wall(p) }); }
  if (now.watches && on) { aim.copy(PIC[on]); aim.x += match.x * (on === 'old' ? 1.05 : .62); aim.y += .06 + match.y * .3; him.target = aim; }
  if (now.auto) { const z = player.z; world.job = z > -.5 ? 'van' : 'old'; world.level = world.job === 'van' ? clamp((z + .5) / .7, 0, 1) : clamp((-z - .5) / .5, 0, 1); }
  // The carton does not go through walls: she pulls it in
  if (her.carry === 'set') { player.pitch = Math.max(player.pitch, -.62); if (!now.holds) { const s = sin(player.facing), c = cos(player.facing); let d = .32; while (d < .8 && map.free(player.x + s * d, player.z + c * d, 0)) d += .06; her.far += (clamp(d - .30, .32, .5) - her.far) * (1 - Math.exp(-9 * dt)); } }
  D.lamp = world.lamp();
}
function air() {
  const out = player.z > .1, on = shows(), sit = van.seated, pic = PIC[on ?? 'old'], w = wall(pic); bed('wind', out ? .24 : now.quiet ? 0 : .06 + .3 * farm.gust); bed('crickets', out && !now.quiet ? .3 : 0, { fade: .15 }); bed('engine', now.engine * (sit ? .6 : .4), sit ? { fade: .3 } : { at: [VAN[0], .8, VAN[1] - 1], near: 3.5, fade: .4 })?.muffle?.(out || sit ? 0 : 700); bed('driving', sit && van.speed ? .5 : 0, { fade: .4 });
  bed('tennis', on ? .55 : 0, { at: pic, near: 1.6, fade: .05 })?.at(pic).muffle(w); bed('tube', on === 'old' ? .35 : 0, { at: PIC.old, near: 1, fade: .05 })?.muffle(w); bed('chimes', farm.chime > .5 && !farm.crushed ? .6 : 0, { at: CHIME, near: 1.6, fade: .02 })?.muffle(out ? 0 : 900); bed('porchswing', farm.swing > .5 ? .45 : 0, { at: [SWING[0], 1.4, SWING[1]], near: 1.6, fade: .02 })?.muffle(out ? 0 : 900);
  const m = don.where('mouth'), hears = don.g.visible && !out && don.fear < .97; bed('donbreath', hears ? .25 + .35 * don.fear : 0, { at: m, near: .8, fade: .2 })?.at(m);
  const toy = world.toy, v = toy.visible && !out ? world.turning / 12 : 0; bed('pinwheel', v && .2 + .6 * v, { at: toy.position, near: .9, fade: .1 })?.rate(.55 + .6 * v, .2);
}

// ---------- his rules in here ---------------------------------------------------------------------------------------------------------------
/** Whoever moves while he looks. most: how long that may take. way: how she dies for it. */
function watched(way, most = slip(mercy())) {
  const r = { looks: false, late: 0 }; r.task = start(function* () { yield dt => { if (!r.looks) return false; r.late = player.still ? 0 : r.late + dt; if (!player.gasp && r.late < most) return false; stop(r.task); hint(null); kill(way, player.gasp ? 'air' : player.moves < .4 ? 'key' : 'ball'); return true; }; }()); return r;
}
/** The light on his face goes with his face: between it and her, a little lower. side: to her right */
const lit = (y = -.05, k = .35, side = 0) => start(function* () { yield () => { const h = him.where('head'), p = world.face.position.copy(h).lerp(camera.position, Math.min(.6, k / Math.max(.4, h.distanceTo(camera.position)))); p.x += cos(player.yaw) * side; p.y += y; p.z -= sin(player.yaw) * side; return false; }; }());
/** Her eyes on his face, wherever it goes. */
const sees = (s, up = -.03, rate = 5) => over(s, (_, dt) => { const h = him.where('head'), k = 1 - Math.exp(-rate * dt), y = player.eye + player.offset.y; player.yaw += around(player.yawTo(h.x, h.z) - player.yaw) * k; player.pitch += (clamp(atan2(h.y + up - y, Math.max(.2, hypot(h.x - player.x, h.z - player.z))), -1.1, .6) - player.pitch) * k; });
/** The old set and what he does when it goes out. */
const SET = {
  flickers() { world.old.mess = .8; ear('flicker', { at: PIC.old, vol: 1, near: 2 }); D.fear = Math.max(D.fear, .5); hint(now.next < 2 || mercy() || !player.legs ? 'still' : null, 3); /* no sign says walk in the dark */ },
  dark() { world.old.mess = 0; world.old.on = false; ear('tubeoff', { at: PIC.old, vol: 1, near: 2 }); D.fearGoal = .85; }, light() { world.old.on = true; world.old.mess = 0; ear('tubeon', { at: PIC.old, vol: 1, near: 2 }); D.fearGoal = .3; if (player.legs) hint('flies', 2.4); /* on her knees nobody walks */ },
};
const GUEST = {
  stops() { now.watches = false; ear('knuckle', { at: him.where('head'), vol: .8, near: 2 }); }, looks() {
    if (now.bends) return; ear('coat', { at: [him.x, 1, him.z], vol: .9, near: 2 }); D.fear = Math.max(D.fear, .85); if (now.seen) { now.round = start(rounds(set.dark)); return; }
    now.seen = true; now.roams = 'out'; ear('creak', { at: him.where('head'), vol: 1.2, near: 2.5 }); him.be('lean', 5); him.want({ cock: -14 }, 5); him.target = camera.position; him.shine = 1; also(sees(1.5, .04, 3));
  },
  back() { now.watches = true; him.shine = 0; D.glow = 0; world.moon = 1; him.face = null; if (now.round) { stop(now.round); now.round = null; him.at(...HE, PI).be('squat', 5, true); if (!player.legs) also(turnTo(HE[0], .95, HE[1], .5)); } /* as if he had never got up */ else if (now.roams) { now.roams = 'home'; ear('coat', { at: [him.x, 1, him.z], vol: 1, near: 2 }); him.be('stalk', 5); } }, catch() { world.moon = 1; kill([tunes, 'neck', 'gut'][mercy() % 3], player.gasp ? 'air' : player.moves < .4 ? 'key' : 'ball'); },
};
/** His face is worth something only once. After that she hears him: up, round her, and then he stands behind her and smells her. s: how long the picture stays away */
function* rounds(s) {
  const a0 = atan2(him.x - player.x, him.z - player.z), d0 = from(him.x, him.z), turn = around(player.facing + PI - a0) || PI, end = a0 + turn; let foot = 0; him.be('stalk', 5); him.target = null;
  yield over(s * .5, (k, dt) => { const a = a0 + turn * k, r = lerp(d0, .95, Math.min(1, k * 2)); him.at(player.x + sin(a) * r, player.z + cos(a) * r, a + PI); world.moon = 1 + 11 * k * k; /* her eyes get used to it, and there is nobody before the set */ if ((foot -= dt) < 0) { foot = .36; boards(him.x, him.z); } }); him.be('lean', 4);
  yield .12; ear('coat', { at: [him.x, 1.3, him.z], vol: 1, near: 1.2 }); player.jolt = .3; yield s * .14; ear('sniff', { at: [player.x + sin(end + .7) * .28, camera.position.y, player.z + cos(end + .7) * .28], vol: 1, near: .8 }); yield () => false;
}
/** The picture is gone, so he gets up and goes to look what else there is. The ball is back, so he goes back to it. */
function roams(dt) {
  const out = now.roams === 'out', gx = out ? player.x : HE[0], gz = out ? player.z : HE[1], d = hypot(gx - him.x, gz - him.z), a = atan2(gx - him.x, gz - him.z), left = d - (out ? NEAR : .04);
  if (left > .01 && (!out || guest.t > .3)) { const v = Math.min(left, (out ? 1.7 : 1.5) * dt); him.x += sin(a) * v; him.z += cos(a) * v; if ((now.foot += v) > .85) { now.foot = 0; boards(him.x, him.z); } } else if (!out) { him.yaw += clamp(around(PI - him.yaw), -4 * dt, 4 * dt); if (abs(around(PI - him.yaw)) < .05) { now.roams = null; him.be('squat', 3); ear('creak', { at: [him.x, .6, him.z], vol: .9, near: 2.5 }); } return; }
  him.yaw += clamp(around(a - him.yaw), -5 * dt, 5 * dt); if (!out) return; const c = camera.position, k = Math.min(1, guest.t / 1.1); him.face = { to: aim.set(c.x - sin(a) * .5, c.y + .03, c.z - cos(a) * .5), k: 5 * k }; const p = him.where('head'), l = world.face; l.distance = 1.6; l.position.copy(p).lerp(c, Math.min(.6, .36 / Math.max(.4, p.distanceTo(c)))); l.position.y -= .07; D.glow = .34;
}
const NEAR = 1; // so far from her he stops
function* plays() {
  yield dt => {
    const next = DROPS[now.next]; if (next && set.on && !set.warn && !now.roams && set.idle > 1.5 && next[0](player.x, player.z)) { set.dies(next[1]); now.next++; } const e = set.step(dt); if (e) SET[e]();
    const g = player.heard ? 'catch' : guest.step(dt, set.on, player); if (g) GUEST[g](); if (g === 'catch') return true;
    if (now.roams) roams(dt); return false;
  };
}
/** Him along a list of points, v metres a second. does(x, z): what he does on the way */
function walks(path, v, does) {
  const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); let m = 0, i = 1, foot = .5; const all = at[at.length - 1];
  return dt => {
    m = Math.min(all, m + v * dt); while (i < at.length - 1 && at[i] < m) i++; const k = clamp((m - at[i - 1]) / (at[i] - at[i - 1] || 1), 0, 1), [ax, az] = path[i - 1], [bx, bz] = path[i], on = path[Math.min(path.length - 1, i + 3)]; him.x = lerp(ax, bx, k); him.z = lerp(az, bz, k);
    if (hypot(on[0] - him.x, on[1] - him.z) > .05) him.yaw += clamp(around(atan2(on[0] - him.x, on[1] - him.z) - him.yaw), -3.4 * dt, 3.4 * dt); if (m > foot) { foot += .95; boards(him.x, him.z); if (from(him.x, him.z) < 2.6) player.jolt = Math.max(player.jolt, .06); } does?.(him.x, him.z, dt); return m >= all;
  };
}

// ---------- at the door -----------------------------------------------------------------------------------------------------------------------
/** Her own shadow stands on the door. Then it wears a hat. */
function* knocks() {
  stage(0); player.most = 1.7; start(function* () { yield fade(0, 2); }()); start(function* () { yield () => player.z < 8; yield over(3, k => { farm.breath = 1 - k; }); }()); yield 1.4; say('twomore'); goal('knock'); hint('walk', 9); start(function* () { yield () => player.z < 10; hint(null); /* or it lies across her shadow */ }());
  yield* use('knock', SPOT.knock, .3, 1.5); words('counter'); hint(null); player.legs = player.may = false; player.use = false; also(both(stepTo(0, .84, .5), turnTo(0, 1.56, -.2, .5, 0, .84))); yield .55;
  now.holds = true; ear('cartonknock', { at: [0, 1.1, 0], vol: 1, near: 2, delay: .09 }); for (let i = 0; i < 3; i++) { yield over(.09, k => { her.far = .5 + .17 * k * k; player.offset.z = -.10 * k; }); player.jolt = .22; farm.door = 0; yield over(.18, k => { her.far = .67 - .17 * ease(k); player.offset.z = -.10 * (1 - k); }); yield .18; } now.holds = false;
  player.free = true; player.yaw = around(player.yaw); player.yawAt = 0; player.yawRange = .62; yield 1.3; D.dread = .3;
  // Her shadow grows. He stands up behind her, out of the ground, and makes no sound
  him.at(.10, 1.87, PI, -1.35).be('stand', 5, true).show(); him.shine = 0; D.fearGoal = .5; yield over(2.5, k => { him.at(.05, 1.87, PI, lerp(-1.35, HAT, ease(k))); }); /* it fits */ D.fear = .6; yield .9; him.want({ cock: 17 }, 2.2); yield 1.3; him.want({ cock: -9 }, 2.2); yield 1; him.want({ cock: 0 }, 3); also(turnTo(0, 2.12, -.2, 2)); yield over(2, k => { him.at(lerp(.05, .10, k), 1.87, PI, HAT * (1 - ease(k))); }); ear('creak', { at: [.1, .1, 1.9], vol: .8, near: 1.5 }); D.fear = .8; yield .6; now.quiet = true; const c = V(...CHIME); c.y -= .12;
  const hold = him.hand = { L: { to: c, turn: him.palm(Q(), 'L', V(.2, .25, -1).normalize(), V(-.6, -.2, 0).normalize()), k: 0 } }; yield over(.4, k => { hold.L.k = ease(k); }); farm.chime = 0; ear('chimegrab', { at: CHIME, vol: 1, near: 2 }); D.fear = .8; yield .3; farm.swing = 0; yield 1.5;
  // The hat comes down on her
  him.want({ up: -.40, bend: 34, fwd: .06, nod: 12, crane: 10 }, 1.7); also(turnTo(0, 1.56, -.2, 1.7)); ear('coat', { at: [.1, 1.4, 1.6], vol: .5, near: 1.5 }); D.fear = 1; yield 1.5; him.shine = .1; ear('sniff', { at: [.34, 1.66, 1.01], vol: 1, near: .8 }); yield 1.4; // she hears him, and nobody can see his eyes from here
  hold.R = { to: V(-.42, 1.72, 1.01), turn: him.palm(Q(), 'R', V(.2, .7, -.7).normalize(), V(1, 0, 0)), k: 0 }; him.want({ cR: -.35, sR: 1 }, 6); farm.crushed = true; ear('chimecrush', { at: CHIME, vol: 1, near: 2 }); yield over(.7, k => { hold.R.k = ease(k); hold.L.to.lerpVectors(c, aim.set(.42, 1.72, 1.01), ease(k)); }); yield 1.1;
  // In there somebody claps
  ear('clap', { at: PIC.old, vol: 1, near: 3, muffle: 1400 }); yield .5; him.want({ cock: -14 }, 7); him.target = aim.set(-2.4, 1.6, -.1); ear('brim', { at: him.where('head'), vol: 1, near: 2 }); yield .9; him.shine = 0; him.hand = null; him.be('stand', 6); ear('coat', { at: [.1, 2, 1.8], vol: 1, near: 2 }); const z0 = him.z; yield over(.42, k => { him.at(.10, z0 + .8 * k, PI, 4.2 * k * k); }); him.show(false); him.target = null; ear('wing0', { at: [0, 4, 2.5], vol: .9, near: 4 }); D.fearGoal = .3; yield 1.3;
  ear('latch', { at: [-.4, 1, -.1], vol: .9, near: 2 }); yield .35; ear('hinge', { at: [.4, 1.2, -.3], vol: .8, near: 2 }); map.open.front = true; yield over(3.2, k => { farm.door = .92 * ease(k); }); now.quiet = false; player.yawAt = null; player.yawRange = PI; hands(true); player.may = false; yield* comes();
}

// ---------- somebody comes in -------------------------------------------------------------------------------------------------------------------
function* comes() {
  D.chapter = 1; if (fresh(1)) { stage(1); start(function* () { yield fade(0, .9); }()); } D.dread = .22; now.auto = true; player.most = 1.5; goal('counter'); D.fearGoal = .3; yield () => player.x < -3.1 || player.x < -2.5 && player.z < -3.9;
  // Someone is talking to her, so she stops and turns to him
  const [sx, sz] = START[2], h = don.where('head').clone(); D.goalId = null; player.legs = false; player.most = 1; don.look(camera.position); don.says = 1; ear('whisper0', { at: don.where('mouth'), vol: 1, near: 1 }); say('shutdoor'); also(both(stepTo(sx, sz, 1), turnTo(h.x, h.y + .1, h.z, .9, sx, sz))); yield 1.7; don.says = 0; don.look(null); yield .6;
  // She had both hands full
  now.quiet = true; D.dread = .5; don.fear = .75; D.fear = .7; D.fearGoal = .8; ear('hinge', { at: [.4, 1.2, -.3], vol: .7, near: 2 }); also(over(.8, k => { farm.door = .92 + .08 * k; })); also(turnTo(sx, 1.42, sz + 2.75, 1.1)); D.zoom = -8; /* his face and the doorway in one picture */ boards(0, 0); yield .9; boards(0, -.9); enters(true); don.look(camera.position); don.says = 1; ear('whisper1', { at: don.where('mouth'), vol: 1.6, near: 1 }); say('onlymoves'); words('stay'); ui.rule(true); D.taught = true; player.may = true; const sign = tells('still', 1.4); player.extra = 5;
  him.at(...WAY_IN[0], PI).be('stalk', 5, true).show(); him.shine = 0; const rule = watched(tunes, .5 + slip(mercy())), path = WAY_IN.slice(0, 4), ducks = () => { const k = clamp((-him.x - .15) / .6, 0, 1) * (1 - clamp((-him.x - 1.75) / .7, 0, 1)); him.want({ up: -.34 * k, bend: 14 + 34 * k, crane: 24 + 10 * k }, 9); }; let scraped = false;
  yield walks(round(path, 9, 9), .82, x => { ducks(); if (x < -.62 && !scraped) { scraped = true; rule.looks = true; don.says = 0; don.look(null); ear('brim', { at: [-1.06, 2, -2.48], vol: 1, near: 2 }); } }); now.watches = true;
  const way = round(WAY_IN.slice(3), player.x, player.z); let brushed = false, turns = false; yield walks(way, 1.0, (x, z) => { ducks(); const near = from(x, z); if (!turns && near < 1.75) { turns = true; D.zoom = 0; also(sees(6, -.06, 2.6)); } him.target = near < 1.2 && x > -3.5 ? camera.position : null; /* over her, as over a chair */ if (!brushed && from(x, z) < .95) { brushed = true; ear('coat', { at: [x, 1.2, z], vol: 1, near: 1 }); player.jolt = .25; D.fear = 1; } });
  // His knees beside his ears
  yield face(OLD.screen[0], OLD.screen[2], 3); him.be('squat', 2.2); ear('creak', { at: [him.x, .6, him.z], vol: 1.2, near: 3 }); ear('coat', { at: [him.x, .8, him.z], vol: .8, near: 2 }); sits(true); yield 1.1; rule.looks = false; stop(rule.task); stop(sign); D.fearGoal = .3; D.dread = .32; don.fear = .35; yield 1; yield* plugs();
}

// ---------- the new one ------------------------------------------------------------------------------------------------------------------------------
/** Her own box, on the floor beside his knee. */
function* plugs() {
  D.chapter = 2; const late = again(2); if (fresh(2)) { stage(2); start(function* () { yield fade(0, .9); }()); hint('ball', 99); player.legs = false; yield 1.2; } enters(false); now.auto = false; now.watches = true; now.next = 9; now.seen = late; player.most = .85; player.may = true; player.extra = Math.min(3, D.deaths) * 2;
  don.look(camera.position); don.says = 1; ear('whisper2', { at: don.where('mouth'), vol: 1, near: 1 }); say('newone'); start(function* () { yield 2.2; don.says = 0; don.look(null); }()); goal('plug'); const game = start(plays());
  yield ui.speaking ? 3.4 : .3; player.legs = true; hint('ball', 99); /* not while he talks */ start(function* () { yield () => !ui.speaking; yield late ? .1 : 2.2; now.next = +late; }()); /* nobody reads three sentences under that face, and whoever has died here has seen it */
  yield* use('counter', SPOT.plug, .3, 1.75); player.legs = false; player.use = false; D.goalId = null; /* the cross goes, the words stay */ const box = sets.box, y = NEW.at; her.bears(null, world.scene); her.carry = 'set'; now.holds = true; /* her hands stay round it on the way down */ const p0 = box.position.clone(), q0 = box.quaternion.clone(), p1 = V(y[0], .27, y[1]), q1 = Q().setFromAxisAngle(V(0, 1, 0), NEW.yaw + PI); her.shades = her.body.visible = false;
  also(both(stepTo(...KNEEL, 1), turnTo(NEW.screen[0], .35, NEW.screen[2], 1, ...KNEEL))); yield over(1, k => { const e = ease(k); box.position.lerpVectors(p0, p1, e); box.position.y += .10 * sin(e * PI); box.quaternion.slerpQuaternions(q0, q1, e); player.offset.y = LOW * e; }); ear('cartondown', { at: p1, vol: .9, near: 1.5 }); box.visible = false; sets.fresh.visible = true; now.down = true; her.carry = null; now.holds = false; yield .5;
  // The last time it goes out for long, and he gets up
  yield () => now.next > 1 && !now.roams && set.on && set.idle > .8; now.bends = true; now.next = 9; set.warn = 0; set.dies(7.6); yield () => !set.on; yield* bends(); goal('plug'); also(turnTo(SPOT.socket[0], SPOT.socket[1] + .1, SPOT.socket[2], .9)); let tore = false; world.face.distance = 2; world.face.position.set(-5.3, .75, -6.25); D.glow = .2;
  yield* use('plug', SPOT.socket, 2.6, 1.9, (k, dt) => { if (!tore) { tore = true; ear('cartontear', { at: PIC.fresh, vol: .9, near: 1.2 }); } sets.tears = clamp(k * 2.6, 0, 1); sets.plug = clamp((k - .42) / .58, 0, 1); bows(ease(Math.min(1, k * 3))); her.reach(sets.grip ?? aim.set(...SPOT.socket), clamp((k - .5) * 8, 0, 1)); }); /* sooner, and her sleeve is all one sees */
  her.reach(null, 0); also(over(.7, k => bows(1 - ease(k)))); D.glow = 0; sets.plug = 1; ear('plug0', { at: SPOT.socket, vol: 1, near: 1 }); words('stay'); hint(null); yield* glows(game);
}
/** Down to the floor and forward: the plug lies further away than her arm is long. */
const bows = k => player.offset.set(.12 * k, LOW - .24 * k, -.42 * k);
/** Round the chair, and over the old man from behind. */
function* bends() {
  const west = [[...HE], [-5.02, -4.75], [-5.08, -3.3], [-4.55, -2.25], BEHIND], crown = V(...CROWN); him.shine = 0; yield STOPS + .15; ear('coat', { at: [him.x, 1, him.z], vol: .9, near: 2 }); ear('creak', { at: [him.x, .6, him.z], vol: 1, near: 2 }); him.want({ look: 0, twist: 0, watch: 0, cock: 0 }, 5); him.be('stand', 3.4); sits(false); also(turnTo(CROWN[0], 1.25, CROWN[2], 1.8)); yield .55;
  him.be('stalk', 4); don.fear = 1; don.shakes = 1; D.fear = 1; yield walks(round(west, 99, 99), 1.75); also(face(CHAIR[0], CHAIR[1] - 1, 5)); him.be('lean', 4); him.want({ up: -.18, bend: 40, nod: 26, crane: 26 }, 3.6); him.target = crown;
  crown.copy(skull()); const hand = him.hand = {}; for (const [S, q] of S2) hand[S] = { to: V(crown.x + q * -.46, crown.y - .06, crown.z + .02), turn: him.palm(Q(), S, V(q * .25, -.75, -.6).normalize(), V(q, 0, 0)), k: 0 }; world.face.distance = 1.7; ear('creak', { at: crown, vol: 1.1, near: 2 }); const lights = lit(-.03, .34), up = start(function* () { yield over(.9, k => { for (const [S, q] of S2) { hand[S].k = ease(k); hand[S].to.x = crown.x - q * lerp(.46, .29, ease(k)); } }); yield .25; /* and over his grey hair he looks at her */ him.want({ up: -.5, bend: 46, nod: -16, crane: 44, cock: -18 }, 2.6); him.target = camera.position; him.shine = 1; D.glow = .20; /* close to his face, or the old man's bald head is all one sees */ D.zoom = 24; ear('knuckle', { at: him.where('head'), vol: 1.1, near: 2.5 }); also(sees(2.6, -.10, 2.5)); }());
  yield () => set.on; /* tock */ stop(up); stop(lights); D.glow = D.zoom = him.shine = 0; now.watches = true; ear('racket', { at: PIC.old, vol: 1, near: 2 }); yield .9; him.hand = null; him.be('stand', 3); don.fear = .6; yield .5; him.be('stalk', 4); yield walks(round([...west].reverse(), 99, 99), 1.35); yield face(OLD.screen[0], OLD.screen[2], 4); him.be('squat', 3); sits(true); now.bends = false; guest.put(mercy()); now.roams = null; don.fear = .35; don.shakes = .75; D.fearGoal = .35;
}
/** Bigger, whiter, and it whines. */
function* glows(game) {
  stop(game); if (now.round) GUEST.back(); set.put(); player.may = true; player.extra = 30; /* the words say so, and it costs her nothing yet */ world.old.on = true; now.fast = 1; ear('newon', { at: PIC.fresh, vol: 1, near: 1.5 }); yield .5; world.old.mess = 1; now.watches = false; yield .35; world.old.on = false; ear('tubeoff', { at: PIC.old, vol: 1, near: 2 }); world.fresh.put(false); world.fresh.on = true; world.job = 'fresh'; D.fearGoal = .6; also(turnTo(-5.52, .52, -6.2, .8)); don.shakes = .3; don.fear = 0; don.look(PIC.fresh); ear('creak', { at: him.where('head'), vol: .9, near: 2 }); yield .5; now.watches = true;
  // Cheek to cheek
  sits(false); him.be('crawl', 4); him.want({ up: -.55 }, 4); const x0 = him.x, z0 = him.z, a0 = him.yaw; yield over(1.1, k => { const e = ease(k); him.at(lerp(x0, BESIDE[0], e), lerp(z0, BESIDE[1], e), a0 + around(BESIDE[2] - a0) * e); }); him.be('squat', 3); him.want(CHEEK, 3); ear('hisbreath', { vol: 0 }); ear('sniff', { at: him.where('head'), vol: .7, near: 1 }); bed('humming', .5, { at: him.where('head'), near: 1.2, fade: 1.5 }); yield 1.7;
  const tip = V(NEW.screen[0] + .1, NEW.screen[1] + .05, NEW.screen[2] + .16), hand = him.hand = { L: { to: tip, turn: him.palm(Q(), 'L', V(-.6, -.1, -.8).normalize(), V(0, -1, 0)), k: 0 } }; yield over(.5, k => { hand.L.k = ease(k); }); for (let i = 0; i < 3; i++) { const x = NEW.screen[0] + match.x * .16; yield over(.1, k => { tip.x = lerp(tip.x, x, k); tip.z = NEW.screen[2] + .16 - .07 * k; }); ear('tik', { at: tip, vol: .9, near: .8 }); yield over(.16, k => { tip.z = NEW.screen[2] + .09 + .07 * k; }); yield .45; } yield over(.4, k => { hand.L.k = 1 - ease(k); }); him.hand = null; yield .35;
  // Too much for one old house
  bed('humming', 0, { fade: .3 }); ear('fuse', { at: PIC.fresh, vol: 1.1, near: 2 }); yield over(1.25, k => { world.fresh.gain = 1 + 1.6 * k * k; world.fresh.mess = .35 * k; now.fast = 1 + 1.4 * k; }); eyes.u.white.value = .4 * ui.set.flashes; start(function* () { yield over(.2, k => { eyes.u.white.value = .4 * (1 - k) ** 2 * ui.set.flashes; }); }()); world.fresh.gain = 1; world.fresh.mess = 0; world.fresh.on = false; world.dark = 1; world.job = null; now.watches = false; now.fast = 1; sets.smoke(1); player.jolt = .8; D.fear = 1; yield* dark();
}
const HAT = -.66; // so deep in the ground his hat sits on the head of her shadow
const BESIDE = [-4.65, -5.95, -1.75], CHEEK = { up: -.75, bend: 50, crane: 40 }; // where he sits then, and which way: his cheek is at hers

// ---------- dark ---------------------------------------------------------------------------------------------------------------------------------------
const NIGHT = 1.7; // how much of the moon the lace lets in while she has no light at all: enough for his outline
const lightning = (k, long, late = 2.2) => { world.flash(k * ui.set.flashes, long); ear('thunder', { delay: late, vol: .4, vary: .1 }); };
/** All she sees is what the lightning shows her. */
function* dark() {
  D.chapter = 3; if (fresh(3)) { stage(3); him.at(...BESIDE).be('squat', 5, true).show(); him.want(CHEEK, 60); Object.assign(him.now, him.goal); player.pitch = -.46; start(function* () { yield fade(0, .6); }()); } hands(false); player.free = player.may = true; player.offset.y = LOW; words('stay'); D.dread = .5; D.fearGoal = .7; world.fresh.on = false; world.fresh.dot = true; world.moon = NIGHT; player.extra = 5 + Math.min(3, mercy()) * 2; const rule = watched(flashes, .3 + slip(mercy()));
  // A dot stays on the glass, until he puts it out
  const tip = V(NEW.screen[0], NEW.screen[1], NEW.screen[2] + .18), hand = him.hand = { L: { to: tip, turn: him.palm(Q(), 'L', V(-.6, -.1, -.8).normalize(), V(0, -1, 0)), k: 0 } }; him.target = PIC.fresh; yield 1; yield over(.5, k => { hand.L.k = ease(k); }); yield over(.12, k => { tip.z = NEW.screen[2] + .18 - .10 * k; }); ear('tik', { at: tip, vol: 1.1, near: .8 }); world.fresh.dot = false; yield .3; him.hand = null; yield .5; don.says = 1; don.look(null); don.shakes = 1; ear('whisper3', { at: don.where('mouth'), vol: 1, near: 1.2 }); say('promised'); yield 1.2; don.says = 0;
  // Over her, and on to where it ticks
  const sign = tells('still', 1); yield .7; him.shine = 1; him.target = camera.position; ear('knuckle', { at: him.where('head'), vol: 1.2, near: 2 }); world.face.distance = 1.5; const lights = lit(.02, .34, -.24); D.glow = .30; D.fear = 1; yield .3; also(sees(1.5)); yield .45; rule.looks = true; ear('sniff', { at: him.where('head'), vol: 1, near: 1 }); yield 1.4; him.want({ cock: 20 }, 3); yield 1.3; him.want({ cock: -8 }, 5); ear('brim', { at: him.where('head'), vol: .8, near: 2 }); him.target = V(...RINGED); yield .5; rule.looks = false; stop(sign); stop(lights); him.shine = 0; D.glow = 0; hint('breathe', 2.5);
  him.be('stand', 3); ear('coat', { at: [him.x, 1.2, him.z], vol: .9, near: 1.5 }); also(turnTo(CROWN[0], 1.3, CROWN[2], 1.7)); yield .5; him.be('stalk', 4); yield walks(round([[him.x, him.z], [-5.02, -4.6], [-5.08, -3.3], [-4.55, -2.25], BEHIND], 99, 99), 1.6); him.at(...BEHIND, PI); him.be('stand', 5); him.target = null; him.want({ watch: 0, look: 0, nod: 16 }, 5); don.fear = 1; yield .9;
  lightning(.8, .8); yield 1.7; don.says = 1; ear('please', { at: don.where('mouth'), vol: 1, near: 1.2 }); say('please'); yield 1; don.says = 0; him.be('lean', 3); him.want({ up: -.30, bend: 46, nod: 20, crane: 24 }, 3); const crown = skull(), both_ = him.hand = {}; for (const [S, q] of S2) both_[S] = { to: V(crown.x - q * .17, crown.y - .02, crown.z), turn: him.palm(Q(), S, V(q * .2, -.8, -.55).normalize(), V(q, 0, 0)), k: 1 }; yield .8;
  lightning(1, .7, 2.6); yield .95; don.shakes = 0; /* and it stops ticking */ now.quiet = true; yield 2.6; ear('wrapped', { at: [CHAIR[0], .9, CHAIR[1]], vol: 1, near: 1.6 }); him.hand = null; don.g.visible = false; sets.bundle.visible = true; him.be('carry', 5, true); him.at(-3.0, -2.9, -2.2); yield 1.5; ear('cushion', { at: [CHAIR[0], .5, CHAIR[1]], vol: .8, near: 1.4 }); start(function* () { yield over(14, k => { sets.sunk = 1 - ease(k); }); }()); yield .6;
  // The way one carries somebody who fell asleep before the television
  also(turnTo(-3.0, 1.35, -2.9, .8)); yield .55; lightning(1, 1.1, 2.4); yield 1.25; start(function* () { yield walks([[-3.0, -2.9], [-2.7, -2.0]], .5); }()); yield .6; ear('slipper', { at: [-2.6, .1, -1.5], vol: .8, near: 1.4 }); sets.slipper.visible = true; sets.slipper.position.set(-2.6, 0, -1.5); yield .8;
  // The ring
  if (player.still) hint('breathe', 3); /* he is far away now, and she needs her breath for what comes */ const p = RINGED, ring = sets.ring; ring.visible = true; ear('ringfall', { at: [p[0], .1, p[2]], vol: 1, near: 1 }); world.face.distance = 1.6; const light = world.face.position; also(turnTo(p[0], .1, p[2], .7)); yield .7; D.glow = .8; world.face.intensity = .1; D.zoom = 30; gleams(1); let q = 0; yield over(4.2, (k, dt) => { const [x, z] = rolls(k), v = 1 - .55 * k; q += dt * 14 * v; ring.position.set(x, lies(k) + .012 + .008 * (1 - k), z); ring.rotation.set(PI / 2 - .35 * k, 0, q); light.set(x, .42, z); const y = player.yawTo(x, z); player.yaw += clamp(around(y - player.yaw), -1.9 * dt, 1.9 * dt); player.pitch += (-.95 - player.pitch) * (1 - Math.exp(-2.2 * dt)); bed('ringroll', .8 * v, { at: ring.position, near: .7, fade: .05 })?.at(ring.position); }); bed('ringroll', 0, { fade: .05 }); ear('ringspin', { at: ring.position, vol: .9, near: .8 }); let w = 0; yield over(1.5, (k, dt) => { const lean = .75 * (1 - k) ** .7; w += dt * 2 * PI * Math.min(20, 6.5 * (1 - k + .001) ** -.72); /* as it sounds */ ring.rotation.set(lean * cos(w), 0, lean * sin(w)); ring.position.y = lies(1) + .003 + .0107 * sin(lean); }); D.zoom = 0; D.glow = .42; yield .3;
  // And he comes after it
  const sign2 = tells('still', 1.6), [rx, rz] = rolls(1), a = atan2(player.x - rx, player.z - rz), sx = rx - sin(a) * .95, sz = rz - cos(a) * .95, near = [rx - sin(a) * 1.05, rz - cos(a) * 1.05]; rule.late = 0; boards(sx - sin(a) * 1.5, sz - cos(a) * 1.5); yield .8; boards(sx, sz); sets.bundle.visible = false; him.at(sx, sz, a).be('squat', 5, true); him.want({ up: -.86, bend: 54, nod: 26, crane: 30 }, 60); Object.assign(him.now, him.goal); him.show(); him.shine = 0; him.target = V(rx, 0, rz); const claw = V(rx - sin(a) * .06, .035, rz - cos(a) * .06), one = him.hand = { R: { to: V(claw.x, .5, claw.z), turn: him.palm(Q(), 'R', V(sin(a) * .4, -.9, cos(a) * .4).normalize(), V(-sin(a), 0, -cos(a))), k: 1 } };
  also(turnTo(sx, .75, sz, 1.1)); yield over(.9, k => { one.R.to.y = lerp(.5, .035, ease(k)); }); ear('clawring', { at: claw, vol: 1.1, near: .8 }); rule.looks = true; yield .9; D.glow = .1; yield .4;
  // First one eye under the brim, then all of him
  const lights2 = lit(-.12); ear('knuckle', { at: him.where('head'), vol: 1, near: 1.5 }); him.shine = 1; him.target = camera.position; him.want({ nod: -40, crane: 44 }, 3); D.glow = .32; D.fear = 1; also(sees(1.6, -.06, 3)); yield 1.7; ear('sniff', { at: him.where('head'), vol: 1, near: .8 }); him.want({ cock: 14 }, 3); yield 1; him.hand = null; him.be('crawl', 2.6); him.want({ up: -.75, tip: 64, bend: 6, crane: 10, nod: -50, jaw: .05, snarl: .3, cock: 0 }, 2.6); ear('coat', { at: [him.x, .6, him.z], vol: .7, near: 1.2 }); also(over(1, k => { him.x = lerp(sx, near[0], k); him.z = lerp(sz, near[1], k); })); also(sees(2.2)); yield 1.9; him.want({ cock: 22 }, 2.6); yield 1.4; him.want({ cock: -18, jaw: .3 }, 3); ear('rasp', { at: him.where('head'), vol: .8, near: 1 }); yield 1.5;
  // Not tonight
  ring.visible = false; ear('clawring', { at: claw, vol: .6, near: .8 }); him.want({ jaw: 0, cock: 0 }, 6); him.shine = 0; D.glow = 0; stop(lights2); yield .5; rule.looks = false; stop(rule.task); stop(sign2); hint(null); him.hand = null; ear('coat', { at: [him.x, 1, him.z], vol: 1, near: 1.5 }); him.show(false); also(turnTo(LEAVES[0], 1.5, LEAVES[1], 1.3)); boards(-4, -3.6); world.toy.visible = true; yield .5; him.be('carry', 5, true); him.at(-3.2, -2.9, .9).show(); sets.bundle.visible = true; /* and with the old man across his arms he goes past the window */ yield walks([[-3.2, -2.9], [-2.7, -1.9], [LEAVES[0], LEAVES[1] - .5]], 1.5); yield face(LEAVES[0], 4, 5);
  him.at(LEAVES[0], LEAVES[1] - .5, 0).be('wide', 5, true).show(); lightning(1, 1, 1.6); yield .42; farm.burst(); farm.gust = 1; ear('smash', { at: [LEAVES[0], 1.4, -.1], vol: 1.3, near: 4 }); ear('wingopen', { at: [LEAVES[0], 1.6, 0], vol: 1.1, near: 4 }); player.shake = .7; D.fear = 1; const z1 = him.z; yield over(.4, k => { him.at(LEAVES[0], z1 + 3.4 * k * k, 0, .5 * k); }); him.show(false); sets.bundle.visible = false; goal('help'); for (const w of [.3, .5]) { ear('wing', { at: [-2, 4, 4], vol: 1, near: 5 }); yield w; } now.quiet = false; world.wind = .8; D.fearGoal = .3; also(over(1.5, k => { farm.gust = lerp(1, .8, k); })); yield 1.2; yield* leaves();
}

// ---------- and out ----------------------------------------------------------------------------------------------------------------------------------------
function* leaves() {
  D.chapter = 4; if (again(4)) { stage(4); return yield* waits(); } /* he only kills her in the van */ if (fresh(4)) { stage(4); start(function* () { yield fade(0, .9); }()); start(function* () { yield over(9, k => { sets.sunk = .8 * (1 - ease(k)); }); }()); } goal('help'); world.fill = 11; her.carry = 'torch'; D.torch = .62; hands(false); ear('latch', { vol: .5, rate: 1.5 });
  // It has been turning since he went. Where it comes from she learns much later (src/fair.js)
  const { x, y, z } = world.toy.position; also(turnTo(x, y, z, 1.5)); yield over(1.3, k => { player.offset.y = LOW * (1 - ease(k)); }); player.offset.y = 0; also(over(1.5, k => { D.zoom = 47 * ease(k); })); yield 1; say('hetook'); yield 2.6; also(over(.6, k => { D.zoom = 47 * (1 - ease(k)); })); yield .3; yield turnTo(...HANGS, 1.2); also(over(1.3, k => { D.zoom = 55 * ease(k); })); yield .8; say('sametoy'); yield 2.9; also(over(.7, k => { D.zoom = 55 * (1 - ease(k)); })); yield .4; hands(true); player.may = false; player.most = 9; goal('door'); D.dread = .3;
  yield* use('door', SPOT.door, .5); goal(null); hint(null); ear('vandoor0', { vol: 1 }); yield fade(1, .5); yield .35; ear('vandoor1', { vol: 1 }); yield .4; yield* waits();
}
/** Behind the wheel, and the engine runs. The yard is not empty yet. */
function* waits() {
  hands(false); her.carry = null; D.torch = player.offset.y = 0; van.sit(world.scene, ...VAN, PI, 1.1); world.vanAt(...VAN, false); Object.assign(van.cab, { coats: 1, belt: 1, dash: 1, radio: 0 }); Object.assign(world, { job: 'van', level: 1, fill: 1.2 }); LAMPS.van.wide = .6; words('stay'); player.may = true; player.extra = 8; /* whoever obeys from the first second needs it */ start(function* () { yield fade(0, .7); }()); yield 1.2;
  // He is still here. On the front of the house he is three floors high
  sets.bundle.visible = true; him.at(4.2, 9.9, -PI / 2).be('carry', 5, true).show(); him.shine = 0; him.target = null; D.fearGoal = .7; now.quiet = true; also(turnTo(1.2, 1.9, 9.9, 1.1)); yield go(.1, 9.9, 1.35, .1, true); yield face(...VAN, 3.4); ear('knuckle', { at: him.where('head'), vol: 1, near: 6 }); him.shine = 1; him.target = camera.position; D.fear = 1; also(over(1.2, k => { D.zoom = 20 * ease(k); })); also(turnTo(0, 1.7, 9.9, 1));
  { const sign = tells('far', 1), m = Math.min(4, mercy()); let calm = 0, t = 0, late = 0; yield dt => { t += dt; calm = player.still ? calm + dt : 0; if (player.still || t < .8 + .4 * m) return calm > 2; if (him.z < 12.4) him.z += (.85 - .12 * m) * dt; /* whoever cannot sit still gets a better look at him */ else if ((late += dt) > slip(m)) { stop(sign); kill(breaks, 'sits'); } return false; }; stop(sign); hint(null); }
  // Out of the light with him, along her side of the van, and there his steps stop. As long as he is that near the sign is true
  him.shine = 0; him.target = null; const near = [tells('far', 99), start(function* () { const most = 1 + slip(mercy()); let late = 0; yield dt => (late = player.still ? 0 : late + dt) > most; kill(breaks, 'sits'); }())]; also(over(.6, k => { D.zoom = 20 * (1 - ease(k)); })); const { slipper } = sets; let fell = false; yield (w => dt => { if (!fell && him.x < -.9) { fell = true; const x = him.x + .35, z = him.z - .1; slipper.visible = true; slipper.rotation.y = 1.15; start(function* () { yield over(.45, k => { slipper.position.set(x, 1.2 * (1 - k * k), z); }); ear('slipper', { at: slipper.position, vol: .9, near: 4 }); }()); } return w(dt); })(go(-2.7, him.z + 1.6, 1.6, .1, true)); him.show(false); sets.bundle.visible = false;
  const step = z => ear('claw', { at: [-2, .1, z], vol: 1.1, near: 3 }); also(turnTo(slipper.position.x, .22, slipper.position.z, .8)); also(over(1.1, k => { D.zoom = 48 * ease(k); })); step(13.6); yield .65; step(14.7); yield .65; step(15.8); yield .6; also(over(.8, k => { D.zoom = 48 * (1 - ease(k)); })); also(turnTo(-3, 1.7, 15.7, .8)); yield 1.4; /* nobody at her window. But the van gives, as if somebody got on */ ear('springs1', { at: [0, 2.4, 17.6], vol: 1, near: 3 }); ear('creak', { at: [0, 2.6, 17.2], vol: .9, near: 2 }); also(over(1.6, k => { van.cab.sway = [.10 * sin(k * 12) * (1 - k), -.16 * sin(k * 9) * (1 - k)]; player.pitch += .004 * sin(k * 12) * (1 - k); })); yield .5; near.forEach(stop); hint(null); goal(null); yield fade(1, 1); D.zoom = 0; LAMPS.van.wide = .27; van.out(); yield* travel(road, 0);
}

// ---------- what he does to her in here ------------------------------------------------------------------------------------------------------------------------
/** Her head has to follow the ball. Then it has to go to where the ball is. */
function* tunes() {
  sits(false); now.watches = now.bends = false; now.roams = him.face = null; D.glow = 0; const h = yield* seized(.34); let hold = clasp(h); ear('hiss', { at: him.where('head'), vol: .8 }); her.act('gasp'); yield over(.2, k => { hold(ease(k), lerp(2.4, 1, ease(k))); }); ear('dragged', { vol: 1 }); ear('rustle', { vol: 1 }); yield h.to({ roll: .5, pitch: -.5 }, .13); eyes.u.black.value = 1; yield .16;
  const [x, y, z] = OLD.screen; sets.fresh.visible && (world.fresh.on = false); world.job = 'old'; world.level = .6; world.old.put(false); world.old.on = true; ear('tubeon', { at: PIC.old, vol: 1, near: 2 }); Object.assign(match, new Match()); him.hand = him.face = null; world.face.position.set(x, y + .10, z + .60); world.face.distance = 1; world.face.intensity = .10; /* or his fingers are only black sticks before the glass */ Object.assign(h.pos, { x, y: y + .03, z: z + .70 }); Object.assign(h, { yaw: .28, pitch: 0, roll: 0 }); h.set(); him.at(x, z + 1.40, PI).be('lean', 9, true); him.want({ up: -.55, bend: 40, jaw: .1 }, 60); Object.assign(him.now, him.goal); him.target = PIC.old; him.shine = 1;
  hold = clasp(h, { at: [-.175, -.04, -.03], fingers: V(0, .24, -1), palm: s => V(s) }); hold(1); her.act('claws'); player.shake = .8; yield .08; eyes.u.black.value = 0; let t = 0, was = match.side; const nods = start(function* () { yield dt => { t += dt; now.fast = 1 + 1.9 * clamp((t - 1.4) / 2.6, 0, 1); h.yaw += (-match.x * .34 - h.yaw) * (1 - Math.exp(-(9 + 9 * now.fast) * dt)); h.roll = -match.x * .10 + .012 * sin(t * 40); h.set(); hold(1); if (match.side !== was) { was = match.side; ear('knuckle', { vol: .5 + .25 * now.fast, over: true }); } return false; }; }());
  yield 3; ear('rasp', { at: [x + .2, y + .1, z + 1.2], vol: 1, near: 1 }); him.want({ jaw: .5, snarl: 1 }, 5); world.old.mess = .5; yield .75; stop(nods); world.old.mess = 1; ear('dragged', { vol: .8 }); yield (w => dt => { hold(1); return w(dt); })(h.to({ z: z + .98, yaw: 0, pitch: .12 }, .26)); yield .14; // and back a little, for the swing
  yield (w => dt => { hold(1); return w(dt); })(h.to({ z: z + .12, y, pitch: 0, roll: 0 }, .16, k => k * k)); ear('tubeburst', { vol: 1.4, over: true }); ear('crunch', { vol: 1, over: true }); eyes.u.white.value = ui.set.flashes; eyes.u.gore.value = 1; world.old.on = false; player.shake = 2; yield .09; eyes.u.black.value = 1; eyes.u.white.value = 0; now.fast = 1; him.hand = null; him.show(false); yield .8;
}
/** The lamps go out. When they are back, only what he carried lies there. */
function* breaks() {
  const h = loose(62), { x, z } = h.pos, light = world.face, lamps = k => { world.lamps = van.cab.dash = k; }, lies = sets.bundle; D.zoom = 0; lamps(0); now.engine = 0; now.laid = true; him.hand = him.face = him.target = null; him.shine = 0; him.show(false); ear('tubeoff', { vol: 1 }); lies.position.set(.25, .40, 10.9); /* any nearer, and the dashboard hides him */ lies.rotation.set(-PI / 2, 0, .35);
  yield .12; ear('claw', { at: [-1.3, .1, 13.6], vol: 1.1, near: 4 }); yield .2; ear('claw', { at: [-1.8, .1, 15.4], vol: 1.1, near: 3 }); yield .22; lamps(1); yield .55;
  // Her own window
  const pane = V(x - .70, 1.63, z - .05), to = pane.clone(); him.show().at(x - 1.28, z - .05, PI / 2); him.target = camera.position; him.shine = 1; him.face = { to, k: 5 }; him.act('smash', 14); light.distance = 4; light.position.set(x - .30, 1.60, z + .13); light.intensity = .7; ear('hiss', { at: pane, vol: 1 }); yield over(.43, (_, dt) => h.look(him.where('head'), 11, dt));
  ear('smash', { at: pane, vol: 1.2, near: 3, over: true }); ear('shriek', { at: him.where('head'), vol: 1 }); eyes.u.red.value = .45 * ui.set.flashes; lightning(1, 1.2, .3); her.seat = null; her.act('push'); to.x = x - .46; him.face.k = 9; const x0 = him.x, hold = clasp(h, { at: [.178, -.085, -.185] }), held = (s, f) => over(s, (k, dt) => { f?.(k); h.look(him.where('head'), 18, dt); return hold(1); });
  yield over(.17, (k, dt) => { him.x = lerp(x0, x - 1.14, k); h.roll = .05 * sin(k * 40); h.look(him.where('head'), 20, dt); return hold(ease(k), lerp(1.8, 1, ease(k))); }); ear('gasp', { vol: 1 }); yield held(.42, () => { h.roll = .03 * sin(D.time * 50); });
  // Out she goes
  const a = h.pos.clone(), b = V(x - .96, 1.60, z - .37), z0 = him.z; ear('cloth', { vol: 1 }); ear('drop', { vol: .8 }); yield held(.4, k => { const e = k * k; h.pos.lerpVectors(a, b, e); h.pos.y += sin(k * 9) * .02; h.roll = -.24 * e; him.x = lerp(x - 1.14, x - 1.56, e); him.z = lerp(z0, z - .91, e); to.set(h.pos.x - .40, 1.66, h.pos.z - .30); }); him.want({ jaw: .1, snarl: .15, cock: 22 }, 6); yield held(.6);
  ear('snap', { vol: 1.2, over: true }); eyes.u.red.value = .55 * ui.set.flashes; eyes.u.blur.value = 1; const turn = h.to({ roll: -1.7, yaw: h.yaw - .6, pitch: -.1 }, .1, k => k); yield dt => { const done = turn(dt); hold(1); return done; }; her.limp = 1; her.doing = null; him.hand = him.face = null; light.intensity = .2; also(over(.6, k => { eyes.u.blur.value = 1 - k * .7; })); yield h.falls(.16, { x: x - 1, z: z - 1.85, roll: -1.46, pitch: .14 }); ear('thud', { vol: 1.1 }); him.be('stand', 4); yield* dies(1.5);
}
/** One stroke of lightning, then another, and each time he is nearer. */
function* flashes() {
  const h = loose(66), [x, , z] = h.pos.toArray(), a = h.yaw + PI, s = sin(a), c = cos(a); him.hand = him.face = null; him.shine = 0; D.glow = world.face.intensity = 0; him.show(false); sets.bundle.visible = false; ear('gasp', { vol: 1 }); player.shake = 1; yield .5;
  for (const [d, up, poses] of [[2.5, 0, ['stand', {}]], [1.5, 0, ['wide', { jaw: .3 }]], [.78, -.42, ['take', { jaw: 1, snarl: 1, bend: 34 }]]]) { him.at(x + s * d, z + c * d, a + PI).be('stand', 5, true); if (poses[0] === 'wide') him.be('wide', 5, true); if (poses[0] === 'take') him.act('take', 60); him.want({ up, ...poses[1] }, 60); Object.assign(him.now, him.goal); him.target = h.pos; him.show(); lightning(1, .3, .1); D.fear = 1; if (d < 1) { him.shine = 1; him.face = { to: V(x + s * .42, h.pos.y + .04, z + c * .42), k: 9 }; world.face.distance = 1.8; world.face.position.set(x + s * .15, h.pos.y - .1, z + c * .15); world.face.intensity = .55; ear('shriek', { at: him.where('head'), vol: 1 }); } yield (t => dt => { h.look(him.where('head'), 12, dt); if (d > 1) { const f = world.lightning; world.face.distance = 9; world.face.position.set(x - c * .9, h.pos.y + 1.1, z + s * .9); D.glow = world.face.intensity = 5 * f; } return (t += dt) > (d < 1 ? .6 : .40); })(0); if (d > 1) { him.show(false); D.glow = world.face.intensity = 0; yield .42; } }
  const hold = clasp(h); yield over(.12, k => { hold(ease(k), lerp(2, 1, k)); }); ear('stab', { vol: 1.2, over: true }); eyes.u.red.value = .6 * ui.set.flashes; eyes.u.gore.value = .8; eyes.u.black.value = 1; world.face.intensity = 0; yield .5; ear('choke', { vol: .9 }); her.limp = 1; him.hand = him.face = null; Object.assign(h.pos, { x: x - .1, y: .13, z }); Object.assign(h, { yaw: h.yaw, pitch: .16, roll: -1.42 }); h.set(); him.at(x + s * 1.1, z + c * 1.1, a + PI).be('carry', 5, true); him.show(); eyes.u.black.value = 0; eyes.u.gone.value = .3; lightning(.7, .8, .5); yield .5; yield* dies(1.3);
}

export const house = {
  id: 'house', needs: [...House.needs, van.needs], next: [road], map, starts: START, scenes: [knocks, comes, plugs, dark, leaves], stage, tick, air, bodies: [], now, echo: { yard: 'yard', porch: 'yard', hall: 'office', room: 'office' }, match, set, guest,
  get spot() { return { knock: SPOT.knock, counter: [START[2][0], 1.2, START[2][1]], plug: now.down ? SPOT.socket : SPOT.plug, door: SPOT.door }; },
  build(assets) { van.build(assets); world = this.world = new House(renderer, assets); ({ farm, sets, don } = world); sets.ring.traverse(o => { if (o.isMesh) o.material = o.material.clone(); }); sets.slipper.material = sets.slipper.material.clone(); sets.slipper.material.color.setScalar(2.4); /* brown felt on brown earth */
    plate = new T.Mesh(new T.BoxGeometry(.5, .28, .05), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); plate.position.y = 1.16; plate.castShadow = true; plate.visible = false; her.body.add(plate); /* no light under her arms: it made two white eyes in her shadow */ },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) {
    if (on) { const ray = new T.Raycaster(V(), V(0, -1, 0), 0, .5); lay = Array.from({ length: 41 }, (_, i) => { const [x, z] = rolls(i / 40); ray.ray.origin.set(x, .3, z); return ray.intersectObjects([farm.g, sets.fresh], true)[0]?.point.y ?? 0; }); }
    for (const o of [sets.fresh, sets.bundle, sets.slipper, sets.ring, world.toy]) o.visible = on; if (on) { van.sit(world.scene, ...VAN, PI); him.at(-4, -5, 0); farm.broken = true; world.flash(.5); } else van.out(); },
  reset() { her.reach(null, 0); player.offset.set(0, 0, 0); LAMPS.van.wide = .27; }, leave() { van.out(); her.bears(null, world.scene); her.shades = plate.visible = false; her.body.visible = false; him.show(false); D.lamp = null; },
  /** What becomes of her: now there are two of them before the picture. */
  grave() {
    const taken = D.chapter > 3; this.reset(); stage(2); if (taken) { don.g.visible = false; farm.broken = true; } her.bears(null, world.scene); sets.box.visible = false; sets.fresh.visible = false; her.shades = true; const x = -5.5, z = -6.12; her.body.visible = true; her.stand(0); her.sack(1); her.alive(0); D.showHer = { x, z, yaw: PI - .45, y: -.47, bob: 0 }; /* on her knees */ him.at(HE[0] + .12, HE[1] + .05, PI).be('squat', 5, true).show(); now.watches = true;
    const a = V(-3.35, 1.02, -6.72), b = V(-3.6, 1.12, -6.66); player.x = -3.4; player.z = -6.4; player.cine = { pos: a.clone(), look: V(-5.0, 1.12, -5.2), fov: 60, lamp: world.lamp() }; start(function* () { yield over(16, k => { player.cine.pos.lerpVectors(a, b, ease(k)); player.cine.lamp = world.lamp(); }); }());
  },
  way: (id, end) => id === 'plug' ? KNEEL : id === 'knock' ? [0, .9] : id === 'counter' ? [-2.7, -3.6] : id === 'door' ? [-1.75, 15.9] : [end[0], end[2]],
  /** Where he puts her when he has killed her here: in the yard, or among his old sets, where she has to pass. When only the lightning shows anything: her shadow on the curtain, until he goes out through it. The others wait in the yard. */
  kept: n => [...n < 1 ? [] : n < 3 ? [cross(-6.6, -3.55, ...OLD.at)] : n < 4 ? [{ at(o) { farm.who.value = -2.3; return o.visible = false; }, take(on) { if (!on) farm.who.value = 99; } }] : [], ...[[1.75, 8.2], [-2, 6.4]].map(p => cross(...p, 0, n && n < 4 ? 1 : 16))], /* at first she comes from the van, then from the house, and after that she sits in the van */ ground: (x, z) => z > 2.4 ? 'grit' : 'step', find: () => null,
  draw(dt) { world.update(dt, camera, match); if (sets.bundle.visible && him.g.visible && !now.laid) { const s = sin(him.yaw), c = cos(him.yaw); sets.bundle.position.set(him.x + s * .44, him.y + 1.12, him.z + c * .44); sets.bundle.rotation.y = him.yaw; } van.draw(dt); },
};
