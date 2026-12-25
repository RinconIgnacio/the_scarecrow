#!/bin/sh
# Many players at once, each in its own node: dev/stories.sh "part=station&at=2|{}" "part=station&at=2|{\"clumsy\":4}" … ; LINES_=n shows the last n lines of each
cd "$(dirname "$0")/.."; out=$(mktemp -d); i=0; for job in "$@"; do i=$((i+1)); (node dev/story.mjs "${job%%|*}" "${job#*|}" > "$out/$i" 2>&1; echo "exit $?" >> "$out/$i") & [ $((i % 8)) = 0 ] && wait; done; wait
i=0; for job in "$@"; do i=$((i+1)); echo "=== $job"; tail -n "${LINES_:-3}" "$out/$i" | cut -c1-700; done; rm -r "$out"
