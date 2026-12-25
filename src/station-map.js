import { makeMap } from './map.js';

// The filling station, in metres. x east, z south, y up. No graphics: the world is built to these numbers, the story walks by them, the tests check them.
export const ROAD = { z0: 22, z1: 28 };
export const LOT = { x0: -12, x1: 36, z0: -36, z1: 21.5 }; // where she can walk, fenced on three sides, open to the road
export const CANOPY = { x0: -7, x1: 7, z0: -4, z1: 4, high: 4.2, posts: [[3, 3], [4.25, -3], [-6.2, 3], [-6.2, -3]] };
export const VAN = [-3, 0]; // nose to the shop (towards −z), 2 m wide, 5 m long. The filler is on its right side
export const PUMP = { x: -.7, z: -1.7, w: .62, d: .46, high: 1.75 }; // its numbers look at the van and at whoever holds the nozzle
export const FILLER = [-1.98, 1.02, 1.1]; // where the nozzle goes in
export const HOOK = [-.36, 1.12, -1.62]; // where the nozzle hangs on the pump
export const SHOP = { x0: -5, x1: 7, z0: -16, z1: -10, high: 3.4, window: { x0: -1, x1: 2, y0: 1.02, y1: 2.12 }, ledge: .98, door: [3, 4], speaker: [-1.34, 1.6, -9.97] };
/** Seven couriers and one empty frame, on the wall left of the window, two rows of four. */
export const FRAMES = Array.from({ length: 8 }, (_, i) => [-4.3 + (i % 4) * .78, 1.92 - (i >> 2) * .52, -9.97]), FAMILY = [-1.47, 2.07, -9.945]; // the couriers, and over her loudspeaker the photograph of 1928
export const WOMAN = [.5, .10, -10.85]; // behind the glass, looking out (+z), on a step, or the bar of the grille lies over her smile
export const DANCER = [5.5, 0, 14], SOCKET = [3, 1.1, 3.16], SIGN = [9.5, 0, 18.5]; // the plug's cable lies in the open from the socket to the dancer
/** Lamps that only see what moves: at, how wide they see on the ground, how high they hang. 0 the pump, 1 window and door, 2 to 5 the empty lorry park. */
export const LAMPS = [{ x: -1.2, z: .2, r: 5.3, y: 4.1 }, { x: 1.4, z: -8.2, r: 3.4, y: 3.3 }, { x: 12, z: -10, r: 3.4, y: 5 }, { x: 18, z: -17, r: 3.4, y: 5 }, { x: 24, z: -24, r: 3.4, y: 5 }, { x: 30, z: -31, r: 3.4, y: 5 }];

// ---------- what the story does here -----------------------------------------------------------------------------------------------
const [vx, vz] = VAN, mid = (a, b) => (a + b) / 2;
/** Where to go and what to touch: [x, height, z]. van: where he throws her down */
export const SPOT = { help: [.5, 1.6, -9.95], lastbox: [-.52, 1.12, -9.86], load: [vx + 1.02, 1.15, vz - 1.2], dancer: SOCKET, nozzle: HOOK, fill: FILLER, hook: HOOK, again: SOCKET, door: [vx - 1.02, 1.15, vz - 1.2], van: [vx, 1, vz] };
const PUMPSIDE = [.35, -.95, -.78]; // the nozzle hangs before her, and she looks out along the lamps
/** Where she stands when a scene begins, and which way she looks: the road, out of the van, at the pump, at the pump, at the socket, behind the wheel. BACK: where she wakes up when he has killed her in it. */
export const START = [[-560, 26.4, -Math.PI / 2], [-4.7, -2.7, -.55], PUMPSIDE, PUMPSIDE, [2.6, 2.3, -2.6], [vx - .42, vz - 1.3, 0]], BACK = { 2: PUMPSIDE, 3: PUMPSIDE };

const FEET = [-1, 1].map(s => [SIGN[0] + s * 1.35 * Math.cos(-1.81), SIGN[2] - s * 1.35 * Math.sin(-1.81)]); // what the sign stands on
/** The place with the van standing at x, z. */
export const lot = ([x, z]) => makeMap({
  ROOM: { lot: { ...LOT, h: 99 } }, POSTS: [...CANOPY.posts, ...LAMPS.slice(2).map(l => [l.x + 1, l.z + 1.1]), [6.55, 3.25], ...FEET].map(([x, z]) => ({ x, z })),
  BOXES: { van: [x, z, 2.1, 5.1, 2.3], pump: [PUMP.x, PUMP.z, .8, .66, PUMP.high], shop: [mid(SHOP.x0, SHOP.x1), mid(SHOP.z0, SHOP.z1), SHOP.x1 - SHOP.x0, SHOP.z1 - SHOP.z0, SHOP.high], sill: [.5, -9.85, 3.3, .36, 1], fan: [DANCER[0], DANCER[2], .8, .8, .7],
    chest: [5.35, -9.6, 1.3, .8, .95], barrel: [6.62, -9.65, .65, .7, .9], tyres: [-4.3, -9.62, 1.4, .75, .6], bench: [-2.45, -9.72, 1.4, .55, .5], crate: [4.42, -9.75, .55, .5, .6] },
});
export const map = lot(VAN);
// Corners to walk round: the van, the pump, the shop. Whichever can see each other are joined
for (const [k, x, z] of [['van0', -4.75, -3.3], ['van1', -4.75, 3.3], ['van2', -1.2, 3.3], ['van3', -1.6, -3.3], ['pump0', -1.15, -.6], ['pump1', .3, -.8], ['pump2', .3, -2.7], ['shop0', -5.7, -9.2], ['shop1', 7.7, -9.2], ['shop2', 7.7, -16.7], ['shop3', -5.7, -16.7], ['roof', 4, 0], ['front', 0, -6], ['road', 0, 8]]) map.node(k, x, z);
const names = Object.keys(map.NODE); names.forEach((a, i) => { for (const b of names.slice(i + 1)) if (map.clear(...map.NODE[a], ...map.NODE[b], 0, .28)) map.way(a, b); });

