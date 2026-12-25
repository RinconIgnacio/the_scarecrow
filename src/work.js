import * as T from 'three';
import { D, V, again, ahead, around, away, bed, camera, clamp, cut, ear, ease, eyes, face, fade, fresh, from, go, goal, hands, her, him, hint, lerp, looking, mercy, over, player, renderer, say, start, stop, travel, turnTo, use, wall } from './director.js';
import { Keeper, ROWS } from './keeper.js';
import { WAYS, kill } from './kill.js';
import { mill } from './mill.js';
import { HEARD, ROUND, SITS, Tailor } from './tailor.js';
import { ui } from './ui.js';
import { cross } from './kept.js';
import { KILLS, clears, shows } from './work-kills.js';
import { BOBBINS, DOOR, DOORS, EMPTY, HE, HER, NEEDLE, NOTES, OPEN, PLATFORM, ROPE, SEATS, SPOT, STARTS, UPRIGHT, map, ways } from './work-map.js';
import { Work } from './work-world.js';

// His workshop under the mill. She sits at his Sunday table, and he sews with his back to her.
// One law for all of it: while he hums he does not look up. When the needle stops, she holds still. He goes about here by his own rules (keeper.js), what his hands do is in tailor.js, how he kills here in work-kills.js. The story only gives him reasons to get up.
const { PI, abs, atan2, cos, exp, floor, hypot, max, min, round, sign, sin } = Math, also = w => start(function* () { yield w; }()), now = {}, keeper = new Keeper(), needle = keeper.needle, room = () => map.roomAt(player.x, player.z), hisRoom = () => map.roomAt(him.x, him.z) ?? '', after = s => { const t0 = D.time; return () => D.time - t0 > s; };
let world, shop, gear, kin, tl = null, freed = [0, 0], sat = false, far_ = 0; // tl: his hands. far_: how far she had come in the last scene, 1: the old man is loose, 2: the first strand is cut. freed: how much of her sleeves she had pulled out when he killed her. sat: tonight he has sat in her chair already
const REST = [-.47, 1.32, -4.12], CUFF = [V(...SPOT.sleeves), V(...SPOT.sleeveR)], OLD = [.95, .8, .9]; // where his small lamp stands when he does not need it, her two cuffs, and where the old man knocks

// ---------- what the scenes are made of ---------------------------------------------------------------------------------------------
const hear = (cue, at) => { const h = HEARD[cue]; if (h) ear(h[0], { vol: h[1], near: h[2], at }); };
/** Everything out of his hands, at once. */
const bare = () => { tl.stop(); tl.lamp = 0; tl.held = {}; tl.lays = []; for (const h of tl.hands) Object.assign(h, { k: 0, goal: null, own: 0 }); him.hand = him.face = him.foot = him.target = null; };
function stage(n, keep = D.again) {
  const sits_ = n === 0 || n === 6; if (!tl) { tl = work.tl = new Tailor({ him, gear, kin }); tl.on = hear; } bare(); if (!keep) { freed = [0, 0]; sat = false; far_ = 0; }
  D.chapter = n; Object.assign(D, { torch: 0, storm: 0, stormGoal: 0, sacked: false, taught: n > 0 || D.again, dread: .15, watch: null, glow: 0 }); ui.rule(n > 0 || D.again); her.sack(0); her.stand(0); her.alive(1); her.reach(null, 0); her.carry = null; her.seat = null;
  Object.assign(world, { run: 1, drum: 0, day: [0, 0, 0, .35, .5, .75, 1][n] ?? 1, car: 0, light: null, aim: null, dims: 1, all: false, jumps: true }); Object.assign(shop, { sewn: 0, hatch: 0 }); for (const k of DOORS) { shop.doors[k] = 0; map.open[k] = false; ways.open[k] = k !== 'tp'; }
  gear.shears.blades = 0; Object.assign(gear, { run: 1, drum: 0, plate: 0, flame: .3, stitches: [2, 3, 4, 4, 5, 6, 7][n] ?? 7, strands: 3, frayed: 0, lift: 0, mine: !sits_, turn: [0, 0, 0] }); gear.trail(0); gear.shears.g.position.set(...SPOT.shears); gear.shears.g.rotation.set(0, .5, 0); gear.shears.g.visible = n < 6; gear.sack.visible = false; gear.bobbins.forEach((b, i) => { home(i); b.visible = true; }); gear.lamp.position.set(...REST); gear.lamp.rotation.set(0, 0, 0);
  Object.assign(kin, { presses: 0, pats: 0, frees: 0, ropes: 0, sleeves: n ? [1, 1] : [...freed], hem: 0, peeks: 0, joins: 0, here: sits_ }); Object.assign(kin.old, { shakes: 0, taps: 0, says: 0 }); kin.lap.visible = false; work.spot.sleeves = SPOT.sleeves; work.spot.wayout = SPOT.wayout;
  keeper.fresh().sits(); keeper.free = false; for (const k of Object.keys(now)) delete now[k]; Object.assign(now, { must: null, slip: 0, slack: .35, way: grace, why: 'stopped', at: null, lamp: false, high: 1.42, bite: 0, over: 0, tune: 0, door: {}, push: {}, still: {}, hold: null, roll: null, his: null, used: false, armed: n > 5, cuts: -9, light: null, loud: null, bound: null, ajar: null, shut: null, stops: 0, job: null, round: null, verse: 0, breath: 0, sung: null, next: null, chord: null, head: null, nth: -1, top: V(), sits: null, hid: null, sweep: 0, glance: 0, twists: false }); atWork(true); needle.put(n < 2); if (n > 1) needle.goes([[6.4, 2.4]]);
}
const home = i => { const b = gear.bobbins[i]; b.position.set(...BOBBINS[i]); b.rotation.set(0, 0, 0); };
/** What he does while the needle stands: he bites off a thread, or he snips and lays the shears back, or he holds what he has sewn against the lamp. */
const STOPS = [['stops', 'nips'], ['snips', 'lays'], ['lifts']], pause = n => { stop(now.job); now.job = start(function* () { for (const name of STOPS[gear.shears.g.visible ? n % 3 : n % 2 * 2]) yield tl.do(name); }()); };
/** On his stool, his back to everybody. */
function atWork(at) { stop(now.job); Object.assign(now, { at: 'needle', high: 1.42 }); him.face = null; him.shine = 0; him.calm = .6; if (at) { now.lamp = false; him.at(...SITS.machine).show(); him.be('sit', 9, true); tl.put('sews'); } else { him.be('sit', 3); tl.do('sews'); start(function* () { yield .35; if (now.at === 'needle') now.lamp = false; }()); } }
/** The stool goes back. lamp: he takes the small one with him. */
function up(lamp) { stop(now.job); now.at = null; tl.stop(); him.be('stand', 4); now.lamp = lamp; ear('scrape', { at: [0, .1, -3.35], vol: .9, near: 3 }); if (lamp) ear('lifted', { at: REST, vol: .5 }); }
const rises = () => over(.8, k => { him.z = lerp(HE[1], UPRIGHT[1], ease(k)); });
/** And down again, to work. */
function* settles() { yield go(...UPRIGHT, 1.7, .12); yield face(0, -4, 5); yield over(.7, k => { him.z = lerp(UPRIGHT[1], HE[1], ease(k)); him.yaw = PI; }); atWork(); ear('cushion', { at: [0, .5, -3.35], vol: .5 }); }
/** Round the open end of the table to where she sits, or back. */
function* round_(v, back) { const p = [[2.95, -1.7], [3.2, 0], [2.95, 1.78]]; for (const [x, z] of back ? p.reverse() : p) yield go(x, z, v, .2, true); }
/** He sets his small lamp down. */
function* downs(x, y, z) { const L = gear.lamp, a = L.position.clone(), b = V(x, y, z); now.lamp = false; tl.lamp = 0; delete tl.held.lamp; tl.lets(tl.left, .4); yield over(.45, k => { L.position.lerpVectors(a, b, ease(k)); L.position.y += .06 * sin(PI * k); L.rotation.set(0, 0, 0); }); ear('tik', { at: b, vol: .5 }); }
/** Sewn to her chair, both hands on his white cloth. */
function seated(range = 1.15) { player.tie({ x: HER.x, z: HER.z, yaw: PI, eye: HER.eye, n: -1, bed: true }); player.yawRange = range; kin.here = true; gear.mine = false; sits(); }
/** Up from the chair, with nothing holding her. */
function* stands() { const y0 = player.eye, z0 = player.z; ear('cloth', { vol: .6 }); ear('scrape', { at: [0, .1, 1.3], vol: .25 }); player.tied = player.bar = null; player.yawAt = null; player.yawRange = PI; player.legs = false; yield over(.8, k => { k = ease(k); player.eye = lerp(y0, 1.62, k); player.z = lerp(z0, 1.62, k); }); player.legs = true; kin.here = false; }
/** On her hands and knees under the cloth. */
const under = (x = 0, z = .05, yaw = 0) => { player.put(x, z, yaw); player.crouch = true; player.low = player.flat = 1; };
/** Her eyes go there by themselves, from whatever height they are at (turnTo() thinks she stands). */
const eyesTo = (x, y, z, s) => also(turnTo(x, y + 1.62 + player.offset.y - camera.position.y, z, s, player.x, player.z));
const seat = () => player.bar?.id ?? null, outside = () => !['table', 'tg', 'tc', 'tn', 'tp'].includes(room() ?? 'table'), below = () => map.under(player.x, player.z) === 'table';
/** The old man says something without moving his lips much. */
function* whispers(id, s = 2.6) { kin.old.says = 1; say(id); yield s; kin.old.says = 0; }
/** Two knocks with his ring. One answers. */
const knocks = () => ear('knocktwo', { at: OLD, near: 6 });

