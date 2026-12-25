// The maize field in numbers: where things stand, how high it grows, when the wind blows and what he does in it. No graphics. Tested in tests/corn.test.mjs.
import { makeMap } from './map.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), around = a => Math.atan2(Math.sin(a), Math.cos(a));
/** She stands south of the gate, the van behind her with its nose to the north. The fence lies on the ground at GAP. POST: the scarecrow with the key, in a trampled ring. SECOND: where there was none before, and where the maize gets low. */
export const GATE = [0, 37], VAN = [0, 44.4], GAP = [-4.4, 37], POST = [-21, -6], RING = 3.4, SECOND = [-7.7, 25.6], TRACK = 2.3, HEAD = 2.1; // the last one: metres of a plant whose size is 1
export const TURNED = .36, HAND = [POST[0] + .93 * Math.cos(TURNED), 3.02, POST[1] - .93 * Math.sin(TURNED)]; // how the scarecrow stands, and the hand of straw the key hangs from
export const SPOT = { key: [HAND[0], 1.95, HAND[2]], /* over the maize, before the sky */ lock: [1.86, 1.02, 37.12], door: [-1.25, 1.2, 43] };
export const START = [[-.2, 39.7, 0], [-13.2, 13.4, .42], [-20.2, -2.4, .3], [-20.4, -3.2, Math.PI], [1.2, 38.3, -.3], [0, 44.4, 0]];
export const map = makeMap({ ROOM: { lane: { x0: -6.6, x1: 2.4, z0: 37.2, z1: 49 }, field: { x0: -46, x1: -2.5, z0: -32, z1: 36.7 } }, DOOR: { gap: { x0: -5.3, x1: -3.55, z0: 36.7, z1: 37.2, along: 'z' } } /* the poles beside it lean in */, open: { gap: true }, BOXES: { van: [VAN[0], VAN[1], 2.1, 5.2, 2.2] }, POSTS: [{ x: POST[0], z: POST[1] }] });
map.node('in', GAP[0] + .8, 38.2); map.node('through', GAP[0], 35.8); map.way('in', 'through'); { let was = 'through'; for (const [k, x, z] of [['a', -8, 24], ['b', -13, 11], ['c', -18.5, -1]]) { map.node(k, x, z); map.way(was, k); was = k; } } // without walls: only so that nobody is further than 16 m from one

/** How high it grows, 1 = 2.1 m. To her chin by the fence, over her head from the middle on, and lower again behind the scarecrow. */
export const tall = (x, z) => .70 + .36 * ease(clamp((23 - z) / 11)) - .22 * ease(clamp((-14 - z) / 12));
export const inCorn = (x, z) => z < 36.3 && Math.abs(x) > TRACK + .5 && Math.hypot(x - POST[0], z - POST[1]) > RING && Math.hypot(x - GAP[0], z - GAP[1]) > 1.7;
/** Every plant. Rows run north to south, .82 m apart, with a farmer's straight line and a plant's own mind. Far from her way half of them do. */
export function plants(roll) {
  const out = []; for (let x = -74; x < 62; x += .82) for (let z = -80; z < 36.4; z += .5) {
    const px = x + (roll() - .5) * .2, pz = z + (roll() - .5) * .3, turn = roll() * 6.283, size = .93 + roll() * .15, lean = (roll() - .5) * .15, kind = roll() * 3 | 0, gone = roll();
    if (inCorn(px, pz) && gone > (px < -46 || px > 14 || pz < -36 ? .45 : .05)) out.push({ x: px, z: pz, turn, tall: tall(px, pz) * size, lean, kind });
  } return out;
}

/** The wind. It crosses the field like a wave: whoever stands further up the wind feels every change sooner, so she sees the calm come. */
export class Wind {
  constructor() { this.a = this.b = 1; this.t = 99; this.x = this.z = 0; this.way = [.36, .93]; this.pace = 19; }
  /** It changes to k, 0 nothing, 1 a gust, and that reaches x, z in s seconds. */
  turns(k, x, z, s = 2.2) { Object.assign(this, { a: this.level(), b: k, t: -s, x, z }); }
  level() { return this.t > .8 ? this.b : this.a; }
  at(x, z) { const late = ((x - this.x) * this.way[0] + (z - this.z) * this.way[1]) / this.pace; return this.a + (this.b - this.a) * ease(clamp((this.t - late + .5) / .9)); }
  step(dt) { this.t += dt; }
}

