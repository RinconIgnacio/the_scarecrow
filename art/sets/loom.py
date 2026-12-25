# What the scripts of this lane share: solids from art/props/shop.py, sheets that carry a picture of their own (slopes and how dark it is), and the way out to out/*.npz. Metres, y up.
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE_ + '/../props'); import shop
class Soup(shop.Soup): # the tint has five numbers here: red, green, blue, and where to look in the second picture. Without one: how light it is where it stands, how worn
    def __init__(s, P=(), N=(), U=(), C=(), K=(), F=()):
        C = shop.np.asarray(C, float); C = C.reshape(-1, C.shape[-1] if C.ndim > 1 else 5); C = C if C.shape[1] == 5 else shop.np.concatenate([C, shop.np.tile((1., 0.), (len(C), 1))], 1); super().__init__(P, N, U, C[:, :3], K, F); s.C = C
shop.Soup = Soup
from shop import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import time
OUT = HERE_ + '/out/'; PI = math.pi; T0 = time.time(); SHEET = 2048, 1024
KIND = ['veneer', 'cloth', 'card', 'print', 'lid', 'side', 'wool', 'speaker', 'brass', 'bakelite', 'plastic', 'foam', 'cable', 'felt', 'lace', 'tube', 'dark', 'paper', 'seat', 'dial', 'skin', 'steel', 'torn']  # src/sets.js counts them the same way
for i_, n_ in enumerate(KIND): L[n_] = i_
soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k; bump = lambda x, w: np.exp(-(np.asarray(x) / w) ** 2)
def spl(pts): # a smooth line through points, level where it turns
    x, y = np.array(pts, float).T; d = np.diff(y) / np.diff(x); m = np.concatenate([[d[0]], np.where(d[:-1] * d[1:] > 0, 2 * d[:-1] * d[1:] / np.where(np.abs(d[:-1] + d[1:]) < 1e-12, 1, d[:-1] + d[1:]), 0), [d[-1]]])
    def f(t): t = np.clip(np.asarray(t, float), x[0], x[-1]); i = np.clip(np.searchsorted(x, t) - 1, 0, len(x) - 2); h = x[i + 1] - x[i]; s = (t - x[i]) / h; return (2 * s ** 3 - 3 * s ** 2 + 1) * y[i] + (s ** 3 - 2 * s ** 2 + s) * h * m[i] + (3 * s ** 2 - 2 * s ** 3) * y[i + 1] + (s ** 3 - s ** 2) * h * m[i + 1]
    return f
def path(pts): # along a line of points by its length, 0..1
    p = np.array(pts, float); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); l /= l[-1]; return lambda t: np.stack([np.interp(t, l, p[:, i]) for i in range(p.shape[1])], -1)
def blur(a, s): fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]; return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (PI * s) ** 2 * (fx * fx + fy * fy)), a.shape)
def fog(h, w, s, seed): n = blur(np.random.default_rng(seed).normal(size=(h, w)), s); return n / n.std()
def resize(a, h, w): # soft
    y, x = np.clip((np.arange(h) + .5) / h * a.shape[0] - .5, 0, a.shape[0] - 1), np.clip((np.arange(w) + .5) / w * a.shape[1] - .5, 0, a.shape[1] - 1); i, j = np.minimum(y.astype(int), a.shape[0] - 2), np.minimum(x.astype(int), a.shape[1] - 2); v, u = (y - i)[:, None], (x - j)[None]
    return (a[i][:, j] * (1 - u) + a[i][:, j + 1] * u) * (1 - v) + (a[i + 1][:, j] * (1 - u) + a[i + 1][:, j + 1] * u) * v
_d = np.random.default_rng(1).normal(size=(40, 3)); RAYS = _d / np.linalg.norm(_d, axis=1, keepdims=True)
def shade(P, N, bv, reach): # 1 open .. 0 shut in
    out = np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        o = Vector(p + n * .004); d = RAYS + n * 1.02; d /= np.linalg.norm(d, axis=1, keepdims=True); k = 0
        for v in d:
            h = bv.ray_cast(o, Vector(v), reach)[3]
            if h is not None: k += 1 - h / reach
        out[i] = 1 - k / len(d)
    return out
