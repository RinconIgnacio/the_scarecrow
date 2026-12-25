import * as T from 'three';
import { BACK, FREE, GAP, HANG, HIM, HOOKS, POSTS, RAIL, SPOT, STANDS, START, SWINGER, clear, map, next, open, roomAt } from './layout.js';
import { D, V, again, ahead, around, away, before, bed, both, camera, carried, clamp, cut, drop, ear, ease, eyes, face, fade, flash, fresh, from, go, goal, hands, her, him, hint, kept, lerp, look, looking, loops, mercy, over, palm, player, push, renderer, say, send, sleeve, sound, stare, start, stepTo, stop, tells, travel, turnTo, use, wall } from './director.js';
import { kill, loose, struck } from './kill.js';
import { ninth } from './ninth.js';
import { EYE } from './player.js';
import { cross } from './kept.js';
import { ui } from './ui.js';
import { Watch } from './watch.js';
import { World } from './world.js';
import { Props } from './props.js';
import { Crows } from './crows.js';
import { WARN } from './house-map.js';
import { Stolen } from './stolen.js';
import { PI } from './kit.js';
const YARD = HOOKS + STANDS.length; // the first body outside

// Ines's night at the mill, ten scenes. The rest of what happens in it is in director.js
let world, props, crows, tele, hung, home = null, rolling = 0, rail = 0, sews = 0, haul = 1, pushAt = 0, stareAt = 0, wound = 0, turned = 0; /* turns of the crank, and the whole ones that nobody has to do twice */

// ---------- the mill as it is when a scene begins ------------------------------------------------------------------------------
const door = (name, k) => { open[name] = k > .35; world.door(name, k); };
function stage(n) {
  D.chapter = n; crows.body(YARD + 7, true); if (!hung) { world.scene.add(hung = her.whole.spare()); hung.position.set(4.13, 1.60, 27.24); hung.rotation.set(PI / 2 - .12, 0, .1); } /* the last driver's torch, still in his hand and nearly dead */ hung.visible = n < 1; world.level.torch = n < 1 ? .45 : 0; door('front', n < 1 ? 1 : 0); door('hall', n >= 3 ? 1 : 0); door('plant', 1); door('loft', n >= 5 ? 1 : 0); door('dock', n >= 7 ? .62 : 0);
  props.box(n < 1 ? 'hand' : 'counter'); props.sack(n < 3); props.mirror(false); props.lever(n > 3 ? 1 : 0); props.button(0); props.handle(n < 6 ? 'wall' : n > 6 ? 'socket' : null); props.crank(n > 6 ? 3 : 0); sew(0); if (n < 2) props.glass.whole(); props.glass.fog(n > 1 && !props.glass.gone ? .3 : 0); props.glass.hand(n > 1 && !props.glass.gone ? 1 : 0);
  world.office(n < 1 ? 1 : 0); world.power(n === 4 || n === 5 ? 1 : 0); world.van(1); world.dawn = n > 8 ? 1 : 0; world.gloom = n === 5 ? .95 : .5; rolling = n === 4 || n === 5 ? 1 : 0; D.sacked = n >= 3 && n < 8; D.taught = true; ui.rule(n < 9);
  her.carry = n < 1 ? 'box' : n === 6 ? 'handle' : 'torch'; D.torch = n < 1 ? 0 : 1; crows.him(n < 2); her.sack(D.sacked ? 1 : 0); her.stand(0); her.alive(1); her.sleeve(Math.min(3, D.deaths)); D.storm = D.stormGoal = n < 7 ? .4 : 1; D.dread = n < 2 ? 0 : .3;
}
const NIGHT = [arrive, tapping, coat, hall, lamps, room, socket, out, yard, dawn];

