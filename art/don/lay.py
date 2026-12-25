"""Lays his hands on the wooden ends of the armrests of lane sets: the palm sinks until it lies, then every finger closes joint by joint until the wood stops it, the thumb goes along the inner side. python lay.py -> hold.json, read by sit.py"""
import json
from sit import *
import sit as SIT
from chair import chair
from scipy.optimize import minimize
class Wood:
    """How far a point is outside the armrest (+) or in it (-)"""
    def __init__(s):
        v, F = chair(); T = v[F]; T = T[(abs(T[..., 0]).min(1) > .24) & (T[..., 1].min(1) < .06) & (T[..., 2].max(1) > .40)]; e = np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max(1); P, N = [], []
        for t, l in zip(T, e): n = max(2, int(l / .0016)); a, b = np.meshgrid(np.arange(n + 1) / n, np.arange(n + 1) / n); m = a + b <= 1.0001; a, b = a[m], b[m]; P.append(t[0] + a[:, None] * (t[1] - t[0]) + b[:, None] * (t[2] - t[0])); q = np.cross(t[1] - t[0], t[2] - t[0]); N.append(np.broadcast_to(q / max(np.linalg.norm(q), 1e-12), P[-1].shape))
        s.P, s.N = np.concatenate(P), np.concatenate(N); up = s.N[(s.P[:, 2] > .640) & (abs(abs(s.P[:, 0]) - .345) < .01)]; s.N = s.N * np.sign(up[:, 2].sum()); s.t = cKDTree(s.P)
    def __call__(s, p): d, i = s.t.query(p); return np.where(((p - s.P[i]) * s.N[i]).sum(1) < 0, -d, d)
wood = Wood(); h = man(); W0 = {k: np.array([(i, x) for i, x in l.items()]) for k, l in h['w'].items()}; F, _ = quads(h, 'body'); N0 = normals(h['v'], F); hold = {}
def posed(h, bones): # the points of these bones where they are now, and which way they look
    ids = sorted({int(i) for b in bones for i, x in W0[b] if x > .5}); at = {i: k for k, i in enumerate(ids)}; P, Q = np.zeros((len(ids), 3)), np.zeros((len(ids), 3)); tot = np.zeros(len(ids))
    for b, l in W0.items():
        if b not in h['G']: continue
        R, t = h['G'][b]
        for i, x in l:
            if int(i) in at: k = at[int(i)]; P[k] += (R @ h['rest'][int(i)] + t) * x; Q[k] += R @ N0[int(i)] * x; tot[k] += x
    return P / tot[:, None], Q
def seat(s, **new): hold.setdefault(s, {}).update(new); SIT.HOLD.clear(); SIT.HOLD.update(hold); return sit(dict(h))
for s in 'lr':
    z = .674; seat(s, wrist=z, thumb=(0, 0, 0, 8, 14), **{f: (0, 0, 0) for f in FOUR})
    for _ in range(6): g = seat(s, wrist=z); P, Q = posed(g, [f'hand_{s}']); m = Q[:, 2] < -.2; low = wood(P[m]); z -= .7 * (np.sort(low)[:4].mean() + .0022) # flesh gives way a little
    print(s, 'wrist', round(z, 4), 'palm', np.sort(low)[:8].round(4))
    for f in ('middle', 'index', 'ring', 'pinky'): # a joint closes until any of the finger beyond it touches; one that finds no wood hangs like its neighbour
        side_ = hold[s][{'index': 'middle', 'ring': 'middle', 'pinky': 'ring'}[f]] if f != 'middle' else (30, 38, 18); c = [2, 6, 4]; far = lambda c: (lambda g: min(wood(posed(g, [f'{f}_0{i}_{s}'])[0]).min() for i in (1, 2, 3)))(seat(s, **{f: tuple(c)}))
        for j in range(3):
            lo, hi = c[j], side_[j] + (7, 6, 4)[j]
            for _ in range(7): # halving
                c[j] = (lo + hi) / 2; q = min(wood(posed(seat(s, **{f: tuple(c)}), [f'{f}_0{i}_{s}'])[0]).min() for i in range(j + 1, 4)); lo, hi = (c[j], hi) if q > -.0006 else (lo, c[j])
        hold[s][f] = tuple(float(x) for x in c); g = seat(s); print(' ', f, np.round(c, 1), 'gaps', [round(float(wood(posed(g, [f'{f}_0{j}_{s}'])[0]).min()) * 1e3, 1) for j in (1, 2, 3)], 'tip', g['bone'][f'{f}_03_{s}'][1].round(3))
    def cost(a): # the ball of the thumb on the inner side, a little below the top, not bent out of shape
        g = seat(s, thumb=tuple(a)); P = [wood(posed(g, [f'thumb_0{j}_{s}'])[0]) for j in (1, 2, 3)]; near = sum(abs(np.sort(q)[:3].mean() - .0004) * w for q, w in zip(P, (.3, 1, 1.6))); deep = sum(np.maximum(-q - .0010, 0).sum() for q in P); tip = g['bone'][f'thumb_03_{s}'][1]; return 100 * near + 200 * deep + .6 * max(0, tip[2] - .640) * 100 + .010 * np.sum((np.array(a) - (0, 0, 6, 12, 18)) ** 2 / np.array((30, 25, 20, 18, 18)) ** 2) * 10
    best = min((minimize(cost, x0, method='Nelder-Mead', options=dict(maxiter=110, xatol=.4, fatol=.002, initial_simplex=np.array([x0] + [np.array(x0) + d for d in np.diag((14., 12, 10, 10, 10))]))) for x0 in ((0., 0, 6, 12, 18), (-25., -12, 8, 14, 18))), key=lambda r: r.fun); hold[s]['thumb'] = tuple(best.x); g = seat(s); print('  thumb', best.x.round(1), round(best.fun, 3), 'gaps', [round(float(wood(posed(g, [f'thumb_0{j}_{s}'])[0]).min()) * 1e3, 1) for j in (1, 2, 3)], 'tip', g['bone'][f'thumb_03_{s}'][1].round(3))
json.dump({s: {k: [round(float(x), 2) for x in v] if isinstance(v, tuple) else round(float(v), 4) for k, v in q.items()} for s, q in hold.items()}, open(ME + '/hold.json', 'w'))
