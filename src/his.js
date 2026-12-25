import * as T from 'three';
import { CHASE, HOOKS, map } from './layout.js';
import { D, V, ahead, around, bed, clamp, ear, ease, eyes, fade, from, goal, hands, her, him, hint, lerp, looking, over, player, sound, start, stepTo, stop, both, travel, turnTo, use } from './director.js';
import { BONE, Ghost, Motes, pillars } from './ghost.js';
import { mill } from './mill.js';
import { EYE } from './player.js';
import { house } from './house.js';
import { air } from './kit.js';
import { ui } from './ui.js';

// The night before. The same hall, and you look out of his eyes: black, until something moves. Somebody runs in with a parcel's worth of life left, and you are hungry.
const EYES = 2.16, STEP = 2.35, SLOW = 1.45, low = y => y + EYE - EYES; // how high he looks from, how fast he walks, and before he is awake. low: turnTo thinks these are her eyes
let world, props, crows, me, prey, motes, rain, dropped, rolling = null, at = null, man = null, held = 0;

// ---------- what he sees -------------------------------------------------------------------------------------------------------------
/** His own two hands, as he sees them. */
export const mine = () => me ??= new Ghost(him.g, .5);
function ghosts(on) { mine(); prey ??= new Ghost(her.body, 1.15); me.show(on); prey.show(on); crows.ghost(on); him.b.Neck2.scale.setScalar(on ? .001 : 1); rain.visible = motes.o.visible = on; world.dome.visible = !on; air.uBone.value = on ? 1 : 0; }
function stage() {
  mill.stage(1); for (const k in map.open) mill.door(k, 0); world.office(0); world.van(0); world.gloom = 0; crows.him(false); ui.rule(false); ghosts(true); him.at(CHASE.start[0], CHASE.start[1], -Math.PI / 2).be('seek', 5, true).show();
  sound.room(D.room = 'hall'); Object.assign(D, { chapter: -1, his: true, sacked: false, taught: false, torch: 0, dread: 0, storm: 0, stormGoal: 0 }); her.sack(1); her.stand(0); her.alive(1); her.whole.shiver = her.whole.nod = 0; her.carry = null; me.wild.value = prey.wild.value = 0; dropped.visible = false; rolling = at = man = null;
}

// ---------- the one who runs -----------------------------------------------------------------------------------------------------------
/** Along the points at v metres a second, through whatever hangs there. */
const flee = (points, v) => { let i = 0; return dt => {
  const [x, z] = points[i], dx = x - man.x, dz = z - man.z, d = Math.hypot(dx, dz); man.speed += clamp(v - man.speed, -20 * dt, 13 * dt); man.running = man.speed > 2.6; man.yaw += clamp(around(Math.atan2(dx, dz) - man.yaw), -9 * dt, 9 * dt);
  const k = Math.min(d, man.speed * dt), was = Math.floor(man.bob); man.x += dx / (d || 1) * k; man.z += dz / (d || 1) * k; man.bob += k / 1.12; man.vx = dx / (d || 1) * man.speed; man.vz = dz / (d || 1) * man.speed; if (Math.floor(man.bob) > was) { ear('step', { at: [man.x, .1, man.z], vol: 1, near: 3.4 }); motes.puff(man.x, .05, man.z, 0, .1, 0, .12, 9, .8); }
  if (crows.brush(man.x, man.z, .3, man.vx * .7, man.vz * .7) >= 0 && (man.hit = (man.hit ?? 0) - dt) < 0) { man.hit = .3; ear('rustle', { at: [man.x, 1.4, man.z], vol: 1, near: 3 }); ear('rope', { at: [man.x, 2.7, man.z], vol: .7, near: 3 }); }
  if (d < .12 && ++i === points.length) { halt(); return true; } return false; }; };
const halt = () => { man.speed = man.vx = man.vz = 0; man.running = false; };
const face = (x, z, rate) => dt => { const off = around(Math.atan2(x - man.x, z - man.z) - man.yaw); man.yaw += clamp(off, -rate * dt, rate * dt); return Math.abs(off) < .04; };
const mouth = V(), breath = (vol, k = 1) => { her.whole.B.head.getWorldPosition(mouth); const s = Math.sin(man.yaw), c = Math.cos(man.yaw); ear('manbreath', { at: [mouth.x, mouth.y, mouth.z], vol, near: 3.4 }); motes.puff(mouth.x + s * .16, mouth.y + .02, mouth.z + c * .16, s * .55, .12, c * .55, .035, 16 * k, .16); };

