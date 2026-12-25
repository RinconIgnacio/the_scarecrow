"""How much light reaches every corner of what hard.py made: rays against the thing itself, what stands beside it, and the floor.
dev/blender.sh gear/shade.py    reads out/hard.npz, writes out/shade.npz"""
import os, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
T0 = time.time(); O = os.path.dirname(os.path.abspath(__file__)) + '/out/'; d = np.load(O + 'hard.npz'); names = list(dict.fromkeys(k.split('.')[0] for k in d.files)); out = {}; r = np.random.default_rng(2); dirs = r.normal(size=(22, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); ROOMS = {'table', 'cotton', 'gallery', 'press', 'choir'}; FAR = .30
for k in names:
    P, N, F = d[k + '.P'], d[k + '.N'], d[k + '.F']; V, T = P, F
    if k in ROOMS or k == 'chair': n = len(P); V = np.concatenate([P, [(-40, 0, -40), (40, 0, -40), (40, 0, 40), (-40, 0, 40)]]); T = np.concatenate([F, [(n, n + 1, n + 2), (n, n + 2, n + 3)]])
    bv = BVHTree.FromPolygons(V.tolist(), T.tolist()); key, inv = np.unique(np.round(np.concatenate([P * 2000, N * 20], 1)).astype(int), axis=0, return_index=True)[1], None; inv = np.unique(np.round(np.concatenate([P * 2000, N * 20], 1)).astype(int), axis=0, return_inverse=True)[1].ravel(); a = np.ones(len(key)); D = [Vector(v) for v in dirs]; D2 = [-v for v in D]
    for i, j in enumerate(key):
        n = N[j]; p = Vector(P[j] + n * .0008); s = dirs @ n; hit = 0
        for q in range(len(D)):
            h = bv.ray_cast(p, D[q] if s[q] > 0 else D2[q], FAR)[3]
            if h is not None: hit += abs(s[q]) * (1 - (h / FAR) ** .6)
        a[i] = 1 - hit / np.abs(s).sum()
    out[k] = a[inv]; print(k, len(P), a.mean().round(2), round(time.time() - T0, 1), 's', flush=True)
np.savez(O + 'shade.npz', **out)
