"""The cloth on his table: one length of linen, laid on and left to hang, their knees against it from outside. python table.py -> out/cloth.bin + .json and a picture. Half a minute"""
from folk import *
import json, subprocess
W, D, HI, LEFT = 5.4, 1.2, .78, .56; A, B, S = W + 2 * LEFT, D + 2 * LEFT, .026
nx, ny = round(A / S) + 1, round(B / S) + 1; u, v = np.meshgrid(np.linspace(-A / 2, A / 2, nx), np.linspace(-B / 2, B / 2, ny)); uv = np.stack([u.ravel(), v.ravel()], 1); q = np.maximum(abs(uv) - (W / 2, D / 2), 0); m = q.min(1) > 0; uv[m] = np.sign(uv[m]) * ((W / 2, D / 2) + q[m] * (q[m].max(1) / np.linalg.norm(q[m], axis=1))[:, None]) # round corners, or they would lie on the floor
i = np.arange(nx * ny).reshape(ny, nx); F = fast.tris(np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4))
def pairs(dx, dy): a = i[max(0, -dy):ny - max(0, dy), max(0, -dx):nx - max(0, dx)].ravel(); return np.stack([a, a + dy * nx + dx], 1)
E = [(pairs(1, 0), 0.), (pairs(0, 1), 0.), (pairs(1, 1), 1e-5), (pairs(1, -1), 1e-5), (pairs(2, 0), 2e-4), (pairs(0, 2), 2e-4), (pairs(4, 0), 9e-4), (pairs(0, 4), 9e-4)]; e = np.concatenate([a for a, _ in E]); c = np.concatenate([np.full(len(a), k) for a, k in E]); r = np.linalg.norm(uv[e[:, 0]] - uv[e[:, 1]], axis=1); j = np.random.default_rng(1).permutation(len(e))
SEATS = [(-3.15, 0, np.pi / 2), *((x, -1.05, 0) for x in (-1.9, -.95, 0, .95, 1.9)), *((x, 1.05, np.pi) for x in (1.9, 0, -.95, -1.9))]
def ball(p, r): return heads_lathe([(0, -r), (r * .5, -r * .866), (r * .866, -r * .5), (r, 0), (r * .866, r * .5), (r * .5, r * .866), (0, r)], 10, p)
def heads_lathe(prof, n, p): from things import lathe; g = lathe(prof, n); return g[0] + p, g[1]
parts = [(BOX * V(W / 2 - .004, .10, D / 2 - .004) + V(0, HI - .104, 0), BOXF)]
for x, z, y in SEATS:
    for s in (-1, 1): R = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]]); parts.append(ball(R @ V(s * .105, .505, .415) + V(x, 0, z), .085))
import pickle; WHO = dict(zip(range(6), ('father', 'suit', 'blouse', 'mother', 'vest', 'blouse'))) | {6: 'vest', 8: 'blouse', 9: 'cardi'} # what they wear below pushes the cloth in
for i, id in WHO.items():
    q = np.concatenate([a['thin']['photo'][np.unique(a['low'])] for a in pickle.load(open(f'{fast.OUT}{id}.fine.pkl', 'rb'))['parts'] if a['name'] in ('trousers', 'skirt', 'shoe_l', 'shoe_r')]); X0, z0, yaw = SEATS[i]; R = np.array([[np.cos(yaw), 0, np.sin(yaw)], [0, 1, 0], [-np.sin(yaw), 0, np.cos(yaw)]])
    for y in np.arange(.14, .60, .05):
        for a in np.linspace(-.24, .24, 7):
            m = (abs(q[:, 1] - y) < .045) & (abs(q[:, 0] - a) < .05)
            if m.any() and q[m, 2].max() > .36: parts.append(ball(R @ V(a, y, q[m, 2].max() - .050) + V(X0, 0, z0), .058))
