import { Cab } from './cab.js';
import { D, V, around, clamp, her, player, renderer } from './director.js';
import { EYE } from './player.js';
import { Teo } from './teo.js';

// Behind the wheel. One cab for every place with a van she can sit in: her eyes, her arms and the way she looks go where the van goes.
const HIGH = 1.68, AHEAD = 1.25, LEFT = .4, seat = { walk: (x, z) => [x, z] }; // her eyes against the middle of the van, and a map that pushes nobody out of a chair
let cab = null, teo = null; const rim = [V(), V()];
export const van = {
  needs: Cab.needs, x: 0, z: 0, yaw: Math.PI, speed: 0, turn: 0, seated: false, get cab() { return cab; },
  build(assets) { cab ??= new Cab(renderer, assets); },
  /** In she gets. look: how far she can turn her head either way. */
  sit(scene, x, z, yaw, look = 1.5) {
    scene.add(cab.g); cab.g.visible = this.seated = true; Object.assign(this, { yaw, speed: 0, turn: 0 }); Object.assign(cab, { wheel: 0, speed: 0, radio: 0, dash: 1, sway: [0, 0], coats: 1, wakes: 0, eyes: 0, turns: 0, holds: 0, leans: 0, belt: 0 }); /* whoever wants two coats in the mirror says so afterwards */ player.map = seat; player.legs = player.may = false; player.free = true; player.still = false; player.bar = null; player.eye = HIGH; player.yaw = player.yawAt = yaw + Math.PI; player.pitch = -.06; player.yawRange = look; her.carry = null; her.seat = { at: cab.g.matrixWorld, hands: rim }; D.room = null; cab.mirror(true); this.at(x, z, yaw);
  },
  /** Teo. There is one of him, wherever he is. */
  mate: assets => teo ??= new Teo(assets),
  /** He gets in beside her. */
  beside() { cab.g.add(teo.g); teo.g.visible = true; teo.g.position.copy(cab.seat); teo.g.rotation.set(0, Math.PI, 0); teo.be('sit', 5, true); },
  /** The middle of the van is at x, z and its nose points to yaw, 0 is south as for everybody. */
  at(x, z, yaw) {
    const s = Math.sin(yaw), c = Math.cos(yaw), turn = around(yaw - this.yaw); Object.assign(this, { x, z, yaw }); if (!this.seated) return; player.x = x + s * AHEAD + c * LEFT; player.z = z + c * AHEAD - s * LEFT; player.yaw += turn; player.yawAt += turn;
    cab.g.position.set(player.x, HIGH, player.z); cab.g.rotation.y = yaw + Math.PI; cab.g.updateMatrixWorld(true); rim.forEach((p, i) => cab.hands[i].getWorldPosition(p));
  },
  /** The same, by where her eyes are. */
  eyes(x, z, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); this.at(x - s * AHEAD - c * LEFT, z - c * AHEAD + s * LEFT, yaw); },
  out() { if (cab) { cab.g.visible = false; cab.mirror(false); } if (!this.seated) return; this.seated = false; this.speed = 0; her.seat = null; player.map = D.place.map; player.eye = EYE; player.yawAt = null; player.yawRange = Math.PI; D.room = null; },
  /** What she does with the wheel: -1 all the way left, 1 right. It takes her a moment. on: her hands do something at all */
  steer(dt, on = true) { const k = c => player.keys.has(c) ? 1 : 0, want = on ? clamp(k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + player.stick.x, -1, 1) : 0; this.turn += (want - this.turn) * (1 - Math.exp(-5 * dt)); return this.turn; },
  /** Once a frame, when everything stands where it will be drawn. */
  draw(dt) { if (this.seated) { cab.speed = this.speed * 3.6; if (teo) teo.dash = cab.dash; cab.update(dt); } },
};
