# The workshop: small solids with bevels, surfaces and tints, in the game's own metres (x east, y up, z south). numpy only.
import numpy as np, math, json, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/out/'
ATLAS = json.load(open(OUT + 'atlas.json')); L = ATLAS['layers']; SIGN = ATLAS['sign']; TAU = math.tau
rng = np.random.default_rng(11)
hexc = lambda h: np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255])
class Soup:
    def __init__(s, P=(), N=(), U=(), C=(), K=(), F=()):
        s.P = np.asarray(P, float).reshape(-1, 3); s.N = np.asarray(N, float).reshape(-1, 3); s.U = np.asarray(U, float).reshape(-1, 2); s.C = np.asarray(C, float).reshape(-1, 3); s.K = np.asarray(K, int).reshape(-1); s.F = np.asarray(F, int).reshape(-1, 3)
    def __add__(s, o): return add([s, o])
    @property
    def tris(s): return len(s.F)
    def copy(s): return Soup(s.P.copy(), s.N.copy(), s.U.copy(), s.C.copy(), s.K.copy(), s.F.copy())
    def m(s, M): # 4x4
        o = s.copy(); R = M[:3, :3]; o.P = s.P @ R.T + M[:3, 3]; n = s.N @ np.linalg.inv(R); o.N = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        if np.linalg.det(R) < 0: o.F = o.F[:, ::-1]
        return o
    def at(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1): return s.m(mat(x, y, z, ry, rx, rz, k))
    def tint(s, c): o = s.copy(); o.C = o.C * (hexc(c) if isinstance(c, int) else np.asarray(c)); return o
    def lay(s, n): o = s.copy(); o.K[:] = L[n]; return o
    def bend(s, f): # moves the points, and works the normals out again
        o = s.copy(); o.P = np.array(f(o.P.copy())); return o.smooth()
    def smooth(s, eps=1e-4):
        o = s.copy(); key = np.round(o.P / eps).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); a, b, c = (o.P[o.F[:, i]] for i in range(3)); n = np.cross(b - a, c - a); acc = np.zeros((inv.max() + 1, 3))
        for i in range(3): np.add.at(acc, inv[o.F[:, i]], n)
        v = acc[inv]; o.N = v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-12); return o
def add(l):
    l = [x for x in l if x is not None and len(x.P)]; off = np.cumsum([0] + [len(x.P) for x in l])
    return Soup(np.concatenate([x.P for x in l]), np.concatenate([x.N for x in l]), np.concatenate([x.U for x in l]), np.concatenate([x.C for x in l]), np.concatenate([x.K for x in l]), np.concatenate([x.F + o for x, o in zip(l, off)])) if l else Soup()
def mat(x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1):
    c, s = math.cos(ry), math.sin(ry); Y = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); c, s = math.cos(rx), math.sin(rx); X = np.array([[1, 0, 0], [0, c, -s], [0, s, c]]); c, s = math.cos(rz), math.sin(rz); Z = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    M = np.eye(4); M[:3, :3] = Y @ X @ Z @ np.diag(np.ones(3) * k); M[:3, 3] = (x, y, z); return M
def make(P, N, U, F, lay, col): n = len(P); U = np.asarray(U, float).reshape(-1, 2); U = U - np.floor(U.min(0) + 1e-6); c = hexc(col) if isinstance(col, int) else np.asarray(col, float); return Soup(P, N, U, np.tile(c, (n, 1)), np.full(n, L[lay]), F)

