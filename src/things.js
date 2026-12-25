// What stands and hangs in her flat: the telephone, the lamp on her night table, the lamp that sees what moves, a fan, the coats. Measures: src/home-map.js.
import * as T from 'three';
import { FAN, HOOKS, LAMP, NIGHT, PHONE, RAIL } from './home-map.js';
import { PI, Pile, V, baked } from './kit.js';

export class Things {
  static needs = { models: ['v-cargo'], tex: ['w-boards', 'w-boards_n'] };
  /** rings: how hard the bell shakes it, 0..1. hall, night: how bright the two lamps glow. swing: how the coats swing, one number each. turns: how fast the fan runs, looks: where its head points, -1..1, 0 is her bed */
  constructor({ models, tex }) {
    const g = this.g = new T.Group(); Object.assign(this, { rings: 0, hall: 0, night: 1, turns: 1, looks: 0, swing: [0, 0, 0, 0], loose: 0, time: 0, up: 0 }); const plain = (color, more = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...more }), mesh = (geo, m, to = g, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); to.add(o); return o; };
    const own = n => { const o = tex[n].clone(); o.wrapS = o.wrapT = T.RepeatWrapping; o.repeat.set(.8, .8); o.needsUpdate = true; return o; }, wood = new Pile(), table = ({ at: [x, z], w, d, h }) => { wood.box(x, h - .012, z, w, .024, d); wood.box(x, h - .09, z, w - .05, .12, d - .05); for (const i of [-1, 1]) for (const j of [-1, 1]) wood.box(x + i * (w / 2 - .03), h / 2, z + j * (d / 2 - .03), .034, h, .034); }; table(NIGHT); table(PHONE); wood.box(RAIL.x + .03, RAIL.y + .02, -1.3, .02, .09, 1.05); wood.box(FAN[0], .44, FAN[2], .4, .03, .4); wood.box(FAN[0] - .19, .7, FAN[2], .03, .5, .4); for (const i of [-1, 1]) for (const j of [-1, 1]) wood.box(FAN[0] + i * .17, .22, FAN[2] + j * .17, .03, .44, .03);
    mesh(wood.geometry(), plain(0x7d6248, { map: own('w-boards'), normalMap: own('w-boards_n') }));
    // The telephone: what stands, what she lifts, and the wire between them
    const black = plain(0x1b1a19, { roughness: .28 }), p = this.phone = new T.Group(); mesh(new T.CylinderGeometry(.062, .11, .085, 4).rotateY(Math.PI / 4).scale(1.05, 1, .85), black, p, 0, .045); mesh(new T.CylinderGeometry(.042, .046, .02, 24).rotateX(.7), plain(0xb9ae94), p, 0, .062, .058); const r = this.receiver = new T.Group(); mesh(new T.CapsuleGeometry(.014, .16, 6, 12).rotateZ(Math.PI / 2), black, r, 0, .02); for (const s of [-1, 1]) mesh(new T.CylinderGeometry(.03, .026, .035, 20), black, r, s * .092, 0); r.position.y = .115; p.add(r); g.add(p); this.place();
    // The lamp from the filling station, and the one beside her bed
    this.bulb = plain(0xffffff, { emissive: 0xffdca8, emissiveIntensity: 0 }); mesh(new T.BoxGeometry(.12, .16, .06), plain(0x55524a), g, LAMP[0], LAMP[1] + .04, LAMP[2] + .1); mesh(new T.SphereGeometry(.05, 20, 14), this.bulb, g, LAMP[0], LAMP[1], LAMP[2] + .04).castShadow = false; this.shade = plain(0xd8c49c, { emissive: 0xffb870, emissiveIntensity: 0, side: T.DoubleSide }); const [nx, nz] = NIGHT.at; mesh(new T.CylinderGeometry(.07, .12, .15, 24, 1, true), this.shade, g, nx - .06, NIGHT.h + .3, nz - .04).castShadow = false; mesh(new T.CylinderGeometry(.012, .05, .24, 16), plain(0x6b5a3a), g, nx - .06, NIGHT.h + .12, nz - .04);
    // The fan: a foot, a cage that looks round the room, three blades
    { const steel = plain(0x9aa39a, { roughness: .4, metalness: .5 }), o = new T.Group(), f = this.fan = new T.Group(), b = this.blades = new T.Group(); o.position.set(FAN[0], .455, FAN[2]); mesh(new T.CylinderGeometry(.09, .1, .025, 24), steel, o, 0, .012); mesh(new T.CylinderGeometry(.011, .014, FAN[1] - .455, 12), steel, o, 0, (FAN[1] - .455) / 2); f.position.y = FAN[1] - .455; mesh(new T.CylinderGeometry(.04, .045, .1, 16).rotateX(PI / 2), steel, f, 0, 0, -.05); for (const z of [.02, .07]) mesh(new T.TorusGeometry(.17, .003, 6, 40), steel, f, 0, 0, z); for (let i = 0; i < 18; i++) mesh(new T.CylinderGeometry(.0014, .0014, .17, 5).translate(0, .085, 0), steel, f, 0, 0, .075).rotation.z = i * PI / 9; for (let i = 0; i < 3; i++) { const l = mesh(new T.BoxGeometry(.085, .12, .004).rotateY(.5).translate(0, .085, 0), plain(0x4f6a62, { roughness: .5 }), b); l.rotation.z = i * PI * 2 / 3; } b.position.z = .045; f.add(b); o.add(f); g.add(o); }
    // The coats. The third hook is hers
    this.coats = HOOKS.map((z, i) => { const o = new T.Group(); o.position.set(RAIL.x - .05, RAIL.y, z); g.add(o); const src = i === 2 ? null : baked({ scene: models['v-cargo'].scene.getObjectByName(['rain', 'rain'][i]) ?? models['v-cargo'].scene }); if (src?.length) { const m = mesh(src[0].geometry, src[0].material.clone(), o); src[0].geometry.computeBoundingBox(); const c = src[0].geometry.boundingBox; m.position.set(-(c.min.x + c.max.x) / 2, -c.max.y, -(c.min.z + c.max.z) / 2); m.scale.setScalar(1); if (!i) m.material.color?.multiplyScalar(.35); } else mesh(new T.BoxGeometry(.14, .75, .42).translate(0, -.42, 0), plain(0x6b4a2c), o); return o; });
  }
  /** A coat hangs where he hung, and nobody is in it. */
  last(on) { this.empty = on; }
  /** The plug lies there. null lets go of it. */
  lays(p) { this.held = p; }
  /** The receiver is somewhere else: a point in the world and how it is turned. null: on its cradle. */
  lifts(p, turn) { this.lifted = p && { p, turn }; if (!p) this.receiver.position.set(0, .115, 0), this.receiver.rotation.set(0, 0, 0); }
  /** Her own jacket hangs on the third hook. */
  jacket(on) { this.coats[2].visible = on; }
  /** The telephone stands here: a point in the world and which way its dial looks. Without: on its table in the hall. */
  place(at = V(PHONE.at[0], PHONE.h, PHONE.at[1]), yaw = PI / 2) { this.phone.position.copy(at); this.phone.rotation.set(0, yaw, 0); }
  update(dt) {
    this.time += dt; const t = this.time; this.bulb.emissiveIntensity = this.hall * 14; this.shade.emissiveIntensity = this.night * 1.1; if (this.lifted) { const { p, turn } = this.lifted, r = this.receiver; this.phone.updateWorldMatrix(true, false); this.phone.worldToLocal(r.position.copy(p)); if (turn) r.quaternion.copy(this.phone.getWorldQuaternion(new T.Quaternion()).invert()).multiply(turn); } else { this.receiver.position.y = .115 + this.rings * .003 * Math.sin(t * 190); this.receiver.rotation.z = this.rings * .03 * Math.sin(t * 170); } this.blades.rotation.z -= this.turns * 34 * dt; this.fan.rotation.y = 2.55 + this.looks * .62; this.coats.forEach((o, i) => { o.rotation.x = this.swing[i] * Math.sin(t * 3.1 + i); });
  }
}
