#!/bin/sh
# Rebuilds the merry-go-round with its animals, the barrel organ and the big camera: sh tools/build-ride.sh. PY: a python with numpy, scipy and pillow. Four scans of wood and leather come from ../assets-staging (assets/ride-CC0.txt), everything else is made by the scripts. About five minutes
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
mkdir -p art/ride/out; $PY art/ride/tiles.py; $PY art/ride/paint.py
for f in camera under top man organ; do art/b.sh ride/$f.py; done
# the animals: carved, laid flat, painted corner by corner and point by point
art/b.sh ride/beasts.py -- mesh; $PY art/ride/unwrap.py; art/b.sh ride/beasts.py -- out
for f in horse bull rooster pig hare; do for k in 0 1 2; do art/b.sh ride/beasts.py -- bake $f $k; done; done; $PY art/ride/beasts_pic.py
node art/ride/pack.mjs
