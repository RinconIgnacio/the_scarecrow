"""hard.npz with shade.npz, and soft.npz, side by side in out/gear.bin, for pack.mjs. Metres on the cloth or wood are kept in eighths of a millimetre, colours as their square roots.   PY art/gear/flat.py"""
import json, os
import numpy as np
O = os.path.dirname(os.path.abspath(__file__)) + '/out/'; meta = {}; blob = bytearray(); u8 = lambda x: np.uint8(np.round(np.clip(x, 0, 1) * 255)); u16 = lambda x: np.uint16(np.round(np.clip(x, 0, 1) * 65535)); shade = np.load(O + 'shade.npz')
for f in ('hard', 'soft'):
    d = np.load(O + f + '.npz')
    for k in dict.fromkeys(n.split('.')[0] for n in d.files):
        g = lambda a: d[f'{k}.{a}']; P, N, F = g('P').astype('<f4'), g('N').astype('<f4'), g('F').astype('<u4'); soft = f'{k}.T' in d.files
        if soft: M, C, X = u16(g('M') / 8), np.repeat(u8(g('C')), 4, 1), u16(g('T'))
        else: q = g('U'); q = q - np.floor(np.minimum(q.min(0), 0)); assert q.max() < 8, (k, q.max()); M = u16(q / 8); m = g('M'); a = shade[k] if k in shade.files else np.ones(len(P)); C = np.concatenate([u8(np.sqrt(g('C'))), u8(.32 + .68 * a)[:, None]], 1); X = np.stack([u8(m[:, 0]), u8(m[:, 1]), np.uint8(m[:, 2] * 10), u8(np.sqrt(m[:, 3] / .5))], 1)
        meta[k] = dict(v=len(P), f=len(F), at=len(blob), soft=soft)
        for a in (P, N, M, C, X, F): blob.extend(a.tobytes())
        blob.extend(b'\0' * (-len(blob) % 4))
open(O + 'gear.bin', 'wb').write(blob); json.dump(meta, open(O + 'gear.json', 'w'))
