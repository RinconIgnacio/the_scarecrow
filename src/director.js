import * as T from 'three';
import { HANG } from './map.js';
import { loadAll, phone, shaders } from './load.js';
import { Him } from './him.js';
import { Player, EYE } from './player.js';
import { Her } from './her.js';
import { Eyes } from './post.js';
import { Sound, SHOTS } from './sound.js';
import { ui } from './ui.js';
import { hears } from './hears.js';
import { Kept } from './kept.js';
import { kill, scratch } from './kill.js';

// What every place of the story shares: the clock, her hands and ears, him, and what he does to her. How he kills her is in kill.js. The places are mill.js and its sisters, see BUILD.md.
export const { clamp, lerp } = T.MathUtils, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k), around = a => Math.atan2(Math.sin(a), Math.cos(a));
export const canvas = document.getElementById('view'), renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = !phone; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18; renderer.info.autoReset = false;
export const camera = new T.PerspectiveCamera(68, 1, .05, 300), player = new Player(camera, canvas), sound = new Sound();
export let him, her, eyes, kept;
/** How the night stands. Everybody may read it, the story sets it. place: where we are. world: its light and weather. glow: how bright his face is lit when the place asks for it. his: we look out of his eyes, not hers. deaths: how often he has killed her, met: how often he has walked off from her, hung: how often he has hung her up, tries: how often in the scene `stuck`, last: the way he did it. again: she died in this scene and it begins once more, so nobody has to hear the same words twice */
export const D = { place: null, world: null, watch: null, state: 'load', deaths: 0, met: 0, hung: 0, tries: 0, stuck: null, last: null, again: false, played: 0, time: 0, chapter: 0, goalId: null, fear: 0, fearGoal: 0, torch: 0, dim: 1, focus: null, doing: null, cutting: false, sacked: false, taught: false, loud: null, heardAt: -9, storm: .4, stormGoal: .4, dread: 0, glow: 0, flashAt: -9, flashNext: 9, showHer: null, lamp: null, his: false, zoom: 0, grinding: 0, room: 'yard', lows: 0, lowAt: -99 };

// ---------- the clock: a story is a generator, and the clock drives it ---------------------------------------------------------------
let tasks = []; const heard = new Set(); // what somebody has said in this scene: whoever dies does not have to hear it again
export const start = g => { const t = { g, wait: null }; tasks.push(t); return t; }, stop = t => { tasks = tasks.filter(o => o !== t); };
function advance(t, dt) { for (let guard = 0; guard < 60; guard++) { if (typeof t.wait === 'number') { if ((t.wait -= dt) > 0) return; } else if (t.wait && !t.wait(dt)) return; dt = 0; const r = t.g.next(); if (r.done) return stop(t); t.wait = r.value ?? .0001; } }
/** Everything else waits while this plays, then goes on where it was. */
export function cut(g) { const rest = tasks; tasks = []; D.cutting = true; D.focus = null; ui.use(null); start(function* () { yield* g; D.cutting = false; tasks.push(...rest); }()); }
export const over = (seconds, f) => { let t = 0; return dt => { t = Math.min(seconds, t + dt); f(t / seconds, dt); return t >= seconds; }; }, say = id => { if (D.again && heard.has(id)) return; heard.add(id); ui.say(id); }, goal = id => { D.goalId = id; markAt = 0; ui.goal(id); };
/** A sign on the glass. It goes as soon as she does what it says: from then on it would only cover him. */
const DONE = { let: () => player.still, still: () => player.still, far: () => player.still, hang: () => player.bar, quiet: () => player.still, flash: () => player.still, lying: () => player.still, tucked: () => player.still, alone: () => player.still }; export const hint = (id, s = 6) => { if (!DONE[id]?.()) ui.hint(id, s); };
/** "Hold still", and once more whenever she stops too soon: until she has done it for s seconds, with him no further off than near. */
const KNOWS = 420, OLD = ['still', 'far']; // seconds of the night after which she knows that sign. From then on it does not give him away any more: it only comes when she goes on moving, or where he has killed her already
export const tells = (id = 'still', s = 1, near = 99) => start(function* () { let t = 0, late = 0; yield dt => { late = player.still ? 0 : late + dt; if (!player.still && ui.sign !== id && (late > .9 || D.played < KNOWS || mercy() || !OLD.includes(id))) hint(id, 99); t = player.still && player.hold && away() < near ? t + dt : 0; return t > s; }; }());
let errand = null; export const send = g => { if (errand) stop(errand); errand = g ? start(g) : null; }; // something he does on his own while the story goes on
export const from = (x, z) => Math.hypot(player.x - x, player.z - z), away = () => from(him.x, him.z), looking = (p, cos = .97) => look.set(...p).sub(camera.position).normalize().dot(camera.getWorldDirection(ray)) > cos, look = V(), ray = V();
export const fade = (to, s) => { const a = eyes.u.black.value; return over(s, k => { eyes.u.black.value = lerp(a, to, k); }); };
/** Look at a point. px, pz: where she will stand by then. */
export const turnTo = (x, y, z, s, px = player.x, pz = player.z) => { const a = player.yaw, d = around(Math.atan2(px - x, pz - z) - a), p = player.pitch, r = Math.hypot(x - px, z - pz); return over(s, k => { k = ease(k); player.yaw = a + d * k; player.pitch = p + (Math.atan2(y - EYE - player.offset.y, r) - p) * k; }); }; // also from her knees
export const stepTo = (x, z, s) => { const a = player.x, b = player.z; return over(s, k => { k = ease(k); player.x = lerp(a, x, k); player.z = lerp(b, z, k); }); }, both = (...f) => { const done = f.map(() => false); return dt => { f.forEach((g, i) => { done[i] ||= g(dt); }); return done.every(Boolean); }; };
/** Slowly closer, by so many degrees. D.zoom = 0 lets go. */
export function* push(deg, s) { yield over(s, k => { D.zoom = deg * ease(k); }); }
export const hands = on => { player.free = player.legs = player.may = on; };
/** Black: this scene begins right here, for a test or from the menu. */
export const fresh = n => D.chapter === n && eyes.u.black.value > .5, /* and he has killed her in it before */ again = n => D.again && fresh(n);

