// His workshop under the mill in numbers: a table hall in the middle where he sews, and four rooms in a ring round it. No graphics. Tested in tests/work.test.mjs.
// One sentence rules all of it: while he hums he does not look up, and when the needle stops she holds still.
import { makeMap } from './map.js';

const { PI, abs, floor, hypot, max, min } = Math;
/** x east, z south, metres. The middle of the Sunday table is 0, 0 and he sits north of it with his back to it. */
export const ROOM = {
  table: { x0: -6.5, x1: 6.5, z0: -4.5, z1: 4.5, h: 3.4 }, cotton: { x0: -6.5, x1: 6.5, z0: -13, z1: -4.8, h: 4.2 }, gallery: { x0: 6.8, x1: 14.5, z0: -13, z1: 12.5, h: 3.6 },
  press: { x0: -14.5, x1: -6.8, z0: -13, z1: 4.5, h: 5.2 }, choir: { x0: -14.5, x1: 6.5, z0: 4.8, z1: 12.5, h: 4.4 },
};
/** Named by the two rooms they join. tp is sewn shut until she cuts it open. */
export const DOOR = {
  tg: { x0: 6.5, x1: 6.8, z0: .2, z1: 1.4, along: 'x' }, tn: { x0: 4.4, x1: 5.6, z0: -4.8, z1: -4.5, along: 'z' }, tc: { x0: -3.8, x1: -2.6, z0: 4.5, z1: 4.8, along: 'z' }, tp: { x0: -6.8, x1: -6.5, z0: 1.6, z1: 2.8, along: 'x' },
  ng: { x0: 6.5, x1: 6.8, z0: -8.6, z1: -7.4, along: 'x' }, np: { x0: -6.8, x1: -6.5, z0: -11.6, z1: -10.4, along: 'x' }, pc: { x0: -11.2, x1: -10, z0: 4.5, z1: 4.8, along: 'z' }, cg: { x0: 6.5, x1: 6.8, z0: 9.4, z1: 10.6, along: 'x' },
};
export const DOORS = Object.keys(DOOR), HIGH = 2.3; // how high every door is
/** [x, z, wide, deep, high]. From .95 on she can hide behind it on her haunches, from 1.7 on standing. */
export const BOXES = {
  table: [0, 0, 5.4, 1.2, .78], rowN: [0, -1.05, 4.5, .5, 1.25], rowW: [-1.42, 1.05, 1.5, .5, 1.25], rowE: [1.42, 1.05, 1.5, .5, 1.25], father: [-3.15, 0, .5, .55, 1.3], machine: [0, -4.1, 1.15, .5, .95], tools: [1.25, -4, .8, .5, .82], stool: [0, -3.35, .4, .4, .5],
  t1: [3.7, -3, .9, 1.2, 1], t2: [-3.2, -3.4, 1.4, .8, 1], t3: [-5.7, 3.8, 1.2, .9, 1.1], t4: [5.7, 3.7, 1.1, 1.1, 1.1],
  n1: [3.6, -7, 2.8, .9, 1.1], n2: [-.6, -7, 2.4, .9, 1.9], n3: [-3.9, -6.7, 1, 1.8, 1.1], n4: [4.6, -10.4, 1, 2.6, 1.9], n5: [1.4, -9.6, 2.6, .9, 1.1], n6: [-2.2, -9.9, .9, 2.4, 1.1], heap: [1.2, -12.25, 3.2, 1.3, .9], n8: [-4.9, -12.35, 1.8, .9, 1.9], bench: [-5.9, -8.2, .8, 1.7, .9],
  coatsA: [9.4, 4.4, .6, 4.2, 1.75], coatsB: [11, -4.2, .6, 3.6, 1.75], shelf: [7.1, -4.4, .5, 2.4, 2], cut: [11.4, -9.4, 2.6, 1.1, .92], basket: [9, 8.4, 1.2, 1, .95], g1: [13.3, -12.1, 1.6, 1, 1.1], g2: [12.6, 9.7, 1.4, 1.2, 1.1], chair1: [12.6, 2.6, .5, .5, 1.3], chair2: [12.6, 3.8, .5, .5, .95], chair3: [12.6, 5, .5, .5, .95],
  press: [-10.2, -4.6, 2.6, 2.2, 3.4], belt: [-10.8, 1.2, 4.6, .9, 1], bin: [-13.5, -2, 1.7, 2.6, 1.3], p1: [-8.3, -8.2, 1.6, 1.1, 1.1], p2: [-7.5, -1.8, 1, 1.6, 2.2], p5: [-10.2, -12.3, 1.6, 1, 1.1], p6: [-12.9, -8.3, 1.4, .9, 1.1],
  stand: [-2, 9.85, 4.4, 1.3, 1.9], rowA: [-2.8, 8.75, 2, .45, 1.7], rowB: [-.4, 8.75, .5, .45, 1.7], bench2: [-2, 6.5, 3.6, .5, .95], harmonium: [2.7, 11.7, 1.5, .7, 1.2], c1: [-8.2, 7, 1, 1.8, 1.1], c2: [-11.8, 9.8, 2, 1, 1.9], c3: [4.3, 6.4, 1.2, 1, .95], c4: [-6.4, 11.5, 1.4, .9, 1.1],
};
/** She can get under these on her haunches. */
export const LOW = ['table', 'cut', 'belt', 'heap'];
export const NODES = {
  Tn: [0, -2.2], Tne: [4.6, -1.7], Tse: [4.4, 2.3], Ts: [0, 2.3], Tsw: [-4.6, 2.3], Tnw: [-4.6, -2.2], Tc: [2.95, -1.6], Te: [3.2, 0], Tce: [2.95, 1.7], tg_t: [5.9, .8], tn_t: [5, -3.9], tc_t: [-3.2, 3.9], tp_t: [-5.9, 2.2],
  tn_n: [5, -5.4], Ns1: [1.4, -5.6], Ns2: [-2.6, -5.4], Nsw: [-5, -5.4], ng_n: [5.9, -8], Nm6: [3.4, -8.3], Nm2: [1.4, -8.2], Nm5: [-.8, -8.2], Nm3: [-3.1, -8.1], Nw: [-4.9, -8.2], Nn1: [5.8, -12.4], Nn1b: [3.6, -12.4], Nn2: [3.4, -10.9], Nn3: [-.8, -10.9], Nn3b: [-1.3, -11.9], Nn4b: [-3.3, -11.7], Nn4: [-3.4, -10.9], np_n: [-5.9, -11],
  tg_g: [7.4, .8], Ga: [8, 1.2], Gb: [7.8, 6.9], Gc: [11.1, 1.2], Gd: [11.1, 7.2], Ge: [10.8, 10.4], cg_g: [7.4, 10], Gw1: [13.8, 1.6], Gw2: [13.8, 6.2], Gi: [9.2, -1.4], Gj: [9, -7.4], Gk: [13, -1.4], Gl: [13.4, -7.4], ng_g: [7.4, -8], Gm: [9.2, -11.4], Gn: [13.5, -10.7],
  tp_p: [-7.4, 2.2], pc_p: [-10.6, 3.9], Pw2: [-13.8, 2.6], Psw: [-13.8, 0], Pse: [-7.6, 0], Pmid: [-10.2, -1.6], Pe1: [-7.9, -3.3], Pe2: [-7.9, -6.6], Pw3: [-12.08, -3], Pw4: [-12.08, -6.4], Pn: [-10.6, -7], Prope: [-10.9, -10.4], Plat: [-13.2, -11.3], np_p: [-7.4, -11],
  pc_c: [-10.6, 5.5], tc_c: [-3.2, 5.5], Cnw: [-5.2, 5.5], Cne: [1.4, 5.5], Cw: [-5.4, 8.6], Cw2: [-5.2, 7.5], Cm: [-2, 7.6], Ce: [1.4, 7.5], Cww: [-9.9, 8.9], Cback1: [-5, 11.4], Cback2: [1.2, 11.4], cg_c: [5.9, 10],
};
const WAYS = ['Tne-Tn-Tnw-Tsw-Ts-Tse-Tne', 'Tne-tg_t', 'Tn-Tc-Te-Tce-Ts', 'Tc-Tne', 'Te-tg_t', 'Tce-Tse', 'Tse-tg_t', 'Tne-tn_t', 'Tsw-tc_t', 'Ts-tc_t', 'Tsw-tp_t', 'tn_n-Ns1-Ns2-Nsw-Nw-Nm3', 'Ns2-Nm3', 'tn_n-ng_n-Nm6-Nm2-Nm5-Nm3', 'Ns1-Nm2', 'ng_n-Nn1-Nn1b-Nn2', 'Nm6-Nn2-Nn3-Nn3b-Nn4b-Nn4-np_n', 'Nm5-Nn3', 'Nm3-Nn4', 'Nw-Nn4', 'tg_g-Ga-Gb-cg_g-Ge-Gd-Gc-Ga', 'Gb-Gd', 'Gc-Gw1-Gw2-Gd', 'tg_g-Gi', 'Ga-Gi', 'Gi-Gk-Gl-Gj-Gi', 'Gc-Gk', 'Gk-Gw1', 'Gj-ng_g', 'Gj-Gm-Gn-Gl', 'tp_p-pc_p-Pw2-Psw-Pse-tp_p', 'Pse-Pmid-Pe1-Pe2-Pn-Pw4-Pw3-Pmid', 'Pn-Prope-Plat', 'Prope-np_p', 'pc_c-Cnw-tc_c-Cne-Ce-Cm-Cw2-Cnw', 'Cw2-Cw-Cback1-Cback2-Ce-cg_c', 'Cne-cg_c', 'pc_c-Cww-Cw', 'tg_t-tg_g', 'tn_t-tn_n', 'tc_t-tc_c', 'tp_t-tp_p', 'ng_n-ng_g', 'np_n-np_p', 'pc_p-pc_c', 'cg_c-cg_g'];
const make = () => { const m = makeMap({ ROOM, DOOR, BOXES, low: LOW, near: 1.6, open: Object.fromEntries(DOORS.map(k => [k, k !== 'tp'])) }); for (const k in NODES) m.node(k, ...NODES[k]); for (const [a, b] of PAIRS) m.way(a, b); return m; };
export const PAIRS = WAYS.flatMap(w => { const k = w.split('-'); return k.slice(1).map((b, i) => [k[i], b]); });
/** Two maps of the same place. In map a shut door is a wall: for her feet and for everybody's eyes. In ways it is not: he opens it, and the red cross shows the way through it. */
export const map = make(), ways = make(); map.next = ways.next; map.route = ways.route;
/** Tables stand between her and most things here: as long as she could not walk straight up to it, the cross shows the way round and not the thing. */
map.guide = (x, z, e, tx, tz) => { if (hypot(tx - x, tz - z) < 1) return null; let w = ways.next(x, z, tx, tz); if (hypot(w[0] - x, w[1] - z) < .35 && (w[0] !== tx || w[1] !== tz)) w = ways.next(...w, tx, tz); return w[0] === tx && w[1] === tz ? null : w; };

