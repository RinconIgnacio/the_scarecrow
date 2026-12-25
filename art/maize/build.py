# Dry maize, dead on the stalk: three plants for three distances, two trodden stalks and a stump. Writes out/maize.bin and .json for pack.mjs. art/b.sh maize/build.py
# Grown out of ../parts/generators/maize.py: the same plan (stalk, leaves on two sides, cobs, tassel, roots). New: a leaf is a surface p(t, s), t along it and s across,
# and every level cuts the same surface, only coarser. That is why the three levels of a plant have one outline.
import heapq, json, os, sys, time
from math import cos, pi, radians, sin, tau
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from picture import AREA, PAD, SIZE, rib

OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; os.makedirs(OUT, exist_ok=True); t0 = time.time()
Y = np.array([0., 1, 0]); flat = lambda a: np.array([cos(a), 0, sin(a)]); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def step(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def uv(area, a, b, cell=0, cells=1):  # a across, b along, both 0..1, into the picture. v counts from the bottom, as three turns its pictures
    x0, x1, y0, y1 = AREA[area]; h = (y1 - y0) / cells; y0 = y0 + cell * h; a, b = np.broadcast_arrays(a, b)
    return np.stack([(x0 + PAD + np.clip(a, 0, 1) * (x1 - x0 - 2 * PAD)) / SIZE, (y0 + PAD + np.clip(b, 0, 1) * (h - 2 * PAD)) / SIZE], -1)

class Mesh:
    def __init__(s): s.P, s.N, s.U, s.L, s.F, s.n = [], [], [], [], [], 0
    def add(s, p, n, u, loose):
        p = np.atleast_2d(p); k = len(p); s.P.append(p); s.N.append(np.broadcast_to(n, (k, 3))); s.U.append(np.broadcast_to(u, (k, 2))); s.L.append(np.broadcast_to(loose, k)); s.n += k; return np.arange(s.n - k, s.n)
    def strip(s, a, ta, b, tb):  # triangles between two chains of points, each with its own steps
        i = j = 0
        while i < len(a) - 1 or j < len(b) - 1:
            if j == len(b) - 1 or (i < len(a) - 1 and ta[i + 1] + ta[i] <= tb[j + 1] + tb[j]): s.F.append((a[i], a[i + 1], b[j])); i += 1
            else: s.F.append((a[i], b[j + 1], b[j])); j += 1
    def done(s):  # welded, no empty triangles, every triangle turned to the side its corners look to
        P, N, U, L = (np.concatenate(x).astype(float) for x in (s.P, s.N, s.U, s.L)); F = np.array(s.F)
        key = np.concatenate([np.round(P * 2e4), np.round(N * 20), np.round(U * 4096), np.round(L * 60)[:, None]], 1).astype(np.int64); _, one, to = np.unique(key, axis=0, return_index=True, return_inverse=True); F = to.reshape(-1)[F]; P, N, U, L = P[one], norm(N[one]), U[one], L[one]
        n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); keep = np.linalg.norm(n, axis=1) > 2e-8; F, n = F[keep], n[keep]; back = (n * N[F].sum(1)).sum(1) < 0; F[back] = F[back][:, ::-1]
        used, G = np.unique(F, return_inverse=True); return P[used], N[used], U[used], L[used], G.reshape(-1, 3)

def best(line, most):  # line: points x 3, close together. Gives how far off it is with 2, 3, 4 ... of them, and which ones those are
    n = len(line); k = np.arange(n); run = lambda x: np.concatenate([np.zeros_like(x[:1]), np.cumsum(x, 0)]); S0, S1, S2 = run(line), run(line * k[:, None]), run((line ** 2).sum(1)); i, j = np.triu_indices(n, 1); m = j - i; p = line[i]; v = line[j] - p; A = S0[j + 1] - S0[i]; B = (S1[j + 1] - S1[i] - i[:, None] * A) / m[:, None]
    off = S2[j + 1] - S2[i] + (m + 1) * (p * p).sum(1) + (m + 1) * (2 * m + 1) / (6 * m) * (v * v).sum(1) - 2 * (p * A).sum(1) - 2 * (v * B).sum(1) + (p * v).sum(1) * (m + 1); cost = np.full((n, n), np.inf); cost[i, j] = np.maximum(off, 0) + 1e-9 * m ** 2
    d = cost[0].copy(); back = []; out = [d[-1]]
    for _ in range(min(most, n) - 2): c = d[:, None] + cost; back.append(c.argmin(0)); d = c.min(0); out.append(d[-1])
    def pick(k):
        o = [n - 1]
        for b in reversed(back[:k - 2]): o.append(b[o[-1]])
        return np.unique([0] + o)
    return out, pick