// ---------- what he looks and sounds like, by his own rules --------------------------------------------------------------------------
const walks = () => { stop(now.job); tl.stop(); him.face = null; him.be('stalk', 3); Object.assign(now, { lamp: true, high: 1.42, at: null }); }, TOP = V(), top = id => { const e = EMPTY[id]; return e ? id === seat() ? TOP.set(player.x, camera.position.y + .12, player.z) : TOP.set(e.x, 1.3, e.z) : TOP.copy(kin.at(id === 'BETO' ? 'beto' : id)); };
const HE_ = {
  sews() { kin.presses = 0; stop(now.job); if (now.at === 'needle') tl.do('sews'); }, stops() { kin.presses = 1; if (now.at === 'needle') pause(now.stops++); }, rises() { up(true); }, errand: walks, home: walks, fetch: walks, halfway: walks, returns() { walks(); tl.do('bears'); }, search() { walks(); him.want({ bend: 24 }, 3); }, sits() { atWork(); if (now.round) needle.plan = null; ear('cushion', { at: [0, .5, -3.35], vol: .5 }); },
  counts() { walks(); now.high = keeper.group === 'table' ? 1.6 : 1.95; }, tock() { counted(keeper.on); }, dull() { counted(keeper.on); player.jolt = .5; D.fear = 1; ear('heart', { vol: 1 }); }, wrong() { him.want({ cock: 18 }, 6); ear('knuckle', { at: him.where('head'), vol: 1, near: 3 }); }, right() { hint(null); },
  chins() { tl.do('chin', { eye: camera.position }); world.face.position.set(-1.0, 1.55, 8.55); D.glow = .9; }, content() { D.glow = 0; if (keeper.group === 'chairs') tl.do('rests', { left: V(12.38, .96, 3.8), right: V(12.38, .96, 5) }); else { tl.stop(); him.be('lean', 3); } him.want({ cock: 10 }, 2); hint('hums', 2.3); }, knows() { tl.stop(); him.be('stand', 6); ear('knuckle', { at: him.where('head'), vol: 1.1, near: 3 }); }, turns() { tl.stop(); him.be('stalk', 3); now.high = 1.42; },
  heeds() { tl.stop(); him.be('notice', 7); him.quick = .3; const m = keeper.mark; him.target = m ? V(m.x, 1.4, m.z) : null; start(function* () { yield .5; if (keeper.state === 'heeds') ear('knuckle', { at: him.where('head'), vol: .9 }); }()); D.fear = max(D.fear, .6); }, notice() { tl.stop(); him.act('notice', 9); him.quick = .6; him.target = camera.position; D.fear = 1; ear('drop', { vol: .7 }); }, hunt() { him.be('hunt', 5); him.target = camera.position; },
  stares() { hint(null); tl.stop(); him.be('stalk', 5); him.target = camera.position; now.lamp = true; }, lean() { him.act('inspect', 7); him.shine = .5; D.glow = .5; hint('still', 2); }, carries() { him.shine = 0; D.glow = 0; cut(puts()); },
  slips() { him.quick = .5; now.glance = .8; D.fear = 1; ear('knuckle', { at: him.where('head'), vol: 1, near: 3 }); hint('still', 2); },
  peers() { if (D.chapter === 6 && hypot(ROPE[0] - him.x, ROPE[2] - him.z) < 2.2) { keeper.stay = gear.strands > 1 ? 7 : 2.4; keeper.spot = [-11.45, -9.8, -2.4]; start(function* () { yield .8; if (keeper.stay > 3.2) tl.do('looks', { at: V(-11.9, 1.35, -10.3) }); }()); return; } him.be('lean', 4); ear('sniff', { at: him.where('head'), vol: .6 }); },
  rests() { him.be('stand', 3); }, road() { start(passes()); }, picks() { const i = keeper.item, b = gear.bobbins[i]; if (!b) return; tl.do('picks', { at: b.position.clone() }); start(function* () { yield .85; if (['fetch', 'returns'].includes(keeper.state)) now.his = i; }()); }, places() { const i = now.his; if (i === null) return; tl.do('places', { at: V(...BOBBINS[i]) }); start(function* () { yield .62; now.his = null; gear.trail(0); home(i); }()); },
  stuffs() { now.lamp = false; now.at = 'bench'; him.be('lean', 4); tl.do('stuffs'); }, listens() { tl.stop(); him.be('stand', 4).want({ cock: 16 }, 3); }, door() { opens(keeper.door, .45); }, shuts() { if (now.ajar !== keeper.door) now.door[keeper.door] = 0; }, catch() { takes(ENDS[hisRoom()]?.(), keeper.why === 'caught' ? undefined : keeper.why); },
};
/** He has her. For the ways he kills everywhere he needs both hands empty. */
function takes(way, why) { stop(now.job); if (typeof way !== 'function') { bare(); now.lamp = false; } now.sung?.fade?.(); kill(way, why); }
const what = () => ({ gear, kin, shop, tailor: tl, sews: on => needle.sews(on) }), grace = () => KILLS.grace(what()), ankle = () => KILLS.ankle(what()), pins = () => KILLS.pins({ ...what(), face: PI / 2 /* both chairs look at the window */ }), white = () => KILLS.white(what()), stitched = () => KILLS.needle(what()), mouth = () => KILLS.mouth(what()), bale = () => KILLS.bale(what());
/** How it ends depends on where he has her. In one of his empty places she gets what the others have. */
const ENDS = { cotton: () => mercy() % 2 ? undefined : white, choir: () => seat() ? mouth : undefined, gallery: () => seat() ? pins : undefined, table: () => seat() ? grace : undefined, press: () => mercy() % 2 ? undefined : bale };
/** One claw on one head, and its note. Hers has none. */
function counted(id) { const p = top(id).clone(), n = max(0, ROWS[keeper.group]?.findIndex(r => r[0] === id) ?? 0); if (id === seat()) ear('tockdull', { over: true, vary: 0 }); else { ear('tock', { at: p, rate: NOTES[n % NOTES.length], near: 2.5, vary: 0 }); kin.tap(id === 'BETO' ? 'beto' : id); } }
/** Two lights far out on the road. Nobody stops here. He looks after them, then he strokes the label of the last chair. */
function* passes() {
  yield .5; tl.stop(); him.be('stand', 3).want({ watch: 0, look: 42 }, 3); const s = ear('driving', { at: [22, 1, -12], near: 7, vol: .9 }), Z = k => -12 + 26 * k; now.light = 'car'; yield over(5, k => { world.car = k; s?.at?.([22, 1, Z(k)], 1400); him.want({ look: 42 - 84 * k }, 6); }); s?.fade?.(.8); world.car = 0; now.light = null; him.want({ look: 0 }, 3);
  if (keeper.stay > 1.3) { keeper.spot = [12.02, 4.78, PI / 2]; yield .45; if (keeper.stay > .9) tl.do('strokes', { at: V(12.36, .78, 5) }); }
}
/** Whoever holds still where no figure belongs is not killed. He puts that right: he carries her back to her chair and sews her on, one stitch a side. */
function* puts() {
  hint(null); hands(false); ear('coat', { vol: 1 }); ear('rustle', { vol: 1 }); yield fade(1, .35); stop(now.job); bare(); D.glow = 0; player.bar = null; player.still = false; player.crouch = false; player.low = player.flat = 0; ear('haul', { vol: .8 }); yield 1; seated(); needle.plan = null; needle.sews(false); kin.sleeves = [.66, 1]; kin.peeks = kin.hem = 0; keeper.stands(.74, 1.64, PI); him.at(.74, 1.64, PI).be('stand', 5, true); now.at = null; now.lamp = false; world.dims = 1; world.light = 'table'; world.jumps = true; ear('sew', { vol: .9 }); yield .7;
  player.yaw = -.35; player.pitch = -.45; const s = tl.do('sews on', { cuff: CUFF[1].clone(), n: 1, s: 1.2 }); yield fade(0, .4); yield s - .5; kin.sleeves[1] = .66; tl.stop(); yield .3; hint('putback', 4); walks(); hands(true); yield* round_(2.2, true); keeper.free = true; keeper.quits(); now.binds = true; // he is gone before she has to breathe again
}
/** Both sleeves, one after the other. With his shears it goes quicker, and the hand that holds them comes free first. */
function* frees() { for (const i of now.armed ? [1, 0] : [0, 1]) { const s = work.spot.sleeves = i ? SPOT.sleeveR : SPOT.sleeves, k0 = kin.sleeves[i], pulls_ = k => { kin.sleeves[i] = lerp(k0, 1, k); }; goal('sleeves'); kin.frees = i; yield* use('sleeves', s, now.armed ? .55 : 1, 2.1, now.armed ? shear(s, pulls_) : pulls_); kin.sleeves[i] = 1; ear(now.armed ? 'snip' : 'thread', { vol: .8 }); } }
/** The same two threads again, while he sews. */
function* bound() { const was = D.goalId, must = now.must; now.must = null; work.spot.sleeves = now.armed ? SPOT.sleeveR : SPOT.sleeves; goal('sleeves'); yield () => keeper.hums || needle.on; yield* frees(); yield* stands(); now.bound = null; now.must = must; goal(was); }
/** His shears in her hand: the points at what she cuts, the rings in her fist. For use(): during. */
function shear(at, each) {
  const p = V(...at), d = V(), h = V(); let t = 0, n = 0; return (k, dt) => { const g = gear.shears.g, y = player.yaw; t += dt; now.cuts = D.time; g.visible = true; d.set(camera.position.x + cos(y) * .20, camera.position.y - .26, camera.position.z - sin(y) * .20).sub(p).normalize(); g.position.copy(p).addScaledVector(d, .10); g.lookAt(p); gear.shears.blades = abs(sin(t * 7)); her.reach(h.copy(p).addScaledVector(d, .22), min(1, t * 6)); if (floor(t * 7 / PI) > n) { n++; ear('snip', { at: p, vol: .45, near: 1.5 }); } each?.(k, dt); };
}