// ---------- who sits and stands here ------------------------------------------------------------------------------------------------------------
/** The Sunday table. [x, z, yaw of the body: 0 looks south]. He counts them in this order: the father, the north row from west to east, round the open end, the south row from east to west. */
export const SEATS = { father: [-3.15, 0, PI / 2], n0: [-1.9, -1.05, 0], n1: [-.95, -1.05, 0], mother: [0, -1.05, 0], n3: [.95, -1.05, 0], n4: [1.9, -1.05, 0], s4: [1.9, 1.05, PI], old: [.95, 1.05, PI], her: [0, 1.05, PI], s1: [-.95, 1.05, PI], s0: [-1.9, 1.05, PI] };
export const HER = { x: 0, z: 1.05, eye: 1.18 }, OPEN = [3.2, 0]; // the table's open end, where he stands when he says grace
/** The choir faces north. Four in front with a gap as wide as she is, five behind them on the stand. */
export const SINGERS = { front: [-3.6, -2.8, -2, -.4], back: [-3.6, -2.8, -2, -1.2, -.4], z: 8.75, zb: 9.3, up: .4 }, GAP = [-1.2, 8.75];
/** Three chairs before the barred window. A courier sits on the first. */
export const CHAIRS = [['BETO', 12.6, 2.6], ['INES', 12.6, 3.8], ['TEO', 12.6, 5]], WINDOW = { x: 14.5, z0: 2.2, z1: 5.4, y0: .9, y1: 3.1 };
/** Empty places among his figures. SPACE within a metre and she is one of them. Each counts once per group: the second time he counts to the end. yaw: which way her body looks. */
export const EMPTY = { her: { x: 0, z: 1.05, yaw: PI, eye: 1.18, seat: true, group: 'table' }, INES: { x: 12.6, z: 3.8, yaw: PI / 2, eye: 1.18, seat: true, group: 'chairs' }, TEO: { x: 12.6, z: 5, yaw: PI / 2, eye: 1.18, seat: true, group: 'chairs' }, gap: { x: -1.2, z: 8.75, yaw: PI, eye: 1.60, stand: true, group: 'choir' } };

