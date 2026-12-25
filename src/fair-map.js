// The fair in numbers: the square, the steps, the camera, who stands where, and the merry-go-round one can crawl under. No graphics. Tested in tests/fair.test.mjs.
import { makeMap } from './map.js';

const { PI, atan2, cos, hypot, max, min, sin } = Math, around_ = a => atan2(sin(a), cos(a)), clamp = (v, a, b) => min(b, max(a, v));
/** Metres. The middle of the square is the middle of the world: x east, z south, y up. Everything stands on one level. She is ten: her eyes are EYE above the ground, her brother's SMALL. */
export const EYE = 1.18, SMALL = .97;
export const SQUARE = { x0: -12.6, x1: 12.6, z0: -10.9, z1: 18.4, high: 6 }; // house fronts all round. The one in the south, at z1, is the wall the giant shadows fall on
export const STEPS = { x0: -3.1, x1: 3.1, deep: .7, rows: [[-7.3, 0], [-8, .35], [-8.7, .7], [-9.4, 1.05]] }; // the middle of each row and how high it lies. The first one stands on the ground
export const CANVAS = { x0: -3.9, x1: 3.9, z: -10.2, high: 4.1 }; // the painted maize field behind them, between two poles
export const LENS = [0, 1.14, -4.75], GLASS = .105, SHOES = [0, 0, -3.62], PAN = [.95, 2.15, -4.3]; // the lens looks north. GLASS: its radius. SHOES: where the man under the cloth stands. PAN: the powder that flashes
/** The one lamp with a shadow is three lamps, one after another. */
export const MAST = [-1.8, 6.4, 1], WORK = [-2.5, 2.6, -4.1], FALLEN = [-1.9, .32, -3.3]; // on the mast in the middle of the square; on its stand beside the camera; the same one, lying on the ground
/** Ten strings of bulbs, from the top of the mast to these hooks. */
export const HOOKS = [[-3.9, 4.3, -10.2], [3.9, 4.3, -10.2], [12.6, 4.6, -6], [12.6, 4.6, 2], [12.6, 4.6, 10], [5, 4.9, 18.4], [-5, 4.9, 18.4], [-12.6, 4.6, 10], [-12.6, 4.6, 2], [-12.6, 4.6, -6]], SAG = .8;
/** Five scarecrows in a row, looking west. The one in the middle nobody made. */
export const ROW = [[5.7, -4.4], [5.7, -3.1], [5.7, -1.6], [5.7, -.1], [5.7, 1.2]], FIRST = 2, WEST = -PI / 2;
export const STALLS = { masks: [-8.4, -1.2, 1.4, 2.8, 2.4], toys: [-8.6, 5.2, 1.4, 2.6, 2.4], food: [8.7, 6, 1.5, 2.8, 2.4] };
/** The merry-go-round. She can crawl under its floor: `gap` high under the beams, boards all round with a finger's breadth between them, and one that is loose, in the north. */
export const ROUND = { x: 0, z: 12.5, r: 4.1, floor: .98, gap: .82, hub: .42, high: 4.6 }, LOOSE = [-.95, 8.45], ORGAN = [3.6, 8.1];

