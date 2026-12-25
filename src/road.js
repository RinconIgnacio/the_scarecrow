import * as T from 'three';
import { Road } from './cab.js';
import { D, V, around, bed, camera, clamp, ear, ease, eyes, fade, fresh, goal, her, him, hint, lerp, mercy, over, player, renderer, say, sound, start, travel } from './director.js';
import { windscreen } from './glass.js';
import { clasp, kill, loose } from './kill.js';
import { Pile, card, soft, spark } from './kit.js';
import { HANG, makeMap } from './map.js';
import { Sets } from './sets.js';
import { station } from './station.js';
import { ui } from './ui.js';
import { van } from './van.js';
import { World } from './world.js';

// The way there: half a minute behind the wheel, one light ahead, one voice on the radio, and somebody at the side of the road. Then he stands on it. The van stands still, the night comes towards it.
const LONG = 523, LEFT = -3.2; export const FAST = 15.5, RIGHT = 1.05; // metres to the light, metres a second, and how far she can leave her lane
/** The scarecrow she passes, and the same one again in the middle of her lane. at: metres down the road, x: metres to the right of her eyes when she keeps her lane */
export const WAITS = [{ at: 250, x: 4.8, yaw: -.3 }, { at: 408, x: .4, yaw: 0 }], BENDS = [[90, 185, .55], [266, 322, -.7]];
/** His way over her as she sees it: how far round to the right, how high (both as angles), metres. Past the moon, and down to the light: the end of it is worked out while he flies */
export const MOON = [.695, .164], FLIGHT = 6; const OVER = [[-.36, .95, 3.6], [-.34, .48, 5.5], [-.16, .26, 8], [.25, .15, 11.5], [...MOON, 16], [.84, .14, 24], [.66, .085, 44], [.34, .05, 74], [0, .016, 120]].map(([a, h, d]) => V(a, h, Math.log(d))), curve = new T.CatmullRomCurve3(OVER);
/** A road seen from above. bends: [from, to, how hard, + is to the right], long: metres. bend(m): how much it turns there. light(m): where the light at its end is as she sees it, metres to the right and ahead. It stands to the left of the road and swings across the windscreen as the road turns. */
export function route(bends, long) {
  const bend = m => bends.reduce((s, [a, b, k]) => s + (m > a && m < b ? k * Math.sin((m - a) / (b - a) * Math.PI) : 0), 0), WAY = [[0, 0, 0]]; for (let m = 0, x = 0, f = 0, a = 0; m < long; m++) { a += bend(m) / 130; WAY.push([x += Math.sin(a), f += Math.cos(a), a]); }
  const [ex, ef, ea] = WAY[long], at = [ex + 14 * Math.sin(ea) - 16 * Math.cos(ea), ef + 14 * Math.cos(ea) + 16 * Math.sin(ea)];
  return { bend, light(m) { const [x, f, a] = WAY[clamp(Math.round(m), 0, long)], r = at[0] - x, q = at[1] - f; return [r * Math.cos(a) - q * Math.sin(a), r * Math.sin(a) + q * Math.cos(a)]; } };
}
export const { bend, light } = route(BENDS, LONG);
const p = V(), map = makeMap({ ROOM: { cab: { x0: -9, x1: 9, z0: -9, z1: 9, h: 2 } } });
const HOLDS = Object.fromEntries(Object.entries({ f: 14, o: -6, e: 58, w: 10, c: .5, s: 0, u: 4 }).flatMap(([k, v]) => [[k + 'L', v], [k + 'R', v]])); // both arms round the old man, whatever his wings do
export const now = { lane: 0, gap: 1.15, edge: LEFT, side: 0, noise: 0, hush: false, off: false, another: false }; // lane: where she drove when he came into sight, and there he stands. gap: how far she has to be from it, in metres. edge: how far to the left she gets, and past him that is only as far as his arm. side: he goes by on her right (1) or her left (-1). noise: how loud the radio hisses, and hush: it is dead. off: the van stands
let world, tar, glow, load, stake, glass, way = 0, off = 0, nose = 0, pace = 1, up = false; // load: the old man in his blanket. pace: how fast it all goes by. up: he is in the air