def box(w, h, d, lay='wood', col=0xffffff, b=.006, uv=1.0, step=.6):
    """A block round its middle, corners taken off, grain along its longest side."""
    s = np.array([w, h, d], float); ax = int(np.argmax(s)); order = [ax, (ax + 1) % 3, (ax + 2) % 3]; l, a, c = s[order] / 2; b = min(b, a * .45, c * .45, l * .45); n = max(1, int(round(2 * l / step))); ou, ov = rng.uniform(0, 1, 2); P = []; N = []; U = []; F = []
    prof = [(a, -c + b, 1, 0), (a, c - b, 1, 0), (a - b, c, 0, 1), (-a + b, c, 0, 1), (-a, c - b, -1, 0), (-a, -c + b, -1, 0), (-a + b, -c, 0, -1), (a - b, -c, 0, -1)]
    xs = np.linspace(-l + b, l - b, n + 1)
    for x in xs:
        run = 0
        for i, (p, q, u, v) in enumerate(prof): P.append((x, p, q)); N.append((0, u, v)); U.append((x, q if u else p + 2.3 * a))
    for i in range(n):
        for j in range(8): k = (j + 1) % 8; q = [i * 8 + j, i * 8 + k, (i + 1) * 8 + k, (i + 1) * 8 + j]; F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    for x, sg, base in ((-l, -1, 0), (l, 1, n * 8)):
        o = len(P); cap = [(a - b, -c + b), (a - b, c - b), (a - b, c - b), (-a + b, c - b), (-a + b, c - b), (-a + b, -c + b), (-a + b, -c + b), (a - b, -c + b)]; idx = [0, 1, 1, 2, 2, 3, 3, 0]
        for p, q in ((a - b, -c + b), (a - b, c - b), (-a + b, c - b), (-a + b, -c + b)): P.append((x, p, q)); N.append((sg, 0, 0)); U.append((p, q))
        T = [(base + j, base + (j + 1) % 8, o + idx[(j + 1) % 8], o + idx[j]) for j in range(8)]
        for q in T:
            for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                if len(set(t)) == 3: F.append(t if sg < 0 else t)
        F += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
    P = np.array(P); N = np.array(N, float); X = np.zeros_like(P); Y = np.zeros_like(N)
    for i, o in enumerate(order): X[:, o] = P[:, i]; Y[:, o] = N[:, i]
    return face(make(X, Y, np.array(U) * uv + (ou, ov), F, lay, col))
def face(s): # every triangle wound to agree with its normals
    a, b, c = (s.P[s.F[:, i]] for i in range(3)); n = np.cross(b - a, c - a); m = (s.N[s.F[:, 0]] + s.N[s.F[:, 1]] + s.N[s.F[:, 2]]); f = (n * m).sum(1) < 0; s.F[f] = s.F[f][:, ::-1]; ok = np.linalg.norm(n, axis=1) > 1e-12; s.F = s.F[ok]; return s
def lathe(prof, sides=20, lay='iron', col=0xffffff, uv=1.0, sharp=35, arc=TAU, swirl=0):
    """Turned round y from [(r, y), ...] listed bottom to top on the outside."""
    p = np.array(prof, float); d = np.diff(p, axis=0); nn = np.stack([d[:, 1], -d[:, 0]], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); rows = []; v = 0; ou = rng.uniform()
    for i in range(len(d)):
        for e, k in ((0, i), (1, i + 1)):
            o = i - 1 if e == 0 else i + 1; n = nn[i]
            if 0 <= o < len(d) and nn[i] @ nn[o] > math.cos(math.radians(sharp)): n = nn[i] + nn[o]; n = n / np.linalg.norm(n)
            rows.append((*p[k], *n, v + (np.linalg.norm(d[i]) if e else 0)))
        v += np.linalg.norm(d[i])
    rm = max(p[:, 0].max(), 1e-3); reps = max(1, round(TAU * rm * uv)) if uv else 1; P = []; N = []; U = []; F = []; m = sides + 1
    for r, y, nr, ny, vv in rows:
        for s in range(m): g = s / sides * arc; c, q = math.cos(g), math.sin(g); P.append((r * c, y, r * q)); N.append((nr * c, ny, nr * q)); U.append((s / sides * reps * arc / TAU + ou, -vv * uv))
    for i in range(0, len(rows), 2):
        for s in range(sides): a = i * m + s; F += [(a, a + 1, a + m + 1), (a, a + m + 1, a + m)]
    return face(make(P, N, U, F, lay, col))
def rod(r, h, sides=12, lay='iron', col=0xffffff, b=.004, uv=1.0, seg=1): # standing on y = 0
    b = min(b, r * .4, h * .4); mid = [(r, y) for y in np.linspace(b, h - b, seg + 1)]; return lathe([(0, 0), (r - b, 0), *mid, (r - b, h), (0, h)], sides, lay, col, uv, 50 if b > .002 else 35)
def ring(R, r, sides=24, sec=8, lay='iron', col=0xffffff, uv=1.0, sx=1): # lies in the xz plane
    P = []; N = []; U = []; F = []
    for i in range(sides + 1):
        g = i / sides * TAU
        for j in range(sec + 1): h = j / sec * TAU; q = R + math.cos(h) * r * sx; P.append((q * math.cos(g), math.sin(h) * r, q * math.sin(g))); N.append((math.cos(h) * math.cos(g), math.sin(h), math.cos(h) * math.sin(g))); U.append((g * R * uv, h * r * uv))
    for i in range(sides):
        for j in range(sec): a = i * (sec + 1) + j; c = a + sec + 1; F += [(a, a + 1, c + 1), (a, c + 1, c)]
    return face(make(P, N, U, F, lay, col))
