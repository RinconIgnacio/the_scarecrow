#!/bin/sh
# Rebuilds her flat, model and pictures: sh tools/build-flat.sh. PY: a python with numpy, scipy and pillow. Nothing comes from outside. Dress and shirt are the farm's (art/farm/drape.py, run tools/build-farm.sh first)
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
node art/flat/pack.mjs map; $PY art/flat/paint.py; dev/blender.sh flat/build.py; node art/flat/pack.mjs
