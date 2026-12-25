// The farmhouse from outside and in: the yard, dry lightning, her van before the porch, and one lamp with a shadow that is four lamps, one after another.
import * as T from 'three';
import { Corn } from './corn-world.js';
import { Don } from './don.js';
import { Farm } from './farm.js';
import { CHAIR, HANGS, LAMP, NEW, OLD, PORCH, VAN } from './house-map.js';
import { LIT, PI, V, air, baked, clamp, lerp, noise, seeds, soft, spark } from './kit.js';
import { dice, phone } from './load.js';
import { photograph } from './photo.js';
import { Sets } from './sets.js';
import { Glass, Tennis } from './tennis.js';
import { pinwheel } from './wheel.js';
import { World } from './world.js';

const COLD = 0xb9cdff, BOLT = V(.44, .185, 1).normalize(), front = (s, d) => V(s.screen[0] + Math.sin(s.yaw) * d, s.screen[1], s.screen[2] + Math.cos(s.yaw) * d); // BOLT: low enough to come in under the roof of the porch, and through the big window as far as her knees
/** What the one lamp with a shadow can be. Without any of these it is the torch in her hand. */
export const LAMPS = {
  van: { pos: V(...LAMP), to: V(-.05, 1.25, 0), color: 0xffe6c0, wide: .27, k: .40, near: .6, bias: -.0002 },
  old: { pos: front(OLD, .05), to: front(OLD, 6).setY(1.15), color: 0xb7ccff, wide: 1.24, k: .17, near: .3, bias: -.0006 },
  fresh: { pos: front(NEW, .05), to: front(NEW, 5).setY(.95), color: 0xcbdaff, wide: 1.26, k: .22, near: .31, bias: -.0006 },
};

