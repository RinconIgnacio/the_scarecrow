# The five halves (out/halves.npz) laid flat and packed into one picture: out/beasts.npz. Each piece starts as it is seen from the side and is then eased until nothing is stretched. python -I art/ride/unwrap.py
import os, time; import numpy as np; from PIL import Image, ImageDraw; from scipy.sparse import coo_matrix; from scipy.sparse.linalg import factorized; from scipy.ndimage import binary_dilation
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; z = np.load(OUT + 'halves.npz'); NAMES = ['horse', 'bull', 'rooster', 'pig', 'hare']; SIZE = dict(horse=1.12, bull=1., rooster=1.02, pig=1., hare=1.); r = np.random.default_rng(1)
marks = np.load(OUT + 'marks.npz')
def charts(P, F, hair, small=14): # what looks outwards, what looks inwards, and the mane for itself
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); side = (n[:, 0] > -.12).astype(int); edge = {}; near = [[] for _ in F]
    for i, f in enumerate(F.tolist()):
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): edge.setdefault((min(a, b), max(a, b)), []).append(i)
    for e in edge.values():
        if len(e) == 2: near[e[0]].append(e[1]); near[e[1]].append(e[0])
    side = side + 2 * hair # 0 1, hair 2 3
    for _ in range(4): side = np.array([np.bincount([side[j] for j in q] + [side[i]], minlength=4).argmax() for i, q in enumerate(near)])
    for go in range(3):
        lab = -np.ones(len(F), int); c = []
        for i in range(len(F)):
            if lab[i] >= 0: continue
            st, got = [i], [i]; lab[i] = len(c)
            while st:
                for j in near[st.pop()]:
                    if lab[j] < 0 and side[j] == side[i]: lab[j] = len(c); st.append(j); got.append(j)
            c.append(got)
        few = [g for g in c if len(g) < small]
        if not few or go == 2: return [(np.array(g), bool(side[g[0]] % 2)) for g in c]
        for g in few: o = [side[j] for i in g for j in near[i] if side[j] != side[i]]; side[g] = np.bincount(o).argmax() if o else side[g[0]]
def flat(P, F, out, turns=30): # as rigid as it can be
    ids, t = np.unique(F, return_inverse=True); t = t.reshape(-1, 3); p = P[ids]; n = len(ids); u = np.stack([p[:, 2] * (-1 if out else 1), p[:, 1]], 1); e1, e2 = p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]; l = np.linalg.norm(e1, axis=1); a = (e1 * e2).sum(1) / l; h = np.sqrt(np.maximum((e2 * e2).sum(1) - a * a, 1e-12)); X = np.stack([np.stack([l * 0, l * 0], 1), np.stack([l, l * 0], 1), np.stack([a, h], 1)], 1)
    I, J, W, D, T = [], [], [], [], []
    for k in range(3): i, j, o = k, (k + 1) % 3, (k + 2) % 3; q, s = X[:, i] - X[:, o], X[:, j] - X[:, o]; c = np.clip((q * s).sum(1) / np.maximum(np.abs(q[:, 0] * s[:, 1] - q[:, 1] * s[:, 0]), 1e-9), .02, 8); I.append(t[:, i]); J.append(t[:, j]); W.append(c); D.append(X[:, i] - X[:, j]); T.append(np.arange(len(t)))
    I, J, W, D, T = map(np.concatenate, (I, J, W, D, T)); L = coo_matrix((np.concatenate([W, W, -W, -W, [1e-6 * 0 + 1.]]), (np.concatenate([I, J, I, J, [0]]), np.concatenate([I, J, J, I, [0]]))), (n, n)).tocsc(); solve = factorized(L)
    for _ in range(turns): d = u[I] - u[J]; S = np.zeros((len(t), 2, 2)); np.add.at(S, T, W[:, None, None] * d[:, :, None] * D[:, None, :]); th = np.arctan2(S[:, 1, 0] - S[:, 0, 1], S[:, 0, 0] + S[:, 1, 1]); c, s = np.cos(th)[T], np.sin(th)[T]; b = np.stack([c * D[:, 0] - s * D[:, 1], s * D[:, 0] + c * D[:, 1]], 1) * W[:, None]; B = np.zeros((n, 2)); np.add.at(B, I, b); np.add.at(B, J, -b); B[0] += u[0]; u = np.stack([solve(B[:, k]) for k in (0, 1)], 1)
    q = u[t]; e, f = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; ar = (e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) / 2; return q, (ar < 0).sum(), np.abs(ar).sum()
all_ = []
for n in NAMES:
    P, F = z[n + '_P'], z[n + '_F'].astype(int); bad = 0
    for g, out in charts(P, F, marks[n]): q, b, a = flat(P, F[g], out); bad += b; all_.append([n, g, q * SIZE[n], a])
    print(n, 'pieces', sum(a[0] == n for a in all_), 'turned over', bad)
M = 512; pad = 1 # pack on a coarse grid, the biggest first, eight ways round
def mask(q, s): q = (q - q.min((0, 1))) * s * M + pad + 1; w, h = np.ceil(q.max((0, 1))).astype(int) + pad + 2; i = Image.new('L', (w, h)); d = ImageDraw.Draw(i); [d.polygon([tuple(x) for x in t], fill=1, outline=1) for t in q]; return binary_dilation(np.asarray(i) > 0, iterations=pad)
def pack(s, go):
    full = np.zeros((M, M), 'f4'); put = {}; f = np.exp(r.normal(0, .45 * (go > 0), len(all_))); order = sorted(range(len(all_)), key=lambda i: -all_[i][3] * f[i])
    for i in order:
        best = None; ft = np.fft.rfft2(full)
        for k in range(8 if all_[i][3] > .004 else 4):
            th = k * np.pi / (4 if all_[i][3] > .004 else 2); R = np.array([[np.cos(th), np.sin(th)], [-np.sin(th), np.cos(th)]]); q = all_[i][2] @ R; m = mask(q, s); h, w = m.shape
            if h >= M or w >= M: continue
            K = np.zeros((M, M), 'f4'); K[:h, :w] = m; hit = np.fft.irfft2(ft * np.conj(np.fft.rfft2(K)), (M, M))[:M - h + 1, :M - w + 1]; free = np.argwhere(hit < .5)
            if not len(free): continue
            c = free[np.argmin(np.maximum(free[:, 0] + h, free[:, 1] + w) * 1000 + free.sum(1))]; score = max(c[0] + h, c[1] + w) * 1000 + c.sum()
            if best is None or score < best[0]: best = (score, c, q, m)
        if best is None: return None
        _, (y, x), q, m = best; full[y:y + m.shape[0], x:x + m.shape[1]] += m; put[i] = ((q - q.min((0, 1))) * s * M + pad + 1 + (x, y)) / M
    return put, full.mean()
got = None; t0 = time.time(); s = .33
while time.time() - t0 < 42 and s < .6:
    q = None
    for go in range(12):
        q = pack(s, go)
        if q or time.time() - t0 > 42: break
    if not q: break
    got = q, s; s *= 1.025
(put, used), s = got; U = {n: np.zeros((len(z[n + '_F']), 3, 2)) for n in NAMES}
for i, q in put.items(): U[all_[i][0]][all_[i][1]] = q
print('scale', round(s, 3), 'filled', round(float(used), 2), 'mm a texel', round(1000 / (s * 1024), 2)); np.savez(OUT + 'beasts.npz', **{k: z[k] for k in z.files}, **{n + '_U': U[n] for n in NAMES})
