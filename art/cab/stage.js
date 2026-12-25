// The place where the cab is looked at: used by dev/cab.html in the browser and by see.mjs without one.
import * as T from 'three';
import { Cab, Road } from '../../src/cab.js';
import { Eyes } from '../../src/post.js';
import { air } from '../../src/kit.js';
export const needs = [Cab.needs, Road.needs];
export function stage(renderer, assets) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18; renderer.info.autoReset = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(68, 1.6, .05, 300); scene.background = new T.Color(0x010204); const cab = new Cab(renderer, assets), road = new Road(assets); road.g.position.y = -1.68; scene.add(cab.g, road.g); const eyes = new Eyes(renderer, scene, camera); eyes.u.black.value = 0;
  // her own box on the seat, and one light for what the story brings along (hands, the box): the night. The cab and the road take nothing from it, they need no light of the scene at all
  const night = new T.HemisphereLight(0x8297b8, 0x6b4a2c, .9); scene.add(night);
  const box = new T.Mesh(new T.BoxGeometry(.45, .35, .3), new T.MeshStandardMaterial({ color: 0x8a6a44, roughness: .9 })); box.position.copy(cab.seat); box.position.y += .175; box.rotation.y = .12; box.visible = false; scene.add(box);
  // two gloves on the wheel, only to see that the places for them are right
  const gloves = cab.hands.map((h, i) => { const m = new T.Mesh(new T.CapsuleGeometry(.024, .062, 6, 14), new T.MeshStandardMaterial({ color: 0x6b4a34, roughness: .85 })), arm = new T.Mesh(new T.CapsuleGeometry(.032, .26, 6, 14), new T.MeshStandardMaterial({ color: 0x3b4a3a, roughness: .95 })); m.rotation.z = i ? -.52 : .52; m.position.z = .012; arm.position.set(i ? .06 : -.06, -.10, .15); arm.rotation.set(1.05, 0, i ? .45 : -.45); h.add(m, arm); h.visible = false; return h; });
  const tick = (dt, v = 60) => { cab.speed = v; road.run(v / 3.6 * dt, dt); cab.update(dt); };
  /** One bend after the other, everything in the cab with them, the way the story should do it */
  let clock = 0; const drive = dt => { clock += dt; const b = road.bend = Math.sin(clock * .42) ** 3; cab.wheel = b * .38; cab.sway[0] = b; cab.radio = .55 + .45 * Math.sin(clock * 9) * Math.sin(clock * 2.3); tick(dt); };
  const draw = (o = {}) => { const { w = 1280, h = 800, fov = 68, yaw = 0, pitch = 0, at = [0, 0, 0] } = o; renderer.setPixelRatio(1); renderer.setSize(w, h); eyes.size(w, h, 1); camera.aspect = w / h; camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...at); camera.rotation.set(pitch * Math.PI / 180, yaw * Math.PI / 180, 0, 'YXZ'); camera.updateMatrixWorld(); renderer.info.reset(); eyes.render(1 / 60); return renderer.domElement.toDataURL?.('image/jpeg', .92); };
  /** shot({ w, h, fov, yaw, pitch, at, set, each, secs, v }) lets it run for `secs` and draws one picture */
  const shot = (o = {}) => { o.set?.(); for (let t = 0; t < (o.secs ?? .5) - 1e-6; t += 1 / 60) { o.each?.(t); tick(1 / 60, o.v ?? 60); } return draw(o); };
  /** What must stay true. Gives back what is not. */
  const check = () => {
    const bad = [], ok = (is, what) => is || bad.push(what), M = cab.parts, hem = () => cab.swing[2][2], still = () => M.long.matrixWorld.elements.join(); cab.mirror(true); cab.coats = 2; cab.sway = [0, 0]; for (let i = 0; i < 600; i++) tick(1 / 60, 0); const was = still(), rest = hem();
    let late = 0; for (let i = 0; i < 150; i++) { cab.sway[0] = -1; tick(1 / 60, 0); if (!late && hem() > .11) late = i / 60; } ok(late > .25 && late < 1.2, 'her coat comes late, but it comes: ' + late); ok(hem() - rest > .15 && hem() < .5, 'her coat leans: ' + hem()); ok(still() === was && M.long.visible, 'the second coat hangs still'); cab.coats = 1; cab.sway[0] = 0; tick(1 / 60); ok(!M.long.visible, 'one coat only');
    road.g.traverse(o => { const l = o.material?.uniforms?.uLap; l && ok(3600 % l.value === 0, o.name + ' does not fit into the round of 3600 m'); }); road.bend = 0; const s = road.s; road.run(3600); ok(Math.abs(road.s - s) < 1e-6, 'a round ends where it began');
    cab.wheel = 1; for (let i = 0; i < 60; i++) tick(1 / 60, 0); cab.g.updateMatrixWorld(true); const a = cab.hands[1].getWorldPosition(new T.Vector3()); cab.wheel = 0; for (let i = 0; i < 90; i++) tick(1 / 60, 0); cab.g.updateMatrixWorld(true); const b = cab.hands[1].getWorldPosition(new T.Vector3()); ok(a.y < b.y - .05, 'to the right the right hand goes down'); ok(b.x > .15 && b.x < .2 && b.length() < .62, 'hands within reach: ' + b.toArray().map(x => x.toFixed(2)));
    draw(); ok(renderer.info.render.calls < 120 && renderer.info.render.triangles < 3e5, 'too much: ' + renderer.info.render.calls + ' calls, ' + renderer.info.render.triangles + ' triangles'); return bad; };
  return { T, scene, camera, renderer, eyes, air, cab, road, box, gloves, night, tick, drive, draw, shot, check };
}