GRID = 161; WIDER = [1, 1.06, 1.2]  # straight pieces cut the corners off a bow: without this the field gets thinner where the levels change
class Leaf:
    """A blade from p, out along a. up: how steeply it starts, hang: how steeply it ends (degrees), over: where it goes over, (from, to): close together it breaks, far apart it is a bow. snaps: [(t, degrees)] broken ribs. roll: turns about itself. fold, curl: how far the halves stand up and roll in, at its foot, in the middle, at its tip. notch: [(side, t, depth)]. split: (side, t) the outer half of a half hangs by itself. ends: it is broken off there. hook: (t, degrees) the tip curls up from there on. crush: how crumpled it dried. near: it hangs before her face. ring: c -> where the foot of the blade sits on its sheath. floor: it lies on the ground. askew: degrees it is tilted by where it goes over"""
    def __init__(s, seed, p, a, length, half, up=60, hang=-80, over=(.1, .6), snaps=(), turn=0, roll=0, fold=(.6, .28, .4), curl=(.1, .35, 1.3), ruffle=.010, notch=(), split=None, ends=1, skin=0, flip=False, wrap=1., loose=1, area='leaf', wave=1., taper=None, hook=(.8, 0), crush=1., near=False, ring=None, floor=None, askew=0):
        r = s.r = np.random.default_rng(seed); n = 480; t = s.t = np.linspace(0, 1, n + 1); q = r.uniform(0, tau, 12); m = (t[1:] + t[:-1]) / 2
        wob = lambda x, k, amp: amp * sum(sin(q[k + i]) * np.sin(x * (3.1 + 4.7 * i) * tau / 2 + q[k + i + 3]) / (i + 1) ** .5 for i in range(3))
        el = radians(up) + (radians(hang) - radians(up)) * step(*over, m) + wob(m, 0, .16 * wave) * step(0, .3, m); az = a + radians(turn) * m ** 1.3 + wob(m, 6, .22 * wave) * m
        el = el + radians(hook[1]) * step(hook[0], 1, m) ** 1.5
        for at, by in snaps: el = el + radians(by) * step(at - .012, at + .012, m)
        y = p[1]
        for i in range(n):  # it came down to the ground: from there on it lies
            if y < .014 and el[i] < 0: el[i] = 0
            y += sin(el[i]) * length / n
        d = np.stack([np.cos(el) * np.cos(az), np.sin(el), np.cos(el) * np.sin(az)], -1); s.C = np.concatenate([[p], p + np.cumsum(d, 0) * length / n])
        full = lambda x: np.concatenate([x[:1], (x[1:] + x[:-1]) / 2, x[-1:]]); s.el, s.az = full(el), full(az); k = snaps[0][0] if snaps else 0; s.ro = radians(askew) * step(0, .05, t) + radians(roll) * step(k + .02, 1, t) + wob(t, 3, .3 * wave) * step(k + .02, k + .3, t)  # it twists only behind the break: paper folds over, it does not bend sideways
        b = np.abs(np.gradient(s.el, t)); b = np.convolve(np.pad(b, 7, 'edge'), np.ones(15) / 15, 'valid'); s.flat = np.max([b / (b + 9)] + [min(1, abs(by) / 80) * np.exp(-((t - at) * length / (1.35 * half)) ** 2) for at, by in snaps], 0)  # where it is broken over it lies flat, for about its own width to both sides
        s.length, s.half, s.fold, s.curl, s.ruffle, s.notch, s.split, s.ends, s.skin, s.flip, s.wrap, s.loose, s.area, s.taper, s.crush, s.near, s.ring, s.floor = length, half, fold, curl, ruffle, notch, split, ends, skin, flip, wrap, loose, area, taper, crush, near, ring, floor; s.plans = {}
        s.ph = r.uniform(0, tau, 12); s.fr = r.uniform(.8, 1.25, 4); s.jag = r.uniform(-1, 1, (2, 97)); s.wavy = r.uniform(.5, 1.6, 2); s.slant = r.uniform([-.6, -.55], [.6, .35]) if snaps else (0, 0); i = int(np.clip(k, .02, 1) * n); s.first = norm(s.C[i] - s.C[0]); s.ear = r.uniform(-.75, .1, 2)  # slant: the fold runs slanting and curved over the blade, not straight across. ear: how far each half is tucked in there
    def wide(s, t):
        if s.taper: return s.half * np.interp(t, *s.taper)
        return s.half * (.80 + .20 * np.sin(pi / 2 * np.clip(t / .30, 0, 1))) * np.maximum(0, 1 - np.clip((t - .25) / .75, 0, 1) ** 2.4) ** .85
    def edge(s, side, t):  # how much of the half is still there
        e = 1 + (.03 + .10 * t) * np.interp(t * 96, np.arange(97), s.jag[int(side > 0)])
        for sd, at, deep in s.notch:  # a strip is torn off along the fibres: in at once, then beside the edge for a while, then out
            if sd == side: e = e - deep * np.interp(t, [at - .016, at, at + .04 + .10 * deep, at + .08 + .22 * deep], [0, 1, .75, 0])
        return np.clip(e, .1, 1.12)
    def p(s, t, c, part=0):  # c: across, -1..1. part 1: the half that hangs by itself
        t, c = np.broadcast_arrays(np.asarray(t, float), np.asarray(c, float)); w = s.wide(t); late = w / s.length * (s.slant[0] * c + s.slant[1] * c * c) * step(0, .03, t); f = lambda x: np.interp(t - late, s.t, x); C = np.stack([f(s.C[:, i]) for i in range(3)], -1) + (late * s.length)[..., None] * s.first; el, az, ro, z = f(s.el), f(s.az), f(s.ro), f(s.flat)
        A = np.stack([np.cos(az), 0 * az, np.sin(az)], -1); Lr = np.stack([-np.sin(az), 0 * az, np.cos(az)], -1); N = -np.sin(el)[..., None] * A + np.cos(el)[..., None] * Y; L2 = Lr * np.cos(ro)[..., None] + N * np.sin(ro)[..., None]; N = N * np.cos(ro)[..., None] - Lr * np.sin(ro)[..., None]
        q = np.abs(c); side = np.sign(c); o = np.where(c > 0, 1, 0); rb = rib(t) if s.area == 'leaf' else 0 * t; k = np.maximum(q - rb, 0)
        near = np.exp(-t / .035) * s.wrap; m = t * s.length; fo = np.interp(t, [0, .4, 1], s.fold) + s.crush * (.20 * np.sin(m * 14 * s.fr[o] + s.ph[o]) + .14 * np.sin(m * 31 * s.fr[1 - o] + s.ph[o + 6])) * step(.05, .3, t) + near * .9; cu = np.interp(t, [0, .5, 1], s.curl) + s.crush * (.34 * np.sin(m * 11 * s.fr[o + 2] + s.ph[o + 2]) + .30 * np.sin(m * 26 * s.fr[3 - o] + s.ph[o + 8])) * step(0, .2, t) + near * 1.1
        fo, cu = fo * (1 - .7 * z), cu * (1 - .5 * z); cu = np.where(np.abs(cu) < 1e-3, 1e-3, cu); x = side * (np.minimum(q, rb) + (np.sin(fo + cu * k) - np.sin(fo)) / cu) * w; y = (np.cos(fo) - np.cos(fo + cu * k)) / cu * w
        g = t * s.length / (.105 * s.fr[o]) * tau + s.ph[o + 4]; g = g + 1.3 * np.sin(g * .41 + s.ph[o + 6]); wave = (np.sin(g) + .22 * np.sin(g * 1.83 + s.ph[o + 10])) * np.clip(.55 + .75 * np.sin(g * .27 + s.ph[o + 8]), .08, 1.2) * step(.03, .14, t) * step(1, .75, t); y = y + s.ruffle * s.wavy[o] * k ** 2 * wave; x = x * (1 - .07 * k * wave) * (1 - .24 * z); y = y + z * k ** 2 * w * s.ear[o]
        P = C + x[..., None] * L2 + y[..., None] * N
        if s.ring: k = (1 - step(0, .024, t * s.length))[..., None]; P = P * (1 - k) + s.ring(c) * k
        if s.split and part: z = np.maximum(0, t - s.split[1]) * s.length; P = P + (z ** 1.5)[..., None] * (side[..., None] * L2 * .55 + N * .35 * s.jag[0, 5] - Y * .5)
        if s.floor: P = P * [1, .5, 1]; P[..., 1] = np.maximum(P[..., 1], 0) + s.floor
        P[..., 1] = np.maximum(P[..., 1], .003); return P
    def n(s, t, c, part=0):
        t = np.asarray(t, float); c = np.asarray(c, float); a, b, h = np.clip(t - .008, 0, 1), np.clip(t + .008, 0, .985), .03; c0 = np.clip(c, -.95, .95); d = s.p(b, c0, part) - s.p(a, c0, part); e = s.p(np.clip(t, .004, .97), c0 + h, part) - s.p(np.clip(t, .004, .97), c0 - h, part); return norm(np.cross(e, d))
    def u(s, t, c):
        a = .5 + np.clip(c, -1, 1) * .5; return uv(s.area + (str(s.skin) if s.area == 'leaf' else ''), 1 - a if s.flip else a, t, *((s.skin, 2) if s.area == 'husk' else ()))
    def lines(s, level):
        """The lines along the leaf that it is cut into, from one edge to the other: [t, c, part, how many strips lie beside it, how far off it is with 2, 3, 4 ... points, which ones]. None: here it is torn open"""
        if level in s.plans: return s.plans[level]
        def line(c, part, beside):
            end = min(1, s.ends + (.035 * sin((c if c != 'l' and c != 'r' else [-1, 1][c == 'r']) * 9 + s.ph[0]) if s.ends < 1 else 0)); t = np.linspace(0, end, GRID); c = np.full(GRID, float(c)) if c not in ('l', 'r') else [-1, 1][c == 'r'] * s.edge([-1, 1][c == 'r'], t) * WIDER[level]
            return [t, c, part, beside, *best(s.p(t, c, part), 60)]
        half = lambda e, sd: [line(e, 1, 1), line(.5 * sd, 1, 1), None, line(.5 * sd, 0, 1)] if s.split and s.split[0] == sd and level < 2 else [line(e, 0, 1)] + ([line(.55 * sd, 0, 2)] if level == 0 else [])
        s.plans[level] = [*half('l', -1), line(0, 0, 2), *half('r', 1)[::-1]]; return s.plans[level]
    def cut(s, m, level, k=None):  # k: points for every line. Without it as many as a leaf this long is worth
        L = s.lines(level); was = None
        for i, l in enumerate(L):
            if l: t, c, part, beside, _, pick = l; j = pick(k[i] if k else max(4, round([18, 11, 6][level] * (.5 + .5 * min(1, s.length / .6)) * (1 if beside == 1 else .7)))); now = (m.add(s.p(t[j], c[j], part), s.n(t[j], c[j], part), s.u(t[j], c[j]), t[j] ** 1.25 * s.loose), t[j])
            else: now = None
            if was and now: m.strip(*was, *now)
            was = now