n = np.cumsum([0] + [len(p[0]) for p in parts]); body_ = np.concatenate([p[0] for p in parts]); bt = np.concatenate([p[1] + k for p, k in zip(parts, n)])
x = np.stack([uv[:, 0], np.full(len(uv), HI + .012), -uv[:, 1]], 1); x[:, 1] += .002 * np.sin(uv[:, 0] * 9) * np.sin(uv[:, 1] * 7); rng = np.random.default_rng(4); g0 = np.exp(-np.maximum(abs(uv[:, 0]) - W / 2, 0) * 9); x[:, 1] += .004 * np.sin(uv[:, 0] * 23 + 3 * np.sin(uv[:, 1] * 3))
w = np.ones(len(uv)); x, vel, _ = fast.sim(x, w, e[j], r[j], c[j], body_[None], bt, np.full(len(body_), .004), steps=2600, dt=1 / 900, air=2.2, rub=.9)
for _ in range(3): d = np.zeros_like(x); a, b = np.concatenate([E[0][0], E[1][0]]).T; [np.add.at(d, p, x[q] - x[p]) for p, q in ((a, b), (b, a))]; x = x + d / np.maximum(np.bincount(np.r_[a, b]), 1)[:, None] * .5 # ironed
from scipy.ndimage import gaussian_filter, maximum_filter
def clear(x):
    "nothing of them comes through: the linen lies on their knees and skirts, seen from inside"
    for i, id in WHO.items():
        X0, z0, yaw = SEATS[i]; R = np.array([[np.cos(yaw), 0, np.sin(yaw)], [0, 1, 0], [-np.sin(yaw), 0, np.cos(yaw)]]); h = np.zeros((70, 90))
        for a in pickle.load(open(f'{fast.OUT}{id}.fine.pkl', 'rb'))['parts']:
            if a['name'] not in ('trousers', 'skirt', 'shoe_l', 'shoe_r', 'legs'): continue
            t = a['thin']['photo'][a['low']]; b = np.array([(j / 9, k / 9, 1 - (j + k) / 9) for j in range(10) for k in range(10 - j)]); q = np.einsum('bk,tkc->tbc', b, t).reshape(-1, 3); q = q[(abs(q[:, 0]) < .44) & (q[:, 1] < .69) & (q[:, 1] > 0)]; np.maximum.at(h, ((q[:, 1] * 100).astype(int), (q[:, 0] * 100 + 45).astype(int)), q[:, 2])
        h = gaussian_filter(maximum_filter(h, 5), 1.2); l = (x - (X0, 0, z0)) @ R; m = (abs(l[:, 0]) < .44) & (l[:, 1] < .69) & (l[:, 2] > 0) & (l[:, 2] < .7); l[m, 2] = np.maximum(l[m, 2], h[(l[m, 1] * 100).astype(int), (l[m, 0] * 100 + 45).astype(int)] + .012); x = np.where(m[:, None], l @ R.T + (X0, 0, z0), x)
    return x
for k in range(6):
    x = clear(x)
    if k < 5: d = np.zeros_like(x); [np.add.at(d, p, x[q] - x[p]) for p, q in ((a, b), (b, a))]; side = np.clip((HI - .03 - x[:, 1]) / .05, 0, 1); x = x + d / np.maximum(np.bincount(np.r_[a, b]), 1)[:, None] * .5 * side[:, None]
flip = np.cross(x[F[:, 1]] - x[F[:, 0]], x[F[:, 2]] - x[F[:, 0]])[:, 1].mean() < 0; F = F[:, ::-1] if flip else F; top = x[:, 1] > HI - .012; print('hangs to', x[:, 1].min().round(3), 'top', np.percentile(x[top, 1], [1, 50, 99]).round(4))
x.astype('f4').tofile(fast.OUT + 'cloth.x'); uv.astype('f4').tofile(fast.OUT + 'cloth.uv'); F.astype('u4').tofile(fast.OUT + 'cloth.f'); json.dump(dict(v=len(uv), t=len(F), a=A, b=B), open(fast.OUT + 'cloth.json', 'w'))
from PIL import Image
P = [(x, F, (.6, .58, .52))]; Image.fromarray(np.concatenate([wear.show(P, e_, t_, k, (900, 420), lamp=l_) for e_, t_, k, l_ in (((-3.5, 1.9, 4), (-.8, .5, 0), 32, (2, 3, 4)), ((0, 1.2, 3.2), (0, .5, 0), 30, (3, 2, 2)))])).save(fast.OUT + 'cloth.jpg', quality=90)
