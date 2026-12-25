// The mill's van as Blender can read it: out/van.glb (no packing, png pictures). node art/cargo/van.mjs
import { io, sharp } from '../../tools/pack.mjs';
import { dequantize } from '@gltf-transform/functions';
import fs from 'node:fs';
const OUT = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const doc = await io.read(new URL('../../assets/models/w-van.glb', import.meta.url).pathname), root = doc.getRoot(); await doc.transform(dequantize());
for (const [i, t] of root.listTextures().entries()) { const b = await sharp(Buffer.from(t.getImage())).png().toBuffer(); fs.writeFileSync(`${OUT}van-${i}.png`, b); t.setImage(b).setMimeType('image/png'); console.log(i, t.getName(), t.getSize()); }
for (const m of root.listMaterials()) console.log('mat', m.getName(), 'map', !!m.getBaseColorTexture(), 'n', !!m.getNormalTexture(), 'orm', !!m.getMetallicRoughnessTexture(), 'ao', !!m.getOcclusionTexture(), 'em', !!m.getEmissiveTexture(), m.getRoughnessFactor(), m.getMetallicFactor(), m.getBaseColorFactor());
for (const e of root.listExtensionsUsed()) e.dispose(); fs.writeFileSync(OUT + 'van.glb', await io.writeBinary(doc)); console.log('ok');
