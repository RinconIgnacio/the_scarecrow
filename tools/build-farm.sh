#!/bin/sh
# Rebuilds the farmhouse, model and pictures: sh tools/build-farm.sh. PY: a python with numpy, scipy and pillow. Nothing comes from outside, the scripts make all of it
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
mkdir -p art/farm/out; $PY art/farm/paint.py; $PY art/farm/atlas.py
for n in sheet long work dress; do art/b.sh farm/drape.py -- $n; done; $PY art/farm/folds.py
art/b.sh farm/build.py; node art/farm/pack.mjs
