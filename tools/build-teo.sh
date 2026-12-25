#!/bin/zsh
# Teo, from MakeHuman's CC0 base mesh to assets/models/t-teo.glb: the man, the cut of jacket and trousers, three falls of cloth each in Blender, the hood laid over the jacket, the shade in the folds, the pieces laid flat, the parts, the paint, the pack.
# tools/build-teo.sh. Everything up to the parts is kept in art/teo/out: delete a file there, and what comes after it, to make it again. All of it takes about two minutes, no step more than one.
# Needs art/her/out (tools/build-her.sh), parts/glb/traveler.glb, assets/models/p-all.glb for his box, and a python with numpy, scipy and Pillow as PY
cd ${0:A:h}/../art/teo; PY=${PY:-python3}; set -e -o pipefail
has() { for f in $@; do [[ -f out/$f ]] || return 1; done }
mkdir -p out
has man.npz || $PY man.py
has jacket0.npz trousers0.npz body.npz || $PY garment.py
for s in jacket trousers; do for l in 1 2 3; do has $s-$l.npz || ../b.sh teo/cloth.py -- $s $l | tail -1; done; done
has hood0.npz hood-3.npz || $PY garment.py hood
has jacket-ao.npy trousers-ao.npy hood-ao.npy || ../b.sh teo/ao.py -- jacket trousers hood | tail -3
has jacket-uv.npy trousers-uv.npy || ../b.sh teo/unwrap.py | tail -2
node box.mjs; $PY dress.py; $PY paint.py & a=$!; $PY skin.py; wait $a; $PY glb.py; node pack.mjs
