# The bench of this lane: solids from art/props/shop.py with seven numbers at every corner (tint, how light it is there, how worn, where to look in the painted pictures), what they are made of, and the way out to out/ride.bin. Metres, y up, everything where it stands at the fair. Runs in Blender: art/b.sh ride/build.py
import sys, os; HERE_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE_, HERE_ + '/../props']; import shop
class Soup(shop.Soup): # C: red, green, blue, light, wear, picture x, picture y
    def __init__(s, P=(), N=(), U=(), C=(), K=(), F=()):
        C = shop.np.asarray(C, float); C = C.reshape(-1, C.shape[-1] if C.ndim > 1 else 7); C = C if C.shape[1] == 7 else shop.np.concatenate([C[:, :3], shop.np.tile((1., 0., 0., 0.), (len(C), 1))], 1); super().__init__(P, N, U, C[:, :3], K, F); s.C = C
    def tint(s, c): o = s.copy(); o.C[:, :3] *= real(c) if isinstance(c, int) else shop.np.asarray(c); return o
shop.Soup = Soup
from shop import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import time
OUT = HERE_ + '/out/'; PI = math.pi; H = PI / 2; T0 = time.time(); a_ = np.array; X, Y, Z = np.eye(3)
KIND = ['veneer', 'plank', 'paint', 'brass', 'black', 'leather', 'iron', 'cloth', 'canvas', 'mirror', 'dust', 'skin', 'beast', 'gloss', 'turned', 'web', 'rubber', 'powder', 'skirt']  # src/ride.js counts them the same way
L.clear(); L.update({k: i for i, k in enumerate(KIND)})
real = lambda h: (lambda c: np.where(c < .04, c / 12.92, ((c + .055) / 1.055) ** 2.4))(hexc(h)); soft = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
BRASS = 0xffffff # its colour is in the shader
def of(s, kind, col=None, wear=None, uv=None): # what it is made of
    o = s.copy(); o.K[:] = L[kind]
    if col is not None: o.C[:, :3] = real(col) if isinstance(col, int) else a_(col, float)
    if wear is not None: o.C[:, 4] = wear(o.P) if callable(wear) else wear
    if uv is not None: o.U = o.U * uv
    return o
def pic(s, f): o = s.copy(); o.C[:, 5:7] = f(o); return o # where to look in the painted pictures, 0..1, v down
def along(s, kind): return Soup(s.P, s.N, s.U[:, ::-1].copy(), s.C, s.K, s.F) if kind in ('veneer', 'plank', 'paint') else s # a block has its length to the right, the pictures of wood have their grain up
def wood(w, h, d, kind='veneer', col=0xffffff, b=.0025, uv=1 / .42, step=.6, wear=0.): return of(along(box(w, h, d, kind, 0xffffff, b, 1, step), kind), kind, col, wear, uv)
def turn(prof, sides=32, kind='turned', col=0xffffff, wear=0., sharp=35, knurl=0, uv=1.): # turned round z from [(r, z), ...], the outside on the right hand when z grows
    s = lathe(prof, sides, kind, 0xffffff, 1, sharp); r = max(p[0] for p in prof); s.U = np.stack([np.arctan2(s.P[:, 2], s.P[:, 0]) * r, s.U[:, 1]], 1) * uv; n = sides + 1; k = np.arange(len(s.P)) % n; s.U[:, 0] = k / sides * TAU * r * uv; s = of(s, kind, col, wear); s.C[:, 5] = knurl; return s.at(rx=H)