def tube(m, pts, radii, sides, area, loose=0., v=None, cell=0, cells=1, start=0., around=1., cap=None, slant=None):
    """A round thing through points. around: how often the picture goes round it"""
    pts = np.array(pts, float); n = len(pts); radii = np.broadcast_to(radii, n); T = norm(np.gradient(pts, axis=0)); a = norm(np.cross(T[0], flat(start) if abs(T[0][1]) > .8 else Y)); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); v = d / d[-1] if v is None else np.array(v, float); ang = np.linspace(0, tau, sides + 1); ids = []; loose = np.broadcast_to(loose, n)
    for i in range(n):
        a = norm(a - T[i] * (a @ T[i])); b = np.cross(T[i], a); o = np.cos(ang)[:, None] * a + np.sin(ang)[:, None] * b; k = np.linspace(0, around, sides + 1) % 1.0000001
        cutoff = np.outer(o @ np.array(slant), T[i]) * radii[i] if slant and i == n - 1 else 0; ids.append(m.add(pts[i] + o * radii[i] + cutoff, o, uv(area, k, np.full(sides + 1, v[i]), cell, cells), loose[i]))
    for x, y in zip(ids, ids[1:]):
        for i in range(sides): m.F += [(x[i], x[i + 1], y[i + 1]), (x[i], y[i + 1], y[i])]
    if cap:
        o = m.add(pts[-1], T[-1], uv(cap, .5, .5), loose[-1]); e = m.add(m.P[-2], T[-1], uv(cap, .5 + .48 * np.cos(ang), .5 + .48 * np.sin(ang)), loose[-1])
        for i in range(sides): m.F.append((o[0], e[i], e[i + 1]))

