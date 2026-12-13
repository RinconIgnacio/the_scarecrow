"""Build a local-only copy that runs an in-page script inside the game's block (default checks.js).
  python3 tests/playtest.py playtest.html            # scripted checks
  python3 tests/playtest.py pacing.html pacing.js    # pacing lower bounds
"""
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('playtest.html')
script = sys.argv[2] if len(sys.argv) > 2 else 'checks.js'
if out.exists():
    raise SystemExit(f'Choose an unused output path instead of {out}')
subprocess.run([sys.executable, root / 'bundle.py', out], check=True)
html = out.read_text(encoding='utf8')
marker = 'frame();\n}'
assert html.count(marker) == 1, 'Game loop entry point changed'
checks = Path(__file__).with_name(script).read_text(encoding='utf8')
html = html.replace(marker, checks + '\n}')
out.write_text(html, encoding='utf8')
