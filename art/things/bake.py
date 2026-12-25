"""The four coats of coats.py as they go into the game: fewer triangles, and what those cannot show in a picture of folds and seams.   PY art/things/bake.py
out/coats.npz the shapes; out/b-things_n.png folds, seams, pockets; out/b-things_r.png red: shade, green: how far to the next line of stitches (0..12 mm), blue: jacket: which cloth (0 brown, .5 slate, 1 the bright band), others: how worn"""
import math, os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, gaussian_filter, map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); W = 1024; TAU = 2 * math.pi
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
nor = np.zeros((W, W, 3), 'f4'); nor[:] = (0, 0, 1); orm = np.zeros((W, W, 3), 'f4'); orm[:] = (1, 1, 0)
COL = dict(rain=(28, 24, 9), dark=(28, 24, 9), jacket=(32, 22, 10), long=(44, 27, 10)); KIND = dict(rain=0, dark=1, jacket=2, long=3); out = {}
R = np.random.default_rng(8)
def noise(P, f, seed): g = np.random.default_rng(seed).normal(size=(24, 24, 24)); q = (P * f) % 24; return map_coordinates(g, np.moveaxis(q, -1, 0), order=1, mode='grid-wrap')
def grid_normals(P, wrap):
    if wrap: a = np.roll(P, -1, 1) - np.roll(P, 1, 1); a[:, 0] = P[:, 1] - P[:, -2]; a[:, -1] = a[:, 0]
    else: a = np.gradient(P, axis=1)
    b = np.gradient(P, axis=0); return unit(np.cross(b, a)), a, b
def sample(G, i, j): return np.stack([map_coordinates(G[..., k], [i, j], order=3, mode='nearest') for k in range(G.shape[-1])], -1)
class Mesh:
    def __init__(s): s.P, s.N, s.T, s.M, s.C, s.F, s.n = [], [], [], [], [], [], 0
    def put(s, P, N, T, M, C, F): s.P.append(P); s.N.append(N); s.T.append(T); s.M.append(M); s.C.append(C); s.F.append(np.asarray(F, int) + s.n); s.n += len(P)
