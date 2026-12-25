#!/bin/sh
# Rebuilds everybody on the rail: sh tools/build-crows.sh [all]
# Without 'all' it only paints and packs what Blender baked before. PY is a Python with numpy, scipy and pillow.
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}; A=../assets-staging/mill/place/textures; C=art/crows; SIZE=${SIZE:-2048}
KINDS=${KINDS:-"coat driver"}
if [ "$1" = all ]; then
  $PY $C/weave.py; art/b.sh crows/cut.py; for i in 0 1 2 3; do art/b.sh crows/heads.py -- $i; done
  for k in $KINDS; do art/b.sh crows/hi.py -- $k; for p in $($PY -c "import json;print(*json.load(open('$C/out/$k-on.json')))"); do art/b.sh crows/bake.py -- $k $p; done; done
fi
for k in $KINDS; do
  $PY $C/paint.py $k; $PY $C/build.py $k; node $C/glb.mjs $k
  node tools/pic.mjs $C/out/$k.png c-$k size=$SIZE q=80; node tools/pic.mjs $C/out/${k}_n.png c-${k}_n size=$SIZE q=80; node tools/pic.mjs $C/out/${k}_r.png c-${k}_r size=1024 q=76
done
for p in rusty_metal_04:iron dark_wooden_planks:wood; do s=${p%%:*} n=${p##*:}; for t in diff: nor_gl:_n arm:_r; do node tools/pic.mjs $A/$s/${s}_${t%%:*}_1k.jpg c-$n${t##*:} size=512 q=76; done; done
