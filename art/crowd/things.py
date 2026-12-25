"""Everything they have on them that is not sewn: hats, shoes, sashes, hair, and what each holds. Every part stands in the axes of the pose, one set of points per pose, and hangs on one bone or on several."""
from dress import *
BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', 'uarm_l', 'uarm_r', 'larm_l', 'larm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'hem_f', 'hem_l', 'hem_b', 'hem_r', 'tail', 'prop', 'hat']; BI = {b: i for i, b in enumerate(BONES)}
hands = lambda W: W[:, [BI['hand_l'], BI['hand_r']]].sum(1) > .5
def few(k):
    """MakeHuman's bones -> ours"""
    k = k.replace('roll_', ''); s = k[-2:]
    if k.startswith(('spine_01', 'spine_02')): return 'spine'
    if k.startswith(('spine_03', 'clavicle')): return 'chest'
    return {'neck_01': 'neck', 'head': 'head', 'pelvis': 'pelvis'}.get(k) or {'upperarm': 'uarm', 'lowerarm': 'larm', 'hand': 'hand', 'thigh': 'thigh', 'calf': 'calf', 'foot': 'foot', 'ball': 'foot'}.get(k[:-2], 'hand') + s
def to_few(h, M=None):
    M = h['M'] if M is None else M; o = np.zeros((len(M), len(BONES)))
    for i, k in enumerate(h['names']):
        if k.startswith('half_'): j = k[5:]; o[:, BI[few(j)]] += M[:, i] / 2; o[:, BI[few(UP[j])]] += M[:, i] / 2
        else: o[:, BI[few(k)]] += M[:, i]
    return o
class Part:
    def __init__(o, name, F, uv, X_, on, kind='cloth', paint=None, dens=1., tint=(1, 1, 1)): o.name, o.F, o.uv, o.X, o.kind, o.paint, o.dens, o.tint = name, np.asarray(F, int), np.asarray(uv, float), {k: np.asarray(v, float) for k, v in X_.items()}, kind, paint or name, dens, np.tile(tint, (len(uv), 1)) if np.ndim(tint) < 2 else tint; o.W = np.eye(len(BONES))[np.full(len(uv), BI[on])] if isinstance(on, str) else on; assert all(len(v) == len(o.uv) for v in o.X.values()) and o.F.max() < len(o.uv), name
def join(*g):
    """[(points, triangles, uv)] -> one"""
    n, V_, F_, U_ = 0, [], [], []
    for v, f, u in g: V_.append(v); F_.append(np.asarray(f) + n); U_.append(u); n += len(v)
    return np.concatenate(V_), np.concatenate(F_), np.concatenate(U_)
def grid(P, uv, flip=False):
    """(a, b, 3) points -> triangles, b going right and a going up as one sees it"""
    a, b = P.shape[:2]; i = np.arange(a * b).reshape(a, b); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); q = q[:, ::-1] if flip else q; return P.reshape(-1, 3), fast.tris(q), np.asarray(uv, float).reshape(-1, 2)
