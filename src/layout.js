// The mill in metres. X is east, +Z is south, Y is up. Pure numbers and no graphics: tested in tests/, used by everything in the mill.
import { makeMap } from './map.js';
export { HANG } from './map.js';
export const WALL = .3;
export const ROOM = {
  office: { x0: -5, x1: 5, z0: 16.3, z1: 21, h: 3 },
  hall: { x0: -12, x1: 12, z0: -14, z1: 16, h: 7 },
  plant: { x0: -21, x1: -12.3, z0: -6, z1: 3, h: 3.6 },
  loft: { x0: 12.3, x1: 21, z0: -11, z1: -2, h: 6.4 },
  yard: { x0: -13, x1: 13, z0: 21.3, z1: 56, h: 99 },
  dock: { x0: 5.3, x1: 13, z0: 16.3, z1: 21.3, h: 99 },
};
// A door is the hole in the wall. along: the axis you walk through it. h: height of the hole.
export const DOOR = {
  front: { x0: -3.2, x1: -2, z0: 21, z1: 21.3, h: 2.3, along: 'z' },
  hall: { x0: 3.7, x1: 4.9, z0: 16, z1: 16.3, h: 2.6, along: 'z' },
  plant: { x0: -12.3, x1: -12, z0: -2.2, z1: -.8, h: 2.7, along: 'x' },
  loft: { x0: 12, x1: 12.3, z0: -7.4, z1: -5.6, h: 3, along: 'x' },
  dock: { x0: 7.2, x1: 10.8, z0: 16, z1: 16.3, h: 3.2, along: 'z' },
};
export const GLASS = { x0: -.4, x1: 3.2, y0: .8, y1: 2.45, z: 16.15 }; // the window from the office into the hall
export const MIRROR = { x0: .85, x1: 2.05, y0: .15, y1: 2.25, z: 20.97 }; // on the south wall, so the glass is behind whoever looks into it
export const BEAM = 3.75; // height of the beam in his room he hangs from. It runs east to west, x 12.3 to 21 at z = -6.5, right over the way to the handle

// Where each thing is: [x, height, z]
export const SPOT = {
  start: [2.4, 0, 42], van: [0, 0, 46], counter: [-2.6, 1.08, 18.3], glass: [1.4, 1.5, 16.4], coat: [3.05, 1.6, 20.9], mirror: [1.45, 1.3, 19.6],
  door: [-2.6, 1.2, 20.95], lever: [-20.6, 1.35, -1.5], button: [6.45, 1.35, 15.85], socket: [6.45, 1.15, 15.85], handle: [20.75, 1.5, -6.5], roost: [18.3, BEAM, -6.5], hat: [12.6, 1.9, -5.2], among: [4.5, 1.7, 31.5], sleeves: [4.445, 1.775, 31.97],
};
/** Where each scene begins: x, z, and which way she looks. */
export const START = [[SPOT.start[0], SPOT.start[2], .1], [-1.2, 19, 0], [1.4, 17.2, Math.PI], [4.3, 17.6, 0], [-19.6, -1.5, -Math.PI / 2], [8, 13.6, 0], [19.6, -6.5, Math.PI / 2], [6.6, 14.6, Math.PI], [5, 27.8, 2.96], [8.6, 20.2, 2.82]];
export const BACK = { 1: [SPOT.glass[0], 16.88, 0], 5: [10.7, -6.4, -Math.PI / 2], 6: [5.7, 14.5, Math.PI] }; // where she wakes up when he has killed her, if that is not where the scene begins
// Solid things nobody walks through: centre x, z, size x, z, height
export const BOXES = {
  counter: [-2.9, 18.3, 3.2, .7, 1.05], press: [-3, 8.5, 2, 1.4, 2.2], carder: [4, -1.5, 3, 1.4, 1.8], bales: [-5, -6.5, 2, 1, 1.5], generator: [-17, -4.7, 2.4, 1.3, 1.5], boiler: [-19.2, 1.7, 2.2, 1.8, 2.8],
  bench: [15.4, -10.2, 3, .9, .9], parcels: [19.8, -3, 1.8, 1.4, 1.3], stove: [-4.4, 16.9, .8, .8, 1.3], van: [0, 46, 2.1, 5, 2.4],
};
// Scarecrows on posts in the yard. The empty one is for later.
export const POSTS = [[-6.2, 26], [-6.5, 31], [-6, 36], [-6.4, 41], [4.2, 26.5], [4.5, 31.5], [4.3, 36.5], [4.7, 41.5]].map(([x, z], i) => ({ x, z, yaw: x < 0 ? Math.PI / 2 : -Math.PI / 2, empty: i === 5 }));

