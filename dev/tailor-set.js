// Where he stands for each of his jobs, and where she looks from. For dev/tailor.html and tests/tailor.test.mjs
import { Vector3 } from 'three';
import { SITS } from '../src/tailor.js';
const { PI } = Math, V = (...a) => new Vector3(...a), HER = [0, 1.18, 1.05], sit = { at: SITS.machine, pose: 'sit', her: HER, look: [0, 1.25, -3.6], side: [2.1, 1.5, -2.6], to: [0, 1.05, -3.8], fov: 34 }, behind = [-.74, 1.64, PI];
/** at: him.at(...). her, look: her eyes. side, to: from the side. before: what he did until then. lamp: how high. run: the needle. o: what the story gives. */
export const SET = {
  sews: { ...sit, run: 1 }, stops: { ...sit, before: 'sews', run: 1 }, snips: { ...sit, before: 'sews' }, lays: { ...sit, before: 'snips', warm: 1.39 }, lifts: { ...sit, before: 'sews' }, gropes: { ...sit, before: 'sews' },
  nips: { ...sit, before: 'sews' },
  measures: { at: [0, 1.82, PI], o: () => ({ eye: V(0, 1.18, 1.05) }), her: HER, look: [0, 1.20, .2], side: [1.9, 1.6, .2], to: [0, 1.2, 1.2], fov: 60 }, collar: { at: [0, 1.82, PI], o: () => ({ eye: V(0, 1.18, 1.05) }), her: HER, look: [0, 1.0, .2], side: [1.9, 1.6, .2], to: [0, 1.1, 1.2], fov: 60 },
  quiets: { at: [.47, 1.55, PI], o: () => ({ at: V(.46, .862, .44) }), her: HER, look: [.44, .95, .40], side: [2.0, 1.5, .2], to: [.4, 1.0, .9], fov: 50 },
  pushes: { at: [0, 1.98, PI], her: [.2, .5, .1], look: [0, .8, 1.6], side: [2.2, 1.5, 1.2], to: [0, 1, 1.5] },
  leafs: { at: [-2.8, 7.86, 0], lamp: 1.95, o: () => ({ at: V(-2.8, 1.18, 8.42) }), her: [-3.2, 1.62, 3.9], look: [-2.8, 1.5, 7.9], side: [-1.2, 1.6, 7.6], to: [-2.8, 1.4, 8.2], fov: 40 },
  picks: { at: [2.0, 2.6, PI], lamp: 1.42, o: () => ({ at: V(2.0, .04, 2.02) }), her: [4.2, 1.5, 1.4], look: [2, .8, 2.2], side: [3.6, 1.2, 3.0], to: [2, .7, 2.2] }, bears: { at: [2.0, 2.6, PI], lamp: 1.42, before: 'picks', o: () => ({ at: V(2.0, .04, 2.02) }), her: [4.2, 1.5, 1.4], look: [2, 1.1, 2.2], side: [3.6, 1.2, 3.0], to: [2, 1.1, 2.2] }, places: { at: [4.9, 3.1, .92], lamp: 1.42, before: 'bears', o: () => ({ at: V(5.7, 1.15, 3.7) }), her: [3.6, 1.5, 4.0], look: [5.3, 1.2, 3.4], side: [4.0, 1.4, 1.9], to: [5.3, 1.2, 3.4] },
  counts: { at: [.95, -1.67, 0], lamp: 1.95, before: 'counts', o: () => ({ at: globalThis.game?.world?.kin?.at?.('n3') ?? V(.95, 1.30, -.95) }), her: [0, 1.18, 1.05], look: [.8, 1.6, -1.4], side: [2.9, 1.7, -.6], to: [.95, 1.5, -1.3] },
  feels: { at: [0, 1.78, PI], lamp: 1.42, her: [-.3, .5, .1], look: [0, .8, 1.6], side: [2.0, 1.3, 1.2], to: [0, .95, 1.5] },
  peeks: { at: [-.60, 1.78, PI], lamp: 1.42, her: [0, .52, .05], look: [-.40, .40, .8], side: [-2.3, 1.3, 2.6], to: [-.4, .5, 1.2], fov: 60, each: tl => { const t = tl.name === 'peeks' ? Math.min(1, Math.max(0, (tl.t - .95) / .7)) : 0; globalThis.game.world.kin.peeks = t * t * (3 - 2 * t); } },
  rests: { at: [12.0, 4.4, PI / 2], o: () => ({ left: V(12.38, .96, 3.8), right: V(12.38, .96, 5) }), her: [12.75, 1.18, 3.8], look: [11.9, 1.6, 4.3], side: [11.4, 1.6, 2.6], to: [12.1, 1.3, 4.2] },
  strokes: { at: [12.02, 4.78, PI / 2], o: () => ({ at: V(12.36, .78, 5) }), her: [12.6, 1.18, 3.8], look: [12.2, .9, 5], side: [11.4, 1.5, 3.6], to: [12.2, .9, 4.9] },
  lies: { at: [-.55, -6.95, PI / 2, 1.0], her: [3.4, 1.62, -8.3], look: [.4, 1.95, -6.95], side: [.6, 2.3, -4.9], to: [.2, 1.9, -7], fov: 40 },
  lowers: { at: [-.55, -6.95, PI / 2, 1.0], before: 'lies', o: () => ({ to: [-.55, -5.85] }), her: [3.4, 1.62, -8.3], look: [0, 1.6, -6.8], side: [2.2, 1.7, -4.9], to: [-.3, 1.2, -6.4], fov: 50 },
  stuffs: { at: [-4.95, -8.2, -PI / 2], drum: 1, her: [-.8, 1.0, -8.0], look: [-5.2, 1.3, -8.2], side: [-4.7, 1.6, -5.9], to: [-5.3, 1.1, -8.2] },
  chin: { at: [-1.2, 7.86, 0], o: () => ({ eye: V(-1.2, 1.60, 8.62) }), face: .9, lit: [-1.0, 1.55, 8.55], her: [-1.2, 1.60, 8.62], look: [-1.2, 1.66, 8.1], side: [.4, 1.7, 8.3], to: [-1.2, 1.5, 8.2] },
  joins: { at: SITS.chair, pose: 'sit', her: [-3.2, 1.62, 3.6], look: [0, 1.2, 1.0], side: [1.9, 1.6, -.9], to: [0, 1, .8] }, over: { at: SITS.chair, pose: 'sit', before: 'joins', her: [-3.2, 1.62, 3.6], look: [0, 1.4, 1.0], side: [1.9, 1.6, -.9], to: [0, 1.2, .8] }, leaves: { at: SITS.chair, pose: 'sit', before: 'joins', her: [-3.2, 1.0, 3.6], look: [0, 1.3, 1.2], side: [2.4, 1.6, .2], to: [0, 1.1, 1.2] },
  'sews on': { at: behind, o: () => ({ cuff: V(-.42, .86, .62) }), her: HER, look: [-.40, .98, .55], side: [2.0, 1.5, .5], to: [0, 1.05, 1.0] }, asks: { at: behind, before: 'sews on', her: HER, look: [-.22, 1.0, .55], side: [2.0, 1.5, .5], to: [0, 1.05, 1.2] }, bites: { at: behind, o: () => ({ cuff: V(-.42, .86, .62) }), her: HER, look: [-.40, .95, .62], side: [2.0, 1.5, .5], to: [0, 1.05, 1.0] },
  polishes: { at: [.62, 1.12, -2.6], her: [0, 1.18, 1.05], look: [.34, .5, .82], side: [2.2, 1.0, 2.3], to: [.3, .5, .9], fov: 60 },
  looks: { at: [-11.45, -9.8, -2.4], lamp: 1.45, o: () => ({ at: V(-11.9, 1.35, -10.3) }), her: [-13.0, 1.5, -9.0], look: [-11.6, 1.5, -10.1], side: [-10.2, 1.6, -11], to: [-11.6, 1.5, -10] },
  sacks: { yard: true, at: [4.5, 32.32, PI], o: () => ({ eye: V(4.5, 1.6, 31.5) }), her: [4.5, 1.6, 31.5], look: [4.5, 1.7, 30.5], side: [6.0, 1.8, 31.2], to: [4.5, 1.6, 31.9] },
  last: { yard: true, at: [4.35, 30.62, 0], o: () => ({ eye: V(4.5, 1.6, 31.5) }), her: [4.5, 1.6, 31.5], look: [4.45, 1.62, 30.6], side: [6.0, 1.8, 30.9], to: [4.5, 1.6, 31.1] }, trims: { yard: true, at: [4.35, 30.62, 0], before: 'last', o: () => ({ eye: V(4.5, 1.6, 31.5) }), her: [4.5, 1.6, 31.5], look: [4.45, 1.62, 30.6], side: [6.0, 1.8, 30.9], to: [4.5, 1.6, 31.1] }, admires: { yard: true, at: [4.5, 30.6, 0], o: () => ({ eye: V(4.5, 1.6, 31.5) }), her: [4.5, 1.6, 31.5], look: [4.5, 1.75, 30.4], side: [7.2, 1.7, 30.4], to: [4.5, 1.4, 30.6] },
};
/** Where the two of them are when he has her. play: which scene. her: x, z, yaw of her eyes. */
export const ENDS = {
  grace: { play: 0, len: 5, seated: true, her: [0, 1.05, 0], at: SITS.machine, pose: 'sit', before: 'sews', run: 1 }, white: { play: 3, len: 4.6, her: [-.6, -11.0, .3], at: [.5, -10.6, 2], pose: 'stalk' }, mouth: { play: 4, len: 4.2, her: [-1.2, 8.75, 0], at: [-1.75, 7.75, 1.3], pose: 'stand' }, ankle: { play: 1, len: 2.8, her: [.6, 2.1, 1.2], at: [3, 3, PI], pose: 'stand' }, pins: { play: 2, len: 3.4, seated: true, her: [12.6, 3.8, -PI / 2], at: [11.95, 3.8, PI / 2], pose: 'lean' }, bale: { play: 6, len: 4.4, her: [-9.2, -2.4, .3], at: [-8.9, -1.7, PI], pose: 'stalk' }, wings: { part: 'mill', play: 9, len: 2, her: [1.72, 45, PI / 2], at: [2.4, 45, -PI / 2], pose: 'wide', o: () => ({ handle: new Vector3(1.12, 1.31, 45.17), window: [1.075, 1.665, 44.985, PI / 2, .37, .32, 1] }) },
  post: { kill: 'wings', part: 'mill', play: 9, len: 2, her: [4.36, 31.5, PI / 2], at: [3.6, 31.5, PI / 2], pose: 'wide', o: () => ({ post: true }) },
  needle: { play: 5, len: 3.6, her: [1.45, -3.35, .5], at: SITS.machine, pose: 'sit', before: 'snips', run: 1 },
};
