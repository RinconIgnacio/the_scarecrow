#!/bin/sh
# Needs the "Mac SSD" drive for the van, the lamps and the cloth (../assets-staging/models and /textures are links to it).
# Pictures and models of the building, from the CC0 stock beside the project. Run it again any time: it only writes assets/tex/w-* and assets/models/w-*.
cd "$(dirname "$0")/.." && set -e; mkdir -p assets/tex assets/models
S=../assets-staging/mill/place P=../prologue/assets M=../assets-staging/models
skin() { d=$S/textures/$2/$2; node tools/pic.mjs ${d}_diff_1k.jpg w-$1 size=$3 q=78; node tools/pic.mjs ${d}_nor_gl_1k.jpg w-$1_n size=$3 q=80; node tools/pic.mjs ${d}_arm_1k.jpg w-$1_r size=512 q=75; }
skin brick broken_brick_wall 1024
skin plaster damaged_plaster 1024
skin planks worn_planks 1024
skin boards wood_floor_worn 1024
skin dark dark_wooden_planks 1024
skin concrete concrete_floor_worn_001 512
skin iron worn_corrugated_iron 1024
skin rust rusty_metal_04 1024
skin shutter rusted_shutter 512
cp $P/tex/gravel_road.webp assets/tex/w-gravel.webp; cp $P/tex/gravel_road_n.webp assets/tex/w-gravel_n.webp
node tools/pic.mjs ../assets-staging/textures/burlap_hessian.webp w-cloth size=512
node --input-type=module -e "
import sharp from 'sharp'; const d='$S/textures/Leaking006/Leaking006_1K-JPG_';
const size = 512, rgb = await sharp(d + 'Color.jpg').resize(size).removeAlpha().raw().toBuffer(), a = await sharp(d + 'Opacity.jpg').resize(size).extractChannel(0).raw().toBuffer(), all = Buffer.alloc(size * size * 4);
for (let i = 0; i < size * size; i++) { rgb.copy(all, i * 4, i * 3, i * 3 + 3); all[i * 4 + 3] = a[i]; } await sharp(all, { raw: { width: size, height: size, channels: 4 } }).webp({ quality: 80 }).toFile('assets/tex/w-leak.webp');"
for m in grass straw brush; do node tools/pack.mjs $P/models/$m.glb w-$m tex=512 keep=.4 error=.2; done
node tools/pack.mjs $M/truck_van_rusty_white.glb w-van tex=1024 keep=.7
node tools/pack.mjs $M/crypt_light_industrial_hanging.glb w-lamp tex=512 keep=.45
node tools/pack.mjs $M/crypt_light_caged_hanging.glb w-tube tex=512 keep=.6
node tools/pack.mjs $M/station_wall_lamp_industrial.glb w-cage tex=512 keep=.5
du -ch assets/tex/w-* assets/models/w-* | tail -1
