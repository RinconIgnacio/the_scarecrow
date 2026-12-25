#!/bin/sh
# The two children of the fair (art/kids): [WHO=boy] tools/build-kids.sh [skin] [cut] [fall] [sew] [hair] [mask] [whole] [pack], without a word all of it. Blender only for cloth and shade.
cd "$(dirname "$0")/.." && P=${PYTHON:-python3}; mkdir -p art/kids/out; W="${*:-skin cut fall sew hair mask whole pack}"; has() { case " $W " in *" $1 "*) return 0;; esac; return 1; }
both() { for w in ${WHO:-boy girl}; do $P art/kids/$1.py $w $2 & done; wait; }
if has skin; then both skin; fi
if has cut; then both cut; fi
if has fall; then for w in ${WHO:-boy girl}; do art/b.sh kids/fall.py -- $w; done; fi
if has sew; then both sew; fi
if has hair; then both hair; fi
if has mask; then $P art/kids/mask.py; fi
if has whole; then both whole; for w in ${WHO:-boy girl}; do art/b.sh kids/ao.py -- $w; done; both whole glb; fi
if has pack; then node art/kids/pack.mjs; fi
