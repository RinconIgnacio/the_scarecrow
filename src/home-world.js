// Her flat at night: a lamp that only sees what moves, a street lamp through the curtain, and for once a morning.
import * as T from 'three';
import { Bunk } from './bunk.js';
import { Flat } from './flat.js';
import { BEDROOM, LAMP, NIGHT, STREET, WINDOW } from './home-map.js';
import { PI, V, air, lerp, noise } from './kit.js';
import { Things } from './things.js';
import { pinwheel } from './wheel.js';
import { World } from './world.js';

const c = v => new T.Color(v), WARM = c(0xffd2a0), COOL = c(0x8fa8d8), DAWN = c(0xffdcb0), NIGHTS = c(0x7f95c4), DAYS = c(0xc9cfd6), WHEELS = V(-.5, 1.05, -7.5);
/** The one lamp with a shadow is four lamps, one after another. */
export const LAMPS = {
  hall: { pos: V(LAMP[0], LAMP[1] - .01, LAMP[2] - .08), to: V(.1, .5, -7), color: 0xffd9a0, wide: .95, k: .24, near: .3, bias: -.0008 },
  night: { pos: V(NIGHT.at[0] - .06, NIGHT.h + .34, NIGHT.at[1] - .04), to: V(.5, .3, -5.9), color: 0xffbe78, wide: 1.32, k: .10, near: .2, bias: -.001 },
  street: { pos: V(...STREET), to: V(BEDROOM.x0, 1.45, (WINDOW.z0 + WINDOW.z1) / 2), color: 0xa9c0ea, wide: .33, k: .9, near: 3.0, bias: -.0004 },
  sun: { pos: V(-6.4, 3.6, -5.2), to: V(.1, .55, -6.9), color: 0xffc98c, wide: .27, k: 1.9, near: 4, bias: -.0004 },
};

export class Home {
  static needs = [Flat.needs, Bunk.needs, Things.needs, { tex: ['j-kids-masks'] }];
  constructor(renderer, assets) {
    Object.assign(this, { renderer, time: 0, storm: 0, dawn: 0, gloom: .5, hall: 0, night: 0, street: 1, porch: 0, sun: 0, side: 0, strokes: [] }); air.uNoise.value ??= noise(); // hall, night, street, sun: how bright each lamp is, 0..1. side: the little light on the pinwheel
    const s = this.scene = new T.Scene(); this.fog = s.fog = new T.FogExp2(0x05070b, .01); s.background = new T.Color(0x04060a); World.prototype.lights.call(this); this.torch.shadow.mapSize.set(2048, 2048); this.torch.shadow.normalBias = .035; this.beam_ = this.torch.map; this.sky.color.set(0x7f95c4); this.sky.groundColor.set(0x14110e); this.face.color.set(0xd3dcf2);
    this.pool.forEach((p, i) => { p.color.set([0xffd2a0, 0xffbe78, 0x8fa8d8, 0xb9c8e6][i]); p.distance = [7, 5, 5, 1.6][i]; p.position.set(...[[.45, 2.0, -1.0], [NIGHT.at[0], 1.1, NIGHT.at[1]], [-1.5, 1.7, -6.5], [-.5, 1.05, -7.5]][i]); });
    this.flat = new Flat(assets); this.bunk = new Bunk(assets); this.things = new Things(assets); const w = this.wheel = pinwheel(new T.MeshStandardMaterial({ map: assets.tex['j-kids-masks'], vertexColors: true, side: T.DoubleSide, color: 0x8f7b66, roughness: .66, metalness: 0 })); w.visible = false; s.add(this.flat.g, this.bunk.g, this.things.g, w); this.pm = new T.PMREMGenerator(renderer);
  }
  beam() { return World.prototype.beam.call(this); }
  /** What a room like this throws back: dark walls, one window, one lamp. */
  reflections() { const s = new T.Scene(), put = (g, c, x, y, z) => { const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(...c), side: T.DoubleSide })); o.position.set(x, y, z); s.add(o); }; put(new T.BoxGeometry(4, 2.5, 4), [.012, .012, .015], 0, 0, 0); put(new T.PlaneGeometry(1.2, 1.2).rotateY(PI / 2), [.35, .45, .7], -1.95, .2, .4); put(new T.PlaneGeometry(.9, 2), [.16, .11, .06], .3, 0, 1.95); this.scene.environment = this.pm.fromScene(s, 0, .1, 20, { size: 128 }).texture; this.scene.environmentIntensity = .4; this.pm.dispose(); }
  flash() { }
  /** Which of them has the shadow just now: the one she would notice. */
  lamp() { const id = this.sun ? 'sun' : this.hall > .02 && !(this.night > .02 && this.inside) ? 'hall' : this.night > .02 ? 'night' : 'street'; return Object.assign(this.lamp_ ??= {}, LAMPS[id], { k: LAMPS[id].k * this[id] * (id === 'street' && this.bunk.dome.visible ? 1 - .58 * this.bunk.cover : 1) }); /* through one layer of wool, straight before her eyes */ }
  update(dt, camera) {
    this.time += dt; air.uTime.value = this.time; air.uFlash.value = 0; air.uVan.value = 0; if (camera) this.inside = camera.position.z < -4.1; const l = this.lamp(), hall = this.hall, night = this.night, on = l.color; this.torch.map = null; this.head.intensity = 0; this.boltLight.intensity = 0; this.sky.intensity = .05 + .11 * this.street + 1.3 * this.sun; this.sky.color.lerpColors(NIGHTS, DAYS, this.sun);
    { const [a, , b] = this.pool, dim = this.street * (1 - hall); a.intensity = 5 * hall + 1.7 * dim + 5 * this.sun; a.color.copy(WARM).lerp(COOL, dim).lerp(DAWN, this.sun); /* with its lamp out the hall keeps a little of the street: whoever stands in the doorway stands before something */ b.color.lerpColors(COOL, DAWN, this.sun); b.distance = 5 + 4 * this.sun; } this.pool[1].intensity = 1.5 * night; this.pool[2].intensity = (1.1 - 1.05 * (this.bunk.dome.visible ? this.bunk.cover : 0)) * this.street + 9 * this.sun; { const p = this.pool[3], k = Math.min(1, this.side * 3); p.position.set(2.5, 1.25, -6.6).lerp(WHEELS, k); p.distance = 6 - 4.4 * k; p.intensity = lerp(5 * this.street * (1 - .9 * this.bunk.cover), this.side, k); } /* what the bright wall throws back on her left side, and on whatever comes up there: from behind that wall, so it never shines on the wall itself. With the pinwheel it goes over to that */ this.things.hall = hall; this.things.night = night; for (const v of air.uLampOn.value) v.setRGB(0, 0, 0); air.uTorchOn.value = 0; this.on = on;
    this.flat.day = this.sun; this.flat.update(dt); this.bunk.update(dt); this.things.update(dt);
  }
}
