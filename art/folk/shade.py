"""How much of the sky every point of her sees: art/b.sh folk/shade.py -> out/ao.npz; with -- picture.jpg also a look at the whole of her"""
import os, sys, time; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/..']
from kit import *
import numpy as np; from mathutils.bvhtree import BVHTree; HERE = os.path.dirname(os.path.abspath(__file__)); O = HERE + '/out/'
D = np.load(O + 'parts.npz'); t0 = time.time(); names = ('skin', 'eyes', 'hair', 'dress', 'cardigan'); wisp = lambda k: D[k + '.f'][D['hair.kind'] == 0] if k == 'hair' else D[k + '.f']; P = np.concatenate([D[k + '.p'] for k in names]); off = np.cumsum([0] + [len(D[k + '.p']) for k in names]); F = np.concatenate([wisp(k) + o for k, o in zip(names, off)]); tree = BVHTree.FromPolygons(P.tolist(), F.tolist()); N = 40; r = np.random.default_rng(1); u = (np.arange(N) + .5) / N; g = np.arange(N) * 2.39996; L = np.stack([np.sqrt(u) * np.cos(g), np.sqrt(u) * np.sin(g), np.sqrt(1 - u)], 1); FAR = .28; out = {}; ray = tree.ray_cast
for k in names:
    p, n = D[k + '.p'], D[k + '.n']; a = np.cross(n, np.where(abs(n[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]])); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-9; b = np.cross(n, a); o = p + n * (.0025 if k in ('dress', 'cardigan', 'hair') else .0014); ao = np.empty(len(p)); t = r.uniform(0, 6.28, len(p))
    for i in range(len(p)):
        c, s = math.cos(t[i]), math.sin(t[i]); A = a[i] * c + b[i] * s; B = b[i] * c - a[i] * s; q = Vector(o[i]); h = 0.
        for d in L @ np.stack([A, B, n[i]]):
            z = ray(q, Vector(d), FAR)[3]
            if z is not None: h += 1 - z / FAR
        ao[i] = 1 - h / N
    if k == 'hair': i = np.unique(D['hair.f'][D['hair.kind'] == 2]); ao[i] = np.maximum(ao[i], .75) # a single hair starts inside her, but it is not dark
    out[k] = ao.astype('f4'); print(k, len(p), ao.mean().round(3), round(time.time() - t0, 1), flush=True)
np.savez(O + 'ao.npz', **out)