// ---------- ears -------------------------------------------------------------------------------------------------------------
const COUNTS = {}; for (const s of SHOTS) { const m = /^(\D+)(\d)$/.exec(s); if (m) COUNTS[m[1]] = Math.max(COUNTS[m[1]] ?? 0, +m[2] + 1); }
export const ear = (name, o = {}) => COUNTS[name] ? sound.any(name, COUNTS[name], o) : sound.play(name, o), loops = {};
export const bed = (name, vol, o = {}) => { if (!loops[name] && vol < .004) return null; return (loops[name] ??= sound.loop(name, { vol: 0, random: true, ...o })).set(vol, o.fade ?? 1.5); };
export const drop = () => { sound.silence(); for (const k in loops) delete loops[k]; }, wall = p => D.place.hears?.(p) || D.place.map.clear(player.x, player.z, p.x, p.z, 9) ? 0 : 900;
const LOUD = { claw: .8, creak: .5, sniff: .9, rasp: .9, hiss: .8, growl: .9, shriek: 1, wing: .7, wingopen: 1, knuckle: .7, tap: .9, scrape: .55, coat: .5, rope: .7, bump: .6, rustle: .7 };
export function flash(k = 1, late = .5) { if (D.time - D.flashAt < .8) return; D.flashAt = D.time; D.flashNext = 9 + 13 * Math.abs(Math.sin(D.time * 7.7)); D.world.flash(k * ui.set.flashes); ear('thunder', { delay: late, vol: .45 + .5 * k, vary: .12 }); }

// ---------- doing things: hold E. What is done stays done, so she can stop and hide -----------------------------------------------
export function* use(id, p, hold, reach = 2.1, during) {
  let t = 0; player.use = false;
  yield dt => { const flat = from(p[0], p[2]), ok = !player.still && flat < reach && (flat < .45 || looking(p, flat < 1.2 ? .72 : .84)); D.focus = ok ? clamp(t / hold, 0, 1) : null; D.doing = id; if (ok && player.use) { t += dt; during?.(clamp(t / hold, 0, 1), dt); } else if (during) her.reach(null, 0); return t >= hold; };
  D.focus = null; player.use = false;
}
/** He walks there without his rules, round the rows or straight through them. */
export const go = (x, z, v = 1.05, stopAt = .08, through = false) => { let path = null; return dt => {
  path ??= through ? [[x, z]] : D.place.map.route(him.x, him.z, x, z); if (!path.length) return true; const [a, b] = path[0], d = Math.hypot(a - him.x, b - him.z), end = path.length === 1; if (d < (end ? stopAt : .3)) { path.shift(); return end; }
  const way = Math.atan2(a - him.x, b - him.z), off = around(way - him.yaw), k = Math.min(d, v * dt * clamp(1.25 - Math.abs(off), 0, 1) * (end ? clamp(d * 2.2, .35, 1) : 1)); him.yaw += clamp(off, -3 * dt, 3 * dt); him.x += Math.sin(way) * k; him.z += Math.cos(way) * k; return false; }; };
export const face = (x, z, rate = 3) => dt => { const off = around(Math.atan2(x - him.x, z - him.z) - him.yaw); him.yaw += clamp(off, -rate * dt, rate * dt); return Math.abs(off) < .06; };
/** Right before her eyes. */
export const nose = V(), before = (r = .42) => nose.set(player.x + Math.sin(player.facing) * r, camera.position.y - .05, player.z + Math.cos(player.facing) * r), sleeve = V(), palm = new T.Quaternion();