def twig(m, pts, half, area, loose):  # a thread, flat
    pts = np.array(pts); d = norm(np.gradient(pts, axis=0)); w = norm(np.cross(d, [.35, .15, .92])) * np.array(half)[:, None]; v = np.linspace(0, 1, len(pts)); a, b = (m.add(pts + w * k, np.cross(w, d) / np.linalg.norm(w, axis=1)[:, None], uv(area, np.full(len(pts), .5 + .4 * k), v), loose) for k in (-1, 1)); m.strip(a, v, b, v)

class Plant:
    """nodes: heights of the knots. lean: how far the top stands off, sideways. The stalk bends a little at every knot, to and fro"""
    def __init__(s, seed, nodes, top, lean=(0, 0), thick=.0125, zig=.006, side=0.):
        r = s.r = np.random.default_rng(seed); s.seed = seed; s.z = np.array(nodes); s.top = top; s.side = side; k = np.arange(len(nodes)); f = s.z / top
        off = np.outer(f ** 1.8, [lean[0], 0, lean[1]]) + np.outer(zig * np.where(k % 2, 1, -1) * np.minimum(1, k / 3), flat(side)) + r.normal(0, .0018, (len(k), 3)) * [1, 0, 1]; s.K = off + np.outer(s.z, Y); s.R = thick * (1 - .62 * f ** 1.25); s.leaves, s.sheaths, s.cobs, s.more = [], [], [], []
    def on(s, i, f=0.):  # a point on the stalk, f of the way from knot i to the next
        a = s.K[i]; b = s.K[min(i + 1, len(s.K) - 1)] if i + 1 < len(s.K) else s.K[i] + (s.K[i] - s.K[i - 1]); return a + (b - a) * f
    def thick(s, i, f=0.): return float(np.interp(i + f, np.arange(len(s.R)), s.R))
    def leaf(s, i, sd, length, half, bare=False, reach=.86, off=0., wide=2.5, flare=.0028, sheath=0, **o):
        a = s.side + (0 if sd > 0 else pi) + off; k = len(s.leaves); r = s.thick(i, reach); p = s.on(i, reach) + flat(a) * (r + .0035)
        def ring(c): c = np.asarray(c, float); g = a + c * 1.25; f = np.clip(reach * (1 - .05 * (c * .55) ** 2) + .015, 0, 1)[..., None]; return s.K[i] + (s.K[i + 1] - s.K[i]) * f - Y * .002 + np.stack([np.cos(g), 0 * g, np.sin(g)], -1) * (r * 1.12 + .0016 + flare * (.35 + .65 * np.abs(c * .55) ** 3))[..., None]
        s.leaves.append(Leaf(s.seed * 100 + k, p, a, length, half, ring=ring, **o)); bare or s.sheaths.append((i, a, reach, wide, flare, sheath))
    def stalk(s, m, level):
        n = len(s.K); covered = {i for i, *_ in s.sheaths}
        if level == 2:
            pick = [0, *range(2, n, 3)]; pick += [n - 1] if pick[-1] != n - 1 else []; tube(m, [s.K[i] - Y * (.02 if not i else 0) for i in pick], [s.R[i] * 1.3 for i in pick], 3, 'sheath', v=np.linspace(0, 1, len(pick))); return
        for i in range(n - 1):
            a, b, ra, rb, d = s.K[i], s.K[i + 1], s.R[i], s.R[i + 1], np.linalg.norm(s.K[i + 1] - s.K[i]); up = (b - a) / d
            if level == 0: pts, rad, v = ([a - (Y * .02 if not i else 0), a + up * .005, a + up * .015, b - up * .010, b], [ra * 1.13, ra * 1.18, ra * .98, rb, rb * 1.13], [0, .035, .1, .92, 1]) if i not in covered else ([a, b - up * .010, b], [ra * 1.13, rb, rb * 1.13], [0, .92, 1])
            else: pts, rad, v = [a - (Y * .02 if not i else 0), b], [ra * 1.08, rb * 1.08], [0, 1]
            tube(m, pts, rad, 4 if level else 8 if i > 6 else 5, 'stalk', v=v, cell=(i * 3 + s.seed) % 4, cells=4, start=i * 1.3)
    def sheath(s, m, level):
        if level == 2: return
        for i, a, reach, wide, flare, cell in s.sheaths:
            c = np.linspace(-1, 1, 4 if level else 9 if i > 6 else 5); t = np.array([[0, .5, 1], [0, 1]][level]); r = np.random.default_rng(s.seed * 50 + i); lip = r.uniform(.0, .10, 2); ids = []
            def P(tt, cc): R = s.thick(i, reach * tt) * 1.12 + .0012 + flare * tt ** 2 * (.35 + .65 * np.abs(cc) ** 3); g = a + cc * wide * (1 - .10 * tt); y = s.on(i, reach * (tt * (1 - (lip[0] if cc < 0 else lip[1]) * abs(cc) ** 2) + .02)); return y + flat(g) * R
            for tt in t:
                p = np.array([P(tt, x) for x in c]); nn = norm(np.cross(np.array([P(tt, min(1, x + .02)) - P(tt, max(-1, x - .02)) for x in c]), np.array([P(min(1, tt + .05), x) - P(max(0, tt - .05), x) for x in c]))); nn *= np.sign((nn * np.array([flat(a + x * wide) for x in c])).sum(1))[:, None]; ids.append(m.add(p, nn, uv('sheath', (c + 1) / 2, np.full(len(c), tt), cell, 3), .06 * tt * np.abs(c)))
            for x, y in zip(ids, ids[1:]):
                for j in range(len(c) - 1): m.F += [(x[j], x[j + 1], y[j + 1]), (x[j], y[j + 1], y[j])]
    def roots(s, m, level):
        if level == 2: return
        k = 5
        for j in range(k):
            a = j * tau / k + s.r.uniform(-.25, .25); f = flat(a); z = .035 + .03 * (j % 2); R = .034 + .022 * ((j * 5) % 3) / 2; p = np.array([f * s.R[0] * .7 + Y * z, f * (R * .75) + Y * z * .75, f * R - Y * .012]); tube(m, p if level == 0 else p[[0, 2]], [.0036, .0032, .0022] if level == 0 else [.0036, .0026], 3, 'root')
    def cob(s, m, level, i, sd, reach=.0, hang=-70, length=.21, fat=.030, open_=False, off=.5, husks=3, up=35, lift=1.0, seed=1):
        r = np.random.default_rng(s.seed * 10 + seed); a = s.side + (0 if sd > 0 else pi) + off; o = s.on(i, reach) + flat(a) * s.thick(i, reach); n = 9; el = np.radians(np.linspace(up, hang, n)); d = np.cos(el)[:, None] * flat(a) + np.sin(el)[:, None] * Y; shank = o + np.concatenate([[[0, 0, 0]], np.cumsum(d[:-1], 0)]) * .008; ax = d[-1]; b = shank[-1]; tilt = norm(np.cross(ax, flat(a + pi / 2))); e1 = tilt; e2 = np.cross(ax, e1)
        if level < 2: tube(m, shank[::4] if level == 0 else shank[[0, -1]], .0062, 5 if level == 0 else 3, 'stalk', cell=1, cells=4, loose=.02)
        prof = lambda q: fat * np.interp(q, [0, .08, .25, .5, .75, .92, 1], [.42, .72, .97, 1, .78, .40, .12])
        if level == 2:
            tube(m, [o, b + ax * length * .25, b + ax * length * .7, b + ax * length], [fat * .25, fat * 1.05, fat * .95, fat * .1], 3, 'husk', cells=2, loose=[.02, .08, .1, .15], around=2); return
        if open_: q = np.linspace(.30, .97, 5 if level == 0 else 3); tube(m, b + np.outer(q, ax) * length, [fat * .70, fat * .72, fat * .66, fat * .52, fat * .16] if level == 0 else [fat * .7, fat * .66, fat * .16], 8 if level == 0 else 5, 'kernels', loose=.08, around=2)
        shells = [(0., 1.35, 0, 0.), (2.2, 1.30, 1, .0012), (4.2, 1.35, 0, .0022)]; stop = [1, 1, 1] if not open_ else [.62, .97, .52]
        for k, (g0, wide, cell, out) in enumerate(shells):
            tq = np.linspace(0, 1, 7 if level == 0 else 4); c = np.linspace(-1, 1, 4 if level == 0 else 3); end = stop[k]; ph = r.uniform(0, tau); fl = .5 if open_ else .10
            def P(q, x): R = prof(q * end) + .001 + out + fat * fl * (q ** 5) * (1.2 if open_ and k != 1 else .6) + .0025 * abs(x) ** 3 * sin(q * 5 + ph); g = g0 + ph * .15 + x * wide * (1 - .55 * q ** 4) + .25 * q; return b + ax * length * (q * end + .02 * (1 - x * x) * q) + (e1 * cos(g) + e2 * sin(g)) * R
            ids = []
            for q in tq:
                p = np.array([P(q, x) for x in c]); nn = norm(np.cross(np.array([P(q, min(1, x + .04)) - P(q, max(-1, x - .04)) for x in c]), np.array([P(min(1, q + .03), x) - P(max(0, q - .03), x) for x in c]))); mid = b + ax * length * q * end; nn *= np.sign((nn * (p - mid)).sum(1))[:, None]; ids.append(m.add(p, nn, uv('husk', (c + 1) / 2, np.full(len(c), q * end), cell, 2), .04 + .08 * q))
            for x, y in zip(ids, ids[1:]):
                for j in range(len(c) - 1): m.F += [(x[j], x[j + 1], y[j + 1]), (x[j], y[j + 1], y[j])]
        for k in range(husks if level == 0 else min(husks, 2)):  # the outer leaves of the husk have let go and stand off
            g = r.uniform(-.5, .5) + [1.2, -1.3, 3.0, .2][k]; dirn = norm(ax * .2 + e1 * cos(g) + e2 * sin(g)); az = np.arctan2(dirn[2], dirn[0]); L = Leaf(s.seed * 77 + seed * 9 + k, b + (e1 * cos(g) + e2 * sin(g)) * fat * .35, az, r.uniform(.10, .165), r.uniform(.017, .024), up=r.uniform(-20, 40) * lift, hang=r.uniform(-85, -50) * lift, over=(.1, .9), fold=(.35, .2, .1), curl=(1.2, 1.45, 1.7), ruffle=.003, skin=k % 2, area='husk', loose=.35, wrap=.4, taper=([0, .15, .4, .75, 1], [.5, .85, 1, .6, .02])); L.cut(m, max(level, 1))
        if level == 0:
            for k in range(4): g = r.uniform(0, tau); w = e1 * cos(g) + e2 * sin(g); e = b + ax * length * .97; z = r.uniform(.02, .05); p = np.array([e, e + ax * z * .5 + w * .004, e + ax * z * .7 + w * .012 - Y * z * .5]); twig(m, p, [.004, .005, .0008], 'silk', [.12, .2, .3])
    def tassel(s, m, level, foot, high, branches=7, droop=(20, -40), bend=0., long_=.15, spike=.0055, lean=(0, 0)):
        """foot: how far the bare neck goes up from the last knot. high: the middle spike above that. bend: degrees the neck is broken over"""
        r = np.random.default_rng(s.seed * 7); k = s.K[-1]; up = norm(s.K[-1] - s.K[-2] + np.array([lean[0], 0, lean[1]])); dirn = norm(up * cos(radians(bend)) + flat(s.side + 1.1) * sin(radians(bend)) * 1.0); knee = k + up * foot * (.45 if bend else .5); q = knee + dirn * foot * .5; R = s.R[-1]
        tube(m, [k, knee, q] if level < 2 else [k, q], [R, R * .7, R * .45] if level < 2 else [R * 1.1, R * .6], [5, 3, 3][level], 'stalk', cell=2, cells=4, loose=[0, .05, .1] if level < 2 else [0, .1])
        def spray(pts, wide, dense, loose):  # a twig full of dry flowers
            pts = np.array(pts); n = len(pts); f = np.linspace(0, 1, n); at = lambda x: np.stack([np.interp(x, f, pts[:, i]) for i in range(3)], -1); L = np.linalg.norm(np.diff(pts, axis=0), axis=1).sum()
            if level == 0:
                twig(m, pts, np.linspace(.0017, .0007, n), 'tassel', loose[0] + (loose[1] - loose[0]) * f); c = max(4, int(L / dense)); own = np.random.default_rng(c)  # its own dice: the branches must point the same way at every level
                for j in range(c):
                    x = (j + .6) / c; p = at(x); d = norm(at(min(1, x + .03)) - at(max(0, x - .03))); g = j * 2.4 + own.uniform(-.4, .4); a = norm(np.cross(d, [.3, .2, .9])); o = a * cos(g) + np.cross(d, a) * sin(g); z = own.uniform(.8, 1.2) * wide * (1 - .35 * x); w = np.cross(d, o); tip = p + (o * .62 + d * 1.0) * z
                    v = own.uniform(0, .8); ids = m.add(np.array([p - w * z * .02, p + (o * .30 + d * .45) * z + w * z * .19, tip, p + (o * .36 + d * .42) * z - w * z * .19]), norm(o + d * -.3), uv('tassel', np.array([.5, .8, .5, .2]), v + np.array([0, .09, .2, .09])), loose[0] + (loose[1] - loose[0]) * x); m.F += [(ids[0], ids[1], ids[2]), (ids[0], ids[2], ids[3])] if wide > .015 and j % 2 else [(ids[3], ids[1], ids[2])]
                return
            c = 8 if level == 1 else 2; x = np.linspace(0, 1, c + 1); p = at(x); d = norm(np.gradient(p, axis=0)); w = norm(np.cross(d, [.35, .15, .92])); z = wide * [0, .34, .40][level] * np.where(np.arange(c + 1) % 2, 1.5, .5) * (1 - .8 * x ** 3); a, b = m.add(p - w * z[:, None], np.cross(w, d), uv('tassel', np.zeros(c + 1), x), loose[0] + (loose[1] - loose[0]) * x), m.add(p + w * z[:, None], np.cross(w, d), uv('tassel', np.ones(c + 1), x), loose[0] + (loose[1] - loose[0]) * x); m.strip(a, x, b, x)
        curve = lambda p, d, L, sag, n=5: np.array(p) + np.concatenate([[[0, 0, 0]], np.cumsum([norm(d - Y * sag * (i / (n - 2)) ** 1.5) * L / (n - 1) for i in range(n - 1)], 0)])
        spray(curve(q, dirn, high, .22 + .6 * (bend > 0)), .019, .0046, (.1, .4))
        for j in range(branches if level < 2 else min(branches, 4)):
            g = j * 2.4 + r.uniform(-.3, .3); e = radians(r.uniform(min(droop), max(droop)) if j % 3 else droop[0] + 25); d = norm(flat(g) * cos(e) + dirn * sin(e) + dirn * .35); spray(curve(q + dirn * high * .28 * j / branches, d, long_ * r.uniform(.7, 1.15), r.uniform(.4, 1.5)), .0135, .0068, (.12, .55))
    def build(s, level, most):  # most: triangles. What the rest leaves over goes point by point to the line that gains most by it, first to those before her face
        spare, good = 0, None; L = [(l, i, line) for l in s.leaves for i, line in enumerate(l.lines(level)) if line]; gain = lambda l, o, k, beside: max((o[k - 2] - o[min(k - 2 + j, len(o) - 1)]) / j for j in (1, 2, 3)) / beside * (1 if level or l.near else .2)
        for _ in range(6):  # triangles without a size fall out later, so the first guess is off by some
            m = Mesh(); s.r = np.random.default_rng(s.seed); s.stalk(m, level); s.sheath(m, level); s.roots(m, level)
            for c in s.cobs: s.cob(m, level, **c)
            for f in s.more: f(m, level)
            few = 3 if level == 2 else 4; k = [few] * len(L); room = most - len(m.F) - spare - (few - 1) * sum(x[2][3] for x in L); heap = [(-gain(l, x[4], few, x[3]), i) for i, (l, _, x) in enumerate(L)]; heapq.heapify(heap)
            while heap:
                _, i = heapq.heappop(heap); l, _, x = L[i]; room -= x[3]
                if room < 0: break
                k[i] += 1
                if k[i] - 1 < len(x[4]): heapq.heappush(heap, (-gain(l, x[4], k[i], x[3]), i))
            for l in s.leaves: want = {i: n for (o, i, _), n in zip(L, k) if o is l}; l.cut(m, level, [want.get(i) for i in range(len(l.lines(level)))])
            left = most - len(m.done()[4]); spare -= left - 2
            if left >= 0 and (not good or left < good[0]): good = (left, m)
        return good[1]

