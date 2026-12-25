#!/bin/sh
# Ines, from MakeHuman's CC0 base mesh to the two models in assets/models: sleeves, body, paint, pack. Run from anywhere: tools/build-her.sh
set -e; cd "$(dirname "$0")/.."; PY=${PY:-python3}
[ -f art/her/out/sleeve.npz ] || art/b.sh her/sleeve.py
$PY art/her/arms.py; node --input-type=module -e "import { pack } from './tools/pack.mjs'; console.log(await pack('art/her/out/h-arms.glb', 'h-arms', { tex: 2048, q: 78 }))"
[ -f art/her/out/trunk.npz ] || art/b.sh her/cloth.py -- trunk
[ -f art/her/out/leg.npz ] || art/b.sh her/cloth.py -- leg
[ -f art/her/out/sackon.npz ] || art/b.sh her/sackon.py
$PY art/her/body.py; node --input-type=module -e "import { pack } from './tools/pack.mjs'; console.log(await pack('art/her/out/h-body.glb', 'h-body', { tex: 2048, q: 76 }))"