def curve(pts, n): # Catmull-Rom
    P = [np.array(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []; seg = len(P) - 3
    for i in range(n):
        u = i / (n - 1) * seg; k = min(int(u), seg - 1); t = u - k; a, b, c, d = P[k:k + 4]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def tube(pts, r, sides=8, lay='iron', col=0xffffff, uv=1.0, caps=True, flat=1.0, up=(0, 1, 0), vfit=None):
    """Along points. r: a number or one per point. flat: how thick it is the other way."""
    pts = [np.array(p, float) for p in pts]; n = len(pts); r = [r] * n if np.isscalar(r) else r; P = []; N = []; U = []; F = []; dist = 0; t0 = pts[1] - pts[0]; t0 /= np.linalg.norm(t0); ref = np.array(up, float); ref = ref if abs(t0 @ ref) < .95 else np.array([1., 0, 0]); a = np.cross(t0, ref); a /= np.linalg.norm(a)
    for i, p in enumerate(pts):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t); a = a - t * (a @ t); a /= np.linalg.norm(a); b = np.cross(t, a)
        if i: dist += np.linalg.norm(p - pts[i - 1])
        for s in range(sides + 1): g = s / sides * TAU; c, q = math.cos(g), math.sin(g); P.append(p + a * c * r[i] + b * q * r[i] * flat); w = a * c * flat + b * q; N.append(w / np.linalg.norm(w)); U.append((dist * uv, s / sides * (vfit or max(.12, TAU * r[0] * uv))))
    m = sides + 1
    for i in range(n - 1):
        for s in range(sides): k = i * m + s; F += [(k, k + 1, k + m + 1), (k, k + m + 1, k + m)]
    if caps:
        for i, sg in ((0, -1), (n - 1, 1)):
            t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t = t / np.linalg.norm(t) * sg; o = len(P)
            for s in range(sides): P.append(P[i * m + s]); N.append(t); U.append(U[i * m + s])
            F += [(o, o + s, o + s + 1) for s in range(1, sides - 1)]
    return face(make(P, N, U, F, lay, col))
def rope(pts, r=.012, sides=6, lay='cord', col=0xffffff): return tube(pts, r, sides, lay, col, uv=6, vfit=.34)
def slab(poly, t, lay='iron', col=0xffffff, b=.003, uv=1.0, holes=()):
    """A flat shape cut from plate: poly in x, y, thickness t along z round 0."""
    from mathutils.geometry import tessellate_polygon
    from mathutils import Vector
    loops = [np.array(poly, float)] + [np.array(h, float) for h in holes]; P = []; N = []; U = []; F = []
    area = lambda q: .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]); loops = [q if (area(q) > 0) == (i == 0) else q[::-1] for i, q in enumerate(loops)]
    ins = []
    for q in loops:
        e = np.roll(q, -1, 0) - q; e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-9); n1 = np.stack([e[:, 1], -e[:, 0]], 1); n0 = np.roll(n1, 1, 0); m = n0 + n1; m /= np.maximum((m * n1).sum(1, keepdims=True), .3); ins.append(q - m * b)
        o = len(P); k = len(q)
        for i in range(k):
            j = (i + 1) % k; o = len(P)
            for z, pt in ((-t / 2 + b, q), (t / 2 - b, q)):
                for g in (i, j): P.append((*pt[g], z)); N.append((*n1[i], 0)); U.append((np.linalg.norm(q[g] - q[i]) + i * .1, z))
            F += [(o, o + 1, o + 3), (o, o + 3, o + 2)]
            for z, sg, base in ((-t / 2, -1, 0), (t / 2, 1, 2)):
                w = len(P); P += [(*ins[-1][i], z), (*ins[-1][j], z)]; N += [(0, 0, sg)] * 2; U += [tuple(ins[-1][i]), tuple(ins[-1][j])]; F += [(o + base, o + base + 1, w + 1), (o + base, w + 1, w)]
    flat = np.concatenate(ins); tri = tessellate_polygon([[Vector((*p, 0)) for p in q] for q in ins])
    for z, sg in ((-t / 2, -1), (t / 2, 1)):
        o = len(P); P += [(*p, z) for p in flat]; N += [(0, 0, sg)] * len(flat); U += [tuple(p) for p in flat]; F += [(o + a, o + b_, o + c) for a, b_, c in tri]
    return face(make(P, N, np.array(U) * uv, F, lay, col))
