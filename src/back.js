import * as T from 'three';
import { D, V, again, ahead, around, bed, camera, clamp, ear, ease, eyes, fade, goal, her, him, hint, lerp, mercy, over, player, push, say, sound, start, tells, travel } from './director.js';
import { clasp, kill, loose } from './kill.js';
import { PI, Pile, soft } from './kit.js';
import { HANG, makeMap } from './map.js';
import { FAST, RIGHT, road, rolls, route, sits } from './road.js';
import { fair } from './fair.js';
import { dings } from './ninth.js';
import { Teo } from './teo.js';
import { ui } from './ui.js';
import { van } from './van.js';

// The same road the other way. Two coats hang in the mirror, and only one of them is a coat. Her hands on the wheel are what moves.
/** Where he looks into the cab, metres down the road, and for how many seconds. Two eyes far back in the mirror; his face, and no other light; his hand on the belt. Then the road turns, the raincoat swings, and he has something better to look at. */
export const LOOKS = [{ at: 168, s: 2.6 }, { at: 342, s: 4.4 }, { at: 528, s: 6.8 }];
const TURN = 95, ends = l => l.at + l.s * FAST, BENDS = [[45, 125, .55], ...LOOKS.map((l, i) => [ends(l), ends(l) + TURN, i % 2 ? .55 : -.5])], LONG = 815, HOME = LONG - 74, { bend, light } = route(BENDS, LONG);
const WARN = 1.35, PULL = .014, LETS = .0215; // seconds from the crack of his neck to his eyes, and how far the van turns to the right with her hands on the wheel and without them
const MIRROR = V(.235, .197, -.499), HOLE = V(.4, -.02, .556), COAT = V(.3, .1, 1.6), p = V(), q = new T.Quaternion(), a = V(), b = V(); // in the cab, from her eyes: the mirror, the little window behind them, what hangs in the back
/** His hand in the cab, as she sees it: where the tips of its claws are, where they point, where the palm looks, how far it is shut, and how far in front of it its light is */
const CLAW = { hole: [.42, .02, .54, .1, -.1, -1, 0, -1, .1, 0, 0], shoulder: [.72, -.17, -.10, .25, -.35, -1, 0, -1, .3, .1, 0], arm: [.60, -.40, -.12, 0, -.75, -.65, 1, -.1, -.1, .15, 0], hip: [.60, -.57, -.03, 0, -.9, -.4, 1, 0, 0, .2, 0], button: [.64, -.645, 0, .05, -.85, -.5, .2, -.5, .85, .25, 0], collar: [.84, -.13, -.22, .7, -.15, -.7, -.3, -.3, .9, .6, .12] };
const now = { looks: false, off: false, claw: null, hat: 0, post: 0 }, { sin, cos } = Math; // looks: his eyes are on her. off: the van has left the road. claw: his hand is in here with them. hat: the belt is open, and with every ding it comes up a little
let world, teo, stakes;
const inside = (v, out = p) => van.cab.g.localToWorld(out.copy(v)), at = v => { const o = inside(v); return [o.x, o.y, o.z]; }, also = w => start(function* () { yield w; }());
/** Her head turns there by itself, but she can still look elsewhere. */
const eyesTo = (yaw, s, pitch = 0) => over(s, (k, dt) => { player.yaw += around(yaw - player.yaw) * (1 - Math.exp(-3.4 * dt * sin(k * PI))); player.pitch += (pitch - player.pitch) * (1 - Math.exp(-2.4 * dt)); });

function stage(n) {
  sits(n || D.again ? LOOKS[n].at - 64 : 0); D.chapter = n; ui.rule(true); Object.assign(D, { taught: true, dread: .35 }); player.may = true; Object.assign(now, { looks: false, off: false, claw: null, hat: 0, post: 0 }); stakes.position.set(0, 0, 0); her.body.visible = stakes.visible = false;
  Object.assign(van.cab, { coats: 2, belt: 1, wakes: +(n > 0), eyes: n ? .5 : 0, turns: +(n > 0), holds: +(n > 0), leans: 0, cocks: 0, bulb: 1 }); van.beside(); Object.assign(teo, { fear: .7, shakes: .4, hand: null, torch: 0, box: false }); teo.look(null);
}