// ---------- things ------------------------------------------------------------------------------------------------------------------------------
export const HE = [0, -3.80] /* his feet. He sits .42 m behind them */, UPRIGHT = [0, -2.72], NEEDLE = [0, 1.02, -4.02], LAMPS = { table: [0, 2.35, 0], needle: [.3, 1.3, -3.95], cotton: [1.2, 3.6, -8.2], press: [-9.6, 4.2, -7.2], hatch: [-13.2, 4.8, -11.5], press2: [-10.4, 4, 2.7], choir: [-2, 3.4, 6.6], choir2: [-10.4, 3.4, 7.6], gallery: [8.6, 2.9, -2.6], moon: [20, 5, 7] };
export const PLATFORM = { x0: -14.3, x1: -12.2, z0: -12.6, z1: -10.4, up: 5.2 }, ROPE = [-11.9, 1, -10.3];
export const SHAFT = { y: 3, z: -6.1, x: -5.9 }; // the line shaft under the beams: along x at this z, along z at this x. His treadle drives it
/** Where the red cross stands. */
export const SPOT = {
  sleeves: [-.372, .878, .607], sleeveR: [.372, .878, .607], below: [0, .5, .75], away: [7.6, 1.2, .8], wayout: [12.9, 1.5, 3.8], seat: [12.3, 1.1, 3.8], hoist: [-13.2, 1.1, -11.5], shears: [1.1, .88, -3.95], mychair: [0, .9, 1.2], shutit: [-3.2, 1.2, 4.6], oldman: [.62, .86, .72], sewn: [-6.5, 1.1, 2.2], rope: ROPE,
};
/** Where she stands when she does it. */
export const STANDS = { seat: [11.9, 3.8], hoist: [-13.2, -11.3], shears: [1.45, -3.35], mychair: [0, 1.75], shutit: [-3.2, 3.9], sewn: [-6, 2.2], rope: [-11.4, -10.2], label: [11.9, 3.8] };
export const BOBBINS = [[7.4, 1.15, -4.4], [3.6, 1.15, -7], [-8.3, 1.15, -8.2], [2.7, 1.25, 11.7], [5.7, 1.15, 3.7]];
/** [x, z, yaw of her eyes: 0 looks north] at the start of each scene. */
export const STARTS = [[0, 1.05, 0], [0, 1.05, 0], [7.6, .8, -PI / 2], [8.2, -7.6, PI / 2], [-10.6, 3.2, PI], [-3.2, 3.6, 0], [0, 1.05, 0]];
/** Behind what she can hide, and whether on her haunches. */
export const HIDES = [['p6', -12.9, -7.5, 1], ['p1', -8.3, -7.35, 1], ['bin', -13.5, -.35, 1], ['n1', 3.6, -7.85, 1], ['n5', 1.4, -10.45, 1], ['n6', -1.4, -9.9, 1], ['g1', 13.3, -11.2, 1], ['g2', 12.6, 10.65, 1], ['basket', 9, 9.25, 1], ['bench2n', -2, 5.9, 1], ['bench2s', -2, 7.1, 1], ['t3', -5.7, 3, 1], ['t4', 5.7, 2.8, 1], ['press', -10.2, -3.15, 0], ['coatsB', 11.65, -4.2, 0], ['coatsAw', 8.75, 4.4, 0], ['coatsAe', 10.05, 4.4, 0], ['stand', -2, 11.2, 0]];
/** What he gets up for. Never the same twice running. A number behind a corner: how many seconds he stays there. */
export const ERRANDS = { // he finds the way between two of them himself
  cotton: ['Tn', 'tn_n', 'Ns2', ['Nw', 6.4], 'np_n', 'Nm3', 'tn_n', 'Tn'],
  chairs: ['Tn', 'tg_g', 'Gc', 'Gw1', ['Gw2', 6], 'Gd', 'cg_g', 'Ce', 'Cm', 'tc_c', 'Tn'],
  choir: ['Tn', 'Tnw', 'tc_c', 'Cw2', ['Cm', 6.2], 'Ce', 'Cne', 'tc_c', 'Ts', 'Tse', 'Tn'],
  grand: ['Tn', 'tn_n', 'Nw', 'np_n', 'Prope', ['Pn', 3], 'Pmid', 'pc_p', 'pc_c', 'Cm', 'Ce', 'Cne', 'tc_c', 'Tn'],
};