function* runs() {
  let t = 0, call = 0; const b0 = player.bob, [first, ...more] = CHASE.enter; yield dt => { t += dt; if (t > 4 && (call -= dt) < 0) { call = 2.3; ear('manbreath', { at: [first[0], 1.6, first[1]], vol: 1, near: 5 }); } return t > 16 || t > 3.2 && (t > 7 || player.bob > b0 + 1) && looking([first[0], 1.4, first[1] + 2], .72); }; // the first steps are yours, and slow. Nobody runs in behind your back: until you look there you only hear him
  Object.assign(man, { x: first[0], z: first[1], yaw: 0 }); her.body.visible = true; her.carry = 'torch'; prey.fresh = true; breath(1); mark = at; /* the cross is on whatever moves */ yield flee(more, 4.5); mark = null;
  // He sees you. He knows the rule
  start(function* () { yield over(1.2, k => { player.pace = lerp(SLOW, STEP, k); }); }());
  ear('mangasp', { at: [man.x, 1.6, man.z], vol: 1.2, near: 5 }); yield face(player.x, player.z, 11); her.alive(0); t = 0; yield dt => (t += dt) > 5 || t > .9 && from(man.x, man.z) < 6;
  ear('mangasp', { at: [man.x, 1.6, man.z], vol: 1, near: 5 }); her.alive(1); start(lets()); mark = at; yield flee(CHASE.flee, 5);
  // One more coat in the row
  const hook = crows.list[CHASE.hook], a = { x: man.x, z: man.z, yaw: man.yaw }, turn = around(hook.yaw - man.yaw); ear('cloth', { at: [hook.x, 1.6, hook.z], vol: 1, near: 3 }); ear('rope', { at: [hook.x, 2.7, hook.z], vol: 1, near: 3 }); crows.push(CHASE.hook, .3, .5); yield over(.55, k => { k = ease(k); man.x = lerp(a.x, hook.x, k); man.z = lerp(a.z, hook.z, k); man.yaw = a.yaw + turn * k; man.y = .3 * k; her.stand(k); }); yield* hides();
}
/** He lets go of his torch. It glows for as long as it rolls. */
function* lets() {
  yield () => man.z > 6.3; her.carry = null; dropped.visible = true; dropped.position.set(man.x, 1.05, man.z); rolling = { vx: man.vx * .55, vy: 1, vz: man.vz * .55, spin: 9 }; ear('metal', { at: [man.x, .1, man.z], vol: .8, near: 3, delay: .42 });
}
/** Nobody stays still for ever: his heart, his breath and his fingers give him away, more every time. */
function* hides() {
  let t = 0, beat = 0, puff = 2.6, slip = 4.6, k = 0; mark = null; yield dt => {
    t += dt; const d = from(man.x, man.z), near = clamp(1.3 - d / 6, 0, 1), fear = clamp(.25 + t / 30 + near * .5, 0, 1); her.alive(clamp(t / 12, 0, 1)); if ((beat -= dt) < 0) { beat = lerp(.86, .42, fear); ear('heart', { at: [man.x, 1.4, man.z], vol: .5 + .6 * fear, near: 3.6 }); }
    if ((puff -= dt) < 0) { puff = lerp(3.4, 1.7, fear); breath(.35 + .5 * fear, .6 + fear); } if ((slip -= dt) < 0) { slip = lerp(4.4, 2.2, fear); k = 1; ear('cloth', { at: [man.x, 1.5, man.z], vol: .3 + .5 * fear, near: 3 }); if (t > 18) ear('rope', { at: [man.x, 2.7, man.z], vol: .6, near: 3 }); }
    k *= Math.exp(-1.1 * dt); her.whole.shiver += (clamp((t > 3 ? .16 : 0) + k * (.35 + fear) + near * .35, 0, 1.4) - her.whole.shiver) * (1 - Math.exp(-14 * dt)); if (t > 9 && t - dt <= 9) hint('dark', 6); mark = t > 9 || k > .4 ? at : null; return false; };
}