// ---------- the drive ------------------------------------------------------------------------------------------------------------------------
const drive = n => function* () {
  if (n || again(0)) { start(function* () { yield fade(0, .7); }()); goal('back'); hint('left', 4); } else yield* sets();
  for (let i = n; i < LOOKS.length; i++) { D.chapter = i; yield* looks(i); } yield* comes();
};
function* sets() {
  start(function* () { yield fade(0, 1.8); }()); yield 1.4; goal('back'); hint('steer', 5);
  // The first bend: one of them swings. Nobody says a word about the other one
  yield () => road.far.way > 78; ear('chime', { at: at(COAT), vol: .8, rate: .8 }); D.fearGoal = .4; teo.look(inside(MIRROR)); yield 2; teo.look(null);
}
/** He looks into the cab, for as long as the road is straight. */
function* looks(n) {
  const cab = van.cab, l = LOOKS[n], slack = (n ? .45 : .85) /* the first time she has to find the key */ + mercy() * .22; if (n === 1) yield* nearer(l); yield () => road.far.way > l.at - WARN * FAST;
  ear('knuckle', { at: at(HOLE), vol: 1.4, near: 3 }); ear('creak', { at: at(HOLE), vol: .7, near: 3 }); goal('stay'); D.fearGoal = .8; teo.fear = 1; teo.be('stiff', 7); also(over(.9, k => { cab.wakes = Math.max(cab.wakes, ease(k)); cab.turns = Math.min(cab.turns, 1 - ease(k)); cab.holds = Math.min(cab.holds, 1 - k); })); if (n) { hint(null); tells('still', .4); } else { hint('still', 99); say('awake'); }
  if (!n) { also(eyesTo(-.2, 1.1, .15)); start(push(17, 1.2)); } if (n === 1) { const c = cab.leans; lamps(.3, .9, .1, .5, 0); also(eyesTo(-.4, 1.1, .27)); start(push(30, 1.2)); start(function* () { yield over(.8, k => { cab.leans = lerp(c, .8, ease(k)); }); also(over(l.s, k => { if (now.looks) cab.leans = lerp(.8, 1, ease(k)); })); yield WARN + 1; ear('creak', { at: at(HOLE), vol: .9, near: 2 }); yield over(1.5, k => { if (now.looks) cab.cocks = .42 * ease(k); }); }()); }
  yield () => road.far.way > l.at; cab.eyes = 1; now.looks = true; D.fear = 1; ear('hiss', { at: at(HOLE), vol: .9, near: 2 }); if (n > 1) start(reaches(l));
  let bad = 0; yield dt => { bad = player.still ? Math.max(0, bad - dt) : bad + dt; return bad > slack || road.far.way > ends(l); }; if (bad > slack) { kill(grabs, player.gasp ? 'air' : 'wheel'); yield () => false; }
  // The road turns, and something swings
  now.looks = false; goal('back'); if (!n || mercy()) hint('turn', 3); else start(function* () { yield .7; if (van.turn > -.2) hint('turn', 3); }()); if (n === 1) lamps(.7, 0, .9, .2, 1); also(eyesTo(0, .8, -.06)); { const z = D.zoom, c = cab.leans, o = cab.cocks; also(over(.8, k => { D.zoom = z * (1 - ease(k)); cab.leans = c * (1 - ease(k)); cab.cocks = o * (1 - ease(k)); })); } D.fearGoal = .45; ear('coat', { at: at(COAT), vol: 1, near: 3 }); also(over(.8, k => { cab.turns = ease(k); cab.eyes = 1 - .5 * k; })); yield .5; teo.be('sit', 3); also(over(.9, k => { cab.holds = ease(k); })); yield 1.4;
}
/** The headlights go out or come back, and never at once. */
const lamps = (...ks) => start(function* () { for (const k of ks) { road.tar.lights(k); world.head.intensity = 80 * k; ear('tik', { at: [.4, .8, -1.2], vol: .7, near: 2 }); yield .08; } }());
/** Twice the lamp behind them goes out for a blink. Every time it comes back he hangs nearer. */
function* nearer(l) {
  const cab = van.cab; for (const [s, k] of [[5.2, .32], [2.9, .62]]) { yield () => road.far.way > l.at - s * FAST; ear('tik', { at: at(HOLE), vol: 1, near: 3 }); cab.bulb = 0; yield .26; cab.leans = k; if (k > .5) cab.turns = cab.eyes = 0; cab.bulb = .5; yield .06; cab.bulb = 0; yield .07; cab.bulb = 1; D.fearGoal = .4 + .5 * k; ear('chime', { at: at(HOLE), vol: .3 + .3 * k, near: 3 }); }
}
/** His hand comes through the little window, and it does not want her. It walks down Teo's arm to the red button beside her leg, and opens the belt that she has closed. That is where she looks, and not at the road. */
function* reaches(l) {
  const cab = van.cab, c = now.claw = [...CLAW.hole], hand = { to: V(), turn: new T.Quaternion(), k: 1 }, on = () => at(p.fromArray(c)), goes = (to, s) => { const was = [...c]; return over(s, k => { k = ease(k); for (let i = 0; i < c.length; i++) c[i] = lerp(was[i], CLAW[to][i], k); }); };
  const sees = (yaw, pitch, zoom, s) => { const z = D.zoom; also(over(s, (k, dt) => { const e = 1 - Math.exp(-6 * dt * sin(k * PI) / s); player.yaw += around(yaw - player.yaw) * e; player.pitch += (pitch - player.pitch) * e; D.zoom = lerp(z, zoom, ease(k)); })); }, tap = (v = .8) => { ear('claw', { at: on(), vol: v, near: 2 }); };
  behind(.68, .17); him.at(him.x, him.z, him.yaw).show().be('stand', 9, true); him.want({ bend: 10, crane: 4 }, 9); him.target = null; him.shine = 0; him.hand = { L: hand }; D.glow = .5; sees(-1.17, -.24, 3, 1.1); yield .25; tap(); ear('rustle', { at: on(), vol: .8, near: 2 }); yield goes('shoulder', .9); ear('cloth', { at: on(), vol: .7, near: 2 }); teo.shakes = 1; yield .6;
  // One claw after the other, as if it were counting
  sees(-1.24, -.48, 6, 1.2); yield goes('arm', .45); tap(.6); yield .22; yield goes('hip', .4); tap(.6); yield .22; D.glow = .75; sees(-1.30, -.66, 24, .7); yield goes('button', .35); tap(); yield .75;
  // Click. She knows that sound
  yield over(.07, k => { c[1] = CLAW.button[1] - .012 * k; }); ear('buckle', { at: on(), vol: 1.1, near: 2 }); yield over(.8, k => { cab.belt = 1 - ease(k); }); ear('springs', { at: on(), vol: .6, near: 2 }); start(dings(() => now.hat && (now.hat += .11)));
  D.glow = .34; sees(-1.17, -.12, 4, .8); yield goes('collar', .4); ear('mangasp', { at: on(), vol: 1.1, near: 2 }); ear('cloth', { at: on(), vol: 1, near: 2 }); teo.be('sit', 9); teo.look(camera.position); teo.hand = { L: { to: V(), k: 0 }, R: { to: V(), k: 0 } }; let k = 0;
  const seat = cab.seat, up = CLAW.collar; yield dt => { k = Math.min(1, k + dt * 2.6); const e = ease(k), j = .006 * sin(D.time * 31) * e; teo.g.position.set(seat.x - .03 * e, seat.y + .13 * e + j, seat.z + .11 * e); teo.g.rotation.x = -.16 * e; c[1] = up[1] + .12 * e + j; c[2] = up[2] + .13 * e; for (const S of ['L', 'R']) { teo.hand[S].k = e; teo.hand[S].to.copy(hand.to); } return !now.looks; };
  // The raincoat swings. That is worth more than either of them
  D.glow = .07; ear('springs', { at: on(), vol: 1, near: 2 }); teo.hand = null; teo.look(null); start(goesBack()); const y = teo.g.position.y; yield over(.2, k => { teo.g.position.y = lerp(y, seat.y, k * k); teo.g.position.z = lerp(teo.g.position.z, seat.z, k); teo.g.rotation.x = -.16 * (1 - k); }); ear('cough', { at: on(), vol: .8, near: 2 }); player.jolt = .3;
  function* goesBack() { yield goes('hole', .5); now.claw = him.hand = null; him.show(false); world.face.position.set(.2, 1.58, -.25); }
}
/** One light, and it is hers. He hangs down his head again, as if nothing had ever been the matter with him. But nobody is buckled in. */
function* comes() {
  const cab = van.cab; ahead(fair); yield .3; also(over(1.1, k => { cab.wakes = 1 - ease(k); cab.eyes = .5 * (1 - k); cab.holds = 1 - k; })); also(eyesTo(-.27, 1.4, .19)); start(push(24, 1.5)); yield 1.2; now.hat = .01; yield () => road.far.way > HOME; goal(null); hint(null); yield fade(1, 1.6); yield* travel(fair, 0);
}

