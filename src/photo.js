// The photograph of 1928 in its frame: two children who held still, a village that did not, and him. The old man has it over his sideboard (src/house-world.js),
// his sister over her loudspeaker (src/station.js). How it was taken: src/fair.js. How the picture is made: dev/photo.js, art/photo/print.py
import * as T from 'three';
import { Pile } from './kit.js';

export const PHOTO = [.46, .331]; // what one sees of it, in metres
/** Looks along z, its back on z 0. dim: how dark that place needs it, wear: how materials get its light */
export function photograph(map, dim = 1, wear = m => m) {
  const g = new T.Group(), f = new Pile(), [W, H] = PHOTO, b = .030, has = (geometry, o, cast) => { const s = new T.MeshStandardMaterial(o); s.color.multiplyScalar(dim); const m = new T.Mesh(geometry, wear(s)); m.castShadow = cast; m.receiveShadow = true; g.add(m); };
  for (const s of [-1, 1]) { f.box(0, s * (H + b) / 2, .012, W + 2 * b, b, .024); f.box(s * (W + b) / 2, 0, .012, b, H, .024); } // four laths
  has(f.geometry(), { color: 0x2c1b10, roughness: .8 }, true); has(new T.PlaneGeometry(W, H).translate(0, 0, .009), { map, color: 0xd9c6a2, roughness: 1 }, false); /* matt: her torch looks straight at it */ return g;
}
