"""Run python3 tools/pack-hunter.py [output-directory] with Git history and FFmpeg.

Build both models from the original GLB to avoid repeated JPEG compression.
Only the three square texture slots change. The LOD index still addresses the
same vertices and both variants use the same rig.
"""
import json
from pathlib import Path
import struct
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'assets'
source = subprocess.check_output(
    ['git', 'show', '37212acf063b12d8015176fc661601b64cd780ac:assets/creeper.glb'], cwd=root)


def jpeg(data, quality, mobile):
    scale = ['-vf', 'scale=1024:1024:flags=lanczos'] if mobile else []
    return subprocess.check_output([
        'ffmpeg', '-loglevel', 'error', '-i', 'pipe:0', *scale, '-frames:v', '1',
        '-c:v', 'mjpeg', '-pix_fmt', 'yuvj444p', '-q:v', str(quality),
        '-huffman', 'optimal', '-f', 'image2pipe', 'pipe:1'
    ], input=data)


def build(mobile):
    size = struct.unpack_from('<I', source, 12)[0]
    doc = json.loads(source[20:20 + size])
    binary = source[28 + size:]
    assert [image['name'] for image in doc['images']] == ['body', 'visage', 'normal']
    assert [image['bufferView'] for image in doc['images']] == [0, 1, 2]
    blob = bytearray()
    for i, view in enumerate(doc['bufferViews']):
        start = view['byteOffset']
        data = binary[start:start + view['byteLength']]
        if i < 2 or (mobile and i == 2):
            data = jpeg(data, 3 if i == 0 and not mobile else 2, mobile)
            doc['images'][i]['mimeType'] = 'image/jpeg'
        view.update(byteOffset=len(blob), byteLength=len(data))
        blob.extend(data)
        blob.extend(b'\0' * (-len(data) % 4))

    doc['buffers'][0]['byteLength'] = len(blob)
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    header = struct.pack('<4sIII4s', b'glTF', 2, 28 + len(meta) + len(blob), len(meta), b'JSON')
    return header + meta + struct.pack('<I4s', len(blob), b'BIN\0') + blob


out.mkdir(exist_ok=True, parents=True)
(out / 'creeper.glb').write_bytes(build(False))
(out / 'creeper-mobile.glb').write_bytes(build(True))
