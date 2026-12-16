"""Build a local-only copy that runs an in-page script inside the game's block (default checks.js).
  python3 tests/playtest.py playtest.html            # scripted checks
  python3 tests/playtest.py pacing.html pacing.js    # pacing lower bounds
tests/probe.sh builds the same page in memory and opens it in ego lite (see tests/README.md).
"""
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
marker = 'frame();\n}'


def bundle(out):
    """Bundle the working tree into `out` and return its HTML; an in-page script goes in place of `marker`."""
    subprocess.run([sys.executable, root / 'bundle.py', out], check=True)
    html = out.read_text(encoding='utf8')
    assert html.count(marker) == 1, 'Game loop entry point changed'
    return html


if __name__ == '__main__':
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('playtest.html')
    script = sys.argv[2] if len(sys.argv) > 2 else 'checks.js'
    if out.exists():
        raise SystemExit(f'Choose an unused output path instead of {out}')
    checks = Path(__file__).with_name(script).read_text(encoding='utf8')
    game = bundle(out)
    if Path(script).stem in ('night', 'opening'):
        game = game.replace(' data-journey>', '>', 1)
    out.write_text(game.replace(marker, checks + '\n}'), encoding='utf8')
