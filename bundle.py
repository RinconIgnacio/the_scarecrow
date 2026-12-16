"""Build a standalone offline copy using only the Python standard library."""
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
out = Path(sys.argv[1] if len(sys.argv) > 1 else 'The-Scarecrow.html')


# Zone files built in parallel; the game falls back to a placeholder room without them.
OPTIONAL = {'crypt.js', 'station.js'}


def uri(path):
    mime = mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def script(match):
    path = root / match[1].split('?')[0]
    if not path.exists() and match[1].split('?')[0] in OPTIONAL:
        return ''
    code = path.read_text(encoding='utf8')
    if path.name == 'voices.js':
        # Embed the same MP3s for file:// playback, preserving both languages and timings.
        code = re.sub(r'assets/voices/[a-f0-9]+\.mp3',
                      lambda m: base64.b64encode((root / m[0]).read_bytes()).decode('ascii'), code)
    return '<script>' + code.replace('</script>', '<\\/script>') + '</script>'


html = (root / 'index.html').read_text(encoding='utf8')
css = (root / 'style.css').read_text(encoding='utf8')
css = re.sub(r'url\((assets/[^)]+)\)', lambda m: 'url(' + uri(root / m[1].split("?")[0]) + ')', css)
html = re.sub(r'<link rel="stylesheet" href="style\.css(\?v=\w+)?">', lambda m: '<style>' + css + '</style>', html)
html = re.sub(r'(src|poster)="(assets/cover\.(?:webp|mp4))\?v=\w+"', lambda m: f'{m[1]}="{uri(root / m[2])}"', html)
audio = {p.relative_to(root/"assets/audio").with_suffix("").as_posix(): uri(p) for p in (root/"assets/audio").rglob("*.mp3")}
html = html.replace("</head>", "<script>window.embeddedAudio=" + json.dumps(audio) + "</script></head>")
textures = {'assets/' + p.name: uri(p) for p in [*(root/'assets').glob('*.webp'), *(root/'assets').glob('*.glb')] if p.stem not in ('cover', 'creeper-mobile')}
textures['assets/creeper-lod.bin'] = uri(root / 'assets/creeper-lod.bin')
loader = '<script>const textures=' + json.dumps(textures) + ';THREE.DefaultLoadingManager.setURLModifier(url=>textures[url.split("?")[0]]||url);</script>'
html = re.sub(r'<script src="farm\.js', lambda m: loader + m[0], html)
html = re.sub(r'<script src="([^"]+)"></script>', script, html)
assert '<script src=' not in html and 'href="style.css' not in html, 'a script or stylesheet was not inlined'
licenses = '\n'.join(p.read_text(encoding='utf8') for p in sorted((root/'assets').glob('*.txt')))
html = html.replace('</body>', '<script type="text/plain" id="licenses">' + licenses + '</script></body>')
out.write_text(html, encoding='utf8')
