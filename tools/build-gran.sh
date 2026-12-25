#!/bin/zsh
# All of gran.js's models again: tools/build-gran.sh [gran|thanks]. Needs art/folk/out (art/folk/build.sh) and art/crows/out/burlap*.png (art/crows/weave.py), and a python with numpy, scipy and Pillow as PY
cd ${0:A:h}/..; PY=${PY:-python3}; set -e
if [[ ${1:-gran} == gran ]]; then $PY -B art/gran/legs.py; node tools/pack.mjs art/gran/out/gran.glb g-gran; fi
if [[ ${1:-thanks} == thanks ]]; then $PY -B art/gran/thanks.py cut; for s in skirt cardigan head; do art/b.sh gran/fall.py -- $s | grep -E "moved|head"; done; $PY -B art/gran/thanks.py parts; art/b.sh gran/fall.py -- less | grep sky; $PY -B art/gran/thanks.py glb; node tools/pack.mjs art/gran/out/thanks.glb g-thanks; fi