// The lights of the mill in a world of their own, so that he keeps his shaders. The road lights itself
class Dark {
  constructor() {
    const s = this.scene = new T.Scene(); s.fog = new T.FogExp2(0x04060a, .013); this.storm = this.dawn = 0; this.gloom = .5; World.prototype.lights.call(this); this.boltLight.shadow.mapSize.set(16, 16); this.head.position.set(.4, .85, -1.3);
    this.pm = new T.PMREMGenerator(renderer); s.environment = this.pm.fromScene(new T.Scene(), 0, .1, 9, { size: 128 }).texture;
  }
  beam() { return World.prototype.beam.call(this); }
  flash() { }
}

/** The filling station from far away: one warm point, then a few, then a glow over the field. */
export function lantern(scene) {
  const o = new T.Mesh(card(1), spark('uniform vec3 uAt; uniform float uBig; varying vec2 v; void main() { v = uv * 2. - 1.; vec4 p = viewMatrix * vec4(uAt, 1.); p.xy += v * uBig; gl_Position = projectionMatrix * p; }',
    `uniform float uNear, uTime; varying vec2 v; float point(vec2 p, float r) { vec2 d = (v - p) / r; return exp(-dot(d, d)); }
      void main() { float r = length(v), s = 0.; for (int i = 0; i < 5; i++) s += point(vec2(-.17 + .004 * float(i), .10 - .045 * float(i)), .013) * (i == 3 ? .6 + .4 * step(.1, sin(uTime * 31.) * sin(uTime * 7.3)) : 1.);
      float a = point(vec2(0., -.04), .030) * 2.4 + point(vec2(.13, -.07), .022) * 1.2 + (.10 * exp(-r * r * 5.) + .05 * exp(-r * 4.)) * (.5 + uNear) + s * (.3 + 1.2 * uNear); gl_FragColor = vec4(vec3(1., .66, .32) * a * smoothstep(1., .5, r), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, { uAt: { value: V() }, uBig: { value: 1 }, uNear: { value: 0 } }));
  o.frustumCulled = false; o.renderOrder = 1; scene.add(o); return o.material.uniforms;
}

/** Behind the wheel, m metres down the road. */
export function sits(m = 0) {
  way = m; off = nose = 0; pace = 1; tar.bend = 0; him.show(false); glass?.on(false); stake.visible = false; world.head.distance = 60; Object.assign(now, { lane: 0, gap: 1.15, edge: LEFT, side: 0, noise: 0, hush: false, off: false }); Object.assign(D, { torch: 0, storm: 0, stormGoal: 0, sacked: false, taught: false, dread: .15, glow: .07 }); world.face.position.set(.2, 1.58, -.25); /* on her hands */ tar.yaw = 0; tar.lights(1); world.head.intensity = 80; van.sit(world.scene, 0, 0, Math.PI, 1.55); van.speed = FAST;
}
function stage(n) { D.chapter = n; ui.rule(false); sits(n === 1 ? WAITS[1].at - 110 : 0); now.another = n === 2; her.body.visible = false; }

/** While she calls for help he goes over her with the old man in his arms, and comes down where that one light burns. The same way as she does. */
function* flies() {
  ear('wing', { at: [0, 4, 4], vol: 1, near: 5 }); yield .5; ear('coat', { at: [0, 2.6, .5], vol: .9, near: 3 }); player.jolt = .35; up = load.visible = true; him.be('wide', 9, true).show(); him.want({ tip: 34, ...HOLDS }, 9); Object.assign(him.now, him.goal); him.shine = 0; him.calm = 1; him.target = null; D.fear = .6;
  start(function* () { for (let i = 0; up; i++) { him.want({ beat: i % 2 ? 46 : -34 }, 13); if (i % 3 === 0) ear('lift', { at: [him.x, him.y, him.z], vol: .9, near: 9 }); yield .3; } }());
  let x = 0, z = 0; yield over(FLIGHT, (k, dt) => {
    const [r, f] = light(way); OVER.at(-1).x = Math.atan2(r - off, f) + tar.yaw; curve.getPoint(k, p); const a = p.x - tar.yaw, d = Math.exp(p.z), low = Math.cos(p.y) * d, X = low * Math.sin(a), Z = -low * Math.cos(a), Y = 1.68 + d * Math.sin(p.y);
    if (dt) him.at(X, Z, Math.atan2(X - x, Z - z - FAST * dt), Y - 1.2); x = X; z = Z; world.head.target.position.set(X, Y, Z); world.head.intensity = 42 * soft(15 - d, 0, 7); /* lit from below, and black before the moon */ player.yaw += around(-.7 * clamp(a, 0, .9) - player.yaw) * (1 - Math.exp(-2.4 * dt)); /* she looks after him */
  }); him.show(false); up = load.visible = false;
}

/** The lamp of the radio goes with the voice. And before it clicks off, somebody there breathes */
const speaks = s => { let t = 0; return dt => { const on = (t += dt) <= s; van.cab.radio = on ? .55 + .45 * Math.abs(Math.sin(D.time * 9.1) * Math.sin(D.time * 3.7)) : .25; return !on; }; };
function* breath(s) { yield s; ear('rasp', { vol: .25, muffle: 1400 }); }

function* drive() {
  start(function* () { yield fade(0, 1.8); }()); yield 1.4; goal('light'); hint('steer', 2.4);
  yield 1.8; van.cab.radio = .5; ear('speaker', { vol: .5 }); say('callin'); yield .6; yield* flies(); hint('steer', 3); /* not across him */ yield .4; ear('speaker', { vol: .7 }); say('cant'); start(breath(3.2)); yield speaks(4.5);
  // The first one gets no more than a look and a gust
  start(function* () { const [first] = WAITS; yield () => way > first.at - 34; yield dt => { player.yaw += around(clamp(player.yawTo(him.x, him.z) * .55, -.42, 0) - player.yaw) * (1 - Math.exp(-2.6 * dt)); return way > first.at - 1; }; ear('wind', { at: [him.x, 1.5, 0], vol: .55 }); yield over(1.1, (k, dt) => { player.yaw += around(-player.yaw) * (1 - Math.exp(-3 * dt)); }); }());
  yield () => way > WAITS[0].at + 14; yield* rounds();
}
/** Metres to him. */
const left = () => WAITS[1].at - way;
/** The same one again, and he stands where she drives. Everywhere else he moves and she keeps still. Here he keeps still, and she cannot stop. */
function* rounds() {
  if (fresh(1)) { start(function* () { yield fade(0, 1); }()); goal('light'); } D.chapter = 1; const { cab } = van, m = Math.min(3, mercy()); now.gap = 1.15 - .12 * m;
  // The hiss comes up as it always does when he is near. And then there is not even that
  ear('speaker', { vol: .8 }); yield dt => { now.noise = .3 + 1.2 * soft(-left(), -150, -102); cab.radio = Math.abs(Math.sin(D.time * 37)); return left() < 100; }; now.hush = true; cab.radio = 0; bed('radio', 0, { fade: .03 }); ear('relayoff', { vol: .7 });
  yield () => left() < 78; say('same'); D.fearGoal = .65; start(function* () { yield over(1.6, k => { D.zoom = 28 * ease(k); }); }()); yield () => left() < 64 + 8 * m; hint('round', 99); start(function* () { yield () => { const x = Math.abs(now.lane - off), on = ui.sign === 'round'; if (on ? x > now.gap + .15 : x < now.gap) hint(on ? null : 'round', 99); /* also for whoever comes back into his lane */ return left() < 5; }; hint(null); }());
  // His neck, and now he looks. He does not move one foot
  yield () => left() < 20 + 3 * m; ear('knuckle', { at: [him.x, 1.9, -9], vol: 1.2, near: 9 }); him.target = camera.position; him.shine = 1; him.want({ watch: 1, nod: 4, crane: 14 }, 11); D.fear = 1; start(function* () { yield over(.7, k => { D.zoom = 28 * (1 - ease(k)); }); }());
  yield () => left() < 1.6; if (Math.abs(now.lane - off) < now.gap) { kill(stands, 'round'); yield () => false; }
  // Past him. On her right it is his fingers, all along the van. On her left it is his face
  const s = now.side = now.lane > off ? 1 : -1; player.shake = .5; ear('gasp', { vol: .8 }); ear('claw', { at: [s * 1.2, 1.3, -1.2], vol: 1.2, near: 3 }); if (s > 0) { ear('scrape', { at: [1.3, 1.5, -.2], vol: 1.3, near: 3 }); start(function* () { yield .45; ear('metal', { at: [1.3, 1.2, 2.4], vol: .7, near: 3 }); }()); } else ear('hiss', { at: [-.9, 1.7, -.2], vol: 1.2, near: 2 });
  yield dt => { player.yaw += around(clamp(player.yawTo(him.x, him.z), -1.3, 1.45) - player.yaw) * (1 - Math.exp(-9 * dt)); return left() < -1.5; }; now.side = 0; D.glow = .07; D.fearGoal = .15; yield over(.8, (k, dt) => { player.yaw += around(-player.yaw) * (1 - Math.exp(-5 * dt)); }); now.hush = false; now.noise = 0; cab.radio = .25; ear('speaker', { vol: .6 });
  yield () => way > LONG - 78; goal(null); yield fade(1, 1.7); yield* travel(station, 0);
}
/** The end for whoever answered the telephone: the same van, the same voice, and two coats in the back. Reached only out of home.js */
function* another() {
  D.chapter = 2; if (fresh(2)) stage(2); const { cab } = van; cab.coats = 2; yield .4; start(function* () { yield fade(0, 1.2); }()); yield 1.6; ear('speaker', { vol: .8 }); say('thengo'); start(breath(3.2)); yield speaks(3.2); yield .8; goal('mill'); yield 1.4; ui.rule(true); ear('thread', { vol: .5 }); yield 2.4; yield fade(1, .12); goal(null); ui.rule(false); yield .6;
  ui.card(true); yield 3.6; ui.card(false); D.state = 'end'; ui.menu('end', { seconds: D.played, deaths: D.deaths, said: true }); document.exitPointerLock?.();
  // She drives on behind the last words. In the mirror the second coat lifts its hat
  yield fade(0, 3); yield 4; ear('creak', { vol: .5, muffle: 1800 }); yield over(3, k => { cab.wakes = ease(k); cab.eyes = .8 * ease(clamp(k * 2 - 1, 0, 1)); }); yield () => false;
}
/** He does not step aside for a van either. For one second nothing happens at all, and then he closes his arms. */
function* stands() {
  const h = loose(66), { x, y, z } = h.pos, at = x - .04 /* right before her, or the mirror hides his face */, light = world.face; now.off = true; van.speed = D.zoom = D.glow = 0; up = load.visible = false; him.hand = him.face = null; him.at(at, -1.66, 0).be('crow', 9, true).show(); him.want({ watch: 1, nod: 4, crane: 14 }, 60); Object.assign(him.now, him.goal); him.calm = 1; him.shine = 1; him.target = h.pos;
  for (const n of ['post', 'smash', 'crunch', 'metal']) ear(n, { vol: 1.2, over: true }); bed('driving', 0, { fade: .05 }); bed('gravel', 0, { fade: .05 }); glass.smash(); eyes.u.red.value = .5 * ui.set.flashes; eyes.u.gore.value = .2; player.shake = 2; light.position.set(at - .3, 1.5, -1.15); light.intensity = .7; her.seat = null; her.act('gasp');
  yield h.to({ z: z - .36, y: y - .10, pitch: -.40, roll: .06 }, .08, k => k); yield h.to({ z: z + .05, y: y - .16, pitch: .17, roll: .03 }, .5); ear('cooling', { at: [.4, .7, -1.2], vol: 2.4, near: 3 }); yield over(1, (k, dt) => h.look(him.where('head'), 5, dt));
  him.be('hug', 5); him.want({ watch: 1, jaw: .2, snarl: .4 }, 5); him.face = { to: V(x, y - .06, z - .44), k: 2.4 }; start(function* () { const a = light.position.clone(), b = V(x + .16, y - .42, z - .34); yield over(.6, k => { light.position.lerpVectors(a, b, ease(k)); }); }()); ear('coat', { at: [at, 1.6, -1.5], vol: 1, near: 3 }); ear('creak', { vol: .9 }); const hold = clasp(h); yield over(.6, (k, dt) => { hold(ease(k), lerp(3.6, 1, ease(k))); return h.look(him.where('head'), 6, dt); }); sound.hush(.3, .2); ear('rasp', { at: him.where('head'), vol: 1, near: 2 }); yield over(.5, (k, dt) => { hold(1); return h.look(him.where('head'), 6, dt); });
  ear('snap', { vol: 1.3, over: true }); eyes.u.red.value = .6 * ui.set.flashes; const turn = h.to({ roll: 1.1, yaw: h.yaw + .8 }, .08); yield dt => { hold(1); return turn(dt); }; eyes.u.black.value = 1; sound.hush(.05, .05); yield .8;
}

/** One moment of driving. s: the wheel, b: how much the road turns here, pull: how much the van goes to the right by itself, like every old van. far: where the light is */
export function rolls(dt, s, b, pull = .014, far = null) {
  way += FAST * pace * dt; tar.bend = b; nose += (s * .088 + pull - b * .016 - nose) * (1 - Math.exp(-3.2 * dt)); off = clamp(off + FAST * pace * Math.sin(nose) * dt, now.edge, RIGHT); if (off === RIGHT || off === now.edge) nose *= Math.exp(-9 * dt);
  const rough = soft(off, .5, .8), [right, ahead] = far ?? [0, 1e6], k = Math.min(1, 240 / ahead); player.shake = Math.max(player.shake, rough * .34); van.cab.wheel = van.turn * .4 + b * .12; van.cab.sway = [b * .09 + s * .1, rough * .05 * Math.sin(D.time * 31)]; van.eyes(0, 0, Math.PI - nose); tar.g.position.x = -off; tar.u.uNose.value.set(off, Math.cos(nose), -Math.sin(nose)); world.head.target.position.set(.3 + 20 * nose, .3, -20);
  glow.uAt.value.set((right - off) * k, 1.7 + 3.4 * k, -ahead * k); glow.uBig.value = 17 * k; glow.uNear.value = 1 - soft(ahead, 70, 330);
}
function tick(dt) {
  if (glass.flying) glass.flies(dt); if (!van.seated || now.off) return; if (now.another) { him.show(false); return rolls(dt, van.steer(dt), 0); /* no bend, no light ahead, nobody at the road */ } const b = bend(way), [first, last] = WAITS, w = up ? null : WAITS.find(o => way > o.at - 86 && way < o.at + 9), hers = w === last; pace += ((hers && w.at - way < 2.6 && w.at - way > -1.3 && Math.abs(now.lane - off) > now.gap ? .16 : hers ? now.gap - .15 : 1) - pace) * (1 - Math.exp(-15 * dt)); /* past him it takes as long as it feels. After a death he comes a little slower */
  rolls(dt, van.steer(dt), b, way < first.at ? .014 : hers ? 0 : -.045 * (off + .35) /* so that she is in her lane when he comes into sight, with a metre and a half on either side */, light(way)); if (up) return; const { head } = world; head.distance = hers ? 130 : 60; if (!w) { if (him.g.visible) him.show(false); head.intensity = 80; now.edge = LEFT; return; }
  if (!him.g.visible) { now.lane = hers ? clamp(off, -1.5, -.35) : 0; if (hers) now.edge = now.lane - 1.7; him.be('crow', 5, true).show(); him.shine = 0; him.calm = 1; him.target = him.hand = him.face = null; }
  const d = w.at - way, far = Math.max(0, d), x = now.lane - off, wide = hers && Math.abs(x) > now.gap ? lerp(x, Math.sign(x) * Math.max(Math.abs(x), 1.75), soft(8 - d, 0, 5)) : x; /* he needs room to bend down to her */ him.at(w.x + wide + b / 260 * far * far, -d, w.yaw); if (now.side) goesBy(d);
  const k = soft((hers ? 90 : 34) - d, 0, 9) * soft(d, .5, 3); head.target.position.lerp(p.set(him.x, 1.3, him.z), k); head.intensity = (hers ? lerp(80, 700, soft(d, 15, 60) * soft(80 - d, 0, 10)) : 80) * Math.min(1, (him.x ** 2 + him.z ** 2) / 200); /* the road has a light of its own: this one is all his */
}
const reach = { to: V(), turn: new T.Quaternion(), k: 0 }, lean = { to: V(), k: 5 }, along = V(), flat = V();
/** He bends down to her window without moving a foot, and one hand goes along the van. d: metres she still has to him, less than nothing once he is behind her */
function goesBy(d) {
  const s = now.side, k = soft(1.6 - d, 0, .6); him.yaw = him.pyaw = .75 * Math.atan2(-him.x, d); reach.k = k; him.hand ??= { [s > 0 ? 'L' : 'R']: reach }; him.face = lean; reach.to.set(s > 0 ? 1.36 : -.78, 1.62, -d - .34); lean.to.set(s > 0 ? 1.52 : -.95, 1.70, -d);
  him.palm(reach.turn, s > 0 ? 'L' : 'R', along.set(s * -.5, .8, -.3).normalize(), flat.set(-s, 0, 0)); him.want(s > 0 ? { cL: .1, sL: .7, jaw: .3, snarl: .7 } : { cR: .1, sR: .7, jaw: .3, snarl: .7 }, 14); world.face.position.set(s > 0 ? 1.34 : -.72, 1.50, -d - .22); /* outside, or it lights the door */ world.face.intensity = .95 * k * soft(d, -.8, -.4);
}

export const road = {
  id: 'road', needs: [Road.needs, van.needs, Sets.needs, { tex: ['c-wood', 'c-wood_n'] }], next: [station], map, get spot() { const [r, f] = light(way); return { light: [r - off, 5 + f * .1, -f] }; /* over the light, not on it */ }, starts: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], scenes: [drive, rounds, another], last: 2 /* nothing comes after it */, stage, tick, bodies: [], death: stands, kept: n => n === 1 ? [-78, -92, -64].map(m => beside(WAITS[1].at + m)) : [], echo: { cab: 'office' }, now, get van() { return van; }, get far() { return { way, off }; }, get tar() { return tar; }, get glow() { return glow; }, get load() { return load; },
  build(assets) { this.world = world = new Dark(); tar = new Road(assets); world.scene.add(tar.g); glow = lantern(world.scene); van.build(assets); glass = windscreen(renderer, van.cab, camera); load = new Sets(assets).bundle; world.scene.add(load); /* the same old man in the same blanket */
    const wood = new Pile(); wood.box(0, 1.1, -.16, .1, 2.2, .1); wood.bar([-.8, HANG.bar, -.16], [.8, HANG.bar, -.16], .05); stake = new T.Mesh(wood.geometry(), new T.MeshStandardMaterial({ map: assets.tex['c-wood'], normalMap: assets.tex['c-wood_n'], color: 0x8d877c, roughness: .95 })); stake.castShadow = stake.receiveShadow = true; stake.visible = false; world.scene.add(stake); },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { van.cab.mirror(on); load.visible = stake.visible = glass.bits.visible = on; if (on) { load.position.set(1, 1.5, -5); him.at(2, -9, 0); } else van.out(); },
  reset() { van.out(); him.hand = him.face = null; up = load.visible = false; }, leave() { van.out(); him.show(false); glass.on(false); up = load.visible = stake.visible = her.body.visible = false; world.head.intensity = 0; tar.lights(0); },
  /** The next one who comes along here sees her at the side of the road, and the other one in the middle of it. */
  grave() {
    stage(1); van.out(); tar.g.position.x = 0; const x = 2.5, z = -6.6, yaw = -.12; stake.visible = her.body.visible = true; stake.position.set(x, 0, z); stake.rotation.y = yaw; her.stand(1); her.sack(1); her.alive(0); her.body.position.set(x, HANG.lift, z); D.showHer = { x, z, yaw }; him.show().at(.6, -12, 0).be('crow', 5, true); him.shine = 0; him.calm = 1; him.target = null;
    player.x = player.z = 0; const from = V(1.0, 1.3, -1.2), to = V(1.2, 1.4, -2.4); player.cine = { pos: from.clone(), look: V(3.7, 1.6, -7), fov: 46 }; start(function* () { yield over(14, k => { player.cine.pos.lerpVectors(from, to, ease(k)); }); }()); start(function* () { yield 1.7; ear('knuckle', { at: him.where('head'), vol: 1, near: 5 }); him.want({ nod: 0, crane: 14, watch: 1, cock: 14 }, 8); him.target = camera.position; him.shine = 1; }());
  },
  air() { const halt = now.off || D.showHer; bed('driving', halt ? 0 : .75, { fade: halt ? .05 : 1.5 }); bed('gravel', halt ? 0 : soft(off, .5, .8) * .9, { fade: .25 }); bed('radio', now.hush || halt ? 0 : now.noise || (van.cab.radio > .3 ? .12 : .3), { fade: now.hush ? .03 : .6 }); bed('wind', halt ? .3 : 0); bed('crickets', D.showHer ? .25 : 0); },
  ground: () => 'step', find: () => null, draw(dt) { tar.run(now.off || D.showHer ? 0 : FAST * pace * dt, dt); van.draw(dt); if (up) { him.g.updateMatrixWorld(true); load.position.setFromMatrixPosition(him.b.Hand_L.matrixWorld).add(p.setFromMatrixPosition(him.b.Hand_R.matrixWorld)).multiplyScalar(.5); load.position.y -= .30; load.rotation.set(0, him.yaw, .16 * Math.sin(D.time * 4.3)); } },
};
/** Whom he has killed here stands at the roadside before him, and from far away nobody can say which of the two is him. */
const beside = m => ({ at(o) { const d = Math.max(0, m - way); o.position.x = 4.2 - off + bend(way) / 260 * d * d; o.position.z = way - m; o.rotation.y = -.3; } });
