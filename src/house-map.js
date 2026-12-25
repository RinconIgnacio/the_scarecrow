// The farmhouse in numbers: where things stand, how the old television dies, what he looks at. No graphics. Tested in tests/house.test.mjs.
import { makeMap } from './map.js';

const { atan2, cos, hypot, sin } = Math;
/** Metres. The outside of the front door is the middle of the world: x east, the yard +z, the house −z. Floor, porch and path lie on one level. */
export const WALL = .16, HIGH = 2.55, DOOR = { x0: -.48, x1: .48, high: 2.06 }; // hinged on the right as she sees it, opens inwards
export const HALL = { x0: -1, x1: 1.1, z0: -4.2, z1: -WALL }, ROOM = { x0: -7.24, x1: -1.12, z0: -7.54, z1: -WALL }, PASS = { x0: -1.12, x1: -1, z0: -2.95, z1: -2, high: 2 }; // PASS: from the hall into the living room, no door in it, and he has to duck
export const WINDOW = { x0: -3.3, x1: -1.4, y0: .85, y1: 2.15 }, PANE = { x0: 2.2, x1: 3, y0: 1, y1: 2 }; // the big one he used to stand at, and a small dark one that belongs to no room
export const PORCH = { x0: -7.4, x1: 4, z1: 2.4, high: 2.5, posts: [-7.2, -4.2, -1.5, 1.5, 3.8] }, CHIME = [.66, 2.12, 1.3], SWING = [2.75, 1.05]; // the posts stand at z 2.3
export const VAN = [0, 17.3], LAMP = [.6, .8, 14.6]; // nose to the house. The lamp that throws her shadow on the door
/** The old set on its stand, the new one in its box on the floor, turned a little to the room. screen: the middle of the glass */
export const OLD = { at: [-4.55, -7.05], yaw: 0, screen: [-4.55, .88, -6.78], w: .46, h: .345 }, NEW = { at: [-6, -6.45], yaw: .33, screen: [-5.92, .33, -6.21], w: .42, h: .315 };
export const CHAIR = [-3.95, -3.2], CROWN = [-3.95, 1.17, -3.22], RINGED = [-4.29, .665, -3.56]; // it faces the set (−z). CROWN: the top of his grey hair. RINGED: his left hand, which cannot keep still
export const HE = [-4.5, -5.6], KNEEL = [-5.4, -5.35], BEHIND = [-3.78, -2.36], LEAVES = [-2.35, -.62]; // where he squats, where she kneels, where he bends over the chair from, and the window he goes out through
export const HANGS = [-1.128, 1.56, -5.25]; // the photograph of 1928, over his sideboard
export const SPOT = { knock: [0, 1.15, -.1], plug: [-5.95, .5, -6.3], socket: [-5.2, .06, -5.95], door: [-1.25, 1.2, 15.9] }; // socket: the end of a lead on the floor, beside his knee
export const START = [[.22, 13, .02], [0, .84, 0], [-2.8, -4.75, 1.3], [...KNEEL, .14], [...KNEEL, -2.5]];
const FAR = [99, 99, 1, 1, 1];
export const map = makeMap({
  near: 1,
  ROOM: { yard: { x0: -9, x1: 7, z0: 2.5, z1: 19 }, porch: { x0: PORCH.x0 + .1, x1: PORCH.x1 - .1, z0: .08, z1: 2.3 }, hall: HALL, room: ROOM },
  DOOR: { steps: { x0: -1.3, x1: 1.3, z0: 2.3, z1: 2.5, along: 'z' }, front: { x0: DOOR.x0, x1: DOOR.x1, z0: -WALL, z1: .08, along: 'z' }, pass: { x0: PASS.x0, x1: PASS.x1, z0: PASS.z0, z1: PASS.z1, along: 'x' } }, open: { steps: true, front: false, pass: true },
  BOXES: { van: [...VAN, 2.1, 5.2, 2.2], leaf: [.52, -.62, .07, .92, 2.1], chair: [CHAIR[0], CHAIR[1] - .2, .86, 1.3, 1.15], stand: [OLD.at[0], OLD.at[1], 1.2, .62, 1.12], set: [...NEW.at, .62, .58, .55], dead: [-6.83, -4.9, .72, 1.3, 1.2], sofa: [-6.7, -1.95, .98, 1.9, .85], board: [-1.4, -5.15, .5, 2, .95], phone: [.87, -3.1, .4, .8, .78], swing: [SWING[0], SWING[1], 1.5, .6, 1], tipped: [-5.42, 1.02, .9, .6, .7], lampstand: [-6.92, -.58, .43, .43, 1.67], plates: [-4.62, -3.41, .42, .86, .2], cups: [-4.7, -1.75, .9, .72, .2], pot: [-5.42, -2.65, .3, .3, .25], he: [...FAR], sill: [...FAR] },
});
for (const [k, x, z] of [['yard', 0, 6], ['path', 0, 3], ['door', 0, .6], ['hall', -.2, -2.45], ['pass', -1.75, -2.6], ['corner', -2.7, -4.5], ['gap', -3.6, -4.58], ['behind', -5.3, -4.62], ['plug', ...KNEEL]]) map.node(k, x, z);
{ const k = Object.keys(map.NODE); for (let i = 1; i < k.length; i++) map.way(k[i - 1], k[i]); map.way('corner', 'behind'); }
/** He takes room when he sits there. */
export const sits = on => { map.BOXES.he = on ? [...HE, 1.05, .8, 1.6] : [...FAR]; }; // higher than 1.5: the red cross leads round him and not through him
/** While he comes in she cannot stand in the doorway. */
export const enters = on => { map.BOXES.sill = on ? [-1.45, -2.48, .9, 1.3, .1] : [...FAR]; };