// ---------- from one place to the next -------------------------------------------------------------------------------------------
let own = null; const NEEDS = [Her.needs, Him.needs, Kept.needs];
/** Loads a place and builds it, while another one may still be playing. place.uses: the places whose world it borrows */
export function prepare(place, step = () => { }) {
  return place.ready ??= (async () => {
    for (const p of place.uses ?? []) await prepare(p); const [assets] = await Promise.all([loadAll(own ? place.needs : [...NEEDS, ...place.needs], step), own ? null : sound.load()]); place.build(assets);
    if (!own) { own = place.world.scene; him = new Him(own, assets); her = new Her(camera, own, assets); camera.add(her.whole.self); her.solid = touches; kept = new Kept(her.whole, assets); eyes = new Eyes(renderer, own, camera); him.solid = (x, z, y, far) => strokes(x, z) || !far && touches(x, z, y); him.on = (name, p, v = 1) => { D.place.on?.(name, p); if (name === 'drags') { if (Math.hypot(p.x - player.x, p.z - player.z) < .55) { ear('rustle', { at: p, vol: .9, near: 2 }); player.jolt = Math.max(player.jolt, .22); D.fear = 1; } else ear(strokes(p.x, p.z) ? 'cloth' : 'scrape', { at: p, vol: strokes(p.x, p.z) ? .4 : .16 * v, near: 1.8, rate: .7, muffle: wall(p) }); return; } if (name === 'claw' && him.y < .02) { const d = away(); if (d < 5) player.jolt = Math.max(player.jolt, .15 * (1 - d / 5) * v); } /* she feels him walk */ if (name === 'hisbreath') name = 'rasp'; ear(name, { at: p, vol: v * (LOUD[name] ?? .7), near: name === 'claw' ? 2.6 : 2, muffle: wall(p) }); }; }
  })();
}
/** Everybody goes there. The first time its shaders are made, for the picture the eyes work on, not for the screen: otherwise each one is made twice. */
export async function move(place, step = () => { }) {
  if (D.place && D.place !== place) D.place.leave?.(); const s = place.world.scene; D.place = place; D.world = place.world; player.map = place.map; s.add(him.g, her.body, camera); eyes.composer.passes[0].scene = s; if (place.warmed) return place.stage(0); place.warmed = true;
  s.add(scratch); him.show(); her.body.visible = scratch.visible = true; kept.shows(s); place.stage(0); place.show?.(true); renderer.setRenderTarget(eyes.composer.readBuffer); await shaders(renderer, s, camera); renderer.setRenderTarget(null); if (!D.world.toured) await D.world.reflections?.(); tick(1 / 60); if (!D.world.toured) await D.world.warm?.(() => draw(1 / 60), step); else draw(1 / 60); D.world.toured = true; /* two places can share one world */ him.show(false); her.body.visible = scratch.visible = false; kept.shows(null); place.show?.(false); place.stage(0); drop();
}
/** On to scene n of another place, behind a black screen. during: what goes on there while it loads. */
export function* travel(place, n = 0, during) {
  eyes.u.black.value = 1; const more = place.last === n ? [] : place.next ?? []; let ready = prepare(place); for (const p of more) ready = ready.then(() => prepare(p)); ready.catch(() => { }); /* it is looked at below */ if (during) yield* during;
  D.state = 'move'; ready.then(async () => { for (const p of more) if (!p.warmed) await move(p); await move(place); D.state = 'play'; play(n); }).catch(e => { console.error(e); ui.fail(); }); yield () => false;
}
/** Fetches what a place and those after it need, while something else is on. */
export const ahead = place => loadAll([place, ...(place.next ?? [])].flatMap(p => p.needs)).catch(() => { });
/** Scene n of the place we are in, out of the black. again: he killed her in it. place.back: where she wakes up then, if that is not where the scene begins */
export function play(n, again = false) {
  const place = D.place; tasks = []; D.cutting = false; drop(); D.watch = D.loud = errand = D.focus = D.showHer = D.lamp = null; D.his = false; D.dim = 1; D.zoom = D.glow = 0; ui.card(false); if (!again) heard.clear(); D.again = again; D.fear = D.fearGoal = 0; ui.hint(null); ui.say(null); ui.use(null); goal(null); hands(true); place.reset?.(); player.put(...(again && place.back?.[n] || place.starts[n])); player.wind = 1; player.shake = player.jolt = 0; player.extra = Math.min(3, D.deaths) * 2;
  Object.assign(him, { target: null, hand: null, face: null, foot: null, shade: false, flip: 0, shine: 0, calm: 0, wind: 0, y: 0, pant: 0, quick: 0, scraped: 0, bob: 0 }); him.rub.L.k = him.rub.R.k = 0; him.show(false); her.body.visible = false; her.limp = 0; her.trunk = her.seat = null; /* her chest starts where she looks */ her.doing = null; her.shirt.value = 0; D.world.face.intensity = 0; for (const k of ['blood', 'blur', 'red', 'gore', 'gone', 'sack', 'his', 'white']) eyes.u[k].value = 0; eyes.u.thread.value = D.deaths ? Math.min(.42, .1 + D.deaths * .11) : 0; eyes.u.black.value = 1; sound.hush(1, .3); place.stage(n); if (again) { if (D.deaths < 2) kept.told = false; kept.add(place, n); } else kept.clear(); kept.hidden = false; start(place.scenes[n]());
}

