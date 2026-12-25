#!/bin/zsh
# art/cab/all.sh 1|2|3|4   from the shapes to what the game loads, in four steps of under a minute each
cd ${0:h}/../..; PY=${PY:-python3}; ok() { grep -E "Error|line [0-9]|TRIANGLES|kept|filled|mean|DUMP|KB|tri" }
case $1 in
  1) (art/b.sh cab/build.py; art/b.sh cab/join.py; art/b.sh cab/dump.py) 2>&1 | ok; node art/cab/pack.mjs cab 2>&1 | ok ;;
  2) art/b.sh cab/bake.py -- 2048 place dash radio 2>&1 | ok ;;
  3) art/b.sh cab/bake.py -- 2048 sky road shade edge 2>&1 | ok ;;
  4) $PY art/cab/light.py cab 1024 ;;
esac