/** The tennis on it, seen from the side: the net in the middle, one player left, one right. It never ends. Lengths in half courts: x −1..1, up +y. */
export const FLIGHT = 1.18, LANDS = .7, NET = .17, HITS = .33, REACH = .84;
export class Match {
  constructor() { this.t = 0; this.side = -1; this.n = 0; this.x = -REACH; this.y = HITS; } // side: who hit it last
  /** Gives 'hit' and 'bounce', in the moment they are heard. */
  get k() { return this.t / FLIGHT; } // how far on its way, 0..1
  step(dt) {
    const was = this.t / FLIGHT; this.t += dt; let e = null; if (was < LANDS && this.t / FLIGHT >= LANDS) e = 'bounce'; if (this.t >= FLIGHT) { this.t -= FLIGHT; this.side = -this.side; this.n++; e = 'hit'; }
    const k = this.t / FLIGHT, u = k < LANDS ? k / LANDS : (k - LANDS) / (1 - LANDS); this.x = this.side * REACH * (1 - 2 * k); this.y = k < LANDS ? HITS * (1 - u) + 4 * .36 * u * (1 - u) : HITS * u + 4 * .06 * u * (1 - u); return e;
  }
}

/** The old set. It flickers, then the picture falls into a line and is gone for a while. */
export const WARN = .85, TIRES = 13;
export class Tube {
  constructor() { this.put(); }
  put() { return Object.assign(this, { warn: 0, dark: 0, next: 0, idle: 0, tired: true }); } // tired: it also goes out by itself when nothing has happened for TIRES seconds
  get on() { return this.dark <= 0; }
  /** The picture goes for s seconds. */
  dies(s) { if (this.on && !this.warn) { this.warn = WARN; this.next = s; } return this; }
  /** Gives 'flickers', 'dark' and 'light'. */
  step(dt) {
    if (this.dark > 0) { this.dark -= dt; if (this.dark <= 0) { this.dark = this.idle = 0; return 'light'; } return null; }
    if (this.warn > 0) { const first = this.warn === WARN; this.warn -= dt; if (this.warn <= 0) { this.warn = 0; this.dark = this.next; return 'dark'; } return first ? 'flickers' : null; }
    if ((this.idle += dt) > TIRES && this.tired) { this.idle = 0; this.dies(2.4); } return null;
  }
}

/** Him before the set. While the ball flies he sees nothing else. When it is gone he stops, and then he looks round the room. */
export const STOPS = .55, slip = deaths => .34 + .1 * Math.min(4, deaths);
export class Guest {
  constructor() { this.put(0); }
  put(deaths) { return Object.assign(this, { state: 'ball', t: 0, slack: 0, slip: slip(deaths) }); }
  /** Gives 'stops', 'looks', 'back' and 'catch'. me: { still, moves, gasp } */
  step(dt, on, me) {
    this.t += dt; const be = s => { this.state = s; this.t = 0; return s; };
    if (on) { this.slack = 0; if (this.state !== 'ball') { this.state = 'ball'; this.t = 0; return 'back'; } return null; }
    if (this.state === 'ball') return be('stops'); if (this.state === 'stops') return this.t > STOPS ? be('looks') : null;
    this.slack = me.still ? 0 : this.slack + dt; return me.gasp || this.slack > this.slip ? be('catch') : null;
  }
}

/** Where the old set gives up as she goes, in this order: beside the chair, between his back and the old man's knees. The last one comes when the box stands on the floor. [when, seconds] */
export const DROPS = [[x => x < -3.15, 3.2], [x => x < -4.45, 3.6], [() => false, 6.4]];
/** His way in, from the porch to the set, and round whoever stands in it. Points close together. */
export const WAY_IN = [[0, .7], [-.05, -1.3], [-.3, -2.35], [-1.06, -2.48], [-2.1, -3.05], [-3, -4.3], [-3.7, -5], HE];
export function round(way, x, z, r = .74) {
  const out = []; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], n = Math.ceil(hypot(bx - ax, bz - az) / .12); for (let j = i > 1 ? 1 : 0; j <= n; j++) out.push([ax + (bx - ax) * j / n, az + (bz - az) * j / n]); }
  const side = p => { const dx = p[0] - x, dz = p[1] - z, d = hypot(dx, dz); return [dx, dz, d]; }; let s = 0, near = 9; out.forEach((p, i) => { const [dx, dz, d] = side(p), q = out[Math.min(out.length - 1, i + 1)], o = out[Math.max(0, i - 1)]; if (d < near) { near = d; s = Math.sign((q[0] - o[0]) * dz - (q[1] - o[1]) * dx) || 1; } });
  return out.map((p, i) => { const [dx, dz, d] = side(p); if (d >= r) return p; const q = out[Math.min(out.length - 1, i + 1)], o = out[Math.max(0, i - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = -(q[1] - o[1]) / l * s, nz = (q[0] - o[0]) / l * s; /* out to one side, never through her */ const a = dx * nx + dz * nz, want = Math.sqrt(Math.max(0, r * r - (d * d - a * a))); return [p[0] + nx * (want - a), p[1] + nz * (want - a)]; });
}
/** The ring rolls from the chair all the way round her and lies down before her knee. k 0..1 */
export function rolls(k, x = KNEEL[0], z = KNEEL[1]) { const a = atan2(RINGED[0] - x, RINGED[2] - z), e = 1 - (1 - k) ** 1.7, r = .4 + 2 * Math.exp(-6.5 * e), t = a - e * 6.5; return [x + sin(t) * r, z + cos(t) * r]; }