// ---------- what he does to her -----------------------------------------------------------------------------------------------
/** She cannot look away from his face. */
export const stare = (s, rate = 16) => over(s, (_, dt) => { const p = him.where('head'), k = 1 - Math.exp(-rate * dt); player.yaw += around(player.yawTo(p.x, p.z) - player.yaw) * k; player.pitch += (Math.atan2(p.y + (him.flip > .5 ? D.cutting ? -.09 : -.2 : .02) - camera.position.y, from(p.x, p.z)) - player.pitch) * k; });
export const backOff = r => { for (const a of [0, .6, -.6, 1.2, -1.2, 2, -2, 3]) { const x = player.x + Math.sin(player.facing + a) * r, z = player.z + Math.cos(player.facing + a) * r; if (D.place.map.free(x, z, .3) && D.place.map.clear(player.x, player.z, x, z, 0, .28)) return [x, z]; } return [player.x, player.z]; };
/** She held still, but not where a scarecrow belongs. He puts that right. The first time in a night she sees all of it. After that it is dark, she hears cloth and rope, and hangs. */
export function* carried(to, last = false) {
  const dark = last || D.hung++ > 0, black = (k, s) => over(s, u => { eyes.u.black.value = lerp(1 - k, k, u); });
  hint(null); hands(false); const b = to ?? player.find(player.x, player.z, 60), a0 = camera.position.clone(), q0 = camera.quaternion.clone(), pos = V(), up = V(), cam = player.cine = { pos: a0.clone(), look: null, quat: q0.clone(), roll: 0 }, m = new T.Matrix4(), q = new T.Quaternion(), Y = V(0, 1, 0);
  him.hand = him.face = null; if (!dark) him.be('carry', 3); him.target = null; him.shine = .7; D.world.face.intensity = dark ? 0 : .9; ear('rustle', { vol: 1 }); ear('coat', { vol: .8 }); player.still = false; player.bar = null; let k = 0, t = 0; const lie = dt => {
    k = Math.min(1, k + dt / 1.3); t += dt; const s = Math.sin(him.yaw), c = Math.cos(him.yaw), rock = Math.sin(t * 4.4) * .02 * clamp(him.speed * 1.4, 0, 1); pos.set(him.x + s * .5 + c * .2, 1.52 + rock, him.z + c * .5 - s * .2); him.b.Head.getWorldPosition(up); up.y += .06; m.lookAt(pos, up, look.set(-c, .25, s)); q.setFromRotationMatrix(m); const e = ease(k); cam.pos.lerpVectors(a0, pos, e); cam.quat.slerpQuaternions(q0, q, e); D.world.face.position.copy(cam.pos).add(look.set(s * .25, .1, c * .25)); return k >= 1; };
  if (!dark) yield lie; else if (!last) yield black(1, .16); D.place.again?.(b); const high = b.eye ?? HANG.eye, yaw = b.yaw, sx = b.x + Math.sin(yaw) * .98, sz = b.z + Math.cos(yaw) * .98;
  if (last) { eyes.u.black.value = 1; for (const [name, s] of [['haul', 1], ['rope', .7], ['sew', .6]]) { ear(name, { vol: 1 }); yield s; } him.at(sx, sz, around(yaw + Math.PI)); } /* the last time he carries her inside his wings, and she sees nothing of it */
  else if (dark) { for (const [name, s] of [['haul', .55], ['rope', .4]]) { ear(name, { vol: 1 }); yield s; } him.at(sx, sz, around(yaw + Math.PI)).be('lean', 5, true); }
  else { const w = go(sx, sz, 1.7, .1); let u = 0, there = false; yield dt => { lie(dt); there = w(dt); return there || (u += dt) > 3.2; }; if (!there) { yield both(black(1, .4), dt => { lie(dt); w(dt); return true; }); him.at(sx, sz, him.yaw); } yield both(face(b.x, b.z, 4), dt => { lie(dt); return true; }); }
  // Up on the bar, and the sack put straight
  const p1 = cam.pos.clone(), q1 = cam.quat.clone(), end = V(b.x + Math.sin(yaw) * .1, high + (last ? .14 : 0), b.z + Math.cos(yaw) * .1); m.lookAt(end, look.set(sx, high + .3, sz), Y); q.setFromRotationMatrix(m); him.be('lean', 4); if (!dark || last) ear('rope', { vol: 1 }); yield over(last ? .5 : dark ? .3 : 1.3, k2 => { const e = ease(k2); eyes.u.black.value = dark ? 1 : Math.min(1, k2 * 11); /* she shuts her eyes: up here his arm and his wing go right through hers */ cam.pos.lerpVectors(p1, end, e); cam.quat.slerpQuaternions(q1, q, e); her.hold = e; D.world.face.position.y = lerp(1.62, 1.36, e); });
  him.target = camera.position; if (!dark || last) him.act('crown'); start(function* () { yield .35; yield black(0, .16); }()); D.world.face.intensity = .9; const s = Math.sin(yaw), c = Math.cos(yaw), hold = (S, o) => ({ to: V(end.x + c * o * .32 + s * .34, end.y + .02, end.z - s * o * .32 + c * .34), turn: him.palm(new T.Quaternion(), S, V(-c * o * .7 - s * .7, .05, s * o * .7 - c * .7).normalize(), V(-c * o * .5 + s * .85, 0, s * o * .5 + c * .85).normalize()) }); him.hand = { L: hold('L', 1), R: hold('R', -1) }; him.face = { to: V(lerp(end.x, sx, .36), high + .05, lerp(end.z, sz, .36)) }; ear('rustle', { vol: 1 }); if (last) { yield 1.4; for (let i = 0; i < 2; i++) { ear('rope', { vol: .9 }); yield .8; } him.face = null; yield 1; him.be('stand', 2); him.yaw = around(yaw + Math.PI); let u = 0; yield dt => { u += dt; him.x += Math.sin(yaw) * .55 * dt; him.z += Math.cos(yaw) * .55 * dt; return u > 2.4; }; him.want({ cock: 22 }, 2); ear('rasp', { at: [him.x, 2, him.z], vol: .8 }); yield 2.4; yield fade(1, 1.6); player.cine = null; D.world.face.intensity = 0; return; }
  if (dark) { yield 1; ear('rustle', { vol: .7 }); const { L, R } = him.hand; yield over(.6, k => { L.k = R.k = 1 - ease(k); }); } else yield 2.6; /* only the end of it: his claws come off the sack */
  him.face = him.hand = null; D.world.face.intensity = 0; player.cine = null; hands(true); player.hang(b); player.pitch = 0; player.air = Math.max(player.air, .7); if (D.place.stays?.(b)) return; D.watch?.put(him.x, him.z, him.yaw); if (D.watch) { D.watch.events = []; D.watch.be('leave'); D.watch.spare = Math.max(8, 17 - 3 * D.hung); parts(D.watch); } him.be('stalk', 3); player.may = false; start(function* () { let t = 0; yield dt => (t += dt) > 6 || away() > 2.4; player.may = true; }()); /* until then the keys do nothing */
}