def patch(me, G, ao, box, i, j, metre, heights, stitches, mask, tint, wrap=False, lips=(), side=1):
    """One grid of cloth: its place in the picture (box x y w h), the rows i and columns j that stay (i may differ from column to column), metre(i, j) its place on the cloth."""
    m, n = G.shape[:2]; x0, y0, w, h = box; I = i if i.ndim == 2 else np.repeat(i[:, None], len(j), 1); J = np.repeat(j[None], len(I), 0); P = sample(G, I, J)
    if wrap: P[:, -1] = P[:, 0]
    N, A, B = grid_normals(P, wrap); N *= side; U = (J / (n - 1) * (w - 3) + x0 + 1.5) / W; V = (I / (m - 1) * (h - 3) + y0 + 1.5) / W; r, c = P.shape[:2]; k = np.arange(r * c).reshape(r, c); a, b, d, e = k[:-1, :-1].ravel(), k[:-1, 1:].ravel(), k[1:, 1:].ravel(), k[1:, :-1].ravel(); F = np.concatenate([np.stack([a, e, d], 1), np.stack([a, d, b], 1)]); F = F if side > 0 else F[:, ::-1]
    f = lambda x: x.reshape(-1, x.shape[-1]); Mt = np.stack(metre(I, J), -1); C = tint(I, J); me.put(f(P), f(N), f(np.stack([U, V], -1)), f(Mt), f(C), F)
    for name in lips: # the cloth is folded over at its edges: 3 mm thick to look at, and 2 cm deep
        s = dict(top=(slice(0, 1), slice(None)), foot=(slice(-1, None), slice(None)), left=(slice(None), slice(0, 1)), right=(slice(None), slice(-1, None)))[name]; q = dict(top=(1, 0), foot=(-1, 0), left=(0, 1), right=(0, -1))[name]; tk = lambda X: X[s].reshape(-1, X.shape[-1]); s2 = tuple(slice(o.start + q_, (o.stop or 0) + q_ or None) if o != slice(None) else o for o, q_ in zip(s, q)); p, nn = tk(P), tk(N); inn = P[s2].reshape(-1, 3); way = unit(p - inn); L = len(p); deep = inn + (p - inn) * .25
        PP = np.concatenate([p, p + way * .0012 - nn * .0015, p - nn * .0032, deep - nn * .0042]); NN = np.concatenate([unit(nn + way * .5), way, unit(way - nn), -nn]); uv = tk(np.stack([U, V], -1)); mt = tk(Mt); cc = tk(C); ff = []
        for a_ in range(3):
            for b_ in range(L - 1): q0, q1, q2, q3 = a_ * L + b_, a_ * L + b_ + 1, (a_ + 1) * L + b_ + 1, (a_ + 1) * L + b_; ff += [(q0, q1, q2), (q0, q2, q3)]
        ff = np.array(ff); g = PP[ff]; fn = np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]); bad = (fn * NN[ff].sum(1)).sum(1) < 0; ff[bad] = ff[bad][:, ::-1]; me.put(PP, NN, np.tile(uv, (4, 1)), np.tile(mt, (4, 1)), np.tile(cc, (4, 1)), ff)
    # the picture: the fine cloth against the coarse one
    ty, tx = np.mgrid[0:h, 0:w]; fi, fj = np.clip((ty - 1) / (h - 3), 0, 1) * (m - 1), np.clip((tx - 1) / (w - 3), 0, 1) * (n - 1); H = sample(G, fi, fj); hn, ha, hb = grid_normals(gaussian_filter(H, (1, 1, 0)), wrap); hn *= side; X, Y = metre(fi, fj); z = heights(X, Y, fi, fj); mx = np.maximum(np.linalg.norm(ha, axis=-1), 1e-5); my = np.maximum(np.linalg.norm(hb, axis=-1), 1e-5); hn = unit(hn - unit(ha) * (np.gradient(z, axis=1) / mx)[..., None] - unit(hb) * (np.gradient(z, axis=0) / my)[..., None])
    lu = np.interp(fj[0], j, np.arange(c)); lv = np.stack([np.interp(fi[:, 0], I[:, int(round(q))], np.arange(r)) for q in np.linspace(0, c - 1, c)], 1) if i.ndim == 2 else None; li = np.interp(fi, i, np.arange(r)) if lv is None else np.stack([map_coordinates(lv, [np.arange(h), np.full(h, q)], order=1) for q in lu], 1); lj = np.repeat(lu[None], h, 0); bil = lambda X_: np.stack([map_coordinates(X_[..., q], [li, lj], order=1, mode='nearest') for q in range(3)], -1); ln, la, lb = unit(bil(N)), bil(A), bil(B); T = unit(la - ln * (la * ln).sum(-1, keepdims=True)); Bt = unit(lb - ln * (lb * ln).sum(-1, keepdims=True)); t = np.stack([(hn * T).sum(-1), (hn * Bt).sum(-1), np.maximum((hn * ln).sum(-1), .15)], -1); nor[y0:y0 + h, x0:x0 + w] = unit(t)
    a_ = gaussian_filter(map_coordinates(ao, [fi, fj], order=1), 1.6); lap = gaussian_filter(((hn - gaussian_filter(hn, (7, 7, 0))) ** 2).sum(-1), 1.2); up = gaussian_filter(H, (9, 9, 0)); bump = np.clip(((H - up) * hn).sum(-1) / .004, -1, 1) # stands out: rubbed. Lies deep: dark
    orm[y0:y0 + h, x0:x0 + w, 0] = np.clip(a_ * (1 + .25 * bump) * (1 - .5 * step(0, -.0016, z)), .06, 1); orm[y0:y0 + h, x0:x0 + w, 1] = np.clip(stitches(X, Y, fi, fj) / .012, 0, 1); orm[y0:y0 + h, x0:x0 + w, 2] = mask(X, Y, fi, fj, bump)
