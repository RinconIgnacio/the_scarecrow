import * as T from 'three';
import { HANG } from './map.js';
const { clamp, lerp } = T.MathUtils, ease = k => k * k * (3 - 2 * k), around = a => Math.atan2(Math.sin(a), Math.cos(a));
export const EYE = 1.62, AIR = 14; // seconds of held breath with him close. While he is far she sips, and it lasts three times as long

// Ines: legs, neck, lungs, and the one button that makes her a scarecrow.
const STEPS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
export class Player {
  constructor(camera, canvas) {
    Object.assign(this, { camera, canvas, x: 0, z: 0, yaw: 0, pitch: 0, eye: EYE, pace: 0, speed: 0, wind: 1, bob: 0, roll: 0, jolt: 0, shake: 0, free: true, legs: true, may: true, yawAt: null, yawRange: Math.PI, keys: new Set(), use: false, hold: false, stick: { x: 0, y: 0 }, sens: 1, invert: false, steps: 0, cine: null, tied: null, rock: 0, knocks: 0, most: 9,
      still: false, held: 0, settled: 0, air: 1, extra: 0, close: true, spent: false, gasp: false, rest: false, bar: null, high: HANG.eye, up: 0, turned: 0, moves: 0, crouch: false, low: 0, flat: 0 });
    this.offset = new T.Vector3(); this.sway = 0; this.vx = this.vz = 0; this.from = { x: 0, z: 0, k: 1 }; this.map = null; this.find = () => null; this.live = () => true; // set by the director: where she is, the nearest place to hide in it, and whether the game is running
    addEventListener('keydown', e => { if (e.repeat) return; if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && document.pointerLockElement) e.preventDefault(); this.keys.add(e.code); if (e.code === 'KeyE') this.use = true; if (e.code === 'Space') this.hold = true; if (e.code === 'KeyC') this.stoop(); });
    addEventListener('keyup', e => { this.keys.delete(e.code); if (e.code === 'KeyE') this.use = false; if (e.code === 'Space') this.hold = false; });
    addEventListener('blur', () => this.let()); document.addEventListener('contextmenu', e => { if (document.pointerLockElement) e.preventDefault(); });
    document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) this.look(e.movementX * .0021, e.movementY * .0021); });
    canvas.addEventListener('mousedown', e => { if (document.pointerLockElement !== canvas) this.live() && canvas.requestPointerLock()?.catch?.(() => { }); else if (e.button === 2) this.hold = true; else this.use = true; }); addEventListener('mouseup', e => { if (e.button === 2) this.hold = false; else this.use = false; });
    this.touch();
  }
  /** Down on her haunches, or up again. Not while something is over her head. */
  stoop() { if (this.crouch && this.map?.under?.(this.x, this.z, .22)) return; if (this.live() && this.legs && !this.tied && !this.bar && !this.pace) this.crouch = !this.crouch; }
  /** Hands off. If she was holding still she goes on holding still, until somebody touches the controls again. */
  let() { if (this.still && this.hold) this.rest ||= 'paused'; this.keys.clear(); this.use = this.hold = false; this.stick.x = this.stick.y = 0; }
  look(dx, dy) {
    if (!this.free) return; const most = this.still ? this.budget ?? 0 : .35; dx = clamp(dx * this.sens, -most, most); dy = clamp(dy * this.sens * (this.invert ? -1 : 1), -most, most); if (this.still) this.budget = Math.max(0, most - Math.hypot(dx, dy)); // a scarecrow's head turns slowly or not at all
    this.yaw -= dx; this.pitch = clamp(this.pitch - dy, -1.35, 1.35); this.turned += Math.hypot(dx, dy); if (this.yawAt !== null) this.yaw = this.yawAt + clamp(around(this.yaw - this.yawAt), -this.yawRange, this.yawRange);
  }
  touch() {
    const on = new Map(), c = this.canvas; c.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { const move = t.clientX < innerWidth * .42; on.set(t.identifier, { x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, move }); if (move) { if (e.timeStamp - (this.tapped ?? -1e3) < 300) this.stoop(); this.tapped = e.timeStamp; } } }, { passive: false });
    c.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const o = on.get(t.identifier); if (!o) continue; if (o.move) { this.stick.x = clamp((t.clientX - o.x0) / 55, -1, 1); this.stick.y = clamp((t.clientY - o.y0) / 55, -1, 1); } else this.look((t.clientX - o.x) * .006, (t.clientY - o.y) * .006); o.x = t.clientX; o.y = t.clientY; } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (on.get(t.identifier)?.move) this.stick.x = this.stick.y = 0; on.delete(t.identifier); } }; c.addEventListener('touchend', end); c.addEventListener('touchcancel', end);
  }
  put(x, z, yaw = this.yaw, pitch = 0) { Object.assign(this, { x, z, yaw, pitch, vx: 0, vz: 0, eye: EYE, roll: 0, yawAt: null, yawRange: Math.PI, pace: 0, most: 9, tied: null, rock: 0, knocks: 0, cine: null, free: true, legs: true, may: true, bar: null, up: 0, held: 0, settled: 0, still: false, spent: false, rest: false, air: 1, speed: 0, crouch: false, low: 0, flat: 0, high: HANG.eye }); this.offset.set(0, 0, 0); return this; }
  yawTo(x, z) { return Math.atan2(-(x - this.x), -(z - this.z)); }
  /** Which way her chest points, the way bodies count it: 0 is south. */
  get facing() { return this.yaw + Math.PI; }
  /** Put her on a crossbar as if she had always hung there. She stays until somebody touches the controls. */
  hang(bar) { this.crouch = false; this.low = this.flat = 0; this.rest = true; this.moves = 0; this.bar = bar; this.up = 1; this.held = 1; this.settled = 1; this.still = true; this.x = bar.x; this.z = bar.z; this.from.k = 1; this.yaw = this.yawAt = bar.yaw - Math.PI; this.yawRange = .87; this.pitch = 0; return this; }

  /** Tied to it. She can look about, hold still and rock the post, but she stays up there. bed: true is no post: she lies there, her eyes at (x, eye, z), breathes, and may do things with her hands. */
  tie(bar) { this.hang(bar); this.tied = bar; if (bar.bed) Object.assign(this, { eye: bar.eye, up: 0, held: 0, settled: 0, still: false, rest: false }); return this; }

  update(dt) {
    // The button first
    this.gasp = false; this.budget = .75 * dt; if (!this.still || this.may && (this.hold || this.keys.size || this.stick.x || this.stick.y)) this.rest = false; const wants = (this.rest || this.hold && this.may) && !this.spent; if (!this.hold) this.spent = false;
    if (wants && !this.still) { this.still = true; this.settled = 0; const b = !this.tied && !this.bar && this.find(this.x, this.z, 1.05); if (b) { this.bar = b; this.from = { x: this.x, z: this.z, k: 0 }; this.yawAt = b.yaw - Math.PI; this.yawRange = .87; } }
    if (!wants && this.still) { this.still = false; if (this.bar && !this.tied && !this.bar.rests) { this.yawAt = null; this.yawRange = Math.PI; this.bar = null; } }
    if (this.bar?.rests && !this.tied && !wants && this.legs && this.may && (this.stick.x || this.stick.y || STEPS.some(c => this.keys.has(c)))) { this.yawAt = null; this.yawRange = Math.PI; this.bar = null; } // among his figures she sits, and breathes, until she wants to walk
    this.settled = this.still ? Math.min(1, this.settled + dt / .4) : 0; this.held += ((this.still || this.tied && !this.tied.bed ? 1 : 0) - this.held) * (1 - Math.exp(-(this.still ? 7 : 5) * dt));
    if (this.rest === true) this.air = Math.min(1, this.air + dt * .1); else if (this.still) { this.air = Math.max(0, this.air - dt * (this.close ? 1 : .33) / (AIR + this.extra)); if (!this.air) { this.gasp = true; this.spent = true; this.still = false; if (!this.tied && !this.bar?.rests) { this.bar = null; this.yawAt = null; this.yawRange = Math.PI; } this.air = .12; } } else this.air = Math.min(1, this.air + dt * .42);

    const k = c => this.keys.has(c) ? 1 : 0; let f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - this.stick.y, s = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + this.stick.x;
    const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; } if (this.still || !this.legs) f = s = 0;
    const roof = !!(this.low > .5 && !this.bar && this.map.under?.(this.x, this.z, .22)), /* she is under a table */ runs = !roof && !this.pace && (k('ShiftLeft') || k('ShiftRight') || this.stick.y < -.95) && f > .3 && this.wind > .08; this.wind = clamp(this.wind + (runs ? -dt / 16 : dt / 9), 0, 1); if (this.wind < .02) this.winded = true; if (this.wind > .3) this.winded = false;
    if (!roof && (runs || !this.legs || this.bar || this.tied || this.pace || this.cine)) this.crouch = false; this.flat += ((roof ? 1 : 0) - this.flat) * (1 - Math.exp(-7 * dt)); this.low += ((this.crouch ? 1 : 0) - this.low) * (1 - Math.exp(-(this.crouch ? 8 : 6) * dt)); /* down on her haunches: slow, quiet, and hidden by whatever is higher than her head */
    if (this.tied) { const n = this.still || !this.may ? 0 : this.keys.size + (m > .4 ? 1 : 0) + (this.use ? 1 : 0) - (this.tied.bed && (this.use || this.hold) ? this.keys.has('KeyE') + this.keys.has('Space') + (this.use ? 1 : 0) : 0); if (n > (this.pressed ?? 0)) { this.rock = Math.min(1, this.rock + .6); this.knocks++; } this.pressed = n; this.rock *= Math.exp(-2.4 * dt); }
    const top = Math.min(this.most, this.pace || (runs && !this.winded ? 4.1 : 2.05 - .95 * this.low - .2 * this.flat)), /* pace: somebody else's legs */ sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), e = 1 - Math.exp(-(this.still ? 22 : 9) * dt); this.vx += ((-sin * f + cos * s) * top * (f < 0 ? .7 : 1) - this.vx) * e; this.vz += ((-cos * f - sin * s) * top * (f < 0 ? .7 : 1) - this.vz) * e;
    if (this.bar) { // up on it, and wherever the rail goes
      const b = this.bar, o = this.from; o.k = Math.min(1, o.k + dt / .42); const q = ease(o.k), was = this.yawAt; this.x = lerp(o.x, b.x, q); this.z = lerp(o.z, b.z, q); this.yawAt = b.yaw - Math.PI; const off = around(this.yaw - this.yawAt); if (o.k < 1) this.yaw = this.yawAt + off * Math.exp(-7 * dt); else { this.yaw += around(this.yawAt - was); this.yaw = this.yawAt + clamp(around(this.yaw - this.yawAt), -this.yawRange, this.yawRange); } this.speed = 0; this.steps = 0; this.vx = this.vz = 0;
    } else { const [x, z] = this.map.walk(this.x, this.z, this.x + this.vx * dt, this.z + this.vz * dt, .3, this.low > .5), went = Math.hypot(x - this.x, z - this.z); this.x = x; this.z = z; this.speed = went / dt; const was = Math.floor(this.bob); this.bob += went / (this.pace ? .98 : this.speed > 3 ? 1.18 : .74); this.steps = Math.floor(this.bob) - was; }
    if (this.bar) this.high = this.bar.eye ?? HANG.eye; this.up += ((this.bar && !this.bar.bed ? 1 : 0) - this.up) * (1 - Math.exp(-(this.bar ? 7 : 11) * dt)); this.running = this.speed > 3; this.sway += (Math.min(1, this.speed / 2) - this.sway) * (1 - Math.exp(-9 * dt)); this.jolt *= Math.exp(-5 * dt); this.shake *= Math.exp(-2.2 * dt);
    // How much of her there is to see: 0 a scarecrow, 1 walking, 2 running
    const spin = this.turned / dt; this.turned = 0; this.moves = this.still ? (this.settled < .7 ? .6 : 0) : this.speed > .12 ? (this.running ? 2 : this.low > .5 ? .5 : 1) : this.rock > .12 ? 1 : spin > 1.4 ? .5 : 0;
  }
  // The camera last, after the story has had its say
  frame(time) {
    const c = this.camera; if (this.cine) { c.position.copy(this.cine.pos); if (this.cine.look) c.lookAt(this.cine.look); if (this.cine.quat) c.quaternion.copy(this.cine.quat); if (this.cine.roll) c.rotateZ(this.cine.roll); c.updateMatrixWorld(); return; }
    const dt = clamp(time - (this.was ?? time), 0, .05), near = (v, to, r) => v + (to - v) * (1 - Math.exp(-r * dt)), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), t = this.was = time, w = this.sway, j = this.shake, h = this.held, hung = this.up, n = (a, p) => Math.sin(t * a + p) * Math.sin(t * a * .73 + p * 2), last = h * clamp(1 - this.air * 2.6, 0, 1); // the last of her air shakes her
    // Her head is lowest just after a foot has landed and highest in the middle of the step, over the foot that carries her. When she runs it goes further, and it hits harder
    const g = this.gait = near(this.gait ?? 0, this.running ? 1 : 0, 6), p = this.bob - Math.floor(this.bob), b = this.bob * Math.PI, big = this.pace ? 2 : 1, dip = w * big * (lerp(.021, .050, g) * (.5 + .5 * Math.cos((p - .1) * Math.PI * 2)) + lerp(.004, .016, g) * p / .07 * Math.exp(1 - p / .07)), side = -Math.sin(b) * w * big * lerp(.016, .026, g);
    // Out of breath her whole chest goes up and down. She leans into where she goes and into a turn
    const puff = 1 - this.wind; this.lungs = (this.lungs ?? 0) + dt * lerp(1.3, 4.6, puff); const breath = lerp(lerp(.006, .015, puff), .0014, h) * Math.sin(this.lungs), turn = around(this.yaw - (this.yaw0 ?? this.yaw)) / Math.max(dt, .004); this.yaw0 = this.yaw; this.lean = near(this.lean ?? 0, clamp(-(this.vx * cos - this.vz * sin) * .008 + turn * .0045 * w, -.032, .032), 6);
    // Her eyes sit in front of her neck and above it: looking down takes them forward and down, looking up takes them back
    this.neck = near(this.neck ?? 1, this.legs && !this.tied && !this.bar ? 1 : 0, 5); const a = this.pitch * .6, ahead = this.neck * (.10 * Math.cos(a) - .16 * Math.sin(a) - .10) - .1 * hung, up = this.neck * (.10 * Math.sin(a) + .16 * Math.cos(a) - .16);
    c.position.set(this.x + this.offset.x + cos * side - sin * ahead + Math.sin(t * .83) * .012 * hung, this.eye - .6 * this.low - .5 * this.flat + (this.high - EYE) * hung + this.offset.y - dip + breath + up - this.jolt * .1, this.z + this.offset.z - sin * side - cos * ahead);
    // What she looks at stays where it is while her head goes up and down
    c.rotation.set(this.pitch + dip * .15 - g * w * .012 + .004 * Math.sin(t * .9) * (1 - h * .7) + breath * .35 + n(37, 1) * (j * .06 + last * .004) - this.jolt * .05, this.yaw + side * .15 + .004 * Math.sin(t * .61) * (1 - h * .7) + n(31, 2) * (j * .06 + last * .004), this.roll + this.lean + Math.sin(t * 8.6) * this.rock * .045 + side * .28 + n(29, 3) * j * .07 + Math.sin(t * .83 + .6) * .009 * hung, 'YXZ'); c.updateMatrixWorld();
  }
}