/** Him, somewhere under the leaves. In the wind everything moves and he sees nobody. When it is gone he waits, then he goes on, and whoever moves now has him before her face. Whoever freezes in time gets looked at. */
export const RUSH = 7.4, NEAR = 1.1, HEARS = .5;
/** How long she may let go under his eyes, in seconds. Every time he has killed her here it is a little more. */
export const slip = deaths => .28 + .09 * Math.min(4, deaths);
export class Prowler {
  constructor(x = 0, z = 0) { this.put(x, z); }
  /** pass: how close he goes by when nobody has moved. before: instead of that he comes up to her face, so near, and then turns off. way: another way than that, given beforehand, [x, z, how long he stands there and looks round]. pace: metres a second. comes: he goes straight to her, whatever she does. grace: seconds without wind before anything counts. looks: how long he studies her. slip: see there */
  put(x, z) { return Object.assign(this, { x, z, yaw: 0, v: 0, state: 'roams', t: 0, hush: 0, heard: 0, froze: 0, slack: 0, calm: false, goal: null, mark: [x, z], way: [], pass: 2.4, pace: 2, rests: 0, comes: false, before: 0, grace: 1, looks: 2.8, slip: slip(0), events: [] }); }
  be(state) { this.state = state; this.t = 0; this.events.push(state); }
  /** The wind must not come back while he is at it. */
  get busy() { return this.state === 'rush' || this.state === 'rounds' || this.state === 'rises' || this.state === 'looks' || this.state === 'sinks' || this.state === 'steals'; }
  to([x, z], v, dt, stop = 0) { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz), want = d > stop ? v : 0; this.v += clamp(want - this.v, -16 * dt, 14 * dt); if (d > stop) { const k = Math.min(d - stop, this.v * dt), off = around(Math.atan2(dx, dz) - this.yaw); this.x += dx / d * k; this.z += dz / d * k; this.yaw += clamp(off, -7 * dt, 7 * dt); } return d <= stop + .02; }
  step(dt, me, calm) {
    const seen = this.events; seen.length = 0; const d = Math.hypot(me.x - this.x, me.z - this.z); this.t += dt; this.froze = me.still ? this.froze + dt : 0; if (me.moves) this.mark = [me.x, me.z];
    if (calm !== this.calm) { this.calm = calm; this.hush = this.heard = 0; if (calm && this.state === 'roams') this.be('waits'); else if (!calm && !this.busy) this.be('roams'); } if (calm) this.hush += dt;
    const free = this.state === 'waits' || this.state === 'walks' || this.state === 'steals';
    if (calm && free && this.hush > this.grace) { this.heard = me.gasp ? 9 : Math.max(0, this.heard + dt * (me.still ? -.5 : me.moves > .4 ? me.moves : d < 4.5 ? .5 : -.5)); if (this.heard > HEARS) { this.mark = [me.x, me.z]; this.be('rush'); } }
    if (this.state === 'roams') { if (!this.goal || this.to(this.goal, 3.6, dt, .3)) this.v *= Math.exp(-6 * dt); }
    else if (this.state === 'waits') { this.v *= Math.exp(-9 * dt); if (calm && this.t > 1.3 && !this.done) { if (this.comes) this.be('steals'); else { if (!this.way.length && this.before) { const s = Math.sin(me.yaw), c = Math.cos(me.yaw), b = this.before, q = (this.x - me.x) * c - (this.z - me.z) * s > 0 ? -1 : 1; this.way = [[me.x + s * b, me.z + c * b, 2.4], [me.x + s * b * .8 + c * q * 3, me.z + c * b * .8 - s * q * 3]]; }
      if (!this.way.length) { // past her, and a little beyond
      const a = Math.atan2(me.x - this.x, me.z - this.z), s = Math.sin(a), c = Math.cos(a), o = this.pass; this.way = [[me.x + c * o, me.z - s * o], [me.x + c * o * .8 + s * 2.5, me.z - s * o * .8 + c * 2.5]]; } this.be('walks'); } } }
    else if (this.state === 'walks') { // a few steps, and he listens. Right beside her he takes his time
      const goes = (this.rests -= dt) <= 0 && (this.pace > 3 || this.t % 2.3 < 1.55); if (!this.way.length) { this.done = true; this.be('waits'); } else if (goes) { if (this.to(this.way[0], this.pace, dt, .1)) { const [,, rest] = this.way.shift(); if (rest) { this.rests = rest; this.events.push('listens'); } else if (this.way.length && d < 3.4) { this.rests = 1.3; this.events.push('near'); } } } else this.v *= Math.exp(-14 * dt); }
    else if (this.state === 'steals') { if (this.t % 1.9 < 1.3) { if (this.to([me.x, me.z], 1.7, dt, NEAR)) this.be('rounds'); } else this.v *= Math.exp(-14 * dt); }
    else if (this.state === 'rush') { if (this.to(this.mark, RUSH, dt, NEAR)) this.be(this.froze > .2 ? 'rounds' : 'catch'); }
    else if (this.state === 'rounds') { // under the leaves round her, until he is where she looks
      const a = Math.atan2(this.x - me.x, this.z - me.z), off = around((me.yaw ?? a) - a), k = clamp(off, -2.7 * dt, 2.7 * dt), r = Math.max(NEAR, d - dt); this.v = Math.abs(off) > .06 ? 2.4 : 0; this.x = me.x + Math.sin(a + k) * r; this.z = me.z + Math.cos(a + k) * r; this.yaw = a + k + Math.PI; this.slack = me.still ? 0 : this.slack + dt; if (me.gasp || this.slack > .3) this.be('catch'); else if (Math.abs(off) < .06) this.be('rises');
    }
    else if (this.state === 'rises' || this.state === 'looks') {
      this.v = 0; this.yaw += clamp(around(Math.atan2(me.x - this.x, me.z - this.z) - this.yaw), -5 * dt, 5 * dt); this.slack = me.still ? 0 : this.slack + dt; if (me.gasp || this.slack > this.slip) this.be('catch'); else if (this.state === 'rises' && this.t > .9) this.be('looks'); else if (this.state === 'looks' && this.t > this.looks) this.be('sinks');
    } else if (this.state === 'sinks') { if (this.t > .8) { const a = Math.atan2(this.x - me.x, this.z - me.z) + .5; this.goal = [me.x + Math.sin(a) * 11, me.z + Math.cos(a) * 11]; this.comes = false; this.done = true; this.be(calm ? 'waits' : 'roams'); } }
    if (!calm) this.done = false; return seen;
  }
}
