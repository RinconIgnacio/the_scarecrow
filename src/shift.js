import { D, away, camera, clamp, ear, ease, fade, from, go, goal, hands, her, him, kept, looking, over, player, say, start, stop, tells, turnTo, use } from './director.js';
import { HIM, HOOKS, NODE, indoors } from './layout.js';
import { dice } from './load.js';
import { mill } from './mill.js';
import { ui } from './ui.js';
import { Watch } from './watch.js';

// One more box. No story and no end: the mill, him, one parcel after the other. Every one she gets out puts out a lamp and makes one thing worse.
// The loading door stands open, so everything that hangs moves a little in the draught, and after every box the motor turns over in the dark and the whole rail swings. Whoever does not is him.
const { abs, atan2, cos, hypot, max, min, sin } = Math, LIES = ['E1', 'M3', 'M1', 'W2', 'M4', 'handle', 'M5', 'lever', 'W5'], AISLES = Object.keys(NODE).filter(k => /^[WME]\d/.test(k)), pile = [], saved = { best: 0, nights: 0, at: [] }; // at: where he got her, the last three nights
const live = !/[?&](part|at)=/.test(location.search), keep = () => { if (live) try { localStorage.millMore = JSON.stringify(saved); } catch { } }; if (live) try { Object.assign(saved, JSON.parse(localStorage.millMore)); } catch { } ui.best = saved.best;
let roll, last, out = 0, mute = false, knock = 0, bar = HOOKS, posing = null, left = [], swung = -99, gone = null; // when the rail was last set swinging, and whose place on it he has taken