// ---------- every tick -----------------------------------------------------------------------------------------------------------------
const me = {}, P = V(), aim = V(), Qt = new T.Quaternion();
function tick(dt) {
  if (D.state === 'end') return; const r = room(), busy = D.cutting || !!D.showHer; doors(dt); throws(dt); if (now.binds && !busy) { now.binds = false; now.bound = start(bound()); } if (!busy) sits();
  // He, by his rules. While the story leads him they only watch
  Object.assign(me, { x: player.x, z: player.z, room: r ?? me.room, yaw: player.facing, moves: player.moves, still: player.still, low: player.low > .5, under: !!map.under(player.x, player.z), seat: seat(), gasp: player.gasp }); keeper.keen = 1 - min(.5, mercy() * .08); keeper.slack = .35 + .3 * min(4, mercy()); if (player.still && seat()) player.air = min(1, player.air + dt * .02); /* sitting down costs less breath than standing: he takes his time with her */ if (!keeper.free) { keeper.x = him.x; keeper.z = him.z; keeper.yaw = him.yaw; }
  if (player.low > .5 && !below() || me.still) now.hid = { x: player.x, z: player.z };
  him.scan = busy ? 0 : keeper.gaze * 57.3; now.sweep += ((busy ? 0 : keeper.gaze * .85) - now.sweep) * (1 - exp(-7 * dt)); /* his lamp goes where he looks, and his shoulders some of the way */
  const peers = !busy && keeper.free && keeper.state === 'search' && keeper.stay > 0 && !tl.name; if (peers || now.twists) him.want({ twist: peers ? keeper.gaze * 24 : 0 }, 6); now.twists = peers; if (busy) needle.step(dt); else { const events = keeper.step(dt, me, { loud: now.loud }); if (keeper.free) { him.x = keeper.x; him.z += clamp(keeper.z - him.z, -5.2 * dt, 5.2 * dt); him.yaw = keeper.yaw; } for (const e of events) { HE_[e]?.(); if (D.cutting) break; } } now.loud = null;
  // The shaft, the drum, his hands, his song
  world.run = needle.run; world.drum += ((keeper.free && keeper.state === 'stuffs' && !busy ? 1 : 0) - world.drum) * (1 - exp(-5 * dt)); acts(dt); sings(dt); if (now.armed && D.time - now.cuts > .1 && D.state !== 'dead') gear.shears.g.visible = false;
  if (!busy) D.fearGoal = now.at === 'needle' && needle.on ? .15 : clamp(1.05 - away() / 13, .15, ['hunt', 'notice'].includes(keeper.state) ? 1 : .8);
  // It is quiet, and she is not
  const must = !!now.must?.() && !busy; now.holds = must; now.slip = clamp(now.slip + (must && !player.still ? dt : -.6 * dt), 0, 9); if (must && !player.still && now.slip > now.slack + .3 * min(4, mercy())) return takes(now.way, now.why);
  pulls(dt); if (!busy) world.light = now.light ?? (now.lamp && seesHim() ? 'small' : null); D.lamp = player.cine?.lamp ? null : world.lamp(dt);
}
const seesHim = () => map.clear(player.x, player.z, him.x, him.z, 2.3) || hisRoom() === room();
/** His hands, by the job he has (tailor.js). Counting he waits over every head until his feet are there as well. */
function acts(dt) {
  const s = sin(him.yaw), c = cos(him.yaw), row = keeper.free && keeper.state === 'counts' && !D.cutting ? keeper.row?.[keeper.n] : null; tl.lamp = now.lamp ? now.high : 0; if (tl.held.lamp) tl.held.lamp.home.p.set(...REST); // wherever he has taken it from, that is where it belongs
  if (row) { now.top.copy(top(row[0])); if (now.head !== row[0] || now.nth !== keeper.n) { now.head = row[0]; now.nth = keeper.n; tl.do('counts', { at: now.top, wait: () => !(keeper.hangs > 0) }); } } else if (now.head) { now.head = null; if (tl.name === 'counts') tl.stop(); }
  tl.update(dt); if (now.glance > 0) { now.glance -= dt; him.target = now.glance > 0 ? camera.position : null; } if (now.his !== null) { const b = gear.bobbins[now.his]; b.quaternion.copy(tl.fist(tl.right, b.position, Qt)); gear.trail(0); } if (now.lamp) { const y = him.yaw + now.sweep; world.aim = aim.set(him.x + sin(y) * 3, .45, him.z + cos(y) * 3); } gear.flame += ((now.lamp ? 1 : .3) - gear.flame) * (1 - exp(-6 * dt));
}
/** His song, phrase by phrase. It breaks off when the needle does. */
function sings(dt) {
  const on = (keeper.hums || now.tune) && !D.cutting && !D.showHer; if (!on) { now.sung?.fade?.(); now.sung = null; now.breath = 0; return; } const h = him.where('head'), w = wall(h); now.sung?.at?.(h, w); if ((now.breath -= dt) > -.02) return; now.breath += 3.2; now.sung = ear('hishum' + (now.next ?? now.verse++ % 4), { at: h, near: 2.2, vary: 0, vol: now.tune || .62, muffle: w }); now.next = null;
}
/** Whenever she sits among them her hands lie where hands belong, and there are knees under her. */
function sits() {
  const id = player.tied ? 'her' : player.from.k < 1 ? now.sits : seat(); if (id === now.sits && !!her.seat === !!EMPTY[id]?.seat) return; now.sits = id; const e = EMPTY[id]?.seat ? EMPTY[id] : null; kin.lap.visible = !!e; if (!e) { her.seat = null; return; } if (id === 'her') gear.mine = false;
  her.seat = { at: new T.Matrix4().makeRotationY(e.yaw - PI).setPosition(e.x, e.eye, e.z), hands: id === 'her' ? [HOME.clone(), V(.37, .812, .50)] : [V(e.x + .31, .645, e.z - .115), V(e.x + .31, .645, e.z + .115)], pose: id === 'her' ? 'wheel' : 'lap' }; kin.lap.position.set(e.x, 0, e.z); kin.lap.rotation.y = e.yaw;
}
/** Swing doors. She leans on one and it gives. Whoever runs into it is heard in every room. When nobody is near it falls shut by itself. */
function doors(dt) {
  let mine = null; for (const k of DOORS) {
    if (k === 'tp') continue; if (k === now.ajar) { map.open[k] = shop.doors[k] > .42; continue; } const e = DOOR[k], cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, X = e.along === 'x', off = X ? cx - player.x : cz - player.z, side = X ? cz - player.z : cx - player.x, v = (X ? player.vx : player.vz) * sign(off), near = hypot(cx - player.x, cz - player.z), his = hypot(cx - him.x, cz - him.z);
    if (abs(off) < .85 && abs(side) < .7 && !now.door[k] && now.shut !== k && !D.cutting && !player.cine && player.legs) {
      if (v > 3) { opens(k, .6); ear('doorjam', { at: [cx, 1.2, cz], vol: 1.2, near: 5 }); player.jolt = .4; now.loud = { x: cx, z: cz, far: 12, kind: 'ran' }; } else if (v > .25) { mine = k; now.push[k] = min(1, (now.push[k] ?? 0) + dt / .75); shop.doors[k] = max(shop.doors[k], .40 * ease(now.push[k])); if (!now.creaks) { now.creaks = true; ear('hinge', { at: [cx, 1.2, cz], vol: .3, near: 1.6 }); } if (now.push[k] >= 1 || near < .7 && shop.doors[k] > .2) opens(k, .43); }
    } if (mine !== k) now.push[k] = max(0, (now.push[k] ?? 0) - dt); const open = now.door[k] || shop.doors[k] > .02 && mine === k; if (now.door[k]) { shop.doors[k] = min(1, shop.doors[k] + dt * 2.6); now.still[k] = near > 1.25 && his > 1.3 ? (now.still[k] ?? 0) + dt : 0; if (now.still[k] > .7) { now.door[k] = 0; } } else if (!open) shop.doors[k] = max(0, shop.doors[k] - dt * 1.5); map.open[k] = shop.doors[k] > .42 || near < .8 && !!now.door[k];
    if (mine === k) her.reach(P.set(X ? cx - sign(off) * .05 : player.x - .05 * sign(off), 1.22, X ? player.z + .05 * sign(off) : cz - sign(off) * .05), min(1, now.push[k] * 4)); else if (now.pushes === k) her.reach(null, 0);
  } if (!mine) now.creaks = false; now.pushes = mine;
}
function opens(k, by) { now.door[k] = 1; now.still[k] = 0; shop.doors[k] = max(shop.doors[k], by); const e = DOOR[k]; ear('hinge', { at: [(e.x0 + e.x1) / 2, 1.2, (e.z0 + e.z1) / 2], vol: .45, near: 2 }); }
/** Bobbins lie about everywhere. One key takes one, the same key throws it where she looks. */
function throws(dt) {
  if (D.doing === 'bobbin') D.focus = null; const pressed = player.use && !now.used; now.used = player.use; const R = now.roll; if (R) {
    R.t += dt; const b = gear.bobbins[R.i], k = min(1, R.t / R.s); if (k < 1) { b.position.lerpVectors(R.a, R.b, k); b.position.y = lerp(R.a.y, .04, k) + 1.1 * k * (1 - k); b.rotation.x += dt * 14; } else {
      const q = min(1, (R.t - R.s) / 1.6); if (!R.lands) { R.lands = true; ear('bounce', { at: R.b, vol: .9, near: 4 }); ear('bobbin', { at: R.b, near: 4 }); now.loud = { x: R.b.x, z: R.b.z, far: 9, kind: 'bobbin', item: R.i, from: { x: R.a.x, z: R.a.z } }; } b.position.lerpVectors(R.b, R.c, 1 - (1 - q) ** 2); b.position.y = .04; b.rotation.set(0, R.yaw, PI / 2); b.rotateY(q * 14); gear.trail(R.i, R.b, b.position); if (q === 1 || now.his === R.i) now.roll = null; }
  }
  if (D.cutting || player.tied || player.still || !player.legs) return; if (now.hold !== null) {
    const b = gear.bobbins[now.hold], y = player.yaw; b.position.copy(camera.position).add(P.set(cos(y) * .2 - sin(y) * .44, -.24, -sin(y) * .2 - cos(y) * .44)); P.copy(b.position).y -= .03; her.reach(P, 1); if (pressed && D.focus === null) {
      const f = player.facing, a = b.position.clone(); let r = .6; while (r < 7.5 && map.clear(a.x, a.z, player.x + sin(f) * (r + .3), player.z + cos(f) * (r + .3), .9, .06)) r += .3; const e = V(player.x + sin(f) * r, .04, player.z + cos(f) * r), g = map.clear(e.x, e.z, e.x + sin(f) * .9, e.z + cos(f) * .9, 0, .06) ? .9 : .1; now.roll = { i: now.hold, a, b: e, c: V(e.x + sin(f) * g, .04, e.z + cos(f) * g), t: 0, s: .28 + r * .07, yaw: f }; now.hold = null; her.reach(null, 0); her.act('push'); ear('cloth', { vol: .4 }); } return;
  }
  if (D.focus !== null || now.roll) return; for (let i = 0; i < BOBBINS.length; i++) { const b = gear.bobbins[i]; if (i === now.his || from(b.position.x, b.position.z) > 1.45 || !looking([b.position.x, b.position.y, b.position.z], .965)) continue; now.eyed = (now.eyed ?? 0) + dt; if (now.eyed < 3) { D.focus = 0; D.doing = 'bobbin'; } /* said once: then the ring is out of the way of what she watches */ if (pressed) { now.hold = i; D.focus = null; gear.trail(0); her.act('grab'); ear('tik', { at: b.position, vol: .6 }); } return; } now.eyed = 0;
}
const HOME = V(-.37, .812, .50), OVER = V(.27, .885, .60);
/** The left thread with her teeth: her head goes down to the cuff, and he is out of her sight. The right one with the hand that is free by then. */
function pulls(dt) {
  const on = D.doing === 'sleeves' && D.focus !== null && player.use && !!player.tied && !D.cutting && !now.armed, left = on && work.spot.sleeves === SPOT.sleeves; if (left && !now.bite || on && !now.over) now.from = [player.yaw, player.pitch]; now.bite = clamp(now.bite + (left ? dt / .35 : -dt / .3), 0, 1); now.over = clamp(now.over + (on && !left ? dt / .3 : -dt / .35), 0, 1);
  if (now.sits === 'her' && her.seat && !D.cutting) { const k = ease(now.over), h = her.seat.hands[0].lerpVectors(HOME, OVER, k); h.y += .05 * sin(PI * k) + .012 * k * max(0, sin(D.time * 9)); h.x -= .02 * k * max(0, sin(D.time * 9)); }
  if (on && !left && now.from) { const k = ease(now.over); player.yaw = lerp(now.from[0], -.5, k); player.pitch = lerp(now.from[1], -.46, k); } // her eyes go to what her hand does. He is still at the upper edge of the picture
  if (!now.bite && !now.bit) return; const k = ease(now.bite), off = player.offset.set(-.31 * k, -.13 * k, -.27 * k); if (now.from) { const p = SPOT.sleeves, x = player.x + off.x, z = player.z + off.z, y = player.eye + off.y; player.yaw = lerp(now.from[0], atan2(x - p[0], z - p[2]), k); player.pitch = lerp(now.from[1], atan2(p[1] - y, hypot(x - p[0], z - p[2])), k); } now.bit = now.bite > 0;
}
function air() {
  const r = needle.run, d = world.drum, w = wall({ x: NEEDLE[0], z: NEEDLE[2] }), b = { x: -5, z: -8.2 }, near = room(); bed('sewing', r > .02 ? .8 : 0, { at: NEEDLE, near: 2.4, fade: .12 })?.rate(max(.35, r), .12).muffle(w); bed('shaft', max(r, d) > .02 ? .6 : 0, { at: [0, 3.1, -4], near: 6, fade: .3 })?.rate(max(.35, r, d), .8); bed('carding', d > .02 ? d : 0, { at: [-5.9, 1.1, -8.2], near: 3, fade: .3 })?.muffle(wall(b));
  bed('chord0', now.chord === 0 ? near === 'choir' ? .8 : .3 : 0, { fade: .5 }); bed('chord1', now.chord === 1 ? near === 'choir' ? .8 : .3 : 0, { fade: .6 }); bed('wind', near === 'gallery' ? .3 : .06); bed('building', .12); if (near === 'gallery') { if (!player.still) gear.coats(player.x, player.z, 1 / 15); gear.coats(him.x, him.z, 1 / 10); }
}

