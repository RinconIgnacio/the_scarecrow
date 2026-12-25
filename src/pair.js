// Two people hand in hand, and somebody who looks round. No graphics: tested in tests/pair.test.mjs.
/** Whoever is led walks where she walked and does what she does, late seconds after her. */
export class Follower {
  constructor(late = 1, gap = .95) { Object.assign(this, { late, gap }); }
  /** x, z: where he stands. to: where she stands. */
  put(x, z, to) { Object.assign(this, { x, z, yaw: Math.atan2(to.x - x, to.z - z), t: 0, v: 0, s: 0, stiff: false, moves: 0, i: 0 }); this.trail = [[x, z, 0]]; this.log = [[0, false]]; this.end = 0; this.add(to.x, to.z); return this; }
  add(x, z) { const p = this.trail.at(-1), d = Math.hypot(x - p[0], z - p[1]); if (d > .04) { this.end += d; this.trail.push([x, z, this.end]); } }
  /** still: she holds still. Afterwards: x, z, yaw, v, stiff, and moves: how much of him there is to see. */
  step(dt, { x, z, still }) {
    this.t += dt; this.add(x, z); if (this.log.at(-1)[1] !== still) this.log.push([this.t, still]); while (this.log.length > 1 && this.log[1][0] <= this.t - this.late) this.log.shift(); this.stiff = this.log[0][1] && this.log[0][0] <= this.t - this.late;
    const want = this.stiff ? 0 : Math.min(1.45, Math.max(0, (this.end - this.gap - this.s) * 2.4)); this.v += (want - this.v) * (1 - Math.exp(-(this.stiff ? 14 : 6) * dt)); if (this.v < .02) this.v = 0; this.s = Math.min(this.end, this.s + this.v * dt); while (this.i < this.trail.length - 2 && this.trail[this.i + 1][2] < this.s) this.i++;
    const a = this.trail[this.i], b = this.trail[Math.min(this.i + 1, this.trail.length - 1)], k = b[2] > a[2] ? Math.min(1, (this.s - a[2]) / (b[2] - a[2])) : 1; this.x = a[0] + (b[0] - a[0]) * k; this.z = a[1] + (b[1] - a[1]) * k;
    if (!this.stiff) { const off = Math.atan2(x - this.x, z - this.z) - this.yaw; this.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * (1 - Math.exp(-5 * dt)); } this.moves = this.stiff ? 0 : this.v > .12 ? 1 : .4; return this;
  }
}
/** He is busy with something. Then his neck cracks, and warn seconds later he looks round. Whoever moves while he looks has been seen. */
export class Sentry {
  constructor({ first = 2.6, every = [3.6, 5.2], warn = 1.75, looks = 2.1, slip = .22, roll = Math.random } = {}) { Object.assign(this, { every, warn, looks, slip, roll, state: 'busy', left: first, seen: 0, turns: 0 }); }
  /** moves: the most that moves of all of them. Returns what has just begun: crack, look, seen, back. */
  step(dt, moves) {
    if (this.state === 'seen') return null; this.left -= dt; if (this.state === 'look') { this.seen = moves > .3 ? this.seen + dt : Math.max(0, this.seen - dt * .5); if (this.seen > this.slip) { this.state = 'seen'; return 'seen'; } } if (this.left > 0) return null;
    if (this.state === 'busy') { this.state = 'warn'; this.left = this.warn; return 'crack'; } if (this.state === 'warn') { this.state = 'look'; this.left = this.looks; this.seen = 0; this.turns++; return 'look'; } this.state = 'busy'; this.left = this.every[0] + (this.every[1] - this.every[0]) * this.roll(); return 'back';
  }
}
