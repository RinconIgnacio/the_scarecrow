// His workshop as a place: rooms, things, people, and every light in it. The electric lamps hang on the shaft his foot drives.
import * as T from 'three';
import { Gear } from './gear.js';
import { Kin } from './kin.js';
import { PI, V, air, clamp, noise } from './kit.js';
import { Shop } from './shop.js';
import { DOOR, LAMPS, ROOM, glow } from './work-map.js';
import { World } from './world.js';

const WARM = 0xffcf94, KERO = 0xffa858, MOON = 0x9db6e6, JOIN = Object.keys(DOOR).map(k => { const { x0, x1, z0, z1, along } = DOOR[k], a = along === 'x' ? [x0 - .5, (z0 + z1) / 2] : [(x0 + x1) / 2, z0 - .5], b = along === 'x' ? [x1 + .5, (z0 + z1) / 2] : [(x0 + x1) / 2, z1 + .5], at = p => Object.keys(ROOM).find(r => p[0] > ROOM[r].x0 && p[0] < ROOM[r].x1 && p[1] > ROOM[r].z0 && p[1] < ROOM[r].z1); return [k, at(a), at(b)]; });
/** The one lamp with a shadow is many lamps, one after another. from the shaft: it goes with it. */
export const LIGHTS = {
  table: { pos: V(0, 2.32, 0), to: V(0, 0, .02), color: WARM, wide: 1.18, k: .34, near: .3, bias: -.0012, shaft: true },
  needle: { pos: V(...LAMPS.needle), to: V(-.25, .55, 2.2), color: WARM, wide: 1.28, k: .16, near: .12, bias: -.0012, shaft: true },
  small: { pos: V(), to: V(), color: KERO, wide: 1.36, k: .12, near: .12, bias: -.0014 },
  moon: { pos: V(...LAMPS.moon), to: V(9.4, 0, 3), color: MOON, wide: .30, k: .55, near: 5, bias: -.0004 },
  car: { pos: V(24, 1.3, 9), to: V(8, 1.5, 3), color: 0xfff0d0, wide: .5, k: .8, near: 9, bias: -.0004 },
  cotton: { pos: V(...LAMPS.cotton), to: V(.4, 0, -8.6), color: WARM, wide: 1.22, k: .38, near: .4, bias: -.0012, shaft: true },
  hatch: { pos: V(-13.6, 7.2, -11.9), to: V(-12.4, 0, -10.4), color: 0xb4c6e2, wide: .40, k: 1.1, near: 1.6, bias: -.0006 },
  choir: { pos: V(...LAMPS.choir), to: V(-1.8, .9, 9.6), color: WARM, wide: 1.05, k: .34, near: .4, bias: -.0012, shaft: true },
  // the far ends of the two long rooms have one of their own, or she would walk through grey
  press2: { pos: V(...LAMPS.press2), to: V(-10.3, 0, 2.3), color: WARM, wide: 1.12, k: .34, near: .4, bias: -.0012, shaft: true },
  choir2: { pos: V(...LAMPS.choir2), to: V(-10.2, 0, 7.5), color: WARM, wide: 1.12, k: .30, near: .4, bias: -.0012, shaft: true },
};
const OF = { table: 'table', cotton: 'cotton', gallery: 'moon', press: 'hatch', choir: 'choir' }, FAR = { press: ['press2', e => e.z + 1.6], choir: ['choir2', e => -5.6 - e.x] }; // which lamp has the shadows in which room, and which one behind that line