// ---------- 0: Sunday -------------------------------------------------------------------------------------------------------------------
/** The needle, by the clock: he sews, he stops. n: which stop comes next. The first one only teaches her, from the second on a movement counts. What the old man whispers comes while he sews. */
function* beats(n, first) {
  const m = min(3, mercy()); yield first; for (; ; n++) {
    needle.sews(false); kin.presses = 1; pause(n); if (n) now.must = () => needle.listens; else hint('needle', 99); let t = 0; yield dt => { t += dt; return n ? t > 2.4 - .3 * m : t > 4 || t > 1.6 && player.settled === 1; }; if (!n) hint(null); now.must = null; needle.sews(true); HE_.sews(); now.stops = n + 1;
    if (n < 2) start(function* () { yield n ? .4 : 1.4; yield* whispers(n ? 'whilesews' : 'shutdoor'); yield .5; say(n ? 'mymother' : 'oldone'); }()); yield 6.4 + 3.2 * min(2, m);
  }
}
function* sunday() {
  D.chapter = 0; const back = again(0); if (fresh(0)) stage(0); seated(.95); Object.assign(now, { way: grace, why: 'stopped', light: 'table' }); needle.put(true); keeper.state = 'sews'; let white_ = null;
  if (back) yield fade(0, .8); else { // three seconds of black: a needle, a belt, a song. And then white, thread by thread
    player.free = false; player.eye = .84; player.pitch = -1.05; player.offset.z = -.30; yield 2.2; ear('gasp', { vol: .5 }); yield .8; white_ = also(fade(0, 1.6)); yield 2; yield over(2, k => { k = ease(k); player.eye = lerp(.84, HER.eye, k); player.pitch = lerp(-1.05, -.10, k); player.offset.z = lerp(-.30, 0, k); }); player.free = true; start(function* () { yield .8; say('warm'); }());
  }
  ui.rule(true); D.taught = true; goal('needle'); now.stops = back ? freed[1] ? 2 : 1 : 0; const beat = start(beats(now.stops, back ? 6.4 : 7.4)); yield back ? .1 : 1; goal('sleeves');
  // The left one with her teeth, three stitches. What is out stays out
  for (let i = round(freed[0] * 3); i < 3; i++) yield* pulled(0, i); if (now.stops < 2) { goal('needle'); yield () => now.stops > 1 && needle.on; }
  // The old hand slides aside: there is the other seam
  yield .3; work.spot.sleeves = SPOT.sleeveR; also(over(.8, k => { kin.frees = ease(k); })); yield .5; goal('sleeves'); for (let i = round(freed[1] * 3); i < 2; i++) yield* pulled(1, i); if (now.stops < 3) goal('needle'); yield () => now.stops > 2 && needle.on && needle.t > 3.1; stop(beat); yield* visits();
  const more = start(beats(3, 6.4)); goal('sleeves'); yield* pulled(1, 2); goal(null); kin.presses = .6; yield .8; kin.presses = 0; /* he holds her hand a little longer, and lets go */ goal('below'); yield* use('below', SPOT.below, .35, 2.1); stop(more); now.must = null; now.light = null; hint(null); if (!needle.on) { needle.sews(true); HE_.sews(); }
  // Down between the shoes
  goal(null); hands(false); ear('cloth', { vol: .9 }); player.tied = player.bar = null; player.yawAt = null; player.yawRange = PI; kin.here = false; const y0 = player.yaw, p0 = player.pitch; yield over(1.15, k => { const e = ease(k); player.eye = lerp(HER.eye, .52, e); player.z = lerp(HER.z, .05, e); player.pitch = lerp(p0, -.1, e) - .5 * sin(PI * k); player.yaw = lerp(y0, 0, e); kin.hem = sin(PI * k); }); kin.hem = 0; under(); hands(true); yield* missing();
}
/** Stitch n of sleeve i. */
function* pulled(i, n) { yield* use('sleeves', i ? SPOT.sleeveR : SPOT.sleeves, 1, 2.1, k => { kin.sleeves[i] = (n + k) / 3; }); freed[i] = kin.sleeves[i] = (n + 1) / 3; ear('thread', { vol: .8 }); }
/** He gets up, and he comes to her. */
function* visits() {
  goal(null); needle.sews(false); kin.presses = 1; now.must = null; yield .5; up(false); goal('stay'); hint('still', 99); now.must = after(.6); yield rises(); him.be('stalk', 4); yield* round_(2); yield go(0, 1.82, 1.9, .05, true); yield face(HER.x, 0, 6);
  // One phrase of his song at her ear, a thread between two claws
  him.be('stand', 4); now.must = null; now.tune = .8; hint('hums', 3); yield tl.do('measures', { eye: V(0, HER.eye, HER.z) });
  // Silence. The old man's hand trembles, and he sees it
  now.tune = 0; hint('still', 99); now.must = after(.7); kin.old.shakes = 1; yield .9; yield go(.47, 1.55, 1, .04, true); him.yaw = PI; start(function* () { yield 1.2; kin.old.shakes = 0; }()); yield tl.do('quiets', { at: V(.46, .862, .44) }); yield go(0, 1.82, 1, .04, true); him.yaw = PI; yield tl.do('collar', { eye: V(0, HER.eye, HER.z) });
  tl.stop(); him.be('stalk', 3); yield* round_(2, true); yield* settles(); now.must = null; hint(null); goal(null); needle.sews(true); HE_.sews();
}