export class House {
  static needs = [Farm.needs, Sets.needs, Don.needs, { models: ['w-van', 'w-grass', 'w-straw'], tex: ['s-dirt', 's-dirt_n', 'j-kids-masks', 'j-photo'] }];
  constructor(renderer, assets) {
    const { models, tex } = assets; Object.assign(this, { renderer, models, tex, time: 0, storm: 0, dawn: 0, gloom: .5, lamps: 1, hazard: 0, blink: 0, wind: .4, job: 'van', strokes: [], dark: 0, level: 1, moon: 1 }); air.uNoise.value ??= noise(); // job: which of LAMPS burns, or null. dark: 1 no light in the whole house. moon: how much night comes in through the curtains
    const s = this.scene = new T.Scene(); this.fog = s.fog = new T.FogExp2(0x070a10, .012); s.background = new T.Color(0x04070c); World.prototype.lights.call(this); this.torch.shadow.mapSize.set(2048, 2048); this.beam_ = this.torch.map; this.round = this.disc();
    const b = this.boltLight; b.color.set(COLD); b.target.position.set(-3.6, 1.1, -3.4); b.position.copy(b.target.position).addScaledVector(BOLT, 24); Object.assign(b.shadow.camera, { left: -7.5, right: 7.5, top: 4.5, bottom: -4.5, near: 1, far: 40 }); b.shadow.camera.updateProjectionMatrix(); this.sky.color.set(0x7f9ccc); this.sky.groundColor.set(0x0d0d0f);
    this.face.color.set(0xd3e2ff); this.pool.forEach((p, i) => { p.distance = [9, 7, 9, 6][i]; p.color.set([0xb4c9ff, 0xcbdaff, 0x9fb8ea, 0xffd9a4][i]); p.position.set(...[[-4.3, 1.75, -4.6], [-5.5, 1.3, -4.9], [-2.35, 1.6, -.75], [0, .35, -.7]][i]); }); // what comes back from ceiling and walls, the window, and her headlights through the open door
    this.u = { ...air, uGo: { value: 0 }, uMoon: { value: V(.5, .4, -.7).normalize() }, uMoonK: { value: .16 }, uBolt: { value: new T.Vector2(BOLT.x, BOLT.z).normalize() } };
    Corn.prototype.dome.call(this); this.yard(); this.motes(); Corn.prototype.car.call(this); this.vanAt();
    this.farm = new Farm(assets); this.sets = new Sets(assets); this.don = new Don(assets); this.don.g.position.set(CHAIR[0], 0, CHAIR[1]); this.don.g.rotation.y = PI; s.add(this.farm.g, this.sets.g, this.don.g);
    const toy = this.toy = pinwheel(new T.MeshStandardMaterial({ map: tex['j-kids-masks'], vertexColors: true, side: T.DoubleSide, color: 0xa08c74, roughness: .55, metalness: .25 })); toy.position.set(CHAIR[0] + .02, .665, CHAIR[1] - .05); toy.rotation.set(-.05, -2.62, .13); toy.visible = false; const photo = photograph(tex['j-photo'], .30); photo.position.set(...HANGS); photo.rotation.set(0, -PI / 2, .022); s.add(toy, photo); // what he leaves in the chair. It stands in the cushion, where the old man sat
    this.tennis = new Tennis(); this.old = new Glass(this.sets.glass[0], this.tennis.tex, 0); this.fresh = new Glass(this.sets.glass[1], this.tennis.tex, 1); this.pm = new T.PMREMGenerator(renderer);
  }
  beam() { return World.prototype.beam.call(this); }
  /** Light without a pattern: a picture tube, a headlamp. */
  disc() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 2, 64, 64, 63); for (const [s, v] of [[0, 255], [.55, 236], [.82, 150], [1, 0]]) f.addColorStop(s, `rgb(${v},${v},${v})`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  reflections() { Corn.prototype.reflections.call(this); this.scene.environmentIntensity = .5; }
  /** Dry lightning. long: how many seconds it goes on, in four strokes */
  flash(k = 1, long = .55) { this.strokes = [[0, 1], [.16, .75], [.42, .95], [.74, .5]].map(([t, v]) => ({ at: this.time + t * long, v: v * k, long })); this.boltLight.shadow.needsUpdate = true; this.shade = 9; }
  /** How bright it is out there just now. */
  get lightning() { let f = 0; for (const s of this.strokes) if (this.time >= s.at) f = Math.max(f, s.v * Math.exp(-Math.max(0, this.time - s.at - .09) * 4.5 / s.long)); return f; } // each stroke stands for a moment, or nobody sees anything by it

  // ---------- outside -------------------------------------------------------------------------------------------------------------------
  yard() {
    const { tex } = this, g = new T.PlaneGeometry(150, 150, 200, 200).rotateX(-PI / 2).translate(0, -.012, 12), p = g.attributes.position, c = new Float32Array(p.count * 3), wave = (x, z) => .5 + .25 * Math.sin(x * .9 + 1.7 * Math.sin(z * .43)) + .25 * Math.sin(z * 1.3 + x * .37);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), path = Math.exp(-((x / .75) ** 4)) * soft(z, 1.5, 3) * (1 - soft(z, 14, 17)), rut = Math.exp(-(((Math.abs(x) - .75) / .3) ** 2)) * soft(z, 12, 16), k = .50 + .20 * wave(x, z) + .26 * path + .16 * rut; p.setY(i, z < 2.4 && z > -9 && x > PORCH.x0 - 1 && x < PORCH.x1 + 1 ? -.06 : -.012 + .025 * wave(x * 2, z * 2) * (1 - path) - .03 * rut + .5 * soft(Math.hypot(x, z - 8), 26, 60) * wave(x * .2, z * .2)); c.set([k, k * .92, k * .80], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
    const own = t => { const o = t.clone(); o.wrapS = o.wrapT = T.RepeatWrapping; o.repeat.set(68, 68); o.anisotropy = 8; o.needsUpdate = true; return o; }, e = new T.Mesh(g, new T.MeshStandardMaterial({ map: own(tex['s-dirt']), normalMap: own(tex['s-dirt_n']), normalScale: new T.Vector2(1.6, 1.6), vertexColors: true, roughness: 1 })); e.receiveShadow = true; this.scene.add(e);
    const roll = dice(29), o = new T.Object3D(), many = (n, dim, list) => { const b = baked(this.models[n])[0], m = b.material.clone(); m.color.multiplyScalar(dim); const q = new T.InstancedMesh(b.geometry, m, list.length); list.forEach(([x, z, k], i) => { o.position.set(x, -.015, z); o.rotation.set(0, roll() * 6.3, 0); o.scale.setScalar(k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.receiveShadow = true; q.frustumCulled = false; this.scene.add(q); }, off = (x, z) => Math.abs(x) > 1.05 + .5 * roll() && !(z > 13.5 && Math.abs(x) < 1.6) && z > 2.75;
    const spread = (n, wide, deep, from) => Array.from({ length: n }, () => [(roll() - .5) * wide, from + roll() * deep]).filter(([x, z]) => off(x, z)), edge = Array.from({ length: 90 }, () => { const x = lerp(PORCH.x0, PORCH.x1, roll()); return [x, 2.6 + roll() * .5]; }).filter(([x]) => Math.abs(x) > 1.4), post = [[-7.6, 2.6], [4.2, 2.7]].flatMap(([x, z]) => Array.from({ length: 16 }, () => [x + (roll() - .5) * 1.8, z + (roll() - .5) * 1.4]));
    many('w-grass', .62, [...spread(phone ? 260 : 620, 30, 26, 2.8).map(([x, z]) => [x, z, .6 + roll() * 1.1]), ...edge.map(([x, z]) => [x, z, .9 + roll() * 1.3]), ...post.map(([x, z]) => [x, z, 1 + roll() * 1.3])]); many('w-straw', .7, spread(170, 16, 14, 2.6).map(([x, z]) => [x, z, .8 + roll()]));
  }
  /** Dust: in the headlights outside, before the picture inside. */
  motes() {
    const roll = dice(31), n = phone ? 220 : 620, g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: n * 3 }, roll), 3)); const m = new T.Points(g, spark(`uniform float uTime; varying vec3 c; ${LIT} void main() { vec3 s = position * 9. + vec3(sin(uTime * .21 + position.z * 9.), -uTime * .03, cos(uTime * .17 + position.x * 9.)) * .5, w = cameraPosition + mod(s - cameraPosition, 9.) - 4.5; float d = distance(w, cameraPosition), in_ = step(w.z, -.1); vec3 e = w - uLampAt[0], f = w - uLampAt[1]; c = (mix(lit(w) * .16, uLampOn[0] / (.35 + dot(e, e)) + uLampOn[1] / (.35 + dot(f, f)), in_)) * step(.02, w.y) * step(mix(9., 2.5, in_), w.y * -1. + mix(9., 5., in_)) * position.y * smoothstep(.25, .8, d) * smoothstep(4.5, 3.2, d); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(10. / -v.z, 1., 4.); }`, 'varying vec3 c; void main() { gl_FragColor = vec4(c * smoothstep(.5, 0., length(gl_PointCoord - .5)), 1.); }')); m.frustumCulled = false; this.dust = m; this.scene.add(m);
  }
  /** Her van, nose to the house. out: she sees it from outside */
  vanAt(x = VAN[0], z = VAN[1], out = true) { this.van_.visible = out; this.van_.position.set(x, 0, z); this.head.position.set(x - .6, .84, z - 2.7); this.head.target.position.set(x - .2, .95, z - 22); this.head.target.updateMatrixWorld(); air.uVanAt.value.set(x, .84, z - 2.7); }

  // ---------- every picture -------------------------------------------------------------------------------------------------------------
  /** The lamp for the director, D.lamp, as bright as it is right now, or null: her torch. */
  lamp() { const l = LAMPS[this.job]; if (!l) return null; const k = this.job === 'van' ? this.lamps : this[this.job].k; return Object.assign(this.lamp_ ??= {}, l, { k: l.k * k * this.level }); }
  update(dt, camera, match) {
    this.time += dt; const t = this.time, u = this.u, in_ = camera ? 1 - soft(camera.position.z, -.4, .5) : 0; air.uTime.value = t; u.uGo.value += dt * .5; this.old.step(dt, t); this.fresh.step(dt, t); if (match && (this.old.u.uOn.value > 0 || this.fresh.u.uOn.value > 0)) this.tennis.draw(match, t);
    const f = this.lightning; air.uFlash.value = f; this.boltLight.intensity = 9 * f; if (this.shade > 0 && f > .02) { this.shade--; this.boltLight.shadow.needsUpdate = true; } /* he moves while it lasts */
    const house = 1 - this.dark, torch = this.job ? 0 : 1; this.sky.intensity = lerp(.15, .026 * this.moon + .035 * house, in_) + (.9 - .3 * in_) * f; this.torch.map = this.job ? this.round : this.beam_; this.head.intensity = (1 - in_) * this.lamps * this.fill; air.uVan.value = this.lamps * (1 - in_);
    const a = this.old.k * (this.sets.old.visible ? 1 : 0), b = this.sets.fresh.visible ? this.fresh.k : 0; const p = this.pool[0]; if (in_ > .5) { p.position.set(-4.3, 1.75, -4.6); p.color.set(0xb4c9ff); p.intensity = 3.4 * a; } else { p.position.set(camera.position.x, 1.95, -.5); p.color.set(0xffe9c8); p.intensity = 1.5 * this.lamps * (1 - soft(camera.position.z, 1.5, 9)) * (1 - this.farm.door); } /* outside it is what the white front throws back at her. It stands behind the door, so the door itself gets none of it */ this.pool[1].intensity = 3.6 * b; this.pool[2].intensity = (.8 * this.moon + 11 * f) * (this.farm.broken ? .3 : 1); /* he goes out right through it */ for (const o of this.farm.lace ?? []) o.material.emissive.setRGB(.030, .040, .062).multiplyScalar(this.moon + 26 * f);
     this.pool[3].intensity = .8 * this.lamps * this.farm.door * in_; air.uLampAt.value[0].copy(LAMPS.old.pos); air.uLampAt.value[1].copy(LAMPS.fresh.pos); air.uLampOn.value[0].setRGB(.05, .062, .085).multiplyScalar(a * in_); air.uLampOn.value[1].setRGB(.08, .09, .11).multiplyScalar(b * in_); for (const i of [2, 3]) air.uLampOn.value[i].setRGB(0, 0, 0);
    for (const e of this.eyes) e.material.color.setRGB(.05 + 24 * this.lamps, .05 + 20 * this.lamps, .05 + 14 * this.lamps); for (const e of this.winks) e.material.color.setRGB(.02, .01, 0); const q = this.torch; air.uTorch.value.copy(q.position); air.uTorchDir.value.copy(q.target.position).sub(q.position).normalize(); air.uTorchOn.value = torch * Math.min(1.2, q.intensity / 48);
    if (this.toy.visible) this.toy.fan.rotation.z -= dt * this.turning; this.farm.wind = this.wind; this.farm.update(dt); this.sets.update(dt); this.don.update(dt);
  }
  /** How fast the wind from the broken window turns the toy: in gusts, and now and then almost not at all. */
  get turning() { const t = this.time; return 1.2 + 11 * this.farm.gust * (.5 + .5 * Math.sin(t * .9)) * (.7 + .3 * Math.sin(t * 2.7 + 1)); }
  fill = 5; // the second headlamp. Without a shadow it takes the black out of hers
}
