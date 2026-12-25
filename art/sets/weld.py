# out/*.npz of chair.py, tv.py, carton.py and bundle.py become out/sets.bin, out/sets.json and the second picture, out/second.png.   python art/sets/weld.py
import numpy as np, json, os
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; W, H = 2048, 1024; S = np.zeros((H, W, 3), np.float32); S[..., :2] = .5; S[..., 2] = 1; blob = bytearray(); meta = {}; total = 0; all_ = {}
for part in ('chair', 'tv', 'carton', 'bundle'):
    if not os.path.exists(OUT + part + '.npz'): print('no', part); continue
    d = np.load(OUT + part + '.npz')
    if 'region/at' in d: x, y = d['region/at']; s, a = d['region/S'], d['region/A']; h, w = a.shape; print(part, 'slopes', np.round(np.percentile(np.abs(s), [50, 90, 99, 99.9]), 3)); S[y:y + h, x:x + w, :2] = np.clip(.5 + .5 * s / .8, 0, 1); S[y:y + h, x:x + w, 2] = np.clip(a, 0, 1)
    for name in sorted({k.split('/')[0] for k in d.files} - {'region'}): all_.setdefault(name, []).append({q: d[f'{name}/{q}'] for q in 'PNUCKF'}) # a name that two scripts give is one thing
for name, l in all_.items():
    o = np.cumsum([0] + [len(s['P']) for s in l]); P, N, U, C, K = (np.concatenate([s[q] for s in l]) for q in 'PNUCK'); F = np.concatenate([s['F'] + k for s, k in zip(l, o)]); U = U / 4; assert U.min() > -1e-6 and U.max() <= 1, (name, 'uv', U.min(0), U.max(0), sorted(set(K[(U.min(1) < 0) | (U.max(1) > 1)])))
    n = np.linalg.norm(N, axis=1); N[n < .5] = (0, 1, 0); C = np.clip(C, 0, 1); key = np.concatenate([np.round(P * 5e4), np.round(N * 80), np.round(U * 65535), np.round(C * 255), K[:, None]], 1).astype(np.int64); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    a = [P[i].astype('<f4'), N[i].astype('<f4'), np.round(U[i] * 65535).astype('<u2'), np.round(C[i][:, 3:] * 65535).astype('<u2'), np.concatenate([np.round(C[i][:, :3] * 255), K[i][:, None]], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(i), 'f': len(F), 'at': len(blob)}; total += len(F); [blob.extend(q.tobytes()) for q in a]; print(f'{name:9}{len(F):7} triangles {len(i):7} points')
open(OUT + 'sets.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'sets.json', 'w')); Image.fromarray((S * 255 + .5).astype(np.uint8)).save(OUT + 'second.png'); print('all', total, 'triangles')