export class Work {
  static needs = [Shop.needs, Gear.needs, Kin.needs];
  constructor(renderer, assets) {
    Object.assign(this, { renderer, time: 0, storm: 0, dawn: 0, gloom: .5, murk: .3, rebound: 1, run: 1, drum: 0, day: 0, car: 0, light: null, holds: null, seen: '', room: 'table', dims: 1 }); air.uNoise.value ??= noise(); // light: the lamp the story wants, or null: the one of the room she is in. dims: how bright that one is
    const s = this.scene = new T.Scene(); this.fog = s.fog = new T.FogExp2(0x0a0a0b, .012); s.background = new T.Color(0x030406); World.prototype.lights.call(this); this.torch.shadow.mapSize.set(2048, 2048); this.torch.shadow.normalBias = .03; this.sky.color.set(0x8a93a8); this.sky.groundColor.set(0x2a221a); this.face.color.set(0xffd2a0);
    this.shop = new Shop(assets); this.gear = new Gear(assets); this.kin = new Kin(assets); s.add(this.shop.g, this.gear.g, this.kin.g); this.pm = new T.PMREMGenerator(renderer); this.k = 0; this.id = 'table'; this.lamp_ = {};
  }
  beam() { return World.prototype.beam.call(this); }
  /** Limewash all round, one warm lamp above, a window on one side. */
  reflections() { const s = new T.Scene(), put = (g, c, x, y, z) => { const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(...c), side: T.DoubleSide })); o.position.set(x, y, z); s.add(o); }; put(new T.BoxGeometry(9, 3.4, 8), [.035, .031, .026], 0, 0, 0); put(new T.SphereGeometry(.22, 12, 8), [2.2, 1.5, .8], 0, 1.1, .6); put(new T.PlaneGeometry(2.6, 1.6).rotateY(PI / 2), [.10, .14, .22], 4.45, .3, 0); this.scene.environment = this.pm.fromScene(s, 0, .1, 20, { size: 128 }).texture; this.scene.environmentIntensity = .55; this.pm.dispose(); }
  flash() { }
  /** The lamp with the shadow. It never jumps from one place to another while it is bright. */
  lamp(dt) {
    const f = FAR[this.room]; if (f && this.eye) this.far = f[1](this.eye) > (this.far ? -.5 : .5); const want = this.light ?? (f && this.far ? f[0] : OF[this.room]) ?? 'table', g = glow(this.run, this.drum); if (this.id !== want) { this.k -= dt * 7; if (this.k <= 0 || this.jumps) { this.id = want; this.k = this.jumps ? 1 : 0; this.jumps = false; } } else this.k = Math.min(1, this.k + dt * 7);
    const l = LIGHTS[this.id]; if (this.id === 'small') { this.gear.lamp.updateWorldMatrix(true, false); l.pos.setFromMatrixPosition(this.gear.lamp.matrixWorld); l.pos.y -= .16; if (this.aim) l.to.copy(this.aim); } if (this.id === 'car') l.pos.z = -12 + 26 * this.car; const on = l.shaft ? g : this.id === 'small' ? this.gear.flame * (.94 + .06 * Math.sin(this.time * 17) * Math.sin(this.time * 7.3)) : this.id === 'car' ? Math.sin(PI * clamp(this.car, 0, 1)) : this.id === 'moon' ? 1 - .6 * clamp(this.day - 1, 0, 1) : 1; return Object.assign(this.lamp_, l, { k: l.k * this.k * on * this.dims });
  }
  /** Shut doors hide what is behind them. */
  shows() {
    const c = this.eye, now = Object.keys(ROOM).find(k => c.x > ROOM[k].x0 - .2 && c.x < ROOM[k].x1 + .2 && c.z > ROOM[k].z0 - .2 && c.z < ROOM[k].z1 + .2); if (now) this.room = now; const set = new Set([this.room]), opens = k => (k === 'tp' ? this.shop.sewn : this.shop.doors[k]) > .02; for (let i = 0; i < 2; i++) for (const [k, a, b] of JOIN) if (opens(k)) { if (set.has(a) && (i < 1 || a !== this.room)) set.add(b); else if (set.has(b) && (i < 1 || b !== this.room)) set.add(a); } if (this.all) for (const k in ROOM) set.add(k);
    const key = [...set].sort().join(); if (key === this.seen) return; this.seen = key; for (const p of [this.shop, this.gear, this.kin]) p.shows(set);
  }
  update(dt, camera) {
    this.time += dt; air.uTime.value = this.time; air.uFlash.value = 0; air.uVan.value = 0; if (camera) (this.eye ??= V()).setFromMatrixPosition(camera.matrixWorld); this.eye ??= V(0, 1.2, 1); this.shows(); const g = glow(this.run, this.drum), shop = this.shop, gear = this.gear, kin = this.kin; shop.run = gear.run = this.run; shop.light = g; shop.day = this.day; shop.car = this.car; gear.drum = this.drum;
    this.torch.map = null; this.head.intensity = this.boltLight.intensity = 0; const day = clamp(this.day, 0, 1), red = clamp(this.day - 1, 0, 1); this.sky.intensity = .10 + .16 * g + (this.room === 'gallery' ? .10 : this.room === 'press' ? .06 + .14 * day : 0); for (const v of air.uLampOn.value) v.setRGB(0, 0, 0); air.uTorchOn.value = 0;
    // Four without a shadow: the lamp of this room, the one of the next room she can see into, the window or the hatch, and his flame
    const p = this.pool, here = LAMPS[this.room], next = this.room === 'table' ? null : LAMPS.table; p[0].position.set(here[0], here[1] - .25, here[2]); /* under the shade, or the ceiling is brighter than the table */ p[0].color.set(WARM); p[0].distance = 13; p[0].intensity = ({ gallery: 3.2, cotton: 3.6, press: 6 }[this.room] ?? 4.6) * g; p[1].color.set(WARM); p[1].distance = 9; const f = FAR[this.room]; if (f) { const own = this.id === f[0] ? this.k : 0; p[1].position.set(...LAMPS[f[0]]); p[1].position.y -= .25; p[1].distance = 11; p[1].intensity = (3 + 7 * (1 - own)) * g; } else if (next) { p[1].position.set(...next); p[1].intensity = 3.4 * g; } else { p[1].position.set(...LAMPS.needle); p[1].intensity = 2.2 * g; }
    if (this.room === 'press') { p[2].position.set(...LAMPS.hatch); p[2].color.setRGB(.55 + .45 * red, .7 - .35 * red, 1 - .85 * red); p[2].distance = 12; p[2].intensity = (2 + 3 * day) * (1 + shop.hatch); } else { p[2].position.set(13.4, 2, 3.8); p[2].color.set(MOON); p[2].distance = 9; p[2].intensity = this.room === 'gallery' ? 1.6 : 0; }
    gear.lamp.updateWorldMatrix(true, false); p[3].position.setFromMatrixPosition(gear.lamp.matrixWorld); p[3].color.set(KERO); p[3].distance = 5.5; p[3].intensity = 1.5 * gear.flame; shop.update(dt, camera); gear.update(dt, camera); kin.update(dt, camera);
  }
}