/** Everybody at the fair wears a mask. photo: on the steps, x, row and yaw. frozen: in the square, x, z and yaw. The first is their mother. */
export const PEOPLE = [
  { id: 'mother', photo: [-.13, 1, 0], frozen: null },
  { id: 'lantern', photo: [-2.05, 1, .06], frozen: [-2.2, -1.5, 2.3] }, // holds a lantern up, as far as his arm goes
  { id: 'he', photo: [1.05, 1, -.05], frozen: [2.75, -.45, 1.35] }, // two who were dancing
  { id: 'she', photo: [2.1, 1, -.1], frozen: [3.25, -.33, -1.8] },
  { id: 'guitar', photo: [-2.3, 2, .1], frozen: [-4.4, 1.5, 1.2] },
  { id: 'basket', photo: [-1.2, 2, .02], frozen: [1.75, 2.7, 3] }, // one hand before the mouth of her mask
  { id: 'jaguar', photo: [.1, 2, 0], frozen: [-1.15, 4.7, .5] }, // cannot keep still: his lantern rattles
  { id: 'cane', photo: [1.25, 2, -.04], frozen: [2.6, 5.9, -2.6] },
  { id: 'crouch', photo: [2.35, 2, -.1], frozen: [-3.6, 6.5, .9] }, // arms over his head
  { id: 'cup', photo: [-2.25, 3, .1], frozen: [5.2, 4, -1.9] }, // was about to drink
  { id: 'seller', photo: [-1.15, 3, .04], frozen: [-6, 4.4, 1.7] }, // a pole full of tin pinwheels, and they turn
  { id: 'candle', photo: [1.15, 3, -.04], frozen: [1.05, -2.6, -.4] }, // in the middle of a step
  { id: 'hat', photo: [2.25, 3, -.1], frozen: [6.6, 8.6, -2] },
];
/** On the steps: she, her brother at her left hand, and he, in the middle of the last row, with his arms over his neighbours' shoulders. */
export const SHE = [0, -7.3], BROTHER = [.43, -7.26], HE = [0, -9.4], TOP = 1.05;
export const START = [[-2.7, 7.3, PI * .94], [...SHE, PI], [...SHE, PI], [-.45, 11.1, .12], [-.95, 7.75, .08]];
/** The pinwheel stays behind in the dust, just inside the loose board. */
/** Two who dance: where they turn, until they waltz past between her and him. */
export const DANCE = [1.9, 3.75];
export const LOST = [-.82, .05, 8.8], PLAYS = [-.28, 9.15], DEAL = [-1.32, 5.75]; // PLAYS: where her brother kneels to get it. DEAL: where he squats with the boy, before the lamp
export const SPOT = { hand: [-3.15, .85, 7.05], steps: [0, .9, -7.3], board: [LOOSE[0], .5, LOOSE[1]], far: [1.35, .4, 15], pull: [LOST[0], .3, LOST[2]], deal: [DEAL[0], 1.2, DEAL[1]] };
const FAR = [99, 99, 1, 1, 1], around = 9.1; // how far round the merry-go-round he can go
export const map = makeMap({
  near: 1,
  ROOM: { square: { x0: -9.6, x1: 9.6, z0: -7.75, z1: 8.4 }, west: { x0: -around, x1: -4.3, z0: 8.1, z1: 17.6 }, east: { x0: 4.3, x1: around, z0: 8.1, z1: 17.6 }, south: { x0: -around, x1: around, z0: 16.8, z1: 17.9 }, under: { x0: -3.3, x1: 3.3, z0: 9.1, z1: 15.7 } },
  DOOR: { board: { x0: LOOSE[0] - .45, x1: LOOSE[0] + .45, z0: 8.4, z1: 9.1, along: 'z' } }, open: { board: false },
  extra: [{ x0: -around, x1: -4.3, z0: 7.4, z1: 9.4 }, { x0: 4.3, x1: around, z0: 7.4, z1: 9.4 }, { x0: -around, x1: -4.3, z0: 16, z1: 17.9 }, { x0: 4.3, x1: around, z0: 16, z1: 17.9 }],
  BOXES: { camera: [0, -4.25, .62, 1.5, 1.5], work: [WORK[0], WORK[1 + 1], .5, .5, 2.7], mast: [MAST[0], MAST[2], .4, .4, 6], ...STALLS, organ: [...ORGAN, .7, 1, 1.4], hub: [ROUND.x, ROUND.z, 2 * ROUND.hub, 2 * ROUND.hub, .9], he: [...FAR] },
  POSTS: ROW.map(([x, z]) => ({ x, z })),
});
for (const [k, x, z] of [['start', -1.4, 7.4], ['south', .4, 4.6], ['middle', .2, 1.2], ['past', 1.6, -3.9], ['pastw', -1.3, -4.6], ['steps', 0, -6.6], ['nw', -5.2, 8.3], ['sw', -5.2, 17], ['se', 5.2, 17], ['ne', 5.2, 8.3]]) map.node(k, x, z);
{ const k = Object.keys(map.NODE); for (let i = 1; i < k.length; i++) if (k[i] !== 'pastw' && k[i] !== 'steps' && k[i] !== 'nw') map.way(k[i - 1], k[i]); for (const [a, b] of [['past', 'steps'], ['pastw', 'steps'], ['pastw', 'middle'], ['start', 'nw'], ['south', 'ne'], ['nw', 'ne']]) map.way(a, b); }
/** Where everybody stands: 0 nobody, 1 at the stalls, 2 on the steps, 3 frozen in the square. The posts of the scarecrows stay. */
export const stands = how => { map.POSTS.length = ROW.length; if (how === 3) for (const p of PEOPLE) if (p.frozen) map.POSTS.push({ x: p.frozen[0], z: p.frozen[1], id: p.id }); };
/** Yaw for somebody at x, z who looks at tx, tz. 0 looks south. */
export const facing = (x, z, tx, tz) => atan2(tx - x, tz - z);
/** The nearest point outside the boards from where he can look in at her. */
export const round = (x, z, out = .75) => { const dx = x - ROUND.x, dz = z - ROUND.z, d = hypot(dx, dz) || 1, r = ROUND.r + out; return [ROUND.x + dx / d * r, ROUND.z + dz / d * r]; };