class Region:
    """A piece of the second picture, x, y, w, h in its pixels. Red, green: how the sheet slopes along u and v. Blue: how light it is there."""
    def __init__(s, x, y, w, h): s.at = x, y; s.w, s.h = w, h; s.S = np.zeros((h, w, 2)); s.A = np.ones((h, w)); s.free = [0, 0, 0]; s.todo = []; s.used = np.zeros((h, w), bool)
    def room(s, w, h, g=6): # rows of rectangles
        x, y, tall = s.free
        if x + w + g > s.w: x, y, tall = 0, y + tall, 0
        assert y + h + g <= s.h and w + g <= s.w, f'no room for {w} x {h} at {x} {y}'; s.free = [x + w + g, y, max(tall, h + g)]; return x + g // 2, y + g // 2
    def panel(s, f, us, vs, kind, uv, h=None, px=400, col=(0, 0, 0), out=1, tone=1):
        """f(u, v): the sheet, u and v 0..1. us, vs: where its points are, or how many. uv(u, v, P): metres on the cloth. h(u, v, P): what is too fine for points, metres outwards. col(u, v, P): three numbers for the shader. out: 1 when u x v looks out."""
        us, vs = (np.linspace(0, 1, q + 1) if np.isscalar(q) else np.asarray(q, float) for q in (us, vs)); e = 1e-3
        def look(U, V): P = f(U, V); a = f(np.minimum(U + e, 1), V) - f(np.maximum(U - e, 0), V); b = f(U, np.minimum(V + e, 1)) - f(U, np.maximum(V - e, 0)); a = a / (np.minimum(U + e, 1) - np.maximum(U - e, 0))[..., None]; b = b / (np.minimum(V + e, 1) - np.maximum(V - e, 0))[..., None]; n = np.cross(a, b) * out; return P, n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12), np.linalg.norm(a, axis=-1), np.linalg.norm(b, axis=-1)
        g = np.linspace(0, 1, 33); U, V = np.meshgrid(g, g); _, _, a, b = look(U, V); w, t = (max(8, int(round(q.mean() * px))) for q in (a, b)); x, y = s.room(w, t); U, V = np.meshgrid((np.arange(w) + .5) / w, (np.arange(t) + .5) / t); P, N, a, b = look(U, V)
        if h is not None:
            H = h(U, V, P); gx = np.gradient(H, axis=1) * w / np.maximum(a, .02); gy = np.gradient(H, axis=0) * t / np.maximum(b, .02); s.S[y:y + t, x:x + w] = np.stack([gx, gy], -1); c = blur(np.pad(H, 12, 'edge'), 5)[12:-12, 12:-12] - H; s.A[y:y + t, x:x + w] = np.clip(1 - 70 * np.maximum(c, 0), .45, 1)
        s.used[y:y + t, x:x + w] = True; k = 7; Y, X = np.arange(k // 2, t, k), np.arange(k // 2, w, k); s.todo.append((x, y, w, t, P[Y][:, X], N[Y][:, X], tone))
        U, V = (q.ravel() for q in np.meshgrid(us, vs)); P, N, _, _ = look(U, V); m = len(us); F = [t_ for j in range(len(vs) - 1) for i in range(m - 1) for q in [j * m + i] for t_ in ((q, q + 1, q + m + 1), (q, q + m + 1, q + m))]; c = col(U, V, P) if callable(col) else np.tile(col, (len(P), 1)); c = np.stack([np.broadcast_to(q, len(P)) for q in c], 1) if isinstance(c, tuple) else c
        o = make(P, N, np.zeros((len(P), 2)), F, kind, np.array([1., 1, 1])); q = uv(U, V, P); o.U = np.stack([np.broadcast_to(z, len(P)) for z in q], 1); o.C = np.concatenate([np.clip(c, 0, 1), np.stack([(s.at[0] + x + .5 + U * (w - 1)) / SHEET[0], (s.at[1] + y + .5 + V * (t - 1)) / SHEET[1]], 1)], 1); return face(o)
    def bake(s, bv, reach=.30, k=1.3):
        for x, y, w, h, P, N, tone in s.todo: a = shade(P.reshape(-1, 3), N.reshape(-1, 3), bv, reach).reshape(P.shape[:2]); s.A[y:y + h, x:x + w] *= np.clip(1 - (1 - resize(a, h, w)) * k, .06, 1) * tone
        for _ in range(5): # the edges run on into what is empty
            u = s.used; n = np.zeros(u.shape); S = np.zeros_like(s.S); A = np.zeros_like(s.A)
            for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = np.roll(u, d, (0, 1)); n += q; S += np.roll(s.S, d, (0, 1)) * q[..., None]; A += np.roll(s.A, d, (0, 1)) * q
            e = (n > 0) & ~u; s.S[e] = S[e] / n[e][:, None]; s.A[e] = A[e] / n[e]; s.used = u | e
        s.todo = []; print('baked', round(time.time() - T0, 1), 's', flush=True)
def mirror(s): return s.m(np.diag([-1., 1, 1, 1]))
def tree(l, floor=True): a = add(l); P, F = a.P.tolist(), a.F.tolist(); o = len(P); P += [(-9, 0, -9), (9, 0, -9), (9, 0, 9), (-9, 0, 9)] if floor else []; F += [(o, o + 1, o + 2), (o, o + 2, o + 3)] if floor else []; return BVHTree.FromPolygons(P, F)
OWN = [L[k] for k in ('cloth', 'card', 'print', 'lid', 'side', 'wool', 'seat', 'torn')] # these have the second picture
def dim(s, bv, reach=.25, k=1.3): # how light it is, for whatever has no picture of its own
    q = ~np.isin(s.K, OWN); key = np.concatenate([np.round(s.P[q] / .003), np.round(s.N[q] * 3)], 1).astype(np.int64); _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); a = shade(s.P[q][i], s.N[q][i], bv, reach); s.C[q, 3] = np.clip(1 - (1 - a[inv.reshape(-1)]) * k, .05, 1); return s
