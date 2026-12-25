// Whom he has killed he keeps. The next time she comes by here she hangs there herself, in her own jacket, and her head only turns while nobody looks.
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Pile } from './kit.js';
import { HANG } from './map.js';

const V = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => v < a ? a : v > b ? b : v, around = a => Math.atan2(Math.sin(a), Math.cos(a));
const HOOK = 2.9, UP = V(0, 1, 0), to = V(), dir = V(), front = V(), turn = new T.Quaternion(); // everybody hangs from a point that high: the hooks of the rail are there, and on a cross it is only a number
export const MOST = 3; // of her in one place. After that the oldest one goes

/** A cross at x, z that looks at the point she will come from. up: how much higher than usual */
export const cross = (x, z, tx, tz, up = 0) => [x, z, Math.atan2(tx - x, tz - z), up];

export class Kept {
  static needs = { tex: ['c-wood', 'c-wood_n', 'c-wood_r'] };
  /** list: { o, cross, head, n, spot }, the oldest first. told: she has said whose jacket that is. */
  list = []; told = false; hidden = false;
  constructor(whole, { tex }) {
    const wood = new Pile(), { k, breathing } = whole; wood.box(0, -2.75, -.085, .115, 4.3, .1); /* the lower half is under the ground, or in the maize */ wood.bar([-.83, HANG.bar - HOOK, 0], [.83, HANG.bar - HOOK, 0], .034);
    const cross = wood.geometry(), m = new T.MeshStandardMaterial({ map: tex['c-wood'], normalMap: tex['c-wood_n'], roughnessMap: tex['c-wood_r'], color: 0x8d877c });
    Object.assign(whole, { k: 1, breathing: 0 }); whole.update([{}, {}], [0, 0], 0, 0, 0); // the way she hangs on a bar
    this.all = Array.from({ length: MOST }, () => {
      const o = new T.Group(), body = clone(whole.g), post = new T.Mesh(cross, m), hand = body.getObjectByName(whole.R.bones.hand.name); for (const c of hand.children.filter(c => !c.isBone)) hand.remove(c); // without her torch
      body.traverse(c => { if (!c.isMesh) return; const n = c.geometry.index.count; c.onBeforeRender = c.onBeforeShadow = () => c.geometry.setDrawRange(0, n); /* her own body, which this belongs to, hides itself from her eyes */ c.castShadow = c.receiveShadow = c.frustumCulled = true; c.boundingSphere = new T.Sphere(V(0, 1, 0), 1.3); c.visible = c.name !== 'hair'; });
      post.castShadow = post.receiveShadow = true; body.position.y = HANG.lift - HOOK; o.add(body, post); return { o, cross: post, head: body.getObjectByName('head'), rest: body.getObjectByName('head').quaternion.clone(), look: 0 };
    }); Object.assign(whole, { k, breathing });
  }
  /** He has killed her in scene n of this place. place.kept(n) knows where he puts her then, the first time, the second time and so on: [x, z, which way she looks, how much higher than usual], or { at(o) } for whatever moves (false: she is not to be seen herself), with take(on) if somebody has to make room. */
  add(place, n) {
    const spot = place.kept?.(n)[this.list.filter(l => l.n === n).length]; if (!spot) return; const l = this.list.length < MOST ? this.all.find(l => !this.list.includes(l)) : this.off(this.list[0]);
    this.list.push(Object.assign(l, { n, spot, look: 0, near: false })); place.world.scene.add(l.o); l.o.position.set(0, HOOK, 0); l.o.rotation.set(0, 0, 0); l.cross.visible = !spot.take; /* on the rail there is a bar already */ spot.take?.(true);
    if (Array.isArray(spot)) { const [x, z, yaw, up = 0] = spot; l.o.position.set(x, HOOK + up, z); l.o.rotation.y = yaw; l.box = place.map.BOXES; l.box[l.key = 'kept' + this.all.indexOf(l)] = [x, z, .14, .14, 0]; /* she can walk into it, and nobody walks round it */ }
  }
  off(l) { this.list = this.list.filter(o => o !== l); l.o.removeFromParent(); l.spot.take?.(false); if (l.box) delete l.box[l.key]; l.box = null; return l; }
  /** Once, in every place, so that its shaders are made before anybody plays. */
  shows(scene) { const { o } = this.all[0]; o.visible = true; if (scene) scene.add(o); else o.removeFromParent(); }
  clear() { for (const l of [...this.list]) this.off(l); this.hidden = false; }
  /** Gives back the one she has just come close to, or null. reach: metres */
  update(dt, camera, shown, reach = 7, at = camera.position) {
    let met = null; camera.getWorldDirection(dir);
    for (const l of this.list) {
      l.o.visible = shown && !this.hidden; if (!l.o.visible) continue; if (l.spot.at?.(l.o) === false) continue; to.copy(l.o.position); to.y -= HOOK - 1.8; to.sub(camera.position); const d = to.length(), c = to.dot(dir) / d; if (d < reach && c > .8 && !l.near) { l.near = true; met = l; }
      if (c < .5) { front.set(0, 0, 1).applyQuaternion(l.o.quaternion); const a = clamp(around(Math.atan2(at.x - l.o.position.x, at.z - l.o.position.z) - Math.atan2(front.x, front.z)), -1.15, 1.15); l.look += clamp(a - l.look, -1.6 * dt, 1.6 * dt); l.head.quaternion.copy(l.rest).premultiply(turn.setFromAxisAngle(UP, l.look)); }
    } return met;
  }
}
