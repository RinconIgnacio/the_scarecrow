#!/bin/sh
# Rebuilds the square of the village fair, model and pictures: sh tools/build-plaza.sh. PY: a python with numpy, scipy and pillow. Nothing comes from outside, the scripts make all of it. About two minutes
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
mkdir -p art/plaza/out; $PY art/plaza/paint.py; $PY art/plaza/field.py; $PY art/plaza/atlas.py
for n in night dress veil shirt pants small apron; do art/b.sh plaza/sew.py -- $n; done
for n in fronts steps row stalls dress; do art/b.sh plaza/$n.py; done # stalls prints where the pinwheels turn: WHEELS in src/plaza.js
node art/plaza/pack.mjs