// ---------- 1: one is missing --------------------------------------------------------------------------------------------------------------
function* missing() {
  D.chapter = 1; if (fresh(1)) { stage(1); under(); yield fade(0, .8); } keeper.free = false; Object.assign(now, { way: ankle, why: 'feet', slack: .35 }); goal('away'); start(function* () { yield () => !below(); if (!player.tied) hint('crawl', 4); yield () => outside(); yield .5; player.crouch = false; }()); yield 1.65;
  // The song breaks off in the middle. He never does that
  now.sung?.fade?.(); now.breath = 0; now.next = 4; yield 1.35; needle.plan = null; needle.sews(false); kin.presses = 1; tl.do('stops'); yield .55; up(true); yield rises(); keeper.stands(him.x, him.z, him.yaw); keeper.misses = true; keeper.free = true; keeper.counting('table'); keeper.n = 1; HE_.counts(); D.fear = max(D.fear, .5); now.lifting = true; start(lifts()); yield () => outside(); yield* chairs();
}
/** An empty chair. He knocks on its back, he feels the seat: warm. Then he lifts the cloth. */
function* lifts() {
  yield () => ['gone', 'sews'].includes(keeper.state) || below() && ['notice', 'hunt', 'search'].includes(keeper.state); if (keeper.state === 'sews') { now.lifting = false; return; } const heard = keeper.state !== 'gone'; keeper.free = false; keeper.misses = false; const lit = () => { const d = from(him.x, him.z); return room() === 'table' && d < 5 && abs(around(atan2(player.x - him.x, player.z - him.z) - him.yaw)) < .61 && map.clear(him.x, him.z, player.x, player.z, player.low > .5 ? .945 : 1.5); };
  now.must = () => !below() && lit(); if (heard) { D.fear = 1; hint('still', 4); yield .5; him.be('stalk', 4); if (him.z < .7) yield* round_(2.2); } tl.stop(); him.be('stand', 5); if (!heard) { yield go(0, 1.78, 1, .04, true); yield face(0, 0, 6); tl.do('feels'); yield 2; if (below()) { D.fear = 1; hint('still', 4); } } yield go(-.60, 1.78, 1, .04, true); him.yaw = PI; also(over(.4, k => { world.dims = lerp(1, .45, k); })); const s = tl.do('peeks'); start(function* () { yield .55; if (below()) { eyesTo(-.40, .50, .95, .7); also(over(1.4, k => { D.zoom = 10 * ease(k); })); } yield .4; yield over(.7, k => { kin.peeks = ease(k); }); }()); yield .9; now.must = () => below() || lit(); now.slack = .5; yield s - .9; if (below()) { D.fear = 1; ear('knuckle', { at: him.where('head'), vol: .8, near: 2 }); him.target = camera.position; him.shine = .5; yield .8; ear('sniff', { at: him.where('head'), vol: .8, near: 2 }); yield .9; } now.must = null; now.slack = .35; hint(null);
  him.target = null; him.shine = 0; D.zoom = 0; if (below()) { now.lifting = false; cut(puts()); return; } also(over(.4, k => { kin.peeks = 1 - ease(k); world.dims = lerp(.45, 1, k); })); ear('cloth', { at: [-.4, .4, .7], vol: .5 }); tl.stop(); him.be('stand', 4); yield go(0, 1.98, 1.2, .04, true); yield face(0, 0, 6); yield tl.do('pushes'); yield .5; keeper.free = true; keeper.quits(); walks(); now.lifting = false;
}

// ---------- 2: three chairs -----------------------------------------------------------------------------------------------------------------
const AWAY = [6.65, 1.25, -8], atDoor = () => from(AWAY[0], AWAY[2]) < 1.35;
function* chairs() {
  D.chapter = 2; if (fresh(2)) { stage(2); keeper.free = true; yield fade(0, .8); } goal('wayout'); work.spot.wayout = SPOT.wayout; const sings_ = start(function* () { yield () => keeper.hums; yield .5; hint('sings', 5); }()); yield () => ['gallery', 'cg', 'tg', 'ng'].includes(room()); let t = 0; yield dt => from(12.6, 3.8) < 2.3 || atDoor() || (t += dt) > 45;
  if (!atDoor()) {
    say('mylabel'); yield 3; say('whosteo'); let w = 0; yield dt => (w += dt) > 2.2 && !now.lifting && !(keeper.state === 'sews' && needle.on) || w > 8 && !now.lifting; stop(sings_);
    // The song stops. The number was not right, and he knows where one is missing
    keeper.sets('chairs'); keeper.brisk = 1.9; keeper.rests = 0; if (keeper.state === 'sews') { needle.sews(false); needle.plan = null; keeper.then = 'errand'; keeper.be('rises'); HE_.rises(); } else { keeper.be('errand'); walks(); } goal('seat'); hint('missing', 9); Object.assign(now, { why: 'still', way: pins });
    yield () => keeper.state === 'counts' && hisRoom() === 'gallery' || atDoor(); yield () => keeper.state !== 'counts' || atDoor(); const mine = keeper.used.chairs; goal(seat() ? 'stay' : null); yield () => hisRoom() !== 'gallery' || atDoor(); if (mine) hint('once', 5); keeper.brisk = 0;
  } work.spot.wayout = AWAY; goal('wayout'); yield atDoor; yield* cotton();
}

// ---------- 3: white -------------------------------------------------------------------------------------------------------------------------
const PERCH = [-.55, -6.95, PI / 2, 1.0]; // on top of the stack, his chin on his hands
function* cotton() {
  D.chapter = 3; if (fresh(3)) { stage(3); yield fade(0, .8); } goal('wayout'); work.spot.wayout = SPOT.hoist; Object.assign(now, { way: white, why: undefined }); hint(null); yield () => !seesHim() || room() === 'cotton';
  // Nobody has said when the song stopped. He lies up there
  stop(now.job); keeper.free = false; Object.assign(now, { lamp: false, at: null }); needle.plan = null; needle.sews(false); bare(); him.at(...PERCH).be('stand', 5, true).show(); him.shine = 0; let knock = false; tl.put('lies', { wait: s => s > .9 && !knock }); yield () => room() === 'cotton' || room() === 'press'; let gone = room() !== 'cotton', t = 0;
  if (!gone) {
    yield dt => (t += dt) > 2.4 || player.x < 4.4; ear('strawfall', { at: [-.4, 1.9, -7], vol: .4, near: 2.5 }); yield dt => (t += dt) > 6 || player.x < 2.4; if (room() === 'cotton') {
      knocks(); yield .84; knock = true; yield .14; D.fear = 1; player.jolt = .3; const face_ = him.b.Head.getWorldPosition(V()); eyesTo(face_.x, face_.y - .12, face_.z, .5); goal('stay'); hint('still', 99); now.must = () => room() === 'cotton' && !gone; now.slack = .7; yield .6; him.want({ look: 48 }, 3); yield 1.3; him.want({ look: -52 }, 3); yield 1.2; knocks(); him.want({ look: -80 }, 6); yield .6; ear('strawfall', { at: [-.6, 1.6, -6.4], vol: .5, near: 2 }); yield tl.do('lowers', { to: [-.55, -5.85] }); tl.stop(); him.be('stalk', 4); yield go(-4.9, -5.6, 1.7, .3); yield go(-4.95, -8.2, 1.5, .1); yield face(-5.9, -8.2, 5); gone = true; now.must = null; now.slack = .35; hint(null);
    }
  } if (him.y > 0 || tl.name === 'lies') { bare(); him.at(-4.95, -8.2, -PI / 2).be('stand', 5, true); } keeper.stands(-4.95, -8.2, -PI / 2); keeper.sets('cotton'); keeper.at = 4; keeper.rounds = 99; keeper.free = true; keeper.be('stuffs'); HE_.stuffs(); goal('wayout'); hint('sings', 3);
  let idle = 0; const throws_ = start(function* () { yield dt => (idle = player.moves ? 0 : idle + dt) > 10; hint('throws', 6); }()); yield () => room() === 'press'; stop(throws_); keeper.rounds = 0;
  yield* use('hoist', SPOT.hoist, 1.5, 2.1, (k, dt) => { her.reach(P.set(-13.0, 1.1, -11.6), min(1, k * 6)); if (floor(k * 5) !== now.knot) { now.knot = floor(k * 5); ear('rope', { at: SPOT.hoist, vol: .4 }); } }); her.reach(null, 0); yield .3; say('goesup'); yield 2.8; say('sharp'); yield 1.4; goal('shears'); yield () => ['choir', 'pc', 'table', 'tn', 'tg', 'tc'].includes(room()); if (['choir', 'pc'].includes(room())) yield* choir(); else yield* shears();
}

