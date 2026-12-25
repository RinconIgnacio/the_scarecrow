"""hard.npz and coats.npz side by side in out/things.bin, for pack.mjs. Places on the cloth are kept in quarters of a millimetre, colours as their square roots."""
import json, os
import numpy as np
O = os.path.dirname(os.path.abspath(__file__)) + '/out/'; meta = {}; blob = bytearray(); u8 = lambda x: np.uint8(np.round(np.clip(x, 0, 1) * 255)); u16 = lambda x: np.uint16(np.round(np.clip(x, 0, 1) * 65535))
for f in ('hard', 'coats'):
    d = np.load(O + f + '.npz')
    for k in dict.fromkeys(n.split('.')[0] for n in d.files):
        g = lambda a: d[f'{k}.{a}']; P, N, F = g('P').astype('<f4'), g('N').astype('<f4'), g('F').astype('<u4')
        if f == 'coats': M, C, X = u16(g('M') / 8 + .5), np.concatenate([u8(np.sqrt(np.clip(g('C')[:, :3], 0, 1))), u8(g('C')[:, 3:] * 16 / 255)], 1), u16(g('T') * [1, -1] + [0, 1])
        else: q = g('U'); M = u16((q - np.floor(q.min(0))) / 8); m = g('M'); C = np.concatenate([u8(np.sqrt(g('C'))), u8(g('A'))[:, None]], 1); X = np.concatenate([u8(m[:, :2]), u8(m[:, 2:] * 8 / 255), np.zeros((len(m), 1), 'u1')], 1)
        meta[k] = dict(v=len(P), f=len(F), at=len(blob), coat=f == 'coats')
        for a in (P, N, M, C, X, F): blob.extend(a.tobytes())
        blob.extend(b'\0' * (-len(blob) % 4))
open(O + 'things.bin', 'wb').write(blob); json.dump(meta, open(O + 'things.json', 'w'))
