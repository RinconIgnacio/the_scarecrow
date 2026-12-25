#!/bin/sh
# Rebuilds the farm gate, what hangs on it and the parts of its fence: sh tools/build-gate.sh. PY: a python with numpy, scipy and pillow. The rust comes from a scan in ../assets-staging (assets/gate-CC0.txt), everything else is made by the scripts
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
mkdir -p art/gate/out; $PY art/gate/wood.py; $PY art/gate/words.py; $PY art/gate/iron.py; art/b.sh gate/build.py; node art/gate/pack.mjs
