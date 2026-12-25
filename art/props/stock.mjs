// Takes the CC0 stock apart: one picture set of 512 per model, and which file its shape is in. node art/props/stock.mjs
import { io, sharp } from '../../tools/pack.mjs';
import fs from 'node:fs';
const S = new URL('../../../assets-staging/', import.meta.url).pathname, P = S + 'mill/place/', OUT = new URL('./out/', import.meta.url).pathname;
const g = n => `${P}models/${n}/${n}_1k.gltf`, m = n => `${P}models_mint/${n}.glb`;
export const STOCK = { form: m('dress-form-mannequin'), truck: g('hand_truck'), engine: g('old_military_compressor'), rope: m('coiled-hemp-rope'), doll: m('cloth-rag-doll'), valve: m('industrial-gate-valve'), can: g('small_oil_can_01'), bucket: g('wooden_bucket_01'), broom: g('wooden_broom') };
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + 'stock.json', JSON.stringify(STOCK));
for (const [k, f] of Object.entries(STOCK)) {
  const mats = (await io.read(f)).getRoot().listMaterials(); console.log(k, mats.map(a => a.getName() + ' ' + a.getAlphaMode()).join(' | '));
  const a = mats.at(k === 'broom' ? 1 : 0), white = { create: { width: 512, height: 512, channels: 3, background: '#fff' } };
  for (const [n, t, flat] of [['c', a.getBaseColorTexture()], ['n', a.getNormalTexture(), '#8080ff'], ['r', a.getMetallicRoughnessTexture(), '#ffc000']])
    await (t ? sharp(Buffer.from(t.getImage())) : sharp({ create: { ...white.create, background: flat ?? '#888' } })).removeAlpha().resize(512, 512, { fit: 'fill' }).png().toFile(`${OUT}${k}-${n}.png`);
}
