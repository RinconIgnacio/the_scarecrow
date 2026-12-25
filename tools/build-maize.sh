#!/bin/zsh
# Paint the maize, grow it and pack it: assets/models/k-maize.glb, assets/tex/k-maize.webp and k-maize_n.webp. tools/build-maize.sh [try]. try: into art/maize/out/assets, to look at it first (dev/maize.html?try)
set -e; cd "$(dirname "$0")/.."
art/b.sh maize/picture.py; art/b.sh maize/build.py; node art/maize/pack.mjs $1
