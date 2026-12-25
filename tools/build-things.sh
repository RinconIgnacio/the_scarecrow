#!/bin/sh
# Rebuilds what stands and hangs in her flat: sh tools/build-things.sh [coats]. PY: a python with numpy, scipy and pillow. With 'coats' the four coats fall anew in Blender, a minute each. Everything is made here, see assets/things-CC0.txt
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}; mkdir -p art/things/out
[ "$1" = coats ] && for c in rain dark jacket long; do dev/blender.sh things/coats.py -- $c; done
[ -f art/things/out/body.json ] || node art/things/dump.mjs
$PY art/things/hard.py; $PY art/things/bake.py; $PY art/things/flat.py; node art/things/pack.mjs
node tools/pic.mjs art/things/out/b-things_n.png b-things_n size=1024 q=66; node tools/pic.mjs art/things/out/b-things_r.png b-things_r size=1024 q=54
