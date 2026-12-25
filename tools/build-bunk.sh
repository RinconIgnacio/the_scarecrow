#!/bin/zsh
# Her bed in the last chapter: wool, linen, the foot, the chest. Needs Blender for the foot only; the bedstead itself is in src/bunk.js. Python with numpy, scipy and pillow: PY=/path/to/python tools/build-bunk.sh
set -e; cd ${0:a:h}/..; PY=${PY:-python3}; mkdir -p art/bunk/out
dev/blender.sh bunk/foot.py
$PY art/bunk/wool.py; $PY art/bunk/paint.py
node art/bunk/pack.mjs
node tools/pic.mjs art/bunk/out/b-wool_r.png b-wool_r size=1024 q=66
node tools/pic.mjs art/bunk/out/b-bunk_n.png b-bunk_n size=1024 q=80
node tools/pic.mjs art/bunk/out/b-bunk-foot.png b-bunk-foot size=512 q=86
node tools/pic.mjs art/bunk/out/b-bunk-foot_n.png b-bunk-foot_n size=512 q=86
