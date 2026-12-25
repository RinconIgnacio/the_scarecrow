// The bed's own shapes, made light: node art/bunk/pack.mjs. The folds that go missing here stay in b-bunk_n.webp
import { MeshoptSimplifier } from 'meshoptimizer';
import { weldPrimitive, simplifyPrimitive } from '@gltf-transform/functions';
import { pack, sharp } from '../../tools/pack.mjs';
const MOST = { foot: 2700, shirt: 1500, pillow: 1100 };
console.log(await pack(new URL('out/b-bunk.glb', import.meta.url).pathname, 'b-bunk', { async edit(doc) { const dot = doc.createTexture('dot').setMimeType('image/png').setImage(await sharp({ create: { width: 1, height: 1, channels: 3, background: '#fff' } }).png().toBuffer()); for (const m of doc.getRoot().listMaterials()) m.setBaseColorTexture(dot); /* without a picture the pack drops where the pictures go */ for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { weldPrimitive(p); simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: MOST[m.getName()] / (p.getIndices().getCount() / 3), error: .05 }); console.log(m.getName(), p.getIndices().getCount() / 3); } } }));
