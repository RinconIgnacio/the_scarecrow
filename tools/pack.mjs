// Makes any glTF small enough for the web: node tools/pack.mjs in.glb name [tex=1024] [keep=1] [error=.02] [join] [q=82]
// Writes assets/models/name.glb: webp pictures, meshopt geometry, no more than tex pixels, keep = share of triangles to keep. Reads glTF with loose files too.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/models');
export async function pack(src, name, { tex = 1024, keep = 1, error = .02, join: one = false, q = 82, edit } = {}) {
  const doc = typeof src === 'string' ? await io.read(src) : src, root = doc.getRoot(); await edit?.(doc);
  await doc.transform(dedup(), weld()); if (one) await doc.transform(flatten(), join());
  if (keep < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: +keep, error: +error }));
  await doc.transform(prune({ keepAttributes: false }));
  for (const t of root.listTextures()) t.setImage(await sharp(Buffer.from(t.getImage())).resize(+tex, +tex, { fit: 'inside', withoutEnlargement: true }).webp({ quality: +q }).toBuffer()).setMimeType('image/webp');
  if (root.listTextures().length) doc.createExtension(ALL_EXTENSIONS.find(e => e.EXTENSION_NAME === 'EXT_texture_webp')).setRequired(true);
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const bytes = await io.writeBinary(doc); fs.writeFileSync(`${out}/${name}.glb`, bytes);
  const tris = root.listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0); return `${name}: ${bytes.length >> 10} KB, ${tris | 0} triangles`;
}
export { io, sharp };
if (process.argv[1] === fileURLToPath(import.meta.url)) { const [src, name, ...o] = process.argv.slice(2); console.log(await pack(src, name, Object.fromEntries(o.map(s => s === 'join' ? ['join', true] : s.split('='))))); }