// ---------- among everybody who holds still -----------------------------------------------------------------------------------------------------
/** Whose mask he lifts, one after another. The last one cannot bear it. */
export const ORDER = ['lantern', 'guitar', 'seller', 'he', 'basket', 'cane', 'jaguar']; // the first one stands in the light, right before her
const ASIDE = { he: [3.02, .52] }; // two who were dancing: he bends over both, face to face with whoever comes from the camera
/** Where he stands for it, and which way: [x, z, yaw]. */
export const stop = id => { const [x, z, yaw] = PEOPLE.find(p => p.id === id).frozen, [a, b] = ASIDE[id] ?? [x + sin(yaw) * .85, z + cos(yaw) * .85]; return [a, b, facing(a, b, x, z)]; };
/** How far he has to turn off his way so as not to walk through whoever stands in it. */
const aside = (x, z, a, b) => { const d = hypot(a - x, b - z) || 1, s = (a - x) / d, c = (b - z) / d; let off = 0; for (const { frozen: p } of PEOPLE) { if (!p) continue; const u = p[0] - x, w = p[1] - z, along = u * s + w * c, side = u * c - w * s, wide = .72 - Math.abs(side); if (along > -.2 && along < min(d, 1.8) && wide > 0) off += (side > 0 ? -1 : 1) * wide / max(.35, along); } return clamp(off, -1.3, 1.3); };
const turns = (o, to, dt) => { const off = around_(to - o.yaw); o.yaw += clamp(off, -2.8 * dt, 2.8 * dt); return Math.abs(off); };
/** One step of o = { x, z, yaw, v } along a list of points, round everybody who stands in the way. The points get fewer. True when there are none left. */
export function strides(o, path, pace, dt) {
  if (!path.length) { o.v = 0; return true; } const [a, b] = path[0], d = hypot(a - o.x, b - o.z), end = path.length === 1; if (d < (end ? .06 : .3)) { path.shift(); return !path.length; }
  const off = turns(o, facing(o.x, o.z, a, b) + aside(o.x, o.z, a, b), dt), k = min(d, pace * dt * max(0, cos(off)) * (end ? clamp(d * 2.4, .4, 1) : 1)); o.v = k / dt; o.x += sin(o.yaw) * k; o.z += cos(o.yaw) * k; return false;
}
/** He goes from one to the next and looks who is in there. With his face in somebody's mask he sees nobody. Then his neck cracks, and he looks round. */
export class Judge {
  /** pace: metres a second. lifts, warn, looks: how long. slip: how long she may be late, and half a second more while he walks, because then no neck cracks before it */
  constructor(o = {}) { Object.assign(this, { order: ORDER, i: 0, pace: 1.45, lifts: 3.6, warn: .62, looks: 2.3, slip: .34, state: 'lifts', t: 0, late: 0, path: [], v: 0 }, o); [this.x, this.z, this.yaw] = stop(this.who); }
  get who() { return this.order[this.i]; }
  /** Would he see her now, if she moved? On his way he sees what is before him. */
  sees({ x, z }) { if (this.state !== 'walks') return this.state === 'looks'; const dx = x - this.x, dz = z - this.z, d = hypot(dx, dz) || 1; return d < 1.3 || (dx * sin(this.yaw) + dz * cos(this.yaw)) / d > .34; }
  /** me: { x, z, still, runs }. Returns what has just begun: crack, looks, goes, lifts, seen, or done after the last one. */
  step(dt, me) {
    if (this.state === 'seen' || this.state === 'done') return null; this.t += dt; this.late = me.still || !this.sees(me) ? 0 : this.late + dt; if (this.late > this.slip + (this.state === 'walks' ? .5 : 0)) { this.state = 'seen'; return 'seen'; } const to = (state, event) => { this.state = state; this.t = 0; return event; };
    if (this.state === 'lifts') return this.t > this.lifts || me.runs && this.t > .5 && hypot(me.x - this.x, me.z - this.z) < 7 ? to('cracks', 'crack') : null; // whoever runs is heard
    if (this.state === 'cracks') return this.t > this.warn ? to('looks', 'looks') : null;
    if (this.state === 'looks') { if (this.t < this.looks) return null; if (this.i === this.order.length - 1) return to('done', 'done'); this.i++; const [x, z] = stop(this.who); this.path = map.route(this.x, this.z, x, z); return to('walks', 'goes'); }
    return strides(this, this.path, this.pace, dt) && turns(this, stop(this.who)[2], dt) < .06 ? to('lifts', 'lifts') : null;
  }
}