// ---------- what he does to her here -----------------------------------------------------------------------------------------------------------------
/** Through the little window, and round her head from behind. In the mirror she can see whose hand it is. */
function* grabs() {
  const cab = van.cab, glass = inside(MIRROR, V()); cab.wakes = cab.eyes = 1; cab.turns = cab.holds = 0; ear('shriek', { at: at(HOLE), vol: 1.2, near: 3, over: true }); player.jolt = 1.3; const h = loose(60); const x0 = h.pos.clone(), near = inside(V(.05, .035, -.13), V()), was = cab.leans; yield over(.42, (k, dt) => { cab.leans = lerp(was, 1, ease(k)); h.pos.lerpVectors(x0, near, ease(k)); player.cine.fov = 60 - 14 * ease(k); h.look(glass, 11, dt); });
  ear('smash', { at: at(HOLE), vol: 1.1, near: 2, over: true }); ear('gasp', { vol: 1 }); player.shake = 1.4; behind(); him.at(him.x, him.z, him.yaw).show().be('lean', 9, true); him.target = null; him.shine = 0; const hold = clasp(h, { only: 'R', at: [.150, -.055, .045], fingers: V(0, .18, -1) }), z = h.pos.z; const light = D.world.face; light.position.copy(inside(V(0, -.10, -.18))); light.intensity = .42;
  yield over(.2, (k, dt) => { player.cine.fov = lerp(46, 52, ease(k)); hold(ease(k), lerp(1.7, 1, ease(k))); h.look(glass, 11, dt); }); her.act('claws'); sound.hush(.35, .3); ear('choke', { vol: 1 });
  him.want({ cR: .72 }, 1.6); yield over(.95, (k, dt) => { h.pos.z = z + .10 * ease(Math.min(1, k * 2.4)); h.look(glass, 9, dt); h.roll = -.10 * ease(k) + sin(D.time * 33) * .006; h.set(); behind(); return hold(1); }); ear('creak', { vol: 1, over: true }); him.want({ cR: .8 }, 6); yield over(.3, () => hold(1));
  ear('snap', { vol: 1.2, over: true }); eyes.u.red.value = .6 * ui.set.flashes; eyes.u.blur.value = 1; const turn = h.to({ yaw: h.yaw - 2, roll: .9, pitch: -.2 }, .1, k => k); yield dt => { const done = turn(dt); hold(1); return done; }; yield .1; eyes.u.black.value = 1; sound.hush(.12, .05); now.off = true; yield .25; ear('crunch', { vol: 1, over: true }); yield .25;
}
/** He stands in the back, right behind the little window. */
const behind = (z = .86, x = HOLE.x) => { inside(b.set(x, 0, z)); him.x = p.x; him.z = p.z; him.yaw = van.yaw; };
/** Off the road. Then it is quiet, the lamp behind them comes back, and in the crooked mirror somebody opens his eyes. */
function* crash() {
  const cab = van.cab, glass = inside(MIRROR, V()), h = loose(72), y = h.pos.y, was = h.pitch; ear('post', { vol: 1.4, over: true }); player.shake = 2; yield over(.5, k => { h.roll = -.42 * k * k; h.pitch = was - .25 * k + .05 * sin(k * 40); h.yaw -= .012; h.pos.y = y - .10 * k; return h.set(); }); ear('smash', { vol: 1.3, over: true }); ear('thud', { vol: 1.3, over: true }); ear('crunch', { vol: 1, over: true }); eyes.u.black.value = 1; now.off = true; sound.hush(.03, .05);
  yield 1.1; ear('chime', { vol: .9, over: true }); lamps(0); Object.assign(cab, { wakes: 1, leans: .6, eyes: 0, turns: 0, holds: 0 }); h.pos.copy(inside(b.set(.09, -.02, -.06))); h.roll = -.32; player.cine.fov = 44; h.look(glass, 99, 1); yield over(.9, k => { eyes.u.black.value = 1 - ease(k); }); ear('springs', { vol: .7, over: true }); yield .3;
  cab.eyes = 1; ear('hiss', { vol: 1, over: true }); yield over(.6, (k, dt) => { cab.leans = .6 + .4 * ease(k); player.cine.fov = 44 - 16 * k * k; h.roll = -.32 + .06 * k; return h.look(glass, 9, dt); }); yield .2; eyes.u.black.value = 1; yield .2;
}

