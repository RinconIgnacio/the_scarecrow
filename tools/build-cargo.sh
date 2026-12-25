#!/bin/sh
# Rebuilds the open van and what the mirror and the belt need: sh tools/build-cargo.sh. The van is cut out of w-van.glb, the room behind it is the one from v-cargo.glb, his head and arm come out of him.glb: run it again when one of those three changes
set -e; cd "$(dirname "$0")/.."
node art/cargo/van.mjs; node art/cargo/coat_look.mjs; art/b.sh cargo/build.py; node art/cargo/pack.mjs
node art/cargo/cab.mjs