# ---------- the plants --------------------------------------------------------------------------------------------------------------------
# What a dead leaf does. It leaves the stalk shut like a V and runs straight on, until its rib breaks: from there it hangs, flat first, then twisted and rolled up. d: this plant's dice
breaks = lambda d, **o: {**dict(up=d(40, 64), hang=d(18, 44), over=(.05, .32), snaps=[(d(.14, .46), -d(100, 126)), (d(.58, .78), d(-30, 30))], roll=d.side() * d(40, 170), turn=d(-34, 34), askew=d.side() * d(4, 16), fold=(1., .7, .45), curl=(.2, .8, 2.2), hook=(.78, d(-30, 110)), wave=d(1., 1.6), crush=d(1., 1.5)), **o}
bow = lambda d, **o: {**dict(up=d(48, 66), hang=d(-46, -30), over=(.10, .66), snaps=[(d(.46, .60), -d(18, 34)), (d(.24, .36), -d(16, 30))], roll=d.side() * d(50, 150), turn=d(-40, 40), fold=(1., .65, .4), curl=(.2, .7, 2.2), hook=(.76, d(-30, 120)), wave=d(1., 1.5)), **o}
hangs = lambda d, **o: {**dict(up=d(52, 66), hang=d(-88, -80), over=(0, d(.03, .07)), snaps=[(d(.04, .08), 0), (d(.3, .6), d(-20, 20))], roll=d.side() * d(40, 160), turn=d(-20, 20), askew=d.side() * d(6, 20), fold=(.8, d(.2, .6), .45), curl=(.2, d(.4, 1.1), 2.2), hook=(.8, d(-10, 60)), loose=.75, wave=d(1.3, 2.), crush=d(1.2, 1.8)), **o}
stands = lambda d, **o: {**dict(up=d(66, 80), hang=d(34, 56), over=(.25, .6), snaps=[(d(.40, .64), -d(80, 126))], roll=d.side() * d(60, 170), turn=d(-40, 40), fold=(1., .8, .5), curl=(.3, 1.1, 2.4), hook=(.8, -d(0, 90)), loose=.85, crush=d(1., 1.4)), **o}
class Dice:
    def __init__(s, seed): s.r = np.random.default_rng(seed)
    def __call__(s, a, b): return float(s.r.uniform(a, b))
    def side(s): return float(s.r.choice([-1, 1]))