// ---------- once a frame ---------------------------------------------------------------------------------------------------------------------------------
function tick(dt) {
  teo.update(dt); if (!van.seated) return; const { way, off } = road.far, l = LOOKS[clamp(D.chapter, 0, 2)], held = player.still && !D.cutting; if (now.off) { van.speed = 0; return; }
  // Nobody holds the wheel. As long as he looks it goes no further than the gravel, whatever she did, and after that she has a second and a half
  const pull = held ? clamp((.66 - off) / Math.max(4, ends(l) - 25 - way), 0, LETS) : PULL; rolls(dt, van.steer(dt, !held && !D.cutting && eyes.u.black.value < .5), bend(way), pull, way > ends(LOOKS[1]) ? light(way) : null);
  if (off > .82 && Math.floor(way / 50) !== now.post) { now.post = Math.floor(way / 50); ear('post', { at: [2.5, 1, -.6], vol: 1, near: 3 }); } if (off >= RIGHT - .005 && way < HOME && !D.cutting && D.state === 'play') kill(crash, way < LOOKS[0].at ? 'steer' : 'left');
  if (now.claw && him.hand?.L) { behind(.68, .17); /* closer than the wall lets him be: nobody can see that from here */ him.y = -.07; const o = him.hand.L, c = now.claw; a.set(c[3], c[4], c[5]).normalize(); o.to.copy(inside(b.set(c[0], c[1], c[2]).addScaledVector(a, -.28))); him.palm(o.turn, 'L', a, b.set(c[6], c[7], c[8]).normalize()); him.want({ cL: c[9] }, 20); world.face.position.copy(inside(b.set(c[0] - .1 - c[10], c[1] + .3 - c[10], c[2] - .1 - c[10]))); her.h = Math.max(0, her.h - dt * 5); /* her shoulder stays down, or it would hide the button */ }
  // Two empty posts, where the headlights come back
  if (D.chapter === 1) { const d = ends(LOOKS[1]) + 24 - way; stakes.visible = d < 60 && d > -8; stakes.position.set(bend(way) / 260 * d * d - off, 0, -STAKES[0][1] - d); }
}

