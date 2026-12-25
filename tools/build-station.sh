#!/bin/sh
# Rebuilds the filling station: sh tools/build-station.sh [all]
# Without 'all' it only builds and packs the shapes; 'all' first paints the surfaces and the lettering again. PY is a Python with numpy, scipy and pillow.
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}; O=art/station/out
if [ "$1" = all ]; then $PY art/station/textures.py
  for a in "s-tar 1024 76" "s-tar_n 1024 66" "s-tar_r 512 74" "s-slab 1024 74" "s-slab_n 1024 70" "s-slab_r 512 74" "s-dirt 1024 66" "s-dirt_n 1024 65" "s-signs 1024 84" "s-words 1024 80"; do set -- $a; node tools/pic.mjs $O/$1.png $1 size=$2 q=$3; done; fi
[ -f $O/van.bin ] || node art/station/van.mjs
art/b.sh station/build.py; node art/station/pack.mjs
