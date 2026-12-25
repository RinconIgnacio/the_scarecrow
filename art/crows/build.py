"""Step 6. Hangs the parts together: four different bodies near, the same four far away, the bare bar.   python build.py coat"""
import numpy as np, os, sys, math, json, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sheets import *; from scipy.spatial import ConvexHull
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out/'); kind = sys.argv[1]; G = pickle.load(open(W + kind + '.pkl', 'rb')); BAR = np.array((0, .02, 1.78)); r_ = np.random.default_rng(11)
def rot(ax, deg): a = math.radians(deg); c, s = math.cos(a), math.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
about = lambda p, m, c: (p - c) @ m.T + c
ease = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
class Body:
    def __init__(s): s.p, s.n, s.uv, s.w, s.f, s.c = [], [], [], [], [], 0
    def add(s, P, N, U, w, F): s.p.append(P); s.n.append(N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)); s.uv.append(U); s.w.append(np.clip(w, 0, 1)); s.f.append(np.asarray(F, int).reshape(-1, 3) + s.c); s.c += len(P)
    def sheet(s, S, rect, w, closed=False, flip=False, keep=None, bend=None, mirror=False, uv=None):
        """w: how much of a point belongs to the hem, the head, the hat, the rag."""
        n, m = S.shape[:2]
        if bend: S = bend(S.reshape(-1, 3)).reshape(S.shape)
        if mirror: S = S * (-1, 1, 1)
        N = normals(S, closed, flip == mirror); U = np.stack(np.meshgrid(np.linspace(rect[0], rect[2], m), np.linspace(rect[1], rect[3], n)), 2) / SIZE if uv is None else uv; F = []
        for i in range(n - 1):
            for j in range(m - 1):
                if keep is not None and not keep[i, j]: continue
                a, b, c, d = i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j; t = [(a, b, c), (a, c, d)] if (i + j) % 2 else [(a, b, d), (b, c, d)]; F += [q[::-1] for q in t] if flip == mirror else t
        P = S.reshape(-1, 3); s.add(P, N.reshape(-1, 3), np.stack([U[..., 0], 1 - U[..., 1]], 2).reshape(-1, 2), w(P) if callable(w) else np.tile(w, (len(P), 1)), F)
    def part(s, k, res, w, bend=None, mirror=False, shape=None):
        g = G[k]; n, m = shape or g[res]; i = np.round(np.linspace(0, g['S'].shape[0] - 1, n + 1)).astype(int); j = np.round(np.linspace(0, g['S'].shape[1] - 1, m + 1)).astype(int); keep = np.array([[g['ok'][max(0, i[a] - 1):i[a + 1] + 2, max(0, j[b] - 1):j[b + 1] + 2].any() for b in range(m)] for a in range(n)])
        r = g['rect']; U = np.stack(np.meshgrid(r[0] + (r[2] - r[0]) * j / (g['S'].shape[1] - 1), r[1] + (r[3] - r[1]) * i / (g['S'].shape[0] - 1)), 2) / SIZE; s.sheet(g['S'][np.ix_(i, j)], r, w, g.get('closed', False), g.get('flip', False), keep, bend, mirror, U)
    def card(s, k, at, way, side, l, wd, droop, w, bend=None, n=2):
        """A tuft of straw: root, direction, which way it is broad."""
        way = np.array(way, float); way /= np.linalg.norm(way); side = np.array(side, float); side -= way * (side @ way); side /= np.linalg.norm(side); S = np.array([[np.array(at) + way * l * t + side * wd * x + np.array((0, 0, -droop * t * t)) for x in (-.5, .5)] for t in np.linspace(1, 0, n + 1)]); s.sheet(S, G[k]['rect'], w, bend=bend)
    def pole(s, a, b, r, k, w, sides=6, bend=None, span=(0, 1)):
        a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); R = G[k]['rect']; P, N, U, F = [], [], [], []
        for i in range(sides + 1): f = i / sides * math.tau; q = u * math.cos(f) + v * math.sin(f); e = 1 - abs(2 * i / sides - 1); P += [a + q * r, b + q * r]; N += [q, q]; U += [(R[0] + 6 + (R[2] - R[0] - 12) * e, R[1] + (R[3] - R[1]) * t) for t in span]
        for i in range(sides): F += [(2 * i, 2 * i + 2, 2 * i + 1), (2 * i + 1, 2 * i + 2, 2 * i + 3)]
        for end, dd in ((0, -d), (1, d)):
            c = len(P); P += [(a, b)[end] + (u * math.cos(i / sides * math.tau) + v * math.sin(i / sides * math.tau)) * r for i in range(sides)]; N += [dd] * sides; U += [(R[0] + (R[2] - R[0]) * (.5 + .4 * math.cos(i / sides * math.tau)), R[1] + 40 + 26 * math.sin(i / sides * math.tau)) for i in range(sides)]; F += [(c, c + i, c + i + 1)[::1 if end else -1] for i in range(1, sides - 1)]
        P = np.array(P); P = bend(P) if bend else P; U = np.array(U) / SIZE; s.add(P, np.array(N), np.stack([U[:, 0], 1 - U[:, 1]], 1), np.tile(w, (len(P), 1)) if not callable(w) else w(P), F)
    def sling(s, x, z, res, bend=None): # the strap, both sides, turned on its way up so that it never shows only its edge
        R = G['strap']['rect']
        for sg in (-1, 1):
            a, b = np.array((sg * x, .02, z)), np.array((sg * .012, .02, 2.905)); n = 4 if res == 'near' else 2; S = []
            if bend: a = bend(a[None])[0]
            for i in range(n + 1): t = i / n; q = math.radians(8 + 78 * ease(t, .1, .9)) * sg; e = np.array((math.cos(q) * .82, math.sin(q), 0)) * .021; S.append([a + (b - a) * t - e, a + (b - a) * t + e])
            s.sheet(np.array(S), R, (0, 0, 0, 0))
            if res == 'near': S = [[(sg * x + e + .0, .02 - math.sin(f) * .031, 1.78 + math.cos(f) * .031) for e in (-.02, .02)] for f in np.linspace(0, math.tau, 7)] if not bend else []; S and s.sheet(np.array(S), (R[0], R[1], R[2], R[1] + 130), (0, 0, 0, 0), closed=False, flip=True)
    def out(s):
        p = np.concatenate(s.p) - (0, .02, 2.9); n = np.concatenate(s.n); f = np.concatenate(s.f); a = p[f]; f = f[np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) > 1e-7]
        turn = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); used, inv = np.unique(f, return_inverse=True); return dict(p=turn(p)[used].round(5).ravel().tolist(), n=turn(n)[used].round(4).ravel().tolist(), uv=np.concatenate(s.uv)[used].round(5).ravel().tolist(), w=np.concatenate(s.w)[used].round(3).ravel().tolist(), f=inv.reshape(-1).tolist()), len(f)
