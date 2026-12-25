#!/bin/zsh
# The thirteen people of the fair, their masks and the mother's hand, from MakeHuman's CC0 base mesh to assets/models/j-crowd.glb and assets/tex/j-crowd*.webp: cloth cut flat, sewn and let fall in both poses; what nobody sees taken away and the rest thinned; one picture for all of them; thirteen masks; the hand.
# tools/build-crowd.sh [id ...]   Three minutes for everybody, no step more than one. With names only these are dressed and thinned again (art/crowd/out keeps the others); the masks are formed again only for somebody whose head or hat has changed: python art/crowd/masks.py id.
# How the couple hold each other was worked out once with art/crowd/clasp.py: what it prints stands in art/crowd/cast.py (fingers) and src/crowd.js (HIS, HERS, TURN).
# Needs clang, assets-staging/house/don (two CC0 skins), MPFB in Blender (its drawing of the nails), art/crowd/shoulder.npy (the girl's shoulder as she stands on the steps, read out of the running game), and a python with numpy, scipy and Pillow as PY
cd ${0:A:h}/../art/crowd; PY=${PY:-python3}; set -e -o pipefail
all=(mother lantern he she guitar basket jaguar cane crouch cup seller candle hat); who=(${@:-$all}); mkdir -p out; $PY -c 'import fast'
print -l $who | xargs -n 1 -P 4 $PY dress.py; print -l $who | xargs -n 1 -P 5 $PY thin.py | cut -c1-60; $PY atlas.py | tail -1
new=(); for i in $all; do [[ $# == 0 || ! -f out/mask-$i.pkl ]] && new+=$i; done; (( $#new )) && print -l $new | xargs -n 1 -P 5 $PY masks.py
$PY hand.py; $PY masks.py all; node pack.mjs
