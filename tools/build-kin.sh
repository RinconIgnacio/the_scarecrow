#!/bin/zsh
# The people of the workshop: nine at the table, the choir, one by the window, what the old man is sewn on with, the cloth, the bowls. From MakeHuman's CC0 base mesh to assets/models/s-kin.glb and assets/tex/s-kin*.webp, with the tailor of the fair (art/crowd), whose files stay as they are.
# tools/build-kin.sh [id ...]   Two to three minutes for everybody. With names only these are dressed again; art/kin/out keeps the others.
# Needs clang, MPFB in Blender (MakeHuman's own numbers and targets, all CC0; Blender itself is not started), and a python with numpy, scipy and Pillow as PY
cd ${0:A:h}/../art/kin; PY=${PY:-python3}; set -e -o pipefail; all=(suit vest cardi blouse father mother beto sing1 sing2 sing3); who=(${@:-$all}); mkdir -p out; $PY -c 'import folk'
print -l $who | xargs -n 1 -P 5 $PY folk.py; print -l $who | xargs -n 1 -P 5 $PY sew.py | cut -c1-60; $PY heads.py | cut -c1-200; $PY table.py; $PY atlas.py | tail -1; node pack.mjs