// ---------- the scene ---------------------------------------------------------------------------------------------------------------------
let mark = null;
function* seek() {
  stage(); ahead(house); mark = null; man = { x: 0, y: 0, z: -40, yaw: 0, pitch: 0, speed: 0, bob: 0, running: false, vx: 0, vz: 0 }; at = [0, 1.55, -40]; D.showHer = man; D.zoom = -7; eyes.u.his.value = 1; Object.assign(player, { eye: EYES, pace: SLOW, may: false, pitch: -.05 });
  start(function* () { yield () => { const s = Math.sin(player.facing), c = Math.cos(player.facing); him.x = player.x - s * .2; him.z = player.z - c * .2; him.yaw = player.facing; at[0] = man.x; at[2] = man.z; return false; }; }());
  start(function* () { yield fade(0, 3.4); }()); yield 1.4; goal('catch'); start(function* () { yield 1.1; hint('walk', 7); let t = 0; yield dt => (t += dt) > 6 || player.bob > 2.2; hint(null); }()); const story = start(runs());
  yield* use('catch', at, .3, 1.95); stop(story); yield* takes();
}
/** Two hands, and it is bright, and then it is over. */
function* takes() {
  const x = man.x, z = man.z, a = Math.atan2(player.x - x, player.z - z), px = x + Math.sin(a) * .98, pz = z + Math.cos(a) * .98, L = V(), R = V(), H = V(), c = Math.cos(a), s = Math.sin(a), hold = (k, f = .05, t = 0) => { const C = Math.cos(a + t), S = Math.sin(a + t); her.whole.B.head.getWorldPosition(H); L.set(H.x + C * .17 * k + S * f, H.y + .08, H.z - S * .17 * k + C * f); R.set(H.x - C * .17 * k + S * f, H.y + .08, H.z + S * .17 * k + C * f); }; /* f: how far before the face, t: how far they have turned it */ mark = null; goal(null); hint(null); hands(false); halt(); held = 1; hold(1.6);
  her.alive(1); her.whole.shiver = 1.2; ear('mangasp', { at: [x, 1.6, z], vol: 1.4, near: 3 }); ear('coat', { vol: 1 }); him.act('take', 14); him.hand = { L: { k: 0, to: L, turn: him.palm(new T.Quaternion(), 'L', V(-s, .35, -c).normalize(), V(-c, 0, s)) }, R: { k: 0, to: R, turn: him.palm(new T.Quaternion(), 'R', V(-s, .35, -c).normalize(), V(c, 0, -s)) } };
  start(function* () { yield face(player.x, player.z, 9); }()); yield both(stepTo(px, pz, .28), turnTo(x, low(man.y + 1.6), z, .28, px, pz), over(.24, k => { him.hand.L.k = him.hand.R.k = ease(k); hold(1.6 - .6 * k); her.whole.nod = -.42 * ease(k); })); player.shake = 1.6; ear('rustle', { at: [x, 1.6, z], vol: 1.2 });
  const writhes = (k, dt) => { prey.wild.value = k * k * 2.6; man.x = x + Math.sin(D.time * 47) * .02 * k; man.z = z + Math.cos(D.time * 39) * .02 * k; motes.puff(man.x, 1.5, man.z, 0, .3, 0, .3, 60 * dt, 1.2); }; yield over(.5, (k, dt) => { writhes(k * .7, dt); hold(1 - .12 * k); });
  // His claws close over the eyes, and then they turn
  const q = him.hand, from_ = [q.L.turn.clone(), q.R.turn.clone()], shut = [him.palm(new T.Quaternion(), 'L', V(-c * .45, .85, s * .45).normalize(), V(-s, 0, -c)), him.palm(new T.Quaternion(), 'R', V(c * .45, .85, -s * .45).normalize(), V(-s, 0, -c))]; ear('claw', { at: [x, 1.6, z], vol: 1.1, near: 2 }); yield over(.42, (k, dt) => { writhes(.7 + .3 * k, dt); k = ease(k); hold(.88 - .5 * k, .05 + .09 * k); q.L.turn.slerpQuaternions(from_[0], shut[0], k); q.R.turn.slerpQuaternions(from_[1], shut[1], k); her.whole.nod = -.42 - .25 * k; });
  ear('snap', { at: [x, 1.6, z], vol: 1.2, near: 3 }); player.shake = 1.2; const UP = V(0, 1, 0), l = q.L.turn.clone(), r = q.R.turn.clone(), turned = new T.Quaternion(); yield over(.1, k => { const t = 1.15 * k; her.whole.turn = t; hold(.38, .14, t); turned.setFromAxisAngle(UP, t); q.L.turn.multiplyQuaternions(turned, l); q.R.turn.multiplyQuaternions(turned, r); }); her.alive(0); yield .12; ear('drop', { vol: 1, over: true }); yield over(.3, k => { eyes.u.white.value = k * k * ui.set.flashes; prey.wild.value = 3 + 5 * k; }); yield .12;
  eyes.u.black.value = 1; eyes.u.white.value = 0; sound.hush(.05, .06); her.body.visible = false; yield .9; for (const v of [1, .85, .95]) { ear('sew', { vol: v, over: true }); yield .62; } yield .35; sound.hush(1, .8); ear('rope', { vol: .8 }); ear('drop', { vol: .55 }); ui.card(true); yield* travel(house, 0, function* () { yield 4.4; }());
}