def solid(s, kind, col=0xffffff, worn=0.): # what the shop has made, in one of my materials
    o = s.copy(); o.K[:] = L[kind]; o.C[:, :3] = hexc(col) if isinstance(col, int) else col; o.C[:, 4] = worn(o.P) if callable(worn) else worn; return o
a_ = np.array; X, Y, Z = np.eye(3)
def cord(pts, r_=.0046, worn=.25, seed=0, sides=5, shut=False): # the cord sewn into a seam: the same cloth, turned on the skew
    p = [a_(q, float) for q in pts]; s = tube(p, r_, sides, 'felt', 0xffffff, 1, not shut); s.C[:, :3] = (.42, .39, .26); s.C[:, 4] = np.clip(worn + .3 * wob(s.P, 16, 1, seed), 0, 1); return s
def dome(p, n, k=.0052): # one nail
    s = lathe([(k, 0), (k * .86, k * .42), (k * .45, k * .70), (0, k * .78)], 6, 'brass', 0x9a7a40); y = a_(n, float); y /= np.linalg.norm(y); x = np.cross(y, (0, 1, .1)); x /= np.linalg.norm(x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, np.cross(x, y), p; s = solid(s, 'brass', 0x9a7a40, .4); return s.m(M)
def loft(rings, kind='veneer', col=0xffffff, worn=0., uv=1.): # closed rings of the same number of points, one after another, both ends shut
    P = a_(rings, float); n, m = P.shape[:2]; P = np.concatenate([P, P[:, :1]], 1); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P.mean(1), axis=0), axis=1))]); g = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[n // 2], axis=0), axis=1))]); U = np.stack(np.meshgrid(g, d), -1).reshape(-1, 2)[:, ::-1] * uv; F = [t for i in range(n - 1) for j in range(m) for k in [i * (m + 1) + j] for t in ((k, k + 1, k + m + 2), (k, k + m + 2, k + m + 1))]; Q = P.reshape(-1, 3)
    for i in (0, n - 1): c = len(Q); Q = np.concatenate([Q, P[i].mean(0, keepdims=True)]); U = np.concatenate([U, U[i * (m + 1):i * (m + 1) + 1]]); F += [(c, i * (m + 1) + j + 1, i * (m + 1) + j) if i == 0 else (c, i * (m + 1) + j, i * (m + 1) + j + 1) for j in range(m)]
    s = make(Q, np.zeros_like(Q), U, F, 'veneer', 0xffffff); a, b, c = (s.P[s.F[:, i]] for i in range(3)); s.F = s.F if (np.cross(b, c) * a).sum() > 0 else s.F[:, ::-1]; return solid(s.smooth(), kind, col, worn)
def oval(c, ax, ay, w, h, e=2.4, n=14): g = np.arange(n) / n * TAU; p = lambda k: np.sign(k) * np.abs(k) ** (2 / e); return a_(c) + np.outer(p(np.cos(g)) * w, ax) + np.outer(p(np.sin(g)) * h, ay)
def rimmed(w, h, m=10, e=8.): # the outline of a tube, once round against the clock from the lower right corner, its points where it bends
    s = np.sin(np.linspace(-1, 1, 801) * PI / 2); o = []
    for p in (np.stack([1 + 0 * s, s], 1), np.stack([-s, 1 + 0 * s], 1)): p = p * ((1 + np.abs(s) ** e) ** (-1 / e))[:, None] * (w / 2, h / 2); d = np.diff(p, axis=0); c = np.concatenate([[0, 0], np.cumsum(np.abs(np.diff(np.unwrap(np.arctan2(d[:, 1], d[:, 0])))))]); l = np.concatenate([[0], np.cumsum(np.linalg.norm(d, axis=1))]); c = c / c[-1] + .35 * l / l[-1]; t = np.linspace(0, c[-1], m, endpoint=False); o.append(np.stack([np.interp(t, c, p[:, i]) for i in (0, 1)], 1))
    return np.concatenate(o + [-q for q in o])
def band(rings, kind, col=0xffffff, worn=0., ref=None, sharp=False, shut=True, across=0.): # sheets between closed lines of the same number of points. ref: which way it looks, else away from its middle. sharp: an edge at every line
    P = a_(rings, float); P = np.concatenate([P, P[:, :1]], 1) if shut else P; n, m = P.shape[:2]; g = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[n // 2], axis=0), axis=1))]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))]) + across; o = []
    for lo, hi in ([(i, i + 2) for i in range(n - 1)] if sharp else [(0, n)]):
        q = P[lo:hi]; k = len(q); F = [t for i in range(k - 1) for j in range(m - 1) for a in [i * m + j] for t in ((a, a + 1, a + m + 1), (a, a + m + 1, a + m))]; s = make(q.reshape(-1, 3), np.zeros((k * m, 3)), np.stack([np.tile(g, k), np.repeat(d[lo:hi], m)], 1), F, 'dark', 0xffffff).smooth(); t = s.P - P.reshape(-1, 3).mean(0) if ref is None else a_(ref); s = s if (s.N * t).sum() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); o.append(face(s))
    return solid(add(o), kind, col, worn)
def plate(f, us, vs, kind, uv, col=0xffffff, worn=0., ref=(0, 0, 1)): # an even sheet, f(u, v)
    us, vs = (np.linspace(0, 1, q + 1) if np.isscalar(q) else np.asarray(q, float) for q in (us, vs)); U, V = (q.ravel() for q in np.meshgrid(us, vs)); P = f(U, V); m = len(us); F = [t for j in range(len(vs) - 1) for i in range(m - 1) for q in [j * m + i] for t in ((q, q + 1, q + m + 1), (q, q + m + 1, q + m))]
    s = make(P, np.zeros_like(P), np.zeros((len(P), 2)), F, 'dark', 0xffffff).smooth(); s = s if (s.N * a_(ref)).sum() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); q = uv(U, V, P); s.U = np.stack([np.broadcast_to(z, len(P)) for z in q], 1); return solid(face(s), kind, col, worn)
