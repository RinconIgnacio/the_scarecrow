#!/bin/zsh
# Double-click to play. Close this window to stop.
cd "$(dirname "$0")" || exit 1
curl -s -o /dev/null localhost:8124 && { open http://localhost:8124; exit; }
(sleep 1; open http://localhost:8124) &
exec node tools/serve.mjs