def round_poly(w, h, r, n=4): return [(sx * (w / 2 - r) + math.cos(a) * r, sy * (h / 2 - r) + math.sin(a) * r) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, n + 1))]
def disc(r, n=24, x=0, y=0): return [(x + math.cos(i / n * TAU) * r, y + math.sin(i / n * TAU) * r) for i in range(n)]
def gear(r, teeth, t, lay='iron', col=0xffffff, hub=.25, spokes=0):
    p = []; d = TAU * r / teeth * .5
    for i in range(teeth):
        for f, q in ((-.30, r - d * .6), (-.14, r + d * .6), (.14, r + d * .6), (.30, r - d * .6)): a = (i + f) / teeth * TAU; p.append((math.cos(a) * q, math.sin(a) * q))
    holes = []
    if spokes:
        for i in range(spokes): a0, a1 = (i + .14) / spokes * TAU, (i + .86) / spokes * TAU; holes.append([(math.cos(a) * r * .78, math.sin(a) * r * .78) for a in np.linspace(a0, a1, 5)] + [(math.cos(a) * r * .32, math.sin(a) * r * .32) for a in np.linspace(a1 - .08, a0 + .08, 3)])
    return slab(p, t, lay, col, .002, 1, holes) + rod(r * hub, t * 1.9, 12, lay, col).at(rx=math.pi / 2, z=-t * .95)
def pulley(R, w, spokes=5, lay='iron', col=0xffffff, rim=.02, sides=28, belt=True): # axis z
    o = [lathe([(R - rim, -w / 2), (R - .003, -w / 2), (R, -w / 2 + .004), (R * 1.012, 0), (R, w / 2 - .004), (R - .003, w / 2), (R - rim, w / 2), (R - rim, -w / 2)], sides, lay, col, 1).at(rx=math.pi / 2), rod(R * .16 + .012, w * 1.15, 12, lay, col).at(rx=math.pi / 2, z=-w * .575)]
    for i in range(spokes): a = i / spokes * TAU; o.append(tube([(math.cos(a) * R * .12, math.sin(a) * R * .12, 0), (math.cos(a + .10) * R * .55, math.sin(a + .10) * R * .55, 0), (math.cos(a) * (R - rim * .5), math.sin(a) * (R - rim * .5), 0)], [R * .055 + .008, R * .04 + .006, R * .05 + .007], 6, lay, col, 1, False, .6))
    return add(o)