/** What gets worse while he walks. Every second time he hangs instead. */
const WORSE = {
  rail() { ear('metal', { at: [-12, 3, 1], vol: .8 }); start(function* () { yield over(3, k => mill.rolls(ease(k))); }()); },
  knocks() { knock = 3; },
  bell() { mute = true; ear('chimecrush', { at: [him.x, 1.6, him.z], vol: 1, near: 9 }); },
};
/** He hangs himself up beside the way to the next box: on an empty bar 3 to 7 metres from it, or on one of the two by the door. */
const joins = ([x, z]) => { const far = l => hypot(l.x - x, l.z - z), some = mill.crows.list.filter(l => l.kind === 'free' && l.floor && l.i !== HIM && far(l) > 3 && far(l) < 7), l = some[roll() * some.length | 0] ?? mill.crows.list[HOOKS + (roll() * 2 | 0)]; hangs(l.i); ear('hookup', { at: [l.x, 2.4, l.z], vol: 1.3, near: 6 }); };
/** Behind her the lamps go, and her torch with them. The motor turns over. When the light is back there is one lamp less and everybody swings. */
function* dark(p) {
  const { crows, world } = mill, light = k => { world.power(k); D.dim = k; }, lamp = world.bulbs[9 - out]; ear('poweroff', { vol: .8 }); for (const [k, t] of [[.4, .08], [.9, .1], [.1, .07], [0, .25]]) { light(k); yield t; }
  walks(); him.show(false); ear('metal', { at: [-12, 3, 1], vol: .8 }); yield over(.4, k => mill.rolls(k)); yield .7; yield over(.5, k => mill.rolls(1 - k)); if (out % 2) him.show(); else joins(p); yield .7;
  if (out < 2) for (const l of crows.list) if (l.floor) { crows.turn(l.i, atan2(9 - l.x, 18 - l.z)); crows.a[l.i] = crows.want[l.i]; } // the first time they all look at the door
  for (const l of crows.list) if (l.kind === 'body') crows.push(l.i, cos(l.yaw) * 2.1, -sin(l.yaw) * 2.1); swung = D.time; if (lamp) { lamp.on = 'out'; ear('relayoff', { at: [lamp.x, 3, lamp.z], vol: 1.1, near: 7 }); } ear('poweron', { vol: .5 }); for (const [k, t] of [[.6, .07], [.1, .12], [1, 0]]) { light(k); yield t; }
  if (out > 1 && out % 2) { if (!left.length) left = ['rail', 'knocks'].sort(() => roll() - .5); WORSE[left.shift()](); }
}
const says = () => { ear('speaker', { vol: .7 }); if (out < 4) ui.say('radio'); }; // say() of the director keeps quiet the second time. After three boxes she knows it by heart
const also = w => start(function* () { yield w; }());
const lays = (x, z) => { mill.props.box([x, 0, z]); shift.spot.lastbox = [x, .75, z]; her.carry = 'torch'; D.torch = 1; };
const free = () => { if (posing) stop(posing); posing = null; const l = mill.crows.list[bar]; if (l.kind === 'him') l.kind = bar < HOOKS ? 'free' : 'stand'; if (gone !== null) mill.crows.body(gone, true); gone = null; him.calm = 0; };
const hangs = n => { free(); D.watch = null; posing = start(mill.poses(bar = n)); };
/** Five corners of the hall, the deepest first, and never the same five. x, z: from where he is */
const walks = (x, z, now = true) => {
  free(); const way = Array.from({ length: 5 }, () => AISLES[roll() * AISLES.length | 0]).sort((a, b) => NODE[a][1] - NODE[b][1]), w = D.watch = new Watch(way, 0, indoors); if (z !== undefined) w.put(x, z, him.yaw); w.seed = 1 + roll() * 2e9 | 0; w.sharp = true; w.events = [];
  him.hand = him.face = him.target = null; him.at(w.x, w.z, w.yaw).be('stalk', 5, now).show();
};
/** The floor under the box gives, and the whole mill hears it. If he hangs, he gets down. */
const comes = (x, z) => {
  ear('heavy', { at: [x, .2, z], vol: 1.2, near: 6 }); ear('growl', { at: [him.x, 2, him.z], vol: 1, near: 5, delay: .7 }); if (mill.busy()) start(function* () { yield over(2, k => mill.rolls(1 - ease(k))); }());
  if (!posing) { D.loud = { x, z }; return; } stop(posing); posing = null; const at = [him.x, 1.8, him.z]; ear('rope', { at, vol: 1.3, near: 5 }); if (!mute) ear('chime', { at, vol: .8, near: 5 }); him.target = camera.position; him.shine = 1; him.be('notice', 7);
  start(function* () { yield 1.1; walks(him.x, him.z, false); D.loud = { x, z }; }());
};
function* brings([x, z], wakes) {
  lays(x, z); for (; ; wakes = false) {
    goal('lastbox'); yield* use('lastbox', shift.spot.lastbox, .35, 1.7); mill.props.box(null); her.carry = 'box'; D.torch = 0; ear('box', { vol: .5 }); if (wakes) comes(x, z);
    goal('out'); yield () => her.carry !== 'box' || player.z > 17.2; if (her.carry === 'box') return; // he took her, or she hung herself up: it lies at her feet
  }
}
function* night() {
  kept.clear(); saved.at.forEach(() => kept.add(shift, D.chapter)); const me = kept.list.at(-1), l = me && mill.crows.list[me.spot.n]; let p = l ? [l.x + sin(l.yaw) * .55, l.z + cos(l.yaw) * .55] : NODE[last = 'E1'];
  lays(...p); says(); hangs(HOOKS + (saved.nights && roll() < .5 ? 0 : 1)); if (!saved.nights) start(function* () { yield () => D.watch && away() < 7; tells('still', 1, 7); }()); yield fade(0, 1.6);
  for (; ;) {
    yield* brings(p, out || saved.nights); knock = 0; goal(null); her.carry = 'torch'; D.torch = 1;
    const b = mill.props.m.box.clone(), n = pile.push(b) - 1; b.visible = true; b.position.set(10.2 + n % 3 * .5, .04 + (n / 3 | 0) * .33, 19.4); b.updateMatrix(); mill.world.scene.add(b); ear('box', { at: [10.7, .3, 19.4], vol: .9 });
    out++; saved.best = ui.best = max(saved.best, out); keep(); const some = LIES.slice(1, 3 + out).filter(k => k !== last); p = NODE[last = some[roll() * some.length | 0]];
    if (out === 1) { hands(false); also(turnTo(9, 1.5, 4, 1)); } /* once she sees it go dark in there, and all of them swing */ yield .7; yield* dark(p); hands(true); yield .5; says(); if (out === 2 && !saved.nights) start(function* () { yield 3.4; say('swings'); }());
  }
}
export const shift = {
  __proto__: mill, id: 'shift', back: null, spot: { lastbox: null, out: [9, 1.2, 18.4] }, scenes: Array(6).fill(night), starts: Array(6).fill([9, 18.6, 0]), get out() { return out; }, // six times the same: the mill keeps its lamps, its rail and its television under the number 5
  stage() {
    mill.stage(5); mill.door('dock', 1); mill.rolls(0); mill.world.gloom = .5; mill.world.level.out = 0; mill.crows.gust(.4); out = knock = D.tries = player.extra = 0; D.stuck = null; D.hung = 0; D.met = saved.nights ? 2 : 0; mute = false;
    roll = dice(48271 * (saved.nights + 1)); left = Object.keys(WORSE); if (saved.nights) left.sort(() => roll() - .5); swung = -99;
  },
  reset() { free(); mill.reset(); for (const b of pile.splice(0)) b.removeFromParent(); for (const b of mill.world.bulbs) if (b.on === 'out') b.on = 'mill'; },
  leave() { this.reset(); mill.stage(0); mill.leave(); },
  busy: () => mill.busy() || D.time < swung + 14, // he does not go round calming all of them
  bright: () => mill.bright() * max(0, 9 - out) / 9, stares: () => him,
  mood(w) { w.pace = min(1.5, 1 + .04 * out); w.looks = min(7.4, 2 + .45 * out); w.keen = min(1.3, .85 + .05 * out); w.mild = out < 5 ? 1 : 0; },
  tick(dt) {
    mill.crows.gust(clamp((D.time - swung - 7) / 12, 0, .4)); // the draught would only slow them down
    if (her.carry === 'box') { player.use = false; if (player.bar) lays(player.bar.x, player.bar.z); else if (knock && player.moves && (knock -= dt) <= 0) { knock = 6; ear('cartonknock', { vol: 1 }); D.loud = { x: player.x, z: player.z }; } }
    if (posing) { mill.crows.settle(bar, 1); if (gone !== null && player.bar) mill.crows.settle(player.bar.n, 3); /* the end of her own bar would sweep across him */ D.fearGoal = away() < 5 ? .55 : .2; } else if (D.watch && !D.cutting) him.shine = /hunt|inspect|glance/.test(D.watch.state) ? 1 : .6; mill.tick(dt);
  },
  bar: () => mill.crows.free(roll() * 18 - 9, player.z - 6, 99, l => l.i < HOOKS && l.z < player.z - 2 && from(l.x, l.z) < 9) ?? mill.find(player.x, player.z, 99), // always further in than she was: being hung up must not be a lift to the door
  /** The third time in a night he does not go. Two steps, the lamps go out, a rope takes a weight, and he hangs on the hook beside hers. */
  stays(b) {
    if (D.hung % 3) return false; const { crows, world } = mill, l = [b.n + 1, b.n - 1].map(i => crows.list[i]).find(l => l && l.i < HOOKS && l.i !== HIM && l.floor && abs(l.z - b.z) < .1 && l.kind === 'body' && !crows.lent.has(l.i)); if (!l) return false;
    free(); D.watch = null; player.may = false; crows.body(gone = l.i, false); him.be('stalk', 3); start(function* () {
      const at = [l.x, 2.2, l.z], s = sin(b.yaw), c = cos(b.yaw); yield go(l.x + s * .8, l.z + c * .8, 1.2, .1, true); for (const [k, t] of [[.4, .07], [.9, .09], [0, .5]]) { world.power(k); D.dim = k; if (!k) { ear('hookup', { at, vol: 1.3, near: 4 }); hangs(l.i); crows.body(gone = l.i, false); } yield t; }
      ear('rope', { at, vol: 1.2, near: 3 }); crows.push(l.i * 2 - b.n, 0, -1.4); player.jolt = .3; for (const [k, t] of [[.6, .06], [.1, .1], [1, 0]]) { world.power(k); D.dim = k; yield t; } if (player.bar) { player.yawRange = 1.35; yield turnTo(l.x + s * .25, 1.72, l.z + c * .25, 1.1); yield .5; } player.may = true;
    }()); return true;
  },
  again(b) { mill.again(b); if (her.carry === 'box') lays(b.x, b.z); },
  on(name, p) { if (!mute) mill.on(name, p); },
  kept: () => saved.at.map(p => mill.onRail(...p)),
  grave() { const tally = [out, saved.best]; saved.nights++; saved.at = [...saved.at, [player.x, player.z]].slice(-3); keep(); mill.grave(); return tally; },
};
