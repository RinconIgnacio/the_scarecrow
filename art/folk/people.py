"""People out of MakeHuman's CC0 base mesh and morphs (read by ../her/human.py): shape, skin folds, eyes. Shared by portraits.py and woman.py. Needs only numpy and scipy, so Blender can use it too.
Blender axes: z up, facing -y, metres. Folds are drawn once, in centimetres on one neutral face (NEUTRAL), and follow every other face from there."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/..', HERE + '/../her']
import human as H
import numpy as np
RACE = ('caucasian', 'asian', 'african'); U = 'expression/units/caucasian/'
def shape(sex, age, race, muscle=.5, weight=.5, more={}):
    """age 0 is 25 years, 1 is 90. race: shares of RACE. muscle, weight: 0 little, .5 average, 1 a lot. more: other morphs, * is l and r, + is left and right."""
    s = {}; put = lambda k, a: s.__setitem__(k, s.get(k, 0) + a) if abs(a) > 1e-4 else None; lev = lambda x: (('min', max(0, 1 - 2 * x)), ('average', 1 - abs(2 * x - 1)), ('max', max(0, 2 * x - 1)))
    for a, ka in (('young', 1 - age), ('old', age)):
        for r, kr in zip(RACE, race): put(f'macrodetails/{r}-{sex}-{a}', ka * kr)
        for m, km in lev(muscle):
            for w, kw in lev(weight): put(f'macrodetails/universal-{sex}-{a}-{m}muscle-{w}weight', ka * km * kw)
    for k, a in more.items():
        for n in ([k.replace('*', c) for c in 'lr'] if '*' in k else [k.replace('+', c) for c in ('left', 'right')] if '+' in k else [k]): put(n, a)
    return s
def crooked(seed, much=.5):
    """No face is the same on both sides."""
    r = np.random.default_rng(seed); return {f"asym/asym-{k}-{'lr'[int(r.integers(2))]}": float(r.uniform(.2, 1) * much) for k in ('jaw-1', 'mouth-1', 'nose-1', 'nose-3', 'eye-1', 'eye-4', 'brown-1', 'brown-2', 'cheek-1', 'temple-1', 'ear-1')}
def person(tall, *a, **k): H.SHAPE = shape(*a, **k); return H.human(tall)
def mid(h, g): return h['v'][h['group'][g]].mean(0)
def quads(h, *groups): f = [x for x in h['faces'] if x[0] in groups]; return np.array([x[1] for x in f]), np.array([x[2] for x in f])

# ---- Finer meshes: Catmull-Clark as a matrix, so that weights, morphs and marks go along ------------------------------------------------
def finer(F, n, smooth=True):
    """F (m,4) over n points -> matrix (new, n), new faces. smooth False only halves (for pictures laid on)."""
    from scipy.sparse import csr_matrix as M, diags, vstack, identity
    m = len(F); e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); E, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); fe = inv.reshape(m, 4); k = len(E); r = np.repeat(np.arange(m), 4)
    f = M((np.full(4 * m, .25), (r, F.ravel())), (m, n)); half = M((np.full(2 * k, .5), (np.repeat(np.arange(k), 2), E.ravel())), (k, n))
    if smooth:
        ef = M((np.ones(4 * m), (fe.ravel(), r)), (k, m)); inner = diags((cnt == 2) * 1.); ep = inner @ (half * .5 + ef @ f * .25) + diags((cnt != 2) * 1.) @ half
        vf = M((np.ones(4 * m), (F.ravel(), r)), (n, m)); ve = M((np.ones(2 * k), (E.ravel(), np.repeat(np.arange(k), 2))), (n, k)); val = np.asarray(ve.sum(1)).ravel(); nf = np.asarray(vf.sum(1)).ravel(); rim = np.zeros(n, bool); rim[E[cnt != 2].ravel()] = True; one = np.maximum(val, 1)
        rv = M((np.ones(2 * (cnt != 2).sum()), (E[cnt != 2].ravel(), np.repeat(np.nonzero(cnt != 2)[0], 2))), (n, k)); vp = diags(np.where(rim | (val == 0), 0, 1 / one / np.maximum(nf, 1))) @ (vf @ f) + diags(np.where(rim | (val == 0), 0, 2 / one / one)) @ (ve @ half) + diags(np.where(val == 0, 1, np.where(rim, .5, (one - 3) / one))) + diags(rim * .25) @ (rv @ half)
    else: ep, vp = half, identity(n)
    a, b, c, d = F.T; ab, bc, cd, da = (fe + n).T; o = np.arange(m) + n + k; return vstack([vp, ep, f]).tocsr(), np.stack([np.stack(q, 1) for q in ((a, ab, o, da), (b, bc, o, ab), (c, cd, o, bc), (d, da, o, cd))], 1).reshape(-1, 4)
def normals(v, F):
    n = np.zeros_like(v); f = np.cross(v[F[:, 2]] - v[F[:, 0]], v[F[:, 3]] - v[F[:, 1]])
    for k in range(4): np.add.at(n, F[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def noise(P, freq, seed=0, octaves=1):
    import kitpaint; return kitpaint.noise(P, freq, seed, octaves)

# ---- Folds of skin ----------------------------------------------------------------------------------------------------------------------
# name: (view, [(across, up) in cm on the neutral face, front view (x, z) or side view (y, z)], width mm, depth mm, bulge: how far the skin beside it swells, + on the outer/lower side only)
FOLDS = {
  'nasolabial': ('f', [(1.72, 146.75), (2.15, 146.25), (2.62, 145.3), (2.95, 144.2), (3.08, 143.1), (2.98, 142.2)], 2.2, 2.0, .9),
  'marionette': ('f', [(2.32, 143.05), (2.62, 142.45), (2.78, 141.7), (2.72, 140.9), (2.5, 140.3)], 1.7, 1.4, .6),
  'chin': ('f', [(-1.35, 141.75), (-.7, 141.55), (0, 141.5), (.7, 141.55), (1.35, 141.75)], 2.6, 1.0, .3),
  'bag1': ('f', [(1.78, 148.95), (2.3, 148.5), (2.95, 148.32), (3.55, 148.42), (4.1, 148.8)], 1.0, .7, .7),
  'bag2': ('f', [(1.55, 148.8), (1.85, 148.15), (2.4, 147.6), (3.1, 147.4), (3.8, 147.62)], 1.6, 1.0, .8),
  'lid': ('f', [(1.95, 149.72), (2.45, 150.1), (3.05, 150.22), (3.7, 150.05), (4.25, 149.68)], 1.0, 1.1, .5),
  'crow1': ('s', [(-13.75, 149.75), (-13.1, 150.0), (-12.3, 150.45), (-11.6, 151.0)], .9, .62, .5), 'crow2': ('s', [(-13.8, 149.55), (-12.9, 149.62), (-12.0, 149.78), (-11.2, 149.95)], .9, .7, .5), 'crow3': ('s', [(-13.8, 149.35), (-12.9, 149.15), (-12.0, 148.85), (-11.3, 148.5)], .9, .7, .5), 'crow4': ('s', [(-13.75, 149.1), (-13.0, 148.65), (-12.3, 148.0), (-11.8, 147.3)], .9, .6, .5), 'crow5': ('s', [(-13.2, 149.45), (-12.4, 149.36), (-11.6, 149.25)], .6, .35, .4),
  'frown1': ('f', [(.42, 150.15), (.5, 150.75), (.62, 151.45), (.78, 152.05)], 1.1, .8, .5), 'frown2': ('f', [(.12, 150.45), (.1, 151.0), (.16, 151.5)], .9, .35, .4),
  'bridge': ('f', [(-.75, 149.55), (0, 149.8), (.75, 149.55)], .9, .5, .4), 'bridge2': ('f', [(-.62, 149.1), (0, 149.3), (.62, 149.1)], .7, .3, .4),
  'brow1': ('f', [(-4.4, 152.0), (-3, 152.55), (-1.5, 152.45), (0, 152.2), (1.5, 152.5), (3, 152.6), (4.4, 152.05)], 1.5, .7, .6), 'brow2': ('f', [(-4.6, 152.95), (-3, 153.5), (-1.4, 153.35), (0, 153.1), (1.4, 153.4), (3, 153.55), (4.7, 153.0)], 1.5, .8, .6), 'brow3': ('f', [(-4.3, 154.0), (-2.6, 154.45), (-1, 154.25), (.5, 154.1), (2, 154.4), (4.2, 154.1)], 1.4, .6, .6), 'brow4': ('f', [(-3.2, 155.1), (-1.5, 155.3), (.3, 155.1), (2.4, 155.35), (3.4, 155.15)], 1.2, .4, .5),
  'smile1': ('f', [(3.35, 146.5), (3.85, 145.7), (4.15, 144.7), (4.2, 143.6), (4.0, 142.6)], 1.6, .8, .6), 'smile2': ('s', [(-13.0, 146.9), (-12.3, 146.0), (-12.0, 144.9), (-12.1, 143.7)], 1.6, .7, .6),
  'jowl': ('f', [(3.1, 141.7), (3.3, 141.0), (3.0, 140.35)], 2.2, .8, .4),
  'neck1': ('f', [(-3.6, 138.4), (-2, 137.75), (0, 137.5), (2, 137.75), (3.6, 138.4)], 2.0, 1.1, .6), 'neck2': ('f', [(-3.9, 137.2), (-2, 136.5), (0, 136.25), (2, 136.5), (3.9, 137.2)], 2.0, 1.0, .6), 'neck3': ('f', [(-3.6, 135.9), (-1.8, 135.3), (0, 135.15), (1.8, 135.3), (3.6, 135.9)], 1.7, .7, .6),
  'cord': ('f', [(.75, 139.0), (.95, 137.8), (1.05, 136.6), (.8, 135.4)], 2.6, -1.4, 0), 'cord2': ('f', [(2.2, 139.0), (2.4, 137.6), (2.3, 136.2), (1.7, 135.0)], 2.6, -.9, 0),
}
for i, x in enumerate((-1.62, -1.2, -.78, -.36, .06, .5, .94, 1.36, 1.72)): FOLDS[f'lip{i}'] = ('f', [(x, 144.02 + .1 * (1 - abs(x) / 1.7)), (x * 1.08, 144.45), (x * 1.16, 144.9 - .1 * (i % 3))], .55, .38, .4)
for i, x in enumerate((-1.4, -.9, -.4, .15, .65, 1.15)): FOLDS[f'under{i}'] = ('f', [(x, 142.3), (x * 1.05, 141.95), (x * 1.1, 141.65 + .08 * (i % 2))], .55, .3, .4)
MID = {'chin', 'bridge', 'bridge2', 'brow1', 'brow2', 'brow3', 'brow4', 'neck1', 'neck2', 'neck3', 'frown2'} | {f'lip{i}' for i in range(9)} | {f'under{i}' for i in range(6)} # everything else is there twice
_pins = {}
def pins(h0=None):
    """Every fold as points tied to the corners of the neutral face: name -> (corners (n,3), shares (n,3))."""
    if _pins: return _pins
    keep = H.SHAPE; h = person(1.6, 'female', .5, (.34, .33, .33), .5, .5); H.SHAPE = keep; v = h['v'] * 100; F, _ = quads(h, 'body'); t = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); A, B, C = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    def hit(view, x, z, s):
        k, d, sg = (0, 1, 1) if view == 'f' else (1, 0, -s); a, b, c = (np.stack([q[:, k], q[:, 2]], 1) for q in (A, B, C)); p = np.array([x, z]); den = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); den = np.where(abs(den) < 1e-9, 1e-9, den)
        l1 = ((p[0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (p[1] - a[:, 1])) / den; l2 = ((b[:, 0] - a[:, 0]) * (p[1] - a[:, 1]) - (p[0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / den; l0 = 1 - l1 - l2; ok = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6); q = l0 * A[:, d] + l1 * B[:, d] + l2 * C[:, d]; q = np.where(ok, q * sg, 1e9); i = q.argmin(); return t[i], np.array([l0[i], l1[i], l2[i]]) if ok[i] else None
    for n, (view, pts, *_) in FOLDS.items():
        P = np.array(pts, float); m = 14; u = np.linspace(0, len(P) - 1, m * (len(P) - 1) + 1); Q = np.vstack([P[0] * 2 - P[1], P, P[-1] * 2 - P[-2]]); i = np.minimum(u.astype(int), len(P) - 2); f = (u - i)[:, None]; a, b, c, d = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; L = .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
        for s in ((1,) if n in MID else (1, -1)):
            r = [hit(view, x * (s if view == 'f' else 1), z, s) for x, z in L]; r = [q for q in r if q[1] is not None]
            if len(r) > 3: _pins[n + ('' if n in MID else '_l' if s > 0 else '_r')] = (np.array([q[0] for q in r]), np.array([q[1] for q in r]))
    return _pins
def folds(P, N, v, much, seed=3, detail=1.):
    """How far every point P (normals N) of a fine mesh moves along its normal, in metres. v: the points of the coarse face the folds hang on. much {name without _l or _r: how deep, 1 as drawn}; 'all' is the default."""
    from scipy.spatial import cKDTree
    out = np.zeros(len(P)); roll = np.random.default_rng(seed)
    for n, (ids, b) in pins().items():
        k0 = n[:-2] if n[-2:] in ('_l', '_r') else n; _, _, w, deep, swell = FOLDS[k0]; k = much.get(k0, much.get('all', 0)) * roll.uniform(.8, 1.2); w = w * 1e-3 * roll.uniform(.85, 1.15); deep *= 1e-3 * k
        if not k: continue
        L = (v[ids] * b[..., None]).sum(1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; g = np.arange(0, s[-1], 3e-4); L = np.stack([np.interp(g, s, L[:, i]) for i in range(3)], 1); u = g / s[-1]; T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
        wob = 1 + .35 * np.interp(u, np.linspace(0, 1, 9), roll.uniform(-1, 1, 9)); a = wob * np.clip(u / .16, 0, 1) ** .7 * np.clip((1 - u) / .28, 0, 1) ** .8; R = w * 5; d, i = cKDTree(L).query(P, distance_upper_bound=R); m = d < R; j = i[m]; d = d[m] / w
        front = (N[m] * 0 + 1); side = np.einsum('ij,ij->i', np.cross(T[j], N[m]), P[m] - L[j]); face = np.exp(-d ** 1.5); out[m] += a[j] * deep * (-face + swell * d * np.exp(-(d / 1.5) ** 1.6) * (1 + .5 * np.sign(side) * (1 if k0 in ('nasolabial', 'marionette', 'smile1', 'smile2') else 0) * (1 if n.endswith('_l') else -1)))
    return out

# ---- Eyes ----------------------------------------------------------------------------------------------------------------------------------
def eye_picture(n=512, iris=(.16, .085, .04), seed=1, old=0, pupil=.36):
    """The front of an eyeball seen straight on, the ball filling the picture. Linear colour (n,n,3). old: 0..1, a pale ring round the iris and yellow whites."""
    y, x = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(x, y); a = np.arctan2(y, x); P = np.stack([x, y], -1); st = lambda p, q, t: (lambda k: k * k * (3 - 2 * k))(np.clip((t - p) / (q - p), 0, 1)); R = .485; k = r / R
    ray = lambda f, s: noise(np.stack([np.cos(a) * f, np.sin(a) * f, k * .9 + s], -1), 1, seed + 5, 2)
    c = np.array([.60, .55, .47]) * (1 - .10 * old * np.array([0, .25, 1.0])) * (1 + .07 * noise(P, 5, seed, 3))[..., None]; c = c * (1 - .28 * st(.62, 1, r)[..., None] * np.array([.4, 1, 1.1])) # redder towards the corners
    v = np.zeros((n, n)); roll = np.random.default_rng(seed)
    for _ in range(46): # veins, from the rim inwards
        t = roll.uniform(0, 2 * np.pi); q = np.array([np.cos(t), np.sin(t)]) * 1.0; w = roll.uniform(.5, 1.1); go = -q / np.linalg.norm(q)
        for s in range(int(roll.uniform(18, 46))):
            q = q + go * .011; t2 = roll.normal(0, .35); go = np.array([go[0] * np.cos(t2) - go[1] * np.sin(t2), go[0] * np.sin(t2) + go[1] * np.cos(t2)]) * .8 + -q / np.linalg.norm(q) * .2; go /= np.linalg.norm(go); i, j = ((q[::-1] + 1) / 2 * n).astype(int); 
            if np.hypot(*q) < R * 1.1 or not (1 < i < n - 2 and 1 < j < n - 2): break
            v[i - 1:i + 2, j - 1:j + 2] = np.maximum(v[i - 1:i + 2, j - 1:j + 2], w * (1 - s / 60) * np.array([[.2, .5, .2], [.5, 1, .5], [.2, .5, .2]]))
    c = c * (1 - .55 * v[..., None] * np.array([.18, .9, .85]))
    f = .72 + .5 * ray(9, 0) + .35 * ray(22, 3); I = np.array(iris) * np.clip(f, .15, 2)[..., None] * (.75 + .9 * st(.45, .62, k) * (1 - st(.62, .92, k)))[..., None]; I = I * (1 - .75 * st(.80, 1, k))[..., None] + old * np.array([.20, .22, .23]) * (st(.80, .95, k) * .55)[..., None]; I = I * st(pupil, pupil + .07, k + .02 * ray(6, 9))[..., None]
    m = st(1.04, .94, k)[..., None]; return np.clip(c * (1 - m) + I * m, 0, 1)