/** The lamps only see what moves, and they remember it for three seconds. */
export class Sensors {
  constructor() { this.left = LAMPS.map(() => 0); this.told = LAMPS.map(() => null); } // told: the story says so, 0 dark, 1 lit
  lit(i) { return this.told[i] ?? this.left[i] > 0; }
  under(x, z) { return LAMPS.findIndex(l => Math.hypot(x - l.x, z - l.z) < l.r); }
  /** who: [[x, z, how much it moves]]. Gives back what has just clicked: [[lamp, on]] */
  step(dt, who) {
    const was = LAMPS.map((_, i) => !!this.lit(i)), now = this.was ?? was; LAMPS.forEach((l, i) => { this.left[i] = who.some(([x, z, m]) => m > .1 && Math.hypot(x - l.x, z - l.z) < l.r) ? 3 : Math.max(0, this.left[i] - dt); });
    this.was = LAMPS.map((_, i) => !!this.lit(i)); return this.was.flatMap((on, i) => on === now[i] ? [] : [[i, on]]);
  }
}

/** He holds the nozzle until it hangs still. A light behind him makes him look round, and so do running feet. What moves while he looks is his. */
export class Busy {
  constructor(slack = 0) { Object.assign(this, { slack, ears: 1.6, looks: false, heard: 0, off: 0, calm: 0, long: 0 }); } // slack: seconds he gives her more, for every time he has killed her here. ears: how long he does not care about a light
  /** lit: the lamp over her is on. moves, still, gasp: as the player says. d: how far she is. Gives back 'turn', 'back', 'catch' or null */
  step(dt, { lit, moves, still, gasp, d }) {
    if (d < .6 && moves > .1) return 'catch';
    if (!this.looks) { this.heard = Math.max(0, this.heard + (moves > 1.5 && d < 9 ? 3 * dt : lit || gasp && d < 5 ? dt : -.7 * dt)); /* running feet are loud */ if (this.heard < this.ears + this.slack * .5) return null; this.looks = true; this.off = this.calm = this.long = 0; return 'turn'; }
    if (moves > .1 || gasp || !still && lit) { this.off += dt * (moves > .5 ? 2.2 : 1); this.calm = 0; } else { this.off = Math.max(0, this.off - dt); if (!lit || this.long > 6) this.calm += dt; } this.long += dt; // he has better things to do
    if (this.off > .9 + this.slack) return 'catch'; if (this.calm < .8) return null; this.looks = false; this.heard = 0; return 'back';
  }
}

/** Where he stands to hold the nozzle so that she has his back, or at least his shoulder: [x, z, yaw]. */
export function hisBack(x, z, r = .74) {
  let best = null, most = -9; for (const a of [90, 60, 120, 35, 145, 10, 170].map(d => d * Math.PI / 180)) { // round the free side of the pump
    const px = HOOK[0] + Math.sin(a) * r, pz = HOOK[2] + Math.cos(a) * r, yaw = a + Math.PI, d = Math.hypot(x - px, z - pz), to = Math.atan2(x - px, z - pz), away = Math.abs(Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)));
    const good = away + Math.min(0, d - .8) * 4; if (map.free(px, pz, .2) && good > most) { most = good; best = [px, pz, yaw]; }
  }
  return best;
}

/** A smooth line through points, by the metre: { length, at(metres) } and at gives [x, z, yaw], yaw 0 looks south like everybody's. */
export function track(P) {
  const n = P.length - 1, p = k => P[Math.max(0, Math.min(n, k))], point = u => { const i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i; return [0, 1].map(j => .5 * (2 * p(i)[j] + (p(i + 1)[j] - p(i - 1)[j]) * t + (2 * p(i - 1)[j] - 5 * p(i)[j] + 4 * p(i + 1)[j] - p(i + 2)[j]) * t * t + (3 * p(i)[j] - p(i - 1)[j] - 3 * p(i + 1)[j] + p(i + 2)[j]) * t ** 3)); };
  const Q = Array.from({ length: 401 }, (_, i) => point(i / 400)), far = [0]; for (let i = 1; i < 401; i++) far.push(far[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const length = far[400], on = m => { let i = 1; while (i < 400 && far[i] < m) i++; const k = (m - far[i - 1]) / (far[i] - far[i - 1] || 1); return [0, 1].map(j => Q[i - 1][j] + (Q[i][j] - Q[i - 1][j]) * k); };
  return { length, at(m) { m = Math.max(0, Math.min(length, m)); const [x, z] = on(m), a = on(Math.max(0, m - 1.25)), b = on(Math.min(length, m + 1.25)); return [x, z, Math.atan2(b[0] - a[0], b[1] - a[1])]; } };
}
/** How the van comes in from the road, and how it goes out again: points for a smooth line. */
export const IN = [[-34, 25.6], [-20, 25.2], [-9.5, 21], [-4.4, 12.5], [-3, 5], [vx, vz]], OUT = [[vx, vz], [-2.6, -3.4], [.6, -6.1], [5.6, -6.1], [9.4, -2.4], [9.7, 4.5], [8.8, 11], [7.8, 16], [7, 20.2], [9.4, 24.6], [17, 25.6], [30, 25.6]];
/** How far she may steer off that line, k of the way along it: not at all between pump and shop, most of all where he waits. */
export const SIDE = k => k < .30 || k > .57 ? 0 : .95 * Math.sin((k - .30) / .27 * Math.PI);