def grow(p, seed, leaves):  # every leaf: knot, side, what it does, length, half its width, and what is special about it
    d = Dice(seed)
    for i, sd, kind, length, half, o in leaves: o = {**o, 'notch': [*o.get('notch', ()), *[(d.side(), d(.12, .9), d(.10, .34)) for _ in range(4 if i > 6 else 2)]]}; p.leaf(i, sd, length, half, sheath=(i * 2 + seed) % 3, **{**kind(d, skin=(i * 7 + seed) % 3, flip=d(0, 1) > .5, off=d(-.45, .45), near=i > 6), **o})
Z = [0, .06, .14, .26, .41, .58, .76, .94, 1.12, 1.29, 1.44, 1.57, 1.68]
a = Plant(3, Z, 1.7, lean=(.05, .03), side=.12)
grow(a, 21, [(2, 1, hangs, .26, .021, dict(ends=.62, loose=.5)), (3, -1, hangs, .48, .030, dict()), (4, 1, breaks, .62, .035, dict(notch=[(1, .55, .55)])), (5, -1, hangs, .68, .038, dict(notch=[(-1, .62, .6)])),
    (6, 1, breaks, .80, .041, dict(split=(1, .60), up=48, snaps=[(.40, -108), (.7, 15)], turn=8)), (7, -1, bow, .90, .043, dict(notch=[(1, .42, .7), (-1, .7, .5)], up=44, over=(.12, .74), hang=-30, turn=-12)), (8, 1, hangs, .72, .042, dict()), (9, -1, breaks, .78, .041, dict()), (10, 1, breaks, .70, .036, dict(up=66)), (11, -1, stands, .56, .027, dict())])