/** How often he has killed her in this scene already. Every time he makes it a little easier, and nobody is told. */
export const here = () => D.place.id + D.chapter, mercy = () => D.stuck === here() ? D.tries : 0;

/** He goes. The first time that is all. The second time he looks back once, and from then on he means it. */
const parts = w => { w.back = Math.min(2, D.met++); };

// ---------- him, by his rules (watch.js): how it looks and sounds --------------------------------------------------------------------
const me = { x: 0, z: 0, yaw: 0, moves: 0, still: false, gasp: false, hung: false, low: false }, gaze = V();
const HE = {
  neck() { ear('creak', { at: [him.x, 2.1, him.z], vol: .5, near: 2.4 }); },
  patrol() { him.hand = him.face = null; him.target = null; him.be('stalk', 3); }, stands() { turned(); }, check(w) { him.be(w.stand ? 'lean' : 'stand', 3); him.target = w.stand ? gaze.set(w.stand.x, 1.95, w.stand.z) : null; ear('sniff', { at: [w.x, 2, w.z], vol: .6 }); },
  look(w) { him.be('notice', 7); him.quick = .3; him.target = gaze.set(w.mark?.x ?? player.x, 1.5, w.mark?.z ?? player.z); start(function* () { yield .9; if (D.watch === w && w.state === 'look') ear('knuckle', { at: [w.x, 2, w.z], vol: .9 }); }()); D.fear = Math.max(D.fear, .6); }, notice() { him.act('notice', 9); him.quick = .6; him.target = camera.position; D.fear = 1; ear('drop', { vol: .7 }); }, search() { him.face = him.hand = null; him.be('stalk', 4); him.target = null; }, inspect() { hint(null); him.be('stalk', 5); him.target = camera.position; },
  // One crack to warn her, then his head comes round over his back while his feet still point the other way
  glance(w) {
    him.be('stand', 5); ear('knuckle', { at: [w.x, 1.9, w.z], vol: 1.4, near: 5 }); if (!player.bar && (w.back < 2 || mercy())) hint('neck', 3.5); const here = () => D.watch === w && w.state === 'glance' && !D.cutting;
    start(function* () {
      yield .55; if (!here()) return; him.target = null; him.shine = 1; D.fear = 1; ear('knuckle', { at: [w.x, 1.9, w.z], vol: .9, near: 4 }); let t = 0;
      yield dt => { // the rail may be carrying her past him: his eyes go with her
        if (!here()) return true; const a = clamp(around(Math.atan2(player.x - him.x, player.z - him.z) - him.yaw) / Math.PI * 180, -159, 159), h = him.where('head'); him.want({ watch: 0, look: a * .84, twist: a * .16, bend: -7, crane: 20, nod: 6, cock: a > 0 ? -15 : 15, fold: 1 }, 15);
        if (t < .45 && t + dt >= .45) ear('rasp', { at: [w.x, 1.9, w.z], vol: .7 }); t += dt; D.world.face.position.copy(h).lerp(camera.position, Math.min(.5, .85 / h.distanceTo(camera.position))); D.glow = t > .3 ? .4 : 0; return false; };
      D.glow = 0;
    }());
  }, on() { him.target = null; him.be('stalk', 3); },
  lean() { if (player.low > .5) him.act('inspect', 3.4, 'squat'); /* he comes down to her */ else him.act('inspect'); him.face = { to: before() }; him.hand = { L: { to: sleeve, turn: palm } }; turned(); }, leave(w) { w.brief = false; parts(w); him.face = him.hand = null; him.target = null; him.be('stalk', 2.4); hint('breathe', 3); }, calm() { him.be('stalk', 5); }, hand(w) { him.act('calm'); him.target = gaze.set(w.body.x, 1.9, w.body.z); him.hand = { R: { to: V(w.body.x, 1.45, w.body.z) } }; },
  carry(w) { w.brief = false; cut(carried(D.place.bar?.())); }, catch() { kill(); }, doubt(w) { ear('growl', { at: [w.x, 1.9, w.z], vol: 1 }); player.jolt = .7; D.fear = 1; hint('still', 2); },
};
/** Whatever she was looking at: he takes her by the arm and turns her round to him. */
function turned() {
  const a = around(Math.atan2(him.x - player.x, him.z - player.z) - player.facing), y0 = player.yaw, p0 = player.pitch, far = Math.abs(a) > .3; if (player.bar || !far && Math.abs(p0) < .15) return; if (far) { ear('cloth', { vol: .8 }); ear('coat', { vol: .6 }); player.jolt = .35; }
  start(function* () { yield over(.45 + Math.abs(a) * .28, k => { if (D.watch?.state !== 'inspect' && !(D.watch?.rest > 0)) return; const e = ease(k); if (far) player.yaw = y0 + a * e; player.pitch = lerp(p0, -.03, e); }); }());
}
/** Is she next to something that is higher than her when she crouches, and lower than her when she stands? */
const lowly = () => Object.values(D.place.map.BOXES).some(([x, z, wide, deep, high]) => high >= .95 && high < 1.6 && Math.abs(player.x - x) < wide / 2 + 1 && Math.abs(player.z - z) < deep / 2 + 1);
function hunts(dt) {
  const w = D.watch; him.scan = 0; if (!w || D.cutting) return; Object.assign(me, { x: player.x, z: player.z, yaw: player.facing, moves: player.moves, still: player.still, gasp: player.gasp, hung: !!player.bar, low: player.low > .5 }); w.looks = w.brief ? 3 : Math.max(2, 7.4 - mercy() * .9); w.keen = 1 - Math.min(.5, mercy() * .08); w.mild = Math.floor(mercy() / 3); D.place.mood?.(w);
  const events = w.step(dt, me, D.place.bodies ?? [], { loud: D.loud, busy: D.storm > .8 || !!D.place.busy?.() }); D.loud = null; him.x = w.x; him.z = w.z; him.yaw = w.yaw; him.scan = w.gaze * 57.3; for (const e of events) { HE[e]?.(w); if (D.cutting) return; }
  // The first time she stands by something she could hide behind while he goes about, a sign says so. Once she has done it nobody mentions it again
  if (player.low > .5) D.lows = 9; else if (D.lows < 3 && !ui.sign && (w.state === 'patrol' || w.state === 'search') && away() < 14 && !player.still && !player.bar && D.played - D.lowAt > 40 && lowly()) { D.lows++; D.lowAt = D.played; hint('low', 4.5); }
  if (w.state === 'hunt' && him.mode === 'hunt' && !him.busy && w.v < .3 && w.t > 1) him.be('hunt'); if (w.state === 'inspect' && him.face) { him.face.to.copy(before()); const s = Math.sin(player.facing), c = Math.cos(player.facing); sleeve.set(player.x + c * .3 + s * .4, camera.position.y - .03, player.z - s * .3 + c * .4); him.palm(palm, 'L', dir.set(-c * .5 - s * .8, .2, s * .5 - c * .8).normalize(), look.set(-c * .6 + s * .8, 0, s * .6 + c * .8).normalize()); }
  if (w.state === 'calm' && w.close) D.place.settle?.(w.body.i, 1); else if (w.settled !== w.body?.i) { if (w.settled !== undefined) D.place.settle?.(w.settled, 0); w.settled = w.body?.i; }
}

