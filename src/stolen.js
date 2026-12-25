// What he has brought home from the farmhouse: the old man, and his television. It stands on its head, so that it is the right way up for somebody who hangs from a beam, and it runs as long as the mill has power.
import { Match } from './house-map.js';
import { PI, V, clamp } from './kit.js';
import { SPOT } from './layout.js';
import { Sets } from './sets.js';
import { Glass, Tennis } from './tennis.js';

const [HX, , HZ] = SPOT.roost, AT = [19.95, -8.75], BOX = .54, HIGH = 1.09, COLD = 0xb7ccff; // the empty corner, the carton it stands on, and how far it is from the feet of the set to its top
export class Stolen {
  static needs = Sets.needs;
  constructor(assets, zone, head) {
    const sets = this.sets = new Sets(assets), { old, ring } = sets; this.match = new Match(); this.tennis = new Tennis(); this.glass = new Glass(sets.glass[0], this.tennis.tex, 0).put(false); this.time = 0; this.live = false;
    old.position.set(AT[0], BOX + HIGH, AT[1]); old.rotation.set(0, Math.atan2(HX - AT[0], HZ - AT[1]), PI); zone.add(old); old.updateWorldMatrix(true, true); this.at = sets.glass[0].getWorldPosition(V()); this.to = V(HX, 2.7, HZ); this.from = this.at.clone().addScaledVector(V(AT[0] - HX, 0, AT[1] - HZ).normalize(), .25); /* from inside the tube, or the floor right before it burns */
    const { box } = sets; box.removeFromParent(); box.position.set(AT[0], BOX / 2, AT[1]); box.rotation.set(0, old.rotation.y + .2, 0); box.visible = true; zone.add(box);
    ring.position.set(20.86, 1.62, HZ + .24); ring.rotation.set(0, 0, PI / 2 - .2); ring.visible = true; zone.add(ring);
    const { bundle } = sets; bundle.position.set(HX - .14, 2.98, HZ - 1); bundle.rotation.set(0, .6, -PI / 2); bundle.visible = true; zone.add(bundle); /* and its owner, in his blanket, by the feet, beside the one who sleeps there. Both can see the picture */
    this.head = head; this.van = null;
  }
  /** power: whether the mill has any. Gives back what is heard, 'hit' or 'bounce'. */
  update(dt, power) {
    this.time += dt; if (power !== this.live) { this.live = power; this.glass.on = power; this.glass.mess = 0; } const { glass } = this; glass.step(dt, this.time); if (!glass.on) return null; const e = this.match.step(dt); this.tennis.draw(this.match, this.time); return e;
  }
  /** While she is near, the lamp of her van, which nobody sees from in here, is the light that comes out of the picture. near: 0..1 */
  light(near) {
    const { head: h } = this, l = h.target.position; if (!near) { if (this.van) { h.position.copy(this.van.from); l.copy(this.van.to); h.angle = this.van.angle; h.distance = this.van.distance; h.target.updateMatrixWorld(); this.van = null; } return; }
    this.van ??= { from: h.position.clone(), to: l.clone(), angle: h.angle, distance: h.distance }; h.position.copy(this.from); l.copy(this.to); h.target.updateMatrixWorld(); h.color.set(COLD); h.angle = 1.15; h.distance = 11; h.intensity = 34 * this.glass.k * clamp(near, 0, 1);
  }
}
