#!/bin/sh
# Rebuilds the level crossing: sh tools/build-crossing.sh. Its surfaces are the mill's (w-*) and the cab's (v-*), its rain, road, sky and light are code (src/crossing-world.js)
set -e; cd "$(dirname "$0")/.."
art/b.sh crossing/build.py; node art/crossing/pack.mjs
