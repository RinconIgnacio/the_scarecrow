import { io } from '../../tools/pack.mjs';
import { dequantize } from '@gltf-transform/functions';
import fs from 'node:fs';
const O = new URL('./out/', import.meta.url).pathname, doc = await io.read(new URL('../../assets/models/v-cargo.glb', import.meta.url).pathname); await doc.transform(dequantize());
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const p = m.listPrimitives()[0]; console.log(n.getName(), n.getTranslation(), n.getScale(), p.getIndices().getCount() / 3, p.listSemantics(), p.getAttribute('POSITION').getMin([]).map(v => +v.toFixed(3)), p.getAttribute('POSITION').getMax([]).map(v => +v.toFixed(3))); }
for (const e of doc.getRoot().listExtensionsUsed()) e.dispose(); fs.writeFileSync(O + 'cargo-room.glb', await io.writeBinary(doc));