// ---------- 4: the choir ------------------------------------------------------------------------------------------------------------------------
function* choir() {
  ahead(mill); /* the yard, for whoever begins in here */ D.chapter = 4; if (fresh(4)) { stage(4); bare(); now.at = null; him.at(-4.95, -8.2, -PI / 2).be('stand', 5, true); keeper.stands(-4.95, -8.2, -PI / 2); keeper.sets('cotton'); keeper.at = 4; keeper.rounds = 99; keeper.free = true; keeper.be('stuffs'); HE_.stuffs(); world.drum = 1; yield fade(0, .8); } goal('shears'); Object.assign(now, { way: mouth, why: 'still', chord: 0 }); yield () => room() === 'choir' || room() === 'table'; let t = 0; yield dt => (t += dt) > 8 || t > 1.2 && from(-3.2, 5.5) < 2.7 || room() === 'table';
  if (room() === 'choir') { // the chord in the walls goes a tone lower. She is almost at the door, and his light stands under it
    now.shut = 'tc'; now.chord = 1; keeper.free = false; keeper.rounds = 0; if (!seesHim()) him.at(-3.2, 3.5, 0); keeper.stands(him.x, him.z, him.yaw); keeper.sets('choir'); keeper.list = [['Tn', 0], ['tc_c', 0], ['Cw2', 0], ['Cm', 6.2], ['tc_c', 0], ['Ts', 0], ['Tn', 0]]; keeper.state = 'errand'; walks(); needle.put(false); hint('heads', 5.5); D.fear = max(D.fear, .7); player.jolt = .3; ear('claw', { at: [-3.2, .1, 4], vol: .6, near: 2 }); yield 2.5; now.shut = null; keeper.free = true;
    // He counts his choir. When he has gone back to the others the needle does not start
    yield () => hisRoom() === 'choir' || outside() === false; yield () => hisRoom() !== 'choir' && !['hunt', 'search', 'notice', 'heeds'].includes(keeper.state) || outside() === false; now.chord = 0; if (hisRoom() !== 'choir' && outside()) { now.shut = 'tc'; yield .9; if (!sat) hers(); else { atWork(true); keeper.sits(); needle.put(true); } yield 1.1; now.shut = null; }
  } yield () => outside() === false || now.hers && ['gallery', 'cotton', 'press'].includes(room()); now.chord = null; yield* shears();
}
/** In her chair, as if it were his own, a hand of the others in each of his: the number is right. */
function hers() { stop(now.job); keeper.free = false; needle.plan = null; needle.put(false); bare(); Object.assign(now, { at: null, lamp: false, hers: true }); gear.mine = false; him.shine = 0; him.at(...SITS.chair).be('sit', 9, true).show(); kin.joins = 1; tl.put('joins'); keeper.stands(him.x, him.z, him.yaw); }

// ---------- 5: the shears -----------------------------------------------------------------------------------------------------------------------------
/** Always the same, so that she can learn it: he sews, he stops, his claw goes out without his looking, he snips, he lays them back, he holds his work against the lamp. */
function* works() { const there = () => now.at === 'needle' && keeper.state === 'sews'; for (; ;) for (const [name, s] of ROUND) { yield there; const on = name === 'sews'; needle.plan = null; if (needle.on !== on) needle.sews(on); kin.presses = on ? 0 : 1; tl.do(name); let t = 0; yield dt => (t += dt) > s || !there(); } }
function* shears() {
  D.chapter = 5; if (fresh(5)) { stage(5); if (!sat) hers(); yield fade(0, .8); } goal('shears'); now.light = null; if (now.hers) { yield () => outside() === false || room() !== 'choir'; if (outside()) { now.hers = false; kin.joins = 0; gear.mine = true; atWork(true); keeper.sits(); needle.put(true); } else yield* sitsthere(); }
  keeper.free = true; if (keeper.state !== 'sews') { if (!['hunt', 'notice', 'search', 'home', 'heeds'].includes(keeper.state)) { keeper.quits(); walks(); } yield () => keeper.state === 'sews'; } keeper.rests = 1e6; now.round = start(works()); goal('shears'); Object.assign(now, { why: 'reaches', way: stitched, slack: .15, must: () => needle.listens && now.at === 'needle' && from(1.3, -3.6) < 1.5 });
  yield* use('shears', SPOT.shears, .5, 1.25, k => her.reach(P.set(...SPOT.shears), min(1, k * 3))); her.reach(null, 0); ear('tik', { at: SPOT.shears, vol: .3 }); gear.shears.g.visible = false; now.armed = true; ear('cloth', { vol: .4 }); goal('mychair'); now.must = null; now.slack = .35; start(function* () { yield .4; for (let i = 0; i < 2; i++) { ear('pat', { at: [.35, .6, 1.1], near: 4 }); yield over(.5, k => { kin.pats = k; }); } kin.pats = 0; }());
  // His claw goes out, and there is nothing
  let s = 0; yield dt => { s += dt; return !needle.on && s > .4 || s > 4.2; }; stop(now.round); now.round = null; needle.plan = null; needle.sews(false); if (keeper.state === 'sews') { keeper.free = false; kin.presses = 1; const long = tl.do('gropes'); start(function* () { yield 5.8; if (tl.name === 'gropes') { now.at = null; now.lamp = true; ear('lifted', { at: REST, vol: .5 }); } }()); let t = 0; yield dt => (t += dt) > long || t > .6 && player.moves > 1; now.at = null; now.lamp = true; tl.stop(); if (t < long) calls({ x: player.x, z: player.z, kind: 'ran' }); }
  if (seat() !== 'her') yield* seeks(); yield* sewsOn(); yield* oldman();
}
/** Something the story lets him hear, from wherever he stands. */
function calls(l) { keeper.stands(him.x, him.z, him.yaw); keeper.free = true; keeper.told({ far: 99, from: l, ...l }); HE_[keeper.state]?.(); }
/** He sits where she belongs. Somebody knocks, and he looks over his shoulder. */
function* sitsthere() {
  Object.assign(now, { way: grace, why: 'still', slack: .35 }); yield .7; goal('stay'); D.fear = max(D.fear, .7); say('inmine'); yield 2.4; knocks(); yield 1.25; ear('knockone', { at: [0, .8, .6], near: 5 }); yield .5; hint('still', 4); now.must = after(.45); yield tl.do('over'); yield .3; now.must = null; hint(null); yield tl.do('leaves'); tl.stop(); kin.joins = 0; sat = true; now.hers = false; goal('shears'); keeper.stands(him.x, him.z, him.yaw, 'home'); him.be('stalk', 3); keeper.free = true;
}
/** Her chair is empty. He looks for her, and when the number is right again he comes back to it. */
function* seeks() { for (; ;) { keeper.free = true; keeper.stands(him.x, him.z, him.yaw); keeper.rests = 6; keeper.mark = { x: player.x, z: player.z }; keeper.known = now.hid; keeper.be('search'); HE_.search(); yield .5; yield () => seat() === 'her' || keeper.state === 'sews'; yield () => seat() !== 'her' || !['hunt', 'notice', 'stares', 'heeds', 'counts', 'catch'].includes(keeper.state); if (seat() === 'her') return; yield 5; } }
/** She holds out her sleeves to him of her own will. */
function* sewsOn() {
  goal('stay'); keeper.free = false; needle.plan = null; needle.sews(false); kin.presses = 1; Object.assign(now, { at: null, way: grace, why: 'still', slack: .35, must: after(.6) }); hint('still', 4); walks(); yield go(...OPEN, 1.7, .2); yield face(0, 0, 4); him.be('stand', 3).want({ look: -20 }, 2); now.high = 1.9; yield 1.1; him.want({ look: 18 }, 2); yield .9; now.high = 1.42; him.be('stalk', 3); yield go(2.95, 1.78, 1.7, .2, true); yield go(.62, 1.75, 1.6, .15, true); yield* downs(.62, 1.15, .30); now.light = 'small'; seated(.8); kin.sleeves = [1, 1]; yield go(-.74, 1.68, 1.5, .05, true); him.yaw = PI; him.be('stand', 4);
  // A needle out of his lapel. The left sleeve. His open hand asks for his shears, and he takes his teeth. In the other sleeve he meets steel, and goes on
  for (const i of [0, 1]) {
    const cuff = CUFF[i].clone(); if (i) { yield go(.74, 1.68, 1.4, .04, true); him.yaw = PI; } now.must = null; now.tune = .8; now.breath = 0; hint('hums', 2.4); const s = tl.do('sews on', { cuff, n: 1, s: 2.6 }); if (i) start(function* () { yield 1.1; ear('tik', { at: cuff, vol: 1 }); player.jolt = .25; D.fear = 1; }()); yield over(s, k => { kin.sleeves[i] = lerp(1, .66, clamp(k * 1.4 - .4, 0, 1)); }); now.tune = 0; hint('still', 3); now.must = after(.6); if (!i) yield tl.do('asks'); yield tl.do('bites', { cuff });
  }
  // One shoe is muddy. All the others shine
  tl.stop(); yield go(.62, 1.2, 1, .06, true); yield face(.62 - .52, 1.2 - .86, 5); yield tl.do('polishes'); tl.stop(); him.be('stalk', 4); now.lamp = true; ear('lifted', { at: gear.lamp.position, vol: .4 }); yield go(.55, 1.95, 1.4, .2, true); now.light = null; yield go(-3.2, 3.8, 2.2, .2, true); opens('tc', .6); now.ajar = null; yield go(-3.2, 5.4, 2.2, .2, true); now.ajar = 'tc'; shop.doors.tc = 1; now.must = null; hint(null); yield go(-2.8, 7.86, 1.6, .06, true); yield face(-2.8, 9, 4);
}

