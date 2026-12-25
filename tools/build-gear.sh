#!/bin/sh
# Rebuilds what stands and lies in his workshop: sh tools/build-gear.sh [coats]. PY: a python with numpy, scipy and pillow. With 'coats' the three coats fall anew in Blender, half a minute each. Everything is made here, see assets/gear-CC0.txt
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}; mkdir -p art/gear/out
[ "$1" = coats ] && for c in over short flare; do dev/blender.sh gear/coats.py -- $c; done
node art/gear/box.mjs; $PY art/gear/hard.py; dev/blender.sh gear/shade.py; $PY art/gear/soft.py; $PY art/gear/flat.py; node art/gear/pack.mjs
for n in cotton wood; do $PY art/gear/paint.py $n; node tools/pic.mjs art/gear/out/$n.png s-gear-${n}_r size=1024 q=76; done
$PY art/gear/labels.py; node tools/pic.mjs art/gear/out/labels.png s-gear-labels size=1024 q=70
node tools/pic.mjs art/gear/out/soft_n.png s-gear-soft_n size=2048 q=74; node tools/pic.mjs art/gear/out/soft_r.png s-gear-soft_r size=1024 q=60
