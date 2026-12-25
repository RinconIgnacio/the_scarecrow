#!/bin/sh
# Rebuilds everything that stands in the rooms: sh tools/build-props.sh [all]
# Without 'all' it only builds and packs the shapes; 'all' first reads the stock and paints the sheets again. PY is a Python with numpy, scipy and pillow.
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
if [ "$1" = all ]; then node art/props/stock.mjs; $PY art/props/atlas.py; fi
art/b.sh props/build.py; node art/props/pack.mjs $([ "$1" = all ] || echo shape)
