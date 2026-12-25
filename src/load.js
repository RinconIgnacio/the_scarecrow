import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const phone = matchMedia('(pointer: coarse)').matches;
/** The address of a picture, model or sound. Online each one carries the sum of its contents, see tools/stamp.mjs */
export const file = f => `assets/${f}${window.stamps?.[`assets/${f}`] ? `?v=${window.stamps[`assets/${f}`]}` : ''}`;
/** The same dice every time, so the mill looks the same on every visit. */
export const dice = (seed = 7) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// A phone keeps a quarter of the pixels.
async function shrink(t, max = 1024) {
  const i = t?.image, big = i && Math.max(i.width, i.height); if (!big || big <= max) return;
  t.image = await createImageBitmap(i, { resizeWidth: i.width * max / big | 0, resizeHeight: i.height * max / big | 0, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); t.needsUpdate = true;
}
/** Making a model smaller can leave a corner that faces nowhere. The light there is not a number, and the bloom turns it into a white hot spot. */
export function upright(scene) { let n = 0; scene.traverse(o => { const a = o.geometry?.attributes.normal; if (!a || a.upright) return; a.upright = true; for (let i = 0; i < a.count; i++) if (!a.getX(i) && !a.getY(i) && !a.getZ(i)) { a.setY(i, 1); n++; } }); return n; }
/** A lost request must not end the story: each file gets three tries. */
export const tries = (f, n = 0) => f().catch(async e => { if (n > 1) throw e; await new Promise(r => setTimeout(r, 600 * 3 ** n)); return tries(f, n + 1); });
const kept = new Map(), once = (key, f) => kept.get(key) ?? kept.set(key, tries(f)).get(key); // two places may need the same thing, and one may be fetched ahead of its time
/** needs: [{ models: ['name'], tex: ['name'] }, ...], one list per class. Gives back { models: { name: gltf }, tex: { name: Texture } }.
 *  A texture whose name ends in _n (bumps) or _r (AO, roughness, metal) is data, everything else is colour. */
export async function loadAll(needs, progress = () => { }) {
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), pics = new T.TextureLoader(), models = [...new Set(needs.flatMap(n => n?.models ?? []))], tex = [...new Set(needs.flatMap(n => n?.tex ?? []))], out = { models: {}, tex: {} };
  let done = 0; const step = () => progress(++done / (models.length + tex.length));
  await Promise.all([
    ...models.map(async n => { out.models[n] = await once(`models/${n}`, async () => { const g = await gltf.loadAsync(file(`models/${n}.glb`)); upright(g.scene); if (phone) { const seen = new Set(); g.scene.traverse(o => { for (const m of [o.material].flat()) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap', 'emissiveMap']) if (m?.[k]) seen.add(m[k]); }); await Promise.all([...seen].map(t => shrink(t))); } return g; }); step(); }),
    ...tex.map(async n => { out.tex[n] = await once(`tex/${n}`, async () => { const t = await pics.loadAsync(file(`tex/${n}.webp`)); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = /_[nr]$/.test(n) ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 4; return t; }); step(); }),
  ]);
  return out;
}

/** Lets the page draw, also in a tab nobody is looking at. */
export const breather = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
/** Makes the shaders of a scene, waiting for each in turn. Asking whether they are all done yet (compileAsync) can go on for ever: the browser never says so, and the game hangs at 80%. */
export async function shaders(renderer, scene, camera) {
  const gl = renderer.getContext(); renderer.compile(scene, camera); for (const p of renderer.info.programs) { gl.getProgramParameter(p.program, gl.LINK_STATUS); await breather(); }
}