// 1. The last stop
function* arrive() {
  stage(0); start(function* () { yield 1.2; flash(.7, 1.1); }()); yield fade(0, 2.6); goal('counter');
  start(function* () { yield () => player.z < 23.4; for (let i = 0; i < POSTS.length; i++) crows.turn(YARD + i, Math.atan2(player.x - POSTS[i].x, player.z - POSTS[i].z)); }()); // whoever looks back finds seven faces
  yield* use('counter', SPOT.counter, .45); her.act('press'); props.box('counter'); her.carry = null; ear('box', { at: SPOT.counter, vol: .8 }); goal('door'); say('box'); let left = 7; yield dt => (left -= dt) < 0 || player.z > 20.2; // on her way back to the van she gets it slammed in her face, not behind her
  ear('doorjam', { at: [-2.6, 1.2, 21.1], vol: 1 }); open.front = false; start(function* () { player.legs = false; yield both(stepTo(-2.45, 19.35, .4), turnTo(-2.6, 1.35, 21, .4, -2.45, 19.35)); player.legs = true; }()); /* she jumps back, and sees that it is shut */ yield over(.14, k => world.door('front', 1 - k)); player.jolt = .9; D.fear = .7; for (const [k, t] of [[.3, .07], [.9, .1], [.1, .06], [.6, .12], [0, 0]]) { world.office(k); yield t; } ear('poweroff', { vol: .7 }); yield .9;
  her.carry = 'torch'; D.torch = 1; ear('latch', { vol: .5, rate: 1.5 }); say('jam'); yield 1.3; ear('speaker', { vol: .8 }); yield .3; say('took'); D.fear = .55; yield .7; yield* tapping();
}
// 2. Behind the glass nothing can happen to you. Here you learn it
function* tapping() {
  stage(1); const h = crows.list[HIM], [gx] = SPOT.glass, back = again(1); yield* (back ? nears : wakes)(h); him.be('stalk', 3); yield go(gx + .05, 15.42, back ? 1.5 : .85); yield both(face(gx, 17, 4), turnTo(gx, 1.66, 15.99, back ? .8 : .3, gx, 16.88)); player.yawAt = player.yaw; goal('stay');
  yield* pane(h);
}
/** He killed her here: she stands at the window already, and he is off his hook. */
function* nears(h) {
  ui.goal('glass'); crows.him(false); him.at(h.x + .4, 12.3, 0).be('stalk', 5, true).show(); him.target = camera.position; him.shine = .9; D.fear = D.fearGoal = .7; player.legs = false; player.yawAt = player.yaw; player.yawRange = .8; start(function* () { yield fade(0, .6); }()); yield .35; flash(1, .9);
}
function* wakes(h) {
  const [gx, , gz] = SPOT.glass; if (fresh(1)) yield fade(0, .8); him.at(h.x, h.z, h.yaw, HANG.lift).be('hang', 5, true).show(); him.calm = 1; him.shine = 0; yield .3; ear('chime', { at: [h.x, 1.5, h.z], vol: 1.1, near: 5 }); goal('glass');
  const knock = start(function* () { for (let i = 0; ; i++) { crows.push(SWINGER, 0, i % 2 ? -1.1 : 1.3); ear('rope', { at: [-3.2, 2.7, 11], vol: .9, near: 4 }); if (i % 2) ear('bump', { at: [gx, 1.5, gz - .3], vol: .6 }); yield 1.38; } }()); yield .7; say('glass');
  yield () => from(gx, gz + .8) < 1.15 && looking([gx, 1.4, 12], .8); D.goalId = null; /* the words stay, the cross would cover him */ player.legs = false; player.may = true; yield both(stepTo(gx, 16.88, .6), turnTo(h.x, 1.7, h.z, .6, gx, 16.88)); player.yawAt = player.yaw; player.yawRange = .8;
  // Three times lightning. He hangs there. His hook swings, and he does not hang on it. He stands at the glass
  const out = function* (...steps) { for (const [k, t] of steps) { D.dim = k; yield t; } }; start(push(28, 1)); yield .7; flash(1, 1.3); yield .7; stop(knock); D.fearGoal = .5; ear('knuckle', { at: [h.x, 1.9, h.z], vol: 1.1, near: 5 }); him.target = camera.position; him.want({ watch: 1, nod: -4, crane: 14 }, 14); him.shine = 1; yield .8; yield* out([.2, .06], [1, .09], [.1, .08], [0, .5]);
  him.show(false); him.shine = 0; crows.him(false); crows.push(HIM, .7, -1.6); ear('rope', { at: [h.x, 2.6, h.z], vol: 1.2, near: 5 }); ear('drop', { vol: .6 }); flash(1, .5); yield .7; D.zoom = 0; const gloom = world.gloom; yield over(.4, k => { world.gloom = lerp(gloom, .02, k); world.van(1 - k); }); for (const [z, v] of [[12.6, .7], [13.8, 1]]) { ear('claw', { at: [gx, .1, z], vol: v, near: 4 }); yield .15; }
  him.at(gx + .05, 15.42, 0).be('lean', 5, true).show(); him.face = { to: V(gx, 1.66, 15.99), k: 30 }; him.target = camera.position; him.calm = 0; him.shine = him.glow.value = 1; yield .3; /* two eyes in the dark, and his back needs a moment */ world.gloom = gloom; world.van(1); flash(1, .1); sound.play('sting', { vol: .9 }); player.jolt = 1; D.fear = 1; D.fearGoal = .7; yield .3; yield* out([.5, .06], [.1, .09], [.9, .05], [1, 0]);
}
/** He is as close as he can get. Whoever holds still gets forgotten. Whoever does not gets one warning, and then there is no glass any more. */
function* pane(h) {
  const [gx] = SPOT.glass; hint('still', 99); ui.rule(true); D.taught = true; const seen = V().copy(camera.position); him.target = seen; him.act('glass'); him.face = { to: V(gx, 1.66, 15.99) }; const rest = him.where('tap'), press = V(), put = () => { const r = him.now.reach; him.hand.R.k = Math.min(1, r * 5); him.hand.R.to.lerpVectors(rest, press.set(gx + .36, 1.62 - him.now.slide * .35, 16.03), ease(clamp(r, 0, 1))); }; him.hand = { R: { k: 0, to: rest.clone(), turn: him.palm(palm, 'R', V(-.12, 1, -.1).normalize(), V(0, 0, 1)) } };
  let held = Math.min(3.6, mercy() * .9), calm = 0, t = 0, fog = .1, mark = 0, late = 0, sure = 0, blows = 0; const tries = () => ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].some(k => player.keys.has(k)) || Math.hypot(player.stick.x, player.stick.y) > .4; yield dt => {
    t += dt; sure -= dt; fog += (Math.min(blows ? .3 : .8, .1 + t / 9) - fog) * (1 - Math.exp(-3 * dt)); props.glass.fog(fog); mark = Math.max(mark, him.now.slide); props.glass.hand(mark); put(); if (t > 9.2) { t = 4; him.act('glass'); }
    if (player.still) { held += dt; calm += dt; late = 0; if (calm > .5) hint('still', 0); him.want({ jaw: .05, snarl: 0 }, 2); return held > 4.6; }
    late += dt; if (calm) hint('still', 99); const slip = calm || late > (blows ? .9 : 1.7) && (player.moves >= .5 || tries()) || late > (blows ? 2.6 : 3.6); calm = 0; if (!slip || sure > 0) return false;
    if (blows++) return true; sure = 1.5; late = 0; held = Math.max(0, held - Math.max(0, 1.5 - mercy() * .3)); seen.copy(camera.position); props.glass.crack(.5); ear('pane', { at: [gx, 1.65, 16.1], vol: 1 }); ear('hiss', { at: [gx, 1.7, 15.9], vol: .9, muffle: 2600 }); him.want({ jaw: .8, snarl: 1 }, 18); player.jolt = 1; D.fear = .9; return false;
  };
  if (blows > 1) { kill(through); yield () => false; }
  him.face = null; him.be('lean', 2).want({ reach: 0 }, 5); props.glass.hand(1); yield over(.9, put); start(function* () { yield over(6, k => { props.glass.fog(lerp(.8, .3, k)); }); }()); him.hand = null; him.target = null; him.be('stalk', 2); send(function* () { yield go(h.x, 12.2, .95, .2, true); yield go(h.x, 8.4, 1, .2, true); yield go(-10.4, 8.4, 1.1); him.show(false); }()); yield .7; goal('coat'); D.goalId = null; breathes(); yield 1.3; say('off'); player.yawRange = Math.PI; player.yawAt = null; player.legs = true; D.fearGoal = .3; yield .2; yield* coat();
}
/** He comes through the middle pane, and she goes in through it. Her torch stays behind and lights him from the office. */
function* through() {
  const [gx] = SPOT.glass, a = camera.position.clone(), to = V(gx, 1.86, 15.2), L = V(), R = V(), hold = (p, r) => { L.set(p.x - .15, p.y - .16, p.z + r); R.set(p.x + .15, p.y - .16, p.z + r); }; hold(a, -.1);
  props.glass.fog(.1); props.glass.hand(0); him.hand = null; him.target = camera.position; him.face = { to, k: 5 }; him.act('smash', 14); player.jolt = .5; yield both(over(.42, () => { }), stare(.42, 9));
  props.glass.smash(); ear('smash', { at: [gx, 1.6, 16.3], vol: 1.1, near: 4 }); player.jolt = 2.4; player.shake = 2.2; eyes.u.red.value = .4; flash(1, .3); world.face.position.set(gx + .1, 1.25, 16.62); world.face.intensity = 1.1; to.set(gx + .03, 1.62, 16.36); him.face.k = 9; her.act('push');
  him.hand = { L: { k: 0, to: L, turn: him.palm(new T.Quaternion(), 'L', V(.1, .25, 1).normalize(), V(1, 0, 0)) }, R: { k: 0, to: R, turn: him.palm(new T.Quaternion(), 'R', V(-.1, .25, 1).normalize(), V(-1, 0, 0)) } }; const z0 = him.z; yield both(over(.17, k => { him.z = lerp(z0, 15.76, k); him.hand.L.k = him.hand.R.k = ease(k); }), stare(.17, 22)); ear('gasp', { vol: 1 }); yield stare(.3, 22);
  // Out she goes
  const b = camera.position.clone(), end = V(gx + .06, 1.42, 15.72), cam = player.cine = { pos: b.clone(), look: V(), roll: 0 }, near = him.where('head'); ear('cloth', { vol: 1 }); ear('coat', { vol: 1 }); ear('drop', { vol: .8 }); yield over(.5, (k, dt) => { const e = k * k; cam.pos.lerpVectors(b, end, e); cam.pos.y += Math.sin(k * 9) * .02; cam.roll = -.34 * e; him.z = lerp(15.76, 14.86, e); to.set(gx + .02, lerp(1.62, 1.5, e), cam.pos.z - .4); hold(cam.pos, -.08); world.face.position.set(cam.pos.x + .1, cam.pos.y - .3, cam.pos.z - .1); near.lerp(him.where('head'), 1 - Math.exp(-20 * dt)); cam.look.copy(near); });
  ear('crunch', { vol: 1.1 }); him.hand = him.face = null; him.want({ f: 60, o: 30 }, 12); const h = loose(64); player.cine.lamp = { pos: V(gx + .55, .5, 18.4), to: V(gx - .1, 1.5, 14), k: .55 }; yield h.falls(.2, { x: gx - .12, z: 13.1, yaw: h.yaw + 2.7, roll: .5, pitch: -.2 }, .85); ear('thud', { vol: 1.2 }); player.x = gx; player.z = 13.1; yield .16; yield* struck(h, .05);
}
// 3. One of them
function* coat() {
  stage(2); props.mirror(true); her.body.visible = true; if (fresh(2)) yield fade(0, .8); goal('coat'); start(function* () { yield 1.6; say('sack'); }()); yield* use('coat', SPOT.coat, .45); her.act('grab'); ear('cloth', { vol: .8 }); props.sack(false); goal('mirror');
  yield () => from(SPOT.mirror[0], SPOT.mirror[2]) < 1.2 && looking([SPOT.mirror[0], 1.5, 20.97], .75); hands(false); D.goalId = null; /* the words stay: that is where he comes */ send(null); him.show(false); yield both(stepTo(SPOT.mirror[0], 19.62, .8), turnTo(SPOT.mirror[0], 1.6, 20.97, .8, SPOT.mirror[0], 19.62)); yield .9;
  her.act('cloth'); ear('cloth', { vol: 1 }); yield over(1.5, () => { eyes.u.sack.value = her.hood; }); her.sack(1); D.sacked = true; yield .4; yield over(.7, k => { eyes.u.sack.value = 1 - ease(k); }); yield .5; start(push(24, 4.4)); say('fits'); yield 2.2;
  // He is behind her. She holds still and wears the sack: one of his
  const gloom = world.gloom; for (const [k, t] of [[.5, .07], [1, .12], [.12, .55]]) { D.dim = k; yield t; } world.gloom = .06; world.van(0); world.face.distance = 1.9; /* the room behind him goes black, and he does not */ him.at(SPOT.mirror[0] - .42, 18.5, 0).be('stand', 5, true).show(); him.target = V(SPOT.mirror[0], EYE, 2 * 20.97 - 19.62); him.shine = 1; him.calm = 1; world.face.position.set(SPOT.mirror[0] - .1, 1.75, 19.15); D.glow = world.face.intensity = 2.4; /* D.glow keeps it burning */ ear('rasp', { at: [1.2, 1.8, 19], vol: 1, near: 1 }); yield .5; flash(1, .15); ear('drop', { vol: .9 }); D.fear = 1; yield .45; him.be('lean', 1.7); him.face = { to: V(SPOT.mirror[0] - .3, 1.68, 19.32), k: 1.7 }; him.want({ reach: 1, nod: -26 }, 2.4); world.face.position.set(SPOT.mirror[0] - .66, 1.28, 19.8); D.glow = world.face.intensity = 3.6; /* from below, over her shoulder */ him.hand = { R: { to: V(SPOT.mirror[0] + .17, 1.5, 19.56), turn: him.palm(palm, 'R', V(0, -.25, 1).normalize(), V(0, -1, -.25).normalize()) } }; ear('coat', { at: [1.1, 1.7, 19.2], vol: .8, near: 1 }); yield 1.5; him.want({ cock: 18 }, 3); ear('sniff', { at: [1.2, 1.75, 19.3], vol: 1, near: 1 }); yield 1; D.dim = 0; him.hand = him.face = null; D.glow = world.face.intensity = 0; yield .5; world.gloom = gloom; world.van(1); world.face.distance = 4; him.show(false); him.calm = 0; D.zoom = 0; for (const [k, t] of [[.6, .06], [0, .12], [1, .2]]) { D.dim = k; yield t; } hands(true);
  // The door that was locked is not
  ear('latch', { at: [4.3, 1.2, 16.2], vol: 1 }); goal('lever'); yield .5; ear('hinge', { at: [4.3, 1.4, 16.2], vol: .9 }); yield over(1.9, k => door('hall', ease(k))); yield* hall();
}
// 4. Through the dark
function* hall() {
  stage(3); if (!again(3)) { kept.clear(); for (let i = Math.min(3, D.deaths); i--;) kept.add(D.place, 3); kept.told = false; } /* he has killed her on the way here, and brought her home every time */ props.mirror(true); her.body.visible = true; if (fresh(3)) yield fade(0, .8); goal('lever'); bed('dread', .3); yield () => player.z < 15.7; props.mirror(false); her.body.visible = false; say('cross'); flash(1, .7);
  // He stands there and looks. He comes when she hangs, or when she has had the time to find out how
  him.at(-10.2, 12.3, 1.4).be('stand', 5, true).show(); him.shine = .6; /* at the end of the aisle, where she sees him */ him.target = camera.position; hint('hang', 9); /* the empty bar stands right in the doorway */ start(function* () { let t = 0; yield dt => (t += dt) > 2.6 || player.bar && player.settled === 1 || away() < 10; if (D.chapter !== 3) return; him.target = null; him.be('stalk', 3); D.watch = new Watch('cross').put(him.x, him.z, him.yaw); D.watch.mark = { x: player.x, z: player.z }; D.watch.events = []; D.watch.brief = mercy() > 0 && mercy() < 5; /* whom he has killed here has seen his face long enough */ D.watch.be('search'); }());
  start(function* () { yield () => player.x < -12.4; say('lever'); }());
  yield* use('lever', SPOT.lever, 1, 2.2, k => { props.lever(k); her.reach(look.set(...SPOT.lever), k); }); her.reach(null, 0); yield* lamps();
}
// 5. Light. Now you can see how many there are
function* lamps() {
  if (again(4) && belt < 2) { stage(4); const l = lines(47.8); player.hang({ n: l.i, x: l.x, z: l.z, yaw: l.yaw }); start(works(l.i, true)); yield fade(0, .6); return yield* button(); }
  if (again(4)) { stage(4); D.watch = new Watch('lit', 6); him.at(D.watch.x, D.watch.z, D.watch.yaw).be('stalk', 5, true).show(); him.shine = .6; goal('button'); yield fade(0, .6); return yield* button(); }
  belt = 0; if (fresh(4)) { stage(4); world.power(0); rolling = 0; yield fade(0, .5); } ear('lever', { at: SPOT.lever, vol: 1 }); props.lever(1); player.jolt = .4; goal(null); D.chapter = 4; yield .5; ear('poweron', { vol: .9 }); for (const [k, t] of [[.4, .1], [0, .22], [.7, .08], [.2, .3], [1, .1], [.5, .12], [1, 0]]) { world.power(k); yield t; } stage(4); rolling = 0; D.watch = null; /* she turns and walks where the cross is, straight at him: he must not come for that */ send(null); him.hand = him.face = null; him.at(Math.max(-11.6, player.x + 2.4), -1.5, -Math.PI / 2).be('stand', 5, true).show(); him.shine = .6; him.target = camera.position; D.fearGoal = .55; D.dim = .1; const soon = s => dt => (s -= dt) <= 0 || away() < 3.4; /* whoever runs at him has him before her face at once */ yield soon(.5); ear('metal', { at: [-12, 3, 1], vol: .5 }); start(function* () { yield over(3, k => { rolling = ease(k); }); }()); say('on'); goal('button'); /* her way out leads past him: whoever turns to the cross finds him in the door */ yield soon(1.2); D.goalId = null; hands(false); if (away() > 3.4) { ear('growl', { at: [-11.6, 2, -1.5], vol: .9 }); yield .25; yield turnTo(-11.6, 1.75, -1.5, .7); start(push(26, 1.7)); yield 1.9; } /* he stands behind her: her neck finds him, not the player's luck */
  // The lamps drop out for a breath. When they come back he has not walked, he is there
  D.zoom = 0; ear('poweroff', { vol: .7 }); for (const [k, t] of [[.3, .06], [0, .3]]) { world.power(k); yield t; } ear('wing', { at: [player.x + 3, 2, player.z], vol: 1, near: 4 }); yield .45; const w = new Watch('lit', 4), b = w.before({ x: player.x, z: player.z, yaw: player.facing }, .95); D.watch = w.put(b.x, b.z, Math.atan2(player.x - b.x, player.z - b.z)); Object.assign(w, { brief: true, numb: 1.5, stand: b, events: [] }); w.be('inspect'); him.at(w.x, w.z, w.yaw).be('lean', 9, true); him.shine = 1; him.target = camera.position; player.may = true; for (const [k, t] of [[.7, .05], [.1, .09], [1, 0]]) { world.power(k); yield t; } ear('drop', { vol: 1 }); D.fear = 1; hint('still', 3); hands(true); start(function* () { yield 1; yield over(2, k => { D.dim = lerp(.1, 1, k); }); }()); goal('stay'); start(function* () { yield () => belt || w.state === 'leave' || w.state === 'patrol'; if (!belt) goal('button'); }()); /* he has let her be without the belt */ yield* button();
}
/** The belt. This time the rail does not carry her past him but to him. He stands at it like a man at his work: a head comes, both hands, a crack, it hangs straight, the next one. Never a step, never a look. Before she is the next one she can count. */
const UP = V(0, 1), WORK = [-.6, 1.88], PAIR = [['L', 1], ['R', -1]]; let belt = 0; // 1: she hangs on it, 2: that is behind her
/** The empty hook that needs the smallest push to hang s metres along the rail. */
const lines = s => { let n = 0, d = RAIL; for (const i of FREE) { const e = ((s - i * GAP - crows.offset) % RAIL + RAIL * 1.5) % RAIL - RAIL / 2; if (Math.abs(e) < Math.abs(d)) { d = e; n = i; } } crows.run(d); crows.place(true); return crows.list[n]; };
function* works(n, back) {
  if (!back || !belt) hint('ride', 2.6); belt = 1; goal('stay'); send(null); const [x0, Z] = WORK, me = crows.list[n], one = j => crows.list[(n + j + HOOKS) % HOOKS], way = (S, a, b) => him.palm(new T.Quaternion(), S, a.normalize(), b.normalize()), theirs = {}, hers = {}, grip = {}, mine = { L: new T.Quaternion(), R: new T.Quaternion() }, round = new T.Quaternion(); for (const [S, q] of PAIR) { theirs[S] = way(S, V(q * .1, .25, -1), V(-q, -.1, -.1)); hers[S] = way(S, V(-q * .7, .05, -.7), V(-q * .5, 0, .85)); grip[S] = { to: V(), k: 0, turn: theirs[S] }; }
  let X = x0, k = 0, busy = 0, c = 1, cracked = false, bent, grabs = false, turn = false, counts = false, done = false, pull = back ? 1 : 0; while (one(k + 1).z < .6 || one(k + 1).x < X) k++;
  const bad = j => { const a = crows.look[one(j).i].seed; return [.68 + .16 * Math.sin(a * 5), .42 * Math.sin(a * 7), .7 * Math.sin(a * 3)]; }, eye = V(X, 1.86, 1.5), at = V(X, 1.98, 1), lean = { to: V(), k: 4 }, head = V(); for (let j = -3; j < k + 8; j++) if (one(j).kind === 'body') crows.crook(one(j).i, ...(j > k ? [0, 0, 0] : bad(j))); bent = bad(k);
  const serves = dt => { // one after the other, and always the same
    const l = one(k), u = l.x - X, her_ = !k && player.bar, full = l.kind === 'body', on = her_ ? grabs : full && u > -.62 && u < .36; if (on && !busy && !her_) { ear('rustle', { at: [X, 1.8, 1.4], vol: .8, near: 3 }); if (k === 1) ear('sniff', { at: [X, 2, 1.5], vol: 1, near: 3 }); } busy = clamp(busy + clamp(on - busy, -3 * dt, 3.2 * dt), 0, 1);
    const p = camera.position, a = Math.atan2(him.x - p.x, him.z - p.z), sy = Math.sin(a), cy = Math.cos(a); round.setFromAxisAngle(UP, a); /* not where she looks: she looks where his face is */ for (const [S, q] of PAIR) { const g = grip[S]; g.k = busy; if (her_) { g.to.set(p.x + cy * q * .32 + sy * .3, p.y + .02, p.z - sy * q * .32 + cy * .3); g.turn = mine[S].multiplyQuaternions(round, hers[S]); } else { g.to.set(l.x + q * .13, 1.9, 1.12); g.turn = theirs[S]; } }
    if (her_) { X = x0 + clamp(l.x - x0 + .3, 0, .62); him.x = X; him.yaw += clamp(around(Math.atan2(l.x - X, l.z - Z) - him.yaw), -2 * dt, 2 * dt); head.set(0, .02, .15).applyMatrix4(him.b.Head.matrixWorld); const near = clamp(1.9 - 2 * head.distanceTo(p), 0, 1), r = Math.max(.18, (world.face.intensity / 14) ** .56); world.face.position.set(X - .3, 2.42, 1.3).lerp(head.set(head.x - sy * r, head.y + .07, head.z - cy * r), near); /* the lamp comes along before his face, never so near that his skin turns white */ lean.to.set(p.x + sy * .42, p.y + .06, p.z + cy * .42); him.face = lean; him.target = p; D.glow = done ? 0 : .64; return; }
    world.face.position.lerp(head.set(X - .3, 2.42, 1.3), 1 - Math.exp(-6 * dt)); D.glow = 1.3; /* a lamp over his work: his face, his hands and the head in them */
    if (full) { if (!cracked && u > 0) { cracked = true; ear('snap', { at: [l.x, 2, 1], vol: k === 1 ? 1.4 : 1, near: 3 }); crows.push(l.i, 0, -.3); } c = cracked ? Math.max(0, c - dt / .07) : 1 + .3 * clamp((u + .3) / .3, 0, 1); crows.crook(l.i, bent[0] * c, bent[1] * c, bent[2] * c); crows.settle(l.i, busy); }
    him.yaw += clamp(around((k === 1 && u > .36 && player.bar ? Math.atan2(me.x - X, me.z - Z) : PI) - him.yaw), -1.1 * dt, 1.1 * dt); /* done with the one beside her, he turns to her */ at.lerp(head.set(full && u < .3 ? l.x : one(k - 1).x, 1.98, 1), 1 - Math.exp(-7 * dt)); him.face = busy > .5 ? lean : null; lean.to.set(l.x, 2.02, 1.46); if (u > .95) { k--; bent = bad(k); c = 1; cracked = false; }
  };
  // He goes by the door on her right, and round the corner on her left somebody is at work already
  if (!back) { him.be('stalk', 3); him.target = null; him.shine = .4; const w = go(-13, -1.5, 2.2, .3, true); let t = 0; yield dt => { t += dt; w(dt); return t > 2 || t > .6 && !looking([him.x, 1.8, him.z], .5); }; }
  him.at(X, Z, PI).be('lean', 5, true).show(); him.want({ cL: .35, cR: .35, sL: .3, sR: .3 }, 5); him.hand = grip; him.target = at; him.shine = .15; const job = start(function* () { yield serves; }()); bed('humming', .5, { at: [X, 1.9, 1.5], near: 2.5, fade: .8 }); D.lamp = { pos: V(X - 1, 3.4, 2.9), to: V(X, 1.6, 1.4), k: .5 };
  yield () => me.x > -8.65 && me.z > .7; D.fearGoal = .5; player.yawRange = 1.6;
  const sees = start(function* () { yield dt => { if (!player.bar) { pull = 0; player.offset.z *= Math.exp(-6 * dt); return false; } pull = Math.min(1, pull + dt * .7); const close = me.x > X - 1.3; D.lamp.k += ((close ? .2 : .5) - D.lamp.k) * (1 - Math.exp(-3 * dt)); if (close) eye.copy(him.where('head')); else eye.set(X, 1.9, 1.5); D.zoom += ((close ? 0 : 18 + 8 * clamp((X - me.x - 3.5) / 3, 0, 1)) - D.zoom) * (1 - Math.exp(-(close ? 4 : 1.6) * dt)); const p = camera.position, e = 1 - Math.exp(-6 * pull * dt); player.yaw += around(Math.atan2(p.x - eye.x, p.z - eye.z) - player.yaw) * e; player.pitch += (Math.atan2(eye.y - p.y, Math.hypot(eye.x - p.x, eye.z - p.z)) - player.pitch) * e; player.offset.z += ((close ? 0 : .5) - player.offset.z) * e; }; }()); if (back) { player.yaw = player.yawTo(eye.x, eye.z); player.offset.z = .5; D.zoom = 24; } else yield .5; hands(true);
  // She hangs there like the others and needs no key. From the one beside her on she does
  let held = 0, slip = 0, spied = 0; const rides = dt => { if (!player.bar) return true; if (player.hold && ui.sign === 'next' && (held += dt) > .4) { counts = true; hint(null); } /* a tap is not yet holding on: the sign stays */ slip = player.heard ? 9 : counts && !player.hold ? slip + dt : Math.max(0, slip - dt * .3); player.rest = slip < .25 + mercy() * .2; return false; };
  function* taken() { // the same two hands, and his face
    turn = grabs = true; him.shine = 1; bed('humming', 0, { fade: .15 }); /* he has stopped humming */ ear('rustle', { vol: 1 }); yield .42; ear('claw', { vol: 1.1 }); player.jolt = .4; D.fear = 1; him.want({ cock: 16 }, 3); yield .25; ear('sniff', { vol: 1 }); start(function* () { yield .3; ear('creak', { vol: 1 }); }()); yield over(1, k => { player.roll = -.2 * ease(k); });
    ear('snap', { vol: 1.2 }); player.jolt = 1.2; player.shake = .8; eyes.u.red.value = .25 * ui.set.flashes; him.want({ cock: -10 }, 20); yield over(.08, k => { player.roll = lerp(-.2, .04, k); }); yield over(.3, k => { player.roll = .04 * (1 - ease(k)); }); yield .35; bed('humming', .5, { fade: .4 }); ear('rasp', { vol: .8 }); yield .45; ear('rustle', { vol: .8 }); grabs = false; done = true;
  }
  for (; ;) {
    yield dt => rides(dt) || me.x > X - 2.45 - Math.min(.6, mercy() * .2); if (player.bar && !counts) { hint('next', 99); D.fearGoal = .85; } yield dt => rides(dt) || me.x > X - .62;
    if (player.bar) { const t = start(taken()); yield dt => { counts ||= me.x > x0 - .35; return rides(dt) || done; }; stop(t); if (done) break; }
    // She has let go. If it is her he has in his hands, or nobody and she is near, he does not have to come far
    hint(null); D.zoom = player.roll = 0; if (turn || D.time - D.heardAt < .5 || busy < .5 && me.x > X - 3.4) { stop(job); me.kind = null; /* nobody brushes against her bar any more, or it turns and sticks in his mouth */ bed('humming', 0, { fade: .05 }); him.hand = him.face = null; him.target = camera.position; him.shine = 1; const a = him.x, b = clamp(a, player.x - .25, player.x + .25), s = .1 + Math.abs(b - a) * .07; if (a !== b) { him.be('hunt', 14); ear('shriek', { at: [a, 2, him.z], vol: 1, near: 4 }); yield both(over(s, k => { him.x = lerp(a, b, k * k); }), stare(s, 16)); } kill('neck', player.air < .3 ? 'air' : 'next'); yield () => false; }
    // Somebody else has his hands full, and she can creep away. Until he looks up, or the rail brings him an empty bar
    goal('button'); hint('busy', 4); counts = false; held = slip = spied = 0; const from_ = [me.x, me.z]; yield dt => { spied = player.heard ? 9 : Math.max(0, spied + dt * (busy < .5 && player.moves && clear(player.x, player.z, him.x, him.z) ? 1.6 * player.moves * .6 ** map.crosses(him.x, him.z, player.x, player.z) : -.4)); return player.bar?.n === n || spied > .5 + mercy() * .15 || me.x > X - .2 || from(SPOT.button[0], SPOT.button[2]) < 5; }; if (player.bar?.n === n) { goal('stay'); continue; }
    belt = 2; stop(job); stop(sees); D.lamp = null; D.glow = 0; bed('humming', 0, { fade: .05 }); him.hand = him.face = null; ear('knuckle', { at: [him.x, 2, him.z], vol: 1.3, near: 5 }); him.shine = .6; D.watch = Object.assign(new Watch('lit', 2).put(him.x, him.z, him.yaw), spied > .5 ? { alert: 2, mark: { x: player.x, z: player.z } } : { state: 'search', mark: { x: from_[0], z: from_[1] } }); if (spied <= .5) him.be('stalk', 3); return;
  }
  // That was all. He has the next one by the head already, and behind her it cracks again
  belt = 2; stop(sees); goal('button'); D.zoom = 0; D.fearGoal = .5; breathes(); player.yawRange = .87; counts = false; yield dt => { rides(dt); return busy < .05; }; k = -1; bent = bad(k); c = 1; cracked = false; him.shine = .15; him.target = at; yield dt => { rides(dt); player.offset.z *= Math.exp(-4 * dt); return cracked && busy < .1 || away() > 5; };
  stop(job); D.lamp = null; D.glow = 0; bed('humming', 0, { fade: 1.5 }); him.hand = him.face = him.target = null; him.be('stalk', 3); D.watch = new Watch('lit', 2).put(him.x, him.z, him.yaw); Object.assign(D.watch, { state: 'leave', spare: 14 }); hands(true);
}
function* button() {
  start(function* () { yield () => player.bar && !player.bar.stand; if (belt !== 1) hint('ride', 6); }());
  yield* use('button', SPOT.button, .35, 1.7, nearer(k => her.reach(look.set(...SPOT.button), Math.min(1, k * 2.4)))); her.reach(null, 0); ear('button', { at: SPOT.button, vol: .9 }); props.button(1);
  // From now on he stands behind her, on her way, before the row that hangs from the rail: one more of them
  D.watch = null; send(null); him.hand = him.face = null; const [lx, lz] = [8.2, 12.4]; him.at(lx, lz, Math.atan2(player.x - lx, player.z - lz)).be('stand', 9, true).show(); him.target = camera.position; him.shine = 0; yield .25; props.button(0);
  // The shutter comes up by a hand, and drops
  ear('shutter', { at: [9, 1.4, 15.9], vol: 1.1, near: 4 }); yield over(.3, k => door('dock', .055 * ease(k))); yield .12; yield over(.08, k => door('dock', .055 * (1 - k))); ear('metal', { at: [9, .3, 15.8], vol: 1.1, near: 4 }); player.jolt = .5; yield .5; say('gone'); goal('handle');
  // She turns round when she likes. As soon as she has seen him the lamps go out for a breath, and nobody stands there
  let waits = 0; yield dt => { for (const [s, near] of [[.9, 5], [3, 8]]) if (waits < s && waits + dt >= s) ear('creak', { at: [lx, 2, lz], vol: 1.5, near }); waits += dt; return waits > .2 && looking([lx, 1.75, lz], .82) || waits > 6; }; D.fear = him.shine = 1; him.want({ cock: 22 }, 4); yield .9;
  ear('poweroff', { vol: .6 }); for (const [k, t] of [[.4, .07], [0, .36]]) { world.power(k); D.dim = k; yield t; }
  // They flare up once more, and he is before her face
  const f = player.facing, n = before(1.06).clone(); if (clear(player.x, player.z, n.x, n.z)) { him.at(n.x, n.z, f + Math.PI).be('lean', 60, true).want({ up: -.36, bend: 22, nod: -70, jaw: 1, snarl: 1, cock: 14 }, 60); him.face = { to: before(.5).clone(), k: 16 }; world.face.position.copy(before(.16)).y -= .22; yield .07; /* his back needs a moment */ world.power(.7); D.dim = 1; D.glow = world.face.intensity = .6; ear('hiss', { at: [n.x, 1.7, n.z], vol: 1.5, near: 4 }); ear('sting', { vol: .7 }); player.jolt = 1; yield .18; world.power(0); D.dim = D.glow = world.face.intensity = 0; him.face = null; }
  him.show(false); start(function* () { yield .3; for (const [k, t] of [[.5, .06], [.1, .12], [1, 0]]) { D.dim = k; yield t; } }()); /* her torch goes with them, and he is gone when it comes back */ crows.push(crows.list.filter(l => l.kind === 'body' && l.floor).map(l => [Math.hypot(l.x - lx, l.z - lz), l.i]).sort((p, q) => p[0] - q[0])[0][1], 1.6, .8); ear('wing', { at: [him.x, 3, him.z], vol: 1, near: 4 }); yield .55; ear('wing', { at: [11, 4, -5], vol: 1, near: 4 }); yield .6; for (const [k, t] of [[.5, .08], [.1, .16], [1, 0]]) { world.power(k); yield t; } yield .5; him.shine = 0;
  ear('gate', { at: [12.1, 1.6, -6.5], vol: 1, near: 5 }); start(function* () { yield over(2.8, k => door('loft', ease(k))); }()); yield* room();
}
// 6. He lives here
function* room() {
  if (fresh(5)) { stage(5); yield fade(0, .8); goal('handle'); } D.chapter = 5; const [rx, ry, rz] = SPOT.roost; home = { stir: false, awake: false };
  him.at(rx, rz, Math.PI / 2, ry).be('sleep', 5, true).show(); him.flip = 1; him.shine = 0; him.target = null; const sleeper = start(roost()); yield () => player.x > 12.4; say('his'); flash(1, 1.2); /* the window is behind him */ D.fearGoal = .45; sew(1); D.dread = .5; start(function* () { yield () => player.x > 15.6; if (!home?.awake) say('asleep'); }());
  yield* use('handle', SPOT.handle, .8, 2); props.handle(null); her.act('grab'); her.carry = 'handle'; ear('metal', { at: SPOT.handle, vol: .7 }); D.goalId = null; ui.goal('socket'); /* what it is for. The cross waits until he has gone to sleep again */ say('got'); yield .7; yield () => !home.awake;
  // The picture goes, and with it the sewing. Everybody who sleeps in front of a television wakes up when it does that. She turns round
  if (player.x > 14) { const at = tele.at; tele.glass.mess = .8; ear('flicker', { at, vol: 1, near: 2 }); yield WARN; tele.glass.mess = 0; tele.glass.on = false; ear('tubeoff', { at, vol: 1, near: 2 }); sew(0); yield .5; for (const [k, u] of [[.3, .08], [1, .1], [.5, .06], [1, .5]]) { D.dim = k; yield u; } ear('creak', { at: [rx, 3.4, rz], vol: 1 }); yield .5; hands(false); yield both(stepTo(19.45, rz, .8), turnTo(rx, 2.5, rz, .8, 19.45, rz)); yield .5; home.stir = true; player.may = true; start(push(16, 4.2)); yield stare(5, 5); hands(true); yield () => !home.awake || player.x < 11.7; D.zoom = 0; tele.glass.on = true; ear('tubeon', { at, vol: .8, near: 2 }); } sew(0); goal('socket');
  yield () => player.x < 11.4; stop(sleeper); if (home.sign) { stop(home.sign); hint(null); } yield* socket();
}
// Asleep until something runs, or has his handle
function* roost() {
  const [rx, , rz] = SPOT.roost, looks = [[1.3, { cock: -20 }, 'sniff'], [2.7, { cock: 28, jaw: .45 }, 'creak'], [4, { cock: -6, jaw: .7, snarl: .7, crane: -12 }, 'growl']]; for (; ;) {
    yield () => home.stir || (player.heard || player.running && player.steps) && from(rx, rz) < 9; home.stir = false; home.awake = true; him.act('lower'); D.fearGoal = .9; yield 1.1; him.target = camera.position; him.shine = 1; goal('stay'); home.sign = tells('still', 9); yield 1.5; let seen = 0, t = 0, got = false, step = 0;
    yield dt => { t += dt; if (t > looks[step]?.[0]) { const [, w, s] = looks[step++]; him.want(w, 3); ear(s, { at: him.where('head'), vol: .8, near: 3 }); } him.yaw += clamp(around(Math.atan2(player.x - rx, player.z - rz) - him.yaw), -1.1 * dt, 1.1 * dt); const d = from(rx, rz), stirs = player.moves || (!player.still && d < 3 ? .3 : 0); seen = Math.max(0, seen + dt * (stirs && d < 8 && clear(player.x, player.z, rx, rz) ? stirs * 1.7 : -.4)); if (Math.abs(player.z - rz) < .7 && d < 2.5) him.x += clamp(player.x - Math.sign(player.x - rx) * .62 - him.x, -.2 * dt, .2 * dt); if (seen > .75 || player.gasp && d < 6) got = true; return got || t > 5.6; };
    stop(home.sign); if (got) { kill(); yield () => false; } hint(null); goal(her.carry === 'handle' ? 'socket' : 'handle'); D.zoom = 0; him.target = null; him.shine = 0; him.act('curl'); const x1 = him.x; yield over(3.2, k => { him.x = lerp(x1, rx, ease(k)); }); home.awake = false; D.fearGoal = .4;
  }
}
// 7. Three turns, and every one of them is a scream of iron
function* socket() {
  if (again(6)) { stage(6); him.show(false); props.handle('socket'); props.crank(wound = turned); door('dock', turned * .1); her.carry = 'torch'; D.fear = .6; if (turned < 1) { const l = waits(); crows.run(BESIDE - l.x); crows.place(true); posing = start(poses(l.i)); } yield fade(0, .7); return yield* cranks(); }
  if (fresh(6)) { stage(6); him.show(false); yield fade(0, .8); } turned = wound = 0; ear('poweroff', { vol: 1 }); for (const [k, t] of [[.4, .08], [.9, .1], [.2, .07], [.5, .06], [0, 0]]) { world.power(k); yield t; } stage(6); const l = waits(); start(function* () { yield () => { const r = BESIDE - l.x; rolling = r > .004 ? Math.min(1, Math.sqrt(r / .7)) : 0; return !rolling; }; }()); /* it runs out until he is where she has to pass */ D.fear = .8; home = null; D.watch = null; him.show(false); posing = start(poses(l.i)); yield .9; say('again'); goal('socket');
  yield* use('socket', SPOT.socket, .35, 1.7, nearer()); props.handle('socket'); her.carry = 'torch'; ear('metal', { at: SPOT.socket, vol: .9 }); say('crank'); yield .4; yield* cranks();
}
/** Doing something at the wall by the loading door: her feet bring her up to it. at: what she looks at meanwhile */
const nearer = (f, x = 6.45, z = 15.27, at) => (k, dt) => { const e = 1 - Math.exp(-6 * dt); player.x += (x - player.x) * e; player.z += (z - player.z) * e; if (at) { player.yaw += around(player.yawTo(at[0], at[2]) - player.yaw) * e * .5; player.pitch += (Math.atan2(at[1] - camera.position.y, from(at[0], at[2])) - player.pitch) * e * .5; } f?.(k, dt); };
/** The row between her and the crank. She has to go through it, and the one on her right is him. Nobody says a word about it. */
const BESIDE = 6.58; let posing = null; // how long he hangs there, or stands by the crank
const waits = () => { const far = l => Math.abs(l.x - BESIDE + 1.27), l = crows.list.filter(l => l.i < HOOKS && l.i !== HIM && Math.abs(l.z - 11) < .2 && !crows.lent.has(l.i)).sort((a, b) => far(a) - far(b))[0]; crows.body(l.i, false); return l; };
function* poses(n = HOOKS + 1) {
  const l = crows.list[n], at = [0, 1.75, 0], sits = () => { him.x = l.x + Math.sin(l.yaw) * .12; him.z = l.z + Math.cos(l.yaw) * .12; at[0] = l.x; at[2] = l.z; return rolling < .004; }; let raised = false; sits(); start(function* () { yield sits; }());
  const up = rate => { him.target = camera.position; him.want({ watch: 1, nod: -6, crane: 12, cock: -9 }, rate); }; l.kind = 'him'; him.at(him.x, him.z, l.yaw).be('crow', 5, true).show(); him.hand = him.face = him.target = null; him.shine = him.flip = him.y = 0; him.calm = 1;
  for (; ;) {
    // As soon as she has her back to him his head comes up. Whoever walks right up to him finds out sooner
    let near = 0; yield dt => { const d = from(l.x, l.z); if (!raised && d < 3.6 && !looking(at, .55)) { raised = true; up(4); ear('knuckle', { at, vol: .5, near: 3 }); } near = d < 1.6 && !player.still && looking(at, .8) ? near + dt : 0; return near > .3; };
    raised = true; up(16); him.shine = 1; D.fear = 1; ear('knuckle', { at, vol: 1.4, near: 5 }); hint('still', 4); let t = 0, slip = 0; yield dt => { if (player.still) t += dt; else slip += dt; return t > 2.4 || slip > 1 + mercy() * .3; };
    if (t <= 2.4) { kill('gut'); yield () => false; } him.shine = 0; raised = false; him.target = null; him.want({ watch: 0, nod: 34, crane: 24, cock: 7 }, 2); ear('creak', { at, vol: .5 }); yield () => from(l.x, l.z) > 2.4;
  }
}
/** The iron screams, and the one beside her way lets go of his bar. He comes for what screams, not for her: half a turn by his own hand, he listens, and that was all he wanted to know. */
function* hops() {
  const l = crows.list.find(l => l.kind === 'him' && l.i !== HIM), at = [l.x, 1.6, l.z], iron = V(...SPOT.socket), hand = V(); let seen = 0, t = 0, over_ = false; ear('rope', { at, vol: 1.3, near: 5 }); ear('chime', { at, vol: .8, near: 5 }); him.target = iron; him.be('notice', 7); him.shine = 1; D.fearGoal = .85; goal('stay'); hint('quiet', 4.5);
  start(function* () { // what moves he sees all the same
    yield dt => { t += dt; seen = Math.max(0, seen + dt * (player.still ? -1 : t > 1.6 ? 1 : 0)); if (from(6.55, 15.1) < .7) her.reach(props.grip, 1); return over_ || seen > .8 + Math.min(1.2, mercy() * .3); }; if (over_) return;
    stop(posing); him.hand = him.face = null; him.target = camera.position; him.shine = 1; if (away() > 1.4) { him.be('hunt', 9); ear('shriek', { at: [him.x, 2, him.z], vol: 1, near: 4 }); yield go(player.x, player.z, 8, 1.1, true); } kill(); yield () => false;
  }());
  yield .8; ear('growl', { at, vol: 1, near: 5 }); yield .3; l.kind = 'free'; him.calm = 0; him.at(l.x, l.z + .4, l.yaw).be('stalk', 5); him.shine = .5; yield go(7.1, 15.2, 1.3, .06, true);
  const near = [him.x, 1.6, him.z], takes = k => { const a = wound * 2 * PI; hand.set(iron.x + Math.sin(a) * .22, iron.y + Math.cos(a) * .22, 15.72); him.hand.R.k = k; }; him.be('lean', 5).want({ bend: 34, crane: 20, up: -.3, cR: -.2, sR: 1 }, 4); him.face = { to: V(6.9, 1.42, 15.5), k: 3 }; him.hand = { R: { to: hand, k: 0 } }; world.face.position.set(6.7, .95, 15.25); D.glow = 1.2; ear('coat', { at: near, vol: .8, near: 3 }); yield both(face(iron.x, 15.7, 5), turnTo(6.85, 1.22, 15.8, .7));
  ear('rasp', { at: near, vol: .7, near: 3 }); yield over(.7, k => takes(ease(k))); him.want({ cR: .6, sR: .2 }, 12); ear('claw', { at: SPOT.socket, vol: 1.2, near: 3 }); player.jolt = .3; yield .6;
  const w0 = wound; yield over(1.4, k => { winds(lerp(w0, 1, ease(k)) - wound); takes(1); player.shake = Math.max(player.shake, .1); });
  him.want({ cock: 22 }, 3); ear('creak', { at: near, vol: .8, near: 3 }); yield 1.2; ear('sniff', { at: near, vol: .8, near: 3 }); yield .7; him.want({ cR: 0, sR: .8 }, 8); yield over(.4, k => takes(1 - ease(k)));
  him.hand = him.face = him.target = null; him.be('stalk', 3); him.shine = .3; world.face.position.set(8.15, .07, 15.95); D.glow = 3; /* he goes through the light under the door */ const w = go(10.4, 14.4, 1.2, .1, true); yield dt => w(dt) || away() > 2.6; over_ = true; goal('socket'); D.goalId = null; breathes(); D.fearGoal = .5; yield dt => w(dt) || away() > 4; him.show(false); D.glow = 0; posing = null;
}
/** The crank, up to so many whole turns. Every half of one screams. Hers and his are the same turns. */
let said = -1; const winds = by => { wound += by; turned = Math.floor(wound + 1e-6); props.crank(wound); door('dock', wound * .1); const n = Math.floor(wound * 2 + 1e-6); if (n === said) return false; said = n; ear('shutter', { at: SPOT.socket, vol: 1, near: 3 }); return true; };
function* grinds(to, s, heard) {
  const was = turned; said = -1; const g = use('socket', SPOT.socket, 1e3, 1.7, nearer((_, dt) => { if (winds(Math.min(dt * (to - was) / s, to - wound))) heard?.(said); her.reach(props.grip, 1); player.shake = Math.max(player.shake, .06); D.grinding = .25; world.face.position.set(8.15, .07, 15.95); D.glow = Math.min(3, .5 + wound * 5); /* the van shines in under the door, more with every turn */ }, 6.55, 15.08, [7, .85, 16])), w = g.next().value;
  yield dt => { w(dt); if (D.focus !== null) D.focus = D.goalId === 'stay' ? null : clamp((wound - was) / (to - was), 0, 1); /* no ring says turn while he listens */ return wound > to - 1e-6; }; g.next(); her.reach(null, 0);
}
function* cranks() {
  goal('socket'); if (turned < 1) { yield* grinds(1, 5, n => { if (n === 1) { stop(posing); posing = start(hops()); } }); yield () => !posing; } D.glow = 0;
  yield* under(); yield* grinds(3, 5, n => { if (n === 4) { ear('chime', { at: [4, 2.6, 6], vol: .7, near: 4 }); ear('rope', { at: [4, 2.6, 6], vol: .8, near: 4 }); } if (n === 5) ear('rasp', { at: [player.x + .5, 1.9, 12.4], vol: .9, near: 3 }); }); D.glow = 0; yield* out();
}
// The door is a hand's breadth open. He has gone out, and from there he looks for what screams
function* under() {
  D.watch = D.loud = null; send(null); hint(null); goal('socket'); D.goalId = null; /* the words stay, the cross would point past him */ him.show(false); him.hand = him.face = him.target = null; him.calm = him.shine = 0; hands(false); her.reach(null, 0); const gap = turned * .1, X = 8.55;
  ear('wing', { at: [player.x, 3.4, player.z - 2], vol: 1.3, near: 5 }); D.fearGoal = .95; yield .6; ear('wing', { at: [X, 4, 18], vol: 1, near: 5 }); yield .55; ear('thud', { at: [X + 2, 0, 17.6], vol: .9, near: 5 });
  // She goes down on her knees. Out there somebody walks past in the light of her van
  const c = player.cine = { pos: camera.position.clone(), look: camera.getWorldDirection(V()).multiplyScalar(2.4).add(camera.position), fov: 58 }, p0 = c.pos.clone(), l0 = c.look.clone(), p1 = V(8.1, .25, 14.5), l1 = V(8.62, .17, 17); him.at(11.2, 17.0, -PI / 2).be('stalk', 5, true).show(); start(function* () { yield over(1.2, k => { k = ease(k); c.pos.lerpVectors(p0, p1, k); c.look.lerpVectors(l0, l1, k); }); }()); ear('cloth', { vol: .6 }); yield go(X, 17.0, .95, .06, true); yield face(p1.x, p1.z, 5); him.be('stand', 5);
  yield .7; for (const v of [1, .8]) { ear('claw', { at: [X, 1.5, 16.2], vol: v * 1.3, near: 5 }); yield .38; } ear('scrape', { at: [X, .8, 16.2], vol: 1, near: 4 }); yield .5;
  // His claws come under the edge, and then his face
  const lift = V(X, .3, 16.34), hook = S => ({ to: V(X + (S === 'L' ? -.42 : .42), gap * 3.08 + .02, 16.3), k: 0, turn: him.palm(new T.Quaternion(), S, V(0, .35, -1).normalize(), V(0, 1, 0)) }); him.hand = { L: hook('L'), R: hook('R') }; him.be('crawl', 5).want({ up: -.82, tip: 66, bend: 12, crane: -14, nod: -66, look: 0, watch: 0, jaw: .1, snarl: .25, four: 0, fold: 1 }, 5); start(function* () { yield over(.6, k => { him.z = 17 + .3 * ease(k); if (him.hand) him.hand.L.k = him.hand.R.k = ease(k); }); }()); ear('coat', { at: [X, .4, 17], vol: .9, near: 4 }); yield .55;
  ear('shutter', { at: [X, .3, 16.1], vol: .8, near: 4 }); start(function* () { yield over(.5, k => { const up = gap + .075 * ease(k); door('dock', up); if (him.hand) him.hand.L.to.y = him.hand.R.to.y = up * 3.08 + .02; }); }()); him.face = { to: lift.set(X - .1, .27, 16.44), k: 1.4 }; yield .35; world.face.position.set(X - .16, .05, 16.2); /* from below, and its glint on the wet sill */ world.face.distance = 1.3; D.glow = 1.1; him.shine = 1; D.fear = 1; ear('sniff', { at: [X, .3, 16.4], vol: 1.2, near: 4 }); player.may = true; start(function* () { yield .3; yield over(2, k => { k = ease(k); c.fov = lerp(58, 33, k); c.look.lerpVectors(l1, lift, k); }); }()); goal('stay'); const sign = tells('still', 9);
  let held = 0, slip = 0, step = 0; const eyes_ = [[.9, () => { him.want({ cock: 24, look: 14 }, 4); }], [1.7, () => { him.want({ cock: -30, look: -16 }, 4); ear('sniff', { at: [X, .3, 16.4], vol: 1, near: 4 }); }], [2.6, () => { him.want({ cock: 6, look: 0, jaw: .4, nod: -84 }, 6); start(function* () { yield over(.6, k => { lift.z = lerp(16.44, 16.26, ease(k)); lift.y = lerp(.27, .2, ease(k)); }); }()); ear('rasp', { at: [X, .3, 16.4], vol: 1, near: 4 }); }]];
  yield dt => { if (player.still) { held += dt; if (step < 3 && held > eyes_[step][0]) eyes_[step++][1](); } else slip += dt; return held > 3.7 || slip > 1.1 + mercy() * .4; };
  stop(sign); if (held <= 3.7) { kill(snatched, 'caught'); yield () => false; }
  // Nothing in here but his own. He lets the door fall
  player.may = false; hint(null); him.shine = 0; D.glow = 0; him.face = null; him.target = null; yield .25; him.hand = null; him.be('stand', 6); ear('metal', { at: [X, .2, 16.1], vol: 1.2, near: 4 }); yield over(.09, k => door('dock', gap + .075 * (1 - k))); player.jolt = .6; yield .45; ear('wingopen', { at: [X, 2, 17], vol: 1, near: 5 }); yield .3; him.show(false); ear('wing', { at: [X, 5, 17], vol: 1, near: 5 }); start(function* () { yield .7; ear('wing', { at: [5, 7, 8], vol: .8, near: 6 }); }());
  c.look.copy(l1); player.yaw = PI; player.pitch = 0; const end = V(player.x, EYE, player.z), ahead_ = V(player.x, EYE - .1, player.z + 2); c.fov = 68; yield over(1, k => { k = ease(k); c.pos.lerpVectors(p1, end, k); c.look.lerpVectors(l1, ahead_, k); }); player.cine = null; world.face.distance = 4; hands(true); D.fearGoal = .7; goal('socket');
}
/** Out under the door, head first. */
function* snatched() {
  const c = player.cine, l = c.look, claw = V(), X = him.x; player.yaw = Math.atan2(c.pos.x - l.x, c.pos.z - l.z); player.pitch = Math.atan2(l.y - c.pos.y, Math.hypot(l.x - c.pos.x, l.z - c.pos.z)); player.roll = 0; const h = loose(62), q = new T.Quaternion(), p0 = h.pos.clone(); him.want({ jaw: 1, snarl: 1, cock: 0, look: 0 }, 20); ear('shriek', { at: [X, .4, 16.6], vol: 1, near: 4 });
  him.hand = { ...him.hand, R: { to: claw.set(X, .3, 16.2), turn: him.palm(q, 'R', V(-.2, .1, -1).normalize(), V(0, -1, 0)), k: 1 } }; yield over(.13, k => { claw.lerpVectors(V(X, .3, 16.2), V(p0.x + .02, .34, p0.z + .34), k * k); him.face && (him.face.to.z = lerp(16.42, 16.1, k)); }); ear('claw', { vol: 1.2, over: true }); eyes.u.red.value = .5 * ui.set.flashes; ear('gasp', { vol: 1 }); her.act('claws'); yield h.to({ roll: .25, pitch: -.1 }, .16);
  // Her face over the boards, and then the light
  ear('nails', { vol: 1 }); ear('haul', { vol: 1.1 }); him.face = null; const z1 = 18.1; start(function* () { yield over(.55, k => { him.z = lerp(17, 18.9, ease(k)); }); }()); yield over(.62, k => { const e = k * k * (1.5 - .5 * k); h.pos.set(lerp(p0.x, X, e), .2 + .025 * Math.abs(Math.sin(k * 19)), lerp(p0.z, z1, e)); h.roll = .25 + .5 * Math.sin(k * 9) * (1 - k); h.pitch = lerp(-.1, .06, k); h.set(); claw.set(h.pos.x + .02, h.pos.y + .1, h.pos.z + .33); }); ear('thud', { vol: 1 }); him.hand = null; world.face.distance = 4; yield* struck(h, 0);
}
// 8. Everything moves, and he cannot choose
function* out() {
  const back = again(7); if (fresh(7)) yield fade(0, .4); stage(7); goal(null); hands(false); D.stormGoal = 1; if (!back) { ear('shutterup', { at: [9, 2, 16], vol: 1, near: 5 }); start(function* () { yield over(2.8, k => door('dock', lerp(.3, .66, 1 - (1 - k) ** 1.6))); player.jolt = Math.max(player.jolt, .3); }()); say('up'); yield 1; } crows.gust(1); D.watch = null; him.hand = him.face = null; ui.rule(false); /* out there everything moves: for once she can run */
  // Two steps behind her, wings open. She sees what is coming before she has to run from it
  ui.say(null); him.at(player.x, 12.2, 0).be('stalk', 5, true).show(); him.target = camera.position; him.shine = 1; him.act('rage', 9); yield turnTo(him.x, 1.8, him.z, .35); flash(1, .2); yield 1; hands(true); say('run'); goal('van'); D.fearGoal = 1; let w = 0; yield dt => (w += dt) > 3.1 + Math.min(1.5, mercy() * .5) || player.z > 16.8; flash(1, .4);
  him.be('crawl', 7); /* on all fours, as fast as it takes */ let v = 0, got = false, side = 0, up = 0, bored = 0, gone = false; yield dt => {
    const d = away(); him.target = camera.position; if (gone) return false; if (!side && player.z > 17.5 && him.z > 16.3) { side = player.x > 1 ? -1 : 1; him.face = null; }
    if (side) { // past her into the light of the van, and up
      const run = Math.atan2(2.4 - player.x, 42 - player.z), s = Math.sin(run), c = Math.cos(run), ahead = (him.x - player.x) * s + (him.z - player.z) * c, way = Math.atan2(player.x + s * 9 + c * side * 1.7 - him.x, player.z + c * 9 - s * side * 1.7 - him.z); v += clamp(12 - v, 0, 30 * dt); him.yaw += clamp(around(way - him.yaw), -7 * dt, 7 * dt); him.x += Math.sin(way) * v * dt; him.z += Math.cos(way) * v * dt;
      if (ahead > 4 && !up) { him.be('wide', 9); ear('wingopen', { at: [him.x, 2, him.z], vol: 1, near: 5 }); } if (ahead > 4 || up) { up += dt; him.y = 16 * up * up + 2 * up; } return him.y > 8;
    }
    const [a, b] = next(him.x, him.z, player.x, player.z), way = Math.atan2(a - him.x, b - him.z); v += clamp(clamp(d * .75, 2.4, 7.5) - v, -8 * dt, 8 * dt); him.yaw += clamp(around(way - him.yaw), -7 * dt, 7 * dt);
    if (d > 1.25) { him.x += Math.sin(way) * Math.min(v * dt, d); him.z += Math.cos(way) * Math.min(v * dt, d); } else if (player.moves) got = true; else if (!him.face) { him.act('inspect', 7); him.face = { to: before() }; bored = 0; } else if (him.face.to.copy(before()), (bored += dt) > 6) { gone = true; start(leap()); }
    return got || player.z > 27.4;
  };
  if (got) { kill(); yield () => false; }
  function* leap() { him.face = null; him.be('wide', 9); ear('wingopen', { at: [him.x, 2, him.z], vol: 1, near: 5 }); yield over(.8, k => { him.y = 9 * k * k; }); him.at(-6, -6, 0).be('crawl', 5, true); him.y = 0; v = 0; yield 1.2; gone = false; }
  yield* yard();
}
// He comes down between you and the van, and the sack is gone. The two words from the old man's room stand there again, and go out together
function* yard() {
  if (fresh(8)) { stage(8); start(function* () { yield fade(0, .5); }()); yield .4; } D.chapter = 8; D.sacked = false; ear('cloth', { vol: .8 }); him.show(false); ear('wing', { at: [player.x, 7, player.z - 4], vol: 1, near: 4 }); yield .4;
  const way = Math.atan2(2.4 - player.x, 42 - player.z), lx = clamp(player.x + Math.sin(way) * 4.6, -4.8, 3), lz = player.z + Math.cos(way) * 4.6; hands(false); goal('stay'); him.at(lx, lz, Math.atan2(player.x - lx, player.z - lz), 7).be('wide', 5, true).show(); him.target = camera.position; him.shine = 1; start(turning(lx, lz)); yield over(.55, k => { him.y = 7 * (1 - k * k); }); him.y = 0;
  ui.rule(true); /* and now not any more */ him.act('land', 20); sound.play('sting', { vol: 1, over: true }); flash(1, .05); player.shake = 1.2; player.jolt = 1; D.fear = 1; D.stormGoal = .55; crows.gust(.4); hands(true); player.legs = true; const sign = mercy() ? tells('still', 99) : null; yield 1.5;
  let got = false; const eyesOn = dt => { if (player.moves > .1 || player.gasp || !player.still) { off += dt * (player.moves > .5 ? 2.2 : 1); } else off = Math.max(0, off - dt); if (off > .8 + Math.min(1.2, mercy() * .4)) got = true; return got; }; let off = 0;
  let t = 0; yield dt => eyesOn(dt) || (t += dt) > .8;
  if (!got) { let done = false; const look = start(function* () { yield* counts(POSTS[5]); done = true; }()); yield dt => eyesOn(dt) || done; stop(look); }
  // This time he does not have to look closer. He knows who she is, and shuts his wings round her. From here on nothing she does counts any more, and both words go
  if (!got) { goal(null); ui.rule(false); D.taught = player.may = false; start(facing()); him.be('hug', 3).want({ watch: 1, wrap: 1, fold: 0, cock: 16 }, 2.6); him.target = camera.position; ear('wingopen', { at: [him.x, 2, him.z], vol: .8 }); ear('coat', { vol: 1 }); yield over(2, k => { eyes.u.black.value = ease(clamp((k * 2 - 1.3) / .7, 0, 1)); }); }
  if (sign) { stop(sign); hint(null); } him.face = him.hand = null; D.glow = 0; if (got) { kill('sky'); yield () => false; } cut(carried(POSTS[5], true)); yield () => !D.cutting; yield* dawn();
}
/** One post is empty. He goes round behind it, lays his claws on the bar where two hands belong, looks along it, and then at her. */
function* counts(post) {
  const side = player.x < post.x && !(Math.abs(player.x - post.x) < .6 && Math.abs(player.z - post.z) > 1) ? 1 : -1, /* never through her */ x = post.x + side * .4, z = clamp(player.z, post.z - .3, post.z + .3), y = HANG.bar + .04, gaze = V(post.x, y, z), at = [x, 1.9, z], way = (S, a, b) => him.palm(new T.Quaternion(), S, a.normalize(), b.normalize());
  him.be('stalk', 3); yield both(go(x, z, 2.6, .06, true), turnTo(x, 1.72, z, 2.2)); him.be('lean', 6).want({ bend: 24, cL: .1, cR: .1, sL: .8, sR: .8 }, 5); him.target = gaze; const wood = {}, hers = {}; him.hand = {}; const to_ = Math.atan2(player.x - x, player.z - z), far = away() > 2; world.face.position.set(x + Math.sin(to_) * (far ? 1 : .7), 1.35, z + Math.cos(to_) * (far ? 1 : .7)); D.glow = far ? 2.2 : .6; /* from the door she has to see his claws on the bar as well */
  for (const [S, q] of [['L', 1], ['R', -1]]) { wood[S] = V(post.x, y, z + side * q * .5); him.hand[S] = { to: wood[S].clone(), k: 0, turn: way(S, V(-side, -.5, 0), V(-side * .3, -1, 0)) }; } ear('rustle', { at, vol: 1, near: 3 }); yield both(face(player.x, player.z, 5), over(.45, k => { him.hand.L.k = him.hand.R.k = ease(k); })); ear('claw', { at, vol: 1.2, near: 3 }); ear('plank', { at, vol: 1, near: 3 }); player.jolt = .3;
  yield over(.5, k => { gaze.z = lerp(z, z - .8, ease(k)); }); ear('creak', { at, vol: .8, near: 3 }); yield .2; yield over(.6, k => { gaze.z = lerp(z - .8, z + .8, ease(k)); }); yield .25; ear('knuckle', { at, vol: 1.2, near: 4 }); him.target = camera.position; yield .6;
  if (away() > 1.45) { const a = Math.atan2(him.x - player.x, him.z - player.z), x1 = player.x + Math.sin(a) * 1.06, z1 = player.z + Math.cos(a) * 1.06, x0 = him.x, z0 = him.z; him.hand = him.face = null; him.be('wide', 9); ear('wingopen', { at, vol: 1, near: 4 }); yield over(.65, k => { him.x = lerp(x0, x1, k); him.z = lerp(z0, z1, k); him.y = 7 * k * (1 - k); }); him.y = 0; world.face.position.set(camera.position.x + Math.sin(a) * .3, camera.position.y - .18, camera.position.z + Math.cos(a) * .3); /* the van stands behind him here: his face has only this */ D.glow = 1; ear('thud', { vol: 1 }); flash(1, .05); player.jolt = 1; him.be('lean', 9); him.hand = { L: { to: wood.L, k: 1, turn: way('L', V(-side, -.5, 0), V(-side * .3, -1, 0)) }, R: { to: wood.R, k: 1, turn: way('R', V(-side, -.5, 0), V(-side * .3, -1, 0)) } }; yield .35; } /* over the bar, if she stands too far for his arms */
  const e = camera.position.clone(), s = Math.sin(player.facing), c = Math.cos(player.facing), turn = { L: him.hand.L.turn.clone(), R: him.hand.R.turn.clone() }; // his left hand is on her left
  for (const [S, q] of [['L', 1], ['R', -1]]) hers[S] = { to: V(e.x + c * q * .4 + s * .22, e.y - .075, e.z - s * q * .4 + c * .22), turn: way(S, V(-c * q * .75 - s * .35, .2, s * q * .75 - c * .35), V(s * .6, -.7, c * .6)) };
  him.face = { to: V(e.x + s * .58, e.y + .07, e.z + c * .58), k: 2 }; him.want({ cL: .3, cR: .3, sL: .2, sR: .2 }, 6); ear('rustle', { vol: 1 }); yield over(.55, k => { k = ease(k); for (const S of ['L', 'R']) { him.hand[S].to.lerpVectors(wood[S], hers[S].to, k); him.hand[S].turn.slerpQuaternions(turn[S], hers[S].turn, k); } }); ear('claw', { vol: .9 }); player.jolt = .5; him.want({ cock: 14 }, 3); yield .8;
}
function* turning(x, z) { yield turnTo(x, 2, z, .45); }
function* facing() { yield () => face(player.x, player.z, 4)(1 / 60) || !him.g.visible; }
// 9. Eight scarecrows on eight posts
function* dawn() {
  eyes.u.black.value = 1; drop(); D.watch = null; stage(9); ui.rule(false); goal(null); D.stormGoal = D.storm = 0; crows.gust(0); her.carry = null; D.torch = 0; hands(false); const p = POSTS[5]; her.body.visible = true; her.stand(1); her.sack(1); her.alive(1); D.fear = D.fearGoal = 0; D.dread = 0;
  him.at(10.2, 17.3, -.38).be('stand', 5, true).show(); him.shine = 1; him.target = him.hand = him.face = null; player.x = 1.4; player.z = 38; D.showHer = { x: p.x, z: p.z, yaw: p.yaw }; for (const v of [1, .8]) { ear('sew', { vol: v }); yield .75; } yield .5;
  // Slowly up to the one that breathes. She ends up beside the card on a wide screen, under it on a tall one
  const wide = camera.aspect > 1, [p0, p1, l0, l1] = [V(.2, 1.72, 37.6), wide ? V(2.35, 1.66, 31.8) : V(1.1, 1.7, 31.7), V(3.2, 1.62, 30.4), wide ? V(4.4, 1.6, 30.62) : V(4.4, 2.25, 31.5)]; player.cine = { pos: p0.clone(), look: l0.clone() }; ear('exhale', { vol: .5 }); start(function* () { yield over(8, k => { player.cine.pos.lerpVectors(p0, p1, ease(k)); player.cine.look.lerpVectors(l0, l1, ease(k)); }); }());
  ahead(ninth); yield fade(0, 2.6); yield 5; yield fade(1, 2.2); ui.card(true); yield 4.2; /* as if that was all */ ui.card(false); yield* travel(ninth, 0);
}
const sew = k => { sews = k; props.sewing(k); };
/** It is over. Only who still holds her breath a moment later has to be told, and only until she lets go. */
const breathes = () => start(function* () { yield .9; if (player.hold) hint('breathe', 99); yield () => !player.hold || ui.sign !== 'breathe'; if (ui.sign === 'breathe') hint(null); }());

