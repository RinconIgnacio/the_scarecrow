// Her own flat in numbers: two small rooms, a lamp that only sees what moves, and a tin pinwheel that stands still when nobody breathes. No graphics. Tested in tests/home.test.mjs.
import { makeMap } from './map.js';

const { exp, floor, max } = Math;
/** Metres. The outside of her front door is z 0, the flat goes −z. From the pillow she looks south: over her own feet, through the doorway, along the coats to the front door. Everything in this chapter happens in that one picture. */
export const WALL = .16, HIGH = 2.45;
export const FRONT = { x0: .05, x1: .91, high: 2.04 }; // hinged at x0, opens inwards
export const HALL = { x0: -.35, x1: 1.35, z0: -4, z1: -WALL }, PASS = { x0: -.1, x1: .8, z0: -4.14, z1: -4, high: 2.04 }, BEDROOM = { x0: -2, x1: 1.9, z0: -8, z1: -4.14 }; // PASS: from the hall into the bedroom, no door in it
export const WINDOW = { z0: -7.55, z1: -5.6, y0: .85, y1: 2.05 }, STREET = [-5.6, 1.9, -6.6]; // in the west wall, on her right when she lies. One street lamp out there reaches her pillow and whoever stands at the foot end
/** x across, z0 the end with the pillow, z1 the end with her feet, half its width, top of the mattress, height of the board at her feet, room under it. */
export const BED = { x: 0, z0: -7.92, z1: -5.92, half: .55, top: .53, foot: .8, head: 1, under: .31 }, EYE = [0, .82, -7.64], B = z => BED.z0 + z; // B: metres from the pillow end
export const NIGHT = { at: [-.86, -7.74], w: .44, d: .4, h: .52 }, PHONE = { at: [-.17, -3.45], w: .34, d: .56, h: .76 }, ROBE = { at: [1.35, -4.45], w: 1, d: .58, h: 2 }, FAN = [-1.55, .92, -5.05]; // night table with its lamp, the little table in the hall with the telephone, wardrobe (it opens towards the bed), the fan on its chair
/** The pinwheel in the wool on her chest, before her eyes. The fan blows on it when its head looks that way. */
export const WHEEL = [0, .85, -7.36], ROUND = 11, BLOWS = .63;
/** Where her bare foot sticks out: over the edge on her left. IN: where it is safe. */
export const FOOT = [.62, .565, -6.14], IN = [.12, .60, -6.18];
/** The coats, on the wall on her right as she comes in. The last one is not a coat. */
export const HOOKS = [-.92, -1.26, -1.66], RAIL = { x: 1.31, y: 1.72 }, HE = [.98, -2.36];
export const LAMP = [.48, 2.2, -.3], REACH = -4.7; // over the front door, one of those from the filling station. It sees the hall and the doorway, as far as this z
export const SPOT = { cover: [0, .74, -7.30], enter: [.84, 1.05, 0], bolt: [.84, 1.12, -.14], jacket: [RAIL.x - .1, 1.6, HOOKS[2]], unplug: [PHONE.at[0], .8, PHONE.at[1]], tobed: [.3, .62, -6.7], lamp: [NIGHT.at[0] - .06, .8, NIGHT.at[1] - .04], foot: FOOT };
const FAR = [99, 99, 1, 1, 1];
export const map = makeMap({
  near: 1, ROOM: { step: { x0: -.7, x1: 1.6, z0: .02, z1: 2.4 }, hall: HALL, bedroom: BEDROOM },
  DOOR: { front: { x0: FRONT.x0, x1: FRONT.x1, z0: -WALL, z1: .02, along: 'z' }, pass: { x0: PASS.x0, x1: PASS.x1, z0: PASS.z0, z1: PASS.z1, along: 'z' } }, open: { front: false, pass: true },
  BOXES: { bed: [BED.x, (BED.z0 + BED.z1) / 2, BED.half * 2 + .06, 2.14, .8], night: [...NIGHT.at, NIGHT.w, NIGHT.d, NIGHT.h], phone: [...PHONE.at, PHONE.w, PHONE.d, PHONE.h], fan: [FAN[0], FAN[2], .5, .5, 1.1], robe: [...ROBE.at, ROBE.w, ROBE.d, ROBE.h], coats: [1.2, -1.29, .3, 1.1, 1.7], he: [...FAR] },
});
for (const [k, x, z] of [['step', .48, .9], ['door', .48, -.55], ['hall', .18, -2.36], ['pass', .35, -4.07], ['foot', .4, -5.2], ['side', 1.2, -5.7], ['bed', 1.1, -6.9]]) map.node(k, x, z);
{ const k = Object.keys(map.NODE); for (let i = 1; i < k.length; i++) map.way(k[i - 1], k[i]); }
/** He takes room where he hangs. */
export const hangs = on => { map.BOXES.he = on ? [HE[0] + .1, HE[1], .54, .9, 2.2] : [...FAR]; };

/** It goes on when something moves before it, and stays on for a while. told: the story says so. His eyes are one of these too. */
export const STAYS = 2.2, EYES = .9;
export class Lamp {
  constructor(stays = STAYS) { this.stays = stays; this.put(); }
  put(left = 0, told = null) { return Object.assign(this, { left, told, was: told ?? left > 0 }); }
  get lit() { return this.told ?? this.left > 0; }
  /** Gives true or false in the moment it clicks, else null */
  step(dt, moves) { this.left = moves > .1 ? this.stays : max(0, this.left - dt); const on = this.lit; if (on === this.was) return null; this.was = on; return on; }
}

/** The pinwheel. air: how hard something blows on it, 0..1. Gives how many vanes have just gone past the nail. */
export class Wheel {
  constructor() { this.put(); }
  put(spin = 0) { return Object.assign(this, { spin, turn: this.turn ?? 0 }); } // turns a second, turns
  step(dt, air) { const to = air * 1.7, was = floor(this.turn * 6); this.spin += (to - this.spin) * (1 - exp(-dt * (to > this.spin ? 6 : 2.6))); if (!to && this.spin < .05) this.spin = 0; this.turn += this.spin * dt; return floor(this.turn * 6) - was; }
}