// The rail: one closed loop, five rows through the hall, then back over everybody's head.
const TURNS = [[-9, 2.9, -9], [9, 2.9, -9], [9, 2.9, -4], [-9, 2.9, -4], [-9, 2.9, 1], [9, 2.9, 1], [9, 2.9, 6], [-9, 2.9, 6], [-9, 2.9, 11], [9, 2.9, 11], [11.2, 5.4, 11], [11.2, 5.4, -12], [-11.2, 5.4, -12], [-11.2, 5.4, -9]];
export const ROWS = [-9, -4, 1, 6, 11];
const LINE = (() => { // round every corner
  const out = [], n = TURNS.length, R = .7;
  TURNS.forEach((p, i) => {
    const a = TURNS[(i + n - 1) % n], b = TURNS[(i + 1) % n], u = p.map((v, k) => a[k] - v), w = p.map((v, k) => b[k] - v), lu = Math.hypot(...u), lw = Math.hypot(...w);
    const s = p.map((v, k) => v + u[k] / lu * R), e = p.map((v, k) => v + w[k] / lw * R);
    for (let t = 0; t <= 1.001; t += .125) out.push(p.map((v, k) => (1 - t) ** 2 * s[k] + 2 * t * (1 - t) * v + t * t * e[k]));
  });
  let sum = 0; const rows = out.map((p, i) => { const q = out[(i + 1) % out.length], d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), r = { p, q, d, s: sum }; sum += d; return r; });
  rows.total = sum; return rows;
})();
export const RAIL = LINE.total, HOOKS = 88, GAP = RAIL / HOOKS;
/** Point on the rail s metres along: x, y, z and which way a body hung there faces. */
export function rail(s) {
  s = (s % RAIL + RAIL) % RAIL; let lo = 0, hi = LINE.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (LINE[m].s <= s) lo = m; else hi = m - 1; }
  const { p, q, d, s: s0 } = LINE[lo], t = (s - s0) / d, dx = q[0] - p[0], dz = q[2] - p[2];
  return { x: p[0] + dx * t, y: p[1] + (q[1] - p[1]) * t, z: p[2] + dz * t, yaw: Math.atan2(-dz, dx) }; // +x along the rail means facing south
}
/** The rail in points, for drawing it. */
export const railPoints = () => LINE.map(r => r.p);
/** Metres along the rail nearest to x, z at floor level. */
export function railNear(x, z) { let best = 1e9, at = 0; for (let s = 0; s < RAIL; s += .1) { const p = rail(s); if (p.y > 3) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; at = s; } } return at; }
// Which hooks are free, and which one is him. Hook i hangs at (i * GAP + how far the rail has run).
export const HIM = hookAt(.6, 11), SWINGER = hookAt(-3.2, 11);
export const FREE = new Set(Array.from({ length: HOOKS }, (_, i) => i).filter(i => i % 4 === (HIM + 3) % 4));
function hookAt(x, z) { return Math.round(railNear(x, z) / GAP) % HOOKS; }
// Bare crossbars on stands that never move: x, z, facing
export const STANDS = [[5.35, 14.9, Math.PI], [10.9, 15.2, Math.PI]]; // the second one stands at the end of the passage to his room, and is not always empty

// Before Ines there was somebody else. Where he runs in, where he hides, and the bar he hangs himself on (src/his.js)
export const CHASE = { start: [10.6, 3.5], enter: [[1.2, -3.6], [1.2, 1.2], [.55, 3.5]], flee: [[-1.3, 6], [-1.45, 7.15], [-5.1, 7.15], [-5.67, 6.5]], hook: 45 };

// ---- Where a body can go, and the ways round. The dock and the yard run into each other ------------------------------------------
/** How many rows of hanging bodies the straight line goes through. */
export function crosses(ax, az, bx, bz) { let n = 0; for (const z of ROWS) if ((az - z) * (bz - z) < 0) { const x = ax + (bx - ax) * (z - az) / (bz - az); if (Math.abs(x) < 9.3) n++; } return n; }
export const map = makeMap({ ROOM, DOOR, BOXES, POSTS, crosses, extra: [{ x0: 5.3, x1: 13, z0: 16.3, z1: 56 }], open: { front: true, hall: false, plant: false, loft: false, dock: false } }); // the story opens and shuts the doors
export const { open, free, roomAt, push, walk, clear, NODE, WAYS, route, next, guide } = map; const { node, way } = map;
// Two long corridors and six aisles. The aisles between the rows let you cross without touching anybody.
const AISLES = [13.5, 8.5, 3.5, -1.5, -6.5, -11.5];
AISLES.forEach((z, i) => { node('W' + i, -10.6, z); node('M' + i, [0, -2.5, 0, 4.5, -5, 0][i], z + [0, 1.4, 0, 1.3, 1.1, 0][i]); node('E' + i, 10.5, z); way('W' + i, 'M' + i); way('M' + i, 'E' + i); if (i) { way('W' + i, 'W' + (i - 1)); way('E' + i, 'E' + (i - 1)); } });
node('officeN', 4.3, 17.2); node('hallS', 4.3, 15.2); node('office', 2, 18.6); node('counter', -2.6, 19.3); node('frontN', -2.6, 20.4); node('frontS', -2.6, 22.2); node('plantE', -11.4, -1.5); node('plantW', -13.2, -1.5); node('lever', -20, -1.5); node('loftW', 11.4, -6.5); node('loftE', 13.1, -6.5); node('handle', 20.1, -6.5); node('crank', 6.45, 15.3); node('dockN', 9, 15.3); node('dockS', 9, 17.4); node('yardE', 8, 23); node('post', 5.6, 31.5); node('van', 2.4, 42);
for (const [a, b] of [['officeN', 'hallS'], ['officeN', 'office'], ['office', 'counter'], ['counter', 'frontN'], ['frontN', 'frontS'], ['frontS', 'van'], ['hallS', 'M0'], ['hallS', 'crank'], ['crank', 'dockN'], ['dockN', 'E0'], ['crank', 'E0'], ['plantE', 'W3'], ['plantE', 'plantW'], ['plantW', 'lever'], ['loftW', 'E4'], ['loftW', 'loftE'], ['loftE', 'handle'], ['dockN', 'dockS'], ['dockS', 'yardE'], ['yardE', 'post'], ['post', 'van']]) way(a, b);
/** The same mill for him alone: for him the loading door is always shut. */
export const indoors = makeMap({ ROOM, DOOR, BOXES, POSTS, crosses, open: { hall: true, plant: true, loft: true } }); Object.assign(indoors.NODE, NODE); Object.assign(indoors.WAYS, WAYS);