def stile(prof, half, kind='veneer', col=0xffffff, uv=1 / .42, n=10, wear=0., sides=(0, 1, 2, 3), wide=None): # a picture frame of four mitred bars, facing -z. prof: (how far in from the outer edge, z)
    o = []; p = a_(prof, float); d = np.diff(p, axis=0); nn = np.stack([d[:, 1], -d[:, 0]], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); run = np.concatenate([[0], np.cumsum(np.linalg.norm(d, axis=1))]); half = (half, half) if np.isscalar(half) else half
    for k in sides:
        a, across = (half[0], half[1]) if k % 2 == 0 else (half[1], half[0]); t = np.sin(np.linspace(-1, 1, n + 1) * H); P = []; N = []; U = []; F = []; ou, ov = rng.uniform(0, 3, 2)
        for i in range(len(d)):
            for e, q in ((0, i), (1, i + 1)):
                o_ = i - 1 if e == 0 else i + 1; m = nn[i]
                if 0 <= o_ < len(d) and nn[i] @ nn[o_] > .8: m = nn[i] + nn[o_]; m = m / np.linalg.norm(m)
                for x in t * (a - p[q, 0]): P.append((x, -across + p[q, 0], p[q, 1])); N.append((0, m[0], m[1])); U.append((run[q] + ov, x + ou))
            b = i * 2 * (n + 1)
            for j in range(n): F += [(b + j, b + j + 1, b + n + 2 + j), (b + j, b + n + 2 + j, b + n + 1 + j)]
        s = make(P, N, a_(U), F, kind, 0xffffff); s.N = a_(N); s = face(s); s.U = a_(U) * uv; o.append(of(s, kind, col, wear).at(rz=k * H))
    return add(o)