// ---------- once a frame ------------------------------------------------------------------------------------------------------------------
function tick(dt) {
  if (!man) return;
  if (crows.brush(player.x, player.z, .36, player.vx, player.vz) >= 0 && player.speed > .6 && D.time > held) { held = D.time + .6; ear('rope', { at: [player.x, 2.7, player.z], vol: .55 }); ear('rustle', { vol: .4 }); }
  if (man.y > .2) { const h = CHASE.hook, l = crows.list[h]; crows.t[h] = around(man.yaw - l.yaw) - crows.look[h].yaw * .4; for (const k of ['tv', 'bx', 'bz', 'vx', 'vz']) crows[k][h] = 0; } // the bar turns with whoever is on it
  if (man.speed > 1) motes.puff(man.x, .95, man.z, man.vx * .12, .1, man.vz * .12, .38, 110 * dt * man.speed / 5, .35);
  for (const l of crows.list) { if (l.i >= HOOKS || !l.floor) continue; const v = Math.hypot(crows.vx[l.i], crows.vz[l.i]); if (v > .3) motes.puff(l.x + crows.bx[l.i], 1.1, l.z + crows.bz[l.i], crows.vx[l.i] * .4, 0, crows.vz[l.i] * .4, .4, 9 * dt * v, .2); }
  if (rolling) { const r = rolling, p = dropped.position; r.vy -= 9.8 * dt; p.x += r.vx * dt; p.y += r.vy * dt; p.z += r.vz * dt; if (p.y < .03) { p.y = .03; if (r.vy < -1) { ear('metal', { at: [p.x, .1, p.z], vol: .35, near: 3 }); r.vy *= -.32; } else r.vy = 0; } const drag = p.y < .05 ? 1.1 : .2; r.vx *= Math.exp(-drag * dt); r.vz *= Math.exp(-drag * dt); r.spin *= Math.exp(-drag * .8 * dt); dropped.rotation.set(0, dropped.rotation.y + r.spin * .5 * dt, dropped.rotation.z + r.spin * dt); r.glow = Math.hypot(r.vx, r.vy, r.vz) + r.spin * .12; if (r.glow < .05) rolling = null; }
  glass.color.setRGB(...BONE).multiplyScalar(.62 * (1 - Math.exp(-2.3 * (rolling?.glow ?? 0))));
}
const glass = new T.MeshBasicMaterial(), C = new T.Color(), POOL = [];
/** The four lamps of the hall go to whatever glows the most, so the floor and the coats round it can be seen a little. */
function light() {
  POOL.length = 0; if (man && her.body.visible && man.speed + her.whole.shiver > .05) POOL.push([man.x, 1.2 + man.y, man.z, clamp(man.speed * 1.9, her.whole.shiver * .5, 8) + prey.wild.value * 5]); const near = [...world.gaps].sort((a, b) => from(a[0], a[1]) - from(b[0], b[1])); for (const [x, z, w, d] of near.slice(0, 3)) POOL.push([x, .9, z, 2 + 1.6 * w * d]);
  world.pool.forEach((p, i) => { const [x, y, z, k] = POOL[i] ?? [0, -9, 0, 0]; p.color.copy(C.setRGB(1, .95, .84)); p.distance = 7; p.position.set(x, y, z); p.intensity = k; air.uLampAt.value[i].copy(p.position); air.uLampOn.value[i].copy(p.color).multiplyScalar(k * .05); });
}

export const his = {
  id: 'his', needs: [], map, get spot() { return { catch: mark }; }, starts: [[...CHASE.start, Math.PI / 2]], scenes: [seek], stage, tick, bodies: [],
  build() {
    ({ world, props, crows } = mill); this.world = world; this.props = props; this.crows = crows; const high = x => 9.7 - .225 * Math.abs(x); rain = pillars(world.scene, world.gaps, high); motes = new Motes(world.scene);
    world.scene.add(dropped = her.whole.spare(glass));
  },
  show(on) { her.stand(0); ghosts(on || D.place === his); },
  /** Back to how everybody else sees it. */
  leave() { if (me) ghosts(false); D.his = false; him.show(false); her.body.visible = false; her.alive(1); her.whole.shiver = her.whole.nod = her.whole.turn = 0; dropped.visible = false; rolling = null; },
  reset() { mill.reset(); },
  air() { bed('hisbreath', .3, { fade: 2 }); bed('rain', .3); bed('building', .5); bed('wind', .12); },
  ground: () => 'step', find: () => null,
  draw(dt) { crows.update(dt, D.world.eye && player.camera); props.update(dt, player.camera); world.update(dt, player.camera); me.update(dt, player.vx * .72, player.vz * .72); if (her.body.visible) prey.update(dt); light(); },
};
