"""The seven couriers, everything but the light: skin, eyes, hair, cap, jacket as plain meshes in out/courier<n>.npz.   python couriers.py [n ...]   Then: art/b.sh folk/portraits.py -- n, then python print.py"""
from people import *
from scipy.spatial import cKDTree
OUT = HERE + '/out/'
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
E = U # expressions
WHO = [
  dict(year=1963, tall=1.72, sex='male', age=.50, race=(.45, .40, .15), weight=.55, seed=11, cap='peak', coat='uniform', hair='short', grey=.35, beard='moustache', look=(.0, .0), turn=.16, tilt=.03, folds=.75, tone=(.56, .37, .26),
    more={'nose/nose-hump-incr': .6, 'nose/nose-width2-incr': .4, 'chin/chin-width-incr': .4, 'head/head-rectangular': .5, 'ears/*-ear-scale-incr': .4, 'eyebrows/eyebrows-trans-down': .3, 'head/head-age-incr': .5, E + 'mouth-compression': .25, 'eyes/*-eye-bag-incr': .5}),
  dict(year=1971, tall=1.75, sex='male', age=.05, race=(.5, .3, .2), weight=.38, seed=12, cap='ball', coat='work', hair='long', grey=0, beard='side', look=(.1, 0), turn=-.22, tilt=-.05, folds=.10, tone=(.62, .42, .30),
    more={'head/head-oval': .5, 'nose/nose-scale-vert-incr': .4, 'nose/nose-point-down': .3, 'chin/chin-prominent-incr': .3, 'cheek/*-cheek-volume-decr': .5, 'ears/*-ear-wing-incr': .6, 'mouth/mouth-scale-horiz-incr': .4, E + 'mouth-corner-puller': .35}),
  dict(year=1977, tall=1.62, sex='female', age=.22, race=(.55, .35, .10), weight=.45, seed=13, cap='ball', coat='collar', hair='waves', grey=0, beard=None, look=(0, .02), turn=.24, tilt=.07, folds=.22, tone=(.64, .44, .33),
    more={'head/head-round': .4, 'cheek/*-cheek-bones-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .4, 'nose/nose-scale-horiz-decr': .2, 'eyes/*-eye-corner2-up': .3, E + 'mouth-corner-puller': .55, E + 'mouth-parling': .10}),
  dict(year=1983, tall=1.70, sex='male', age=.38, race=(.30, .55, .15), weight=.86, seed=14, cap='truck', coat='cord', hair='short', grey=.12, beard='big', look=(0, 0), turn=-.10, tilt=.0, folds=.5, tone=(.52, .34, .23),
    more={'head/head-fat-incr': .7, 'neck/neck-double-incr': .5, 'nose/nose-width3-incr': .5, 'nose/nose-volume-incr': .4, 'head/head-square': .5, 'eyes/*-eye-height2-decr': .4, 'eyebrows/eyebrows-angle-down': .3, E + 'mouth-corner-puller': .15}),
  dict(year=1990, tall=1.58, sex='female', age=.52, race=(.6, .3, .1), weight=.66, seed=15, cap='ball', coat='wind', hair='curls', grey=.30, beard=None, glasses=True, look=(0, 0), turn=.12, tilt=-.04, folds=.72, tone=(.63, .44, .34),
    more={'head/head-fat-incr': .3, 'cheek/*-cheek-volume-incr': .4, 'nose/nose-point-width-incr': .4, 'chin/chin-height-decr': .3, 'mouth/mouth-upperlip-volume-decr': .5, 'head/head-age-incr': .6, E + 'mouth-corner-puller': .6}),
  dict(year=1998, tall=1.80, sex='male', age=.16, race=(.12, .18, .70), weight=.42, seed=16, cap='ball', coat='strip', hair='crop', grey=0, beard='stubble', look=(0, .01), turn=.05, tilt=.02, folds=.14, tone=(.30, .185, .13),
    more={'head/head-invertedtriangular': .3, 'cheek/*-cheek-bones-incr': .4, 'chin/chin-triangle': .3, 'nose/nose-flaring-incr': .2, 'ears/*-ear-scale-decr': .2, E + 'mouth-retraction': .1}),
  dict(year=2011, tall=1.66, sex='female', age=.03, race=(.45, .45, .10), weight=.36, seed=17, cap='ball', coat='strip', hair='tail', grey=0, beard=None, look=(-.03, 0), turn=-.2, tilt=.05, folds=.05, tone=(.62, .43, .31),
    more={'head/head-oval': .5, 'eyes/*-eye-scale-incr': .3, 'chin/chin-width-decr': .4, 'nose/nose-scale-vert-decr': .2, 'nose/nose-point-up': .3, 'mouth/mouth-scale-horiz-incr': .2, E + 'mouth-corner-puller': .45}),
]
HAIRLINE = np.array([(-13.6, 157.4), (-12.6, 155.6), (-11.2, 154.3), (-10.5, 152.8), (-9.3, 151.7), (-8.3, 150.3), (-8.1, 148.0), (-7.3, 148.0), (-7.0, 149.9), (-5.8, 150.3), (-4.4, 149.6), (-4.0, 147.8), (-4.2, 145.9), (-3.2, 144.0), (-1.2, 142.8), (1.0, 142.8), (6, 146), (6, 164), (-12, 164), (-13.6, 160)])
def inside(poly, x, y):
    k = np.zeros(len(x), bool); n = len(poly)
    for i in range(n): (a, b), (c, d) = poly[i], poly[i - 1]; m = (b > y) != (d > y); k ^= m & (x < (c - a) * (y - b) / np.where(d == b, 1e-9, d - b) + a)
    return k
_N = None
def neutral():
    global _N
    if _N is None: k = H.SHAPE; _N = person(1.6, 'female', .5, (.34, .33, .33), .5, .5)['v'] * 100; H.SHAPE = k
    return _N
def rot(ax, a): c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
class Skin:
    """Head, neck and shoulders, twice as fine as the base, with folds. .p points, .n normals, .c the same points on the neutral face in cm"""
    def __init__(s, w):
        s.w = w; h = s.h = person(w['tall'], w['sex'], w['age'], w['race'], .5, w['weight'], {**w['more'], **crooked(w['seed'])}); v = h['v']; F, Fu = quads(h, 'body'); B = h['bone']; neck = s.neck = np.array(B['neck_01'][0]); head = np.array(B['head'][0]); s.pivot = head
        far = v[:, 2] > neck[2] - .17; keep = far[F].all(1); F, Fu = F[keep], Fu[keep]; S1, F1 = finer(F, len(v)); T1, G1 = finer(Fu, len(h['uv']), False); S2, F2 = finer(F1, S1.shape[0]); T2, G2 = finer(G1, T1.shape[0], False); S = S2 @ S1; p = S @ v; n = normals(p, F2); c = S @ neutral()
        d = folds(p, n, v, {'all': w['folds'], **({} if w['sex'] == 'female' else {f'lip{i}': 0 for i in range(9)})}, w['seed']); p = p + n * d[:, None]; s.p, s.F, s.c, s.uv, s.G, s.d = p, F2, c, (T2 @ T1) @ h['uv'], G2, d; s.n = normals(p, F2); s.v = v
        s.used = np.unique(F2); s.tree = cKDTree(p[s.used])
    def near(s, q): d, i = s.tree.query(q); i = s.used[i]; return s.p[i], s.n[i], d
    def sow(s, mask, n, seed):
        """n random places on the faces whose points are in the mask (0..1): point, normal, neutral place"""
        r = np.random.default_rng(seed); F = s.F; a = np.linalg.norm(np.cross(s.p[F[:, 2]] - s.p[F[:, 0]], s.p[F[:, 3]] - s.p[F[:, 1]]), axis=1) * mask[F].mean(1); f = r.choice(len(F), n, p=a / a.sum()); u, t = r.random((2, n, 1)); w = [(1 - u) * (1 - t), u * (1 - t), u * t, (1 - u) * t]; g = lambda A: sum(A[F[f, k]] * w[k] for k in range(4)); m = g(s.n); return g(s.p), m / np.linalg.norm(m, axis=1, keepdims=True), g(s.c)
def grow(s, P, N, way, length, steps, lift, fall=.0, stiff=.6, curl=0, tight=600, seed=0, clump=0):
    """Strands from P: way (n,3) where they want to go, never into the skin. curl: metres off the line, tight: turns per metre * 6.28"""
    r = np.random.default_rng(seed); n = len(P); q = P.copy(); d = way + N * .35; d /= np.linalg.norm(d, axis=1, keepdims=True); L = np.broadcast_to(length, n) * r.uniform(.75, 1.1, n); out = [q.copy()]; h = (L / steps)[:, None]
    for i in range(steps):
        t = way * (1 - fall * i / steps) + np.array([0, 0, -1.]) * fall * i / steps; d = d * stiff + t * (1 - stiff) + r.normal(0, .06, (n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); q = q + d * h; a, b, _ = s.near(q); k = ((q - a) * b).sum(1); l = lift * min(1, (i + 1) / 2) * r.uniform(.6, 1.4, n); q = q + b * np.maximum(0, l - k)[:, None]; out.append(q.copy())
    S = np.stack(out, 1)
    if clump: # locks: every strand leans to the nearest of a few
        c = r.choice(n, max(3, n // clump), False); _, i = cKDTree(P[c]).query(P); k = (np.linspace(0, 1, steps + 1) ** 1.2 * .75)[None, :, None]; S = S * (1 - k) + S[c][i] * k + r.normal(0, .0009, (n, 1, 3)) * k
    if curl:
        c = r.choice(n, max(3, n // (clump or 24)), False); _, i = cKDTree(P[c]).query(P); ph = r.uniform(0, 6.28, len(c))[i] + r.normal(0, .35, n); u = np.linspace(0, 1, steps + 1)[None] * L[:, None]; a = np.cross(d, [0, 0, 1.]); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-9; b = np.cross(d, a); g = ph[:, None] + u * tight; am = curl * np.minimum(1, np.linspace(0, 3, steps + 1))[None]; S = S + (a[:, None] * np.cos(g)[..., None] + b[:, None] * np.sin(g)[..., None]) * am[..., None]
    return S
def ball(c, R, gaze, n=40):
    """An eyeball: the picture is laid on from the front. gaze: direction. A little cornea stands out."""
    t = np.linspace(0, np.pi, n // 2 + 1); a = np.arange(n) / n * 2 * np.pi; T, A = np.meshgrid(t, a, indexing='ij'); L = np.stack([np.sin(T) * np.cos(A), np.sin(T) * np.sin(A), np.cos(T)], -1).reshape(-1, 3); z = gaze / np.linalg.norm(gaze); x = np.cross([0, 0, 1.], z); x /= np.linalg.norm(x); y = np.cross(z, x); bulge = 1 + .045 * step(.62, .30, T.reshape(-1)); P = c + (L * [1, 1, 1] * (R * bulge)[:, None]) @ np.stack([x, y, z])
    uv = np.stack([.5 - L[:, 0] * .5, .5 + L[:, 1] * .5], 1); m = n // 2; F = np.array([(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(m) for j in range(n)]); return P, F, uv
def tubes(paths, r, k=5): # thin rods through points, for glasses
    P, F = [], []
    for L in paths:
        L = np.asarray(L, float); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); a = np.cross(T, [.31, .2, .93]); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(T, a); g = np.arange(k) / k * 2 * np.pi; o = sum(len(p) for p in P); P.append((L[:, None] + (a[:, None] * np.cos(g)[None, :, None] + b[:, None] * np.sin(g)[None, :, None]) * r).reshape(-1, 3)); F += [(o + i * k + j, o + i * k + (j + 1) % k, o + (i + 1) * k + (j + 1) % k, o + (i + 1) * k + j) for i in range(len(L) - 1) for j in range(k)]
    return np.concatenate(P), np.array(F)

# ---- Caps ------------------------------------------------------------------------------------------------------------------------------------
def cap(s, kind, puff=.004):
    """Everything over a slanted ring round the skull. Gives {part: (points, faces, uv)}"""
    c, p = s.c, s.p; top = c[:, 2] > 150.5; at = lambda y, z: p[np.argmin(abs(c[:, 0]) * 1 + abs(c[:, 1] - y) + abs(c[:, 2] - z))]; f, b = at(-15.0, 154.4 if kind != 'peak' else 154.8), at(2.6, 151.2); C = (f + b) / 2; ax = f - b; ax /= np.linalg.norm(ax); up = np.cross(ax, [1., 0, 0]); up *= np.sign(up[2]); X = np.array([1., 0, 0]) # ax: forwards along the ring
    q = p[s.used][top[s.used]] - C; R = np.linalg.norm(q, axis=1); tr = cKDTree(q / R[:, None]); NT, NS = 96, 22; th = np.arange(NT) / NT * 2 * np.pi; ph = np.linspace(-.03, 1, NS) * np.pi / 2; T, Ph = np.meshgrid(th, ph); D = (np.sin(T) * np.cos(Ph))[..., None] * X + (np.cos(T) * np.cos(Ph))[..., None] * ax + np.sin(Ph)[..., None] * up; i = tr.query(D.reshape(-1, 3), k=12)[1]; r = R[i].max(1).reshape(D.shape[:2])
    from scipy.ndimage import gaussian_filter
    r = gaussian_filter(r, (1.6, 3), mode=('nearest', 'wrap')); front = np.maximum(0, np.cos(T)); u = Ph / (np.pi / 2); idx = lambda i, j, n=NT: i * n + j % n; grid = lambda ns, n=NT: np.array([(idx(i, j, n), idx(i, j + 1, n), idx(i + 1, j + 1, n), idx(i + 1, j, n)) for i in range(ns - 1) for j in range(n)]); out = {}; roll = np.random.default_rng(s.w['seed'])
    lump = noise(D, 3.1, s.w['seed'], 2) * .0035 * step(.1, .5, u)
    if kind == 'peak': # a stiff band, a wide flat crown, a patent-leather peak
        h = .030; ring = r[1]; band = np.stack([C + ((np.sin(th) * (ring + .006))[:, None] * X + (np.cos(th) * (ring + .006))[:, None] * ax) + up * z for z in np.linspace(-.004, h, 6)]); out['band'] = (band.reshape(-1, 3), grid(6), None)
        prof = [(1.0, h), (1.035, h + .006), (1.13, h + .017), (1.20, h + .025), (1.215, h + .030), (1.19, h + .035), (1.0, h + .041), (.7, h + .044), (.35, h + .045), (.02, h + .045)]; k = np.stack([C + ((np.sin(th) * (ring + .006) * a)[:, None] * X + (np.cos(th) * (ring + .006) * a)[:, None] * ax) + up * (z + (.010 * np.cos(th) + .002 * np.sin(5 * th + 1))[:, None] * step(1.02, 1.2, a) + (.007 * np.cos(th))[:, None] * (z - h > .032)) for a, z in prof]); out['crown'] = (k.reshape(-1, 3), grid(len(prof)), None)
        base, reach, drop, wide = band[0], .046, .016, 1.02
    else:
        high = {'ball': .010, 'truck': .024}[kind]; rr = r + puff + lump + high * front ** 1.5 * np.sin(np.pi * np.clip(u, 0, 1) ** .8) + .004; seam = np.abs((T / (2 * np.pi) * 6 + .5) % 1 - .5) * 6; rr -= .0012 * np.exp(-(seam / .06) ** 2) * (u > .05); P = C + D * rr[..., None]; out['dome'] = (P.reshape(-1, 3), grid(NS), np.stack([T / 6.283, u], -1).reshape(-1, 2)); t = P[-1].mean(0); a = np.linspace(0, np.pi / 2, 5); k = np.arange(12) / 12 * 6.283; Q = np.stack([t + (np.cos(k)[:, None] * X + np.sin(k)[:, None] * ax) * .008 * np.cos(x) + up * (.006 * np.sin(x) - .001) for x in a]); out['button'] = (Q.reshape(-1, 3), grid(5, 12), None); base, reach, drop, wide = P[1], .070, .007, 1.0
    nb, ns = 41, 10; a = np.linspace(-1, 1, nb) * wide; e = np.stack([np.interp(a % (2 * np.pi), np.r_[th, 2 * np.pi], np.r_[base[:, k], base[0, k]]) for k in range(3)], 1); w = np.linspace(0, 1, ns); go = np.sqrt(np.clip(1 - (a / wide) ** 2, 0, 1)) ** .75; fw = ax + np.array([0, 0, -.16 if kind != 'peak' else -.42]); fw /= np.linalg.norm(fw); B = e[None] + fw * (w[:, None] * go[None] * reach)[..., None] - up * (drop * (abs(a) / wide) ** 2 * w[:, None] * 1.6 + (.004 * w[:, None] ** 2))[..., None] + X * (a / wide * w[:, None] * .006)[..., None]
    for z, n in ((0, 'bill'), (-.0022, 'under')): out[n] = ((B + up * z).reshape(-1, 3), np.array([(i * nb + j, i * nb + j + 1, (i + 1) * nb + j + 1, (i + 1) * nb + j) for i in range(ns - 1) for j in range(nb - 1)]), None)
    s.ring = (C, up, ax); s.patch = C + ax * (np.interp(.42, u[:, 0], r[:, 0]) * 1.0); return out
def build(n):
    w = WHO[n]; s = Skin(w); c, p, N = s.c, s.p, s.n; out = {}; put = lambda k, P, F, uv=None: out.update({f'{k}.p': P.astype('f4'), f'{k}.f': F.astype('i4'), **({f'{k}.uv': uv.astype('f4')} if uv is not None else {})}); hair = {}; r = np.random.default_rng(w['seed'])
    ix = np.unique(s.F); re = np.full(len(p), -1); re[ix] = np.arange(len(ix)); out.update({'skin.p': p[ix].astype('f4'), 'skin.f': re[s.F].astype('i4'), 'skin.luv': s.uv[s.G].astype('f4'), 'skin.d': s.d[ix].astype('f4'), 'skin.c': c[ix].astype('f4')})
    eye = [mid(s.h, f'helper-{k}-eye') for k in 'lr']; R = np.ptp(s.v[s.h['group']['helper-l-eye']], 0).max() / 2; cam = np.array([w['look'][0], -2.6, eye[0][2] + w['look'][1]]); cam = s.pivot + rot('z', -w['turn']) @ rot('y', 0) @ (cam - s.pivot) # the head turns, the eyes stay on the camera
    for k, e in zip('lr', eye): put('eye' + k, *ball(e, R * .995, cam - e)); 
    parts = cap(s, w['cap'], .0065 if w['hair'] in ('waves', 'curls', 'long', 'tail') else .004)
    for k, (P, F, uv) in parts.items(): put('cap_' + k, P, F, uv)
    C, up, ax = s.ring; under = ((p - C) @ up) < .004; scalp = inside(HAIRLINE, c[:, 1], c[:, 2]) & (abs(c[:, 0]) < 9) & ~((c[:, 0] ** 2 > 6.75 ** 2) & (c[:, 1] > -7.6) & (c[:, 1] < -4.2) & (c[:, 2] < 150.2)); m = (scalp & under).astype(float); st = w['hair']; side = np.sign(c[:, 0:1])
    P, Nn, Cc = s.sow(m, {'crop': 7000, 'short': 9000, 'long': 9000}.get(st, 13000), 1); down = np.stack([np.sign(Cc[:, 0]) * .1, np.where(Cc[:, 1] < -7, .55, .3), np.full(len(P), -1.)], 1)
    tang = lambda d, N: (lambda t: t / np.linalg.norm(t, axis=1, keepdims=True))(d - N * (d * N).sum(1, keepdims=True))
    if st == 'crop': hair['hair'] = grow(s, P, Nn, tang(down, Nn), .006, 3, .001, seed=2)
    elif st == 'short': hair['hair'] = grow(s, P, Nn, tang(down, Nn), .019, 5, .0025, .3, seed=2)
    elif st == 'long': hair['hair'] = grow(s, P, Nn, tang(down, Nn), .060, 9, .007, .5, clump=30, seed=2)
    elif st == 'waves': hair['hair'] = grow(s, P, Nn, tang(down * [1, .4, 1], Nn), .135, 18, .006, .85, .7, .006, 90, clump=40, seed=2)
    elif st == 'curls': hair['hair'] = grow(s, P, Nn, tang(down * [3, .4, 1], Nn), .088, 20, .013, .6, .65, .0062, 360, clump=16, seed=2)
    else: # pulled back, a tail over one shoulder
        back = np.stack([-Cc[:, 0] * .02, np.full(len(P), 1.), np.where(Cc[:, 2] > 150, -.25, .35)], 1); hair['hair'] = grow(s, P, Nn, tang(back, Nn), np.where(abs(Cc[:, 0]) > 5.5, .034, .08), 9, .0016, .1, .8, seed=2); k = C - ax * .098 + np.array([0, .012, -.01]); a = r.normal(0, .011, (2600, 3)); g = np.linspace(0, 1, 16)[None, :, None]; path = lambda g: np.concatenate([.075 * g ** 1.3 * -1, .05 * np.sin(g * 2.2) + 0 * g, .05 * np.sin(g * 2.6) - .24 * g ** 1.6], -1); hair['tail'] = k + path(g) + a[:, None] * (.55 + 1.2 * np.sin(np.pi * np.clip(g * .85 + .08, 0, 1))) + r.normal(0, .0012, (2600, 16, 3)).cumsum(1) * .5
    bz = lambda x: 150.55 + .55 * np.sin(np.clip((x - .9) / 3.8, 0, 1) * np.pi * .62) - .35 * step(3.6, 4.7, x); x = abs(c[:, 0]); thick = (.55 if w['sex'] == 'male' else .34) * (1 - .55 * step(2.6, 4.8, x)); br = (np.exp(-((c[:, 2] - bz(x)) / thick) ** 4) * step(.75, 1.15, x) * step(4.9, 4.3, x) * (c[:, 1] < -9)); P, Nn, Cc = s.sow(br, 900 if w['sex'] == 'male' else 640, 5); out_ = np.stack([np.sign(Cc[:, 0]) * (.35 + .25 * abs(Cc[:, 0])), 0 * P[:, 0], np.interp(abs(Cc[:, 0]), [.8, 1.6, 3, 4.6], [1.1, .55, .15, -.35])], 1); hair['brow'] = grow(s, P, Nn, tang(out_, Nn), .0085, 4, .0009, .0, .5, seed=6)
    if w['beard'] in ('moustache', 'big'): big = w['beard'] == 'big'; x = c[:, 0]; lo, hi = 144.0 - .10 * abs(x) - (.35 if big else .1) * step(1.6, 2.6, abs(x)) * abs(x) / 2, 145.0 - .28 * np.maximum(0, abs(x) - .8); mu = ((c[:, 2] > lo) & (c[:, 2] < hi) & (abs(x) < (3.0 if big else 2.35)) & (c[:, 1] < -12)).astype(float); P, Nn, Cc = s.sow(mu, 4200 if big else 2600, 8); d = np.stack([np.sign(Cc[:, 0]) * (.15 + .5 * abs(Cc[:, 0])), 0 * P[:, 0] - .2, 0 * P[:, 0] - 1], 1); hair['beard'] = grow(s, P, Nn, tang(d, Nn), .015 if big else .009, 5, .0032 if big else .002, .5, .6, seed=9)
    if w['beard'] == 'side': mu = ((c[:, 1] > -9.2) & (c[:, 1] < -7.3) & (c[:, 2] > 145.2) & (c[:, 2] < 151)).astype(float); P, Nn, Cc = s.sow(mu, 1500, 8); hair['beard'] = grow(s, P, Nn, tang(np.array([[0, .15, -1.]]).repeat(len(P), 0), Nn), .010, 4, .002, .3, seed=9)
    if w['beard'] == 'stubble': mu = ((c[:, 2] < 145.1) & (c[:, 2] > 139.6) & (c[:, 1] < -7.6) & ~((abs(c[:, 0]) < 2.1) & (c[:, 2] > 142.2) & (c[:, 2] < 144.15))).astype(float) * step(147.5, 143.5, c[:, 2] + abs(c[:, 0]) * .35); P, Nn, Cc = s.sow(mu, 5200, 8); hair['beard'] = grow(s, P, Nn, tang(np.array([[0, .1, -1.]]).repeat(len(P), 0), Nn), .0032, 2, .0008, seed=9)
    for k in 'lr': # lashes, from the strip MakeHuman hangs on the lid
        q = s.v[s.h['group'][f'helper-{k}-eyelashes-1']]; e = eye['lr'.index(k)]; d = np.linalg.norm(q - e, axis=1); root = q[d < np.percentile(d, 45)]; i = r.integers(0, len(root), 110); a = root[i] + r.normal(0, .0006, (110, 3)); o = a - e; o /= np.linalg.norm(o, axis=1, keepdims=True); o = o * [.8, 1, .3] + [0, 0, .55]; o /= np.linalg.norm(o, axis=1, keepdims=True); L = (.0075 if w['sex'] == 'female' else .0052) * r.uniform(.6, 1.1, 110); t = np.linspace(0, 1, 4); hair['lash' + k] = a[:, None] + o[:, None] * (t[None] * L[:, None])[..., None] + np.array([0, 0, 1.]) * (t[None] ** 2 * L[:, None] * .4)[..., None]
    for k, S in hair.items(): out['strand_' + k] = S.astype('f4')
    if w.get('glasses'): # big ones, of their time
        g = np.linspace(0, 2 * np.pi, 41); nose = p[np.argmin(abs(c[:, 0]) + abs(c[:, 2] - 149.3) + (c[:, 1] > -13) * 9)]; L = []
        for sg in (1, -1): q = np.stack([sg * (.0335 + .0275 * np.sign(np.cos(g)) * abs(np.cos(g)) ** .75), 0 * g, -.004 + .0235 * np.sign(np.sin(g)) * abs(np.sin(g)) ** .8], 1); q[:, 1] = nose[1] - .013 + .16 * abs(q[:, 0]) ** 1.6 * 3; q[:, 2] += nose[2]; L.append(q); ear = p[np.argmin(abs(c[:, 0] - sg * 6.9) + abs(c[:, 1] + 7) + abs(c[:, 2] - 149.8))]; a = q[np.argmax(sg * q[:, 0])]; L.append(np.linspace(a, ear + [sg * .004, .01, .004], 8)); put(f'lens{sg}', q[:-1] * 1, np.array([(i, i + 1, 39 - i - 1, 39 - i) for i in range(0, 19)]))
        t = np.linspace(-1, 1, 7); L.append(np.stack([t * .0075, 0 * t + nose[1] - .013, nose[2] + .004 + .003 * (1 - t * t)], 1)); put('frame', *tubes(L, .0017, 6))
    # The jacket: the body's own shape, blown up and smoothed. What it does with gravity happens in portraits.py
    h, v = s.h, s.v; F, _ = quads(h, 'body'); arm = np.zeros(len(v)); neckw = np.zeros(len(v))
    for k, l in h['w'].items():
        for i, x in l.items(): arm[i] += x * k.startswith(('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')); neckw[i] += x * k.startswith(('neck', 'head'))
    nk = s.neck; ctr = np.array([0, nk[1] - .006, nk[2]]); Rn = np.hypot(v[:, 0] - ctr[0], v[:, 1] - ctr[1]); hi = nk[2] + .024 + .20 * (v[:, 1] - ctr[1]); ok = (v[:, 2] > nk[2] - .30) & (arm < .3) & (v[:, 2] < hi); keep = ok[F].all(1); S1, F1 = finer(F[keep], len(v)); q = S1 @ v; m = normals(q, F1); q = q + m * .014; ix = np.unique(F1); re = np.full(len(q), -1); re[ix] = np.arange(len(ix)); q = q[ix]; F1 = re[F1]; e = np.concatenate([F1[:, [0, 1]], F1[:, [1, 2]], F1[:, [2, 3]], F1[:, [3, 0]]])
    from scipy.sparse import csr_matrix
    A = csr_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(q), len(q))); A.data[:] = 1; D = np.asarray(A.sum(1)).ravel(); q0 = q.copy()
    for _ in range(26): q = q * .5 + (A @ q) / D[:, None] * .5
    q = q + normals(q, F1) * .010; put('coat', q, F1); out['coat.arm'] = (S1 @ arm)[ix].astype('f4'); out['coat.edge'] = ((D < 4) & (q[:, 2] > nk[2] - .02)).astype('f4')
    th = np.linspace(-np.pi, np.pi, 73); # round the neck, 0 is the back
    out['info'] = np.array([*nk, *s.pivot, *C, *up, *ax, w['turn'], w['tilt'], n, *mid(s.h, 'helper-l-eye'), *s.patch], 'f8'); np.savez(f'{OUT}courier{n}.npz', **out); return {k: v.shape for k, v in out.items() if k.endswith('.p') or k.startswith('strand')}
if __name__ == '__main__':
    import time
    for n in [int(a) for a in sys.argv[1:]] or range(7): t = time.time(); print(n, build(n), round(time.time() - t, 1))