def screw(p, r=.0052, n=(0, 0, -1), turned=None, kind='brass'): # a slotted head
    s = of(lathe([(r, 0), (r * .92, r * .34), (0, r * .52)], 8, kind, 0xffffff, 1, 70), kind, 0xffffff, .5); a = rng.uniform(0, PI) if turned is None else turned; c, q = math.cos(a), math.sin(a); u, v, w = a_([c, 0, q]) * r * .86, a_([-q, 0, c]) * r * .11, a_([0, r * .56, 0]); P = a_([w - u - v, w + u - v, w + u + v, w - u + v]) - a_([[0, r * .30, 0]]) * 0; slot = of(face(make(P, np.tile((0., 1, 0), (4, 1)), P[:, [0, 2]], [(0, 1, 2), (0, 2, 3)], 'black', 0xffffff)), 'black', 0x060504, 0.)
    s = add([s, slot]); y = a_(n, float); y /= np.linalg.norm(y); x = np.cross(y, (0, 1, 0) if abs(y[1]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, np.cross(x, y), p; return s.m(M)
def beam(p, q, w, d, kind='veneer', col=0xffffff, b=.002, roll=0, uv=1 / .42, wear=0.): # a block from point to point
    p, q = a_(p, float), a_(q, float); v = q - p; l = np.linalg.norm(v); y = v / l; ref = Z if abs(y[2]) < .9 else X; x = np.cross(y, ref); x /= np.linalg.norm(x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, np.cross(x, y), (p + q) / 2; return wood(w, l, d, kind, col, b, uv, 9, wear).at(ry=roll).m(M)
def rings(R, kind, col=0xffffff, uv=1., wear=0., shut=True, smooth=True): # sheets between lines of the same number of points
    P = a_(R, float); P = np.concatenate([P, P[:, :1]], 1) if shut else P; n, m = P.shape[:2]; g = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[n // 2], axis=0), axis=1))]); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))]); F = [t for i in range(n - 1) for j in range(m - 1) for a in [i * m + j] for t in ((a, a + 1, a + m + 1), (a, a + m + 1, a + m))]
    s = make(P.reshape(-1, 3), np.zeros((n * m, 3)), np.stack([np.tile(g, n), np.repeat(d, m)], 1), F, kind, 0xffffff); s.U = np.stack([np.tile(g, n), np.repeat(d, m)], 1) * uv; return of(s.smooth(), kind, col, wear)
def outward(s, c): # every sheet looks away from c
    c = a_(c, float); s = s if ((s.P - c) * s.N).sum() > 0 else Soup(s.P, -s.N, s.U, s.C, s.K, s.F[:, ::-1]); return s
def ball(p, r, kind, col=0xffffff, n=10, wear=0., k=(1, 1, 1)): s = lathe([(math.sin(a) * r, -math.cos(a) * r) for a in np.linspace(0, PI, n // 2 + 2)], n, kind, 0xffffff, 1, 80); return of(s, kind, col, wear).m(np.diag([*k, 1.])).at(*p)
def flat(poly, t, kind, col=0xffffff, b=.0006, uv=1., holes=(), wear=0.): return of(slab(poly, t, kind, 0xffffff, b, 1, holes), kind, col, wear, uv)
def line(pts, r, kind, col=0xffffff, sides=6, uv=1., wear=0., caps=True): return of(along(tube(pts, r, sides, kind, 0xffffff, 1, caps), kind), kind, col, wear, uv)

# ---- darker where things meet, and out into the file
_d = np.random.default_rng(1).normal(size=(36, 3)); RAYS = _d / np.linalg.norm(_d, axis=1, keepdims=True)
def dark(s, near=None, reach=.12, k=1.3, floor=None): # how light it is at every corner
    a = add(near) if near else s; V_, F = a.P.tolist(), a.F.tolist()
    if floor is not None: o = len(V_); V_ += [(-60, floor, -60), (60, floor, -60), (60, floor, 60), (-60, floor, 60)]; F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    bv = BVHTree.FromPolygons(V_, F); keys = np.concatenate([np.round(s.P / .0006), np.round(s.N * 3)], 1).astype(np.int64); _, idx, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); out = np.zeros(len(idx)); eps = min(.0015, reach * .02)
    for n, i in enumerate(idx):
        p, m = s.P[i], s.N[i]; q = Vector(p + m * eps); d = RAYS + m * 1.02; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); hit = 0
        for v in d:
            h = bv.ray_cast(q, Vector(v), reach)[3]
            if h is not None: hit += 1 - h / reach
        out[n] = hit / len(RAYS)
    s = s.copy(); s.C[:, 3] *= (1 - np.clip(out * k, 0, .96))[inv.reshape(-1)]; return s
UV = 16; meta = {}; blob = bytearray()
def write(name, s, quiet=False):
    a, b, c = (s.P[s.F[:, i]] for i in range(3)); s.F = s.F[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11]; s.U = s.U - np.floor(s.U.min(0)) if s.U.min() < 0 or s.U.max() > UV else s.U
    if s.U.max() > UV: print('   uv out of reach', name, s.U.max(0)); s.U = np.clip(s.U, 0, UV)
    C = np.concatenate([np.sqrt(np.clip(s.C[:, :3] / 1.6, 0, 1)), np.clip(s.C[:, 3:], 0, 1)], 1)
    keys = np.concatenate([np.round(s.P * 2e4), np.round(s.N * 60), np.round(s.U * 4096), np.round(C[:, :5] * 90), np.round(C[:, 5:] * 4096), s.K[:, None]], 1).astype(np.int64); _, idx, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True); F = inv.reshape(-1)[s.F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; q = lambda a, t, k: np.round(np.clip(a, 0, 1) * k).astype(t)
    for x in (s.P[idx].astype('<f4'), s.N[idx].astype('<f4'), q(s.U[idx] / UV, '<u2', 65535), q(C[idx, 5:7], '<u2', 65535), q(C[idx, 3:5], '<u2', 65535), np.concatenate([q(C[idx, :3], 'u1', 255), s.K[idx][:, None].astype('u1')], 1), F.astype('<u4')): blob.extend(x.tobytes())
    meta[name] = {'v': len(idx), 'f': len(F), 'at': len(blob) - len(idx) * 40 - len(F) * 12}
    if not quiet: print(f'{name:9}{len(F):6} tris {len(idx):6} points  {np.round(s.P.min(0), 3)} {np.round(s.P.max(0), 3)}  {time.time() - T0:.1f} s', flush=True)
def close(file): open(OUT + file + '.bin', 'wb').write(blob); json.dump(meta, open(OUT + file + '.json', 'w')); print(file, sum(m['f'] for m in meta.values()), 'triangles', round(time.time() - T0, 1), 's')