def belt(a, ra, b, rb, w, z=0, cross=False, sag=0, n=10):
    """A flat belt round two wheels whose axes run along z: a, b = (x, y). It runs along v, so the game can move it."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; D = np.linalg.norm(d); th = math.atan2(d[1], d[0]); ph = math.acos(max(-1, min(1, (ra + rb if cross else ra - rb) / D))); pts = []
    s = 1 if not cross else -1
    for g in np.linspace(th + ph, th + TAU - ph, n): pts.append(a + ra * np.array([math.cos(g), math.sin(g)]))
    g0, g1 = (th - ph, th + ph) if not cross else (th + math.pi - ph + TAU, th + math.pi + ph)
    arc_b = [b + rb * np.array([math.cos(g), math.sin(g)]) for g in np.linspace(g0, g1, n)]
    def line(p, q): return [p + (q - p) * t + np.array([0, -sag * 4 * t * (1 - t)]) for t in np.linspace(0, 1, 9)[1:-1]]
    pts = pts + line(pts[-1], arc_b[0]) + arc_b + line(arc_b[-1], pts[0]) + [pts[0]]; P = []; N = []; U = []; F = []; v = 0; c = np.mean(pts, 0)
    for i, p in enumerate(pts):
        t = pts[(i + 1) % (len(pts) - 1)] - pts[i - 1 if i else -2]; t = t / np.linalg.norm(t); nn = np.array([t[1], -t[0]])
        if i: v += np.linalg.norm(p - pts[i - 1])
        for k in (-1, 1): P.append((*p, z + k * w / 2)); N.append((*nn, 0)); U.append((.5 + k * .5, v))
    tot = max(1, round(v / .8)); U = [(u, x / v * tot) for u, x in U]
    for i in range(len(pts) - 1): k = i * 2; F += [(k, k + 1, k + 3), (k, k + 3, k + 2)]
    return face(make(P, N, U, F, 'belt', 0xffffff))
def sign(name, w, h, col=0xffffff, bend=0): # a printed thing facing +z
    x0, y0, x1, y1 = SIGN[name]; lay = 'signs2' if x0 >= 512 else 'signs'; x0 %= 512; x1 = (x1 - 1) % 512 + 1; e = 1.5; u0, v0, u1, v1 = (x0 + e) / 512, (y0 + e) / 512, (x1 - e) / 512, (y1 - e) / 512; n = 6 if bend else 1; P = []; U = []; F = []
    for j in range(n + 1):
        for i in range(n + 1): s, t = i / n, j / n; P.append(((s - .5) * w, (.5 - t) * h, bend * (abs(s - .5) * 2) ** 2 * (1 if t > .3 else .4))); U.append((u0 + (u1 - u0) * s, v0 + (v1 - v0) * t))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; F += [(a, a + n + 1, a + n + 2), (a, a + n + 2, a + 1)]
    return make(P, np.tile((0., 0, 1), (len(P), 1)), U, F, lay, col).smooth()
def grid(f, nu, nv, lay, col=0xffffff, uv=1.0, size=(1, 1), close=False): # a sheet from a function of u, v in 0..1
    P = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; U = [(i / nu * size[0] * uv, j / nv * size[1] * uv) for j in range(nv + 1) for i in range(nu + 1)]; F = []
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; b = a + nu + 1; F += [(a, a + 1, b + 1), (a, b + 1, b)]
    return make(P, np.zeros((len(P), 3)), np.array(U) + rng.uniform(0, 1, 2), F, lay, col).smooth()
_w = rng.uniform(-1, 1, (24, 3)); _p = rng.uniform(0, TAU, 24)
def wob(P, f=3.0, k=.01, seed=0): # soft unevenness, a sum of waves
    P = np.asarray(P, float); out = np.zeros(P.shape[0]); r = np.random.default_rng(seed); w = r.normal(0, 1, (9, 3)); p = r.uniform(0, TAU, 9)
    for i in range(9): out += np.sin(P @ w[i] * f * (1 + i * .25) + p[i]) / (1 + i * .3)
    return out * k * .4
def lump(w, h, d, lay, col=0xffffff, r=.3, n=10, seed=0, k=.02, f=5, uv=1.0, sag=0):
    """A soft block: sacks, folded cloth, bales. r = how round the corners are."""
    o = []; s = np.array([w, h, d]) / 2; ns = [max(3, int(round(n * x / max(w, h, d)))) for x in (w, h, d)]
    for ax in range(3):
        a, b = (ax + 1) % 3, (ax + 2) % 3
        for sg in (-1, 1):
            na, nb = ns[a], ns[b]; P = np.zeros(((na + 1) * (nb + 1), 3)); U = []; F = []
            for j in range(nb + 1):
                for i in range(na + 1): q = j * (na + 1) + i; P[q, ax] = sg; P[q, a] = i / na * 2 - 1; P[q, b] = j / nb * 2 - 1; U.append((P[q, a] * s[a] * uv, P[q, b] * s[b] * uv))
            for j in range(nb):
                for i in range(na): q = j * (na + 1) + i; F += [(q, q + 1, q + na + 2), (q, q + na + 2, q + na + 1)]
            sph = P / np.linalg.norm(P, axis=1, keepdims=True) * 1.15; Q = (P * (1 - r) + sph * r) * s; N = np.zeros_like(P); N[:, ax] = sg; o.append(face(make(Q, N, np.array(U) + rng.uniform(0, 1, 2), F, lay, col)))
    g = add(o); n0 = g.smooth(); g.P = g.P + n0.N * wob(g.P, f, k, seed)[:, None]
    if sag: g.P[:, 1] -= sag * (np.abs(g.P[:, 0]) / s[0]) ** 2
    return g.smooth()
def bolts(pts, r=.012, h=.008, lay='iron', col=0x8a8078, axis=(0, 0, 1), sides=6):
    b = lathe([(r, 0), (r, h * .7), (r * .7, h), (0, h)], sides, lay, col); ax = np.array(axis, float); R = np.eye(4); y = ax / np.linalg.norm(ax); x = np.cross(y, (0, 0, 1) if abs(y[2]) < .9 else (1, 0, 0)); x /= np.linalg.norm(x); R[:3, 0] = x; R[:3, 1] = y; R[:3, 2] = np.cross(x, y); b = b.m(R); return add([b.at(*p) for p in pts])