hem = lambda k, z0=1.22, l=1.05: lambda P: np.stack([np.clip((z0 - P[:, 2]) / l, 0, 1) * k, 0 * P[:, 0], 0 * P[:, 0], 0 * P[:, 0]], 1)
NECK = np.array((0, .01, 1.862)); HOLD = (0, 0, 0, 0)
def coat_body(res, head, pitch, roll, yaw, legs, tilt=0, sag=0, slim=.12, spin=0, hat=(0, 0, 0), straw=1):
    b = Body(); near = res == 'near'
    def low(p, lean=True): # the shoulders give way between the wrists, the skirt hangs in and turns a little, the whole man hangs a bit askew
        q = p.copy(); x = abs(q[:, 0]); q[:, 2] -= sag * (1 - ease(x, .16, .62)); t = np.clip((1.45 - q[:, 2]) / 1.3, 0, 1); k = 1 - slim * t; q[:, 0] *= k; q[:, 1] = (q[:, 1] - .02) * k + .02; a = np.radians(spin) * t * t; X, Y = q[:, 0].copy(), q[:, 1] - .02; q[:, 0] = X * np.cos(a) - Y * np.sin(a); q[:, 1] = X * np.sin(a) + Y * np.cos(a) + .02
        d = q - BAR; d[:, 2] = np.maximum(d[:, 2], -.35); return q + (d @ rot('y', tilt).T - d) # leans above, hangs straight below
    H = rot('z', yaw) @ rot('y', roll) @ rot('x', pitch); T = rot('z', hat[2]) @ rot('y', hat[1]) @ rot('x', hat[0]); HAT = np.array((0, -.0, 2.10)); drop = np.array((0, 0, -sag)); nod = lambda p: low_pt(about(p, H, NECK) + drop); low_pt = lambda p: about(p, rot('y', tilt), BAR); capped = lambda p: nod(about(p, T, HAT) - (0, 0, .035))
    b.part('body', res, hem(1), low); b.part('collar', res, HOLD, low); sl = lambda p: low(p)
    for m in (False, True):
        side = (lambda p: low(p * (-1, 1, 1)) * (-1, 1, 1)) if m else low; b.part('sleeve', res, HOLD, side, m)
        if legs: b.part('leg', res, hem(.75, 1.0, .9), lambda p: about(low(p * (-1, 1, 1)) * (-1, 1, 1) if m else low(p), rot('x', 5 if m else -3), np.array((0, .02, 1.0))), m)
    b.part('torso', res, HOLD, low); neckw = lambda P: np.stack([0 * P[:, 0], ease(about(P - drop, H.T, NECK)[:, 2], NECK[2] - .05, NECK[2] + .06), 0 * P[:, 0], 0 * P[:, 0]], 1); b.part(f'head{head}', res, neckw, nod); b.part('hat', res, (0, 1, 1, 0), capped)
    askew = lambda p: about(p, rot('y', tilt), BAR); b.pole((-.81, .02, 1.78), (.81, .02, 1.78), .026, 'bar', HOLD, 6 if near else 3, askew); b.sling(.505, 1.80, res, askew)
    for sg in (-1, 1): # straw instead of hands
        for i in range(8 if near else 2): f = i * 2.39 + sg; c = np.array((0, math.cos(f), math.sin(f))); b.card(f'straw{i % 2}', np.array((sg * .70, .02, 1.765)) + c * .022, (sg, c[1] * .30, c[2] * .30 - .10), (0, -c[2], c[1]), r_.uniform(.17, .235), .10 if near else .15, .03, HOLD, askew, 2 if near else 1)
    for i in range(11 if near else 3): # round the neck
        f = i / (11 if near else 3) * math.tau + .3; c = np.array((math.sin(f), -math.cos(f), 0)); b.card(f'straw{i % 2}', NECK + c * .035 + (0, 0, -.02) + drop, c * 1.0 + (0, 0, r_.uniform(-.5, .25)), (c[1], -c[0], 0), r_.uniform(.10, .16), .11, .05, HOLD, low_pt, 2 if near else 1)
    if straw: # what falls out of him below
        for i in range(7 if near else 2): f = i / 7 * math.tau; c = np.array((math.sin(f), -math.cos(f), 0)); b.card(f'straw{i % 2}', np.array((0, .02, .815)) + c * .05, c * .75 + (0, 0, -1), (c[1], -c[0], 0), r_.uniform(.09, .17), .10, 0, (.25, 0, 0, 0), low, 2 if near else 1)
    return b.out()