// ---------- what goes on in it, once a frame -------------------------------------------------------------------------------------------
const inFront = () => { let best = -1, far = 1.15; const s = Math.sin(player.facing), c = Math.cos(player.facing); for (const l of crows.list) { if (l.kind !== 'body' || !l.floor) continue; const dx = l.x - player.x, dz = l.z - player.z, d = Math.hypot(dx, dz); if (d < far && (dx * s + dz * c) / (d || 1) > .5) { far = d; best = l.i; } } return best; };
function tick(dt) {
  // Whoever walks through them sets them swinging
  haul += ((player.cine ? 0 : 1) - haul) * (1 - Math.exp(-3 * dt)); if (rolling * haul > .004) { crows.run(.7 * rolling * haul * dt); rail += .7 * rolling * haul * dt; if (rail > 1.6) { rail = 0; ear('tick', { at: [clamp(player.x, -9, 9), 2.9, clamp(player.z, -9, 11)], vol: .3 * rolling }); } } if (!player.bar) { const n = crows.brush(player.x, player.z, .36, player.vx, player.vz); if (n >= 0 && player.speed > .6 && D.time > pushAt) { pushAt = D.time + .55; ear('rope', { at: [crows.list[n].x, 2.7, crows.list[n].z], vol: .55 }); ear('rustle', { vol: .35 }); } } if (him.g.visible && him.y < .1 && him.flip < .5) crows.brush(him.x, him.z, .34, him.vx, him.vz);
  if (player.use && D.focus === null && !D.cutting && !player.still && D.time > pushAt) { const n = inFront(); if (n >= 0) { pushAt = D.time + 1.1; her.act('push'); crows.push(n, Math.sin(player.facing) * 1.5, Math.cos(player.facing) * 1.5); ear('bump', { vol: .5 }); ear('rope', { at: [crows.list[n].x, 2.7, crows.list[n].z], vol: 1 }); } }
  if (belt !== 1 && (stareAt -= dt) < 0) { stareAt = .7; const c = crows.list[(D.time * 7.3 | 0) * 13 % HOOKS]; if (c.kind === 'body') crows.turn(c.i, D.chapter > 2 && from(c.x, c.z) < 9 ? Math.atan2(player.x - c.x, player.z - c.z) : null); }
  // Asleep over her head he lights his own face
  if (home?.awake && !D.cutting) { const p = him.where('head'); world.face.position.set(lerp(p.x, player.x, .5), p.y - .3, lerp(p.z, player.z, .5)); } if (home) D.glow = home.awake && away() < 5 ? .8 : 0;
  if (D.chapter > 6 && !D.cutting && !D.sacked) eyes.u.sack.value *= Math.exp(-6 * dt); if (rolling > .02 || loops.motor) bed('motor', .55 * rolling * (.4 + .6 * haul), { at: [-17, 1, -4.7], near: 4 })?.rate(.4 + .6 * rolling * haul);
}
const ROOF = { office: .34, hall: .26, plant: .2, loft: .3 }, ECHO = { yard: 'yard', dock: 'yard' };
function air() {
  const out = ECHO[D.room] ? 1 : 0, end = D.chapter > 8;
  bed('rain', end ? 0 : (ROOF[D.room] ?? 0) * (.7 + D.storm * .5)); bed('rainout', end ? 0 : out ? .5 : open.front || open.dock ? .2 : 0); bed('wind', end ? .12 : .1 + D.storm * .2); bed('gale', end ? 0 : D.storm > .7 ? (out ? .7 : .5) : 0, { fade: .8 }); bed('building', out ? 0 : D.room === 'hall' ? .42 : .2); bed('lamps', .16 * world.level.mill, { fade: .3 }); bed('sewing', home && player.x > 8 ? .7 * sews : 0, { at: props.needle });
  const on = open.loft && tele.glass.on, w = wall(tele.at); bed('tennis', on ? .5 : 0, { at: tele.at, near: 1.5, fade: .05 })?.muffle(w); bed('tube', on ? .35 : 0, { at: tele.at, near: 1, fade: .05 })?.muffle(w);
}