// ---------- 6: I'll move ---------------------------------------------------------------------------------------------------------------------------------
/** By the light of his lamp he looks at one of his singers. Every few seconds he straightens, and looks round. */
function* looksround() { for (; ;) { now.high = 1.95; tl.do('leafs', { at: V(-2.8, 1.18, 8.42) }); yield 5.4; ear('knuckle', { at: him.where('head'), vol: .9, near: 5 }); tl.stop(); him.be('stand', 4); yield .7; yield face(-3.2, 4.6, 3.4); now.turned = true; yield 1.5; now.turned = false; yield face(-2.8, 9, 3.4); } }
function* oldman() {
  D.chapter = 6; const back = again(6), on = back && far_ > 0; if (!back) far_ = 0; if (fresh(6)) { stage(6); if (on) { kin.here = gear.mine = false; kin.ropes = 1; } else { seated(.95); kin.sleeves = [.66, .66]; } now.armed = true; stop(now.job); bare(); him.at(-2.8, 7.86, 0).be('stand', 5, true); now.lamp = true; needle.put(false); if (!back) { now.ajar = 'tc'; shop.doors.tc = 1; map.open.tc = true; } yield fade(0, .8); } keeper.free = false; Object.assign(now, { at: null, must: null, light: null, why: 'still', way: undefined }); hint(null); const round__ = start(looksround()); if (!back) now.must = () => ['tc', 'choir'].includes(room()) || !!now.turned && !player.tied && map.clear(him.x, him.z, player.x, player.z, 1.5);
  if (!on) { yield* frees(); goal(null); start(whispers('sisters', 3.4)); yield* stands(); }
  if (!back) { yield 1.6; start(whispers('shutdoor')); yield .8; goal('shutit'); start(function* () { while (now.ajar) { yield () => now.turned || !now.ajar; if (now.ajar) hint('still', 1.6); yield () => !now.turned; } }()); yield* use('shutit', SPOT.shutit, 1.6, 2.1, k => { shop.doors.tc = 1 - k; her.reach(P.set(-3.2 + .5 * (1 - k), 1.2, 4.45), min(1, k * 6)); if (k > .05 && !now.creaks) { now.creaks = true; ear('hinge', { at: [-3.2, 1.2, 4.65], vol: .25, near: 1.5 }); } }); her.reach(null, 0); shop.doors.tc = 0; map.open.tc = false; now.door.tc = 0; now.ajar = null; ear('latch', { at: [-3.2, 1.1, 4.65], vol: .35 }); }
  stop(round__); now.must = null; hint(null); goal(on ? 'rope' : 'oldman'); let k0 = 0; tl.stop(); keeper.stands(him.x, him.z, him.yaw, 'errand'); keeper.list = ['cg_c', 'cg_g', 'Gb', 'Ga', 'Gi', 'Gj', 'ng_g', 'ng_n', 'Nm6', ['Nw', 6.4], 'np_n'].map(e => Array.isArray(e) ? e : [e, 0]); keeper.at = 0; keeper.rounds = 3; keeper.rests = 0; keeper.free = true; walks(); now.why = 'cracks';
  if (!on) { yield* use('oldman', SPOT.oldman, 1.8, 2.1, shear(SPOT.oldman, k => { kin.ropes = k; if (k0 < .5 && k >= .5) ear('thread', { at: SPOT.oldman, vol: 1 }); k0 = k; })); her.reach(null, 0); kin.ropes = 1; ear('thread', { at: SPOT.oldman, vol: 1 }); goal(null);
  // Why he never got up
  hands(false); also(over(.8, k => { kin.hem = ease(k); player.offset.y = -.55 * ease(k); })); ear('cloth', { vol: .7 }); yield turnTo(1.0, .45, .75, .9); yield .7; her.act('grab'); ear('scrape', { at: [.95, .1, 1.2], vol: .7 }); player.jolt = .15; yield 1; start(whispers('keeps', 2.8)); yield 1.4; also(over(.7, k => { player.offset.y = -.55 * (1 - ease(k)); })); yield turnTo(SEATS.old[0], 1.25, SEATS.old[1] - .1, .9); yield 1; start(whispers('illmove')); yield 1.6; kin.hem = 0; player.offset.y = 0; hands(true); goal('rope'); far_ = 1; }
  let ripped = null; const flaps = start(function* () { yield* use('sewn', SPOT.sewn, 1.6, 2, shear(SPOT.sewn, k => { shop.sewn = k; ripped ??= ear('rip', { at: SPOT.sewn }); })); her.reach(null, 0); map.open.tp = ways.open.tp = true; shop.sewn = 1; now.loud = { x: SPOT.sewn[0], z: SPOT.sewn[2], far: 8, kind: 'seam' }; }()); yield () => room() === 'press'; stop(flaps); D.focus = null; hint('cracks', 6);
  // Three strands, and he comes for every one of them. The first time he is far away. The second time he stands behind the door, listens, looks at the rope, and goes to where she hid the first time
  let first = null; if (far_ > 1) { gear.strands = 2; bare(); keeper.stands(-5.2, -11, -PI / 2); him.at(-5.2, -11, -PI / 2).be('stand', 5, true); } for (let i = 3 - gear.strands; i < 3; i++) {
    goal('rope'); if (first && i < 2) hint('other', 5); yield* use('rope', ROPE, 4, 2.1, shear([ROPE[0], 1.06, ROPE[2]], k => { gear.frayed = k; if (i === 2 && !player.cine) { player.x += (-12.55 - player.x) * .012; player.z += (-10.95 - player.z) * .012; } })); her.reach(null, 0); gear.strands = 2 - i; gear.frayed = 0; ear('strand' + i, { at: ROPE, near: 9, vol: 1.2 }); player.jolt = .6; if (i === 2) break; goal('hide'); hint(first ? 'other' : 'cracks', 5); keeper.rounds = 0; now.hid = null; if (i) yield 2.2 + .6 * min(3, mercy()); // he stands right behind the door
    if (!i && !seesHim()) { bare(); him.at(3.4, -8.3, -PI / 2); } calls({ x: ROPE[0] + .6, z: ROPE[2] + .3, kind: 'strand' }); keeper.quick = true; keeper.known = first; let t = 0; yield dt => (t += dt) > 3 && hisRoom() === 'press' || t > 22; first = null; const watch = start(function* () { for (; ;) { yield () => now.hid; first = now.hid; yield .5; } }()); if (i) { yield () => keeper.state !== 'search' && !['hunt', 'notice', 'stares', 'heeds'].includes(keeper.state); stop(watch); yield* above(); } else { yield () => hisRoom() === 'cotton' && !map.open.np && keeper.state === 'home' || hisRoom() !== 'press' && hisRoom() !== 'cotton' && hisRoom() !== 'np'; stop(watch); tl.stop(); him.be('stand', 4); keeper.stands(-5.2, -11, -PI / 2); him.at(-5.2, -11, -PI / 2); far_ = 2; }
  } yield* rides();
}
/** He goes up into the girder over her rope, and comes down on it head first, to the place where she has cut it. Then somebody moves, so that she is not seen. */
const GIRDER = 4.8, AT_HER = 3.2, BESIDE = [ROPE[0] - .2, ROPE[2] + .17], FRAY = V(ROPE[0], 1.06, ROPE[2]); // the height of his feet, up there and down here, and where he hangs next to the rope
function* above() {
  const [hx, hz] = BESIDE, over_ = V(hx, 2, hz); keeper.free = false; keeper.gaze = 0; now.lamp = false; tl.stop(); him.be('stalk', 5); yield go(hx, hz + .45, 2.2, .3); bare(); him.be('stand', 5); him.target = FRAY; yield .8; him.target = V(hx, GIRDER, hz); yield .6;
  // His wings shut out the moon. When there is light again, he hangs from the girder
  him.target = null; ear('wingopen', { at: over_, vol: 1.1, near: 6 }); him.be('wide', 9).want({ wide: 1, fold: 0 }, 12); yield .24; ear('wing', { at: over_, vol: 1.1, near: 6 }); yield over(.36, k => { him.y = 2.6 * k * k; world.dims = 1 - k; }); yield .08; him.flip = 1; him.at(hx, hz, 0, GIRDER).be('sleep', 5, true); yield .3; ear('creak', { at: [hx, GIRDER, hz], vol: .9, near: 6 }); yield over(.35, k => { world.dims = k; });
  const falls = function* () { const y0 = him.y; also(over(.15, k => { him.y = lerp(y0, 3.4, k); })); yield* WAYS.up(); }; Object.assign(now, { way: falls, why: 'cracks', must: () => him.flip > .5 && (from(hx, hz) < 2.4 || keeper.sees(me) > 0) }); D.fear = 1; hint('still', 6); him.act('lower'); him.shine = .8;
  D.glow = .9; start(function* () { yield () => { world.face.position.set(hx + .25, him.y - 2.05, hz + .95); return him.flip < .5; }; D.glow = 0; }()); // the bright floor under him lights his face
  const looks = start(function* () { yield 1.2; for (let s = 1; ; s = -s) { const a = keeper.gaze; yield over(1.3, k => { keeper.gaze = lerp(a, s, ease(k)); }); yield .4; } }());
  // One claw goes down the rope before him, to the strand that still holds. The other arm just hangs
  const grip = V(ROPE[0] + .09, GIRDER - 2, ROPE[2] + .20), hand = him.hand = { L: { to: grip, turn: him.palm(new T.Quaternion(), 'L', V(-.4, -.25, -.9).normalize(), V(-.9, .1, .35).normalize()), k: 0 } };
  yield 1.1; also(over(.4, k => { hand.L.k = k; })); him.want({ cL: .55 }, 5); for (const y of [4.3, 3.75, AT_HER]) { const y0 = him.y, g0 = grip.y; ear('rope', { at: [ROPE[0], y - 1.2, ROPE[2]], vol: 1, near: 6 }); yield over(.2, k => { grip.y = lerp(g0, y - 2.05, ease(k)); }); yield over(.45, k => { him.y = lerp(y0, y, ease(k)); }); yield .2; }
  ear('sniff', { at: FRAY, vol: 1 }); yield .5; ear('thread', { at: FRAY, vol: .9, near: 5 }); const g1 = grip.y; yield over(mercy() > 1 ? .7 : 2, k => { grip.y = g1 - .07 * sin(k * 4 * PI) * sin(k * PI); });
  // From the table: a chair, bowls, a voice that has not been loud for years
  ear('tray', { at: OLD, vol: 1.4, near: 9 }); yield .4; ear('heavy', { at: [.95, .2, 1.2], vol: 1.2, near: 9 }); ear('oldshout', { at: [.95, .9, .9], near: 9 }); say('imoving'); yield 1.1; now.must = null; stop(looks); keeper.gaze = 0; him.target = V(.9, 1.2, 1); ear('knuckle', { at: him.where('head'), vol: 1.2, near: 5 }); yield .7;
  // He lets go, and runs on all fours
  him.target = null; him.shine = 0; ear('coat', { at: over_, vol: 1.1, near: 6 }); yield over(.2, k => { hand.L.k = 1 - k; him.y = lerp(AT_HER, 2.6, k * k); }); him.hand = null; him.flip = 0; him.at(hx, hz + .3, PI / 2).be('crawl', 9, true); ear('heavy', { at: [him.x, .2, him.z], vol: 1.3, near: 6 }); player.jolt = .5; yield .22; yield go(-7.6, -11, 6.2, .3); opens('np', .7); ear('doorjam', { at: [-6.6, 1.2, -11], vol: 1 }); yield go(-4.2, -11, 6.2, .3); him.at(1.6, 1.8, PI).be('stalk', 5, true); keeper.stands(1.6, 1.8, PI);
  start(function* () { for (let i = 0; i < 4; i++) { ear(i % 2 ? 'heavy' : 'scrape', { at: [.95, .3, 1.1], vol: .9, near: 8 }); yield 1.6; } if (gear.lift) return; needle.sews(true); }()); start(function* () { yield 24; if (gear.strands && !gear.lift) { needle.sews(false); him.at(-5.9, -11, -PI / 2); calls({ x: ROPE[0] + .5, z: ROPE[2], kind: 'strand' }); } }());
}
/** The weight falls and she goes up. */
function* rides() {
  goal(null); hint(null); hands(false); keeper.free = false; now.must = null; D.fearGoal = .3; ear('hoist', { at: ROPE, near: 6 }); player.shake = .8; const x0 = player.x, z0 = player.z; also(over(.8, k => { player.x = lerp(x0, -13.1, ease(k)); player.z = lerp(z0, -11.3, ease(k)); })); her.act('clutch'); yield .5; also(turnTo(-9, 1.2, -8, 1.4)); start(function* () { yield .8; ear('shearsfall', { at: [-12, .1, -10.4], near: 5 }); yield 1.6; needle.sews(false); }()); let done = false; start(function* () { yield over(5.5, k => { gear.lift = (PLATFORM.up - 1.9) * ease(k); player.offset.y = gear.lift; }); done = true; }());
  yield 3.4; ear('exhale', { vol: .7 }); knocks(); yield () => done; yield 1.1; also(turnTo(-13.1, 9, -12.2, .5)); ear('knockone', { at: [-13.2, 5.6, -11.4], near: 5, vol: 1.3 }); D.fear = 1; player.jolt = .5; yield 1.6; also(over(1.4, k => { world.day = 1 + ease(k); })); ear('gate', { at: [-13.2, 5.4, -11.4], vol: 1 }); yield over(1.2, k => { shop.hatch = ease(k); }); yield 1.1; yield fade(1, .5); hands(true); player.offset.y = 0; yield* travel(mill, 9);
}

