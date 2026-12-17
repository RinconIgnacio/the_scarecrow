"""Build a standalone offline copy using only the Python standard library."""
import argparse
import base64
import json
import mimetypes
import re
from pathlib import Path

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('out', nargs='?', type=Path, default=Path('The-Scarecrow.html'))
parser.add_argument('--private-motion', type=Path, help="Optional local joint tracks, never for Pages")
args = parser.parse_args()
out = args.out
if args.private_motion and root in out.resolve().parents:
    parser.error("Choose an output outside this checkout for private motion")


def uri(path):
    mime = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def script(match):
    code = (root / match[1]).read_text(encoding='utf8')
    if match[1] == 'assets/voices.js':
        bank = json.loads(code.split('=', 1)[1].strip().rstrip(';'))
        dialogue = (root / 'roadmix.js').read_text(encoding='utf8')
        takes = {k: v for k, v in bank.items() if k in dialogue}
        for entry in takes.values():
            for take in entry.values():
                if take[0].startswith('assets/voices/'):
                    take[0] = base64.b64encode((root / take[0]).read_bytes()).decode('ascii')
        code = 'window.tapeVoices=' + json.dumps(takes, ensure_ascii=False) + ';'
    return '<script>' + code.replace('</script>', r'<\/script>') + '</script>'


if args.private_motion:
    parser.error('This driving preview uses only the original hand rig.')

html = (root / 'index.html').read_text(encoding='utf8')
css = (root / 'road.css').read_text(encoding='utf8')
css = re.sub(r'url\((assets/[^)]+)\)', lambda m: 'url(' + uri(root / m[1]) + ')', css)
html = html.replace('<link rel="stylesheet" href="road.css">', '<style>' + css + '</style>')
assets = ('soil.webp', 'crown.webp', 'maize.webp', 'meadow.webp', 'pickup.glb',
          'farm_pickup_cab.glb', 'hands.glb', 'pumphouse.glb', 'harrow.glb', 'blacktruck.glb',
          'creeper-mobile.glb', 'crate.glb', 'boards.webp','double-face.glb', 'road/asphalt.webp','road/tree-ash-m.webp','road/tree-oak-m.webp')
assets += tuple('audio/' + name + '.mp3' for name in
                ('rev','horn','rattle','slam','glass','pant','clatter','generator','wind','static',
                 'camera','pipe','cassette','door','grass0','grass1','wings','music/hunt'))
textures = {'assets/' + name: uri(root / 'assets' / name) for name in assets}
loader = ('<script>window.roadFiles=' + json.dumps(textures) +
          ';THREE.DefaultLoadingManager.setURLModifier(url=>roadFiles[url]||url);'
          'window.roadIdle=' + json.dumps(uri(root / 'assets/audio/idle.mp3')) + ';</script>')
html = html.replace('<script src="driving.js"', loader + '<script src="driving.js"')
html = re.sub(r'<script src="([^"]+)"></script>', script, html)
assert '<script src=' not in html and 'href="road.css' not in html
license_files = sorted((root / 'assets').glob('*.txt')) + [root / 'assets/road/CREDITS.txt']
licenses = '\n'.join(p.read_text(encoding='utf8') for p in license_files)
html = html.replace('</body>', '<script type="text/plain" id="licenses">' + licenses + '</script></body>')
out.write_text(html, encoding='utf8')
