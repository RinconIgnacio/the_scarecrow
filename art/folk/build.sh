#!/bin/zsh
# All of her again: art/folk/build.sh [from: face|hair|dress|cardigan|parts|cloths|glb]. The order matters, see the head of every script
cd ${0:A:h}; PY=${PY:-python3}; steps=(face hair dress skirt cardigan parts shade cloths glb pack); i=${steps[(i)${1:-face}]}
for s in ${steps[$i,-1]}; do case $s in face|hair|dress|cloths) $PY -B $s.py;; skirt|cardigan) ../b.sh folk/drape.py -- $s | grep moved;; parts|glb) $PY -B sew.py $s;; shade) ../b.sh folk/shade.py | grep cardigan;; pack) cd ../.. && node art/folk/pack.mjs;; esac || exit 1; done