/** Whom he has killed here stands at the roadside, at so many metres, and the headlights find her. */
const beside = m => ({ at(o) { const { way, off } = road.far, d = Math.max(0, m - way); o.position.x = 3.7 - off + bend(way) / 260 * d * d; o.position.z = way - m; o.rotation.y = -.35; } });
export const back = {
  id: 'back', grabs, needs: [Teo.needs, van.needs, { tex: ['c-wood', 'c-wood_n'] }], uses: [road], next: [fair], map: makeMap({ ROOM: { cab: { x0: -9, x1: 9, z0: -9, z1: 9, h: 2 } } }), spot: {}, starts: LOOKS.map(() => [0, 0, 0]), scenes: LOOKS.map((_, i) => drive(i)), stage, tick, bodies: [], kept: n => [-22, -31, -40].map(m => beside(LOOKS[n].at + m)), echo: { cab: 'office' }, now, ends, road, get van() { return van; }, get teo() { return teo; },
  build(assets) {
    world = this.world = road.world; van.build(assets); teo = van.mate(assets); stakes = new T.Group(); const wood = new Pile(), m = new T.MeshStandardMaterial({ map: assets.tex['c-wood'], normalMap: assets.tex['c-wood_n'], color: 0x8d877c, roughness: .95 });
    for (const [x, z, yaw] of STAKES) { const s = sin(yaw), c = cos(yaw), X = x - s * .16, Z = z - c * .16; wood.box(X, 1.1, Z, .1, 2.2, .1); wood.bar([X - c * .8, HANG.bar, Z + s * .8], [X + c * .8, HANG.bar, Z - s * .8], .05); } const o = new T.Mesh(wood.geometry(), m); o.castShadow = o.receiveShadow = true; stakes.add(o); stakes.visible = false; world.scene.add(stakes);
  },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { van.cab.mirror(on); if (on) { him.at(2, -6, 0); stakes.visible = true; van.cab.leans = 1; } else { stakes.visible = false; van.out(); } },
  reset() { van.out(); him.hand = him.face = null; }, leave() { van.out(); him.show(false); teo.g.visible = stakes.visible = her.body.visible = false; world.head.intensity = 0; road.tar.lights(0); },
  /** The next one who comes along here sees her at the side of the road, and somebody before the post that is still free, with the moon right behind his hat. Then the headlights give out, and he looks up. */
  grave() {
    stage(0); van.out(); road.tar.g.position.x = 0; road.tar.s = 30; /* elsewhere a white kerb post hides her legs, or a telegraph pole grows out of his hat */ road.tar.lights(.4); world.head.intensity = 32; teo.g.visible = false; stakes.visible = true; const [[x, z, yaw]] = STAKES; her.body.visible = true; her.stand(1); her.sack(1); her.alive(0); her.body.position.set(x, HANG.lift, z); D.showHer = { x, z, yaw }; him.show().at(3.94, -8.73, -.7).be('hook', 5, true); him.hand = null; him.shine = 0; him.calm = 1; him.target = null; eyes.u.sack.value = 0;
    player.x = 0; player.z = 0; const from = V(.68, 1.08, -4.82), to = V(1.19, 1.16, -5.43); /* along the line to the moon */ player.cine = { pos: from.clone(), look: V(7.72, 1.57, -11.17), fov: 46 }; start(function* () { yield over(14, k => { player.cine.pos.lerpVectors(from, to, ease(k)); }); }()); start(function* () { yield 1.5; lamps(.1, .5, .06, .3, .13); yield .3; ear('knuckle', { at: him.where('head'), vol: 1 }); him.want({ nod: 0, crane: 14, watch: 1, cock: 14 }, 8); him.target = camera.position; him.shine = 1; ear('rasp', { at: him.where('head'), vol: .8 }); }());
  },
  air() { const { off } = road.far; bed('driving', now.off ? 0 : .75); bed('gravel', now.off ? 0 : soft(off, .5, .8) * .9, { fade: .25 }); bed('wind', now.off || D.showHer ? .3 : 0); bed('crickets', D.showHer ? .25 : 0); },
  ground: () => 'step', find: () => null, draw(dt) { road.tar.run(now.off || D.showHer ? 0 : FAST * dt, dt); van.draw(dt); },
};
const STAKES = [[2.7, -9.8, .28], [4.9, -10.1, .1]]; // x, z, which way they look