// ---------- one tick ------------------------------------------------------------------------------------------------------------
const aim = V(0, 0, -1), dir = V(), spot = V(); let beatAt = 0, markAt = 0, markSide = 0, way = [0, 0], wasStill = false, wasBar = null, gustAt = 0, squint = 1;
export function tick(dt) {
  D.time += dt; if (D.state === 'play') D.played += dt; if (ui.fingers) { player.hold = ui.press.still; player.use = ui.press.use; player.look(ui.press.dx * .004, ui.press.dy * .004); ui.press.dx = ui.press.dy = 0; } player.sens = ui.set.look; player.invert = ui.set.invert;
  let place = D.place, world = D.world; if (player.bar) place.hold?.(player.bar); player.close = him.g.visible && away() < 4.5; if (player.heard = hears.loud && !D.cutting) { D.heardAt = D.time; D.loud ??= { x: player.x, z: player.z }; if (player.still) { player.air = 0; player.rest = false; } } /* whoever screams has no breath left to hold, and to him it is as good as running */ if (!D.cutting || !player.cine) player.update(dt); D.grinding = Math.max(0, D.grinding - dt); if (D.grinding && !player.moves) player.moves = .6; if (player.heard) player.moves = 2;
  for (const t of [...tasks]) if (tasks.includes(t)) advance(t, dt); place = D.place; world = D.world; /* the story may have gone somewhere else */ hunts(dt); him.update(dt); place.tick?.(dt);
  D.storm += clamp(D.stormGoal - D.storm, -.35 * dt, .35 * dt); world.storm = D.storm; if (D.state === 'play' && (D.flashNext -= dt) < 0 && !D.cutting && D.storm > .05) flash(.75, .9 + Math.abs(Math.sin(D.time)) * 1.4);
  // Her nerves
  const d = him.g.visible ? away() : 99, up = him.shine > .1 || him.mode !== 'hang', watch = D.watch; if (watch && !D.cutting) D.fearGoal = clamp(1.05 - d / 15, .2, watch.state === 'inspect' ? 1 : .85); D.fear += (D.fearGoal - D.fear) * (1 - Math.exp(-(D.fearGoal > D.fear ? 1.8 : .7) * dt)); eyes.u.fear.value = D.fear * .7; eyes.u.red.value *= Math.exp(-2.4 * dt); if (eyes.u.gore.value) eyes.u.gore.value = Math.min(1, eyes.u.gore.value + .12 * dt); /* it runs */ if (player.held > .5 && watch?.state === 'inspect') world.face.position.copy(before(Math.abs(around(Math.atan2(him.x - player.x, him.z - player.z) - player.facing)) > .5 ? .08 : .22)).add(look.set(0, .3, 0)); /* leaning in from the side he needs it on her side of him */
  if (!D.cutting) world.face.intensity += ((watch?.state === 'inspect' && d < 1.7 ? .7 : D.glow) - world.face.intensity) * (1 - Math.exp(-3 * dt));
  if (D.fear > .3 && eyes.u.black.value < 1 && (beatAt -= dt) < 0) { beatAt = lerp(1.05, .46, D.fear) * (player.still ? 1.12 : 1); ear('heart', { vol: (D.fear - .2) * (player.still ? 1 : .7), vary: .02 }); } if (player.steps && !player.cine && !D.his) ear(place.ground(player.x, player.z), { vol: player.running ? .55 : .3 - .18 * player.low });
  if (player.still !== wasStill) { const v = player.still ? 'inhale' : player.gasp ? 'gasp' : 'exhale'; ear(place.voice?.[v] ?? v, { vol: player.gasp ? 1 : .5 }); wasStill = player.still; } if (player.bar !== wasBar) { if (player.bar) { ear('cloth', { vol: .7 }); if (!player.bar.eye) ear('rope', { vol: .45 }); } wasBar = player.bar; }
  // Her body, her light, what the sack lets through
  her.hold = player.cine ? her.hold : player.held * (player.bar ? player.bar.bed || player.bar.rests ? 0 : 1 : .5); /* rests: she sits or stands among them, and her arms hang */ her.fear = D.fear; her.breath = clamp(1 - player.air + (1 - player.wind) * .6, 0, 1); if (!D.cutting && D.sacked) eyes.u.sack.value += (player.held * .95 - eyes.u.sack.value) * (1 - Math.exp(-9 * dt)); eyes.u.breath.value = her.lung ?? her.breath; her.arms.visible = !D.showHer && !D.his;
  player.frame(D.time); camera.updateWorldMatrix(false, false); /* her hands go by where she is now, not by the last picture */ her.guard = clamp((D.fear - .5) * 5, 0, 1); her.dark = her.carry === 'torch' && D.torch * D.dim < .08 && player.moves > .4 ? 1 : 0; /* her free hand: up before her when he is near, feeling ahead when she walks without a light */ her.update(dt, D.showHer?.bob === undefined ? player : D.showHer); if (D.showHer) { her.body.position.set(D.showHer.x, D.showHer.y ?? HANG.lift, D.showHer.z); her.body.rotation.y = D.showHer.yaw; } camera.fov += ((player.cine ? player.cine.fov ?? 56 : 68 - D.zoom - D.fear * 4 - player.held * 5 + (player.running ? 4 : 0)) - camera.fov) * (1 - Math.exp(-5 * dt)); camera.updateProjectionMatrix();
  camera.getWorldDirection(dir); aim.lerp(dir, 1 - Math.exp(-11 * dt)).normalize(); const t = world.torch; her.lens.updateWorldMatrix(true, false); t.position.setFromMatrixPosition(her.lens.matrixWorld); { const g = player.gait ?? 0, b = player.bob * Math.PI, w = player.sway; /* the light goes with the hand that holds it: up when that arm is in front */ t.target.position.copy(t.position).addScaledVector(aim, 8); t.target.position.x -= Math.cos(player.yaw) * Math.sin(b) * w * lerp(.05, .55, g); t.target.position.z += Math.sin(player.yaw) * Math.sin(b) * w * lerp(.05, .55, g); t.target.position.y += Math.cos(b) * w * lerp(.04, .62, g); } t.target.updateMatrixWorld(); squint += (glare() * (1 - .7 * (place.bright?.() ?? 0)) - squint) * (1 - Math.exp(-7 * dt)); t.intensity = TORCH * squint * D.torch * D.dim * (1 - player.held) * (player.cine ? 0 : 1);
  const lamp = player.cine?.lamp ?? D.lamp; t.color.set(lamp?.color ?? 0xffe2b4); t.angle = lamp?.wide ?? .6; if (lamp) { t.position.copy(lamp.pos); t.target.position.copy(lamp.to); t.target.updateMatrixWorld(); t.intensity = TORCH * lamp.k; } bounced(dt, world, lamp ? 0 : t.intensity); /* her torch has rolled away, or somebody put a light there for the picture */
  { const s = t.shadow, near = lamp?.near ?? .25; if (s.camera.near !== near) { s.camera.near = near; s.bias = lamp?.bias ?? -.0012; s.camera.updateProjectionMatrix(); } } /* from far away the torch's own numbers let light through a metre of house */
  place.draw(dt); mine(dt, place); air(dt, d, up); sound.ears(camera); ui.update(dt); glass();
}
/** One of those she has already been. The first time she says so, as soon as nobody else is talking. */
function mine(dt, place) { const met = kept.update(dt, camera, !D.his, D.cutting || ui.speaking || eyes.u.black.value > .3 ? 0 : place.van?.seated ? 30 : 7, place.stares?.()); if (!met) return; ear('rope', { at: met.o.position, vol: .7, near: 2 }); D.fear = Math.max(D.fear, .6); if (!kept.told) { kept.told = true; say('wornby'); } }
/** The spot of light on the wall is a lamp itself: soft, warm, and it reaches round corners. */
let falls = 9, thrown = 3; const bounced = (dt, { bounce: b, rebound = 1 }, k) => { if (!b) return; thrown += (falls - thrown) * (1 - Math.exp(-14 * dt)); b.position.copy(camera.position).addScaledVector(aim, Math.max(.3, thrown - .5)); b.position.y = Math.max(.25, b.position.y); b.intensity = k * .034 * rebound * clamp((9 - thrown) / 3, 0, 1) * clamp(thrown / 1.2, .3, 1); };
/** What her hand can lie on: walls, tall things, and whoever hangs beside her. */
/** His claws go over the coats of his own as he passes them, and over hers. */
const strokes = (x, z) => { if ((player.still || player.bar) && !player.cine && (player.x - x) ** 2 + (player.z - z) ** 2 < .06) return true; for (const b of D.place.bodies ?? []) if (b.floor && (b.x - x) ** 2 + (b.z - z) ** 2 < .06) return true; return false; };
const touches = (x, z, y) => { if (solid(x, z, y)) return true; for (const b of D.place.bodies ?? []) if ((b.x - x) ** 2 + (b.z - z) ** 2 < .045) return true; return false; };
/** How bright her torch may be, by what it falls on: a wall, a table, him. Paper right under it would only be a white patch. */
const TORCH = 48, solid = (x, z, y) => { const { free, BOXES } = D.place.map; if (y < 0 || !free(x, z, 0)) return true; for (const k in BOXES) { const [a, b, w, e, h] = BOXES[k]; if (h > y && Math.abs(x - a) < w / 2 && Math.abs(z - b) < e / 2) return true; } return false; };
const glare = () => { let d = .4; const x = aim.x, z = aim.z; while (d < 9 && !solid(player.x + x * d, player.z + z * d, camera.position.y + aim.y * d)) d += d < 2 ? .15 : .3; falls = d; d = Math.min(d, 6); if (him.g.visible && him.y < 1) { const h = away(); if (h < d && ((him.x - player.x) * x + (him.z - player.z) * z) / (h || 1) > .8) d = h; } return clamp(.05 + d * .12 + Math.max(0, d - 2.5) * .1, .1, 1); };
/** What it sounds like here. place.air: its own rain, wind and engines. place.echo: { room: echo }, a room without one echoes under its own name. In a doorway it is still the room she comes from; in the mill doors and rooms share their names */
function air(dt, d, up) {
  const place = D.place, r = place.map.roomAt(player.x, player.z); if (r in place.map.ROOM && r !== D.room) { sound.room(place.echo?.[r] ?? r); D.room = r; }
  if ((gustAt -= dt) < 0) { gustAt = .25; place.air?.(); bed('dread', D.showHer ? 0 : D.dread * (.5 + D.fear * .7)); bed('breath', D.his || place.voice ? 0 : player.cine ? .3 : player.still ? .1 + (1 - player.air) * .55 : clamp((1 - player.wind) * .8 + (1 - player.air) * .5 + D.fear * .12, 0, .8), { fade: .5 }); }
  const h = him.g.visible && up && !D.showHer && !D.his ? 1 : 0; if (h || loops.near) { const p = look.set(him.x, him.flip > .5 ? 2 : 1.9, him.z), w = wall(p); bed('near', h * clamp(1 - d / 11, 0, 1) * .75, { at: p, near: 2, fade: .5 })?.at(p).muffle(w); bed('hisbreath', h * (him.shine > .05 || him.flip > .5 ? 1 : 0) * clamp(1.25 - d / 4.5, 0, 1) * .9, { at: p, near: 1.4, fade: .4 })?.at(p).muffle(w); }
}
// Words, the ring, the marker over the next thing. place.way(goal, end): where to walk to for it, when that is not where it is
const WALK = new Set(['flies', 'breathe', 'blows']); // while the big sign says walk, the corner does not say hold still
function glass() {
  const busy = D.focus !== null && D.state === 'play'; ui.use(busy ? D.doing : null, D.focus ?? 0); if (DONE[ui.sign]?.() && player.settled === 1) hint(null); const rides = player.bar && !player.bar.stand && D.place.busy?.(); ui.still({ show: D.taught && D.goalId !== 'rock' && D.state === 'play' && !player.cine && player.may && !WALK.has(ui.sign), known: D.taught && D.state === 'play', held: player.still, breath: player.air, hang: !player.bar && (D.sacked || D.place.seats) && !!player.find(player.x, player.z, 1.05) && (D.place.seats ?? true) });
  const end = D.goalId && D.place.spot[D.goalId]; if (!end || busy || D.state !== 'play' || eyes.u.black.value > .5 || player.still && !rides || D.cutting) return ui.mark(null); /* on the rail it shows her how far she still has to go */
  if (--markAt < 0) { markAt = 8; way = D.place.map.guide(player.x, player.z, end, ...(D.place.way?.(D.goalId, end) ?? [end[0], end[2]])); }
  spot.set(way ? way[0] : end[0], way ? Math.min(1.25, camera.position.y - .1) /* lower than any bar somebody could hang on, and never over a child's head */ : end[1] + (player.legs ? .28 : 0), /* sitting down she can reach it, so it is right there */ way ? way[1] : end[2]).applyMatrix4(camera.matrixWorldInverse); const back = spot.z > -.1; spot.applyMatrix4(camera.projectionMatrix);
  const off = around(player.yawTo(way ? way[0] : end[0], way ? way[1] : end[2]) - player.yaw); if (Math.abs(off) < 2.6 || !markSide) markSide = off > 0 ? -1 : 1; let a = spot.x * (back ? -1 : 1), b = spot.y; if (back || Math.abs(a) > .9) { a = (back ? markSide : Math.sign(a || 1)) * .9; b = clamp(back ? 0 : b, -.5, .5); } ui.mark((a + 1) / 2 * innerWidth, (1 - clamp(b, -.7, .75)) / 2 * innerHeight, Math.abs(a) < .9 ? '' : a < 0 ? 'left' : 'right', from(end[0], end[2]));
}

export const draw = dt => { renderer.info.reset(); if (eyes.deep) { eyes.deep.light = D.world.torch; eyes.deep.dust = D.world.murk ?? .5; /* how much hangs in the air of a place: the torch's beam shows in it */ eyes.deep.now = D.time; } eyes.render(dt); };
player.find = (x, z, r) => D.place?.find?.(x, z, r) ?? null; player.live = () => D.state === 'play';
export { errand };
