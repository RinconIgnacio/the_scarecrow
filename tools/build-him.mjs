// Packs him for the game: node tools/build-him.mjs   (after art/skin.sh and art/skin7_rig.py)
import { pack, sharp } from './pack.mjs';
const art = new URL('../art/out/', import.meta.url).pathname, pic = (n, size, q) => sharp(art + n + '.png').resize(size, size).png().toBuffer();
console.log(await pack(art + 'him.glb', 'him', { tex: 4096, q: 84, edit: async doc => {
  for (const p of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) if (p.getMaterial().getName() !== 'mouth') p.setAttribute('COLOR_0', null); // only the mouth is painted by point
  for (const m of doc.getRoot().listMaterials()) {
    const n = m.getName(); m.setDoubleSided(n === 'cloth').setMetallicFactor(0).setRoughnessFactor(1); if (n === 'mouth') { m.setRoughnessFactor(.35); continue; }
    const size = 2048, put = async k => doc.createTexture(`${n}-${k}`).setImage(await pic(`${n}-${k}`, size)).setMimeType('image/png'), orm = await put('orm');
    m.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(await put('color')).setNormalTexture(await put('normal')).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm);
  }
} }));
