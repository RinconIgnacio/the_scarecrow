#!/bin/zsh
# The old man in the chair, from MakeHuman's CC0 base mesh to assets/models/v-don.glb and assets/tex/v-don*.webp. tools/build-don.sh [first step], every step alone under a minute, all of it about five.
# Needs art/sets/out/chair.npz and bundle.npz (lane sets), the pictures under ../assets-staging/house/don (CREDITS.md there), and a python with numpy, scipy and Pillow as PY
cd ${0:A:h}/../art; PY=${PY:-python3}; set -e -o pipefail; from=${1:-scan}; go=; mkdir -p don/out
step() { [[ $1 == $from ]] && go=1; [[ -n $go ]] || return 0; shift; echo "-- $@"; "$@" | tail -2; }
step scan $PY don/scan.py # the life cast, only for how flesh lies on an old skull
step man $PY don/man.py; step lay $PY don/lay.py; step sit $PY don/sit.py; step cut $PY don/cut.py; step feet $PY don/feet.py # his build, his hands on the wood (hold.json), his seat, the cardigan before it falls
step fall ./b.sh don/fall.py -- sit; step settle ./b.sh don/fall.py -- settle; step blanket ./b.sh don/blanket.py -- # the wool sits down with him, then it hangs
step body $PY don/body.py; step dress $PY don/dress.py; step cloth $PY don/cloth.py; step skin $PY don/skin.py; step hair $PY don/hair.py; step whole $PY don/whole.py
step ao ./b.sh don/ao.py --; step glb $PY don/whole.py glb; step pack node don/pack.mjs