def crt(w, h, r, z=0., m=12, e=8., deep=.004, col=(1, 1, 0)): # a dead tube: thick glass, bulged, the same shape as src/sets.js makes for the two living ones
    g = np.linspace(-1, 1, m + 1); a, b = (q.ravel() for q in np.meshgrid(g, g)); t = np.maximum(np.maximum(np.abs(a), np.abs(b)), 1e-9); k = (1 + (np.minimum(np.abs(a), np.abs(b)) / t) ** e) ** (-1 / e); x, y = a * k * w / 2, b * k * h / 2; q = np.sqrt(r * r - x * x - y * y); F = [t_ for j in range(m) for i in range(m) for c in [j * (m + 1) + i] for t_ in ((c, c + 1, c + m + 2), (c, c + m + 2, c + m + 1))]
    s = make(np.stack([x, y, q - r + z], 1), np.stack([x, y, q], 1) / r, np.stack([x + .30, y + .30], 1), F, 'tube', 0xffffff); s.U = np.stack([x + .30, y + .30], 1); return solid(face(s), 'tube', col)
def keep(name, parts, region=None):
    d = {}
    for k, s in parts.items(): d |= {f'{k}/{q}': getattr(s, q) for q in 'PNUCKF'}; print(f'{k:10}{s.tris:7} triangles  {np.round(s.P.min(0), 3)} {np.round(s.P.max(0), 3)}')
    if region: d |= {'region/at': np.array(region.at), 'region/S': region.S.astype(np.float32), 'region/A': region.A.astype(np.float32)}
    np.savez(OUT + name + '.npz', **d); print(name, sum(s.tris for s in parts.values()), 'triangles', round(time.time() - T0, 1), 's', flush=True)