// ---------- behind the menu -------------------------------------------------------------------------------------------------------------------
/** He hangs on the last post, and he only sees what moves. Here that is the mouse. */
const mouse = { x: 0, y: 0, at: -9, seen: V(4.4, 1.6, 40) }; addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; mouse.at = performance.now(); });
let clock = 0; function watches(time) {
  const dt = Math.min(.05, Math.max(0, time - clock)), p = POSTS[7]; clock = time; if (!him.g.visible || him.mode !== 'crow') { crows.body(YARD + 7, false); him.at(p.x - .12, p.z, p.yaw + .6).be('crow', 5, true).show(); him.hand = him.face = null; him.shine = 0; him.calm = 1; mouse.awake = false; }
  const awake = performance.now() - mouse.at < 1400; look.set(mouse.x, mouse.y, .5).unproject(camera).sub(camera.position).normalize(); mouse.seen.copy(camera.position).addScaledVector(look, 1.1); him.target = mouse.seen; if (awake !== mouse.awake) { mouse.awake = awake; him.want(awake ? { watch: 1, nod: -6, crane: 12, cock: -9 } : { watch: 0, nod: 34, crane: 24, cock: 7 }, awake ? 5 : 1.4); } him.shine += ((awake ? 1 : 0) - him.shine) * (1 - Math.exp(-(awake ? 7 : 2.5) * dt)); him.update(dt);
}