def rib(d, w): return np.exp(-(d / w) ** 2)
def boxd(X, Y, cx, cy, hw, hh, a=0): c, s = math.cos(a), math.sin(a); x, y = (X - cx) * c + (Y - cy) * s, -(X - cx) * s + (Y - cy) * c; return np.maximum(abs(x) - hw, abs(y) - hh), x, y # below 0 inside
for q, name in enumerate(('rain', 'dark', 'jacket', 'long')):
    d = np.load(f'{HERE}/out/{name}.npz'); G, rest, neck, t, ao = d['body'], d['rest'], int(d['neck']), d['t'], d['ao']; m, n = G.shape[:2]; X0, Y0 = q % 2 * 512, q // 2 * 512; nc, nr, ns = COL[name]; me = Mesh(); kind = KIND[name]
    for _ in range(2): G[1:-1, 1:-1] = G[1:-1, 1:-1] * .5 + (G[:-2, 1:-1] + G[2:, 1:-1] + G[1:-1, :-2] + G[1:-1, 2:]) * .125
    if name != 'jacket': s_ = gaussian_filter1d(G, 5.5 if name != 'long' else 4, axis=1, mode='nearest'); k = step(neck + 5, neck - 1, np.arange(m))[:, None, None]; G = G * (1 - k) + s_ * k # no ruffle in a collar
    else: s_ = gaussian_filter1d(G, 3.5, axis=1, mode='nearest'); k = step(neck + 3, neck - 1, np.arange(m))[:, None, None]; G = G * (1 - k) + s_ * k
    circ = np.linalg.norm(np.diff(rest, axis=1), axis=-1).sum(1); y_ = t - t[neck]; hem = y_[-1]
    metre = lambda I, J: ((J / (n - 1) - .5) * np.interp(I, np.arange(m), circ), np.interp(I, np.arange(m), y_)); front = lambda I, J: np.minimum(J, n - 1 - J) / (n - 1) * np.interp(I, np.arange(m), circ); half = lambda I: np.interp(I, np.arange(m), circ) / 2
    fold = int(np.argmax(rest[:neck + 1].mean(1)[:, 1])); shoulder = .235 if name != 'jacket' else .25; collar = name != 'jacket'
    if name in ('rain', 'dark'): pock = [(s * .60, .60, .085, .026, s * -.18) for s in (-1, 1)]
    elif name == 'long': pock = [(s * .70, .74, .100, .040, s * -.05) for s in (-1, 1)]
    else: pock = [(s * .72, .47, .070, .012, s * -1.15) for s in (-1, 1)] + [(.78, .17, .045, .021, 0)] # as on her: two slanted ones, and one with a flap on her chest
    P_ = [(sx * f_ if abs(sx) > 1 else sx, *r_) for sx, *r_ in pock for f_ in (1,)]
    def flaps(X, Y, I): return [boxd(X / (2 * half(I)) * 2 * .5 * 1.0 if 0 else X, Y, sx * float(np.interp(cy, y_, circ)) / 2, cy, hw, hh, a) for sx, cy, hw, hh, a in P_]
    def heights(X, Y, I, J):
        f_ = front(I, J); z = .0016 * step(.034, .031, f_) * (Y > 0) - .0018 * rib(f_ - .0335, .002) * (Y > 0) + .0014 * step(hem - .026, hem - .023, Y) - .0016 * rib(Y - (hem - .0255), .002) - .0022 * rib(Y, .0026) # the edge folded back, the hem, the neckline
        s = abs(X); z -= .0018 * rib(s - half(I) * .50, .0022) * (Y > .10) - .0010 * rib(s - half(I) * .50 - .004, .004) * (Y > .10); z -= .0018 * rib(Y - .15, .0022) * (s < half(I) * .46) # side seams, and the yoke on the back
        z -= .0016 * rib(s - half(I) * .52, .0022) * (Y > 0) * (Y < shoulder * .75)
        for e, x, y in flaps(X, Y, I): z += .0030 * step(.0005, -.0012, e) - .0026 * rib(e - .0018, .0018) + .0010 * step(0, -.004, e) * (y > 0)
        if name == 'jacket': z += .0012 * ((Y > .175) & (Y < .223)) + .0014 * abs(np.sin(X / .0042 * math.pi)) * (Y > hem - .045) + .0020 * rib(f_ - .006, .0032) * (.6 + .4 * np.sin(Y / .0045 * TAU)) - .0016 * (rib(Y - .175, .0016) + rib(Y - .223, .0016) + rib(Y - .105, .0018))
        return z + noise(np.stack([X, Y, X * 0 + q], -1), 55, 3) * .00016
    def stitches(X, Y, I, J):
        f_ = front(I, J); s = abs(X); l = [np.where(Y > 0, abs(f_ - .029), 9), abs(Y - (hem - .021)), np.where(Y < -.004, abs(np.interp(I, np.arange(m), t) - .006), 9) if collar else abs(I - fold) * .012 + 9 * (Y > 0), np.where(Y < 0, abs(f_ - .006), 9), np.where(Y > .10, abs(s - half(I) * .50 + .006), 9), np.where(s < half(I) * .46, abs(Y - .156), 9), abs(Y - .006)]
        for e, x, y in flaps(X, Y, I): l.append(np.where(e < .001, abs(e + .005), 9))
        if name == 'jacket': l += [abs(Y - .180), abs(Y - .218), abs(Y - .100)]
        return np.min(l, 0)
    if name == 'jacket':
        mask = lambda X, Y, I, J, b: gaussian_filter(np.where(Y < -.001, .5, np.where(Y < .105, 0, np.where((Y > .175) & (Y < .223), 1, .5))).astype(float), .6); smask = lambda X, Y, I, J, b: gaussian_filter(np.where((Y > .30) & (Y < .515), 0, np.where(Y < .045, 0, np.where((Y > .215) & (Y < .250), 1, .5))).astype(float), .6)
        tint = lambda I, J: np.stack([np.where(np.interp(I, np.arange(m), y_) > hem - .046, .42, 1)] * 3 + [np.full(I.shape, kind / 16)], -1); stint = lambda I, J, L, ms: np.stack([np.where(I / (ms - 1) * L > L - .055, .5, 1)] * 3 + [np.full(I.shape, kind / 16)], -1)
    else:
        mask = smask = lambda X, Y, I, J, b: np.clip(step(-.1, 1, b) * (.45 + .3 * noise(np.stack([X, Y, X * 0], -1), 26, 5)) + .5 * rib(Y - hem, .03) + .35 * rib(front(I, J) if I.max() > 60 else Y * 0 + 9, .012), 0, 1)
        tint = lambda I, J: np.concatenate([np.ones(I.shape + (3,)), np.full(I.shape + (1,), kind / 16)], -1); stint = lambda I, J, L, ms: tint(I, J)
    rows = np.unique(np.concatenate([[0, fold * .5, max(0, fold - 1), fold, fold + 1.2, neck], np.linspace(neck, m - 1, nr - 5)])); cols = np.linspace(0, n - 1, nc + 1)
    if name == 'long': # a hem that has been dragged about for years
        rag = .055 * abs(np.sin(np.arange(nc + 1) * 1.9 + 1)) ** 2 + .16 * R.random(nc + 1) ** 2.2 * (R.random(nc + 1) > .35); rag[[0, -1]] = .05, .11; k = step(.55, 1, (rows - neck) / (m - 1 - neck))[:, None]; rows = rows[:, None] - (m - 1 - neck) * rag[None] * k
    shade = ao[..., 0].copy(); shade[:fold] = ao[:fold, :, 1] if collar else ao[:fold, :, 0]; patch(me, G, shade, (X0, Y0, 340, 512), rows, cols, metre, heights, stitches, mask, tint, lips=('left', 'right', 'foot', 'top') if name != 'long' else ('left', 'right', 'top'), side=1)
    if collar: # the fall of the collar shows what is the inside further down: it is turned round for the shader by its tint
        c = me.C[0]; r_, c_ = len(rows), nc + 1; c.reshape(r_, c_, 4)[:4 if fold else 0, :, 3] = (kind + 4) / 16
    for k_, S in enumerate(d['sleeves']):
        ms, mn = S.shape[:2]; S = np.concatenate([S, S[:, :1]], 1); S[1:-1] = S[1:-1] * .6 + (S[:-2] + S[2:]) * .2; sa = np.concatenate([d['aos'][k_], d['aos'][k_][:, :1]], 1)[..., 0]; L = float(np.linalg.norm(np.diff(S[:, 0], axis=0), axis=-1).sum()); L = max(L, .5); r0, r1 = .088, .066
        met = lambda I, J, L=L, ms=ms, mn=mn: ((J / mn - .5) * TAU * (r0 + (r1 - r0) * I / (ms - 1)) + 3, I / (ms - 1) * L); sf = lambda X, Y, I, J, L=L, mn=mn: abs(J / mn - .5) * .5
        sh = lambda X, Y, I, J, L=L, mn=mn, ms=ms: -.0020 * rib(Y - .004, .003) + .0014 * step(L - .034, L - .031, Y) - .0016 * rib(Y - (L - .033), .002) - .0016 * rib(np.minimum(J, mn - J) / mn * .5, .0022) + (.0014 * abs(np.sin(X / .0042 * math.pi)) * (Y > L - .055) if name == 'jacket' else 0) + noise(np.stack([X, Y, X * 0 + q], -1), 55, 3) * .00016
        ss = lambda X, Y, I, J, L=L: np.minimum(abs(Y - .010), np.minimum(abs(Y - (L - .028)), abs(Y - .31) if name == 'jacket' else 9))
        patch(me, S, sa, (X0 + 344, Y0 + k_ * 256, 166, 252), np.linspace(0, ms - 1, ns + 1), np.linspace(0, mn, 12), met, sh, ss, smask, lambda I, J, L=L, ms=ms: stint(I, J, L, ms), wrap=True, lips=('foot',), side=1)
    # buttons, sewn on where the front is folded back. Their bit of the picture is blank
    spots = dict(rain=[.10, .25, .41, .57], dark=[.12, .30, .48, .66], jacket=[], long=[.16, .62])[name]; blank = (X0 + 342, Y0 + 508)
    nor[blank[1] - 2:blank[1] + 3, blank[0] - 2:blank[0] + 2] = (0, 0, 1); orm[blank[1] - 2:blank[1] + 3, blank[0] - 2:blank[0] + 2] = (1, 1, 0)
    for s_ in spots:
        i = float(np.interp(s_, y_, np.arange(m))); j = 2.0; p = sample(G, np.array([i]), np.array([j]))[0]; du = sample(G, np.array([i]), np.array([j + 1]))[0] - p; dv = sample(G, np.array([i + 1]), np.array([j]))[0] - p; nn = unit(np.cross(dv, du)); a_ = unit(du); b_ = np.cross(nn, a_); pr = [(.0105, .0010, .8), (.0108, .0030, .6), (.0092, .0042, -.2), (.0060, .0034, -.1), (0, .0033, 0)]; k = 9; th = np.linspace(0, TAU, k + 1); PP = np.concatenate([p + (a_ * np.cos(th)[:, None] + b_ * np.sin(th)[:, None]) * r_ + nn * h_ for r_, h_, _ in pr]); NN = np.concatenate([unit((a_ * np.cos(th)[:, None] + b_ * np.sin(th)[:, None]) * e + nn * (1 - abs(e) * .5)) for _, _, e in pr]); ff = [t_ for x in range(len(pr) - 1) for y in range(k) for o in [x * (k + 1) + y] for t_ in ((o, o + 1, o + k + 2), (o, o + k + 2, o + k + 1))]; ff = np.array(ff); g = PP[ff]; bad = (np.cross(g[:, 1] - g[:, 0], g[:, 2] - g[:, 0]) * NN[ff].sum(1)).sum(1) < 0; ff[bad] = ff[bad][:, ::-1]; me.put(PP, NN, np.tile([(blank[0] + .5) / W, (blank[1] + .5) / W], (len(PP), 1)), np.zeros((len(PP), 2)), np.tile([.05, .042, .034, 8 / 16], (len(PP), 1)), ff)
    P, N, T, M, C, F = (np.concatenate(v) for v in (me.P, me.N, me.T, me.M, me.C, me.F)); a, b, c = (P[F[:, i]] for i in range(3)); F = F[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-9]
    for k, v in dict(P=P, N=N, T=T, M=M, C=C, F=F).items(): out[f'{name}.{k}'] = v
    print(f'{name:8}{len(F):6} triangles {len(P):6} points', P.min(0).round(3), P.max(0).round(3))
np.savez(HERE + '/out/coats.npz', **out); Image.fromarray(np.uint8(np.clip(nor * .5 + .5, 0, 1) * 255 + .5)).save(HERE + '/out/b-things_n.png'); Image.fromarray(np.uint8(np.clip(orm, 0, 1) * 255 + .5)).save(HERE + '/out/b-things_r.png')