// ---------- how it ends ----------------------------------------------------------------------------------------------------------------------------
/** What is left of her sits at his table, and the number is right. */
function grave() {
  clears(); him.show(false); stage(0, true); stop(now.job); bare(); keeper.free = false; now.at = null; him.show(false); now.light = world.light = 'table'; world.jumps = true; kin.here = true; her.stand(0); her.sack(1); her.alive(0); D.showHer = { x: HER.x, z: HER.z + .06, yaw: PI, y: -.42, bob: 0 }; her.body.visible = true; const a = V(2.5, 1.62, -.30), b = V(2.1, 1.55, -.20), l = V(-.05, 1.02, 1.0); player.x = a.x; player.z = a.z; player.cine = { pos: a.clone(), look: l, fov: 46 }; start(function* () { yield over(16, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }());
}

const HERE = cross(2.55, -4.2, 0, 1.05), AMONG = { at(o) { o.position.x = 9.4; o.position.z = 5.6; o.rotation.y = -PI / 2; }, take: on => gear.room(5.6, on) };
export const work = {
  id: 'work', needs: [...Work.needs], map, starts: STARTS, get back() { return far_ ? { 6: [-10.6, 3.2, 0] } : null; }, scenes: [sunday, missing, chairs, cotton, choir, shears, oldman], stage, tick, air, bodies: [], now, keeper, seats: 'sit', next: [], echo: { table: 'hall', cotton: 'office', gallery: 'hall', press: 'plant', choir: 'hall' }, spot: { ...SPOT },
  build(assets) { world = this.world = new Work(renderer, assets); ({ shop, gear, kin } = world); work.shop = shop; work.gear = gear; work.kin = kin; },
  show(on) { shows(on); world.all = on; gear.sack.visible = kin.lap.visible = tl.pin.visible = tl.thread.mesh.visible = on; if (on) him.at(0, -2.4, 0).show(); }, reset() { clears(); if (tl) bare(); her.reach(null, 0); her.seat = null; player.offset.set(0, 0, 0); player.roll = 0; now.must = null; now.tune = 0; now.light = null; kin.peeks = kin.hem = 0; }, leave() { clears(); if (tl) bare(); him.show(false); D.lamp = null; her.seat = null; }, grave,
  /** Finished ones wait in every room. Beside his machine, between the coats, at the end of the bales, over the choir, next to the hoist. */
  kept: n => [[HERE], [HERE, AMONG], [AMONG, cross(13.6, 7.6, 7.6, .8)], [cross(-5.9, -9.7, 6, -8), cross(-2.4, -12.7, -3.3, -10.9)], [[-2, 10.15, PI, .8], cross(5, 12.1, -1, 7.5)], [HERE, cross(-6.1, -3.9, -3.2, 3.6)], [cross(-8.5, -12.6, -10.6, -7), HERE]][n],
  /** An empty place among his figures. */
  find(x, z, r) { if (map.under(x, z) || now.bound) return null; let best = null, d = r; for (const id in EMPTY) { const e = EMPTY[id], q = hypot(e.x - x, e.z - z); if (q < d && map.roomAt(x, z) === map.roomAt(e.x, e.z)) { d = q; best = { ...e, id, n: id, rests: true }; } } return best; },
  /** The way to his shears goes round the room he is in, and round the open end of the table: not past his elbow. */
  way(id, end) { if (id === 'shears') return ['press', 'pc', 'choir'].includes(room()) ? [-3.2, 5.4] : player.x > 1.6 && player.z < .2 ? [1.45, -3.2] : [3.1, -.4]; return id === 'rope' ? [-11.4, -10.2] : id === 'seat' ? [11.9, 3.8] : id === 'mychair' ? [0, 1.75] : id === 'shutit' ? [-3.2, 3.9] : id === 'wayout' && end === SPOT.hoist ? [-13.2, -11.3] : id === 'wayout' && end === SPOT.wayout ? [11.9, 3.8] : [end[0], end[2]]; },
  /** The cloth hangs down to the floor. Under it she breathes as if he were far away. */
  hides: () => below() && kin.peeks < .1 || !!seat() && away() > 2 /* whoever holds still from the moment he comes in must get to the end of his count */, pale: .2, /* white walls: a lamp needs less */
  ground: () => room() === 'cotton' ? 'cotton' : 'step', draw(dt) { world.update(dt, camera); },
};