/** Where he puts her when he has killed her here, scene by scene: on the rail in the row she comes to next. In the yard: in the row she can see from the door and from the empty post, between the others. */
const HALL = [, [[3.4, 11], [-1.9, 11], [5.3, 11]], [[3.4, 11], [-1.9, 11], [5.3, 11]], [[5, 11], [3.4, 6], [-1.9, 11]], [[2.4, 1], [4.2, 1], [-8.6, -4]], [[8.4, -4], [8.6, -9], [5, -4]], [[7, 11], [3.4, 11], [8.9, 11]], [[7, 11], [3.4, 11], [8.9, 11]]], OUTSIDE = [[-6.35, 28.5], [-6.25, 33.5], [-6.2, 38.5]].map(p => cross(...p, 4.5, 31.5));
const onRail = (x, z) => { const far = l => Math.hypot(l.x - x, l.z - z), n = crows.list.filter(l => l.kind === 'body' && l.floor && !crows.lent.has(l.i)).sort((a, b) => far(a) - far(b))[0].i; return { n, take(on) { crows.lent[on ? 'add' : 'delete'](n); }, at(o) { crows.at(n, o); } }; };
export const mill = {
  id: 'mill', needs: [World.needs, Props.needs, Crows.needs, Stolen.needs], map, spot: SPOT, starts: START, back: BACK, scenes: NIGHT, stage, tick, air, echo: ECHO,
  build(assets) { world = this.world = new World(renderer, assets); props = this.props = new Props(world.scene, assets, renderer); crows = this.crows = new Crows(world.scene, assets); world.needle = props.needle; tele = this.tele = new Stolen(assets, world.zones.loft.group, world.head); },
  /** Everything that is ever seen, so its shaders are made before anybody plays. */
  show(on) { props.mirror(on); if (on) world.power(1); },
  leave() { belt = 0; tele.light(0); tele.glass.put(tele.live = false); },
  reset() { home = posing = null; rail = rolling = 0; crows.list[HOOKS + 1].kind = 'stand'; crows.run(-crows.offset); for (const l of crows.list) { if (l.i < HOOKS && l.i !== HIM) crows.body(l.i, !FREE.has(l.i)); crows.settle(l.i, 0); crows.crook(l.i, 0, 0); } crows.gust(0); },
  /** Through the hole in the glass there is nothing in the way of a sound. */
  hears: p => props.glass.gone && player.z > 16.3 && p.z > 13 && Math.abs(p.x - 1.4) < 2,
  get bodies() { return crows.list; }, settle: (n, k) => crows.settle(n, k), busy: () => rolling > .1, bright: () => world.level.mill * (D.room === 'hall' || D.room === 'plant'),
  find: (x, z, r) => crows.free(x, z, r),
  /** The first time he hangs her up in the light, it is where the rail goes round the corner and on to him. */
  bar() { if (D.chapter !== 4 || belt) return; const l = lines(45); return { n: l.i, x: l.x, z: l.z, yaw: l.yaw }; },
  stays(b) { if (D.chapter !== 4 || belt) return false; D.watch = null; hands(false); start(works(b.n)); return true; },
  /** The rail has moved on meanwhile. */
  again(b) { if (b.n < HOOKS) { const l = crows.list[b.n]; b.x = l.x; b.z = l.z; b.yaw = l.yaw; } },
  /** Wherever the rail goes. */
  hold(b) { const l = b.n >= 0 && crows.list[b.n]; if (!l) return; if (l.floor) { b.x = l.x; b.z = l.z; b.yaw = l.yaw; } else { player.bar = null; player.still = false; player.spent = true; player.yawAt = null; player.jolt = .5; } },
  /** What becomes of her: one more in the row. He is still putting her head straight when he notices who is looking. */
  grave() {
    this.reset(); send(null); D.watch = null; world.power(0); world.office(0); world.gloom = .7; D.stormGoal = .4; const l = crows.list[29], c = V(l.x, 1.95, l.z), hold = (S, s) => ({ to: V(l.x + s * .15, 1.84, l.z + .01), k: 1, turn: him.palm(new T.Quaternion(), S, V(s * .1, .25, 1).normalize(), V(-s, -.1, .1).normalize()) });
    crows.body(30, false); her.body.visible = true; her.stand(1); her.sack(1); her.alive(0); D.showHer = { x: l.x, z: l.z, yaw: l.yaw }; him.at(l.x + .3, l.z - .8, -.1).be('lean', 5, true).show(); Object.assign(him, { flip: 0, shine: .35, calm: 0, target: c, hand: { L: hold('L', 1), R: hold('R', -1) }, face: { to: V(l.x + .3, 2.24, l.z - .16), k: 2 } });
    player.x = l.x + 1; player.z = l.z + 2.6; const a = V(l.x + .72, 1.52, l.z + 1.75), b = V(l.x + .56, 1.66, l.z + 1.2), at = V(l.x + .62, 2, l.z - .15); player.cine = { pos: a.clone(), look: at, fov: 50, lamp: { pos: V(l.x - 1.5, .5, l.z + 2), to: V(l.x + .15, 2, l.z), k: .3 } }; world.face.position.set(l.x + .42, 2.02, l.z + .42); world.face.intensity = .5;
    start(function* () { yield over(14, k => { player.cine.pos.lerpVectors(a, b, ease(k)); }); }()); start(function* () { yield .5; flash(.8, .6); ear('rustle', { at: c, vol: .8 }); him.want({ cock: -14 }, 4); yield .9; him.target = camera.position; him.shine = 1; him.want({ cock: 20, jaw: .12 }, 5); ear('rasp', { at: [l.x, 2, l.z], vol: .8 }); }());
  },
  /** From the crossing on he carries that bell. */
  on(name, p) { if (name === 'claw') ear('chime', { at: p, vol: .5, near: 2.2, muffle: wall(p) }); },
  kept: n => HALL[n]?.map(p => onRail(...p)) ?? OUTSIDE,
  ground: (x, z) => { const r = roomAt(x, z); return r === 'yard' || r === 'dock' || !r ? 'grit' : 'step'; },
  way: (id, end) => [clamp(end[0], -20.6, 20.6), end[2] > 20.6 && end[2] < 21 ? 20.6 : id === 'glass' ? 16.7 : id === 'counter' ? 18.95 : id === 'van' ? 42 : Math.min(end[2], end[2] > 15.6 && end[2] < 16.3 ? 15.6 : 99)],
  draw(dt) {
    crows.update(dt, camera); props.motor(rolling); props.update(dt, camera); world.update(dt, camera);
    const e = tele.update(dt, world.level.mill > .3 && D.chapter > 3 && D.chapter < 6); if (e && open.loft) ear(e === 'hit' ? 'racket' : 'bounce', { at: tele.at, vol: e === 'hit' ? .7 : .43, near: 1.5, muffle: wall(tele.at) }); tele.light(open.loft && tele.live && player.z < 0 ? clamp((player.x - 9.5) / 2.5, 0, 1) : 0);
  },
  /** Behind the menu: the yard in the rain, and the lit office door. */
  door, poses, onRail, rolls: k => { rolling = k; }, menu(time) { world.storm = .4; watches(time); camera.position.set(1.6 + Math.sin(time * .07) * .25, 1.35, 44.6); camera.lookAt(camera.aspect > 1 ? 4.6 : 2, 4.5, 22); camera.updateMatrixWorld(); },
};