a.cobs = [dict(i=7, sd=-1, reach=.05, hang=-68, up=38, open_=True, off=.65, husks=3)]
a.more = [lambda m, l: a.tassel(m, l, .12, .29, 6, droop=(40, 0))]
b = Plant(5, [0, .05, .12, .24, .39, .56, .74, .92, 1.10, 1.27, 1.42, 1.55, 1.66], 1.7, lean=(-.09, .06), side=-.1, thick=.0132, zig=.008)
grow(b, 34, [(2, -1, hangs, .22, .020, dict(ends=.5, loose=.4)), (3, 1, hangs, .50, .031, dict()), (4, -1, breaks, .62, .035, dict(notch=[(1, .5, .6)])), (5, 1, hangs, .68, .038, dict()),
    (6, -1, breaks, .74, .040, dict(notch=[(-1, .35, .5), (1, .66, .6)])), (7, 1, breaks, .88, .045, dict(split=(-1, .56), up=46, snaps=[(.45, -108), (.7, -14)], turn=-8)), (8, -1, breaks, .84, .046, dict(snaps=[(.18, -112), (.55, 40)])), (9, 1, hangs, .76, .045, dict()), (10, -1, bow, .76, .041, dict()), (11, 1, stands, .62, .032, dict())])
b.cobs = [dict(i=7, sd=1, reach=.04, hang=-76, up=42, off=-.55, husks=2, length=.225, fat=.031), dict(i=6, sd=-1, reach=.05, hang=-60, up=30, off=.5, husks=2, length=.18, fat=.026, open_=True, seed=2)]
b.more = [lambda m, l: b.tassel(m, l, .16, .19, 6, droop=(10, -50), bend=112)]
c = Plant(8, [0, .06, .15, .28, .44, .62, .80, .98, 1.15, 1.31, 1.46, 1.59, 1.69], 1.7, lean=(.10, -.07), side=.05, thick=.0118, zig=.007)
grow(c, 47, [(3, 1, hangs, .42, .027, dict(ends=.72, loose=.6)), (4, -1, hangs, .56, .033, dict(notch=[(1, .5, .6)])), (5, 1, breaks, .68, .037, dict()), (6, -1, breaks, .78, .041, dict(split=(1, .6))), (7, 1, bow, .86, .042, dict(notch=[(-1, .5, .7)])),
    (8, -1, breaks, .84, .041, dict(up=48, snaps=[(.45, -110), (.7, 18)], turn=10)), (9, 1, breaks, .72, .038, dict()), (10, -1, stands, .66, .034, dict()), (11, 1, stands, .54, .027, dict())])
