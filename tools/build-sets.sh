#!/bin/sh
# Rebuilds the televisions, the wing chair, the carton and the old man in his blanket: sh tools/build-sets.sh [all]
# Without 'all' it only builds and packs the shapes and their folds; 'all' first paints the sheet from the stock (assets/sets-CC0.txt) and lets the blanket fall again. PY is a Python with numpy, scipy and pillow.
# Then node --expose-internals art/sets/check.mjs says whether every name of HOUSE.md still works.
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}; mkdir -p art/sets/out
if [ "$1" = all ]; then $PY -I art/sets/sheet.py; $PY -I art/sets/wrap.py; fi
for p in chair tv carton bundle; do out=$(art/b.sh sets/$p.py 2>&1); echo "$out"; case "$out" in *Error*) echo "$p.py broke: nothing is packed"; exit 1;; esac; done # Blender itself ends with 0 all the same
$PY -I art/sets/weld.py; node art/sets/pack.mjs