// ---------- round the merry-go-round --------------------------------------------------------------------------------------------------------------
/** The two gaps an eye fits into, by their angle: north-west and east. */
export const WIDE = [-.75 * PI, .5 * PI];
/** Here two boards have broken off, HIGH above the ground, and he looks in: from the other side of it all first, then right beside her. */
export const HOLES = [.5 * PI, .15 * PI], HIGH = .56;
/** What one sees of him from below are two legs in the light. When they bend, there will be an eye at a gap. */
export class Prowl {
  /** a: his angle round ROUND, 0 is south, PI / 2 east. at: where he looks in, one after the other. From the last he walks on, and is gone */
  constructor(o = {}) { Object.assign(this, { at: HOLES, a: .92 * PI, i: 0, pace: 1.3, first: 1.6, bends: 1, looks: 3, rises: .7, slip: .34, state: 'waits', t: 0, late: 0, v: 0 }, o); this.stand(); }
  stand() { const r = ROUND.r + .75; this.x = ROUND.x + sin(this.a) * r; this.z = ROUND.z + cos(this.a) * r; }
  get sees() { return this.state === 'looks'; }
  /** Returns what has just begun: goes, bends, looks, rises, leaves, seen, gone. */
  step(dt, { still }) {
    if (this.state === 'seen' || this.state === 'gone') return null; this.t += dt; this.late = still || !this.sees ? 0 : this.late + dt; const to = (state, event = state) => { this.state = state; this.t = 0; return event; }; if (this.late > this.slip) return to('seen');
    if (this.state === 'waits') return this.t > this.first ? to('goes') : null; if (this.state === 'bends') return this.t > this.bends ? to('looks') : null; if (this.state === 'looks') return this.t > this.looks ? to('rises') : null;
    if (this.state === 'rises') { if (this.t < this.rises) return null; this.i++; return this.i < this.at.length ? to('goes') : to('goes', 'leaves'); }
    const last = this.i >= this.at.length, end = last ? this.at.at(-1) - .4 * PI : this.at[this.i], off = (this.a - end + 4 * PI) % (2 * PI), k = this.pace / (ROUND.r + .75) * dt; /* always the same way round, by the east, through the light */ this.v = this.pace; if (off <= k) { this.a = end; this.stand(); this.v = 0; return to(last ? 'gone' : 'bends'); } this.a -= k; this.stand(); return null;
  }
}
