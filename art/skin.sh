#!/bin/zsh
# Steps 4 and 5: bake, then paint. Steps 1 to 3 only when the shape changes (see each file).
cd ${0:h}; PY=${PY:-python3}
for k in color hit normal pos ao; do ./b.sh skin4_bake.py -- $k 2>&1 | grep -E "^(skin|cloth)|Error:" & done; wait
$PY skin5_paint.py skin & $PY skin5_paint.py cloth & wait