def driver_body(res, head, pitch, roll, yaw, tilt=0, sag=0, slim=.0, hat=(0, 0, 0), lean=0):
    b = Body(); near = res == 'near'
    def low(p):
        q = p.copy(); q[:, 2] -= sag * (1 - ease(abs(q[:, 0]), .16, .60)); d = q - BAR; d[:, 2] = np.maximum(d[:, 2], -.6); q = q + (d @ rot('y', tilt).T - d); t = np.clip((1.6 - q[:, 2]) / .7, 0, 1); q[:, 0] += math.sin(math.radians(lean)) * .5 * t * t; return q
    H = rot('z', yaw) @ rot('y', roll) @ rot('x', pitch); T = rot('z', hat[2]) @ rot('y', hat[1]) @ rot('x', hat[0]); CAP = np.array((0, .02, 2.09)); drop = np.array((0, 0, -sag)); low_pt = lambda p: about(p, rot('y', tilt), BAR); nod = lambda p: low_pt(about(p, H, NECK) + drop); capped = lambda p: nod(about(p, T, CAP))
    b.part('body', res, HOLD, low); b.part('collar', res, HOLD, low)
    for m in (False, True):
        side = (lambda p: low(p * (-1, 1, 1)) * (-1, 1, 1)) if m else low; b.part('sleeve', res, HOLD, side, m); b.part('leg', res, hem(.6, 1.0, .9), lambda p: about(low(p * (-1, 1, 1)) * (-1, 1, 1) if m else low(p), rot('x', 4 if m else -3), np.array((0, .02, 1.05))), m)
    neckw = lambda P: np.stack([0 * P[:, 0], ease(about(P - drop, H.T, NECK)[:, 2], NECK[2] - .05, NECK[2] + .06), 0 * P[:, 0], 0 * P[:, 0]], 1); b.part(f'head{head}', res, neckw, nod); b.part('hat', res, (0, 1, 1, 0), capped); b.part('peak', res, (0, 1, 1, 0), capped); askew = lambda p: about(p, rot('y', tilt), BAR)
    for sg in (-1, 1):
        for i in range(9 if near else 2): f = i * 2.39 + sg; c = np.array((0, math.cos(f), math.sin(f))); b.card(f'straw{i % 2}', np.array((sg * .62, .02, 1.76)) + c * .02, (sg, c[1] * .32, c[2] * .32 - .10), (0, -c[2], c[1]), r_.uniform(.16, .235), .10 if near else .15, .03, HOLD, askew, 2 if near else 1)
    for i in range(10 if near else 3): f = i / (10 if near else 3) * math.tau + .3; c = np.array((math.sin(f), -math.cos(f), 0)); b.card(f'straw{i % 2}', NECK + c * .04 + drop, c + (0, 0, r_.uniform(-.2, .5)), (c[1], -c[0], 0), r_.uniform(.10, .15), .11, .05, HOLD, low_pt, 2 if near else 1)
    for tip in (-1, 1): # tied to his post, twice round, crossed in front
        a = np.linspace(0, math.tau, 48); q = np.concatenate([np.stack([np.sin(a) * .232, .02 - np.cos(a) * .196], 1), [(x, .168) for x in (-.07, .07)]]); q = q[ConvexHull(q).vertices]; q = np.concatenate([q, q[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = 16 if near else 8
        L = np.stack([np.interp(np.linspace(0, l[-1], n + 1), l, q[:, i]) for i in (0, 1)], 1); Z = 1.36 + tip * L[:, 0] * .28; S = np.array([np.stack([L[:, 0] * g, .02 + (L[:, 1] - .02) * g, Z + dz], 1) for dz, g in ((.018, 1), (0, 1.045), (-.018, 1))][::1 if near else 2]); R = G['lash']['rect']
        for k in range(0, n, n // 2): u = np.linspace(R[0] + 4, R[2] - 4, n // 2 + 1); v = np.linspace(R[1] + 2, R[3] - 2, len(S)); b.sheet(S[:, k:k + n // 2 + 1], R, HOLD, uv=np.stack(np.meshgrid(u, v), 2) / SIZE, closed=False)
    for i in range(8 if near else 2): f = i / 8 * math.tau; c = np.array((math.sin(f), -math.cos(f), 0)); b.card(f'straw{i % 2}', np.array((0, .02, 1.03)) + c * .11, c * .3 + (0, 0, -1), (c[1], -c[0], 0), r_.uniform(.16, .26), .15, 0, (.1, 0, 0, 0), low, 2 if near else 1)
    return b.out()
def bare(res, sling=True):
    b = Body(); near = res == 'near'; b.pole((-.81, .02, 1.78), (.81, .02, 1.78), .026, 'bar', HOLD, 8 if near else 4); sling and b.sling(.505, 1.80, res); g = G['rag']['S'][..., 2]; at = lambda p: p + (.13, 0, 0); b.part('rag', res, lambda P: np.stack([np.clip((1.80 - P[:, 2]) / .8, 0, 1), 0 * P[:, 0], 0 * P[:, 0], 0 * P[:, 0] + 1], 1), at); return b.out()
KINDS = {'coat': [dict(head=0, pitch=14, roll=7, yaw=-6, legs=True, sag=.03, spin=6, hat=(-4, 3, 20)), dict(head=1, pitch=5, roll=-13, yaw=16, legs=False, tilt=4.5, sag=.045, slim=.2, spin=-20, hat=(3, -4, 140)), dict(head=2, pitch=37, roll=5, yaw=4, legs=True, sag=.10, slim=.06, spin=12, hat=(-6, 2, 250), straw=0), dict(head=3, pitch=20, roll=12, yaw=-32, legs=False, tilt=-3, sag=.06, slim=.16, spin=-8, hat=(5, 0, 60))], 'driver': [dict(head=3, pitch=20, roll=10, yaw=8, sag=.09, hat=(4, 5, 6), lean=8), dict(head=0, pitch=8, roll=-19, yaw=-22, tilt=5, sag=.06, hat=(8, 7, -14), lean=-10), dict(head=2, pitch=38, roll=-6, yaw=6, sag=.13, hat=(4, -5, 12), lean=5)]}
if __name__ == '__main__':
    M = {}
    for i, k in enumerate(KINDS[kind]):
        for res in ('near', 'far'): M[f'{res}{i}'], n = globals()[kind + '_body'](res, **k); print(res, i, n)
    if kind == 'coat': M['pole'], n = bare('near', False); M['bare'], n = bare('near'); print('bare', n)
    json.dump(M, open(W + kind + '.json', 'w'))