def lathe(prof, n=20, polar=False, warp=None, u0=0.):
    """Turned round y. prof [(radius, height)] from below upwards on the outside. polar: the picture lies on it like a cloth on a hat"""
    p = np.array(prof, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; a = np.linspace(0, 2 * np.pi, n + 1); P = np.stack([np.sin(a)[None] * p[:, :1], np.repeat(p[:, 1:], n + 1, 1), np.cos(a)[None] * p[:, :1]], -1)
    if warp is not None: P = warp(P, a)
    r = max(p[:, 0].mean(), .01); uv = np.stack([np.sin(a)[None] * (s[-1] - s)[:, None], -np.cos(a)[None] * (s[-1] - s)[:, None]], -1) if polar else np.stack([np.repeat(a[None] * r + u0, len(p), 0), np.repeat(s[:, None], n + 1, 1)], -1); return grid(P, uv)
def tube(path, r, n=8, up=(0, 1, 0), flat=1., u0=0., caps=True):
    path = np.array(path, float); m = len(path); r = np.broadcast_to(r, m).astype(float); d = unit(np.gradient(path, axis=0)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; e = unit(np.cross(d[0], up) if np.linalg.norm(np.cross(d[0], up)) > .1 else np.cross(d[0], (1, 0, 0))); E = []
    for i in range(m): e = unit(e - d[i] * (e @ d[i])); E.append(e)
    E = np.array(E); N_ = np.cross(d, E); a = np.linspace(0, 2 * np.pi, n + 1); P = path[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * E[:, None] + flat * np.sin(a)[None, :, None] * N_[:, None]); uv = np.stack([np.repeat(a[None] * r.max() + u0, m, 0), np.repeat(s[:, None], n + 1, 1)], -1); g = grid(P, uv, True)
    if not caps: return g
    k = [(np.concatenate([P[i, :-1], path[i][None]]), np.array([[j, (j + 1) % n, n] if q else [(j + 1) % n, j, n] for j in range(n)]), np.concatenate([np.stack([np.cos(a[:-1]), np.sin(a[:-1])], 1) * r.max() * .9, [[0, 0]]]) + [u0 + r.max(), r.max()]) for i, q in ((0, 0), (m - 1, 1))]; return join(g, *k)
def belt(p, at, n, wide, lift=.004, K=40, rows=3, reach=.016, start=None, part=None, fold=0., seed=1):
    """A band laid round the points p, in the plane through `at` across n: taut, over hollows. part (a0, a1): only so much of the way round, in turns from `start`"""
    n = unit(V(*n)); e1 = V(*(start or (0, 0, 1))); e1 = unit(e1 - n * (e1 @ n)); e2 = np.cross(n, e1); P = []; r = np.random.default_rng(seed); th = np.linspace(*((0, 1) if part is None else part), K + 1) * 2 * np.pi
    for j, t in enumerate(np.linspace(-wide / 2, wide / 2, rows)):
        o = V(*at) + n * t; d = (p - o) @ n; q = p[abs(d) < reach]; q = np.stack([(q - o) @ e1, (q - o) @ e2], 1); c = q[ConvexHull(q).vertices]; m = c.mean(0); a = np.unwrap(np.arctan2(*(c - m).T[::-1])); k = np.argsort(a % (2 * np.pi)); a, l = (a % (2 * np.pi))[k], np.linalg.norm(c - m, axis=1)[k]
        nxt = np.roll(np.arange(len(a)), -1); R_ = np.empty(K + 1) # where the ray cuts the hull
        for i, x in enumerate(th % (2 * np.pi)): h = np.searchsorted(a, x) % len(a); g = h - 1; A_, B_ = l[g] * V(np.cos(a[g]), np.sin(a[g])), l[h] * V(np.cos(a[h]), np.sin(a[h])); D = V(np.cos(x), np.sin(x)); E = B_ - A_; dn = D[0] * -E[1] + D[1] * E[0]; R_[i] = (A_[0] * -E[1] + A_[1] * E[0]) / dn if abs(dn) > 1e-9 else l[g]
        w = lift + (fold * (.5 + .5 * np.sin(j * 2.4 + np.cumsum(r.normal(0, .35, K + 1)) + th * 2)) if fold else 0) - (.0015 if j in (0, rows - 1) else 0); P.append(o + (m[0] + np.cos(th) * (R_ + w))[:, None] * e1 + (m[1] + np.sin(th) * (R_ + w))[:, None] * e2)
    P = np.array(P); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[rows // 2], axis=0), axis=1))]; return grid(P, np.stack(np.meshgrid(s, np.linspace(-wide / 2, wide / 2, rows)), -1))
def frame_of(h, T, b): return T[b]
def put(g, R=np.eye(3), t=(0, 0, 0), s=1.): return g[0] @ (np.asarray(R).T * s) + np.asarray(t), g[1], g[2]
def basis(x=None, y=None, z=None):
    """The turn that takes the axes there; the first one given counts, the second is made square to it"""
    if y is not None and x is not None: y = unit(V(*y)); x = V(*x); x = unit(x - y * (x @ y)); return np.stack([x, y, np.cross(x, y)], 1)
    y = unit(V(*y)); z = V(*z); z = unit(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z], 1)
def grip(h, T, s):
    """The hollow of the hand: where, which way the fingers go, which way the palm looks, and across"""
    J, k = h['J'], 1 if s == 'l' else -1; w = J[f'hand_{s}']; m = J[f'middle_01_{s}'] - w; p = unit(np.cross(J[f'index_01_{s}'] - w, J[f'pinky_01_{s}'] - w)) * -k; R, t = T[f'hand_{s}']; return R @ (w + m * .98 + p * .030) + t, unit(R @ m), unit(R @ p), unit(np.cross(R @ m, R @ p))

# ---- on the head ----
def straw(brim=.26, high=.13, r=.092, curl=.02, droop=.0, seed=1, torn=0., dent=.012, flat=False):
    """A straw hat, its middle where the head comes in"""
    q = np.random.default_rng(seed); f = q.normal(0, 1, (4, 2)); wave = lambda a: sum(f[i, 0] * np.sin((i + 1) * a) + f[i, 1] * np.cos((i + 1) * a) for i in range(4)) * .0045
    top_ = [(r * .97, high * .55), (r * .90, high * .86), (r * .72, high)] if not flat else [(r * .99, high * .6), (r * .97, high * .93), (r * .90, high)]; prof = [(brim, 0), (brim * .985, .003), (brim * .82, 0), (brim * .62, -.002), (r + .022, 0), (r + .002, .008), *top_, (r * .35, high - dent * .7), (.0, high - dent)]
    bites = lambda a: np.max([deep * np.clip(1.5 - 1.5 * abs((a - at + np.pi) % (2 * np.pi) - np.pi) / half, 0, 1) for at, half, deep in ((.55, .20, .75), (2.5, .13, .5), (4.3, .26, .95), (5.5, .10, .4))], 0) + .055 * abs(np.sin(a * 17 + 2 * np.sin(a * 3))) * (1 + np.sin(a * 5)) # pieces are gone from the rim, and the rest of it frays
    def warp(P, a): rr = np.linalg.norm(P[..., [0, 2]], axis=-1); k = np.clip((rr - r) / (brim - r), 0, 1); P = P.copy(); P[..., 1] += k ** 2 * (curl * (np.abs(np.sin(a)) ** 2)[None] - droop * (np.abs(np.cos(a)) ** 2)[None] + wave(a)[None]); s = 1 - torn * k ** 5 * bites(a)[None]; P[..., 0] *= s; P[..., 2] *= s * 1.08; return P
    return lathe(prof, 72 if torn else 30, True, warp)
def scalp(h, line, thick, side=.0, seed=0, bun=None):
    """Hair as a cap: the skin of his head above the hairline, raised. line(p) > 0 where it grows. Its picture is spun round an axle through the ears, so that a lock is a line in it"""
    v = h['v']; F = fast.tris(h['F']); hd = h['M'][:, [h['ix'][k] for k in ('head', 'half_head', 'neck_01', 'half_neck_01')]].sum(1); J = h['J']; c = J['head'] + V(0, .095, .012); f = F[(hd[F].min(1) > .8)]; use = np.unique(f); b = np.full(len(v), -1); b[use] = np.arange(len(use)); f = b[f]; p = v[use]; g = np.array([line((x - c) / .1) for x in p]); keep = g[f].max(1) > 0; f = f[keep]; u2 = np.unique(f); b = np.full(len(p), -1); b[u2] = np.arange(len(u2)); f = b[f]; p, g = p[u2], g[u2]; N = qn(h['v'], h['F'])[use][u2]; N = unit(N * .5 + unit(p - c) * .5); r = np.random.default_rng(seed); ph = np.arctan2(p[:, 1] - c[1], p[:, 2] - c[2]); lm = np.arcsin(np.clip((p[:, 0] - c[0]) / np.linalg.norm(p - c, axis=1), -1, 1)); lock = np.sin(ph * 26 + 3 * np.sin(lm * 5)) * .5 + np.sin(ph * 57 + lm * 9) * .3; q = p + N * (thick * np.clip(g / .22, -.25, 1) * (1 + .22 * lock))[:, None]; uv = np.stack([ph * .1, lm * .1], 1)
    cut = np.ptp(ph[f], axis=1) > 3; ex = f[cut]; low = ex[ph[ex] < 0]; lu = np.unique(low); dup = {i: len(q) + k for k, i in enumerate(lu)}; ex = np.where(ph[ex] < 0, [[dup.get(i, i) for i in t] for t in ex], ex) if len(ex) else ex; f = np.concatenate([f[~cut], ex]); q = np.concatenate([q, q[lu]]); uv = np.concatenate([uv, uv[lu] + [2 * np.pi * .1, 0]]); return q, f, uv
def with_head(h, g, T): R, t = T['head']; return put(g, R, t)
def braid(path, r=.017, n=8, k=26, taper=.6):
    path = np.array(path, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; s = np.linspace(0, l[-1], k); p = np.stack([np.interp(s, l, path[:, i]) for i in range(3)], 1); p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4; w = r * (1 - (1 - taper) * s / l[-1]) * (.84 + .22 * np.abs(np.sin(s / .034 * np.pi))); return tube(p, w, n, flat=.72)

# ---- on the feet ----
def foot_of(h, s): f = [h['ix'][k + s] for k in ('foot_', 'ball_', 'half_foot_')]; b = np.array(h['group']['body']); q = b[(h['M'][b][:, f].sum(1) > .45) & (h['v'][b, 1] < .13)]; J = h['J']; d = unit((J['ball_' + s] - J['foot_' + s]) * [1, 0, 1]); return h['v'][q], d, np.cross(Y, d)
def shoe(h, s, boot=.0, point=.0, heel=.02):
    """A leather shoe round his foot, made from heel to toe"""
    v, d, x = foot_of(h, s); a, b = v @ d, v @ x; lo, hi = a.min() - .006, a.max() + .010 + point; R_, n = [], 14
    ts = np.r_[np.linspace(0, .84, 12), .90, .945, .98, 1.]
    for t in ts:
        z = lo + (hi - lo) * t; m = abs(a - np.clip(z, a.min() + .012, a.max() - .014)) < .016; q = b[m]; hw = np.ptp(q) / 2 + .005; cx = (q.max() + q.min()) / 2; ht = min(np.percentile(v[m, 1], 98) + .006, .070 + .03 * min(1, t * 2.4) + boot * 0); e = 1 - max(0, 1 - t / .10) ** 2 * .75 if t < .10 else max(.2, 1 - max(0, (t - .84) / .16) ** 2.4) ** .5; hw *= e; ht = max(.026, ht * (e if t > .5 else 1)); g = np.linspace(0, 2 * np.pi, n + 1) - np.pi / 2; c, w = np.cos(g), np.sin(g); R_.append(d * z + x[None] * (cx + hw * np.sign(c) * abs(c) ** .75)[:, None] + Y * (np.where(w > 0, .012 + (ht - .012) * abs(w) ** .8, .012 - .012 * abs(w) ** .3))[:, None])
    R_ = [np.tile(R_[0].mean(0), (n + 1, 1)) - d * .002, *R_, np.tile(R_[-1].mean(0), (n + 1, 1)) + d * .003]; P = np.array(R_); g1 = grid(P, np.stack(np.meshgrid(np.linspace(0, .24, n + 1), np.r_[0, .0169 + .236 * ts, .27]), -1), True); an = h['J']['foot_' + s]; leg = h['v'][np.array(h['group']['body'])]; leg = leg[(leg[:, 0] * (1 if s == 'l' else -1) > 0)]; r_ = []
    for y in np.linspace(.045, .105 + boot, 4): q = leg[abs(leg[:, 1] - y) < .014]; q = q[np.linalg.norm(q[:, [0, 2]] - an[[0, 2]], axis=1) < .11]; r_.append([q[:, 0].mean(), y, q[:, 2].mean(), np.ptp(q[:, 0]) / 2 + .003, np.ptp(q[:, 2]) / 2 + .003])
    g = np.linspace(0, 2 * np.pi, 15); r_ = np.array(r_); r_[0, 3:] *= [1., .7]; P2 = np.stack([r_[:, :1] + r_[:, 3:4] * np.sin(g), np.repeat(r_[:, 1:2], 15, 1), r_[:, 2:3] + r_[:, 4:5] * np.cos(g)], -1); return join(g1, grid(P2, np.stack(np.meshgrid(np.linspace(0, .24, 15), np.linspace(.28, .36, 4)), -1)))
def sandal(h, s):
    v, d, x = foot_of(h, s); a, b = v @ d, v @ x; n = 22; c = np.stack([a[v[:, 1] < .03], b[v[:, 1] < .03]], 1); c = c[ConvexHull(c).vertices]; m = c.mean(0); c = np.concatenate([c, c[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; o = np.stack([np.interp(np.linspace(0, l[-1], n + 1), l, c[:, i]) for i in (0, 1)], 1); o += unit(o - m) * .005; f = lambda y, q=1.: (d * (m[0] + (o[:, :1] - m[0]) * q) + x * (m[1] + (o[:, 1:] - m[1]) * q)) + Y * y; P = np.array([f(0), f(.011), f(.011, .5), f(.011, .02)]); sole = grid(P, np.stack([np.stack([o[:, 0], o[:, 1]], 1) * k + [0, w] for k, w in ((1.06, 0), (1, 0), (.5, 0), (.02, 0))]), False); at = lambda t: d * (a.min() + np.ptp(a) * t) + x * b.mean() + Y * .03
    return join(sole, belt(v, at(.70), d, .020, .0025, 20, 3, .012, start=(0, -1, 0)), belt(v, at(.52), d + V(0, .35, 0), .018, .0025, 20, 3, .012, start=(0, -1, 0)), belt(v, at(.22) + V(0, .035, 0), d * .55 + V(0, .9, 0), .016, .003, 20, 3, .012))
def shod(h, g, s, poses): # a shoe bends with the foot
    b = [h['ix'][k + s] for k in ('foot_', 'ball_', 'calf_', 'half_foot_')]; tri, w, dd = fast.near(h['v'], h['F'], g[0], .3); M = np.einsum('ij,ijk->ik', w, h['M'][fast.tris(h['F'])[tri]]); q = np.zeros_like(M); q[:, b] = M[:, b]; q[q.sum(1) < .2, b[0]] = 1; q /= q.sum(1, keepdims=True); return {k: skin(h, T, g[0], q) for k, T in poses.items()}, to_few(h, q)

# ---- in the hands ----
def lantern(s=1.12):
    """A barn lantern. It hangs from the top of its handle, at 0. -> tin, glass"""
    tin = join(lathe([(.0, -.300), (.052, -.300), (.058, -.296), (.060, -.264), (.052, -.253), (.030, -.247), (.030, -.240), (.044, -.238), (.044, -.230), (.0, -.230)], 16), lathe([(.030, -.139), (.043, -.139), (.044, -.131), (.031, -.121), (.027, -.106), (.037, -.103), (.030, -.093), (.0, -.089)], 16, u0=.3), *[tube([(k * .050, -.262, 0), (k * .066, -.243, 0), (k * .070, -.20, 0), (k * .068, -.145, 0), (k * .046, -.119, 0), (k * .026, -.113, 0)], .0052, 6, up=(0, 0, 1), u0=.62) for k in (1, -1)], tube([(np.cos(a) * .068, -.155 + np.sin(a) * .155, 0) for a in np.linspace(-.12, np.pi + .12, 15)], .0022, 5, up=(0, 0, 1), u0=.7, caps=False), *[tube([(np.sin(a) * .0545, -.186, np.cos(a) * .0545) for a in np.linspace(0, 2 * np.pi, 17)], .0016, 4, u0=.7, caps=False) for _ in (0,)])
    glass = lathe([(.034, -.231), (.045, -.210), (.0505, -.184), (.046, -.157), (.035, -.139)], 16); return put(tin, s=s), put(glass, s=s)
def guitar():
    """Its strings look to +z, its neck goes to +x, 0 is on the wood between bridge and hole. -> wood, strings"""
    x = np.linspace(-.20, .26, 23); hw = np.interp(x, [-.20, -.185, -.15, -.09, -.02, .05, .10, .16, .21, .245, .26], [.05, .105, .152, .172, .155, .117, .112, .127, .124, .085, .028]); o = np.concatenate([np.stack([x, -hw], 1), np.stack([x, hw], 1)[::-1]]); o = np.concatenate([o, o[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o, axis=0), axis=1))]; m = V(.02, 0); ring = lambda q, z: np.c_[m + (o - m) * q, np.full(len(o), z)]
    f = lambda qs, flip: grid(np.array([ring(q, z) for q, z in qs]), np.array([(m + (o - m) * q) * [1, -1 if flip else 1] + [.0 if not flip else .5, 0] for q, z in qs]), flip); face = f([(1, 0), (.9, .001), (.5, .003), (.01, .003)], False); back = f([(1, -.085), (.8, -.090), (.4, -.092), (.01, -.092)], True); rim = grid(np.array([ring(1, -.085), ring(1, 0)]), np.array([np.c_[l, np.full(len(l), .30)], np.c_[l, np.full(len(l), .38)]])); bx = lambda a, b, c: join(*[(np.array(q, float), [[0, 1, 2], [0, 2, 3]], np.array(w, float) + [.0, .46]) for q, w in (([(a[0], -a[1], a[2]), (b[0], -b[1], b[2]), (b[0], b[1], b[2]), (a[0], a[1], a[2])], [(a[0], -.02), (b[0], -.02), (b[0], .02), (a[0], .02)]), ([(a[0], a[1], a[2]), (b[0], b[1], b[2]), (b[0], b[1] * .7, b[2] - c), (a[0], a[1] * .7, a[2] - c)], [(a[0], .03), (b[0], .03), (b[0], .05), (a[0], .05)]), ([(a[0], -a[1] * .7, a[2] - c), (b[0], -b[1] * .7, b[2] - c), (b[0], -b[1], b[2]), (a[0], -a[1], a[2])], [(a[0], .03), (b[0], .03), (b[0], .05), (a[0], .05)]), ([(a[0], a[1] * .7, a[2] - c), (b[0], b[1] * .7, b[2] - c), (b[0], -b[1] * .7, b[2] - c), (a[0], -a[1] * .7, a[2] - c)], [(a[0], .06), (b[0], .06), (b[0], .09), (a[0], .09)]))])
    neck = bx((.16, .026, .007), (.545, .021, .007), .024); head = bx((.545, .030, .004), (.70, .036, -.022), .016); br = bx((-.085, .055, .012), (-.065, .055, .012), .010); st = join(*[(np.array([(-.075, y0 - .0009, .0135), (.55, y1 - .0009, .0105), (.55, y1 + .0009, .0105), (-.075, y0 + .0009, .0135)]), [[0, 1, 2], [0, 2, 3]], np.array([(0, .56), (.5, .56), (.5, .562), (0, .562)])) for y0, y1 in zip(np.linspace(-.026, .026, 6), np.linspace(-.016, .016, 6))]); peg = join(*[tube([(px, k * .032, -.010), (px, k * .052, -.012)], .005, 5, u0=.6) for px in (.585, .625, .665) for k in (1, -1)]); return join(face, back, rim, neck, head, br, peg), st
def basket(seed=3):
    """Hangs from its handle at 0. -> wicker, what is in it"""
    r = np.random.default_rng(seed); w = lathe([(.0, -.335), (.105, -.335), (.125, -.325), (.150, -.27), (.168, -.205), (.176, -.196), (.168, -.190), (.158, -.20), (.150, -.225)], 24); w = (w[0] * [1.12, 1, .84], w[1], w[2]); hd = tube([(np.cos(a) * .188, -.205 + np.sin(a) * .205, 0) for a in np.linspace(0, np.pi, 17)], .0095, 6, up=(0, 0, 1), u0=1.3, flat=.7, caps=False); fl = []
    def flower(k, m, up): # five round petals, 25 triangles
        t = -m / 5 + np.arange(5) * 2 * np.pi / 5; a = np.concatenate([np.stack([t - .34, t + .34, t + np.pi / 5], 1).ravel(), t, [0]]); z = np.concatenate([np.tile([1, 1, .60], 5), np.full(5, .36), [0]]); y = np.concatenate([np.tile([up, up, .010], 5), np.full(5, .017), [.009]]); o, n, i = np.arange(5) * 3, np.arange(5) * 3 + 2, np.arange(15, 20); i2 = np.roll(i, -1)
        return np.stack([np.cos(a) * z * k, y, np.sin(a) * z * k], 1), np.concatenate([np.stack(f, 1) for f in ((i, o + 1, o), (i, n, o + 1), (i, i2, n), (i2, np.roll(o, -1), n), (i * 0 + 20, i2, i))]), np.stack([np.cos(a) * z * .042 + .05 + .1 * m, np.sin(a) * z * .042 + .05], 1)
    for i in range(16): a, q = i * 2.4, .135 * np.sqrt((i + .5) / 16); c = V(np.cos(a) * q * 1.12, -.205 + .035 * (1 - (q / .135) ** 2) + r.uniform(0, .012), np.sin(a) * q * .84); fl.append(put(flower(r.uniform(.034, .046), i % 5, .004 + .008 * (i % 2)), basis(y=unit(V(np.cos(a) * q * 3, 1, np.sin(a) * q * 3)), z=(0, 0, 1)), c))
    a = np.linspace(0, 2 * np.pi, 13)[:-1]; b = np.arange(12); fl.append((np.r_[np.stack([np.cos(a) * .160, a * 0 - .214, np.sin(a) * .120], 1), [[0, -.186, 0]]], np.stack([b * 0 + 12, np.roll(b, -1), b], 1), np.r_[np.stack([np.cos(a) * .046 + .55, np.sin(a) * .046 + .05], 1), [[.55, .05]]])) # the leaves under them
    return join(w, hd), join(*fl)
def mug(): b = lathe([(.0, 0), (.030, 0), (.036, .006), (.040, .045), (.038, .088), (.0365, .090), (.034, .086), (.035, .03), (.0, .022)], 16); return join(b, tube([(np.sin(a) * .030 + .036, .046 + np.cos(a) * .028, 0) for a in np.linspace(.1, np.pi - .1, 8)], .0055, 6, up=(0, 0, 1), u0=.3))
def candle():
    """0 is in the fist. -> wax and paper, flame"""
    wax = join(lathe([(.0, -.075), (.011, -.075), (.011, .05), (.011, .08), (.011, .10), (.0095, .118), (.004, .113), (.0, .111)], 9), tube([(0, .111, 0), (.001, .121, 0), (.003, .127, 0)], .0012, 4, u0=.15), lathe([(.050, .062), (.048, .060), (.012, .038), (.011, .036)][::-1], 15, u0=.25, warp=lambda P, a: P * (1 + .05 * np.sin(a * 5))[None, :, None] ** [1, 0, 1])); return wax, lathe([(.0005, .118), (.0046, .124), (.0062, .132), (.0046, .146), (.0018, .160), (.0003, .168)], 8)
def pole(L_, straw_=.40):
    """From its foot at 0 upwards; the last .4 m is a bundle of straw the pinwheels are stuck in. -> wood, straw, places of the pinwheels: (where, which way they look)"""
    w = tube([(0, y, 0) for y in np.linspace(0, L_, 5)], .013, 8); b = lathe([(.0, L_ - straw_ - .03), (.035, L_ - straw_ - .02), (.058, L_ - straw_ + .04), (.050, L_ - straw_ * .62), (.060, L_ - straw_ * .4), (.050, L_ - .07), (.040, L_), (.0, L_ + .012)], 14, warp=lambda P, a: P * (1 + .06 * np.sin(a * 7))[None, :, None] ** [1, 0, 1]); at, st = [], []
    for i in range(11): a, y = i * 2.399, L_ - straw_ * .93 + straw_ * .9 * i / 11; d = unit(V(np.sin(a), .42, np.cos(a))); p0, p1 = V(0, y, 0) + d * .03, V(0, y, 0) + d * (.17 + .03 * (i % 3)); st.append(tube([p0, p1], .0030, 5, u0=.1)); at.append((p1 + d * .004, unit(V(np.sin(a), .10, np.cos(a)))))
    return join(w, *st), b, at