c.cobs = [dict(i=7, sd=-1, reach=.06, hang=48, up=30, off=.5, husks=3, length=.20, fat=.027, lift=.6)]
c.more = [lambda m, l: c.tassel(m, l, .10, .33, 5, droop=(50, 15), long_=.16)]

blob, meta = bytearray(), {}
def write(name, m, most, turn=None):
    P, N, U, L, F = m.done()
    if turn: P, N = turn(P, N)
    a = [P.astype('<f4'), N.astype('<f4'), np.round(np.clip(U, 0, 1) * 65535).astype('<u2'), np.stack([np.round(np.clip(L, 0, 1) * 255)] * 3 + [np.full(len(L), 255)], 1).astype('u1'), F.astype('<u4')]; meta[name] = {'v': len(P), 'f': len(F), 'at': len(blob)}
    for x in a: blob.extend(x.tobytes())
    print(f'{name:6}{len(F):6} of {most:5} triangles {len(P):6} points  {np.round(P.min(0), 2)} {np.round(P.max(0), 2)}  {time.time() - t0:.1f} s{"  TOO MANY" if len(F) > most else ""}', flush=True)
TALL = 2.1; size = {}
for k, pl in zip('abc', (a, b, c)):
    for level, most in enumerate((3000, 900, 260)):
        m = pl.build(level, most)
        if level == 0: size[k] = TALL / np.concatenate(m.P)[:, 1].max()
        write(k + str(level), m, most, lambda P, N: (P * size[k], N))
def fallen(seed, side, leaves, cob):  # built upright, laid down along x with its foot at -.9, trodden flat. Its leaves are put on the ground one by one
    p = Plant(seed, [0, .05, .12, .24, .39, .56, .73, .90, 1.06, 1.22, 1.38, 1.53, 1.66], 1.8, lean=(0, .10 * side), zig=.012, side=0.); d = Dice(seed); p.K[7:, 2] += .55 * side * (p.z[7:] - p.z[7]); m = Mesh(); p.sheaths = [(i, d(0, 6.28), .86, 2.5, .007, i % 3) for i in (2, 4, 5, 7, 9, 10)]; p.stalk(m, 1); p.sheath(m, 1); p.cob(m, 1, **cob)
    for k in range(m.n and len(m.P)): m.P[k] = np.stack([m.P[k][:, 1] - .9, np.maximum(.014 - m.P[k][:, 0] * .8, .002), m.P[k][:, 2]], 1); m.N[k] = np.stack([m.N[k][:, 1], -m.N[k][:, 0], m.N[k][:, 2]], 1)
    for i, a, length, half, o in leaves: q = p.on(i, .8); Leaf(seed * 9 + i, np.array([q[1] - .9, .022, q[2]]), radians(a), length, half, **{**dict(up=d(20, 52), hang=d(-50, -12), over=(0, d(.2, .45)), turn=d.side() * d(20, 110), roll=d.side() * d(20, 150), askew=d(-30, 30), fold=(.9, .5, .3), curl=(.3, .9, 2.), crush=1.7, wave=2., notch=[(d.side(), d(.15, .85), d(.3, .7)) for _ in range(3)], floor=.004, loose=.35, wrap=.5, skin=(i + seed) % 3, flip=d(0, 1) > .5), **o}).cut(m, 1)
    return m
write('lie0', fallen(61, 1, [(2, 100, .34, .030, dict(ends=.55)), (3, 38, .56, .036, {}), (5, -30, .70, .041, dict(split=(1, .5))), (6, 160, .52, .037, {}), (8, 25, .66, .041, {}), (9, -62, .58, .037, {}), (11, 14, .44, .026, {})], dict(i=6, sd=1, reach=.05, hang=20, up=35, off=pi / 2, husks=1, length=.19, fat=.027)), 500)
write('lie1', fallen(74, -1, [(2, -70, .30, .028, dict(ends=.6)), (3, -35, .52, .036, dict(ends=.7)), (4, 48, .66, .041, {}), (6, -24, .72, .042, {}), (8, 170, .56, .038, {}), (9, 33, .64, .038, dict(split=(-1, .5))), (11, -20, .46, .026, {})], dict(i=7, sd=1, reach=.05, hang=-10, up=20, off=-pi / 2, husks=2, length=.20, fat=.026, open_=True)), 500)
m = Mesh(); tube(m, [(0, -.03, 0), (0, .108, 0)], [.0168, .0162], 5, 'sheath', v=[0, .95], cell=2, cells=3); tube(m, [(0, .095, 0), (.002, .112, 0), (.008, .172, .004)], [.0140, .0132, .0126], 5, 'stalk', v=[.2, .4, .9], cell=2, cells=4, cap='pith', slant=(.5, 0, .35))
for k, (a, length) in enumerate([(.5, .17), (3.9, .24)]): Leaf(900 + k, flat(a) * .0150 + Y * [.106, .080][k], a, length, .017, up=42, hang=-86, over=(0, [.12, .2][k]), askew=[18, -20][k], roll=[40, -60][k], ends=.85, skin=[2, 0][k], fold=(.7, .4, .3), curl=(.2, .7, 1.5), loose=.5).cut(m, 2, [7, 5, 7])
write('stub', m, 80)
open(OUT + 'maize.bin', 'wb').write(blob); json.dump(meta, open(OUT + 'maize.json', 'w'))