// ---------- his needle --------------------------------------------------------------------------------------------------------------------------
/** He sews in phrases of his song and stops at the end of one. The shaft runs out over RUNOUT, and only after GRACE does a movement count: she has seen the lamps go down, heard the needle and the song. */
export const PHRASE = 3.2, RUNOUT = .5, GRACE = .35;
export class Needle {
  constructor() { this.put(); }
  put(on = true) { return Object.assign(this, { on, t: 0, run: on ? 1 : 0, plan: null, why: null }); }
  /** plan: [[seconds he sews, seconds he stops], ...] over and over, or null: the story says when. */
  goes(plan) { this.plan = plan; this.at = 0; this.t = 0; return this; }
  sews(on, why = null) { if (this.on !== on) { this.on = on; this.t = 0; this.why = why; } return this; }
  /** Gives 'stop' or 'go' in the moment it changes, else null. run: 0..1, how fast the shaft turns, and with it the lamps. */
  step(dt) {
    this.t += dt; const was = this.on; if (this.plan) { const [a, b] = this.plan[this.at % this.plan.length]; if (this.on ? this.t >= a : this.t >= b) { if (!this.on) this.at++; this.on = !this.on; this.t = 0; } }
    this.run = max(0, min(1, this.run + (this.on ? dt / .35 : -dt / RUNOUT))); return this.on === was ? null : this.on ? 'go' : 'stop';
  }
  /** While this is true a movement can kill her. */
  get listens() { return !this.on && this.t > RUNOUT + GRACE; }
}
/** The lamps hang on the same shaft: 1 while he sews, .7 while he turns the drum, .35 when he is up. */
export const glow = (run, drum = 0) => .35 + .65 * max(run, .54 * drum);

// ---------- his count ---------------------------------------------------------------------------------------------------------------------------
export const BEAT = .62; // one head after the other
/** The notes of his song, one for every head: a scale going up. rest: the place where nobody is. */
export const NOTES = [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2];
export const counts = { table: ['father', 'n0', 'n1', 'mother', 'n3', 'n4', 's4', 'old', 'her', 's1', 's0'], chairs: ['BETO', 'INES', 'TEO'] };
/** How far a noise goes, in metres. Half as far while the needle runs. Whoever crouches makes none. */
export const NOISE = { walk: 2.2, run: 11, doorPushed: 12, bobbin: 9, seam: 8, chair: 5, strand: 14, hoist: 40 }, SOFT = { walk: .7, run: 3 }; // SOFT: on the cotton
export const hearsStep = (room, moves, d, sews) => { if (moves < 1) return false; const n = room === 'cotton' ? SOFT : NOISE; return d < (moves > 1 ? n.run : n.walk) * (sews ? .5 : 1); };

// ---------- the last scene is in the yard of the mill ---------------------------------------------------------------------------------------------
export const YARD = { start: [8.6, 20.2, 2.82], from: 27, van: [0, 46], post: 5 };
